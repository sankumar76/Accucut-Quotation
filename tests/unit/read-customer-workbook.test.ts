import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';
import type { WorkbookReading } from '@/lib/masters/customer-import-reading';

import { buildCustomerWorkbook, INVENTED_HEADINGS, inventedRow, recordShapedRows } from '../support/customer-workbook';
import { buildZip } from '../support/zip-writer';

/**
 * The workbook reader (STORY-14.02 AC-2, AC-3, AC-4; sizing r7 3.3; DL-738 (b) and (c)): the header rule decides, never the styling, and every cell is read from its underlying value. It is run in
 * process here; the thread it runs in, and its ceilings, are in `tests/unit/export/read-thread.test.ts`. Every workbook is built at run time from invented data.
 */

function rowsOf(reading: WorkbookReading) {
  if (reading.outcome !== 'read') throw new Error(`expected a reading, got ${JSON.stringify(reading)}`);
  return reading.rows;
}
const text = (value: string) => ({ kind: 'text', text: value });

describe('a workbook shaped like the record (AC-3, AC-4)', () => {
  it('reads every row from Excel row 2, ten data cells each, and names nothing as ignored', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(recordShapedRows(186)));
    const rows = rowsOf(reading);
    expect(rows).toHaveLength(186);
    expect(rows[0]?.excelRow).toBe(2);
    expect(rows[185]?.excelRow).toBe(187);
    expect(Object.keys(rows[0]?.cells ?? {}).sort()).toEqual(['address', 'country', 'customerType', 'email', 'gstin', 'mobile', 'name', 'pincode', 'shortName', 'state']);
    expect(reading).toMatchObject({ howRead: { ignoredColumns: [], shortNameReadAsCode: false } });
  });

  it('reads a number cell from its underlying value, so a #,##0 cell gives no comma', async () => {
    const bytes = await buildCustomerWorkbook([inventedRow({ mobile: { value: 1_234_567_890, numFmt: '#,##0' }, pincode: 560_001 })]);
    const [row] = rowsOf(await readCustomerWorkbook(bytes));
    expect(row?.cells.mobile).toEqual(text('1234567890'));
    expect(row?.cells.pincode).toEqual(text('560001'));
  });

  it('keeps a text cell as typed, leading zero included, and trims it', async () => {
    const [row] = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook([inventedRow({ pincode: '012345', shortName: '  EXPUMP ' })])));
    expect(row?.cells.pincode).toEqual(text('012345'));
    expect(row?.cells.shortName).toEqual(text('EXPUMP'));
  });

  it('reads a hyperlink cell as its text and never its mailto: target', async () => {
    const bytes = await buildCustomerWorkbook([inventedRow({ email: { text: 'sales@example.invalid', hyperlink: 'mailto:hidden@example.invalid' } })]);
    const [row] = rowsOf(await readCustomerWorkbook(bytes));
    expect(row?.cells.email).toEqual(text('sales@example.invalid'));
    expect(JSON.stringify(row)).not.toContain('hidden@');
  });

  it('reads text that begins = + - or @ as text, and a formula as the value Excel stored', async () => {
    const bytes = await buildCustomerWorkbook([
      inventedRow({ address: '=SUM(1,2)', customerType: '+Dealer', state: '-Exampleland', country: '@India', gstin: { formula: 'A1&"x"', result: '22EXPMP0001A1Z5' } }),
    ]);
    const [row] = rowsOf(await readCustomerWorkbook(bytes));
    expect(row?.cells.address).toEqual(text('=SUM(1,2)'));
    expect(row?.cells.customerType).toEqual(text('+Dealer'));
    expect(row?.cells.state).toEqual(text('-Exampleland'));
    expect(row?.cells.country).toEqual(text('@India'));
    expect(row?.cells.gstin).toEqual(text('22EXPMP0001A1Z5'));
  });

  it('marks a date, a true or false value, an error and a number that is not a plain whole number as unreadable (P10)', async () => {
    const bytes = await buildCustomerWorkbook([
      inventedRow({ address: new Date('2026-12-13T00:00:00Z'), state: true, country: { error: '#N/A' }, pincode: 12345.5, mobile: -5 }),
    ]);
    const [row] = rowsOf(await readCustomerWorkbook(bytes));
    expect(row?.cells.address).toEqual({ kind: 'unreadable', why: 'date' });
    expect(row?.cells.state).toEqual({ kind: 'unreadable', why: 'boolean' });
    expect(row?.cells.country).toEqual({ kind: 'unreadable', why: 'error' });
    expect(row?.cells.pincode).toEqual({ kind: 'unreadable', why: 'fraction' });
    expect(row?.cells.mobile).toEqual({ kind: 'unreadable', why: 'negative' });
  });

  it('skips a row of ten empty data cells without counting it, even when its S.No is filled', async () => {
    const rows = [inventedRow(), { sNo: 99 }, inventedRow({ shortName: 'EXVALVE' }), {}];
    const read = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows, { emptyRows: [4] })));
    expect(read.map((row) => row.excelRow)).toEqual([2, 4]);
  });

  it('reads a hidden row: it is data', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Customer Master');
    sheet.addRow([...INVENTED_HEADINGS]);
    sheet.addRow([1, 'EXPUMP', 'Example Pumps Pvt Ltd', null, null, null, null, null, null, null, null]);
    sheet.addRow([2, 'EXHIDE', 'Example Hidden Ltd', null, null, null, null, null, null, null, null]).hidden = true;
    const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
    expect(rowsOf(await readCustomerWorkbook(bytes)).map((row) => row.cells.shortName)).toEqual([text('EXPUMP'), text('EXHIDE')]);
  });
});

