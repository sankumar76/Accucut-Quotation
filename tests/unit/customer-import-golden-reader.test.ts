import { describe, expect, it } from 'vitest';

import type { ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { CUSTOMER_IMPORT_PREVIEW_VERSION } from '@/lib/masters/customer-import-limits';
import type { RawImportRow } from '@/lib/masters/customer-import-reading';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';

import { expectDigestFor } from '../support/golden-digests';
import { buildCustomerWorkbook, type InventedRow } from '../support/customer-workbook';

/**
 * The golden reader test (ADR-023 decision 12.2.2; SQR-583-67). The version number covers "the reader's or the planner's rules": the planner is pinned by `customer-import-golden-plan.test.ts`, and this
 * test pins the reader. It builds one invented workbook at run time with one cell of each kind the reader decides on (a number with a thousands format, text with a leading zero and with spaces, a hyperlink, a
 * rich text, a formula with a stored result and without, text that begins with `=`, a fraction, a negative number, a date, a true or false value, spaces only) and compares what the reader makes of it with the
 * expectation below and with the digest recorded for this version (`tests/support/golden-digests.ts`, append-only). A change in how a cell is read makes it fail; the way to make it pass is to raise
 * `CUSTOMER_IMPORT_PREVIEW_VERSION` and add the new digest, so a preview made under the old reading is refused as `Preview expired`. Every value is invented.
 */

const FIRST_GOLDEN_VERSION = 2;
const READER_DIGESTS: Readonly<Record<number, string>> = {
  2: 'e962b61dfbcaeff9ee54701dbfa6b30dab1b3f0885ac04f467dc4f58f96102f8',
};

const EMPTY: ImportCell = { kind: 'empty' };
const text = (value: string): ImportCell => ({ kind: 'text', text: value });
const unreadable = (why: 'date' | 'boolean' | 'fraction' | 'negative' | 'noResult'): ImportCell => ({ kind: 'unreadable', why });

function row(excelRow: number, cells: Partial<Record<ImportDataKey, ImportCell>>): RawImportRow {
  const filled = Object.fromEntries(IMPORT_DATA_KEYS.map((key) => [key, EMPTY])) as Record<ImportDataKey, ImportCell>;
  return { excelRow, cells: { ...filled, ...cells } };
}

const WORKBOOK_ROWS: ReadonlyArray<InventedRow> = [
  { shortName: 'EXA', name: '  Example A Ltd ', pincode: '012345', mobile: { value: 1_234_567_890, numFmt: '#,##0' }, country: 91 },
  {
    shortName: 'EXB',
    name: 'Example B Ltd',
    email: { text: 'sales@example.invalid', hyperlink: 'mailto:hidden@example.invalid' },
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
    email: { richText: [{ text: 'a@' }, { text: 'example.invalid' }] },
  },
];

const EXPECTED_ROWS: ReadonlyArray<RawImportRow> = [
  row(2, { shortName: text('EXA'), name: text('Example A Ltd'), pincode: text('012345'), mobile: text('1234567890'), country: text('91') }),
  row(3, { shortName: text('EXB'), name: text('Example B Ltd'), email: text('sales@example.invalid'), gstin: text('00AAAAA0000A1Z0'), address: unreadable('noResult') }),
  row(4, {
    shortName: text('EXC'),
    name: text('Example C Ltd'),
    pincode: unreadable('fraction'),
    state: unreadable('date'),
    customerType: unreadable('boolean'),
    country: unreadable('negative'),
    address: text('=SUM(1,2)'),
    email: text('a@example.invalid'),
  }),
];

describe('the golden reader (ADR-023 12.2.2)', () => {
  it('reads the fixed workbook cell by cell exactly as the stored expectation says', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(WORKBOOK_ROWS));
    if (reading.outcome !== 'read') throw new Error(`expected a reading, got ${JSON.stringify(reading)}`);
    expect(reading.rows).toEqual(EXPECTED_ROWS);
  });

  it('the reading has the digest recorded for this version, and no past version\'s digest was dropped: a change of reading must raise the version', async () => {
    const reading = await readCustomerWorkbook(await buildCustomerWorkbook(WORKBOOK_ROWS));
    if (reading.outcome !== 'read') throw new Error(`expected a reading, got ${JSON.stringify(reading)}`);
    expectDigestFor(READER_DIGESTS, FIRST_GOLDEN_VERSION, CUSTOMER_IMPORT_PREVIEW_VERSION, reading.rows);
  });
});
