import type { AuditEntryInput, AnyAuditEntryInput, AuditContext } from './audit-service';
import type { MASTER_SHAPES } from './audit-events';

/**
 * The `master.*` entries of a revert to a checkpoint that holds master data (CR-03, AQP-673 C3-4; ADR-022 Decision 3 "Audit"; AC-C34-2). The revert writes **one entry for each master row it changed**, in its own transaction, with
 * `AuditService.recordMany` (ADR-018): the same generic events and the same shapes (`MASTER_SHAPES`) as an ordinary master edit, so the history reads a revert's changes like any other change of master data, with before and after.
 * Pure: no database, no clock. The revert's plan hands this module the rows it changed, already read into the stored states; this module chooses the event and the object and refuses a row that does not fit its kind.
 *
 * The values are the only values the log keeps of a revert, and they sit in these entries, in the shapes the writer checks: a state that fits no master shape, or holds a key the shape does not know, is refused by
 * `recordMany` and rolls the revert back (NFR-007). Nothing here is logged; the entries go to the Admin-only history (NFR-002).
 *
 * How a row maps to an event: `added` is `master.created` (the row is new to the master, or comes back), `changed` is `master.edited`, `removed` is `master.deleted`. These are the three counts the revert reports for a list.
 * The entries are one per master **record**, which is not the notice's total (`changedRowTotal` counts a customer's changed rates and the changed currencies one by one): a customer is one entry however many of its rates changed, and
 * the pair of exchange rates is one entry (see `RevertRowChange`). `revert-row-changes.ts` builds the rows; `config-checkpoint-service.ts` writes the entries inside the revert's transaction (AQP-682).
 */

/** The master a row belongs to: the `object_type` of its entry, one of the keys of `MASTER_SHAPES`. */
export type RevertMasterType = keyof typeof MASTER_SHAPES;

/** What a row is, in the revert's own three counts. */
export type RevertRowKind = 'added' | 'changed' | 'removed';

/** The state of one master row as an entry keeps it, in the form the writer accepts (`AuditEntryInput`'s own type for a generic master event). */
export type RevertRowState = NonNullable<AuditEntryInput<'master.edited'>['before']>;

/**
 * One master row the revert changed. `label` is the row's name now (an entry's label is written at the time; a later rename does not change it), at most 200 characters. `before` is null for an added row, `after` is null
 * for a removed one, and both are set for a changed row. The Exchange Rate Master is one row for the pair of currencies (both are saved together and its state holds both rates), so a revert that changes both
 * rates gives one `changed` row here, one entry, whatever its count of changed currencies says.
 */
export interface RevertRowChange {
  readonly masterType: RevertMasterType;
  readonly kind: RevertRowKind;
  readonly id: string;
  readonly label: string;
  readonly before: RevertRowState | null;
  readonly after: RevertRowState | null;
}

function refuse(change: RevertRowChange): never {
  // The message names the kind and the master, never a row or a value.
  throw new Error(`A revert row of kind "${change.kind}" in "${change.masterType}" does not carry the states its kind needs.`);
}

/** The entry of one changed row, for `recordMany`. Throws for a row whose states do not fit its kind (a programming error in the plan, not a user error). */
export function revertMasterEntry(context: AuditContext, change: RevertRowChange): AnyAuditEntryInput {
  const common = { ...context, objectType: change.masterType, object: { id: change.id, label: change.label } };
  switch (change.kind) {
    case 'added':
      if (change.before !== null || change.after === null) return refuse(change);
      return { event: 'master.created', ...common, before: null, after: change.after };
    case 'changed':
      if (change.before === null || change.after === null) return refuse(change);
      return { event: 'master.edited', ...common, before: change.before, after: change.after };
    case 'removed':
      if (change.before === null || change.after !== null) return refuse(change);
      return { event: 'master.deleted', ...common, before: change.before, after: null };
  }
}

/** One entry for each changed row, in the order the plan gives (the same order each time for the same state, so a repeated revert writes the same history). */
export function revertMasterEntries(context: AuditContext, changes: ReadonlyArray<RevertRowChange>): ReadonlyArray<AnyAuditEntryInput> {
  return changes.map((change) => revertMasterEntry(context, change));
}

/** One rate of a customer as an entry keeps it: the Process Master item's ID, its name and unit now, and the customer's value as decimal text. */
export interface RevertCustomerRate {
  readonly processItemId: string;
  readonly name: string;
  readonly unit: string;
  readonly value: string;
}

/**
 * The states of a customer's entry: **only the rates that changed**, as Reset to defaults writes it (`before` with the old values, `after` with the new ones, for the same items in the order given), and the customer's
 * name and Code. A customer's contact details are never read by a revert, so `contact` and `details` are empty. A rate present on one side only is kept on that side. Returns null when no rate differs.
 */
export function changedRatesStates(
  customer: { readonly name: string; readonly shortName: string },
  before: ReadonlyArray<RevertCustomerRate>,
  after: ReadonlyArray<RevertCustomerRate>,
): { readonly before: RevertRowState; readonly after: RevertRowState } | null {
  const beforeById = new Map(before.map((rate) => [rate.processItemId, rate]));
  const afterById = new Map(after.map((rate) => [rate.processItemId, rate]));
  const differs = (id: string): boolean => beforeById.get(id)?.value !== afterById.get(id)?.value;
  const ids = [...new Set([...before, ...after].map((rate) => rate.processItemId))].filter(differs);
  if (ids.length === 0) return null;
  const rates = (byId: ReadonlyMap<string, RevertCustomerRate>) => ids.flatMap((id) => byId.get(id) ?? []);
  const state = (byId: ReadonlyMap<string, RevertCustomerRate>): RevertRowState => ({ name: customer.name, shortName: customer.shortName, contact: [], details: [], rates: rates(byId) });
  return { before: state(beforeById), after: state(afterById) };
}
