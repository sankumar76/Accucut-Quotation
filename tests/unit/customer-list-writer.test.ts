import { describe, expect, it } from 'vitest';

import { buildCustomerList } from '@/server/export/build-customer-list';
import { customerListModelSchema } from '@/server/export/customer-list-model';
import type { CustomerListRow } from '@/lib/masters/customer-sheet-format';

import { assertCustomerListFormat } from '../support/customer-list-readback';
import { loadWorkbook } from '../support/xlsx-parts';

/**
 * STORY-14.04 (AQP-585) AC-5 and AC-6 (T1, T4): the writer of the customer download, read back with ExcelJS against every output point of the format of record, with no customer, one and many (empty cells
 * included), and the plain-cell rule (no formula, no hyperlink, no rich text, no `'` prefix). The writer is called in process, as the export thread calls it. Every value is invented.
 */

const customer = (overrides: Partial<CustomerListRow> = {}): CustomerListRow => ({
  shortName: 'EXPUMP',
  name: 'Example Pumps Pvt Ltd',
  customerType: 'Direct',
  address: '1 Example Road, Example Town',
  state: 'Exampleland',
  pincode: '012345',
  country: 'India',
  phones: ['00000 00001', '00000 00002'],
  email: 'sales@example.invalid',
  gstin: '22EXPMP0001A1Z5',
  ...overrides,
});

const sparse = (shortName: string, name: string): CustomerListRow => ({
  shortName,
  name,
  customerType: null,
  address: null,
  state: null,
  pincode: null,
  country: null,
  phones: [],
  email: null,
  gstin: null,
});

describe('AC-5: the file of the format of record', () => {
  it('with no customer holds the header row only: one row at 24.9, the autofilter A1:K1, nothing below', async () => {
    const bytes = await buildCustomerList({ customers: [] });
    const sheet = await assertCustomerListFormat(bytes, []);
    expect(sheet.rowCount).toBe(1);
  });

  it('with one customer holds two rows, S.No 1, the Pincode and the Mobile as text', async () => {
    const customers = [customer()];
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    expect(sheet.getRow(2).getCell(1).value).toBe(1);
    // The leading zero survives because Pincode is a string cell.
    expect(sheet.getRow(2).getCell(7).value).toBe('012345');
    expect(sheet.getRow(2).getCell(9).value).toBe('00000 00001, 00000 00002');
  });

  it('with many customers numbers them from 1 in the order given, and a customer with nothing but its Code and Name has every other cell empty but styled', async () => {
    const customers = [customer(), sparse('EXVALVE', 'Example Valves Ltd'), customer({ shortName: 'EXBOLT', name: 'Example Bolts Co', phones: ['00000 00031'] }), sparse('EXDIE', 'Example Dies Ltd')];
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    expect([2, 3, 4, 5].map((row) => sheet.getRow(row).getCell(1).value)).toEqual([1, 2, 3, 4]);
    expect([2, 3, 4, 5].map((row) => sheet.getRow(row).getCell(2).value)).toEqual(['EXPUMP', 'EXVALVE', 'EXBOLT', 'EXDIE']);
    // Empty cells: no value, and `assertCustomerListFormat` has already proved the data style on each of them.
    expect(sheet.getRow(3).getCell(9).value).toBeNull();
    expect(sheet.getRow(3).getCell(11).value).toBeNull();
  });

  it('writes 2,000 customers in the same format (the largest file an import can hold)', async () => {
    const customers = Array.from({ length: 2_000 }, (_, index) => sparse(`EX${String(index).padStart(5, '0')}`, `Example Company Number ${index} Ltd`));
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    expect(sheet.rowCount).toBe(2_001);
  }, 60_000);
});

describe('AC-6: only plain cells', () => {
  it('writes a value that begins with =, +, - or @ as a string cell with no apostrophe, and no formula element anywhere', async () => {
    const customers = [customer({ name: '=SUM(A1:A9)', address: '+91 Example', state: '-Exampleland', country: '@India', customerType: '=HYPERLINK("http://example.invalid")', email: '=cmd|example', gstin: '@SUM(1)' })];
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    const row = sheet.getRow(2);
    expect([3, 4, 5, 6, 8, 10, 11].map((column) => row.getCell(column).value)).toEqual(['=SUM(A1:A9)', '=HYPERLINK("http://example.invalid")', '+91 Example', '-Exampleland', '@India', '=cmd|example', '@SUM(1)']);
    expect([3, 4, 5, 6, 8, 10, 11].every((column) => typeof row.getCell(column).value === 'string')).toBe(true);
  });

  it('writes an e-mail address as plain text, never a hyperlink, even though it looks like one', async () => {
    const customers = [customer({ email: 'sales@example.invalid', address: 'https://example.invalid/page' })];
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    expect(sheet.getRow(2).getCell(10).value).toBe('sales@example.invalid');
    expect(sheet.getRow(2).getCell(5).value).toBe('https://example.invalid/page');
  });

  it('keeps a long text and an unusual character exactly', async () => {
    const odd = `Example “Quoted” Ltd & Sons <Unit 5> ${'x'.repeat(300)}`;
    const customers = [customer({ name: odd, address: 'Line one\nLine two' })];
    const sheet = await assertCustomerListFormat(await buildCustomerList({ customers }), customers);
    expect(sheet.getRow(2).getCell(3).value).toBe(odd);
    expect(sheet.getRow(2).getCell(5).value).toBe('Line one\nLine two');
  });
});

describe('the thread model', () => {
  it('is read through its schema: a customer with an extra key or a rate is refused, so no rate can reach the file', () => {
    expect(customerListModelSchema.safeParse({ customers: [customer()] }).success).toBe(true);
    expect(customerListModelSchema.safeParse({ customers: [{ ...customer(), rates: [] }] }).success).toBe(false);
    expect(customerListModelSchema.safeParse({ customers: [{ ...customer(), id: 'x' }] }).success).toBe(false);
    expect(customerListModelSchema.safeParse({ customers: [{ ...customer(), phones: 'x' }] }).success).toBe(false);
    expect(customerListModelSchema.safeParse({}).success).toBe(false);
  });

  it('survives the file being read by the import reader: the workbook ExcelJS loads has the one sheet', async () => {
    const workbook = await loadWorkbook(await buildCustomerList({ customers: [customer()] }));
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Customer Master']);
  });
});
