import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { buildCustomerWorkbook, INVENTED_HEADINGS, inventedRow, recordShapedRows } from '../support/customer-workbook';

/**
 * The invented workbook generator (STORY-14.02 AQP-599; sizing r7 3.3.2 (c)). It is a helper of four stories, so its own behaviour is pinned here: the shape of the record by default, and each
 * option that makes a file odd or hostile on purpose. Every workbook is read back with ExcelJS, from memory, and nothing is written to disk.
 */

async function load(bytes: Uint8Array<ArrayBuffer>): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  return workbook;
}

const sheetOf = (workbook: ExcelJS.Workbook): ExcelJS.Worksheet => {
  const sheet = workbook.getWorksheet('Customer Master');
  if (sheet === undefined) throw new Error('The sheet "Customer Master" is missing from the generated workbook.');
  return sheet;
};

const headingsOf = (sheet: ExcelJS.Worksheet): string[] => sheet.getRow(1).values instanceof Array ? (sheet.getRow(1).values as ExcelJS.CellValue[]).slice(1).map(String) : [];

describe('the invented workbook generator: the shape of the record (AQP-599)', () => {
  it('writes the sheet "Customer Master" with the 11 headings of the record in row 1, in columns A to K', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(recordShapedRows(5))));
    expect(headingsOf(sheet)).toEqual([...INVENTED_HEADINGS]);
    expect(INVENTED_HEADINGS).toEqual(['S.No', 'Customer Code', 'Customer Name', 'Customer Type', 'Address', 'State', 'Pincode', 'Country', 'Mobile', 'Email', 'GSTIN']);
  });

  it('writes S.No as number cells 1 to n, and styles the record exactly: row height 24.9, Cambria 10, header fill, thin borders, autofilter', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(recordShapedRows(3))));
    expect(sheet.getCell('A2').value).toBe(1);
    expect(sheet.getCell('A4').value).toBe(3);
    expect(sheet.getRow(1).height).toBe(24.9);
    expect(sheet.getRow(4).height).toBe(24.9);
    expect(sheet.getCell('A1').font).toMatchObject({ name: 'Cambria', size: 10, bold: true });
    expect(sheet.getCell('A1').fill).toMatchObject({ fgColor: { argb: 'FF4A7085' } });
    expect(sheet.getCell('K4').border).toMatchObject({ top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } });
    expect(sheet.getCell('B2').font).toMatchObject({ name: 'Cambria', size: 10, color: { argb: 'FF000000' } });
    expect(sheet.autoFilter).toBe('A1:K4');
    expect(sheet.getColumn(3).width).toBe(53.109375);
  });

  it('writes no styling at all when styled is false (a file that has lost its widths, fonts, fills, borders and autofilter)', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(recordShapedRows(3), { styled: false })));
    expect(sheet.getRow(1).height).toBeUndefined();
    expect(sheet.getCell('A1').fill).toBeUndefined();
    expect(sheet.autoFilter).toBeFalsy();
    expect(headingsOf(sheet)).toEqual([...INVENTED_HEADINGS]);
  });

  it('with no rows holds the headings only', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook([])));
    expect(sheet.rowCount).toBe(1);
    expect(sheet.autoFilter).toBe('A1:K1');
  });
});

