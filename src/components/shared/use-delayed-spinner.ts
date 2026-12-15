import { useAfterDelay } from './use-after-delay';
import { SKELETON_DELAY_MS } from './states';

/**
 * A button that starts work shows its spinner only when the work takes longer than this: the same 300 ms as the loading skeleton, one rule of UX spec section 6.0 "Loading", so it is the skeleton's constant
 * and not a second number (SQR-583-30).
 */
export const SPINNER_DELAY_MS = SKELETON_DELAY_MS;

/**
 * True once `busy` has been true for `SPINNER_DELAY_MS` without a break: the answer that comes sooner never flashes a spinner. It is the delay of a button's spinner, not the delayed skeleton of a list body
 * (`useMasterList`), so a screen that only needs the spinner takes it from here and holds no piece of a list body (DL-153, `tests/unit/customers-source-rules.test.ts`).
 */
export function useDelayedSpinner(busy: boolean): boolean {
  return useAfterDelay(busy, SPINNER_DELAY_MS);
}
