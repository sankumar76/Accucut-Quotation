import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { controlIdFor, NEXT_FIELD, PART_FORM_ATTRIBUTE, PART_FORM_TITLE_ID } from '@/components/features/estimate-workspace/field-ids';
import { focusFieldWhenPresent, focusFirstField, MAX_ATTEMPTS, RETRY_MILLISECONDS } from '@/components/features/estimate-workspace/focus-field';
import { cancelPendingTitleFocus, focusFormTitleWhenPresent } from '@/components/features/estimate-workspace/focus-form-title';

/**
 * AQP-339 AC-5: Enter on a part puts focus on the first field that can be typed into, and when the fields' code arrives after the key press (`PartFields` is fetched after the page is up) it still
 * lands there, waiting and giving up quietly after about two seconds. The document is a stand-in with the one method the helpers use, so the test runs with no browser; the browser path (three
 * widths) is `tests/e2e/estimate-form.spec.ts` and `tests/e2e/estimate-tree.spec.ts`.
 */

interface FakeControl {
  focus: () => void;
  matches: (selector: string) => boolean;
}

const FIRST_FIELD_SELECTOR = `[${PART_FORM_ATTRIBUTE}] ${NEXT_FIELD}`;
const PART_ID = 'part-1';
const FIELD_ID = 'part-name';

let present: FakeControl | null = null;
let queries: string[] = [];

const control = (focused: string[], name: string, disabled = false): FakeControl => ({
  focus: () => focused.push(name),
  matches: (selector) => disabled && selector === ':disabled',
});

