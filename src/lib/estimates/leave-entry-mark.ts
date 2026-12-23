/**
 * The mark the leave guard puts in the `history.state` of its own extra history entry, with the address of the page's own entry below it. A traversal that lands on an entry with it (Forward onto the guard's old entry, which
 * lies ahead after a step off) tells the guard it is above the page's own entry again, which no address can: the two share one until the router has written the row's. A write of the router replaces the state and takes the
 * mark with it; the guard then goes by the addresses alone, as before.
 *
 * It is a file of its own so that the guard (`leave-guard.ts`, a lazy script) and the first-load fallback (`first-load-leave.ts`, in the page's first load, which writes the same mark on the entry it puts there while the
 * guard's code is on its way, DEF-180) name the key once, and the first load does not import the guard.
 */
export const GUARD_MARK = 'leaveGuardEntryAbove';

/**
 * The address the page's own entry has, when the entry the page is on carries the guard's mark for THIS page: the mark is a string and its path and query are the page's (the comparison of DL-487, which ignores a `#`).
 * Null for any other state, and for a mark of another row or another page, which is then ignored. Both the guard (when it installs) and the first-load fallback (when it installs) take an entry like that as the extra entry
 * that is already on top of the page's own, and push none of their own (DL-573).
 */
export function adoptableMark(state: unknown, href: string): string | null {
  if (typeof state !== 'object' || state === null) return null;
  const mark: unknown = Reflect.get(state, GUARD_MARK);
  if (typeof mark !== 'string') return null;
  try {
    const marked = new URL(mark, href);
    const here = new URL(href);
    return marked.pathname === here.pathname && marked.search === here.search ? mark : null;
  } catch {
    return null;
  }
}
