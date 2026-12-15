/**
 * Reading one cell of the import workbook (STORY-14.02 AC-4; BR-090; DL-738 (c); sizing r7 3.3 "Cell reading"). Pure: it takes the value ExcelJS gives for a cell (`cell.value`, typed `unknown` here so
 * this file needs no ExcelJS import and so a hostile value is read through checks, never assumed) and gives one of three answers: empty, a text, or "unreadable" with the reason that makes the row
 * problem P10.
 *
 *  - **The underlying value is read, never the displayed text.** A Mobile cell holding 1234567890 that Excel shows as `1,234,567,890` gives `1234567890`: the number format is never applied.
 *  - A number becomes whole-number text (`String(n)`: no `.0`, no exponent, no comma) when it is a non-negative safe integer; a fraction, a negative number or one that is not a safe integer is unreadable.
 *  - A text is trimmed and otherwise kept as typed, leading zeros included (Excel cannot keep a zero in a number cell, so one lost before the portal sees the file cannot be recovered). Spaces only is empty.
 *  - Rich text is the pieces' text joined, then trimmed. A hyperlink is read as its text, **never its `mailto:` target**.
 *  - A formula is read as the value Excel stored and is never calculated (BR-090); a formula with no stored result is unreadable.
 *  - A date, a true or false value and an error are unreadable.
 *  - Text that begins `=`, `+`, `-` or `@` is text. It is stored as typed, and nothing here ever evaluates it.
 *
 * What the reason of an unreadable cell is for: the row check names the heading and the sentence (`Pincode has digits after the decimal point.`). **It never holds the value.**
 */

export const UNREADABLE_WHY = ['date', 'boolean', 'error', 'fraction', 'negative', 'unsafe', 'noResult', 'other'] as const;
export type UnreadableWhy = (typeof UNREADABLE_WHY)[number];

export type ImportCell =
  | { readonly kind: 'empty' }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'unreadable'; readonly why: UnreadableWhy };

const EMPTY: ImportCell = { kind: 'empty' };

const textCell = (raw: string): ImportCell => {
  const text = raw.trim();
  return text === '' ? EMPTY : { kind: 'text', text };
};

const unreadable = (why: UnreadableWhy): ImportCell => ({ kind: 'unreadable', why });

function numberCell(value: number): ImportCell {
  if (!Number.isFinite(value)) return unreadable('unsafe');
  if (value < 0) return unreadable('negative');
  if (!Number.isInteger(value)) return unreadable('fraction');
  if (!Number.isSafeInteger(value)) return unreadable('unsafe');
  return { kind: 'text', text: String(value) };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !(value instanceof Date);

/** The text of a rich-text value: `{ richText: [{ text }] }`. A piece that has no text is skipped, so one hostile piece cannot make the cell unreadable. */
function richTextOf(pieces: ReadonlyArray<unknown>): string {
  return pieces.map((piece) => (isRecord(piece) && typeof piece.text === 'string' ? piece.text : '')).join('');
}

/**
 * Reads the value of one cell. `depth` bounds the recursion through a formula's result and a hyperlink's text, so a value that nests on purpose cannot loop.
 */
export function readCellValue(value: unknown, depth = 0): ImportCell {
  if (value === null || value === undefined) return EMPTY;
  if (typeof value === 'string') return textCell(value);
  if (typeof value === 'number') return numberCell(value);
  if (typeof value === 'boolean') return unreadable('boolean');
  if (value instanceof Date) return unreadable('date');
  if (!isRecord(value) || depth > 2) return unreadable('other');

  if ('error' in value) return unreadable('error');
  if ('formula' in value || 'sharedFormula' in value) {
    // Never calculated: only what Excel stored with the formula is read, and a formula with nothing stored has no value.
    return value.result === undefined || value.result === null ? unreadable('noResult') : readCellValue(value.result, depth + 1);
  }
  if (Array.isArray(value.richText)) return textCell(richTextOf(value.richText));
  if ('hyperlink' in value) return readCellValue(value.text, depth + 1);
  if (typeof value.text === 'string') return textCell(value.text);
  return unreadable('other');
}

/** The text of a cell that was read, or `null` for an empty or unreadable one. */
export function textOf(cell: ImportCell): string | null {
  return cell.kind === 'text' ? cell.text : null;
}