beforeEach(() => {
  present = null;
  queries = [];
  vi.useFakeTimers();
  vi.stubGlobal('window', { setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms) });
  vi.stubGlobal('CSS', { escape: (value: string) => value });
  vi.stubGlobal('document', {
    querySelector: (selector: string) => {
      queries.push(selector);
      if (selector === FIRST_FIELD_SELECTOR) return present;
      // The form of one part, with the control of one field inside it.
      return present === null ? null : { querySelector: (inner: string) => (inner === `#${controlIdFor(FIELD_ID)}` ? present : null) };
    },
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('focusFirstField (AQP-339 AC-5)', () => {
  it('focuses the first typeable field at once when the form is on the page', () => {
    const focused: string[] = [];
    present = control(focused, 'first');
    focusFirstField();
    expect(focused).toEqual(['first']);
    expect(queries).toEqual([FIRST_FIELD_SELECTOR]);
  });

  it('waits for the fields when their code arrives after the key press, then focuses the first one once', () => {
    const focused: string[] = [];
    focusFirstField();
    vi.advanceTimersByTime(RETRY_MILLISECONDS * 5);
    expect(focused).toEqual([]);
    present = control(focused, 'first');
    vi.advanceTimersByTime(RETRY_MILLISECONDS);
    expect(focused).toEqual(['first']);
    vi.advanceTimersByTime(RETRY_MILLISECONDS * MAX_ATTEMPTS);
    expect(focused).toEqual(['first']);
  });

  it('gives up quietly after about two seconds when the fields never arrive', () => {
    const focused: string[] = [];
    expect(() => focusFirstField()).not.toThrow();
    vi.advanceTimersByTime(RETRY_MILLISECONDS * MAX_ATTEMPTS * 2);
    expect(queries).toHaveLength(MAX_ATTEMPTS);
    expect(RETRY_MILLISECONDS * MAX_ATTEMPTS).toBe(2000);
    present = control(focused, 'late');
    vi.advanceTimersByTime(RETRY_MILLISECONDS * 10);
    expect(focused).toEqual([]);
  });
});

describe('focusFieldWhenPresent (STORY-05.09, unchanged by AQP-339)', () => {
  it('focuses the field inside the form of the part once it is there', () => {
    const focused: string[] = [];
    focusFieldWhenPresent(PART_ID, FIELD_ID);
    expect(focused).toEqual([]);
    present = control(focused, 'field');
    vi.advanceTimersByTime(RETRY_MILLISECONDS);
    expect(focused).toEqual(['field']);
  });

  it('skips a disabled control and keeps waiting', () => {
    const focused: string[] = [];
    present = control(focused, 'field', true);
    focusFieldWhenPresent(PART_ID, FIELD_ID);
    vi.advanceTimersByTime(RETRY_MILLISECONDS * 3);
    expect(focused).toEqual([]);
    present = control(focused, 'enabled');
    vi.advanceTimersByTime(RETRY_MILLISECONDS);
    expect(focused).toEqual(['enabled']);
  });
});

/** An element with the focus that lies inside one layer (a role and a data-state), answering `closest` the way the browser does for a list of `[role="x"]` and `[role="x"][data-state="y"]` selectors. */
const insideLayer = (role: string, state: string): { closest: (selector: string) => object | null } => ({
  closest: (selector) =>
    selector.split(',').some((part) => {
      const found = /^\[role="(\w+)"\](?:\[data-state="(\w+)"\])?$/.exec(part.trim());
      return found !== null && found[1] === role && (found[2] === undefined || found[2] === state);
    })
      ? {}
      : null,
});

describe('focusFormTitleWhenPresent (AQP-490, DEF-133; AQP-509, DEF-153: when the form arrives, with no time cap)', () => {
  const TITLE_SELECTOR_OF = (partId: string): string => `[${PART_FORM_ATTRIBUTE}][data-part-id="${partId}"] #${PART_FORM_TITLE_ID}`;
  const TITLE_SELECTOR = TITLE_SELECTOR_OF(PART_ID);

  /** The titles on the page, by part. */
  let titles: Record<string, FakeControl | null> = {};
  let active: unknown = null;
  /** Every observer the page has made, and whether it still watches; and the listeners the document has, by type. */
  let observers: Array<{ readonly callback: () => void; live: boolean }> = [];
  let listeners: Map<string, Set<() => void>> = new Map();

  class FakeObserver {
    private readonly entry: { readonly callback: () => void; live: boolean };
    constructor(callback: () => void) {
      this.entry = { callback, live: true };
      observers.push(this.entry);
    }
    observe(): void {}
    disconnect(): void {
      this.entry.live = false;
    }
  }

  /** The page changed under the observers (the form of the part arrived, or any other change). */
  const pageChanged = (): void => {
    for (const entry of [...observers]) if (entry.live) entry.callback();
  };
  /** The person's focus moved to a control (a focus event reaches the document). */
  const focusMoved = (): void => {
    for (const listener of [...(listeners.get('focusin') ?? [])]) listener();
  };
  const watching = (): number => observers.filter((entry) => entry.live).length + [...listeners.values()].reduce((sum, set) => sum + set.size, 0);

  beforeEach(() => {
    titles = {};
    active = null;
    observers = [];
    listeners = new Map();
    vi.stubGlobal('MutationObserver', FakeObserver);
    vi.stubGlobal('document', {
      get activeElement() {
        return active;
      },
      documentElement: {},
      addEventListener: (type: string, listener: () => void) => void listeners.set(type, (listeners.get(type) ?? new Set()).add(listener)),
      removeEventListener: (type: string, listener: () => void) => void listeners.get(type)?.delete(listener),
      querySelector: (selector: string) => {
        queries.push(selector);
        const part = Object.keys(titles).find((id) => selector === TITLE_SELECTOR_OF(id));
        return part === undefined ? null : (titles[part] ?? null);
      },
    });
  });

  afterEach(() => {
    cancelPendingTitleFocus();
  });

  it('focuses the title of the form of this part, never a field, once the form is on the page', () => {
    const focused: string[] = [];
    titles[PART_ID] = control(focused, 'title');
    focusFormTitleWhenPresent(PART_ID);
    expect(focused).toEqual(['title']);
    expect(queries).toEqual([TITLE_SELECTOR]);
    expect(watching()).toBe(0);
  });

  it('looks inside the form of this part only (data-part-id), so the title of the form that was open before is not taken', () => {
    const focused: string[] = [];
    titles['other-part'] = control(focused, 'the other title');
    focusFormTitleWhenPresent(PART_ID);
    pageChanged();
    expect(focused).toEqual([]);
    expect(queries.every((query) => query === TITLE_SELECTOR)).toBe(true);
  });

  it('a late arrival gets the focus: the form comes after 10 s (a slow read) and the title is focused the moment it is there, once', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent(PART_ID);
    // No timer is involved at all: nothing is polled and nothing gives up.
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(focused).toEqual([]);
    pageChanged();
    expect(focused).toEqual([]);
    titles[PART_ID] = control(focused, 'title');
    pageChanged();
    expect(focused).toEqual(['title']);
    // It is done: the page watches nothing, and a later change focuses nothing again.
    expect(watching()).toBe(0);
    pageChanged();
    expect(focused).toEqual(['title']);
  });

  it('a form that arrives an hour later still gets the title: there is no time after which it lets go', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent(PART_ID);
    vi.advanceTimersByTime(60 * 60 * 1000);
    titles[PART_ID] = control(focused, 'title');
    pageChanged();
    expect(focused).toEqual(['title']);
  });

  it('does not take the focus once the person has moved it to another control since the press', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent(PART_ID);
    expect(watching()).toBeGreaterThan(0);
    focusMoved();
    // It let go at once, and watches nothing more.
    expect(watching()).toBe(0);
    titles[PART_ID] = control(focused, 'title');
    pageChanged();
    expect(focused).toEqual([]);
  });

  it('does not take the focus from a menu or a dialog that is open when the form arrives, and lets go', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent(PART_ID);
    active = insideLayer('menu', 'open');
    titles[PART_ID] = control(focused, 'title');
    pageChanged();
    expect(focused).toEqual([]);
    expect(watching()).toBe(0);
  });

  it('does not take the focus from a menu or a dialog that is already open at the press: it stops looking at once', () => {
    const focused: string[] = [];
    active = insideLayer('dialog', 'open');
    titles[PART_ID] = control(focused, 'title');
    focusFormTitleWhenPresent(PART_ID);
    expect(focused).toEqual([]);
    expect(queries).toEqual([]);
    expect(watching()).toBe(0);
  });

  it('focus still inside the closing drawer: the title takes the focus (only an OPEN menu or dialog is a place the person moved on to)', () => {
    const focused: string[] = [];
    titles[PART_ID] = control(focused, 'title');
    // The drawer that the tap is closing: a dialog whose state is already "closed". The selector must not find it.
    active = insideLayer('dialog', 'closed');
    focusFormTitleWhenPresent(PART_ID);
    expect(focused).toEqual(['title']);
  });

  it('still takes the focus when it is on the page or on something that is not in a menu or a dialog', () => {
    const focused: string[] = [];
    titles[PART_ID] = control(focused, 'title');
    active = { closest: () => null };
    focusFormTitleWhenPresent(PART_ID);
    expect(focused).toEqual(['title']);
  });

  it('a second open replaces the first: only the part opened last gets the title', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent('part-1');
    focusFormTitleWhenPresent('part-2');
    // The first open's watching ended with the second: one observer and one listener only.
    expect(watching()).toBe(2);
    titles['part-1'] = control(focused, 'title of part 1');
    pageChanged();
    expect(focused).toEqual([]);
    titles['part-2'] = control(focused, 'title of part 2');
    pageChanged();
    expect(focused).toEqual(['title of part 2']);
    expect(watching()).toBe(0);
  });

  it('is cleared when the tree goes (unmount): the title that comes afterwards is not taken', () => {
    const focused: string[] = [];
    focusFormTitleWhenPresent(PART_ID);
    cancelPendingTitleFocus();
    expect(watching()).toBe(0);
    titles[PART_ID] = control(focused, 'title');
    pageChanged();
    expect(focused).toEqual([]);
  });
});