describe('the invented workbook generator: rows shaped like the profile (AQP-599)', () => {
  it('for 186 rows has the counts of the profile: 88 Mobile (77 numbers, 11 text), 55 Email, 125 GSTIN, 45 digit-only Countries, 3 short GSTINs, one two-number Mobile cell', () => {
    const rows = recordShapedRows(186);
    const mobile = rows.map((row) => row.mobile).filter((cell) => cell !== undefined && cell !== null);
    const valueOf = (cell: unknown): unknown => (typeof cell === 'object' && cell !== null && 'numFmt' in cell ? (cell as unknown as { value: unknown }).value : cell);
    expect(mobile).toHaveLength(88);
    expect(mobile.filter((cell) => typeof valueOf(cell) === 'number')).toHaveLength(77);
    expect(mobile.filter((cell) => typeof valueOf(cell) === 'string')).toHaveLength(11);
    expect(mobile.filter((cell) => typeof cell === 'object' && cell !== null && 'numFmt' in cell)).toHaveLength(5);
    expect(mobile.filter((cell) => typeof cell === 'string' && cell.includes(','))).toHaveLength(1);
    expect(rows.filter((row) => row.email !== undefined)).toHaveLength(55);
    expect(rows.filter((row) => typeof row.email === 'object' && row.email !== null && 'hyperlink' in row.email).length).toBeGreaterThan(0);
    const gstins = rows.map((row) => row.gstin).filter((cell): cell is string => typeof cell === 'string');
    expect(gstins).toHaveLength(125);
    expect(gstins.filter((gstin) => gstin.length < 15)).toHaveLength(3);
    expect(rows.filter((row) => row.country === '123456')).toHaveLength(45);
  });

  it('gives Pincode mostly as number cells with a few text cells, one of them with a leading zero', () => {
    const pincodes = recordShapedRows(186).map((row) => row.pincode);
    expect(pincodes.filter((cell) => typeof cell === 'number').length).toBe(183);
    expect(pincodes.filter((cell) => typeof cell === 'string')).toHaveLength(3);
    expect(pincodes).toContain('012345');
  });

  it('is deterministic, has unique Codes within the limit of 10 and unique names, and invents every value (example.invalid, no real domain)', () => {
    const rows = recordShapedRows(2_000);
    expect(recordShapedRows(2_000)).toEqual(rows);
    expect(new Set(rows.map((row) => row.shortName)).size).toBe(2_000);
    expect(new Set(rows.map((row) => row.name)).size).toBe(2_000);
    expect(rows.every((row) => typeof row.shortName === 'string' && row.shortName.length <= 10)).toBe(true);
    const emails = rows.map((row) => row.email).filter((cell) => cell !== undefined);
    expect(emails.length).toBeGreaterThan(0);
    expect(JSON.stringify(emails)).not.toMatch(/@(?!example\.invalid)/);
  });

  it('writes the number formats and hyperlinks into the file, so a reader meets them', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(recordShapedRows(186))));
    let formatted = 0;
    let hyperlinks = 0;
    sheet.eachRow((row, number) => {
      if (number === 1) return;
      if (row.getCell(9).numFmt === '#,##0') formatted += 1;
      const email = row.getCell(10).value;
      if (typeof email === 'object' && email !== null && 'hyperlink' in email) hyperlinks += 1;
    });
    expect(formatted).toBe(5);
    expect(hyperlinks).toBeGreaterThan(0);
  });
});

describe('the invented workbook generator: files that are odd or hostile on purpose (AQP-599)', () => {
  const rows = [inventedRow(), inventedRow({ shortName: 'EXVALVE', name: 'Example Valves Ltd' })];

  it('omits a heading with its column', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(rows, { omit: ['Mobile'] })));
    expect(headingsOf(sheet)).not.toContain('Mobile');
    expect(headingsOf(sheet)).toHaveLength(10);
  });

  it('renames a heading, for the synonym and for a renamed heading', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(rows, { rename: { 'Customer Code': 'Customer Short Name', Mobile: 'Mobile No.' } })));
    expect(headingsOf(sheet)).toContain('Customer Short Name');
    expect(headingsOf(sheet)).toContain('Mobile No.');
    expect(headingsOf(sheet)).not.toContain('Customer Code');
  });

  it('duplicates a column under another heading, so "Customer Code" and "Customer Short Name" are both there', async () => {
    const sheet = sheetOf(await load(await buildCustomerWorkbook(rows, { duplicate: { 'Customer Code': 'Customer Short Name' } })));
    expect(headingsOf(sheet).slice(-1)).toEqual(['Customer Short Name']);
    expect(sheet.getCell('L2').value).toBe('EXPUMP');
  });

  it('adds an extra headed column and a column with data and no heading', async () => {
    const bytes = await buildCustomerWorkbook(rows, {
      extra: [
        { heading: 'Remarks', values: ['a', 'b'] },
        { heading: null, values: ['x', 'y'] },
      ],
    });
    const sheet = sheetOf(await load(bytes));
    expect(sheet.getCell('L1').value).toBe('Remarks');
    expect(sheet.getCell('M1').value).toBeNull();
    expect(sheet.getCell('M2').value).toBe('x');
  });

  it('shuffles the columns, writes other sheets and a different sheet name, and leaves a row empty', async () => {
    const bytes = await buildCustomerWorkbook(rows, { order: ['gstin', 'email'], otherSheets: ['Sheet1', 'Notes'], sheetName: 'Customer Master', emptyRows: [2] });
    const workbook = await load(bytes);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Sheet1', 'Customer Master', 'Notes']);
    const sheet = sheetOf(workbook);
    expect(headingsOf(sheet).slice(0, 2)).toEqual(['GSTIN', 'Email']);
    expect(sheet.getCell('A3').value).toBeNull();

    const renamed = await load(await buildCustomerWorkbook(rows, { sheetName: 'Sheet1' }));
    expect(renamed.getWorksheet('Customer Master')).toBeUndefined();
  });

  it('refuses to duplicate a heading it does not have (a mistake in the test, found at once)', async () => {
    await expect(buildCustomerWorkbook(rows, { duplicate: { Nope: 'X' } })).rejects.toThrow('no column headed "Nope"');
  });
});
