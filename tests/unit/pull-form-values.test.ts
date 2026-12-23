import { afterEach, describe, expect, it, vi } from 'vitest';

import { pullBrowserValuesIntoState, pullThenRelease } from '@/lib/ui/pull-form-values';

/**
 * DEF-205 (AQP-572, DL-663 C-2): the values typed or autofilled before React hydrated a form are brought into its state. React's own side of this (a controlled input keeps the text in the
 * DOM but its state is the first value, and no change event is raised) is read from react-dom 19.3.1 and proved in a browser by `tests/e2e/pre-hydration-submit.spec.ts`. Here the steps
 * the function takes are run against stand-ins for the parts of a control it touches.
 */

class FakeEvent {
  constructor(
    readonly type: string,
    readonly init: { readonly bubbles?: boolean } = {},
  ) {}
}

/** The class's own `value` accessor is the browser's (the prototype's, `HTMLInputElement.prototype`); the one the constructor puts on the instance is React's tracker. */
class FakeInput {
  nativeValue = '';
  readonly log: string[] = [];
  trackerValue: string;
  disabled = false;
  readOnly = false;
  set value(next: string) {
    this.nativeValue = next;
  }
  get value(): string {
    return this.nativeValue;
  }
  constructor(
    readonly tagName: string,
    readonly type: string | undefined,
    readonly defaultValue: string,
    typed: string,
  ) {
    this.nativeValue = typed;
    this.trackerValue = typed;
    // What React does at hydration: it wraps the instance's `value`, so an assignment through it also moves the tracker.
    Object.defineProperty(this, 'value', {
      configurable: true,
      get: () => this.nativeValue,
      set: (next: string) => {
        this.trackerValue = next;
        this.nativeValue = next;
        this.log.push(`tracked set ${next}`);
      },
    });
  }
  dispatchEvent(event: FakeEvent): boolean {
    // What React does with an `input` event: compare the DOM with the tracker.
    const changed = this.nativeValue !== this.trackerValue;
    this.log.push(`${event.type} ${changed ? `changed to ${this.nativeValue}` : 'unchanged'}`);
    if (changed) this.trackerValue = this.nativeValue;
    return true;
  }
}

const formOf = (...controls: unknown[]) => ({ elements: controls });
const input = (typed: string, defaultValue = '', type: string | undefined = 'text') => new FakeInput('INPUT', type, defaultValue, typed);

afterEach(() => vi.unstubAllGlobals());