describe('the header rule decides, never the styling (AC-3, DL-738 (b))', () => {
  const rows = [inventedRow(), inventedRow({ shortName: 'EXVALVE', name: 'Example Valves Ltd' })];

  it('a file that lost its widths, fonts, fills, borders and autofilter reads exactly as the styled original', async () => {
    const styled = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows)));
    const plain = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows, { styled: false })));
    expect(plain).toEqual(styled);
  });

  it('columns in any order read the same cells', async () => {
    const straight = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows)));
    const shuffled = rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows, { order: ['gstin', 'email', 'mobile', 'country', 'pincode', 'state', 'address', 'customerType', 'name', 'shortName', 'sNo'] })));
    expect(shuffled).toEqual(straight);
  });

  it('headings in other capitals and with spaces around them are the same headings, and the sheet name too', async () => {
    const rename = Object.fromEntries(INVENTED_HEADINGS.map((heading) => [heading, ` ${heading.toUpperCase()} `]));
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(rows, { rename, sheetName: ' customer MASTER ' }));
    expect(rowsOf(reading)).toHaveLength(2);
  });

  it('other sheets are ignored, before and after', async () => {
    expect(rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(rows, { otherSheets: ['Sheet1', 'Notes'] })))).toHaveLength(2);
  });

  it('"Customer Short Name" stands in place of "Customer Code", and says so', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(rows, { rename: { 'Customer Code': 'Customer Short Name' } }));
    expect(reading).toMatchObject({ outcome: 'read', howRead: { shortNameReadAsCode: true } });
    expect(rowsOf(reading)[0]?.cells.shortName).toEqual(text('EXPUMP'));
  });

  it('an extra column with its own heading is ignored and named, and its cells are never read into a customer', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(rows, { extra: [{ heading: 'Remarks', values: ['secret remark one', 'two'] }] }));
    expect(reading).toMatchObject({ outcome: 'read', howRead: { ignoredColumns: ['Remarks'] } });
    expect(JSON.stringify(rowsOf(reading))).not.toContain('secret remark');
  });

  it('a column with no heading and only empty cells is ignored silently', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(rows, { extra: [{ heading: null, values: [null, null] }] }));
    expect(reading).toMatchObject({ outcome: 'read', howRead: { ignoredColumns: [] } });
  });

  it('the S.No column may be empty, repeated or out of order', async () => {
    const odd = [inventedRow({ sNo: null }), inventedRow({ sNo: 7, shortName: 'EXVALVE', name: 'Example Valves Ltd' }), inventedRow({ sNo: 7, shortName: 'EXNUT', name: 'Example Nuts Ltd' })];
    expect(rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(odd)))).toHaveLength(3);
  });
});

