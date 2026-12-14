import { useAfterDelay } from './use-after-delay';

/** A button that starts work shows its spinner only when the work takes longer than this (UX spec section 6.0 "Loading": 300 ms; the import's checking button, SQR-583-11). */
export const SPINNER_DELAY_MS = 300;

/**
 * True once `busy` has been true for `SPINNER_DELAY_MS` without a break: the answer that comes sooner never flashes a spinner. It is the delay of a button's spinner, not the delayed skeleton of a list body
 * (`useMasterList`), so a screen that only needs the spinner takes it from here and holds no piece of a list body (DL-153, `tests/unit/customers-source-rules.test.ts`).
 */
export function useDelayedSpinner(busy: boolean): boolean {
  return useAfterDelay(busy, SPINNER_DELAY_MS);
}
