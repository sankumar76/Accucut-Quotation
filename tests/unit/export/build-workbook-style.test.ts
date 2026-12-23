import type ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { columnLetterToIndex } from '@/lib/columns';
import { buildWorkbook } from '@/server/export/build-workbook';
import type { ExportModel } from '@/server/export/export-model';
import { BODY_FONT, BORDER_COLOUR, GRID_BORDER, HEADER_FILL, STRIPE_FILL, TOTAL_BORDER, TOTAL_TOP_COLOUR, headerHeightOf, headerLines } from '@/server/export/workbook-style';

import { defined } from '../../support/defined';
import { pngOfDimensions } from '../../support/pictures';
import { loadWorkbook, readXlsxParts } from '../../support/xlsx-parts';

/**
 * The Accucut brand style on both tabs of the file (ux-spec SCR-10, decided 2026-12-02): a red header with white bold text that wraps, a frozen header row, thin quiet borders on every body cell (empty ones too), a
 * stripe on every second row (counted on the sheet's own row numbers, so an assembly row and a 75-point picture row take part), the empty row above the footer left bare, and a bold total with a dark top rule.
 * Looks only: no value, number format, width or address may differ from what the file held before. The file is built in process and read back with ExcelJS. Every value is invented.
 */

const SEED_HEADER = 'Total Unit Production Price (INR) / Tool Cost (INR)';
const COLUMNS = [
  { letter: 'A', header: 'Sl. No', width: 8, numFmt: '@' },
  { letter: 'B', header: 'Name', width: 20, numFmt: '@' },
  { letter: 'C', header: 'Part Model', width: 18, numFmt: '@' },
  { letter: 'D', header: 'Qty', width: 8, numFmt: '0' },
  { letter: 'E', header: SEED_HEADER, width: 14, numFmt: '#,##0.00' },
];
const LAST_LETTER = 'E';
/** Rows 2 to 8 hold the body, row 9 is the empty row and row 10 is the footer. */
const FOOTER_ROW = 10;
const GAP_ROW = 9;
const MODEL: ExportModel = {
  sheetName: 'Quotation',
  columns: COLUMNS,
  rows: [
    { cells: { A: '1', B: 'Base frame', C: null, D: 2, E: 1234.5678901234 } },
    { cells: { A: '1.1', B: 'Leg', C: null, D: 4, E: 10 } },
    { cells: { A: '1.2', B: 'Plate', C: null, D: 1, E: 20 }, picture: 0 },
    { cells: { A: '2', B: 'Cover', C: null, D: null, E: null } },
    { cells: { A: '2.1', B: '=Not a formula', C: 'M-1', D: 3, E: 30 } },
    { cells: { A: '2.2', B: 'Bracket', C: null, D: 1, E: 40 }, picture: 0 },
    { cells: { A: '3', B: 'Pin', C: 'M-2', D: 9, E: 50 } },
  ],
  footer: { row: FOOTER_ROW, cells: { D: 'Total', E: 1384.5678901234 } },
  pictures: [{ extension: 'png', bytes: new Uint8Array(pngOfDimensions(40, 20)) }],
  pictureColumn: 'C',
  formulaSheet: {
    sheetName: 'With formulas',
    rows: [{ E: { formula: "D2 * 10", result: 20 } }, {}, {}, { E: { formula: "IFERROR(D5 / 0, \"\")", result: null } }, {}, {}, {}],
  },
};

const SHEETS = ['Quotation', 'With formulas'] as const;

async function sheetsOf(model: ExportModel = MODEL): Promise<Record<(typeof SHEETS)[number], ExcelJS.Worksheet>> {
  const workbook = await loadWorkbook(await buildWorkbook(model));
  return { Quotation: defined(workbook.getWorksheet('Quotation')), 'With formulas': defined(workbook.getWorksheet('With formulas')) };
}

const fillOf = (cell: ExcelJS.Cell): unknown => cell.fill;
/** A cell with no fill reads back as no fill at all, or as ExcelJS's explicit pattern of none. */
const unfilled = (cell: ExcelJS.Cell): boolean => cell.fill === undefined || (cell.fill.type === 'pattern' && cell.fill.pattern === 'none');
const BORDER_SIDE = { style: 'thin', color: { argb: BORDER_COLOUR } };

