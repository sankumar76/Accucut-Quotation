import { GUARD_MARK } from '@/lib/estimates/leave-entry-mark';

/**
 * Whether the customer page opens in edit mode: the payload says so (`startInEdit`, from the `?edit=1` it was rendered for) and the address the router holds says so too. A page restored by Back or Forward
 * is drawn from the payload its entry was first rendered for, which still says `?edit=1`, while the entry's address was made plain on arrival; it must open read-only (SQR-29, ux-spec 0.51).
 */
export function opensInEdit(startInEdit: boolean, editParam: string | null): boolean {
  return startInEdit && editParam === '1';
}

/**
 * The notice a page arrived with and the focus it starts with: the payload's notice only when the address the router holds also says `added` (SQR-32, ux-spec 0.52). A page restored by Back or Forward is drawn from the
 * payload of its first arrival with the plain address, and it is the plain read-only page: no notice, nothing announced, and no notice focus pending (focus is the title's, as after any route change).
 */
export function arrivalNotice<T>(payloadNotice: T | null, addedParam: string | null): { readonly notice: T | null; readonly noticeFocus: 0 | 1 } {
  return payloadNotice !== null && addedParam === '1' ? { notice: payloadNotice, noticeFocus: 1 } : { notice: null, noticeFocus: 0 };
}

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
