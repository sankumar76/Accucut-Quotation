import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApproveButton } from '@/components/features/estimate-approve/approve-button';
import { CancelButton } from '@/components/features/estimate-cancel/cancel-button';
import { MarkQuotedButton } from '@/components/features/estimate-quote/mark-quoted-button';
import { RemoveButton } from '@/components/features/estimate-remove-price/remove-button';

/**
 * DEF-171 (AQP-537, WCAG 2.2 SC 2.4.3): where keyboard focus goes when the page is drawn again and takes Approve and lock, Cancel approval, Remove price or Mark as quoted away (the estimate was ignored, sent back,
 * unlocked, approved again or had its approval cancelled in another window). The rule is the ux-expert's (ux-spec 0.90, SCR-06 "Focus after Unlock and the other action buttons"): the button's OWN target if it is
 * drawn, else the first drawn of the order (Ignored, Quoted, Approved, "total is cleared", Unlocked), else the page heading (`h1`); never the page body. A button that is still drawn is left alone, and the dialog's
 * own close keeps "own target, else the button".
 *
 * The project has no DOM library, so the three hooks the buttons use are replaced by a small hand-driven store (as in `send-back-dialog.test.ts`), with one difference: the effect's cleanup is KEPT, so the test can
 * "remove the button from the page" by calling it. The dialog (fetched on the first press in the browser) is a stand-in whose props are the callbacks a press would fire. The browser behaviour is the E2E specs. Every id is
 * the real one; the page is a stand-in `document` holding the ids that "are drawn".
 */

type Effect = { deps: readonly unknown[] | undefined; cleanup: (() => void) | undefined };
type Slots = { slots: unknown[]; cursor: number; effects: Effect[]; pending: boolean; rerender?: () => void };

const harness = vi.hoisted(() => {
  type Effect = { deps: readonly unknown[] | undefined; cleanup: (() => void) | undefined };
  type Frame = { slots: unknown[]; cursor: number; effects: Effect[]; pending: boolean; rerender?: () => void };
  let frame: Frame = { slots: [], cursor: 0, effects: [], pending: false };
  return {
    use(next: Frame): void {
      frame = next;
      frame.cursor = 0;
    },
    useState(initial: unknown): [unknown, (value: unknown) => void] {
      const mine = frame;
      const at = mine.cursor;
      mine.cursor += 1;
      if (mine.slots.length <= at) mine.slots[at] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
      const set = (value: unknown): void => {
        mine.slots[at] = typeof value === 'function' ? (value as (previous: unknown) => unknown)(mine.slots[at]) : value;
      };
      return [mine.slots[at], set];
    },
    useRef(initial: unknown): { current: unknown } {
      const mine = frame;
      const at = mine.cursor;
      mine.cursor += 1;
      if (mine.slots.length <= at) mine.slots[at] = { current: initial };
      return mine.slots[at] as { current: unknown };
    },
    useTransition(): [boolean, (run: () => void) => void] {
      const mine = frame;
      // A refresh is under way from the moment it starts until the test settles it (`Mounted.settle`).
      return [mine.pending, (run) => {
        mine.pending = true;
        run();
        // A state change draws the component again, as React does: the draw that shows the refresh as pending.
        mine.rerender?.();
      }];
    },
    useEffect(effect: () => (() => void) | void, deps?: readonly unknown[]): void {
      // An effect runs on the first draw and again when its dependencies changed (the previous run's cleanup first); the cleanups left over are what the page's redraw runs when the button goes.
      const mine = frame;
      const at = mine.cursor;
      mine.cursor += 1;
      const slot = mine.slots[at] as Effect | undefined;
      const changed = slot === undefined || deps === undefined || slot.deps === undefined || deps.some((dep, index) => !Object.is(dep, slot.deps?.[index]));
      if (!changed) return;
      slot?.cleanup?.();
      const next: Effect = { deps, cleanup: undefined };
      mine.slots[at] = next;
      mine.effects[at] = next;
      next.cleanup = effect() ?? undefined;
    },
  };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  const overrides = { useState: harness.useState, useRef: harness.useRef, useEffect: harness.useEffect, useTransition: harness.useTransition };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }));