describe('pullBrowserValuesIntoState', () => {
  it('C-2: text typed before hydration is raised as a change that React sees, with the typed text', () => {
    vi.stubGlobal('Event', FakeEvent);
    const email = input('ana@example.invalid');
    pullBrowserValuesIntoState(formOf(email));
    expect(email.log).toEqual(['tracked set ', 'input changed to ana@example.invalid']);
    expect(email.value).toBe('ana@example.invalid');
  });

  it('a field that holds a first value and was edited is pulled, one that was cleared too', () => {
    vi.stubGlobal('Event', FakeEvent);
    const phone = input('+99 555 0199', '+99 555 0100');
    const cleared = input('', '1 Invented Road');
    pullBrowserValuesIntoState(formOf(phone, cleared));
    expect(phone.log).toEqual(['tracked set +99 555 0100', 'input changed to +99 555 0199']);
    expect(cleared.log).toEqual(['tracked set 1 Invented Road', 'input changed to ']);
  });

  it('a field the person did not change is left alone: no write, no event', () => {
    vi.stubGlobal('Event', FakeEvent);
    const untouched = input('+99 555 0100', '+99 555 0100');
    const empty = input('');
    pullBrowserValuesIntoState(formOf(untouched, empty));
    expect(untouched.log).toEqual([]);
    expect(empty.log).toEqual([]);
  });

  it('every text-like control is pulled in document order, a textarea too', () => {
    vi.stubGlobal('Event', FakeEvent);
    const first = input('one', '', 'email');
    const second = new FakeInput('TEXTAREA', undefined, '', 'two');
    const third = input('three', '', 'password');
    pullBrowserValuesIntoState(formOf(first, second, third));
    for (const control of [first, second, third]) expect(control.log.at(-1)).toMatch(/^input changed to /);
  });

  it('a button, a hidden field, a checkbox, a file chooser, a disabled or read-only field are never touched', () => {
    vi.stubGlobal('Event', FakeEvent);
    const button = new FakeInput('BUTTON', 'submit', '', 'x');
    const hidden = input('x', '', 'hidden');
    const checkbox = input('on', '', 'checkbox');
    const file = input('x', '', 'file');
    const disabled = input('x');
    disabled.disabled = true;
    const readOnly = input('x');
    readOnly.readOnly = true;
    pullBrowserValuesIntoState(formOf(button, hidden, checkbox, file, disabled, readOnly));
    for (const control of [button, hidden, checkbox, file, disabled, readOnly]) expect(control.log).toEqual([]);
  });

  it('a select the person changed raises a change; one left on its first option raises nothing', () => {
    vi.stubGlobal('Event', FakeEvent);
    const events: string[] = [];
    const select = (selected: boolean, defaultSelected: boolean) => ({
      tagName: 'SELECT',
      value: 'b',
      options: [{ selected, defaultSelected }, { selected: !selected, defaultSelected: !defaultSelected }],
      dispatchEvent: (event: FakeEvent) => {
        events.push(event.type);
        return true;
      },
    });
    pullBrowserValuesIntoState(formOf(select(true, false)));
    expect(events).toEqual(['change']);
    events.length = 0;
    pullBrowserValuesIntoState(formOf(select(true, true)));
    expect(events).toEqual([]);
  });

  it('pulls every changed control, although the first one makes the form render again and React writes the state (the first value) back into the next control', () => {
    vi.stubGlobal('Event', FakeEvent);
    const first = input('ana@example.test');
    const second = input('Invented-pass-9!', '', 'password');
    const third = input('1 Invented Road');
    const dispatchOfFirst = first.dispatchEvent.bind(first);
    first.dispatchEvent = (event: FakeEvent): boolean => {
      const result = dispatchOfFirst(event);
      // The render that follows: each other controlled control is put back to its state, through React's tracked setter.
      for (const other of [second, third]) {
        other.nativeValue = '';
        other.trackerValue = '';
      }
      return result;
    };
    pullBrowserValuesIntoState(formOf(first, second, third));
    expect(first.log).toContain('input changed to ana@example.test');
    expect(second.log).toContain('input changed to Invented-pass-9!');
    expect(third.log).toContain('input changed to 1 Invented Road');
  });

  it('does nothing for a control it cannot read or write safely: no default value, no native setter, a select with no options', () => {
    vi.stubGlobal('Event', FakeEvent);
    const events: string[] = [];
    const record = (event: FakeEvent): boolean => {
      events.push(event.type);
      return true;
    };
    const noDefault = { tagName: 'INPUT', type: 'text', value: 'typed', dispatchEvent: record };
    const noSetter = Object.create(null, {}) as Record<string, unknown>;
    Object.assign(noSetter, { tagName: 'INPUT', type: 'text', value: 'typed', defaultValue: '', dispatchEvent: record });
    const noOptions = { tagName: 'SELECT', value: 'b', dispatchEvent: record };
    pullBrowserValuesIntoState(formOf(noDefault, noSetter, noOptions));
    expect(events).toEqual([]);
    expect(noDefault.value).toBe('typed');
    expect(noSetter['value']).toBe('typed');
  });

  it('ignores anything in `elements` that is not a control', () => {
    vi.stubGlobal('Event', FakeEvent);
    expect(() => pullBrowserValuesIntoState(formOf(null, undefined, 'x', {}, { tagName: 'INPUT' }))).not.toThrow();
  });
});

describe('pullThenRelease (QLT-03)', () => {
  it('pulls, then releases once', () => {
    vi.stubGlobal('Event', FakeEvent);
    const field = input('ana@example.test');
    const order: string[] = [];
    const watched = { tagName: field.tagName, type: field.type, value: field.value, defaultValue: '', dispatchEvent: () => order.push('pulled') > 0 };
    pullThenRelease(formOf(watched), () => order.push('released'));
    expect(order.at(-1)).toBe('released');
    expect(order.filter((step) => step === 'released')).toHaveLength(1);
  });

  it('releases the submit even when the pull throws, and lets the error through', () => {
    const throwing = {
      get elements(): ArrayLike<unknown> {
        throw new Error('a field handler failed');
      },
    };
    const release = vi.fn();
    expect(() => pullThenRelease(throwing, release)).toThrow('a field handler failed');
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('releases a form that is already gone (no element), and one with nothing to pull', () => {
    const release = vi.fn();
    pullThenRelease(null, release);
    pullThenRelease(formOf(), release);
    expect(release).toHaveBeenCalledTimes(2);
  });
});