describe.each(SHEETS)('the %s tab', (name) => {
  it('has a red header row of white bold wrapping text, centred, with a border, in every column', async () => {
    const sheet = (await sheetsOf())[name];
    for (const column of COLUMNS) {
      const cell = sheet.getCell(`${column.letter}1`);
      expect(fillOf(cell), column.letter).toMatchObject({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB52424' } });
      expect(cell.font, column.letter).toMatchObject({ name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } });
      expect(cell.alignment, column.letter).toEqual({ horizontal: 'center', vertical: 'middle', wrapText: true });
      expect(cell.border, column.letter).toMatchObject({ top: BORDER_SIDE, left: BORDER_SIDE, bottom: BORDER_SIDE, right: BORDER_SIDE });
      expect(cell.numFmt, column.letter).toBe('@');
    }
  });

  it('sets the header row height from the longest wrapped label: 79 points for the 5 lines of the seed label in a column of width 14', async () => {
    const sheet = (await sheetsOf())[name];
    expect(sheet.getRow(1).height).toBe(79);
  });

  it('freezes the header row and nothing else, with no filter', async () => {
    const sheet = (await sheetsOf())[name];
    expect(sheet.views).toHaveLength(1);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', xSplit: 0, ySplit: 1, topLeftCell: 'A2' });
    expect(sheet.autoFilter).toBeUndefined();
  });

  it('gives every body cell, an empty one too, thin borders on its four sides, and the body font with no colour', async () => {
    const sheet = (await sheetsOf())[name];
    for (let row = 2; row <= 8; row += 1) {
      for (const column of COLUMNS) {
        const cell = sheet.getCell(`${column.letter}${String(row)}`);
        expect(cell.border, cell.address).toMatchObject({ top: BORDER_SIDE, left: BORDER_SIDE, bottom: BORDER_SIDE, right: BORDER_SIDE });
        expect(cell.font, cell.address).toMatchObject({ name: 'Calibri', size: 11 });
        expect(cell.font.bold, cell.address).not.toBe(true);
        expect(cell.font.color, cell.address).toBeUndefined();
      }
    }
    // C2 is an empty body cell (no part model, no picture): it has the grid like the rest.
    expect(sheet.getCell('C2').value).toBeNull();
    expect(sheet.getCell('C2').border).toMatchObject({ top: BORDER_SIDE, bottom: BORDER_SIDE });
  });

  it('stripes the sheet rows 3, 5 and 7, in the first and last column, and leaves rows 2, 4, 6 and 8 without a fill; picture rows (4 and 7) and the node rows take part', async () => {
    const sheet = (await sheetsOf())[name];
    for (const row of [3, 5, 7]) {
      for (const letter of ['A', LAST_LETTER]) expect(fillOf(sheet.getCell(`${letter}${String(row)}`)), `${letter}${String(row)}`).toMatchObject({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEEEF0' } });
    }
    for (const row of [2, 4, 6, 8]) {
      for (const letter of ['A', LAST_LETTER]) expect(unfilled(sheet.getCell(`${letter}${String(row)}`)), `${letter}${String(row)}`).toBe(true);
    }
    // Row 4 holds a picture (even, no stripe) and row 7 holds one too (odd, striped): the 75-point rows count in the sequence like any other.
    expect(sheet.getRow(4).height).toBe(75);
    expect(sheet.getRow(7).height).toBe(75);
  });

  it('keeps the empty row above the footer bare: no border and no fill', async () => {
    const sheet = (await sheetsOf())[name];
    for (const column of COLUMNS) {
      const cell = sheet.getCell(`${column.letter}${String(GAP_ROW)}`);
      expect(cell.border, cell.address).toBeUndefined();
      expect(unfilled(cell), cell.address).toBe(true);
    }
  });

  it('writes the footer in bold with a dark top rule, quiet other sides and no fill, on the cells the footer holds and no others', async () => {
    const sheet = (await sheetsOf())[name];
    for (const letter of ['D', 'E']) {
      const cell = sheet.getCell(`${letter}${String(FOOTER_ROW)}`);
      expect(cell.font, cell.address).toMatchObject({ name: 'Calibri', size: 11, bold: true });
      expect(unfilled(cell), cell.address).toBe(true);
      expect(cell.border, cell.address).toMatchObject({ top: { style: 'thin', color: { argb: 'FF17181C' } }, left: BORDER_SIDE, right: BORDER_SIDE, bottom: BORDER_SIDE });
    }
    for (const letter of ['A', 'B', 'C']) expect(sheet.getCell(`${letter}${String(FOOTER_ROW)}`).border, letter).toBeUndefined();
    expect(sheet.getCell(`D${String(FOOTER_ROW)}`).alignment).toEqual({ horizontal: 'center', vertical: 'middle' });
  });
});

describe('the two tabs together', () => {
  it('carry the same style in every cell: the tab of formulas differs from the tab of values in its live formulas alone', async () => {
    const { Quotation: values, 'With formulas': formulas } = await sheetsOf();
    for (let row = 1; row <= FOOTER_ROW; row += 1) {
      for (const column of COLUMNS) {
        const address = `${column.letter}${String(row)}`;
        expect(formulas.getCell(address).style, address).toEqual(values.getCell(address).style);
      }
      expect(formulas.getRow(row).height, `row ${String(row)}`).toBe(values.getRow(row).height);
    }
    expect(formulas.getCell('E2').value).toEqual({ formula: 'D2 * 10', result: 20 });
    expect(values.getCell('E2').value).toBe(1234.5678901234);
  });

  it('changes no value, number format, width, row height of a picture row or address versus what the model says', async () => {
    const sheets = await sheetsOf();
    for (const name of SHEETS) {
      const sheet = sheets[name];
      for (const column of COLUMNS) {
        expect(sheet.getColumn(columnLetterToIndex(column.letter)).width, `${name} ${column.letter} width`).toBe(column.width);
        expect(sheet.getCell(`${column.letter}1`).value, `${name} ${column.letter}1`).toBe(column.header);
        MODEL.rows.forEach((row, index) => {
          const cell = sheet.getCell(`${column.letter}${String(index + 2)}`);
          expect(cell.numFmt, `${name} ${cell.address}`).toBe(column.numFmt);
          const expected = row.cells[column.letter] ?? null;
          const formula = name === 'With formulas' ? MODEL.formulaSheet?.rows[index]?.[column.letter] : undefined;
          if (formula === undefined) expect(cell.value ?? null, `${name} ${cell.address}`).toBe(expected);
          else expect(cell.value, `${name} ${cell.address}`).toMatchObject({ formula: formula.formula });
        });
      }
      expect(sheet.getCell(`D${String(FOOTER_ROW)}`).value).toBe('Total');
      expect(sheet.getCell(`E${String(FOOTER_ROW)}`).value).toBe(1384.5678901234);
      expect(sheet.getCell(`E${String(FOOTER_ROW)}`).numFmt).toBe('#,##0.00');
      expect(sheet.getCell(`D${String(FOOTER_ROW)}`).numFmt).toBe('@');
      expect(sheet.getRow(FOOTER_ROW).height).toBeUndefined();
    }
  });

  it('keeps a value that starts with = as text: styling never turns a string into a formula (NFR-027)', async () => {
    const sheets = await sheetsOf();
    for (const name of SHEETS) {
      const cell = sheets[name].getCell('B6');
      expect(cell.value).toBe('=Not a formula');
      expect(cell.type).toBe(3);
    }
  });

  it('styles a file of the header alone: the header and the frozen row, and no body', async () => {
    const workbook = await loadWorkbook(await buildWorkbook({ sheetName: 'Quotation', columns: COLUMNS, rows: [] }));
    const sheet = defined(workbook.getWorksheet('Quotation'));
    expect(fillOf(sheet.getCell('A1'))).toMatchObject({ fgColor: { argb: 'FFB52424' } });
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet.getRow(2).hasValues).toBe(false);
  });

  it('shares one frozen object for each part of the style, so a large file does not make an object for each cell', () => {
    for (const shared of [BODY_FONT, HEADER_FILL, STRIPE_FILL, GRID_BORDER, TOTAL_BORDER, GRID_BORDER.top]) expect(Object.isFrozen(shared)).toBe(true);
    expect(TOTAL_TOP_COLOUR).toBe('FF17181C');
  });
});

describe('the style table of the file', () => {
  const cellXfsOf = async (rows: number): Promise<number> => {
    const body = Array.from({ length: rows }, (_, index) => ({ cells: { A: String(index + 1), B: 'Part', D: index, E: index * 1.5 } }));
    const model: ExportModel = { ...MODEL, rows: body, footer: { row: rows + 3, cells: { D: 'Total', E: 1 } }, pictures: undefined, pictureColumn: undefined, formulaSheet: { sheetName: 'With formulas', rows: body.map(() => ({})) } };
    const xml = defined(readXlsxParts(await buildWorkbook(model)).get('xl/styles.xml'));
    return Number(defined(/<cellXfs count="([0-9]+)"/.exec(xml))[1]);
  };

  it('holds the same number of styles for 6 rows as for 60: a style is shared by the cells, never made for each one', async () => {
    const small = await cellXfsOf(6);
    expect(small).toBeGreaterThan(1);
    expect(await cellXfsOf(60)).toBe(small);
  });
});

describe('the header height', () => {
  const column = (header: string, width: number) => ({ letter: 'A', header, width, numFmt: '@' });

  it('wraps greedily on spaces into the width less two characters: the seed label in width 14 is 5 lines', () => {
    expect(headerLines(SEED_HEADER, 14)).toBe(5);
    expect(headerHeightOf([column(SEED_HEADER, 14)])).toBe(79);
  });

  it('breaks a word longer than the room into ceil(length / room) lines', () => {
    // Room is 10 - 2 = 8: 20 characters need 3 lines.
    expect(headerLines('A'.repeat(20), 10)).toBe(3);
    expect(headerLines('A'.repeat(8), 10)).toBe(1);
  });

  it('is never more than 1 line short of room: a width under 3 still has a room of 1 character', () => {
    expect(headerLines('abc', 2)).toBe(3);
  });

  it('is at least 30 points, and at most 120', () => {
    expect(headerHeightOf([column('Qty', 20)])).toBe(30);
    expect(headerHeightOf([column('word '.repeat(60), 10)])).toBe(120);
  });

  it('takes the tallest column', () => {
    expect(headerHeightOf([column('Qty', 20), column('Total Unit Production Price (INR)', 14)])).toBe(15 * 3 + 4);
  });
});
