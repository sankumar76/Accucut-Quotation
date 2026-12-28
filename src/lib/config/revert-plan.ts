import { fieldsThatDoNotRoundTrip } from '../fields/formula-round-trip';
import { fieldLetter } from '../fields/registry';
import type { ConfigDocument } from '../fields/schema';
import type { RateReference } from '../formula';

import { documentsEqual, type RevertVersion } from './revert';
import {
  emptyRefusalGroup,
  REFUSAL_ROWS_LIMIT,
  type FieldWithoutRate,
  type ListCounts,
  type MasterRevertPlan,
  type MaterialInUse,
  type NameCollision,
  type NameCollisionList,
  type RefusalGroup,
  type RevertChangedKeys,
  type RevertMasterCounts,
  type RevertRefusals,
} from './revert-plan-types';
import type { MasterSnapshot, SnapshotMaterial } from './master-snapshot';

/**
 * The plan of a revert to a checkpoint, pure (CR-03, AQP-671 task T1; ADR-022 Decision 3 and Addendum 1 points 1, 2 and 5; sizing note section 2; PRD rules (iv), (vii), (viii); FR-078, FR-079, FR-080, AC-CR3-5, AC-CR3-9,
 * AC-CR3-13, AC-CR3-14, AC-CR3-16). One function, `planMasterRevert`, is what both the preview (C3-3b) and the revert (C3-3a) run, so the counts the Admin consents to are the counts the revert makes. It reads no
 * database and writes nothing: the caller passes today's master snapshot (the C3-1 builder), the target's, the two configurations and the two small facts only the database knows (which removed materials an open
 * estimate uses, and which names rows outside the snapshot hold).
 *
 * **What a revert does to each list** (sizing note section 2; the counts follow from it, by ID):
 *  - Process items: the target's rows are restored with their original IDs (name, unit, default); rows the target does not hold are deleted with their customer rates.
 *  - Customer rates: one rate is one (customer, item) cell, and the customers are every customer row there is today (`customerIds`, read inside the revert's transaction, AQP-685), not only those that have a rate row. A
 *    customer in the target gets the target's value for each item it lists and loses a cell the target does not list for an item that still exists; a customer the target does not hold (added later, or made while the
 *    Process Master was empty and so with no rate row at all) keeps its current values for the items that stay and gets the item's default for **every** item of the target it has no cell for. A cell of an item that
 *    goes is removed. A customer only the target holds, and no customer row today, is ignored (it has no rows to restore: a customer is never un-deleted by a revert).
 *  - Materials: the target's live rows are restored or undeleted; a live row the target does not hold live is soft-deleted (the runtime role has no DELETE, so a name stays held). A deleted one stays deleted.
 *  - Treatments: the target's rows are restored; rows it does not hold are deleted. System rows are not in either snapshot and are never touched.
 *  - Exchange rates: a target rate overwrites the current one. A currency the target does not hold ("not set" then) is kept: a rate is never unset, because Calculate needs one.
 *
 * **The order of the outcomes** (Addendum 1 point 5, rule iv): a target equal to today's state is `nothing-to-revert`; then the refusals, none of which costs a password attempt; else `ready`, with the counts.
 * The refusals are (a) a material the revert would remove is used by an open estimate, (b) a name that comes back is held by a row that stays, and (c), for a configuration only target alone, a field that reads a
 * rate today's Process Master no longer has. For a target with master data (c) is a backstop against a corrupt snapshot (rule vii), so it throws `RevertSnapshotIntegrityError` for the service to answer as a 500.
 *
 * Only counts, IDs and names ever leave this module (NFR-002, NFR-036): no rate, price, default or formula appears in a result, an error or a message.
 */

/** The names rows outside both snapshots hold. A system or hidden row is never in a snapshot and is never touched, but its name is still taken, so a name that comes back cannot be the same. */
export interface HeldNames {
  readonly materials: ReadonlyArray<string>;
  readonly treatments: ReadonlyArray<string>;
}

/** The target's configuration as the plan needs it: the stored version (its number and snapshot) and the snapshot parsed (the caller parses it, which also checks it is a valid registry). */
export interface RevertTargetConfiguration extends RevertVersion {
  readonly document: ConfigDocument;
}

