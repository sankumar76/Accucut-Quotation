/**
 * The press on a row of the review's parts tree, as the column reads it (DEF-174 slice 3b, QLT-01). The rows are links that the page follows itself, so a press is only NOTED here, in the capture phase, with nothing
 * changed (a panel that unmounts during the press took the link away before its own handling had run, and the browser then loaded the address in full). The column closes after the row has really been chosen: when the
 * open row has become the pressed one (`arrived`), or, for a press of the row that is already open, when the link's own handling is done (`settled`, in the bubble phase, which a press the leave guard took over never reaches).
 */

export interface RowPress {
  /** The row's ID, from its list item (`data-part-row`). */
  readonly id: string;
  /** The row's number, from the link's address (`?row=1.2`): what the page calls the open row. */
  readonly row: string;
}

interface PressLike {
  readonly button: number;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly target: unknown;
}

interface LinkLike {
  readonly href: string;
  readonly closest: (selector: string) => { readonly dataset: Readonly<Record<string, string | undefined>> } | null;
}

interface TargetLike {
  readonly closest: (selector: string) => LinkLike | null;
}

const isTargetLike = (value: unknown): value is TargetLike => typeof value === 'object' && value !== null && 'closest' in value && typeof value.closest === 'function';

/** The row a click presses, or null: only the primary button without a modifier (a new tab is the browser's), on a row's own link (`data-row-link`; the cost details link of the same row is not it). */
export function rowPressOf(event: PressLike, base: string): RowPress | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !isTargetLike(event.target)) return null;
  const link = event.target.closest('a[data-row-link]');
  if (link === null) return null;
  const id = link.closest('li[data-part-row]')?.dataset['partRow'];
  const row = new URL(link.href, base).searchParams.get('row');
  return id === undefined || row === null ? null : { id, row };
}

/** What the column remembers between the press and the row being chosen. Holds no state of the page and changes nothing. */
export function createRowPresses(): {
  readonly note: (press: RowPress | null) => void;
  /** The link's own handling is done and the pressed row is the open one: the press to act on, once. */
  readonly settled: (openRow: string | null) => RowPress | null;
  /** The open row has changed: the press to act on if it is the pressed row, once. */
  readonly arrived: (openRow: string | null) => RowPress | null;
  /** "Keep editing" (or Escape on the guard's dialog): the press the guard took over is forgotten. */
  readonly clear: () => void;
  /** Below 768 px, one task after the press was dispatched (the link has handled it by then): the press to act on, unless the leave guard is asking about it (then it stays for `arrived` or `guardEnded`). */
  readonly afterDispatch: (asking: boolean) => RowPress | null;
  /** The guard has stopped asking ("Leave without saving", or the question was never needed): the press that was kept for it, once. */
  readonly guardEnded: () => RowPress | null;
} {
  let pressed: RowPress | null = null;
  const take = (openRow: string | null): RowPress | null => {
    if (pressed === null || pressed.row !== openRow) return null;
    const press = pressed;
    pressed = null;
    return press;
  };
  const release = (): RowPress | null => {
    const press = pressed;
    pressed = null;
    return press;
  };
  return {
    // A click that is not a row press leaves the last one as it was: "Keep editing" and "Leave without saving" are clicks too, and the second must still find the press it was asked about.
    note: (press) => {
      if (press !== null) pressed = press;
    },
    settled: take,
    arrived: take,
    clear: () => {
      pressed = null;
    },
    afterDispatch: (asking) => (asking ? null : release()),
    guardEnded: release,
  };
}
