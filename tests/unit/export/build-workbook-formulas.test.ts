import { describe, expect, it } from 'vitest';

import { buildWorkbook } from '@/server/export/build-workbook';
import { exportModelSchema, type ExportModel } from '@/server/export/export-model';

import { defined } from '../../support/defined';
import { pngOfDimensions } from '../../support/pictures';
import { loadWorkbook, readXlsxParts, workbookPart, workbookText } from '../../support/xlsx-parts';

/**
 * The second tab of the file (AQP-518, CR-02 item 3): the same layout as the first, with the calculated cells as live formulas that show the stored figure until Excel recalculates them. The file is built in process and
 * read back with ExcelJS and, for the formulas and their cached figures, at the level of its XML. Every value is invented.
 */

const COLUMNS = [
  { letter: 'A', header: 'Qty', width: 8, numFmt: '0' },
  { letter: 'B', header: 'Price', width: 12, numFmt: '#,##0.00' },
  { letter: 'C', header: 'Total', width: 12, numFmt: '#,##0.00' },
  { letter: 'D', header: 'Part Model', width: 18, numFmt: '@' },
];

const MODEL: ExportModel = {
  sheetName: 'Quotation',
  columns: COLUMNS,
  rows: [
    { cells: { A: 2, B: 5, C: 10, D: null }, picture: 0 },
    { cells: { A: 0, B: 5, C: null, D: null } },
  ],
  footer: { row: 4, cells: { B: 'Total', C: 10 } },
  pictures: [{ extension: 'png', bytes: new Uint8Array(pngOfDimensions(40, 20)) }],
  pictureColumn: 'D',
  formulaSheet: {
    sheetName: 'With formulas',
    rows: [{ C: { formula: 'A2 * B2', result: 10 } }, { C: { formula: 'IFERROR(B3 / A3, "")', result: null } }],
  },
};

