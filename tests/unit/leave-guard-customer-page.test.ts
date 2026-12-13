import { describe, expect, it } from 'vitest';

import { GUARD_MARK } from '@/lib/estimates/leave-entry-mark';
import { installLeaveGuard, type LeaveEnv } from '@/lib/estimates/leave-guard';
import { createSaveGate } from '@/lib/estimates/save-gate';
import { mustTellGuardAddress, onGuardEntry } from '@/lib/masters/customer-leave-address';

/**
 * CR-04 story 14.01 (AQP-582, SQR-03): the portal's leave guard on the customer page. The page installs it once, tells it the address (`committed()`) when the form turns unsaved and no guard entry is on top, and marks
 * one gate part while the form differs from the customer. What this shows is the history after a Save or Cancel, which take `?edit=1` off the address of the entry that is current without the router: a reload at any moment
 * after it must show the page read-only (customers.spec and pre-hydration-submit), and the guard's extra entry must not cost the person a second press of Back.
 * The window is modelled with a traversal that lands LATER than the call, as a browser's does (`go(-1)` only queues; `settle()` lands it), so a step the guard makes in the background shows as pending work. The real router and
 * browser are the E2E specs in CI. Invented addresses only.
 */

const ORIGIN = 'http://portal.test';
const EDITING = `${ORIGIN}/masters/customers/00000000-0000-4000-8000-0000000000c1?edit=1`;
const READ_ONLY = `${ORIGIN}/masters/customers/00000000-0000-4000-8000-0000000000c1`;

function customerPage() {
  const win = new EventTarget();
  const doc = new EventTarget();
  const log: string[] = [];
  const pending: Array<() => void> = [];
  const location = {
    origin: ORIGIN,
    on: 'page' as 'page' | 'guard',
    pageHref: EDITING,
    guardHref: EDITING,
    get href(): string {
      return this.on === 'page' ? this.pageHref : this.guardHref;
    },
  };
  const history = {
    state: { __NA: true } as unknown,
    pushState: (state?: unknown) => {
      log.push('push');
      location.guardHref = location.pageHref;
      location.on = 'guard';
      history.state = state;
    },
    // The router, and the page's own `replaceState` of the address, write the entry that is current.
    replaceState: (state: unknown) => void (history.state = state),
    back: () => void log.push('back'),
    go: (delta: number) => {
      log.push(`go ${delta}`);
      if (delta === -1 && location.on === 'guard') {
        pending.push(() => {
          location.on = 'page';
          win.dispatchEvent(new Event('popstate'));
        });
      }
    },
  };
  const env = { win: Object.assign(win, { location, history, setTimeout: () => 0 }), doc } as unknown as LeaveEnv;
  const gate = createSaveGate();
  const asked: string[] = [];
  const handleRef: { current: ReturnType<typeof installLeaveGuard> | undefined } = { current: undefined };
  const handle = installLeaveGuard({
    env,
    gate,
    ask: () => void asked.push('ask'),
    navigate: (href, replace) => {
      log.push(`navigate ${replace ? 'replace' : 'push'} ${href}`);
      // The router answers later too: its write lands on the entry that is current when `settle()` is called.
      pending.push(() => {
        if (replace) {
          if (location.on === 'page') location.pageHref = `${ORIGIN}${href}`;
          else location.guardHref = `${ORIGIN}${href}`;
          handleRef.current?.committed();
        }
      });
    },
  });
  handleRef.current = handle;
  handle.committed();
  // The page's own order (use-customer-page.ts): tell the guard where the page is only when `mustTellGuardAddress` says so, then mark the gate.
  const mark = (dirty: boolean): void => {
    if (mustTellGuardAddress(dirty, history.state)) handle.committed();
    gate.mark('customer', 'form', dirty);
  };
  /** A Save or Cancel: the address loses `?edit=1` through `history.replaceState`, on the entry that is current (the guard's, once it is pushed). */
  const dropEditFromAddress = (): void => {
    if (location.on === 'guard') location.guardHref = READ_ONLY;
    else location.pageHref = READ_ONLY;
  };
  /** Everything the browser and the router still owe lands now, as it does after a moment. */
  const settle = (): void => {
    while (pending.length > 0) pending.shift()?.();
  };
  return { log, asked, location, mark, dropEditFromAddress, win, settle, pending, history };
}

