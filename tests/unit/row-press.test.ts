import { describe, expect, it } from 'vitest';

import { createRowPresses, rowPressOf } from '@/components/features/estimate-workspace/row-press';

/**
 * QLT-01 (DEF-174 slice 3b, round 1 of #938; ux-expert's rule, DL-594 note (4)): a press on a row of the review's tree is NOTED where it is made and acted on only after the row has really been chosen, so nothing unmounts
 * under the link's own handling (the panel taken away during the press made the browser load the address in full), and a press the leave guard took over ("Keep editing") closes nothing. The browser proof is
 * `estimate-review-tree-area.spec.ts` ("a row press at 768 and 360 px is a client navigation"); this holds the rule itself. A link and its list item are plain objects here: no document is needed. Every name is invented.
 */

const BASE = 'http://localhost/estimates/Q-2026-0001?row=1';

function link(row: string, id: string, mark = true) {
  const item = { dataset: { partRow: id } };
  const anchor = {
    href: `/estimates/Q-2026-0001?row=${row}#row-inputs`,
    closest: (selector: string) => (selector === 'li[data-part-row]' ? item : null),
  };
  return { closest: (selector: string) => (mark && selector === 'a[data-row-link]' ? anchor : null) };
}

const click = (target: unknown, over: Partial<{ button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  target,
  ...over,
});

describe('which click is a row press', () => {
  it('is the primary button on a row\'s own link: its row number is the link\'s address and its ID is the list item\'s', () => {
    expect(rowPressOf(click(link('1.2', 'node-b')), BASE)).toEqual({ id: 'node-b', row: '1.2' });
  });

  it('is not a press with a modifier or another button (the browser opens a new tab), nor on a link that is not the row\'s own (the cost details link), nor on a target with no closest()', () => {
    expect(rowPressOf(click(link('1.2', 'node-b'), { ctrlKey: true }), BASE)).toBeNull();
    expect(rowPressOf(click(link('1.2', 'node-b'), { metaKey: true }), BASE)).toBeNull();
    expect(rowPressOf(click(link('1.2', 'node-b'), { shiftKey: true }), BASE)).toBeNull();
    expect(rowPressOf(click(link('1.2', 'node-b'), { altKey: true }), BASE)).toBeNull();
    expect(rowPressOf(click(link('1.2', 'node-b'), { button: 1 }), BASE)).toBeNull();
    expect(rowPressOf(click(link('1.2', 'node-b', false)), BASE)).toBeNull();
    expect(rowPressOf(click(null), BASE)).toBeNull();
  });
});

describe('when the column closes after a row press', () => {
  it('not while the press is made: noting it changes nothing and returns nothing to act on', () => {
    const presses = createRowPresses();
    expect(presses.note({ id: 'node-b', row: '1.2' })).toBeUndefined();
    // The link's own handling has not run yet and the open row is still 1: nothing is due.
    expect(presses.arrived('1')).toBeNull();
  });

  it('when the open row has become the pressed one, once', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    expect(presses.arrived('1.2')).toEqual({ id: 'node-b', row: '1.2' });
    expect(presses.arrived('1.2')).toBeNull();
  });

  it('for a press of the row that is already open, when the link\'s own handling is done (and once)', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-a', row: '1' });
    expect(presses.settled('1')).toEqual({ id: 'node-a', row: '1' });
    expect(presses.settled('1')).toBeNull();
  });

  it('never for a press the guard took over: it asked "Leave without saving?", the open row did not change, and "Keep editing" (a click that is not a row press) leaves the press as it was', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    // The guard stopped the press, so the bubble phase never ran: nothing settled. The open row is still 1.
    presses.note(null);
    expect(presses.arrived('1')).toBeNull();
    // "Leave without saving" then opens row 1.2, and only then does the column close.
    expect(presses.arrived('1.2')).toEqual({ id: 'node-b', row: '1.2' });
  });

  it('the last press is the one that counts: two quick presses close for the second row, not the first', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    presses.note({ id: 'node-c', row: '1.3' });
    expect(presses.arrived('1.2')).toBeNull();
    expect(presses.arrived('1.3')).toEqual({ id: 'node-c', row: '1.3' });
  });

  it('QLT-18: "Keep editing" forgets the press the guard took over, so a later renumber to that row closes nothing', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    presses.clear();
    expect(presses.arrived('1.2')).toBeNull();
    expect(presses.settled('1.2')).toBeNull();
  });
});

describe('QLT-20 (below 768 px, ux-expert and master, DL-594 notes (8), (9)): the drawer closes one task after the press has been dispatched, unless the leave guard is asking about it', () => {
  it('closes for a press the guard is not asking about, at once and once, whether or not the open row has changed', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    expect(presses.afterDispatch(false)).toEqual({ id: 'node-b', row: '1.2' });
    expect(presses.afterDispatch(false)).toBeNull();
    // The row that arrives later finds nothing left to act on.
    expect(presses.arrived('1.2')).toBeNull();
  });

  it('does not close while the guard is asking (its state is read when the task runs, so a dialog that has not been drawn yet counts): the press stays, and the row arriving later closes it', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-b', row: '1.2' });
    expect(presses.afterDispatch(true)).toBeNull();
    expect(presses.arrived('1.2')).toEqual({ id: 'node-b', row: '1.2' });
  });

  it('"Leave without saving" on the row that is already open (the guard stops asking, the open row never changes): the press is released and the drawer closes', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-a', row: '1' });
    expect(presses.afterDispatch(true)).toBeNull();
    expect(presses.guardEnded()).toEqual({ id: 'node-a', row: '1' });
    expect(presses.guardEnded()).toBeNull();
  });

  it('"Keep editing" forgets the press before the guard stops asking, so nothing closes', () => {
    const presses = createRowPresses();
    presses.note({ id: 'node-a', row: '1' });
    expect(presses.afterDispatch(true)).toBeNull();
    presses.clear();
    expect(presses.guardEnded()).toBeNull();
  });
});