describe('the workbook with a tab of formulas', () => {
  it('has the sheet of values first, with no formula in it, and the tab of formulas second', async () => {
    const bytes = await buildWorkbook(MODEL);
    const workbook = await loadWorkbook(bytes);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Quotation', 'With formulas']);
    const parts = readXlsxParts(bytes);
    expect(parts.get('xl/worksheets/sheet1.xml')).not.toMatch(/<f[ >/]/);
    expect(parts.get('xl/worksheets/sheet2.xml')).toMatch(/<f>A2 \* B2<\/f>/);
  });

  it('writes each formula with the stored figure as its cached result, and a missing figure as the empty text, so it shows as the values tab does', async () => {
    const bytes = await buildWorkbook(MODEL);
    const sheet = defined((await loadWorkbook(bytes)).getWorksheet('With formulas'));
    expect(sheet.getCell('C2').value).toEqual({ formula: 'A2 * B2', result: 10 });
    expect(sheet.getCell('C3').value).toMatchObject({ formula: 'IFERROR(B3 / A3, "")' });
    const xml = defined(readXlsxParts(bytes).get('xl/worksheets/sheet2.xml'));
    expect(xml).toMatch(/<c r="C2"[^>]*><f>A2 \* B2<\/f><v>10<\/v><\/c>/);
    expect(xml).toMatch(/<c r="C3"[^>]*t="str"[^>]*><f>[^<]*<\/f><v><\/v><\/c>|<c r="C3"[^>]*t="str"[^>]*><f>[^<]*<\/f><v\/><\/c>/);
  });

  it('is the values tab in every cell that is not a formula: header, widths, formats, centring, other values and the footer', async () => {
    const workbook = await loadWorkbook(await buildWorkbook(MODEL));
    const values = defined(workbook.getWorksheet('Quotation'));
    const formulas = defined(workbook.getWorksheet('With formulas'));
    for (const address of ['A1', 'B1', 'C1', 'D1', 'A2', 'B2', 'A3', 'B3', 'B4', 'C4']) expect(formulas.getCell(address).value, address).toEqual(values.getCell(address).value);
    for (const column of COLUMNS) {
      const index = COLUMNS.indexOf(column) + 1;
      expect(formulas.getColumn(index).width).toBe(values.getColumn(index).width);
    }
    for (const address of ['C2', 'C3']) {
      expect(formulas.getCell(address).numFmt, address).toBe('#,##0.00');
      expect(formulas.getCell(address).alignment, address).toEqual({ horizontal: 'center', vertical: 'middle' });
    }
    // The cell the values tab holds as the figure 10 is the formula in the formula tab.
    expect(values.getCell('C2').value).toBe(10);
  });

  it('embeds the picture in its own row on both tabs, from one copy of the file', async () => {
    const bytes = await buildWorkbook(MODEL);
    const workbook = await loadWorkbook(bytes);
    for (const name of ['Quotation', 'With formulas']) {
      const sheet = defined(workbook.getWorksheet(name));
      expect(sheet.getImages(), name).toHaveLength(1);
      expect(sheet.getRow(2).height, name).toBe(75);
    }
    expect([...readXlsxParts(bytes).keys()].filter((part) => part.startsWith('xl/media/') && !part.endsWith('/'))).toHaveLength(1);
  });

  it('refuses a formula whose figure is not a finite number rather than writing a corrupt file', async () => {
    const broken: ExportModel = { ...MODEL, formulaSheet: { sheetName: 'With formulas', rows: [{ C: { formula: 'A2 * B2', result: Infinity } }, {}] } };
    await expect(buildWorkbook(broken)).rejects.toThrow(RangeError);
  });

  it('lets a scan tell the tabs apart: a number written only into a formula is in the inflated text of the second tab and of no other part (the cost-confidentiality control reads both)', async () => {
    const withConstant: ExportModel = { ...MODEL, formulaSheet: { sheetName: 'With formulas', rows: [{ C: { formula: 'A2 * B2 * 737.37', result: 10 } }, {}] } };
    const text = workbookText(await buildWorkbook(withConstant));
    expect(workbookPart(text, 'xl/worksheets/sheet2.xml')).toContain('737.37');
    expect(workbookPart(text, 'xl/worksheets/sheet1.xml')).not.toContain('737.37');
    expect(workbookPart(text, 'xl/worksheets/sheet3.xml')).toBeNull();
  });

  it('is a file of one tab when the model has no formula tab', async () => {
    const plain: ExportModel = { ...MODEL, formulaSheet: undefined };
    expect((await loadWorkbook(await buildWorkbook(plain))).worksheets.map((sheet) => sheet.name)).toEqual(['Quotation']);
  });

  it('writes a text that starts with = as the text it is on the formula tab too, never as a formula', async () => {
    const typed: ExportModel = {
      ...MODEL,
      columns: [...COLUMNS, { letter: 'E', header: 'Remarks', width: 20, numFmt: '@' }],
      rows: [{ cells: { A: 2, B: 5, C: 10, E: '=HYPERLINK("http://example.invalid","x")' }, picture: 0 }, { cells: { A: 0, B: 5, C: null } }],
    };
    const bytes = await buildWorkbook(typed);
    const sheet = defined((await loadWorkbook(bytes)).getWorksheet('With formulas'));
    expect(sheet.getCell('E2').value).toBe('=HYPERLINK("http://example.invalid","x")');
    expect(defined(readXlsxParts(bytes).get('xl/worksheets/sheet2.xml')).match(/<f>/g)).toHaveLength(2);
  });
});

describe('the model of the formula tab, as the thread reads it', () => {
  const parse = (model: unknown) => exportModelSchema.safeParse(model);

  it('accepts the model with a formula tab', () => {
    expect(parse(MODEL).success).toBe(true);
  });

  it.each([
    ['a sheet name with a character Excel refuses', { sheetName: 'a/b', rows: [{}, {}] }],
    ['a sheet name that is the first one\'s', { sheetName: 'quotation', rows: [{}, {}] }],
    ['one entry too few', { sheetName: 'With formulas', rows: [{}] }],
    ['a figure that is text', { sheetName: 'With formulas', rows: [{ C: { formula: 'A2', result: '10' } }, {}] }],
    ['a key the schema does not name', { sheetName: 'With formulas', rows: [{ C: { formula: 'A2', result: 1, extra: 1 } }, {}] }],
  ])('refuses %s', (_name, formulaSheet) => {
    expect(parse({ ...MODEL, formulaSheet }).success).toBe(false);
  });

  it.each([
    ['a quoted word', 'IFERROR(A2, "typed")'],
    ['a single quote, as in a reference to another sheet', "'Other'!A2"],
    ['a sheet reference', 'Sheet2!A2'],
    ['lower case, which is where typed words are', 'iferror(a2, "")'],
    ['a line break', 'A2 +\nB2'],
    ['a semicolon', 'A2;B2'],
    ['an @', '@A2'],
    ['a formula of nothing', ''],
  ])('refuses a formula with %s', (_name, formula) => {
    expect(parse({ ...MODEL, formulaSheet: { sheetName: 'With formulas', rows: [{ C: { formula, result: 1 } }, {}] } }).success).toBe(false);
  });
});