export interface PlanMasterRevertInput {
  /** Today's configuration: the latest version. */
  readonly current: RevertVersion;
  readonly target: RevertTargetConfiguration;
  /** Today's master data, from the C3-1 builder; `null` when the target holds none (a configuration only checkpoint), and then `targetMasters` is `null` too. */
  readonly currentMasters: MasterSnapshot | null;
  /** The master data the checkpoint holds; `null` for a configuration only checkpoint. */
  readonly targetMasters: MasterSnapshot | null;
  /** Today's Process Master, as a formula reads it. Used for a configuration only target (refusal c). */
  readonly rates: ReadonlyArray<RateReference>;
  /** Open (Draft or Prepared) estimates that use each material, by material ID. Needed only for the live materials the revert removes; others in the map are ignored. */
  readonly openEstimatesByMaterial: ReadonlyMap<string, number>;
  readonly heldNames: HeldNames;
  /**
   * The ID of every customer row today, deleted ones included, read inside the revert's transaction under the master locks (AQP-685, QLT-03). A snapshot names a customer only if it has a rate row, so a customer made while the
   * Process Master was empty is in neither snapshot; this list is how the plan, the writes and the history all see it. Used for a target with master data only; `[]` for a configuration only target.
   */
  readonly customerIds: ReadonlyArray<string>;
}

/** The IDs of the live materials a revert to `target` would soft-delete: the ones to look up for refusal (a). Pure; the caller asks the database which of them an open estimate uses. */
export function removedMaterialIds(current: MasterSnapshot, target: MasterSnapshot): ReadonlyArray<string> {
  return planMaterials(current.materials, target.materials).removed.map((row) => row.id);
}

/** A configuration only target: nothing to revert when the configuration is the same, refused (rule c) when a formula reads a rate today's Process Master does not hold, ready otherwise. */
function planConfigurationOnly(input: PlanMasterRevertInput, configurationEqual: boolean, configuration: { readonly copiedFrom: number; readonly newVersion: number } | null): MasterRevertPlan {
  if (configurationEqual) return { outcome: 'nothing-to-revert' };
  const fields = fieldsWithoutRate(input.target.document, input.rates);
  if (fields.length > 0) {
    return {
      outcome: 'refused',
      refusals: { materialsInUse: emptyRefusalGroup<MaterialInUse>(), nameCollisions: emptyRefusalGroup<NameCollision>(), fieldsWithoutRate: { total: fields.length, rows: fields.slice(0, REFUSAL_ROWS_LIMIT) } },
    };
  }
  return { outcome: 'ready', configuration, masters: null, changedKeys: null };
}

/**
 * The customers the apply gives the restored default to (QLT-04 of the review of PR 1203; QLT-03 of the review of PR 1216, AQP-685): **every customer row today that the target does not hold**, i.e. one added after the checkpoint, or
 * one made while the Process Master was empty, which has no rate row and so is in no snapshot. `customerIds` is read from the `customers` table inside the revert's transaction, before any write, so the writes cannot disagree with
 * the counts (a customer whose every cell belonged to a removed item has no row left to find once the apply has removed it, and one with no cell never had a row to find).
 */
export function customersToDefault(customerIds: ReadonlyArray<string>, target: MasterSnapshot): ReadonlyArray<string> {
  const held = new Set(target.customerRates.map((entry) => entry.customerId));
  return customerIds.filter((customerId) => !held.has(customerId));
}

/** The target's own formulas read a rate the target's own Process Master does not hold: a corrupt checkpoint, not something the Admin can act on (rule vii). Carries field letters only. */
export class RevertSnapshotIntegrityError extends Error {
  readonly fields: ReadonlyArray<FieldWithoutRate>;

  constructor(fields: ReadonlyArray<FieldWithoutRate>) {
    super(`The checkpoint's own configuration reads a rate its own master data does not hold (${String(fields.length)} field${fields.length === 1 ? '' : 's'}).`);
    this.name = 'RevertSnapshotIntegrityError';
    this.fields = fields;
  }
}

