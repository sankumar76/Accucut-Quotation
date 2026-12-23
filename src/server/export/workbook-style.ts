/**
 * The Accucut brand style of the export's two tabs (ux-spec SCR-10, decided 2026-12-02; DL-529): the constants and the one piece of arithmetic that `build-workbook.ts` applies. This file imports no library, so
 * ExcelJS stays behind `build-workbook.ts` alone (ADR-012). Looks only: nothing here touches a value, a number format, a width, a picture or an address.
 *
 * Every style is **one frozen object that all the cells of a file share** (a file of 500 rows by 67 columns holds the same few objects, not 33,000 copies), so styling does not slow the build and the file's
 * style table has the same few entries however long the sheet is. The colours are the portal's tokens (the ux-spec names each), as ExcelJS's ARGB.
 */

/** `--primary-ink`: the header's fill. White on it is 6.48:1 (AA needs 4.5:1). */
const HEADER_COLOUR = 'FFB52424';
const WHITE = 'FFFFFFFF';
/** `--surface-2`: the stripe. Black text on it is 18.12:1. */
const STRIPE_COLOUR = 'FFEEEEF0';
/** `--border`: a quiet grid line. */
export const BORDER_COLOUR = 'FFD9DADF';
/** `--ink`: the rule above the total. */
export const TOTAL_TOP_COLOUR = 'FF17181C';

const FONT_NAME = 'Calibri';
const FONT_SIZE = 11;

export const HEADER_FONT = Object.freeze({ name: FONT_NAME, size: FONT_SIZE, bold: true, color: Object.freeze({ argb: WHITE }) });
/** The body's font has no colour: Excel's automatic black. */
export const BODY_FONT = Object.freeze({ name: FONT_NAME, size: FONT_SIZE });
export const TOTAL_FONT = Object.freeze({ name: FONT_NAME, size: FONT_SIZE, bold: true });

export const HEADER_FILL = Object.freeze({ type: 'pattern', pattern: 'solid', fgColor: Object.freeze({ argb: HEADER_COLOUR }) } as const);
export const STRIPE_FILL = Object.freeze({ type: 'pattern', pattern: 'solid', fgColor: Object.freeze({ argb: STRIPE_COLOUR }) } as const);

/** The header is the one place text wraps; the body stays on one line and centred. */
export const HEADER_ALIGNMENT = Object.freeze({ horizontal: 'center', vertical: 'middle', wrapText: true } as const);

const side = (argb: string) => Object.freeze({ style: 'thin', color: Object.freeze({ argb }) } as const);
const QUIET_SIDE = side(BORDER_COLOUR);
export const GRID_BORDER = Object.freeze({ top: QUIET_SIDE, left: QUIET_SIDE, bottom: QUIET_SIDE, right: QUIET_SIDE });
export const TOTAL_BORDER = Object.freeze({ top: side(TOTAL_TOP_COLOUR), left: QUIET_SIDE, bottom: QUIET_SIDE, right: QUIET_SIDE });

/** The header row stays in view when the sheet scrolls: no frozen column, no filter. */
export const FROZEN_HEADER_VIEW = Object.freeze({ state: 'frozen', xSplit: 0, ySplit: 1, topLeftCell: 'A2', activeCell: 'A2' } as const);

/** Whether a body row is striped, by the sheet's own row number (row 3, 5, 7 ...): a part, an assembly and a 75-point picture row all take part in the sequence, and row 2 has none. */
export const isStripedRow = (rowNumber: number): boolean => rowNumber >= 3 && rowNumber % 2 === 1;

const POINTS_PER_LINE = 15;
const HEIGHT_PADDING_POINTS = 4;
const MIN_HEADER_HEIGHT_POINTS = 30;
const MAX_HEADER_HEIGHT_POINTS = 120;
/** The characters kept free of a column's width for the cell's padding and bold letters. */
const WIDTH_MARGIN_CHARACTERS = 2;

/**
 * How many lines a header label takes in a column of the given width: greedy wrap on spaces into the width less 2 characters (at least 1), and a word longer than that breaks into ceil(length / room) lines. Excel
 * does not size a wrapped header's row by itself when the file is opened, so the height is set from this.
 */
export function headerLines(label: string, width: number): number {
  const room = Math.max(1, Math.floor(width) - WIDTH_MARGIN_CHARACTERS);
  let lines = 1;
  let used = 0;
  for (const word of label.split(' ').filter((part) => part !== '')) {
    if (word.length > room) {
      lines += used > 0 ? 1 : 0;
      lines += Math.ceil(word.length / room) - 1;
      // A word that broke ends its last line full or part full; the next word starts a line of its own, which only ever makes the row a line too tall, never too short.
      used = room;
    } else if (used === 0) {
      used = word.length;
    } else if (used + 1 + word.length <= room) {
      used += 1 + word.length;
    } else {
      lines += 1;
      used = word.length;
    }
  }
  return lines;
}

/** The height of the header row in points: 15 points a line of the tallest label and 4 over, between 30 and 120. */
export function headerHeightOf(columns: ReadonlyArray<{ readonly header: string; readonly width: number }>): number {
  const lines = Math.max(1, ...columns.map((column) => headerLines(column.header, column.width)));
  return Math.min(MAX_HEADER_HEIGHT_POINTS, Math.max(MIN_HEADER_HEIGHT_POINTS, POINTS_PER_LINE * lines + HEIGHT_PADDING_POINTS));
}