const dialog = vi.hoisted(() => ({ Overlay: (() => null) as unknown }));
vi.mock('@/components/shared/use-first-open', () => ({
  useFirstOpen: () => ({ Overlay: dialog.Overlay, pending: false, failed: false, activate: () => undefined }),
}));

const IGNORED = 'review-ignored-notice';
const QUOTED = 'review-quoted-notice';
const APPROVED = 'review-approved-notice';
const CLEARED = 'review-cleared-notice';
const UNLOCKED = 'review-unlocked-notice';
const CANCELLED = 'review-cancelled-notice';
const PRICE_REMOVED = 'review-price-removed-notice';
const ACTIONS = 'review-actions';
const CALCULATED = 'review-calculated';
const BUTTON = 'the-button';
const HEADING = { tag: 'h1', focus: vi.fn() };

let focused: string[] = [];

/** The page as drawn: `getElementById` finds the ids that are drawn (and records which one was given focus), `querySelector('h1')` finds the heading. */
function drawn(ids: readonly string[], heading: boolean = true): void {
  focused = [];
  HEADING.focus = vi.fn(() => focused.push('h1'));
  vi.stubGlobal('document', {
    getElementById: (id: string) => (ids.includes(id) ? { id, focus: () => focused.push(id) } : null),
    querySelector: (selector: string) => (selector === 'h1' && heading ? HEADING : null),
  });
}

type Props = Record<string, (...args: never[]) => unknown>;

/** One mounted button: `props` are the dialog's callbacks, `leave()` is the page being drawn again without the button. */
interface Mounted {
  readonly props: Props;
  /** The refresh the press started is in, and the page was drawn again WITH the button still on it. */
  settle(): void;
  leave(): void;
}

function mount(button: (props: never) => unknown, props: Record<string, unknown>): Mounted {
  const frame: Slots = { slots: [], cursor: 0, effects: [], pending: false };
  const render = (): unknown => {
    harness.use(frame);
    return button(props as never);
  };
  const find = (node: unknown): Props | null => {
    if (node === null || typeof node !== 'object') return null;
    const element = node as { type?: unknown; props?: { children?: unknown } & Props };
    if (element.type === dialog.Overlay && element.props) return element.props;
    const children = element.props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const hit = find(child);
      if (hit !== null) return hit;
    }
    return null;
  };
  frame.rerender = () => void render();
  // First draw runs the effects; the dialog is "open" (fetched) from the first press, so the stand-in is drawn at once.
  render();
  const dialogProps = (): Props => {
    const hit = find(render());
    if (hit === null) throw new Error('the dialog stand-in was not drawn');
    return hit;
  };
  return {
    get props() {
      return dialogProps();
    },
    settle: () => {
      frame.pending = false;
      render();
    },
    leave: () => frame.effects.forEach((effect) => effect.cleanup?.()),
  };
}

const BASE = { id: BUTTON, label: 'x', failedLine: 'x', estimateId: 'e-1', code: 'T-1' };

const cancel = (): Mounted => mount(CancelButton as never, { ...BASE, approvalId: 'a-1', status: 'APPROVED', engineerName: 'E' });
const remove = (): Mounted => mount(RemoveButton as never, { ...BASE, approvalId: 'a-1', priceLabel: 'x' });
const quote = (): Mounted => mount(MarkQuotedButton as never, { ...BASE, customerName: 'C', download: null });
const approve = (): Mounted =>
  mount(ApproveButton as never, {
    ...BASE,
    calculationId: 'c-1',
    calculatedTotal: 'x',
    totalLetter: 'x',
    customerName: 'C',
    approvedLetter: 'x',
    warningRows: [],
    ratesLine: 'x',
    describedBy: undefined,
  });

