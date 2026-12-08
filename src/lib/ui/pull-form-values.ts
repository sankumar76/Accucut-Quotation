/**
 * Brings the values a person typed or a browser autofilled BEFORE React hydrated a form into the form's React state (DEF-205, AQP-572, DL-663 C-2).
 *
 * The problem. A form drawn on the server is on screen before its script has run, and its fields take text at once. When React hydrates a controlled
 * input it keeps the text that is in the DOM, but its state is still the first value (`initInput` is told `isHydrating`, so it does not write `value`), and it
 * starts a "value tracker" of the DOM's own value. No change event is ever raised for that text, so the form's state does not hold it: the field shows
 * `ana@example.test` and the state is `''`. A press then sends, or refuses, the state, not the field.
 *
 * What this does, once, when the form is hydrated, and only for a control the person changed (its `value` is not its `defaultValue`; React sets `defaultValue` to the
 * state's first value at hydration):
 *   1. writes the control's `defaultValue` back through React's own `value` setter, which moves the tracker's remembered value off the typed text;
 *   2. writes the typed text through the browser's native setter, which the tracker does not see;
 *   3. dispatches an `input` event. React compares the DOM with the tracker, finds a change, and calls the field's `onChange` with the typed text.
 * That is the field's own handler running with the field's own value: the form's state is what is on screen. A `select` raises no tracker and takes a `change` event.
 *
 * It reads no value for any other purpose, stores nothing, sends nothing and touches no control the person did not change. A checkbox or a radio button is left alone: the
 * ones in forms are Radix controls, which do not exist as controls until React has run.
 */

/** The `type` of an input whose value is text a person types or a browser fills. */
const TEXT_LIKE_TYPES: ReadonlySet<string> = new Set(['text', 'email', 'password', 'tel', 'url', 'search', 'number', 'date', 'time', 'datetime-local', 'month', 'week']);

/** The part of a control the function reads and writes. Real inputs, textareas and selects have all of it; a test passes stand-ins. */
interface PullableControl {
  readonly tagName: string;
  readonly type?: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  value: string;
  readonly defaultValue?: string;
  readonly options?: ArrayLike<{ readonly selected: boolean; readonly defaultSelected: boolean }>;
  dispatchEvent(event: Event): boolean;
}

function isPullable(control: unknown): control is PullableControl {
  return typeof control === 'object' && control !== null && typeof Reflect.get(control, 'tagName') === 'string' && typeof Reflect.get(control, 'dispatchEvent') === 'function';
}

/** The setter of `value` that the browser gave the element's own kind (the one React's tracker is not wrapped around). */
function nativeValueSetter(control: object): ((value: string) => void) | undefined {
  const prototype: unknown = Object.getPrototypeOf(control);
  if (typeof prototype !== 'object' || prototype === null) return undefined;
  const setter: unknown = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  return typeof setter === 'function' ? (value) => void Reflect.apply(setter, control, [value]) : undefined;
}

function pullText(control: PullableControl): void {
  const typed = control.value;
  const first = control.defaultValue;
  if (first === undefined || typed === first) return;
  const write = nativeValueSetter(control);
  if (write === undefined) return;
  control.value = first;
  write(typed);
  control.dispatchEvent(new Event('input', { bubbles: true }));
}

function pullSelect(control: PullableControl): void {
  const options = control.options;
  if (options === undefined) return;
  const changed = Array.from(options).some((option) => option.selected !== option.defaultSelected);
  if (changed) control.dispatchEvent(new Event('change', { bubbles: true }));
}

/** See the file's comment. `form.elements` is read in document order; each control's own `onChange` runs before the next control is looked at. */
export function pullBrowserValuesIntoState(form: { readonly elements: ArrayLike<unknown> }): void {
  for (const control of Array.from(form.elements)) {
    if (!isPullable(control) || control.disabled === true || control.readOnly === true) continue;
    const tag = control.tagName.toUpperCase();
    if (tag === 'TEXTAREA' || (tag === 'INPUT' && TEXT_LIKE_TYPES.has(control.type ?? 'text'))) pullText(control);
    else if (tag === 'SELECT') pullSelect(control);
  }
}
