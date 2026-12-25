import type { MasterSnapshot, SnapshotMaterial } from '../../lib/config/master-snapshot';
import { EXCHANGE_RATE_FIELDS, EXCHANGE_RATES_LABEL, EXCHANGE_RATES_OBJECT_ID, EXCHANGE_RATES_OBJECT_TYPE, type ExchangeRateField, type StoredExchangeRates } from '../../lib/masters/exchange-rates';

import { changedRatesStates, type RevertCustomerRate, type RevertRowChange } from './revert-audit-entries';

/**
 * The master rows a revert changed, as `RevertRowChange` values (CR-03, AQP-682, CLS-01; ADR-022 Addendum 4 point 2 (b) and (c); AC-C34-2, AC-F5). Pure: no database, no clock. It reads **today's master data** and
 * **the target's** (the two `MasterSnapshot`s the revert's plan already holds, taken before the apply writes anything) and says, per master, which records the apply will add, change or remove: the same rules
 * as the apply (`master-revert-repository.ts`) and the plan (`revert-plan.ts`), so the history lists what the revert did. `revert-audit-entries.ts` turns each row into its `master.*` entry.
 *
 * **One row per master record**, which is not one per count: a customer is one record however many of its rates changed (its entry lists only the rates that changed, as Reset to defaults does), and the Exchange
 * Rate Master is one record for the pair of currencies (a revert that changes either or both gives one `changed` row). `changedRowTotal` of the counts is the notice's total of cells and currencies; the rows here
 * are the history's total of records.
 *
 * What a row is: a process item, material or treatment the target holds and today does not is `added` (a material that was soft-deleted and comes back is `added` too, with `master.created`: Addendum 4 point 2 (c)); one both
 * hold with other values is `changed`; one today holds and the target does not is `removed`. A customer is `changed` when any of its rates will differ after the apply. An exchange rate is never added or removed.
 *
 * The states hold the values (a rate, a price), as an ordinary master edit's entry does: they go to the Admin-only history and nowhere else (NFR-002). Nothing here logs or throws a value; an error names a kind only.
 */

/** A customer's name and Code, the two things an entry labels it by. The snapshot names a customer by ID only, so the revert reads these from the table. */
export interface RevertCustomerLabel {
  readonly name: string;
  readonly shortName: string;
}

/** One customer whose rates the apply changes, with the rates before and after as an entry keeps them (in the order of the item IDs). */
export interface CustomerRateChange {
  readonly customerId: string;
  readonly before: ReadonlyArray<RevertCustomerRate>;
  readonly after: ReadonlyArray<RevertCustomerRate>;
}

function byId<Row extends { readonly id: string }>(rows: ReadonlyArray<Row>): ReadonlyMap<string, Row> {
  return new Map(rows.map((row) => [row.id, row]));
}

/** The rates of one customer as entries keep them, ordered by item ID so the same state always reads the same. */
function ratesOf(cells: Readonly<Record<string, string>>, items: ReadonlyMap<string, { readonly name: string; readonly unit: string }>, fallback: ReadonlyMap<string, { readonly name: string; readonly unit: string }>): ReadonlyArray<RevertCustomerRate> {
  return Object.keys(cells)
    .sort()
    .map((processItemId) => {
      const item = items.get(processItemId) ?? fallback.get(processItemId);
      // A rate has a foreign key to its item, so this is a corrupt snapshot, not a user error. The message names nothing of the data.
      if (item === undefined) throw new Error('A customer rate in a revert refers to a process item that no snapshot holds.');
      return { processItemId, name: item.name, unit: item.unit, value: cells[processItemId] ?? '' };
    });
}

function ratesDiffer(before: ReadonlyArray<RevertCustomerRate>, after: ReadonlyArray<RevertCustomerRate>): boolean {
  const was = new Map(before.map((rate) => [rate.processItemId, rate.value]));
  const now = new Map(after.map((rate) => [rate.processItemId, rate.value]));
  for (const [id, value] of now) if (was.get(id) !== value) return true;
  for (const id of was.keys()) if (!now.has(id)) return true;
  return false;
}

/**
 * The customers whose rates the apply changes, from the two snapshots and the customer rows there are (`customerIds`, read inside the revert's transaction: the order of their IDs). The apply's rules (`applyCustomerRates`): a
 * customer the target holds gets exactly the target's cells; a customer it does not hold keeps the cells of the items that stay and gets the restored default for every item it lacks a cell of, including a customer that has
 * no cell at all today and so is in neither snapshot (AQP-685, QLT-03); the cells of an item the target does not hold go with the item. A customer that is no row is not here: the apply writes nothing for it.
 */
export function customerRateChanges(current: MasterSnapshot, target: MasterSnapshot, customerIds: ReadonlyArray<string>): ReadonlyArray<CustomerRateChange> {
  const itemsNow = byId(current.processItems);
  const itemsThen = byId(target.processItems);
  const nowByCustomer = new Map(current.customerRates.map((entry) => [entry.customerId, entry.rates]));
  const thenByCustomer = new Map(target.customerRates.map((entry) => [entry.customerId, entry.rates]));
  const changes: CustomerRateChange[] = [];

  for (const customerId of [...new Set(customerIds)].sort()) {
    const now = nowByCustomer.get(customerId) ?? {};
    const then = thenByCustomer.get(customerId);
    const before = ratesOf(now, itemsNow, itemsThen);
    let after: ReadonlyArray<RevertCustomerRate>;
    if (then !== undefined) {
      after = ratesOf(then, itemsThen, itemsNow);
    } else {
      // Only items the target holds are left; each one the customer has no cell for gets the item's (restored) default.
      const cells: Record<string, string> = {};
      for (const [itemId, value] of Object.entries(now)) if (itemsThen.has(itemId)) cells[itemId] = value;
      for (const item of target.processItems) if (!Object.hasOwn(cells, item.id)) cells[item.id] = item.defaultValue;
      after = ratesOf(cells, itemsThen, itemsNow);
    }
    if (ratesDiffer(before, after)) changes.push({ customerId, before, after });
  }
  return changes;
}

