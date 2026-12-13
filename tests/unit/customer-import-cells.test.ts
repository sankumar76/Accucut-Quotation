import { describe, expect, it } from 'vitest';

import { readCellValue, textOf } from '@/lib/masters/customer-import-cells';

/**
 * Reading cells of every ExcelJS value kind (STORY-14.02 AC-4; DL-738 (c); sizing r7 3.3 "Cell reading"). The values below are what ExcelJS gives for `cell.value`; every one is invented.
 */

const text = (value: string) => ({ kind: 'text', text: value });
const unreadable = (why: string) => ({ kind: 'unreadable', why });

describe('empty cells', () => {
  it.each([[null], [undefined], [''], ['   '], ['\t \n'], [{ richText: [] }], [{ richText: [{ text: '  ' }] }]])('%j is empty', (value) => {
    expect(readCellValue(value)).toEqual({ kind: 'empty' });
  });
});

describe('text cells (AC-4)', () => {
  it('are trimmed and kept as typed, leading zeros included', () => {
    expect(readCellValue('  EXPUMP  ')).toEqual(text('EXPUMP'));
    expect(readCellValue('012345')).toEqual(text('012345'));
    expect(readCellValue('00000 00000')).toEqual(text('00000 00000'));
  });

  it('that begin with = + - or @ are stored as text and never evaluated', () => {
    for (const typed of ['=SUM(A1:A2)', '+91 00000 00000', '-5 Example Road', '@example']) expect(readCellValue(typed)).toEqual(text(typed));
  });

  it('are not changed in case: upper-casing a GSTIN is the plan\'s, not the reader\'s', () => {
    expect(readCellValue('22expmp0001a1z5')).toEqual(text('22expmp0001a1z5'));
  });
});

describe('number cells are read from the underlying value (AC-4)', () => {
  it('becomes whole-number text with no comma, no .0 and no exponent', () => {
    // A Mobile cell shown as 1,234,567,890 holds this number: the format is never applied.
    expect(readCellValue(1_234_567_890)).toEqual(text('1234567890'));
    expect(readCellValue(560_001)).toEqual(text('560001'));
    expect(readCellValue(0)).toEqual(text('0'));
    expect(readCellValue(3.0)).toEqual(text('3'));
    expect(readCellValue(1e20)).toEqual(unreadable('unsafe'));
    expect(readCellValue(Number.MAX_SAFE_INTEGER)).toEqual(text('9007199254740991'));
  });

  it('with digits after the point, a negative number, or one that is not a safe integer is unreadable (P10)', () => {
    expect(readCellValue(12345.5)).toEqual(unreadable('fraction'));
    expect(readCellValue(-1)).toEqual(unreadable('negative'));
    expect(readCellValue(-0.5)).toEqual(unreadable('negative'));
    expect(readCellValue(Number.MAX_SAFE_INTEGER + 2)).toEqual(unreadable('unsafe'));
    expect(readCellValue(Number.NaN)).toEqual(unreadable('unsafe'));
    expect(readCellValue(Number.POSITIVE_INFINITY)).toEqual(unreadable('unsafe'));
  });
});

describe('the other value kinds (AC-4)', () => {
  it('a date, a true or false value and an error are unreadable (P10)', () => {
    expect(readCellValue(new Date('2026-12-13T00:00:00Z'))).toEqual(unreadable('date'));
    expect(readCellValue(true)).toEqual(unreadable('boolean'));
    expect(readCellValue(false)).toEqual(unreadable('boolean'));
    expect(readCellValue({ error: '#N/A' })).toEqual(unreadable('error'));
  });

  it('rich text is its pieces joined, then trimmed', () => {
    expect(readCellValue({ richText: [{ text: ' Example ' }, { text: 'Pumps', font: { bold: true } }] })).toEqual(text('Example Pumps'));
  });

  it('a hyperlink is its text, never its mailto: target', () => {
    const cell = readCellValue({ text: 'sales@example.invalid', hyperlink: 'mailto:other@example.invalid' });
    expect(cell).toEqual(text('sales@example.invalid'));
    expect(JSON.stringify(cell)).not.toContain('other@');
  });

  it('a hyperlink whose text is rich text reads the pieces', () => {
    expect(readCellValue({ text: { richText: [{ text: 'a@example.invalid' }] }, hyperlink: 'mailto:a@example.invalid' })).toEqual(text('a@example.invalid'));
  });

  it('a formula is the value Excel stored, never calculated; with no stored result it is unreadable', () => {
    expect(readCellValue({ formula: 'A1&B1', result: 'EXPUMP' })).toEqual(text('EXPUMP'));
    expect(readCellValue({ formula: 'A1+1', result: 560_001 })).toEqual(text('560001'));
    expect(readCellValue({ sharedFormula: 'A2', result: 7 })).toEqual(text('7'));
    expect(readCellValue({ formula: 'A1+1' })).toEqual(unreadable('noResult'));
    expect(readCellValue({ formula: 'A1+1', result: null })).toEqual(unreadable('noResult'));
    expect(readCellValue({ formula: 'NA()', result: { error: '#N/A' } })).toEqual(unreadable('error'));
    expect(readCellValue({ formula: 'TODAY()', result: new Date('2026-12-13T00:00:00Z') })).toEqual(unreadable('date'));
  });

  it('a value that nests on purpose, or that is of no kind ExcelJS gives, is unreadable and never loops', () => {
    let nested: unknown = 'x';
    for (let depth = 0; depth < 10; depth += 1) nested = { formula: 'A1', result: nested };
    expect(readCellValue(nested)).toEqual(unreadable('other'));
    expect(readCellValue({ unexpected: 1 })).toEqual(unreadable('other'));
    expect(readCellValue(Symbol('x'))).toEqual(unreadable('other'));
    expect(readCellValue(() => 1)).toEqual(unreadable('other'));
  });
});

describe('textOf', () => {
  it('gives the text of a text cell and null for the rest', () => {
    expect(textOf(text('EXPUMP') as never)).toBe('EXPUMP');
    expect(textOf({ kind: 'empty' })).toBeNull();
    expect(textOf(unreadable('date') as never)).toBeNull();
  });
});