function isUnchanged(counts: ListCounts): boolean {
  return counts.changed === 0 && counts.added === 0 && counts.removed === 0;
}

function byId<Row extends { readonly id: string }>(rows: ReadonlyArray<Row>): ReadonlyMap<string, Row> {
  return new Map(rows.map((row) => [row.id, row]));
}

/** The comparison PostgreSQL's unique indexes on `lower(name)` make. `toLowerCase` is the same for every name an Admin types here; the index is the backstop for any other (it rolls the revert back as 23505). */
function sameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

function byName(a: { readonly name: string }, b: { readonly name: string }): number {
  const folded = a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en');
  return folded !== 0 ? folded : a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

function group<Row extends { readonly name: string }>(rows: ReadonlyArray<Row>): RefusalGroup<Row> {
  if (rows.length === 0) return emptyRefusalGroup<Row>();
  return { total: rows.length, rows: [...rows].sort(byName).slice(0, REFUSAL_ROWS_LIMIT) };
}

/** Counts for a list of rows with an ID: a row only the target holds is added, a row only today holds is removed, a row both hold with different values is changed. */
function diffById<Row extends { readonly id: string }>(current: ReadonlyArray<Row>, target: ReadonlyArray<Row>, same: (a: Row, b: Row) => boolean): ListCounts {
  const now = byId(current);
  const then = byId(target);
  let changed = 0;
  let added = 0;
  let removed = 0;
  for (const [id, row] of then) {
    const existing = now.get(id);
    if (existing === undefined) added += 1;
    else if (!same(existing, row)) changed += 1;
  }
  for (const id of now.keys()) if (!then.has(id)) removed += 1;
  return { changed, added, removed };
}

function sameMaterialValues(a: SnapshotMaterial, b: SnapshotMaterial): boolean {
  return a.materialInDrawing === b.materialInDrawing && a.materialConsidered === b.materialConsidered && a.pricePerKg === b.pricePerKg && a.specificGravity === b.specificGravity && a.scrapRate === b.scrapRate;
}

/** What the revert does to one material (see the header). `keep` rows are left as they are. */
type MaterialAction = 'change' | 'undelete' | 'soft-delete' | 'keep';

function materialAction(current: SnapshotMaterial, target: SnapshotMaterial | undefined): MaterialAction {
  const liveNow = current.deletedAt === null;
  if (target === undefined || target.deletedAt !== null) {
    if (liveNow) return 'soft-delete';
    // Deleted now and deleted (or absent) then: nothing to do, unless the values or the time of deletion differ, so the state is exactly the target's.
    return target !== undefined && (!sameMaterialValues(current, target) || current.deletedAt !== target.deletedAt) ? 'change' : 'keep';
  }
  if (!liveNow) return 'undelete';
  return sameMaterialValues(current, target) ? 'keep' : 'change';
}

interface MaterialPlan {
  readonly counts: ListCounts;
  readonly changedIds: ReadonlySet<string>;
  readonly removed: ReadonlyArray<SnapshotMaterial>;
}

function planMaterials(current: ReadonlyArray<SnapshotMaterial>, target: ReadonlyArray<SnapshotMaterial>): MaterialPlan {
  const then = byId(target);
  const now = byId(current);
  let changed = 0;
  let added = 0;
  const changedIds = new Set<string>();
  const removed: SnapshotMaterial[] = [];
  for (const row of current) {
    const action = materialAction(row, then.get(row.id));
    if (action === 'change') {
      changed += 1;
      // A live material whose values change is a key an open estimate's calculation may have used.
      if (row.deletedAt === null) changedIds.add(row.id);
    } else if (action === 'undelete') added += 1;
    else if (action === 'soft-delete') removed.push(row);
  }
  // A target row today does not have at all comes back as a new row (a material is never hard-deleted, so this is the backstop for a restored database).
  for (const [id, row] of then) if (!now.has(id) && row.deletedAt === null) added += 1;
  return { counts: { changed, added, removed: removed.length }, changedIds, removed };
}

interface CustomerRatePlan {
  readonly counts: ListCounts;
  readonly changedKeys: ReadonlyMap<string, ReadonlySet<string>>;
}

function planCustomerRates(current: MasterSnapshot, target: MasterSnapshot, customerIds: ReadonlyArray<string>): CustomerRatePlan {
  const thenItems = byId(target.processItems);
  const nowCustomers = new Map(current.customerRates.map((entry) => [entry.customerId, entry.rates]));
  const targetCustomers = new Map(target.customerRates.map((entry) => [entry.customerId, entry.rates]));
  let changed = 0;
  let added = 0;
  let removed = 0;
  const changedKeys = new Map<string, Set<string>>();
  const touch = (customerId: string, itemId: string): void => {
    const set = changedKeys.get(customerId) ?? new Set<string>();
    set.add(itemId);
    changedKeys.set(customerId, set);
  };

  // Every customer row, not only those that have a cell today: one with no cell has nothing to remove or change, and gets its cells as added (a customer made while the Process Master was empty).
  for (const customerId of customerIds) {
    const rates = nowCustomers.get(customerId) ?? {};
    const wanted = targetCustomers.get(customerId);
    for (const itemId of Object.keys(rates)) {
      if (!thenItems.has(itemId)) {
        // The item goes, and its cell with it.
        removed += 1;
        touch(customerId, itemId);
      } else if (wanted !== undefined && !Object.hasOwn(wanted, itemId)) {
        // A customer the checkpoint holds: its set is the checkpoint's, so a cell the checkpoint did not list goes.
        removed += 1;
        touch(customerId, itemId);
      }
    }
    if (wanted !== undefined) {
      for (const [itemId, value] of Object.entries(wanted)) {
        if (!Object.hasOwn(rates, itemId)) added += 1;
        else if (rates[itemId] !== value) {
          changed += 1;
          touch(customerId, itemId);
        }
      }
    } else {
      // A customer the target does not hold keeps its values for the items that stay and gets the item's default for every item of the target it has no cell for (the apply's insert, which does not look at why a cell is missing).
      for (const itemId of thenItems.keys()) if (!Object.hasOwn(rates, itemId)) added += 1;
    }
  }
  return { counts: { changed, added, removed }, changedKeys };
}

function planExchangeRates(current: MasterSnapshot, target: MasterSnapshot): { readonly counts: ListCounts; readonly currencies: ReadonlySet<string> } {
  const now = new Map(current.exchangeRates.map((row) => [row.currency, row.inrValue]));
  const currencies = new Set<string>();
  for (const { currency, inrValue } of target.exchangeRates) if (now.get(currency) !== inrValue) currencies.add(currency);
  return { counts: { changed: currencies.size, added: 0, removed: 0 }, currencies };
}

function refusalsOf(input: PlanMasterRevertInput, materials: MaterialPlan | null, current: MasterSnapshot | null, target: MasterSnapshot | null): RevertRefusals {
  const materialsInUse: MaterialInUse[] = [];
  const nameCollisions: NameCollision[] = [];

  if (materials !== null && current !== null && target !== null) {
    for (const row of materials.removed) {
      const openEstimates = input.openEstimatesByMaterial.get(row.id) ?? 0;
      if (openEstimates > 0) materialsInUse.push({ name: row.materialInDrawing, openEstimates });
    }

    // A name that comes back must not be held by a row that stays. Process items: every row the target does not hold is deleted, so none stays. Materials: a row the target does not hold stays (soft-deleted, its
    // name still in the unique index) and so do the system rows. Treatments: only the system rows stay.
    const targetMaterialIds = new Set(target.materials.map((row) => row.id));
    const staying = (list: NameCollisionList): ReadonlyArray<string> => {
      if (list === 'materials') return [...current.materials.filter((row) => !targetMaterialIds.has(row.id)).map((row) => row.materialInDrawing), ...input.heldNames.materials];
      if (list === 'treatments') return input.heldNames.treatments;
      return [];
    };
    const comeBack = (list: NameCollisionList): ReadonlyArray<string> => {
      if (list === 'process-items') return target.processItems.map((row) => row.name);
      if (list === 'materials') return target.materials.map((row) => row.materialInDrawing);
      return target.treatments.map((row) => row.name);
    };
    for (const list of ['process-items', 'materials', 'treatments'] as const) {
      const held = staying(list);
      if (held.length === 0) continue;
      for (const name of comeBack(list)) if (held.some((other) => sameName(other, name))) nameCollisions.push({ list, name });
    }
  }

  return { materialsInUse: group(materialsInUse), nameCollisions: groupCollisions(nameCollisions), fieldsWithoutRate: emptyRefusalGroup<FieldWithoutRate>() };
}

function groupCollisions(rows: ReadonlyArray<NameCollision>): RefusalGroup<NameCollision> {
  if (rows.length === 0) return emptyRefusalGroup<NameCollision>();
  const ordered = [...rows].sort((a, b) => byName(a, b) || a.list.localeCompare(b.list));
  return { total: rows.length, rows: ordered.slice(0, REFUSAL_ROWS_LIMIT) };
}

/** The fields of a document that read a rate `rates` does not hold, as the Admin reads them: letter and label. In the document's order. */
function fieldsWithoutRate(document: ConfigDocument, rates: ReadonlyArray<RateReference>): ReadonlyArray<FieldWithoutRate> {
  const broken = fieldsThatDoNotRoundTrip(document, rates);
  if (broken.size === 0) return [];
  return document.fields.filter((field) => broken.has(field.id)).map((field) => ({ letter: fieldLetter(field), label: field.label }));
}

function hasRefusals(refusals: RevertRefusals): boolean {
  return refusals.materialsInUse.total > 0 || refusals.nameCollisions.total > 0 || refusals.fieldsWithoutRate.total > 0;
}

/**
 * The plan of a revert to `target`, from today's state. The result is the same for the preview and for the revert that runs under the master locks, so a preview and a revert on one base give the same counts.
 * Throws `RevertSnapshotIntegrityError` when a target that holds master data reads a rate its own master data does not hold; every other outcome is returned.
 */
export function planMasterRevert(input: PlanMasterRevertInput): MasterRevertPlan {
  const { current, target, currentMasters, targetMasters } = input;
  if ((currentMasters === null) !== (targetMasters === null)) throw new TypeError('Today\'s master data and the target\'s are both given, or neither (a configuration only checkpoint).');
  const configurationEqual = documentsEqual(current.snapshot, target.snapshot);
  const configuration = configurationEqual ? null : { copiedFrom: target.number, newVersion: current.number + 1 };

  if (currentMasters === null || targetMasters === null) return planConfigurationOnly(input, configurationEqual, configuration);

  const materials = planMaterials(currentMasters.materials, targetMasters.materials);
  const customerRates = planCustomerRates(currentMasters, targetMasters, input.customerIds);
  const exchangeRates = planExchangeRates(currentMasters, targetMasters);
  const masters: RevertMasterCounts = {
    processRates: diffById(currentMasters.processItems, targetMasters.processItems, (a, b) => a.name === b.name && a.unit === b.unit && a.defaultValue === b.defaultValue),
    customerRates: customerRates.counts,
    materials: materials.counts,
    treatments: diffById(currentMasters.treatments, targetMasters.treatments, (a, b) => a.name === b.name),
    exchangeRates: exchangeRates.counts,
  };
  if (configurationEqual && Object.values(masters).every(isUnchanged)) return { outcome: 'nothing-to-revert' };

  const refusals = refusalsOf(input, materials, currentMasters, targetMasters);
  if (hasRefusals(refusals)) return { outcome: 'refused', refusals };

  // The backstop (rule vii): the checkpoint's own formulas against the checkpoint's own Process Master.
  const integrity = fieldsWithoutRate(
    target.document,
    targetMasters.processItems.map(({ id, name }) => ({ id, name })),
  );
  if (integrity.length > 0) throw new RevertSnapshotIntegrityError(integrity);

  const changedKeys: RevertChangedKeys = {
    customerRates: customerRates.changedKeys,
    materials: materials.changedIds,
    removedMaterials: new Set(materials.removed.map((row) => row.id)),
    exchangeRates: exchangeRates.currencies,
  };
  return { outcome: 'ready', configuration, masters, changedKeys };
}
