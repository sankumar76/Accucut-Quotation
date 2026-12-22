import { describe, expect, it } from 'vitest';

import { type ImportCell } from '@/lib/masters/customer-import-cells';
import { checkImportRow } from '@/lib/masters/customer-import-checks';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import type { RawImportRow } from '@/lib/masters/customer-import-reading';

/**
 * The checks of one row of the import file (STORY-14.02 AC-4, AC-8; sizing r7 3.3.2; ux-spec 0.11.8 "Problem-row and warning reasons"): P01 to P04, P08 to P10 and W01 to W04, **every** reason of a row,
 * and a reason that never carries a cell value. Every value below is invented.
 */

const text = (value: string): ImportCell => ({ kind: 'text', text: value });
const EMPTY: ImportCell = { kind: 'empty' };

/** A good row: the text cells given, every other column empty. */
function row(cells: Partial<Record<ImportDataKey, ImportCell | string>>, excelRow = 2): RawImportRow {
  const filled = Object.fromEntries(IMPORT_DATA_KEYS.map((key) => [key, EMPTY])) as Record<ImportDataKey, ImportCell>;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell === undefined) continue;
    filled[key as ImportDataKey] = typeof cell === 'string' ? text(cell) : cell;
  }
  return { excelRow, cells: filled };
}

