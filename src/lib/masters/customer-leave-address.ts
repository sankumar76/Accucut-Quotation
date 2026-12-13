import { GUARD_MARK } from '@/lib/estimates/leave-entry-mark';

/**
 * Whether the history entry the page is on is the leave guard's own extra entry (the one it pushes on top of the page's entry when something is typed): it carries the guard's mark in its state
 * (CR-04 story 14.01, SQR-03).
 */
export function onGuardEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && typeof Reflect.get(state, GUARD_MARK) === 'string';
}

/**
 * Whether the page must tell the guard the address it is on (`committed()`) before the form is marked unsaved: only when the form turns unsaved with no guard entry on top. It is never told when the form
 * turns clean, or while the guard's entry is on top. The page takes `?edit=1` and `?added=1` off the address on arrival (SQR-29, ux-spec 0.51), so nothing changes the address afterwards and the guard's idea
 * of it is the address itself: a told address is a no-op. The rule stays as the safe one: a mark that the router's history writer strips after `router.refresh()` can then never make the guard see a difference
 * and step off its entry with `go(-1)`.
 */
export function mustTellGuardAddress(dirty: boolean, state: unknown): boolean {
  return dirty && !onGuardEntry(state);
}
