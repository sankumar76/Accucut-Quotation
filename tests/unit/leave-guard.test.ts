import { describe, expect, it } from 'vitest';

import { installLeaveGuard, leavingLinkOf, type LeaveEnv, type LeaveGuardHandle } from '@/lib/estimates/leave-guard';
import { GUARD_MARK } from '@/lib/estimates/leave-entry-mark';
import { askToLeave, mayLeave, registerLeaveGuard, type LeaveRequest } from '@/lib/estimates/leave-registry';
import { createSaveGate } from '@/lib/estimates/save-gate';

/**
 * STORY-05.08 AC-4: nothing prompts when there are no unsaved changes, and with some, a closed tab, a link inside the portal, the back button and Sign out all ask first. The listeners are tried
 * against plain event targets (the node has no browser): the real page, with Next.js's router and a real history, is `tests/e2e/estimate-save.spec.ts` in CI at three widths. Invented ids only.
 */

const PART = '00000000-0000-4000-8000-0000000000d1';
const HERE = 'http://portal.test/estimates/Q-2026-0001';
const ORIGIN = 'http://portal.test';

interface Anchor {
  readonly href: string;
  readonly target: string;
  readonly hasAttribute: (name: string) => boolean;
}

const anchor = (href: string, extra: { readonly target?: string; readonly download?: boolean } = {}): Anchor => ({
  href: new URL(href, HERE).href,
  target: extra.target ?? '',
  hasAttribute: (name) => name === 'download' && extra.download === true,
});

