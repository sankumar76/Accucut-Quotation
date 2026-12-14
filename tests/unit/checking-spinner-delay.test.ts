import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHECKING_SPINNER_DELAY_MS } from '@/components/features/masters/customer-import-texts';

import { renderHook } from '../support/hook-harness';

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), ...(await import('../support/hook-harness')).reactHooks }));

const { useAfterDelay } = await import('@/components/shared/use-after-delay');

/**
 * The checking spinner of the import's Preview button shows from 300 ms (SQR-583-11; ux-spec 0.11.8 "Interactions": "a spinner shows from 300 ms", and the Loading rule of section 6.0). The screen uses the shared
 * `useAfterDelay` with `CHECKING_SPINNER_DELAY_MS` and the `reading` state, so this is that wiring under fake timers: off at once, on after 300 ms of reading, never shown for a check that answers sooner, and off
 * again when the check ends.
 */

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  // The shared hook reads `window.setTimeout`; the unit tests run in Node, where the global object stands for it.
  vi.stubGlobal('window', globalThis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the delay of the checking spinner', () => {
  it('is 300 ms', () => {
    expect(CHECKING_SPINNER_DELAY_MS).toBe(300);
  });

  it('is off at once, on after 300 ms of reading, and off again when the reading ends', () => {
    const props = { reading: true };
    const hook = renderHook(({ reading }: { reading: boolean }) => useAfterDelay(reading, CHECKING_SPINNER_DELAY_MS), props);
    expect(hook.render()).toBe(false);
    vi.advanceTimersByTime(CHECKING_SPINNER_DELAY_MS - 1);
    expect(hook.render()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(hook.render()).toBe(true);
    props.reading = false;
    expect(hook.render()).toBe(false);
  });

  it('a check that answers inside 300 ms never shows it, and no timer is left running', () => {
    const props = { reading: true };
    const hook = renderHook(({ reading }: { reading: boolean }) => useAfterDelay(reading, CHECKING_SPINNER_DELAY_MS), props);
    hook.render();
    vi.advanceTimersByTime(100);
    props.reading = false;
    expect(hook.render()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(hook.render()).toBe(false);
  });

  it('leaving the screen while reading clears the timer', () => {
    const hook = renderHook(({ reading }: { reading: boolean }) => useAfterDelay(reading, CHECKING_SPINNER_DELAY_MS), { reading: true });
    hook.render();
    expect(vi.getTimerCount()).toBe(1);
    hook.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