beforeEach(() => {
  dialog.Overlay = function Stand() {
    return null;
  };
});
afterEach(() => vi.unstubAllGlobals());

const call = (props: Props, name: string): void => (props[name] as () => void)();

describe('DEF-171: the button leaves with the redraw after a refused or unanswered press', () => {
  it('Cancel approval, estimate ignored elsewhere: goes to the Ignored notice, not the page body', () => {
    const mounted = cancel();
    call(mounted.props, 'onStale');
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([IGNORED]);
  });

  it('Cancel approval, the cancel went through: goes to its own Cancelled notice', () => {
    const mounted = cancel();
    call(mounted.props, 'onCancelled');
    drawn([CANCELLED, IGNORED]);
    mounted.leave();
    expect(focused).toEqual([CANCELLED]);
  });

  it('Remove price, estimate ignored elsewhere: goes to the Ignored notice', () => {
    const mounted = remove();
    call(mounted.props, 'onStale');
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([IGNORED]);
  });

  it('Remove price, calculated and approved again elsewhere: goes to the Approved notice', () => {
    const mounted = remove();
    call(mounted.props, 'onStale');
    drawn([APPROVED]);
    mounted.leave();
    expect(focused).toEqual([APPROVED]);
  });

  it('Remove price, the removal went through: goes to its own Price removed notice', () => {
    const mounted = remove();
    call(mounted.props, 'onRemoved');
    drawn([PRICE_REMOVED, APPROVED]);
    mounted.leave();
    expect(focused).toEqual([PRICE_REMOVED]);
  });

  it.each([
    ['ignored', [IGNORED], IGNORED],
    ['unlocked', [UNLOCKED], UNLOCKED],
    ['approval cancelled (the Cancelled notice is not in the order)', [CANCELLED], 'h1'],
  ])('Mark as quoted, lost answer, then the estimate was %s elsewhere: goes to %s', (_name, ids, expected) => {
    const mounted = quote();
    call(mounted.props, 'onStale');
    drawn(ids);
    mounted.leave();
    expect(focused).toEqual([expected]);
  });

  it('Mark as quoted, the mark went through: goes to its own Quoted notice', () => {
    const mounted = quote();
    call(mounted.props, 'onMarked');
    drawn([QUOTED, IGNORED]);
    mounted.leave();
    expect(focused).toEqual([QUOTED]);
  });

  it('Mark as quoted, refused (409) and the dialog closed, estimate ignored (no action bar): goes to the Ignored notice', () => {
    const mounted = quote();
    call(mounted.props, 'onRefused');
    (mounted.props.onOpenChange as unknown as (open: boolean) => void)(false);
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([IGNORED]);
  });

  it('Mark as quoted, refused (409) and the dialog closed, unlocked or approval cancelled (action bar kept): goes to the action bar, not the order', () => {
    const mounted = quote();
    call(mounted.props, 'onRefused');
    (mounted.props.onOpenChange as unknown as (open: boolean) => void)(false);
    drawn([ACTIONS, UNLOCKED]);
    mounted.leave();
    expect(focused).toEqual([ACTIONS]);
  });

  it.each([
    ['ignored', [IGNORED], IGNORED],
    ['sent back or edited (the total is cleared)', [CLEARED], CLEARED],
    ['quoted meanwhile', [QUOTED], QUOTED],
  ])('Approve and lock, lost answer and the approval not taken, estimate %s elsewhere: goes to %s', (_name, ids, expected) => {
    const mounted = approve();
    call(mounted.props, 'onUnconfirmed');
    drawn(ids);
    mounted.leave();
    expect(focused).toEqual([expected]);
  });

  it('Approve and lock, the approval went through: goes to its own Approved notice', () => {
    const mounted = approve();
    call(mounted.props, 'onApproved');
    drawn([APPROVED, IGNORED]);
    mounted.leave();
    expect(focused).toEqual([APPROVED]);
  });

  it('Approve and lock, "Show the new figures" (B1a): keeps the Calculated line, which an ignore does not remove', () => {
    const mounted = approve();
    call(mounted.props, 'onShowFigures');
    drawn([CALCULATED, IGNORED]);
    mounted.leave();
    expect(focused).toEqual([CALCULATED]);
  });

  it('Approve and lock, "Show the new figures", the line not drawn: goes down the order, then the heading', () => {
    const mounted = approve();
    call(mounted.props, 'onShowFigures');
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([IGNORED]);
  });

  it.each([
    ['Cancel approval', cancel, 'onStale'],
    ['Remove price', remove, 'onStale'],
    ['Mark as quoted', quote, 'onStale'],
    ['Approve and lock', approve, 'onUnconfirmed'],
  ])('%s, nothing drawn that the order names: goes to the page heading, never the page body', (_name, make, callback) => {
    const mounted = make();
    call(mounted.props, callback);
    drawn([]);
    mounted.leave();
    expect(focused).toEqual(['h1']);
  });

  it.each([
    ['Cancel approval', cancel],
    ['Remove price', remove],
    ['Mark as quoted', quote],
    ['Approve and lock', approve],
  ])('%s, never pressed: the button going (a page change) moves focus nowhere', (_name, make) => {
    const mounted = make();
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([]);
  });
});