const linkClick = (to: Anchor | null, overrides: Partial<{ button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({
  target: { closest: () => to },
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...overrides,
});

describe('AC-4: which clicks leave the page', () => {
  const location = { href: HERE, origin: ORIGIN };

  it('a plain click on a link to another page of the portal leaves, and gives the address to go to', () => {
    expect(leavingLinkOf(linkClick(anchor('/audit?page=2#top')), location)).toBe('/audit?page=2#top');
  });

  it.each([
    ['another mouse button', linkClick(anchor('/audit'), { button: 1 })],
    ['a held Ctrl, which opens a new tab', linkClick(anchor('/audit'), { ctrlKey: true })],
    ['a held Cmd', linkClick(anchor('/audit'), { metaKey: true })],
    ['a held Shift', linkClick(anchor('/audit'), { shiftKey: true })],
    ['a held Alt', linkClick(anchor('/audit'), { altKey: true })],
    ['a link that opens in another tab', linkClick(anchor('/audit', { target: '_blank' }))],
    ['a download', linkClick(anchor('/api/v1/file', { download: true }))],
    ['another site (the browser asks on its own)', linkClick(anchor('https://elsewhere.test/page'))],
    ['the address the person is on', linkClick(anchor('/estimates/Q-2026-0001'))],
    ['a different # on the same page', linkClick(anchor('/estimates/Q-2026-0001#part-form-title'))],
    ['something that is not inside a link', linkClick(null)],
  ])('does not leave for %s', (_name, click) => {
    expect(leavingLinkOf(click, location)).toBeNull();
  });

  it('reads a link that opens in the same frame as a link inside the page', () => {
    expect(leavingLinkOf(linkClick(anchor('/audit', { target: '_self' })), location)).toBe('/audit');
  });

  it('is not fooled by a target that has no closest(), such as the document itself', () => {
    expect(leavingLinkOf({ target: {}, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }, location)).toBeNull();
    expect(leavingLinkOf({ target: null, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }, location)).toBeNull();
  });
});

/**
 * A window and a document that are only event targets, with a history of the page\'s own entry (P) and, once something is typed, the guard\'s entry (G) above it. A traversal fires its `popstate`; a push puts G on
 * the address of P; a `replace` of the router writes the entry that is current; and the guard is told when the router has committed (`committed()`), as the page does from an effect.
 */
function fakePage() {
  const win = new EventTarget();
  const doc = new EventTarget();
  const location = {
    origin: ORIGIN,
    on: 'page' as 'page' | 'guard',
    pageHref: HERE,
    guardHref: HERE,
    forced: null as string | null,
    get href(): string {
      return this.forced ?? (this.on === 'page' ? this.pageHref : this.guardHref);
    },
    set href(value: string) {
      this.forced = value;
    },
  };
  const history = {
    state: { __NA: true },
    pushed: 0,
    pushedStates: [] as unknown[],
    backs: 0,
    gone: [] as number[],
    ahead: false,
    pushState: (state?: unknown) => {
      history.pushed += 1;
      history.pushedStates.push(state);
      location.guardHref = location.on === 'page' ? location.pageHref : location.guardHref;
      location.on = 'guard';
      history.ahead = false;
    },
    // The guard marks its own entry again before it steps off it (a write of the router takes the mark away): the same address, and the state it has plus the mark.
    replaceState: (state: unknown) => void (history.state = state as typeof history.state),
    back: () => void (history.backs += 1),
    go: (delta: number) => {
      history.gone.push(delta);
      if (delta === -1 && location.on === 'guard') {
        location.on = 'page';
        history.ahead = true;
        win.dispatchEvent(new Event('popstate'));
      } else if (delta === 1 && location.on === 'page' && history.ahead) {
        location.on = 'guard';
        win.dispatchEvent(new Event('popstate'));
      }
    },
  };
  const timers: Array<() => void> = [];
  const env = {
    win: Object.assign(win, { location, history, setTimeout: (handler: () => void) => timers.push(handler) }),
    doc,
  } as unknown as LeaveEnv;
  return { env, win, doc, history, timers, location };
}

function setUp(startState?: unknown) {
  const page = fakePage();
  // The first-load fallback's extra entry may already be on top when the guard installs (DEF-180): the same address as the page's own.
  if (startState !== undefined) {
    page.history.state = startState as typeof page.history.state;
    page.location.on = 'guard';
  }
  const gate = createSaveGate();
  const asked: LeaveRequest[] = [];
  const navigated: string[] = [];
  const handleRef: { current: LeaveGuardHandle | undefined } = { current: undefined };
  const handle = installLeaveGuard({
    env: page.env,
    gate,
    ask: (request) => void asked.push(request),
    navigate: (href, replace) => {
      navigated.push(replace ? `replace ${href}` : `push ${href}`);
      // The router writes the entry that is current, and then commits: the page tells the guard.
      if (replace) {
        const address = new URL(href, HERE).href;
        if (page.location.on === 'page') page.location.pageHref = address;
        else page.location.guardHref = address;
        handleRef.current?.committed();
      }
    },
  });
  handleRef.current = handle;
  const typeSomething = (): void => gate.mark(PART, 'field-j', true);
  const saveIt = (): void => gate.mark(PART, 'field-j', false);
  const click = (to: Anchor): Event => {
    // `target` is a getter on a real event, so the facts of a click are put on it as own properties.
    const event = new Event('click', { cancelable: true });
    Object.defineProperties(event, Object.fromEntries(Object.entries(linkClick(to)).map(([name, value]) => [name, { value }])));
    page.doc.dispatchEvent(event);
    return event;
  };
  const unload = (): Event => {
    const event = new Event('beforeunload', { cancelable: true });
    page.win.dispatchEvent(event);
    return event;
  };
  // A Back from the guard\'s entry lands on the page\'s own entry.
  const pressBack = (): void => {
    page.location.on = 'page';
    page.win.dispatchEvent(new Event('popstate'));
  };
  return { ...page, gate, asked, navigated, handle, typeSomething, saveIt, click, unload, pressBack };
}

describe('SQR-03: a guard that is installed before anything is typed, and told where the page is, arms when something is typed', () => {
  function installedClean() {
    const page = fakePage();
    const gate = createSaveGate();
    const handle = installLeaveGuard({ env: page.env, gate, ask: () => undefined, navigate: () => undefined });
    return { ...page, gate, handle };
  }

  it('pushes its history entry when the first change is typed, so Back lands on the guard and not on the page before', () => {
    const { gate, handle, history } = installedClean();
    handle.committed();
    expect(history.pushed).toBe(0);
    gate.mark(PART, 'form', true);
    expect(history.pushed).toBe(1);
    expect(history.pushedStates).toEqual([expect.objectContaining({ [GUARD_MARK]: HERE })]);
  });

  it('pushes it once, however many times the form is marked again', () => {
    const { gate, handle, history } = installedClean();
    handle.committed();
    gate.mark(PART, 'form', true);
    gate.mark(PART, 'form', true);
    expect(history.pushed).toBe(1);
  });

  it('a guard installed AFTER the notice is armed by `committed()`: the path the customer page used to take (install when dirty) left it unarmed', () => {
    const page = fakePage();
    const gate = createSaveGate();
    gate.mark(PART, 'form', true);
    const handle = installLeaveGuard({ env: page.env, gate, ask: () => undefined, navigate: () => undefined });
    expect(page.history.pushed).toBe(0);
    handle.committed();
    expect(page.history.pushed).toBe(1);
  });
});

describe('AC-4: a closed tab or a reload', () => {
  it('shows the browser prompt only while something is unsaved', () => {
    const { unload, typeSomething, saveIt } = setUp();
    expect(unload().defaultPrevented).toBe(false);
    typeSomething();
    expect(unload().defaultPrevented).toBe(true);
    saveIt();
    expect(unload().defaultPrevented).toBe(false);
  });

  it('shows it while a save is still in flight too, since closing the tab can cancel the request', () => {
    const { gate, unload } = setUp();
    gate.track(new Promise<void>(() => undefined));
    expect(unload().defaultPrevented).toBe(true);
  });

  it('lets one full load through after the person chose to sign out, and guards the page again after the grace period', () => {
    const { handle, unload, typeSomething, timers } = setUp();
    typeSomething();
    handle.allowFullLoad();
    expect(unload().defaultPrevented).toBe(false);
    for (const lapse of timers) lapse();
    expect(unload().defaultPrevented).toBe(true);
  });

  it('is off once the guard is removed', () => {
    const { handle, unload, typeSomething } = setUp();
    typeSomething();
    handle.remove();
    expect(unload().defaultPrevented).toBe(false);
  });
});

describe('AC-4: a link inside the portal', () => {
  it('does nothing when nothing is unsaved: the click goes on to the router', () => {
    const { click, asked } = setUp();
    expect(click(anchor('/audit')).defaultPrevented).toBe(false);
    expect(asked).toEqual([]);
  });

  it('stops the click and asks when something is unsaved; going takes the person there, staying does not', () => {
    const { click, asked, navigated, typeSomething } = setUp();
    typeSomething();
    expect(click(anchor('/audit')).defaultPrevented).toBe(true);
    expect(asked).toHaveLength(1);
    asked[0]?.cancel();
    expect(navigated).toEqual([]);
    asked[0]?.proceed();
    // The extra history entry is on top by now (typing put it there), so the link replaces it.
    expect(navigated).toEqual(['replace /audit']);
  });

  it('with the extra history entry on top, a link on a clean page replaces it instead of stacking on it, with no question (review SQR-03: no dead Back press)', () => {
    const { click, asked, navigated, typeSomething, saveIt } = setUp();
    typeSomething();
    saveIt();
    expect(click(anchor('/audit')).defaultPrevented).toBe(true);
    expect(asked).toEqual([]);
    expect(navigated).toEqual(['replace /audit']);
  });

  it('without the extra entry (nothing was ever typed) the click is left to the router, which pushes', () => {
    const { click, navigated } = setUp();
    expect(click(anchor('/audit')).defaultPrevented).toBe(false);
    expect(navigated).toEqual([]);
  });

  it('after Back asked and the extra entry was put back, a link still replaces it', () => {
    const { click, navigated, typeSomething, pressBack, asked } = setUp();
    typeSomething();
    pressBack();
    asked[0]?.cancel();
    click(anchor('/audit'));
    asked[1]?.proceed();
    expect(navigated).toEqual(['replace /audit']);
  });

  it('leaves alone a click that was never going to leave, even with something unsaved', () => {
    const { click, asked, typeSomething } = setUp();
    typeSomething();
    expect(click(anchor('https://elsewhere.test/x')).defaultPrevented).toBe(false);
    expect(click(anchor('/estimates/Q-2026-0001')).defaultPrevented).toBe(false);
    expect(asked).toEqual([]);
  });
});

describe('DEF-149, QLT-845-08 (DL-487): a link to another row of the same page, pressed while the guard is armed, steps off the guard\'s entry and gives the page\'s own entry the row\'s address', () => {
  const ROW = anchor('/estimates/Q-2026-0001?row=1.2');

  it('steps off the guard\'s entry (go(-1)), and only then has the router replace the page\'s own entry; typing again puts one fresh entry on top', () => {
    const { click, navigated, history, location, typeSomething, saveIt } = setUp();
    typeSomething();
    saveIt();
    expect(history.pushed).toBe(1);
    click(ROW);
    expect(history.gone).toEqual([-1]);
    expect(navigated).toEqual(['replace /estimates/Q-2026-0001?row=1.2']);
    // The page\'s own entry has the row\'s address now; the guard\'s old entry lies ahead of it, and the next push cuts it.
    expect(location.pageHref).toBe('http://portal.test/estimates/Q-2026-0001?row=1.2');
    typeSomething();
    expect(history.pushed).toBe(2);
    expect(location.guardHref).toBe(location.pageHref);
  });

  it('after an add (a row opened with the extra entry on top) and typing, Back asks and the way out is two steps back from the fresh entry, once', () => {
    const { click, history, typeSomething, saveIt, pressBack, asked } = setUp();
    typeSomething();
    saveIt();
    click(ROW);
    typeSomething();
    pressBack();
    expect(asked).toHaveLength(1);
    asked[0]?.proceed();
    expect(history.gone).toEqual([-1, -2]);
  });

  it('a link to another page takes the guard away with it: nothing stays armed for the page that follows', () => {
    const { click, history, typeSomething, saveIt } = setUp();
    typeSomething();
    saveIt();
    click(anchor('/audit'));
    typeSomething();
    // The guard acts only on addresses of its own page: once the router has taken the address to another page, nothing is pushed on it (DL-487 (2) (i)).
    expect(history.pushed).toBe(1);
  });

  it('QLT-845-34: after a way out that takes the person away has been sent (the flag is set, going away), a landing or a commit on this page, or a click, says the person is still here and clears it; a landing on another page does not', () => {
    const { gate, location, win, click, handle } = setUp();
    gate.setLeaving(true, true);
    // The way out's own traversal lands on another page: nothing is cleared.
    location.forced = 'http://portal.test/queue';
    win.dispatchEvent(new Event('popstate'));
    expect(gate.isLeaving()).toBe(true);
    location.forced = null;
    // A commit of this page: the way out did not go anywhere.
    handle.committed();
    expect(gate.isLeaving()).toBe(false);
    gate.setLeaving(true, true);
    // Any click of the person's on this page: a link to another page that nobody guards (nothing is unsaved, the guard is not armed), so the fake document needs nothing more.
    click(anchor('/audit'));
    expect(gate.isLeaving()).toBe(false);
  });

  it('with no leave under way a click, a commit of this page and a landing on it leave the flags clear: they never set a leave, so the Recalculate redraw has nothing to wait for', () => {
    const { gate, location, win, click, handle } = setUp();
    expect(gate.isLeaving()).toBe(false);
    click(anchor('/audit'));
    handle.committed();
    location.forced = null;
    win.dispatchEvent(new Event('popstate'));
    expect(gate.isLeaving()).toBe(false);
    expect(gate.isLeaveAway()).toBe(false);
  });

  it('QLT-845-32: a request made by a link says whether it keeps the person on this page: a link to another row does, a link to another page does not', () => {
    const { click, typeSomething, asked } = setUp();
    typeSomething();
    click(anchor('/estimates/Q-2026-0001?row=1.2'));
    click(anchor('/audit'));
    expect(asked.map((request) => request.samePage === true)).toEqual([true, false]);
  });

  it('an owed write never blocks arming (DL-488 (i)): the fields are held while the router has not written the row, and a key that gets through anyway is guarded at once; the write that lands later is the repair\'s', () => {
    const page = fakePage();
    const gate = createSaveGate();
    const held: boolean[] = [];
    const handle = installLeaveGuard({
      env: page.env,
      gate,
      ask: () => undefined,
      // The router asked to replace has not committed yet.
      navigate: () => undefined,
      onInputHeld: (now) => void held.push(now),
    });
    gate.mark(PART, 'field-j', true);
    gate.mark(PART, 'field-j', false);
    expect(page.history.pushed).toBe(1);
    const event = new Event('click', { cancelable: true });
    Object.defineProperties(event, Object.fromEntries(Object.entries(linkClick(anchor('/estimates/Q-2026-0001?row=1.2'))).map(([name, value]) => [name, { value }])));
    page.doc.dispatchEvent(event);
    // The step off has landed on the page\'s own entry; the router has not written the row\'s address on it yet: the form is told to hold its fields (DL-488 (iv)).
    expect(held).toEqual([true]);
    // A key that got through (the end of the hold on the fields): the entry is pushed at once, on the address the page has (the row on screen's), and an owed write does not stop it.
    gate.mark(PART, 'field-j', true);
    expect(page.history.pushed).toBe(2);
    page.location.pageHref = 'http://portal.test/estimates/Q-2026-0001?row=1.2';
    handle.committed();
    expect(page.history.pushed).toBe(2);
  });

  it('two row links, the second after the guard has stepped off: only the first is the guard\'s; typing then pushes one entry, and the way out is two steps back from it', () => {
    const { click, history, typeSomething, saveIt, pressBack, asked } = setUp();
    typeSomething();
    saveIt();
    click(anchor('/estimates/Q-2026-0001?row=1.2'));
    click(anchor('/estimates/Q-2026-0001?row=1.3'));
    typeSomething();
    expect(history.pushed).toBe(2);
    pressBack();
    asked[0]?.proceed();
    expect(history.gone).toEqual([-1, -2]);
  });

  it('"Keep editing" keeps the guard armed: a later Back asks again', () => {
    const { typeSomething, pressBack, asked } = setUp();
    typeSomething();
    pressBack();
    asked[0]?.cancel();
    pressBack();
    expect(asked).toHaveLength(2);
  });
});

describe('AC-4: the back button', () => {
  it('puts one extra entry on the history when something first becomes unsaved, and not another while it stays so', () => {
    const { history, typeSomething, saveIt } = setUp();
    expect(history.pushed).toBe(0);
    typeSomething();
    saveIt();
    typeSomething();
    expect(history.pushed).toBe(1);
  });

  it('asks on Back while something is unsaved, puts the entry back so Back asks again, and goes two steps back if the person leaves', () => {
    const { history, asked, typeSomething, pressBack } = setUp();
    typeSomething();
    pressBack();
    expect(asked).toHaveLength(1);
    expect(history.pushed).toBe(2);
    expect(history.gone).toEqual([]);
    asked[0]?.proceed();
    expect(history.gone).toEqual([-2]);
  });

  it('stays on the page when the person chooses to keep editing: nothing is traversed', () => {
    const { history, asked, typeSomething, pressBack } = setUp();
    typeSomething();
    pressBack();
    asked[0]?.cancel();
    expect(history.gone).toEqual([]);
    expect(history.backs).toBe(0);
  });

  it('passes Back on at once, without asking, when everything was saved after the entry was made', () => {
    const { history, asked, typeSomething, saveIt, pressBack } = setUp();
    typeSomething();
    saveIt();
    pressBack();
    expect(asked).toEqual([]);
    expect(history.backs).toBe(1);
  });

  it('does not touch a Back that was never from its own entry (nothing was unsaved while it was pressed), and leaves a different address alone', () => {
    const { history, asked, win, pressBack, typeSomething } = setUp();
    pressBack();
    expect(history.backs).toBe(0);
    typeSomething();
    (win as unknown as { location: { href: string } }).location.href = 'http://portal.test/audit';
    pressBack();
    expect(asked).toEqual([]);
    expect(history.backs).toBe(0);
  });
});

describe('AC-4: the registry that Sign out and a change of part ask through', () => {
  it('lets the person go at once when no guard is registered', async () => {
    await expect(mayLeave()).resolves.toBe(true);
  });

  it('hands the request to the registered guard, which decides; the answer is what the person chose', async () => {
    const seen: LeaveRequest[] = [];
    const withdraw = registerLeaveGuard((request) => void seen.push(request));
    const answer = mayLeave();
    expect(seen).toHaveLength(1);
    expect(seen[0]?.fullLoad).toBe(true);
    seen[0]?.cancel();
    await expect(answer).resolves.toBe(false);
    withdraw();
  });

  it('a withdrawn guard no longer asks, and an older guard cannot withdraw a newer one', () => {
    const calls: string[] = [];
    const first = registerLeaveGuard(() => void calls.push('first'));
    const second = registerLeaveGuard(() => void calls.push('second'));
    first();
    askToLeave({ proceed: () => undefined, cancel: () => undefined });
    expect(calls).toEqual(['second']);
    second();
    let went = false;
    askToLeave({ proceed: () => void (went = true), cancel: () => undefined });
    expect(went).toBe(true);
  });
});

describe('DEF-180 (AQP-546, DL-573): the first-load fallback extra entry is on top when the guard installs', () => {
  const FALLBACK_ENTRY = { __NA: true, [GUARD_MARK]: HERE };

  it('is taken as the guard own: nothing more is pushed, so the history stays the page entry and one above it', () => {
    const { history, typeSomething } = setUp(FALLBACK_ENTRY);
    typeSomething();
    expect(history.pushed).toBe(0);
  });

  it('Back asks, and the way out is two steps back from the fresh entry, so it lands on the page before and not on the estimate again', () => {
    const { history, typeSomething, pressBack, asked } = setUp(FALLBACK_ENTRY);
    typeSomething();
    pressBack();
    expect(asked).toHaveLength(1);
    // The guard puts its entry back on the page own before it asks: that is the one entry above the page own.
    expect(history.pushed).toBe(1);
    asked[0]?.proceed();
    expect(history.gone).toEqual([-2]);
  });

  it('"Keep editing" stays, and another Back asks again', () => {
    const { history, typeSomething, pressBack, asked } = setUp(FALLBACK_ENTRY);
    typeSomething();
    pressBack();
    asked[0]?.cancel();
    expect(history.gone).toEqual([]);
    pressBack();
    expect(asked).toHaveLength(2);
  });

  it('with nothing unsaved by then, one Back passes the press on', () => {
    const { history, typeSomething, saveIt, pressBack, asked } = setUp(FALLBACK_ENTRY);
    typeSomething();
    saveIt();
    pressBack();
    expect(asked).toHaveLength(0);
    expect(history.backs).toBe(1);
  });

  it.each([
    ['another row of the page', 'http://portal.test/estimates/Q-2026-0001?row=9'],
    ['another page', 'http://portal.test/audit'],
    ['no address at all', 7],
  ])('does NOT take a mark for %s: it pushes its own entry, as with no mark', (_name, mark) => {
    const { history, typeSomething } = setUp({ __NA: true, [GUARD_MARK]: mark });
    typeSomething();
    expect(history.pushed).toBe(1);
  });

  it('writes the same key, and the address of the page, on the entry it pushes itself (the key is the one the fallback writes)', () => {
    const { history, typeSomething } = setUp();
    typeSomething();
    expect(history.pushedStates[0]).toMatchObject({ [GUARD_MARK]: HERE });
  });

  it('with no entry of the fallback on top, nothing is changed at install', () => {
    const { history, typeSomething } = setUp();
    expect(Reflect.get(history.state, GUARD_MARK)).toBeUndefined();
    typeSomething();
    expect(history.pushed).toBe(1);
  });
});
