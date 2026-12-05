import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIRST_LOAD_FULL_LOAD_GRACE_MS, installFirstLoadLeave, type FirstLoadDocument, type FirstLoadGate, type FirstLoadWindow } from '@/lib/estimates/first-load-leave';
import { FULL_LOAD_GRACE_MS } from '@/lib/estimates/leave-guard';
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
  readonly doc: FirstLoadDocument & { readonly listening: () => number; readonly click: (event: Event) => void };
}

const PAGE = 'https://portal.invented.test/estimates/Q-2026-0318?row=1.1#row-inputs';

interface LinkFixture {
  readonly event: Event & { defaultPrevented: boolean };
  readonly pressed: () => number;
  readonly stopped: () => number;
}

/** A click on a link, as plain facts (the suite has no DOM): where the link leads, and what the click carries. `onPress` is what pressing the link again does. */
function linkClick(href: string, extra: { readonly button?: number; readonly ctrlKey?: boolean; readonly target?: string } = {}, onPress: () => void = () => undefined): LinkFixture {
  let pressed = 0;
  let stopped = 0;
  const anchor = {
    href: new URL(href, PAGE).href,
    target: extra.target ?? '',
    hasAttribute: () => false,
    click: () => {
      pressed += 1;
      onPress();
    },
  };
  const event = {
    target: { closest: () => anchor },
    button: extra.button ?? 0,
    metaKey: false,
    ctrlKey: extra.ctrlKey ?? false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    preventDefault: () => {
      event.defaultPrevented = true;
    },
    stopImmediatePropagation: () => {
      stopped += 1;
    },
  };
  return { event: event as unknown as Event & { defaultPrevented: boolean }, pressed: () => pressed, stopped: () => stopped };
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
    location: { href: PAGE, origin: new URL(PAGE).origin },
    /** A `beforeunload` that can be cancelled, as the browser's is. */
    fire: () => {
      const event = new Event('beforeunload', { cancelable: true });
      for (const listener of [...listeners]) listener(event);
      return event;
    },
  };
  const clickListeners = new Set<(event: Event) => void>();
  const doc = {
    addEventListener: (_type: 'click', listener: (event: Event) => void, capture: boolean) => {
      expect(capture, 'the click is taken in the capture phase, before the router\'s link sees it').toBe(true);
      clickListeners.add(listener);
    },
    removeEventListener: (_type: 'click', listener: (event: Event) => void) => void clickListeners.delete(listener),
    listening: () => clickListeners.size,
    click: (event: Event) => {
      for (const listener of [...clickListeners]) listener(event);
    },
  };
  return { gate, win, doc };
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
  const withdraw = installFirstLoadLeave({ gate: f.gate, win: f.win, doc: f.doc, message: MESSAGE });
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

describe('DEF-178 (A, QLT-01): a link inside the portal while no guard has registered', () => {
  it('to another page, with a value not saved: the click is stopped, the person is asked, and "Cancel" keeps them on the page', async () => {
    const f = fixture();
    install(f);
    const link = linkClick('/queue');
    f.doc.click(link.event);
    expect(link.event.defaultPrevented).toBe(true);
    expect(link.stopped()).toBe(1);
    await settled();
    expect(f.win.asked).toEqual([MESSAGE]);
    expect(link.pressed()).toBe(0);
    expect(f.gate.discarded()).toBe(0);
  });

  it('"OK" gives the typing up by the person\'s choice and presses the same link again, and that press is not asked about twice', async () => {
    const f = fixture();
    f.win.answer = true;
    install(f);
    const again = linkClick('/queue');
    const link = linkClick('/queue', {}, () => f.doc.click(again.event));
    f.doc.click(link.event);
    await settled();
    expect(f.gate.discarded()).toBe(1);
    expect(link.pressed()).toBe(1);
    expect(again.event.defaultPrevented).toBe(false);
    expect(f.win.asked).toEqual([MESSAGE]);
  });

  it('presses the link with no question when the saves in flight left nothing unsaved', async () => {
    const f = fixture();
    f.gate.clean = true;
    f.gate.dirty = true;
    install(f);
    const link = linkClick('/queue');
    f.doc.click(link.event);
    await settled();
    expect(f.win.asked).toEqual([]);
    expect(link.pressed()).toBe(1);
  });

  it.each([
    { what: 'nothing is unsaved', href: '/queue', dirty: false, extra: {} },
    { what: 'a link to another row of this page (the page asks through the registry)', href: '/estimates/Q-2026-0318?row=2#row-inputs', dirty: true, extra: {} },
    { what: 'a link to a place on this page', href: '#main', dirty: true, extra: {} },
    { what: 'a link to another site', href: 'https://other.invented.test/queue', dirty: true, extra: {} },
    { what: 'a click with Ctrl held (a new tab)', href: '/queue', dirty: true, extra: { ctrlKey: true } },
    { what: 'a click with the middle button', href: '/queue', dirty: true, extra: { button: 1 } },
    { what: 'a link that opens elsewhere', href: '/queue', dirty: true, extra: { target: '_blank' } },
  ])('is left alone: $what', async ({ href, dirty, extra }) => {
    const f = fixture();
    f.gate.dirty = dirty;
    install(f);
    const link = linkClick(href, extra);
    f.doc.click(link.event);
    await settled();
    expect(link.event.defaultPrevented).toBe(false);
    expect(link.stopped()).toBe(0);
    expect(f.win.asked).toEqual([]);
  });

  it('is not taken once the fallback is withdrawn (the guard is here and takes it)', () => {
    const f = fixture();
    const withdraw = install(f);
    expect(f.doc.listening()).toBe(1);
    withdraw();
    expect(f.doc.listening()).toBe(0);
  });
});

describe('DEF-178 (A, QLT-02): a second request while the first waits on the saves in flight', () => {
  it('ends the first and asks once: the person is not asked twice, and the first way out is not taken', async () => {
    const f = fixture();
    f.win.answer = true;
    install(f);
    const first = request();
    const second = request();
    askToLeave(first.request);
    askToLeave(second.request);
    await settled();
    expect(first.cancelled()).toBe(1);
    expect(first.proceeded()).toBe(0);
    expect(second.proceeded()).toBe(1);
    expect(f.win.asked).toEqual([MESSAGE]);
    expect(f.gate.discarded()).toBe(1);
  });

  it('asks nothing when the typing was saved while the saves finished (the question is re-checked before it is put)', async () => {
    const f = fixture();
    install(f);
    const asked = request();
    const settling = vi.spyOn(f.gate, 'settle').mockImplementation(() => {
      f.gate.dirty = false;
      return Promise.resolve(false);
    });
    askToLeave(asked.request);
    await settled();
    expect(settling).toHaveBeenCalledTimes(1);
    expect(f.win.asked).toEqual([]);
    expect(asked.proceeded()).toBe(1);
  });
});

describe('DEF-178 (A, QLT-04): the grace the fallback gives a sign-out', () => {
  it('is the guard\'s own, so the two cannot drift apart', () => {
    expect(FIRST_LOAD_FULL_LOAD_GRACE_MS).toBe(FULL_LOAD_GRACE_MS);
  });
});

describe('DEF-178 (A, QLT-05): a guard that never registers (its script failed)', () => {
  it('leaves the fallback asking for a way out, a link and a closing tab, for as long as the page stands', async () => {
    const f = fixture();
    install(f);
    expect(f.win.fire().defaultPrevented).toBe(true);
    askToLeave(request().request);
    f.doc.click(linkClick('/queue').event);
    await settled();
    expect(f.win.asked).toEqual([MESSAGE]);
  });
});
