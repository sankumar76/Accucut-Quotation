import { describe, expect, it } from 'vitest';

import { installLeaveGuard, type LeaveEnv } from '@/lib/estimates/leave-guard';
import { createSaveGate } from '@/lib/estimates/save-gate';

/**
 * CR-04 story 14.01 (AQP-582, SQR-03): the portal's leave guard on the customer page. The page installs it once, tells it the address (`committed()`), and marks one gate part while the form differs from the customer.
 * What this shows is the history after a Save or Cancel, which take `?edit=1` off the address without the router: the guard's extra entry must not cost the person a second press of Back on the clean page.
 * The window is modelled (a page entry and the guard's entry above it, `go(-1)` lands on the page's own entry and fires `popstate`); the real router and browser are `customers.spec.ts` in CI. Invented addresses only.
 */

const ORIGIN = 'http://portal.test';
const EDITING = `${ORIGIN}/masters/customers/00000000-0000-4000-8000-0000000000c1?edit=1`;
const READ_ONLY = `${ORIGIN}/masters/customers/00000000-0000-4000-8000-0000000000c1`;

function customerPage() {
  const win = new EventTarget();
  const doc = new EventTarget();
  const log: string[] = [];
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
    replaceState: (state: unknown) => void (history.state = state),
    back: () => void log.push('back'),
    go: (delta: number) => {
      log.push(`go ${delta}`);
      if (delta === -1 && location.on === 'guard') {
        location.on = 'page';
        win.dispatchEvent(new Event('popstate'));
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
      // The router writes the entry that is current, then commits: the page tells the guard.
      if (replace) {
        location.pageHref = `${ORIGIN}${href}`;
        handleRef.current?.committed();
      }
    },
  });
  handleRef.current = handle;
  // The page's own order (use-customer-page.ts): tell the guard where the page is, then mark the gate.
  const mark = (dirty: boolean): void => {
    handle.committed();
    gate.mark('customer', 'form', dirty);
  };
  /** A Save or Cancel: the address loses `?edit=1` through `history.replaceState`, on the entry that is current (the guard's, once it is pushed). */
  const dropEditFromAddress = (): void => {
    if (location.on === 'guard') location.guardHref = READ_ONLY;
    else location.pageHref = READ_ONLY;
  };
  handle.committed();
  return { log, asked, location, mark, dropEditFromAddress, win };
}

describe('SQR-03: after a Save or Cancel the clean page is left with one press of Back', () => {
  it('arms on the first change: one entry is pushed, and the page is on it', () => {
    const { log, location, mark } = customerPage();
    mark(true);
    expect(log).toEqual(['push']);
    expect(location.on).toBe('guard');
  });

  it('after a Save the guard steps off its entry onto the page\'s own, which gets the new address; no question, no second entry to press Back through', () => {
    const { log, asked, location, mark, dropEditFromAddress } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    expect(log).toEqual(['push', 'go -1', `navigate replace ${READ_ONLY.slice(ORIGIN.length)}`]);
    expect(asked).toEqual([]);
    expect(location.on).toBe('page');
    expect(location.pageHref).toBe(READ_ONLY);
  });

  it('a Back on that clean page asks nothing and pushes nothing: it is the browser\'s own', () => {
    const { log, asked, win, mark, dropEditFromAddress } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    const before = [...log];
    win.dispatchEvent(new Event('popstate'));
    expect(asked).toEqual([]);
    expect(log).toEqual(before);
  });

  it('typing again after the Save arms once more, with one entry', () => {
    const { log, location, mark, dropEditFromAddress } = customerPage();
    mark(true);
    dropEditFromAddress();
    mark(false);
    log.length = 0;
    mark(true);
    expect(log).toEqual(['push']);
    expect(location.on).toBe('guard');
  });
});