function* changesOfRows<Row extends { readonly id: string }>(
  current: ReadonlyArray<Row>,
  target: ReadonlyArray<Row>,
  masterType: RevertRowChange['masterType'],
  describe: (row: Row) => { readonly label: string; readonly state: NonNullable<RevertRowChange['before']> },
  same: (a: Row, b: Row) => boolean,
): Generator<RevertRowChange> {
  const now = byId(current);
  const then = byId(target);
  for (const row of target) {
    const existing = now.get(row.id);
    const after = describe(row);
    if (existing === undefined) yield { masterType, kind: 'added', id: row.id, label: after.label, before: null, after: after.state };
    else if (!same(existing, row)) yield { masterType, kind: 'changed', id: row.id, label: after.label, before: describe(existing).state, after: after.state };
  }
  for (const row of current) {
    if (then.has(row.id)) continue;
    const before = describe(row);
    yield { masterType, kind: 'removed', id: row.id, label: before.label, before: before.state, after: null };
  }
}

function sameMaterialValues(a: SnapshotMaterial, b: SnapshotMaterial): boolean {
  return a.materialInDrawing === b.materialInDrawing && a.materialConsidered === b.materialConsidered && a.pricePerKg === b.pricePerKg && a.specificGravity === b.specificGravity && a.scrapRate === b.scrapRate;
}

function materialState(row: SnapshotMaterial): { readonly label: string; readonly state: NonNullable<RevertRowChange['before']> } {
  // Only the hidden "Not applicable" row has none, and no snapshot holds it.
  if (row.materialConsidered === null) throw new Error('A material in a revert has no Material Considered.');
  return {
    label: row.materialInDrawing,
    state: { materialInDrawing: row.materialInDrawing, materialConsidered: row.materialConsidered, pricePerKg: row.pricePerKg, specificGravity: row.specificGravity, scrapRate: row.scrapRate },
  };
}

/** Live materials only: today's snapshot never holds a deleted one, and a deleted one in the target is not restored (it stays deleted), so neither is a row of the history. */
function liveMaterials(rows: ReadonlyArray<SnapshotMaterial>): ReadonlyArray<SnapshotMaterial> {
  return rows.filter((row) => row.deletedAt === null);
}

function exchangeRatesOf(snapshot: MasterSnapshot): StoredExchangeRates {
  const valueOf = (field: ExchangeRateField): string | null => snapshot.exchangeRates.find((row) => row.currency === field.toUpperCase())?.inrValue ?? null;
  return { usd: valueOf('usd'), eur: valueOf('eur') };
}

/** The pair of exchange rates after the apply: a currency the target holds is written, one it lacks is kept (a rate is never unset). */
function exchangeRateRows(current: MasterSnapshot, target: MasterSnapshot): ReadonlyArray<RevertRowChange> {
  const before = exchangeRatesOf(current);
  const wanted = exchangeRatesOf(target);
  const after: StoredExchangeRates = { usd: wanted.usd ?? before.usd, eur: wanted.eur ?? before.eur };
  if (EXCHANGE_RATE_FIELDS.every((field) => before[field] === after[field])) return [];
  return [{ masterType: EXCHANGE_RATES_OBJECT_TYPE, kind: 'changed', id: EXCHANGE_RATES_OBJECT_ID, label: EXCHANGE_RATES_LABEL, before: { ...before }, after: { ...after } }];
}

/**
 * Every master record the revert changes, in a fixed order (process items, customers, materials, treatments, the exchange-rate pair; each list in the order of its IDs), so a repeated revert writes the same history.
 * `customers` is `customerRateChanges(current, target)` and `labels` holds the name and Code of the customers in it that exist: one that is not in `labels` has no row the apply could write, so it is not a record changed.
 */
export function revertRowChanges(
  current: MasterSnapshot,
  target: MasterSnapshot,
  customers: ReadonlyArray<CustomerRateChange>,
  labels: ReadonlyMap<string, RevertCustomerLabel>,
): ReadonlyArray<RevertRowChange> {
  const rows: RevertRowChange[] = [];
  rows.push(
    ...changesOfRows(
      current.processItems,
      target.processItems,
      'process_item',
      (row) => ({ label: row.name, state: { name: row.name, unit: row.unit, defaultValue: row.defaultValue } }),
      (a, b) => a.name === b.name && a.unit === b.unit && a.defaultValue === b.defaultValue,
    ),
  );
  for (const change of customers) {
    const label = labels.get(change.customerId);
    if (label === undefined) continue;
    const states = changedRatesStates(label, change.before, change.after);
    if (states !== null) rows.push({ masterType: 'customer', kind: 'changed', id: change.customerId, label: label.name, ...states });
  }
  rows.push(...changesOfRows(liveMaterials(current.materials), liveMaterials(target.materials), 'material', materialState, sameMaterialValues));
  rows.push(
    ...changesOfRows(
      current.treatments,
      target.treatments,
      'treatment',
      (row) => ({ label: row.name, state: { name: row.name } }),
      (a, b) => a.name === b.name,
    ),
  );
  rows.push(...exchangeRateRows(current, target));
  return rows;
}