/**
 * DEF-248 (AQP-693; CR-04 final review QLT-01; ux-spec 0.94; ADR-023 decision 2): ExcelJS gives every cell of a merged range the first cell's value, so a merge would copy one value into cells the Admin never typed.
 * A workbook with a merge that covers one of the ten data columns, in the heading row or below, or that spans two or more columns from the heading row, wherever it starts, is refused whole (step 6b, before the header
 * checks), naming at most five ranges and their number, never a value.
 */
describe('merged cells (AQP-693)', () => {
  const rows = [inventedRow({ shortName: 'EXONE' }), inventedRow({ shortName: 'EXTWO' }), inventedRow({ shortName: 'EXTHREE' })];
  const read = async (options: Parameters<typeof buildCustomerWorkbook>[1], data = rows) => readCustomerWorkbook(await buildCustomerWorkbook(data, options));
  const merged = (...ranges: string[]) => ({ outcome: 'refused', refusal: { code: 'IMPORT_MERGED_CELLS', ranges, count: ranges.length } });

  it.each([
    ['a sideways merge across two data columns', 'E3:F3'],
    ['a downward merge in one data column', 'F2:F4'],
    ['a merge that starts in S.No and reaches a data column', 'A2:B2'],
    ['a merge that starts in a data column and reaches past the last column', 'K3:M3'],
    ['a merge in a data column below the last row', 'C20:C22'],
  ])('refuses %s', async (_name, range) => {
    expect(await read({ merges: [range] })).toEqual(merged(range));
  });

  it('refuses a merged heading as merged cells, not as a heading twice or a heading missing', async () => {
    expect(await read({ merges: ['D1:E1'] })).toEqual(merged('D1:E1'));
    expect(await read({ merges: ['B1:C1'] })).toEqual(merged('B1:C1'));
  });

  // ADR-023 verification (e): the merge starts in S.No, and Excel keeps only its text, so the Customer Code heading is hidden. The file is refused for the merge, not for a missing heading.
  it('refuses a merge across the heading row that starts in S.No and hides the Customer Code heading', async () => {
    expect(await read({ merges: ['A1:B1'] })).toEqual(merged('A1:B1'));
  });

  it('refuses a merge across two headings of ignored columns too: across the heading row it always hides a heading', async () => {
    const extra = [{ heading: 'Remarks', values: ['invented note', 'invented note', 'invented note'] }, { heading: 'Notes', values: ['other', 'other', 'other'] }];
    expect(await read({ extra, merges: ['L1:M1'] })).toEqual(merged('L1:M1'));
  });

  it('refuses a merge of a data heading with the cell under it', async () => {
    expect(await read({ merges: ['I1:I2'] })).toEqual(merged('I1:I2'));
  });

  it.each([
    ['only in S.No', 'A2:A4'],
    ['only in an ignored column', 'L2:L4'],
    ['only across ignored columns below the heading row', 'L3:M3'],
    ['only down S.No from the heading row', 'A1:A3'],
  ])('reads a workbook with a merge %s as it reads it without', async (_name, range) => {
    const extra = [{ heading: 'Remarks', values: ['invented note', 'invented note', 'invented note'] }, { heading: 'Notes', values: ['other', 'other', 'other'] }];
    const plain = await read({ extra });
    expect(plain.outcome).toBe('read');
    expect(await read({ extra, merges: [range] })).toEqual(plain);
  });

  it('places the data columns by their headings: a merge in an ignored column that stands where a data column usually does is not a fault', async () => {
    const extra = [{ heading: 'Remarks', values: ['a', 'b', 'c'] }];
    // Mobile is left of its usual place and the ignored column is last: a merge in column L never touches a data column, one in column I does.
    expect((await read({ extra, order: ['sNo', 'shortName', 'name', 'mobile'], merges: ['L2:L3'] })).outcome).toBe('read');
    expect(await read({ extra, order: ['sNo', 'shortName', 'name', 'mobile'], merges: ['D2:D3'] })).toEqual(merged('D2:D3'));
  });

  it('names every range, from the top and then from the left, and never a value of a cell', async () => {
    // Fewer than five: all of them, and their number.
    const data = [inventedRow({ address: 'CANARY-ADDRESS-693' }), inventedRow(), inventedRow(), inventedRow()];
    const reading = await read({ merges: ['H5:I5', 'E2:F2', 'C3:C4'] }, data);
    expect(reading).toEqual(merged('E2:F2', 'C3:C4', 'H5:I5'));
    expect(JSON.stringify(reading)).not.toContain('CANARY');
  });

  it('names the first five of six ranges and says there are six', async () => {
    const data = Array.from({ length: 6 }, () => inventedRow());
    expect(await read({ merges: ['F6:F7', 'E2:F2', 'E3:F3', 'E4:F4', 'E5:F5', 'B6:C6'] }, data)).toEqual({
      outcome: 'refused',
      refusal: { code: 'IMPORT_MERGED_CELLS', ranges: ['E2:F2', 'E3:F3', 'E4:F4', 'E5:F5', 'B6:C6'], count: 6 },
    });
  });

  it('comes before the header checks (step 6b before 7a): a merged data cell is named even when a heading is missing too', async () => {
    expect(await read({ omit: ['Mobile'], merges: ['E3:F3'] })).toEqual(merged('E3:F3'));
  });
});

