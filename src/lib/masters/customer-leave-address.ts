import { GUARD_MARK } from '@/lib/estimates/leave-entry-mark';

/**
 * Whether the history entry the page is on is the leave guard's own extra entry (the one it pushes on top of the page's entry when something is typed): it carries the guard's mark in its state. A Save or Cancel
 * takes `?edit=1` off the address of the entry that is current, which is that one, and a reload of it then shows the page read-only (CR-04 story 14.01, SQR-03).
 */
export function onGuardEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && typeof Reflect.get(state, GUARD_MARK) === 'string';
}

/**
 * Whether the page must tell the guard the address it is on (`committed()`) before the form is marked unsaved. It must when the form turns unsaved with no guard entry on top: the address may have been
 * changed without the router (a Cancel with nothing typed, the "was added" query), and the guard arms only at the address it believes is on screen. It must not when the guard's entry is already on top, and it
 * is never told at the moment the form turns clean: the guard would read the Save's change of address as another row, step off its entry with `go(-1)` and leave the page's own entry (`?edit=1`) current until the
 * router's write lands, so a reload in that time opened the form again (the customer page and `pre-hydration-submit` after a Save). With the entry left alone, the address on screen is the one the Save wrote
 * and nothing is in flight, and the next Back is passed on by the guard as it is for any clean page.
 */
export function mustTellGuardAddress(dirty: boolean, state: unknown): boolean {
  return dirty && !onGuardEntry(state);
}
