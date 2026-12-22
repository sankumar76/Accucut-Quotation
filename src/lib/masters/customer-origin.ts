/**
 * Where a customer came from, as the customer page's origin line shows it (CR-04 story 14.01, AQP-594; AC-4; architecture note `cr04-customer-master-sizing.md` r7, section 4.4). The line is read from the
 * customer's **latest** audit entry only: it shows when that entry is the add or the restore made by the Excel import, and any later entry for the customer (a hand edit, a reset to defaults, another
 * import's update, or a Process Master default change that moves one of its rates) hides it, because that entry is then the latest. A customer added by hand, one added before CR-04, and one with no
 * entry at all show no line and no error. Pure, so the rule is tested on invented audit rows.
 */

/** The latest entry as the repository reads it: the event, the state after, and when it was written. */
export interface CustomerAuditStampLike {
  readonly event: string;
  readonly after: unknown;
  readonly createdAt: Date;
}

export type CustomerOriginKind = 'added' | 'restored';

export interface CustomerOrigin {
  readonly kind: CustomerOriginKind;
  /** The entry's own `created_at`: the line says when, in IST. */
  readonly at: Date;
}

const ADDED_EVENT = 'master.created';
const RESTORED_EVENT = 'master.restored';

function stateSaysImport(after: unknown): boolean {
  return typeof after === 'object' && after !== null && 'via' in after && after.via === 'import';
}

/** The origin of a customer from its latest audit entry, or `null` when the page shows no line. */
export function customerOriginFrom(latest: CustomerAuditStampLike | null): CustomerOrigin | null {
  if (latest === null) return null;
  if (latest.event === ADDED_EVENT && stateSaysImport(latest.after)) return { kind: 'added', at: latest.createdAt };
  // A restore is always made by the import (the state's `via` is 'import'; the event itself says so).
  if (latest.event === RESTORED_EVENT) return { kind: 'restored', at: latest.createdAt };
  return null;
}
