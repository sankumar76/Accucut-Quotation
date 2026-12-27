import { describeRevertAfter, type RevertAuditAfter } from './revert';

/**
 * What the audit entry of a revert keeps and says about master data (CR-03, AQP-673 C3-4; ADR-022 Decision 3 "Audit"; ux-spec SCR-21 for CR-03, part 6, and the SCR-16 mock-up). Pure: no database, no clock.
 *
 * **Counts only.** A revert entry holds, per list, how many rows changed, were added and were removed, and whether the target held master data at all. It has no key for a rate, a price, a name or a formula (NFR-002, NFR-042):
 * the values go in the `master.*` entries, one per changed master record, which the Admin reads in the same history. The shapes below are the stored JSON; `audit-events.ts` holds the matching schemas. They are the same five lists and the
 * same three counts as the revert's plan (`RevertMasterCounts` in `revert-plan-types.ts`), so the plan's counts are handed to the entry as they are.
 */

/** The five lists, in the order the dialog, the notice and the history name them. */
export const REVERT_AUDIT_LISTS = ['processRates', 'customerRates', 'materials', 'treatments', 'exchangeRates'] as const;
export type RevertAuditList = (typeof REVERT_AUDIT_LISTS)[number];

/** The words of each list in the history (ux-spec SCR-21 for CR-03, "After a revert": the same five names the notice uses). */
export const REVERT_AUDIT_LIST_LABELS: Readonly<Record<RevertAuditList, string>> = {
  processRates: 'Process rates',
  customerRates: 'Customer rates',
  materials: 'Materials',
  treatments: 'Treatment / Color list',
  exchangeRates: 'Exchange rates',
};

/** What a revert did to one list. An exchange rate is never added or removed, so for it `added` and `removed` are 0. */
export interface RevertAuditListCounts {
  readonly changed: number;
  readonly added: number;
  readonly removed: number;
}

export type RevertAuditCounts = Readonly<Record<RevertAuditList, RevertAuditListCounts>>;

/**
 * The `after` of a revert entry written from CR-03 on. `copiedFrom` is `null` when the target's fields and formulas equal today's, so no new version was made and `version` is the one that stays. `masters` is `false`
 * for a configuration only target, and then `counts` is `null`; with `masters` true, `counts` holds the five lists. (An entry written before CR-03 has neither key: see `RevertAuditAfter` in `revert.ts`.)
 */
export interface RevertAuditAfterWithMasters {
  readonly version: number;
  readonly copiedFrom: number | null;
  readonly masters: boolean;
  readonly counts: RevertAuditCounts | null;
}

/** The two stored forms an entry can have. The log is immutable, so the older one stays readable for good. */
export type RevertAuditAfterStored = RevertAuditAfter | RevertAuditAfterWithMasters;

/**
 * How many master cells and currencies a revert changed in all: the total the notice and the counts of the entry give. It is **not** the number of `master.*` entries: the revert writes one entry per master **record**
 * changed (AC-C34-2; ADR-022 Addendum 4 point 2 (b)), so a customer with two changed rates is one entry and the pair of exchange rates is one entry, however many of their cells and currencies this counts.
 */
export function changedRowTotal(counts: RevertAuditCounts): number {
  return REVERT_AUDIT_LISTS.reduce((sum, list) => sum + counts[list].changed + counts[list].added + counts[list].removed, 0);
}

function listWords(list: RevertAuditList, counts: RevertAuditListCounts): string {
  return `${REVERT_AUDIT_LIST_LABELS[list]} ${String(counts.changed)} changed, ${String(counts.added)} added, ${String(counts.removed)} removed`;
}

/**
 * `Master data restored (CR-03), as counts: Process rates 2 changed, 0 added, 0 removed; Materials 1 changed, 0 added, 1 removed` (SCR-16 mock-up): only the lists that changed, in the dialog's order. `null` when no list
 * changed, because then there is nothing to say.
 */
export function describeRevertMasterCounts(counts: RevertAuditCounts): string | null {
  const changed = REVERT_AUDIT_LISTS.filter((list) => counts[list].changed + counts[list].added + counts[list].removed > 0);
  if (changed.length === 0) return null;
  return `Master data restored (CR-03), as counts: ${changed.map((list) => listWords(list, counts[list])).join('; ')}`;
}

/** The words that stand for a revert that made no new version (the fields and formulas did not change, so only master data did). */
function describeKeptVersion(version: number): string {
  return `Version ${String(version)} stays (the fields and formulas did not change)`;
}

function hasMasterKeys(after: RevertAuditAfterStored): after is RevertAuditAfterWithMasters {
  return 'masters' in after;
}

/**
 * The after column of a revert entry in SCR-16: `Version 9 (from version 7)` as before CR-03, followed by `. Master data restored (CR-03), as counts: ...` when lists changed. A configuration only revert, and a revert
 * with master data where no list differed, say nothing more. The counts are the revert's own, counted inside it.
 */
export function describeRevertEntryAfter(after: RevertAuditAfterStored): string {
  if (!hasMasterKeys(after)) return describeRevertAfter(after);
  const version = after.copiedFrom === null ? describeKeptVersion(after.version) : describeRevertAfter({ version: after.version, copiedFrom: after.copiedFrom });
  const masters = after.masters && after.counts !== null ? describeRevertMasterCounts(after.counts) : null;
  return masters === null ? version : `${version}. ${masters}`;
}
