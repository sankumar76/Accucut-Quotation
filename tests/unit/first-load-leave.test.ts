import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIRST_LOAD_FULL_LOAD_GRACE_MS, installFirstLoadLeave, type FirstLoadGate, type FirstLoadWindow } from '@/lib/estimates/first-load-leave';
import { askToLeave, mayLeave, registerLeaveGuard, type LeaveRequest } from '@/lib/estimates/leave-registry';

/**
 * DEF-178 (AQP-544; DL-555 (A); STORY-05.08 AC-4): what stands in for the estimate page's leave guard until the guard's code is here. With no guard registered `askToLeave` answers yes at once, so the
 * fallback registers in its place: choosing another part and Sign out ask (the saves in flight first, then the browser's `confirm`), and a reload or a closing tab is answered by `beforeunload` while
 * something is unsaved. The browser cases (the guard's script held back, the three widths) are `tests/e2e/estimate-leave-loading.spec.ts`. Every name is invented.
 */

const MESSAGE = 'INVENTED-LEAVE-MESSAGE';

interface Fixture {
  readonly gate: FirstLoadGate & { dirty: boolean; clean: boolean; readonly discarded: () => number };
  readonly win: FirstLoadWindow & { readonly fire: () => Event; readonly listening: () => number; readonly timers: Array<() => void>; readonly asked: string[]; answer: boolean };
}

function fixture(): Fixture {
  let discarded = 0;
  const gate = {
    dirty: true,
    clean: false,
    isDirty: () => gate.dirty,
    settle: () => Promise.resolve(gate.clean),
    discardUnsaved: () => {
      discarded += 1;
    },
    discarded: () => discarded,
  };
  const listeners = new Set<(event: Event) => void>();
  const timers: Array<() => void> = [];
  const asked: string[] = [];
  const win = {
    answer: false,
    asked,
    timers,
    addEventListener: (_type: 'beforeunload', listener: (event: Event) => void) => void listeners.add(listener),
    removeEventListener: (_type: 'beforeunload', listener: (event: Event) => void) => void listeners.delete(listener),
    confirm: (message: string) => {
      asked.push(message);
      return win.answer;
    },
    setTimeout: (handler: () => void) => timers.push(handler),
    listening: () => listeners.size,
    /** A `beforeunload` that can be cancelled, as the browser's is. */
    fire: () => {
      const event = new Event('beforeunload', { cancelable: true });
      for (const listener of [...listeners]) listener(event);
      return event;
    },
  };
  return { gate, win };
}

const request = (extra: Partial<LeaveRequest> = {}): { readonly request: LeaveRequest; readonly proceeded: () => number; readonly cancelled: () => number } => {
  const proceed = vi.fn();
  const cancel = vi.fn();
  return { request: { proceed, cancel, ...extra }, proceeded: () => proceed.mock.calls.length, cancelled: () => cancel.mock.calls.length };
};

/** Lets the promise the fallback waits on (the gate's `settle`) and what follows it run. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const withdrawals: Array<() => void> = [];
const install = (f: Fixture): (() => void) => {
  const withdraw = installFirstLoadLeave({ gate: f.gate, win: f.win, message: MESSAGE });
  withdrawals.push(withdraw);
  return withdraw;
};
afterEach(() => {
  for (const withdraw of withdrawals.splice(0)) withdraw();
});

describe('DEF-178 (A): choosing another part or Sign out while no guard has registered', () => {
  it('asks with the browser\'s confirm, in the given words, when a value is not saved; "Cancel" stays and gives nothing up', async () => {
    const f = fixture();
    install(f);
    const asked = request();
    askToLeave(asked.request);
    await settled();
    expect(f.win.asked).toEqual([MESSAGE]);
    expect(asked.cancelled()).toBe(1);
    expect(asked.proceeded()).toBe(0);
    expect(f.gate.discarded()).toBe(0);
  });

  it('"OK" gives the typing up by the person\'s choice and lets the way out go', async () => {
    const f = fixture();
    f.win.answer = true;
    install(f);
    const asked = request();
    askToLeave(asked.request);
    await settled();
    expect(asked.proceeded()).toBe(1);
    expect(asked.cancelled()).toBe(0);
    expect(f.gate.discarded()).toBe(1);
  });

  it('asks nothing when the saves in flight left nothing unsaved, and lets the way out go', async () => {
    const f = fixture();
    f.gate.clean = true;
    install(f);
    const asked = request();
    askToLeave(asked.request);
    await settled();
    expect(f.win.asked).toEqual([]);
    expect(asked.proceeded()).toBe(1);
    expect(f.gate.discarded()).toBe(0);
  });

  it('Sign out (`mayLeave`) answers false on "Cancel" and true on "OK"', async () => {
    const f = fixture();
    install(f);
    const stay = mayLeave();
    await settled();
    expect(await stay).toBe(false);
    f.win.answer = true;
    expect(await mayLeave()).toBe(true);
  });

  it('a full page load the person chose (Sign out) is let through the browser\'s own prompt for a short while, then the prompt is back', async () => {
    const f = fixture();
    f.win.answer = true;
    install(f);
    askToLeave(request({ fullLoad: true }).request);
    await settled();
    expect(f.win.fire().defaultPrevented).toBe(false);
    expect(f.win.timers).toHaveLength(1);
    f.win.timers[0]?.();
    expect(f.win.fire().defaultPrevented).toBe(true);
    expect(FIRST_LOAD_FULL_LOAD_GRACE_MS).toBe(5_000);
  });

  it('a way out that is not a full load leaves the prompt on', async () => {
    const f = fixture();
    f.win.answer = true;
    install(f);
    askToLeave(request().request);
    await settled();
    expect(f.win.timers).toHaveLength(0);
    expect(f.win.fire().defaultPrevented).toBe(true);
  });
});

describe('DEF-178 (A): a reload or a closing tab while no guard has registered', () => {
  it('is answered by the browser\'s prompt while something is unsaved or a save is in flight', () => {
    const f = fixture();
    install(f);
    expect(f.win.fire().defaultPrevented).toBe(true);
  });

  it('is not answered when nothing is unsaved', () => {
    const f = fixture();
    f.gate.dirty = false;
    install(f);
    expect(f.win.fire().defaultPrevented).toBe(false);
  });
});

describe('DEF-178 (A): withdrawing the fallback when the guard is here', () => {
  it('takes off its listener, and leaves the registry empty so a page with nothing to protect lets the person go at once', () => {
    const f = fixture();
    const withdraw = install(f);
    expect(f.win.listening()).toBe(1);
    withdraw();
    expect(f.win.listening()).toBe(0);
    expect(f.win.fire().defaultPrevented).toBe(false);
    const asked = request();
    askToLeave(asked.request);
    expect(asked.proceeded()).toBe(1);
    expect(f.win.asked).toEqual([]);
  });

  it('never withdraws a guard that registered after it: the guard is asked, and the fallback is not', async () => {
    const f = fixture();
    const withdraw = install(f);
    const guardAsked: LeaveRequest[] = [];
    const withdrawGuard = registerLeaveGuard((asked) => guardAsked.push(asked));
    withdraw();
    const asked = request();
    askToLeave(asked.request);
    await settled();
    expect(guardAsked).toEqual([asked.request]);
    expect(f.win.asked).toEqual([]);
    withdrawGuard();
  });
});
