import { describe, expect, it } from 'vitest';

import { customerListFileName } from '@/lib/export/customer-list-file-name';
import { isExportFileName } from '@/lib/export/file-name';
import { CUSTOMER_IMPORT_HEADINGS } from '@/lib/masters/customer-import-headings';
import { CUSTOMER_SHEET_FORMAT, customerSheetCells, type CustomerListRow } from '@/lib/masters/customer-sheet-format';
import { COMPANY_AND_PRODUCT_NAME } from '@/lib/product-name';

/**
 * STORY-14.04 (AQP-585) AC-4, AC-5: the one constant that is the source of every value of the download's format (ADR-023 decision 7, DL-738, DL-744), pinned here to the numbers of the story, and the file name
 * in IST. The writer and the read-back read the constant; this file is where the numbers themselves are written down a second time, so a change of the constant is found by a test and not hidden by it.
 */

describe('AC-5: CUSTOMER_SHEET_FORMAT holds the format of record', () => {
  it('names the one sheet and the 11 headings, in the order of the record, with the import table as the one source', () => {
    expect(CUSTOMER_SHEET_FORMAT.sheetName).toBe('Customer Master');
    expect(CUSTOMER_SHEET_FORMAT.columns.map((column) => column.heading)).toEqual([
      'S.No',
      'Customer Code',
      'Customer Name',
      'Customer Type',
      'Address',
      'State',
      'Pincode',
      'Country',
      'Mobile',
      'Email',
      'GSTIN',
    ]);
    expect(CUSTOMER_SHEET_FORMAT.columns.map((column) => column.heading)).toEqual(CUSTOMER_IMPORT_HEADINGS.map((heading) => heading.heading));
    expect(CUSTOMER_SHEET_FORMAT.columns.map((column) => column.key)).toEqual(CUSTOMER_IMPORT_HEADINGS.map((heading) => heading.key));
  });

  it('holds every width to full precision, A to K', () => {
    expect(CUSTOMER_SHEET_FORMAT.columns.map((column) => column.width)).toEqual([5.44140625, 15.109375, 53.109375, 20.109375, 72.5546875, 15.88671875, 11.44140625, 18.88671875, 38, 41, 29]);
  });

  it('holds the row height, the two styles, the filter rule and the fixed author', () => {
    expect(CUSTOMER_SHEET_FORMAT.rowHeight).toBe(24.9);
    expect(CUSTOMER_SHEET_FORMAT.headerStyle).toMatchObject({ font: { name: 'Cambria', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }, fill: { argb: 'FF4A7085' } });
    expect(CUSTOMER_SHEET_FORMAT.dataStyle).toMatchObject({ font: { name: 'Cambria', size: 10, color: { argb: 'FF000000' } } });
    expect(CUSTOMER_SHEET_FORMAT.alignment).toEqual({ horizontal: 'center', vertical: 'middle', wrapText: false });
    expect(CUSTOMER_SHEET_FORMAT.borderStyle).toBe('thin');
    expect(CUSTOMER_SHEET_FORMAT.numberFormat).toBe('General');
    expect(CUSTOMER_SHEET_FORMAT.autoFilterOf(0)).toBe('A1:K1');
    expect(CUSTOMER_SHEET_FORMAT.autoFilterOf(1)).toBe('A1:K2');
    expect(CUSTOMER_SHEET_FORMAT.autoFilterOf(186)).toBe('A1:K187');
    // A fixed product name, never a person's: the current name of the product, read from the one place that writes it (AQP-389), so a rename needs no edit here.
    expect(CUSTOMER_SHEET_FORMAT.author).toBe(COMPANY_AND_PRODUCT_NAME);
    expect(CUSTOMER_SHEET_FORMAT.author).toBe('Accucut RFQ Portal');
  });

  it('is deeply read-only: a writer cannot change a value that a test then reads back', () => {
    expect(Object.isFrozen(CUSTOMER_SHEET_FORMAT)).toBe(true);
    expect(Object.isFrozen(CUSTOMER_SHEET_FORMAT.columns)).toBe(true);
    expect(Object.isFrozen(CUSTOMER_SHEET_FORMAT.headerStyle.font)).toBe(true);
  });
});

const row = (overrides: Partial<CustomerListRow> = {}): CustomerListRow => ({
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

describe('AC-1, AC-5: the cells of a customer, A to K', () => {
  it('numbers S.No from 1 and writes the phones joined with ", " in saved order, Pincode and Mobile as text', () => {
    expect(customerSheetCells(row(), 1)).toEqual([1, 'EXPUMP', 'Example Pumps Pvt Ltd', 'Direct', '1 Example Road, Example Town', 'Exampleland', '012345', 'India', '00000 00001, 00000 00002', 'sales@example.invalid', '22EXPMP0001A1Z5']);
    expect(customerSheetCells(row(), 7)[0]).toBe(7);
  });

  it('leaves a missing detail empty (null), a customer with no number has an empty Mobile cell, and nothing else is ever a number', () => {
    const cells = customerSheetCells(row({ customerType: null, address: null, state: null, pincode: null, country: null, phones: [], email: null, gstin: null }), 2);
    expect(cells).toEqual([2, 'EXPUMP', 'Example Pumps Pvt Ltd', null, null, null, null, null, null, null, null]);
    expect(cells.filter((cell) => typeof cell === 'number')).toEqual([2]);
  });

  it('keeps a value that begins with =, +, - or @ as it is: no apostrophe prefix is added (AC-6)', () => {
    const cells = customerSheetCells(row({ name: '=SUM(A1)', address: '+91 Example', state: '-Exampleland', country: '@India' }), 1);
    expect(cells.slice(2, 8)).toEqual(['=SUM(A1)', 'Direct', '+91 Example', '-Exampleland', '012345', '@India']);
  });
});

describe('AC-4: the file name', () => {
  it('is Customer-Master-<YYYY-MM-DD>-<HHmm>.xlsx in IST', () => {
    // 09:00 UTC is 14:30 IST.
    expect(customerListFileName(new Date('2026-12-12T09:00:00.000Z'))).toBe('Customer-Master-2026-12-12-1430.xlsx');
  });

  it('follows the IST day across midnight: 19:00 UTC on 15 November is 00:30 on 16 November, and a time before 10:00 keeps its leading zero', () => {
    expect(customerListFileName(new Date('2026-11-15T19:00:00.000Z'))).toBe('Customer-Master-2026-11-16-0030.xlsx');
    expect(customerListFileName(new Date('2026-12-01T03:35:00.000Z'))).toBe('Customer-Master-2026-12-01-0905.xlsx');
    expect(customerListFileName(new Date('2026-12-31T18:29:59.000Z'))).toBe('Customer-Master-2026-12-31-2359.xlsx');
  });

  it('is a name the file response accepts, and holds no customer value', () => {
    const name = customerListFileName(new Date('2026-12-12T09:00:00.000Z'));
    expect(isExportFileName(name)).toBe(true);
    expect(name).toMatch(/^Customer-Master-\d{4}-\d{2}-\d{2}-\d{4}\.xlsx$/u);
  });

  it('refuses an invalid date: that is a mistake in the code', () => {
    expect(() => customerListFileName(new Date('not a date'))).toThrow(RangeError);
  });
});