const GOOD = { shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' } as const;

describe('a row with nothing wrong (AC-4)', () => {
  it('has no reason and no warning, and carries the values as stored: the GSTIN in capitals, the phones split (the reader has trimmed every cell)', () => {
    const checked = checkImportRow(
      row({
        ...GOOD,
        shortName: 'EXPUMP',
        customerType: 'Primary',
        address: 'Plot 3\nExample Road',
        state: 'Example State',
        pincode: '123456',
        country: 'India',
        mobile: '00000 00000, 11111 11111; 22222 22222',
        email: 'sales@example.invalid',
        gstin: '00aaaaa0000a1z0',
      }),
    );
    expect(checked.reasons).toEqual([]);
    expect(checked.warnings).toEqual([]);
    expect(checked).toMatchObject({
      shortName: 'EXPUMP',
      name: 'Example Pumps Pvt Ltd',
      customerType: 'Primary',
      address: 'Plot 3\nExample Road',
      pincode: '123456',
      email: 'sales@example.invalid',
      gstin: '00AAAAA0000A1Z0',
      phones: ['00000 00000', '11111 11111', '22222 22222'],
    });
  });

  it('keeps a leading zero and the order of the numbers, and keeps an exact repeat once', () => {
    const checked = checkImportRow(row({ ...GOOD, pincode: '012345', mobile: '22222 22222\n11111 11111/22222 22222' }));
    expect(checked.pincode).toBe('012345');
    expect(checked.phones).toEqual(['22222 22222', '11111 11111']);
  });

  it('gives null for an empty cell', () => {
    const checked = checkImportRow(row(GOOD));
    expect(checked).toMatchObject({ customerType: null, address: null, state: null, pincode: null, country: null, email: null, gstin: null, phones: [] });
  });
});

describe('P01 to P04: the Code and the Name (AC-8)', () => {
  it('P01 for an empty Code and P02 for an empty Name, both on one row (every reason, not the first)', () => {
    const checked = checkImportRow(row({}));
    expect(checked.reasons).toEqual([
      { code: 'P01', column: 'Customer Code' },
      { code: 'P02', column: 'Customer Name' },
    ]);
    expect(checked.shortName).toBeNull();
    expect(checked.name).toBeNull();
  });

  it('P03 for a Code over 10 characters, with the limit; 10 characters are fine; a letter outside the basic plane counts as one', () => {
    expect(checkImportRow(row({ ...GOOD, shortName: 'EXPUMP12345' })).reasons).toEqual([{ code: 'P03', column: 'Customer Code', limit: 10 }]);
    expect(checkImportRow(row({ ...GOOD, shortName: 'EXPUMP1234' })).reasons).toEqual([]);
    expect(checkImportRow(row({ ...GOOD, shortName: '\u{1D4D0}'.repeat(10) })).reasons).toEqual([]);
  });

  it.each([
    ['Customer Code', { ...GOOD, shortName: 'EX​PUMP' }],
    ['Customer Name', { ...GOOD, name: 'Example\tPumps' }],
    ['Customer Type', { ...GOOD, customerType: 'Pri\u0000mary' }],
    ['State', { ...GOOD, state: 'Example‮State' }],
    ['Address', { ...GOOD, address: 'Plot 3\u0007 Example Road' }],
  ] as const)('P04 for a hidden or control character in %s', (column, cells) => {
    expect(checkImportRow(row(cells)).reasons).toEqual([{ code: 'P04', column }]);
  });

  it('a line break is fine in an Address and not in the other columns', () => {
    expect(checkImportRow(row({ ...GOOD, address: 'Line one\r\nLine two' })).reasons).toEqual([]);
    expect(checkImportRow(row({ ...GOOD, state: 'Line one\nLine two' })).reasons).toEqual([{ code: 'P04', column: 'State' }]);
  });

  it('a line break in an Address does not join the two halves of a hidden character around it: the form accepts that Address, so the import does too (SQR-583-78, BR-092)', () => {
    // A high surrogate, a line break and a low surrogate are three characters; with the break taken out they would be U+E0001 (LANGUAGE TAG), a format character.
    for (const lineBreak of ['\n', '\r\n', '\r']) {
      expect(checkImportRow(row({ ...GOOD, address: `Plot 3 \uDB40${lineBreak}\uDC01 Road` })).reasons, JSON.stringify(lineBreak)).toEqual([]);
    }
    // The same two characters side by side are a real pair, a hidden character, and so P04.
    expect(checkImportRow(row({ ...GOOD, address: 'Plot 3 \u{E0001} Road' })).reasons).toEqual([{ code: 'P04', column: 'Address' }]);
  });
});

describe('P08: a value over its limit is never cut (AC-4, AC-8)', () => {
  it.each([
    ['Customer Name', 'name', 100],
    ['Customer Type', 'customerType', 40],
    ['Address', 'address', 500],
    ['State', 'state', 60],
    ['Pincode', 'pincode', 10],
    ['Country', 'country', 60],
    ['GSTIN', 'gstin', 20],
    ['Email', 'email', 254],
  ] as const)('%s over %i characters', (column, key, limit) => {
    // An e-mail address that is over the limit is too long before it is a wrong address.
    const filler = key === 'email' ? `${'a'.repeat(limit)}@example.invalid` : 'x'.repeat(limit + 1);
    const checked = checkImportRow(row({ ...GOOD, [key]: filler }));
    expect(checked.reasons).toEqual([{ code: 'P08', column, limit }]);
    // Nothing is cut: the cell is still whole in the row.
    expect(checked[key]).toBe(key === 'gstin' ? filler.toUpperCase() : filler);
  });

  it('exactly at the limit is fine', () => {
    expect(checkImportRow(row({ ...GOOD, name: 'x'.repeat(100), address: 'y'.repeat(500) })).reasons).toEqual([]);
  });

  it('more than 10 phone numbers, with how many the row has', () => {
    const eleven = Array.from({ length: 11 }, (_, index) => `0000${index} 00000`).join(', ');
    expect(checkImportRow(row({ ...GOOD, mobile: eleven })).reasons).toEqual([{ code: 'P08', column: 'Mobile', limit: 10, numbers: 11 }]);
    expect(checkImportRow(row({ ...GOOD, mobile: Array.from({ length: 10 }, (_, index) => `0000${index}`).join(',') })).reasons).toEqual([]);
  });

  it('one phone number over 30 characters', () => {
    expect(checkImportRow(row({ ...GOOD, mobile: `${'1'.repeat(31)}, 00000 00000` })).reasons).toEqual([{ code: 'P08', column: 'Mobile', limit: 30 }]);
    expect(checkImportRow(row({ ...GOOD, mobile: '1'.repeat(30) })).reasons).toEqual([]);
  });

  it('a control character in a phone entry is P04 on Mobile', () => {
    expect(checkImportRow(row({ ...GOOD, mobile: '00000\t00000' })).reasons).toEqual([{ code: 'P04', column: 'Mobile' }]);
  });
});

describe('P09: one e-mail address per customer (AC-8)', () => {
  it('a cell that is not an address', () => {
    const checked = checkImportRow(row({ ...GOOD, email: 'not-an-address' }));
    expect(checked.reasons).toEqual([{ code: 'P09', column: 'Email' }]);
    expect(checked.emailCell).toBeNull();
  });

  it.each([
    ['a comma', 'sales@example.invalid, stores@example.invalid'],
    ['a semicolon', 'sales@example.invalid;stores@example.invalid'],
    ['a space', 'sales@example.invalid stores@example.invalid'],
    ['a line break', 'sales@example.invalid\nstores@example.invalid'],
  ])('two addresses separated by %s carry the detail several, and the cell is kept on the row for the sentence', (_name, cell) => {
    const checked = checkImportRow(row({ ...GOOD, email: cell }));
    expect(checked.reasons).toEqual([{ code: 'P09', column: 'Email', several: true }]);
    expect(checked.emailCell).toBe(cell);
  });
});

describe('P10: a cell that cannot be read (AC-4, AC-8)', () => {
  it('names the column and why, and the field is empty', () => {
    const checked = checkImportRow(row({ ...GOOD, pincode: { kind: 'unreadable', why: 'fraction' }, country: { kind: 'unreadable', why: 'date' } }));
    expect(checked.reasons).toEqual([
      { code: 'P10', column: 'Pincode', why: 'fraction' },
      { code: 'P10', column: 'Country', why: 'date' },
    ]);
    expect(checked.pincode).toBeNull();
  });

  it('an unreadable Code or Name is P10 and not also empty (P01, P02)', () => {
    const checked = checkImportRow(row({ shortName: { kind: 'unreadable', why: 'boolean' }, name: { kind: 'unreadable', why: 'error' } }));
    expect(checked.reasons).toEqual([
      { code: 'P10', column: 'Customer Code', why: 'boolean' },
      { code: 'P10', column: 'Customer Name', why: 'error' },
    ]);
  });
});

describe('every reason of a row, in the order of the columns (BR-088)', () => {
  it('lists them all', () => {
    const checked = checkImportRow(row({ shortName: 'EXPUMP12345', name: 'x'.repeat(101), pincode: { kind: 'unreadable', why: 'negative' }, email: 'nope', mobile: '1'.repeat(31) }));
    expect(checked.reasons.map((reason) => `${reason.code} ${reason.column ?? ''}`)).toEqual(['P03 Customer Code', 'P08 Customer Name', 'P10 Pincode', 'P08 Mobile', 'P09 Email']);
  });
});

describe('W01 to W04: a warning never stops a row (AC-8)', () => {
  it('names the column of each, and the row is still good', () => {
    const checked = checkImportRow(row({ ...GOOD, gstin: '00AAAAA0000A1', pincode: '12345', country: '123456', mobile: '00000 00000A' }));
    expect(checked.reasons).toEqual([]);
    expect(checked.warnings).toEqual([
      { code: 'W02', column: 'Pincode' },
      { code: 'W03', column: 'Country' },
      { code: 'W04', column: 'Mobile' },
      { code: 'W01', column: 'GSTIN' },
    ]);
  });

  it('W04 once for a row, whatever the number of numbers that have it', () => {
    const checked = checkImportRow(row({ ...GOOD, mobile: '11111A, 22222B, 123456789012345678' }));
    expect(checked.warnings).toEqual([{ code: 'W04', column: 'Mobile' }]);
  });

  it('a good GSTIN, a 6-digit Pincode and a country name warn about nothing', () => {
    expect(checkImportRow(row({ ...GOOD, gstin: '00AAAAA0000A1Z0', pincode: '123456', country: 'India' })).warnings).toEqual([]);
  });

  it('a problem row carries no warning', () => {
    expect(checkImportRow(row({ shortName: 'EXPUMP', pincode: '12345' })).warnings).toEqual([]);
  });
});

describe('a reason never carries a cell value (RISK-048, NFR-041)', () => {
  it('the reasons and warnings of a row full of canaries hold none of them', () => {
    const checked = checkImportRow(
      row({ shortName: 'CANARY-CODE-70', name: `CANARY-NAME-${'x'.repeat(100)}`, address: 'CANARY-ADDRESS-71', state: 'CANARY-STATE-72', pincode: 'CANARY-PIN-73', email: 'CANARY-MAIL@canary.invalid;x@canary.invalid', gstin: 'CANARY-GST-75', mobile: 'CANARY-PHONE-76A' }),
    );
    const said = JSON.stringify([checked.reasons, checked.warnings]);
    expect(said).not.toMatch(/CANARY/i);
    expect(checked.reasons.length).toBeGreaterThan(2);
  });
});