describe('a file that is refused whole (AC-2, AC-3)', () => {
  const rows = [inventedRow()];

  it.each([
    ['a missing heading', { omit: ['Mobile'] }, { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] }],
    ['a renamed heading', { rename: { Email: 'E-mail' } }, { code: 'IMPORT_HEADING_MISSING', missing: ['Email'], extra: ['E-mail'] }],
    ['"Customer Code" together with "Customer Short Name"', { duplicate: { 'Customer Code': 'Customer Short Name' } }, { code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: true }],
    ['a heading twice', { duplicate: { Email: 'Email' } }, { code: 'IMPORT_HEADING_TWICE', headings: ['Email'] }],
    ['a column with no heading that holds data', { extra: [{ heading: null, values: ['x'] }] }, { code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] }],
    ['no sheet "Customer Master"', { sheetName: 'Sheet1', otherSheets: ['Notes'] }, { code: 'IMPORT_SHEET_MISSING', sheetNames: ['Notes', 'Sheet1'] }],
  ] as const)('%s', async (_name, options, refusal) => {
    expect(await readCustomerWorkbook(await buildCustomerWorkbook(rows, options as never))).toEqual({ outcome: 'refused', refusal });
  });

  // SQR-583-10 (a): when a file has two faults the earlier step of the order (ADR-023 11.3) is the one named, so the refusal does not depend on which fault the reader meets first.
  it('no "Mobile" heading and no data rows: the missing heading is named, not "no customers" (step 7a before 7b)', async () => {
    expect(await readCustomerWorkbook(await buildCustomerWorkbook([], { omit: ['Mobile'] }))).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] } });
  });

  it('2,413 rows and a column with data and no heading: the unnamed column is named, not the row count (step 7c before 8)', async () => {
    expect(await readCustomerWorkbook(await buildCustomerWorkbook(recordShapedRows(2_413), { styled: false, extra: [{ heading: null, values: ['x'] }] }))).toEqual({
      outcome: 'refused',
      refusal: { code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] },
    });
  }, 60_000);

  it('a sheet with headings and no customer', async () => {
    expect(await readCustomerWorkbook(await buildCustomerWorkbook([]))).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_NO_ROWS' } });
    expect(await readCustomerWorkbook(await buildCustomerWorkbook([{ sNo: 1 }, {}]))).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_NO_ROWS' } });
  });

  it('more than 2,000 data rows names how many the sheet has; 2,000 is accepted', async () => {
    expect(await readCustomerWorkbook(await buildCustomerWorkbook(recordShapedRows(2_001), { styled: false }))).toEqual({
      outcome: 'refused',
      refusal: { code: 'IMPORT_TOO_MANY_ROWS', rows: 2_001, limit: 2_000 },
    });
    expect(rowsOf(await readCustomerWorkbook(await buildCustomerWorkbook(recordShapedRows(2_000), { styled: false })))).toHaveLength(2_000);
  }, 60_000);

  it.each([
    ['bytes that are not a zip', new TextEncoder().encode('Customer Code;Customer Name\nEXPUMP;Example\n')],
    ['an archive that is not a workbook', buildZip([{ name: 'readme.txt', data: new TextEncoder().encode('invented') }])],
    ['an empty archive', buildZip([])],
  ])('%s says only that the file cannot be opened', async (_name, bytes) => {
    expect(await readCustomerWorkbook(bytes)).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } });
  });
});
