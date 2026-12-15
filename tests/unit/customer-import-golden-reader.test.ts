import { describe, expect, it } from 'vitest';

import { readCellValue, type ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { CUSTOMER_IMPORT_PREVIEW_VERSION } from '@/lib/masters/customer-import-limits';
import type { RawImportRow, WorkbookReading } from '@/lib/masters/customer-import-reading';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';

import { expectDigestFor } from '../support/golden-digests';
import { buildCustomerWorkbook, type InventedRow, type WorkbookOptions } from '../support/customer-workbook';

/**
 * The golden reader test (ADR-023 decision 12.2.2; SQR-583-67). The version number covers "the reader's or the planner's rules": the planner is pinned by `customer-import-golden-plan.test.ts`, and this
 * test pins the reader in three parts. (1) One invented workbook, built at run time, with one cell of each kind the reader decides on: a number with a thousands format, text with a leading zero and with spaces,
 * a hyperlink, a rich text, a formula with a stored text result, a stored number result and none, text that begins with `=`, a fraction, a negative number, a number past the safe integers, an error, a date, a
 * true or false value, spaces only. (2) A second workbook for the rules of the whole file: the sheet name in other capitals, the `Customer Short Name` heading, shuffled columns, a column the import ignores and
 * a blank row, with `howRead`. (3) The cells the file cannot hold but the reader must still answer for (`other`, a shared formula). All three are compared with the expectation below and with the digest recorded
 * for this version (`tests/support/golden-digests.ts`, append-only). A change in how a cell or a file is read makes it fail; the way to make it pass is to raise `CUSTOMER_IMPORT_PREVIEW_VERSION` and add the
 * new digest, so a preview made under the old reading is refused as `Preview expired`. Every value is invented.
 */

const FIRST_GOLDEN_VERSION = 2;
const READER_DIGESTS: Readonly<Record<number, string>> = {
  2: 'b02c9f304598dfb6de370a3e35ff2fa4c0164e8a3fdc1e554b973cc3bba66022',
};

const EMPTY: ImportCell = { kind: 'empty' };
const text = (value: string): ImportCell => ({ kind: 'text', text: value });
const unreadable = (why: 'date' | 'boolean' | 'error' | 'fraction' | 'negative' | 'unsafe' | 'noResult' | 'other'): ImportCell => ({ kind: 'unreadable', why });

function row(excelRow: number, cells: Partial<Record<ImportDataKey, ImportCell>>): RawImportRow {
  const filled = Object.fromEntries(IMPORT_DATA_KEYS.map((key) => [key, EMPTY])) as Record<ImportDataKey, ImportCell>;
  return { excelRow, cells: { ...filled, ...cells } };
}

const CELL_ROWS: ReadonlyArray<InventedRow> = [
  { shortName: 'EXA', name: '  Example A Ltd ', pincode: '012345', mobile: { value: 1_234_567_890, numFmt: '#,##0' }, country: 91 },
  {
    shortName: 'EXB',
    name: 'Example B Ltd',
    email: { text: 'sales@example.test', hyperlink: 'mailto:hidden@example.test' },
    gstin: { formula: 'A1&"x"', result: '00AAAAA0000A1Z0' },
    address: { formula: '1+1' },
  },
  {
    shortName: 'EXC',
    name: 'Example C Ltd',
    pincode: 560_001.5,
    state: new Date(Date.UTC(2026, 0, 2)),
    customerType: true,
    country: -3,
    address: '=SUM(1,2)',
    mobile: '   ',
    email: { richText: [{ text: 'a@' }, { text: 'example.test' }] },
  },
  { shortName: 'EXD', name: 'Example D Ltd', pincode: { error: '#N/A' }, country: 2 ** 60, mobile: { formula: '1+2', result: 5_550_123 } },
];

const EXPECTED_CELL_ROWS: ReadonlyArray<RawImportRow> = [
  row(2, { shortName: text('EXA'), name: text('Example A Ltd'), pincode: text('012345'), mobile: text('1234567890'), country: text('91') }),
  row(3, { shortName: text('EXB'), name: text('Example B Ltd'), email: text('sales@example.test'), gstin: text('00AAAAA0000A1Z0'), address: unreadable('noResult') }),
  row(4, {
    shortName: text('EXC'),
    name: text('Example C Ltd'),
    pincode: unreadable('fraction'),
    state: unreadable('date'),
    customerType: unreadable('boolean'),
    country: unreadable('negative'),
    address: text('=SUM(1,2)'),
    email: text('a@example.test'),
  }),
  row(5, { shortName: text('EXD'), name: text('Example D Ltd'), pincode: unreadable('error'), country: unreadable('unsafe'), mobile: text('5550123') }),
];

// The rules of the whole file: sheet name in other capitals, the Code under its other heading, columns in another order, a column the import does not know, and a blank row between two customers.
const FILE_ROWS: ReadonlyArray<InventedRow> = [
  { shortName: 'EXE', name: 'Example E Ltd', state: 'Example State', mobile: '+99 555 0101' },
  { shortName: 'EXF', name: 'Example F Ltd' },
  { shortName: 'EXG', name: 'Example G Ltd', email: 'sales@example.test' },
];
const FILE_OPTIONS: WorkbookOptions = {
  sheetName: 'CUSTOMER master',
  rename: { 'Customer Code': 'Customer Short Name' },
  order: ['name', 'mobile', 'shortName', 'email', 'state'],
  extra: [{ heading: 'Remarks', values: ['first', 'second', 'third'] }],
  emptyRows: [2],
};
const EXPECTED_FILE_ROWS: ReadonlyArray<RawImportRow> = [
  row(2, { shortName: text('EXE'), name: text('Example E Ltd'), state: text('Example State'), mobile: text('+99 555 0101') }),
  row(4, { shortName: text('EXG'), name: text('Example G Ltd'), email: text('sales@example.test') }),
];
const EXPECTED_FILE_HOW_READ = { ignoredColumns: ['Remarks'], shortNameReadAsCode: true };

// What the reader answers for values a workbook cannot be made to hold: a value of a shape it does not know, a shared formula with and without its stored result, and a number that is not finite.
const CELL_CASES: ReadonlyArray<readonly [string, unknown, ImportCell]> = [
  ['an object of no known shape', { foo: 1 }, unreadable('other')],
  ['a shared formula with a stored number', { sharedFormula: 'A2', result: 7 }, text('7')],
  ['a shared formula with no result', { sharedFormula: 'A2' }, unreadable('noResult')],
  ['a number that is not finite', Number.POSITIVE_INFINITY, unreadable('unsafe')],
];

async function readingOf(rows: ReadonlyArray<InventedRow>, options?: WorkbookOptions): Promise<Extract<WorkbookReading, { outcome: 'read' }>> {
  const reading = await readCustomerWorkbook(await buildCustomerWorkbook(rows, options));
  if (reading.outcome !== 'read') throw new Error(`expected a reading, got ${JSON.stringify(reading)}`);
  return reading;
}

describe('the golden reader (ADR-023 12.2.2)', () => {
  it('reads the fixed workbook cell by cell exactly as the stored expectation says', async () => {
    expect((await readingOf(CELL_ROWS)).rows).toEqual(EXPECTED_CELL_ROWS);
  });

  it('reads the rules of the whole file as the stored expectation says: sheet name, the Short Name heading, shuffled columns, an ignored column, a blank row, and how it was read', async () => {
    const reading = await readingOf(FILE_ROWS, FILE_OPTIONS);
    expect(reading.rows).toEqual(EXPECTED_FILE_ROWS);
    expect(reading.howRead).toEqual(EXPECTED_FILE_HOW_READ);
  });

  it.each(CELL_CASES)('answers for %s', (_name, value, expected) => {
    expect(readCellValue(value)).toEqual(expected);
  });

  it('the readings have the digest recorded for this version, and no past version\'s digest was dropped: a change of reading must raise the version', async () => {
    const plain = await readingOf(CELL_ROWS);
    const file = await readingOf(FILE_ROWS, FILE_OPTIONS);
    const cells = CELL_CASES.map(([, value]) => readCellValue(value));
    expectDigestFor(READER_DIGESTS, FIRST_GOLDEN_VERSION, CUSTOMER_IMPORT_PREVIEW_VERSION, { plain: { howRead: plain.howRead, rows: plain.rows }, file: { howRead: file.howRead, rows: file.rows }, cells });
  });
});