describe('DEF-171 review QLT-01: a press that ended with the button still drawn leaves nothing behind for a later removal', () => {
  it('Remove price, lost answer and the page drawn again with the button still there; then a Cancel approval goes through: Remove price moves focus nowhere', () => {
    const removeButton = remove();
    call(removeButton.props, 'onStale');
    removeButton.settle();
    drawn([CANCELLED]);
    removeButton.leave();
    expect(focused).toEqual([]);
  });

  it.each([
    ['Cancel approval', cancel, 'onStale'],
    ['Remove price', remove, 'onStale'],
    ['Mark as quoted', quote, 'onStale'],
    ['Approve and lock', approve, 'onUnconfirmed'],
    ['Approve and lock, "Show the new figures"', approve, 'onShowFigures'],
  ])('%s: after the page was drawn again with the button still there, a later removal moves focus nowhere', (_name, make, callback) => {
    const mounted = make();
    call(mounted.props, callback);
    mounted.settle();
    drawn([IGNORED, CALCULATED]);
    mounted.leave();
    expect(focused).toEqual([]);
  });

  it('while the page is still being drawn again, the button going still moves focus (the press is not over)', () => {
    const mounted = cancel();
    call(mounted.props, 'onStale');
    drawn([IGNORED]);
    mounted.leave();
    expect(focused).toEqual([IGNORED]);
  });
});

describe('DEF-171: closing the dialog keeps "own target, else the button" (the order never takes focus from a button that is drawn)', () => {
  it.each([
    ['Cancel approval', cancel, 'onStale', CANCELLED],
    ['Remove price', remove, 'onStale', PRICE_REMOVED],
    ['Mark as quoted', quote, 'onStale', QUOTED],
    ['Approve and lock', approve, 'onUnconfirmed', APPROVED],
  ])('%s: with the own target not drawn, focus goes back to the button even if the Ignored notice is drawn', (_name, make, callback, own) => {
    const mounted = make();
    call(mounted.props, callback);
    drawn([BUTTON, IGNORED]);
    const event = { preventDefault: vi.fn() };
    (mounted.props.onCloseAutoFocus as unknown as (event: unknown) => void)(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(focused).toEqual([BUTTON]);
    drawn([BUTTON, own]);
    (mounted.props.onCloseAutoFocus as unknown as (event: unknown) => void)(event);
    expect(focused).toEqual([own]);
  });
});
