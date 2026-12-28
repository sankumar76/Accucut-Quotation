/**
 * The types of a revert to a checkpoint that holds master data (CR-03, AQP-671 task T1; ADR-022 Decision 3 and Addendum 1 points 1, 2 and 5; sizing note section 2). **The agreed shapes**: the revert (C3-3a), its preview
 * (C3-3b) and the dialog (C3-5) are all written against this file, so a change here is a change to all three. The pure plan that fills them (`revert-plan.ts`) and the set-based apply are C3-3a's; the preview calls
 * the same plan the revert runs, never a copy, so the list counts the Admin consents to are the counts the revert makes (AC-CR3-8, AC-C33b-3).
 *
 * Pure types and two small constants. Nothing here holds a value of a master: counts, names, IDs and letters only (NFR-002, NFR-036). A name that appears in a refusal is the row's own name, which the Admin typed.
 */

/** What a revert changes in one list. An exchange rate is never added or removed (a rate the checkpoint had as "not set" is kept), so its `added` and `removed` are always 0. */
export interface ListCounts {
  readonly changed: number;
  readonly added: number;
  readonly removed: number;
}

/** The five lists of the master data, named as the preview's answer names them (Addendum 1 point 1). `processRates` is the Process Master's items (name, unit, default). */
export interface RevertMasterCounts {
  readonly processRates: ListCounts;
  readonly customerRates: ListCounts;
  readonly materials: ListCounts;
  readonly treatments: ListCounts;
  readonly exchangeRates: ListCounts;
}

/**
 * Which keys the revert changes, for the estimate counts of the preview (C3-3b reads them; AC-C33b-4). They are read against `calculations.master_snapshot` (customer ID, rate item IDs, material IDs, exchange rates)
 * in one grouped statement with no value read.
 *  - `customerRates`: customer ID to the set of Process Master item IDs whose value for that customer changes;
 *  - `materials`: IDs of materials whose values change (not the removed ones);
 *  - `removedMaterials`: IDs of materials the revert soft-deletes (a material added after the checkpoint), for the locked-estimate count and refusal (a);
 *  - `exchangeRates`: currencies whose value changes.
 */
export interface RevertChangedKeys {
  readonly customerRates: ReadonlyMap<string, ReadonlySet<string>>;
  readonly materials: ReadonlySet<string>;
  readonly removedMaterials: ReadonlySet<string>;
  readonly exchangeRates: ReadonlySet<string>;
}

/** The longest list a refusal group shows (the same limit as the estimate-use lists, `ESTIMATE_USE_LIMIT`). The screen says "and N more" when `total` is larger. */
export const REFUSAL_ROWS_LIMIT = 10;

/** A group of refusals: how many there are, and at most `REFUSAL_ROWS_LIMIT` of them in name order. A group with `total` 0 is not drawn. */
export interface RefusalGroup<Row> {
  readonly total: number;
  readonly rows: ReadonlyArray<Row>;
}

/** (a) A material the revert would remove (added after the checkpoint) is used by an open estimate (Draft or Prepared, BR-053). Names and a count only. */
export interface MaterialInUse {
  readonly name: string;
  readonly openEstimates: number;
}

/** The lists whose names can collide when a restored name comes back (customer rates are keyed by ID and cannot). */
export type NameCollisionList = 'process-items' | 'materials' | 'treatments';

/** (b) A name the revert brings back is held by a row that is not in the checkpoint. */
export interface NameCollision {
  readonly list: NameCollisionList;
  readonly name: string;
}

/** (c) A field of the target reads a rate today's Process Master no longer has: the R2 refusal, kept for a configuration only checkpoint (its column letter and label in the target). */
export interface FieldWithoutRate {
  readonly letter: string;
  readonly label: string;
}

/** The three refusal groups of the 422 `REVERT_REFUSED` and of the preview's `refused` outcome. They are all known before the password, and a refused revert writes nothing. */
export interface RevertRefusals {
  readonly materialsInUse: RefusalGroup<MaterialInUse>;
  readonly nameCollisions: RefusalGroup<NameCollision>;
  readonly fieldsWithoutRate: RefusalGroup<FieldWithoutRate>;
}

/** What the revert does to the set-up: the target's configuration is stored as a new version. `null` in `RevertPlanReady` when the target's configuration equals today's (a revert that changes master data only). */
export interface ConfigurationCopy {
  readonly copiedFrom: number;
  readonly newVersion: number;
}

/** The estimate counts of the preview (C3-3b). Counts only: no estimate name, no figure. They are not part of the base, so they can differ between the preview and the revert (Addendum 1 point 2). */
export interface RevertEstimateCounts {
  readonly draft: number;
  readonly prepared: number;
  readonly lockedBlocked: number;
}

/** The base the Admin consents to, and the revert sends back: today's configuration number, and the identity of today's master data (`hashRevertBase`: an opaque SHA-256, never shown or logged; `null` for a configuration only target). */
export interface RevertBase {
  readonly version: number;
  readonly masterState: string | null;
}

/**
 * The outcome of the pure plan, in the order of the checks (Addendum 1 point 5): the target is today's state, or a refusal names rows, or the revert is ready with what it will change.
 * `masters` and `changedKeys` are `null` for a configuration only target, whose revert touches no master. `configuration` is `null` when the set-up is unchanged.
 */
export type MasterRevertPlan =
  | { readonly outcome: 'nothing-to-revert' }
  | { readonly outcome: 'refused'; readonly refusals: RevertRefusals }
  | {
      readonly outcome: 'ready';
      readonly configuration: ConfigurationCopy | null;
      readonly masters: RevertMasterCounts | null;
      readonly changedKeys: RevertChangedKeys | null;
    };

/** The scope of a checkpoint as the list and the preview name it. */
export type CheckpointScope = 'configuration-and-masters' | 'configuration-only';

/**
 * The input of the one function that names the automatic "Before revert" checkpoint (AQP-672 / C3-3b writes it, in `src/lib/config/`; C3-3a calls it, AC-C33a-8). `at` is the revert transaction's own time, read once
 * (`formatIst` writes it); `attempt` is 1 for the first try and 2, 3 ... when the name is already held by a visible checkpoint (the name gets " (2)", " (3)"; up to 20, then an integrity error). It returns the name,
 * at most 100 code points. Pure.
 */
export interface AutomaticCheckpointNameInput {
  readonly targetName: string;
  readonly at: Date;
  readonly attempt: number;
}
export type AutomaticCheckpointNamer = (input: AutomaticCheckpointNameInput) => string;

/** The answer of a revert that succeeded (Addendum 1 point 1, "Revert body and answer"): the counts it made, and the checkpoint that undoes it. */
export interface RevertResult {
  readonly scope: CheckpointScope;
  readonly configuration: { readonly copiedFrom: number; readonly version: number } | null;
  readonly masters: RevertMasterCounts | null;
  readonly estimates: RevertEstimateCounts | null;
  readonly undoCheckpointId: string;
}

/** A group with nothing in it. */
export function emptyRefusalGroup<Row>(): RefusalGroup<Row> {
  return { total: 0, rows: [] };
}

/** Counts of a list the revert leaves alone. */
export const NO_CHANGES: ListCounts = { changed: 0, added: 0, removed: 0 };