describe('SQR-03: after a Save or Cancel the clean page shows read-only at once and is left with one press of Back', () => {
  it('arms on the first change: one entry is pushed, carrying the guard\'s mark, and the page is on it', () => {
    const { log, location, mark } = customerPage();
    mark(true);
    expect(log).toEqual(['push']);
    expect(location.on).toBe('guard');
  });

  it('after a Save the address on screen is read-only AT ONCE and nothing is in flight that could put `?edit=1` back (a reload at any moment shows the number as text)', () => {
    const { log, asked, location, mark, dropEditFromAddress, pending } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    expect(location.href).toBe(READ_ONLY);
    expect(log).toEqual(['push']);
    expect(pending).toEqual([]);
    expect(asked).toEqual([]);
  });

  it('whatever lands later, the address stays read-only', () => {
    const { location, mark, dropEditFromAddress, settle } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    settle();
    expect(location.href).toBe(READ_ONLY);
  });

  it('a Back on that clean page asks nothing and is passed on once: the person leaves with one press', () => {
    const { log, asked, win, location, mark, dropEditFromAddress, settle } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    // Back from the guard's entry lands on the page's own entry, which still carries the address the form was opened with.
    location.on = 'page';
    win.dispatchEvent(new Event('popstate'));
    settle();
    expect(asked).toEqual([]);
    expect(log).toEqual(['push', 'back']);
  });

  it('typing again after the Save needs no second entry: the guard\'s is still on top, and a Back from it asks', () => {
    const { log, asked, location, win, mark, dropEditFromAddress, settle } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    mark(true);
    settle();
    expect(log).toEqual(['push']);
    expect(location.on).toBe('guard');
    location.on = 'page';
    win.dispatchEvent(new Event('popstate'));
    expect(asked).toEqual(['ask']);
  });

  it('a Cancel with nothing typed (no guard entry) takes `?edit=1` off the page\'s own entry; typing afterwards still arms, because the guard is told the address then', () => {
    const { log, location, mark, dropEditFromAddress } = customerPage();
    dropEditFromAddress();
    expect(location.pageHref).toBe(READ_ONLY);
    mark(true);
    expect(log).toEqual(['push']);
    expect(location.on).toBe('guard');
  });
});

describe('SQR-29: a refresh after the Save strips the guard\'s mark from the entry state', () => {
  it('the next change does not step the guard off its entry: no go(-1) is queued, nothing is asked, and the address stays read-only', () => {
    const { log, asked, location, history, mark, dropEditFromAddress, settle } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    // `router.refresh()`: the router's history writer replaces the entry's state with its own and drops the guard's mark.
    history.replaceState({ __NA: true });
    mark(true);
    settle();
    expect(log).toEqual(['push']);
    expect(asked).toEqual([]);
    expect(location.href).toBe(READ_ONLY);
  });
});

describe('the guard\'s entry is told apart by its mark', () => {
  it('is the guard entry only when the state carries the mark, and the page is told the address only when it turns unsaved with no guard entry on top', () => {
    const marked = { __NA: true, [GUARD_MARK]: 'http://portal.test/x' };
    expect(onGuardEntry(marked)).toBe(true);
    expect(onGuardEntry({ __NA: true })).toBe(false);
    expect(onGuardEntry(null)).toBe(false);
    expect(mustTellGuardAddress(true, { __NA: true })).toBe(true);
    expect(mustTellGuardAddress(true, marked)).toBe(false);
    expect(mustTellGuardAddress(false, { __NA: true })).toBe(false);
    expect(mustTellGuardAddress(false, marked)).toBe(false);
  });
});
