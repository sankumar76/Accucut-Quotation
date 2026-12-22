import { describe, expect, it } from 'vitest';

import {
  CUSTOMER_IMPORT_HEADINGS,
  CUSTOMER_IMPORT_SHEET_NAME,
  columnLetters,
  decideHeader,
  IMPORT_DATA_KEYS,
  normaliseHeading,
  unnamedColumnRefusal,
  type HeaderCell,
} from '@/lib/masters/customer-import-headings';

import { INVENTED_HEADINGS } from '../support/customer-workbook';

/**
 * The header rule (STORY-14.02 AC-3; BR-091; DL-624 (1); sizing r7 3.3). Every class of column, the synonym alone and with "Customer Code", a renamed heading, any order. The tests carry their own list of the
 * 11 headings (`INVENTED_HEADINGS`), so a change to the product's table is found here and not hidden.
 */

const row = (...headings: Array<string | null>): HeaderCell[] => headings.map((text, index) => ({ column: index + 1, text }));
const all = (): Array<string | null> => [...INVENTED_HEADINGS];

describe('the one table of headings', () => {
  it('lists the 11 headings of the record in order, and only Customer Code has a synonym', () => {
    expect(CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading)).toEqual([...INVENTED_HEADINGS]);
    expect(CUSTOMER_IMPORT_HEADINGS.filter((entry) => entry.synonyms.length > 0)).toEqual([{ key: 'shortName', heading: 'Customer Code', synonyms: ['Customer Short Name'] }]);
    expect(IMPORT_DATA_KEYS).toHaveLength(10);
    expect(IMPORT_DATA_KEYS).not.toContain('sNo');
    expect(CUSTOMER_IMPORT_SHEET_NAME).toBe('Customer Master');
  });
});

describe('a file that is accepted (AC-3)', () => {
  it('has the 11 headings in the order of the record', () => {
    const decision = decideHeader(row(...all()));
    expect(decision).toMatchObject({ ok: true, synonymUsed: false, ignored: [], unnamedColumns: [] });
    if (decision.ok) expect(decision.columns).toEqual({ sNo: 1, shortName: 2, name: 3, customerType: 4, address: 5, state: 6, pincode: 7, country: 8, mobile: 9, email: 10, gstin: 11 });
  });

  it('differs only in capital letters or surrounding spaces', () => {
    const shouting = INVENTED_HEADINGS.map((heading, index) => (index % 2 === 0 ? `  ${heading.toUpperCase()}  ` : heading.toLowerCase()));
    expect(decideHeader(row(...shouting)).ok).toBe(true);
  });

  it('has the columns in any order', () => {
    const decision = decideHeader(row(...[...INVENTED_HEADINGS].reverse()));
    expect(decision.ok).toBe(true);
    if (decision.ok) expect(decision.columns).toMatchObject({ gstin: 1, shortName: 10, sNo: 11 });
  });

  it('reads "Customer Short Name" in place of "Customer Code" and says so', () => {
    const headings = all().map((heading) => (heading === 'Customer Code' ? 'customer short name ' : heading));
    const decision = decideHeader(row(...headings));
    expect(decision).toMatchObject({ ok: true, synonymUsed: true });
    if (decision.ok) expect(decision.columns.shortName).toBe(2);
  });

  it('ignores an extra column with its own heading, and names it as the file spells it', () => {
    const decision = decideHeader(row(...all(), ' Remarks ', 'Region'));
    expect(decision).toMatchObject({ ok: true, ignored: [{ column: 12, heading: 'Remarks' }, { column: 13, heading: 'Region' }] });
  });

  it('keeps a column without a heading apart, to be judged by its cells', () => {
    const decision = decideHeader(row(...all(), null, '   '));
    expect(decision).toMatchObject({ ok: true, unnamedColumns: [12, 13] });
  });
});

describe('a file that is refused (AC-3)', () => {
  it('lacks a heading: the template\'s spelling is named, and the headed columns that are not in the template with it', () => {
    const headings = all().filter((heading) => heading !== 'Mobile');
    expect(decideHeader(row(...headings, 'Mobile No.'))).toEqual({
      ok: false,
      refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Mobile No.'] },
    });
  });

  it('has a renamed heading, which is a missing one, so a lost column is never read as blanks', () => {
    const headings = all().map((heading) => (heading === 'Email' ? 'E-mail' : heading));
    expect(decideHeader(row(...headings))).toMatchObject({ ok: false, refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['Email'], extra: ['E-mail'] } });
  });

  it('has an empty sheet row: every heading is missing', () => {
    const decision = decideHeader(row(null, null));
    expect(decision).toMatchObject({ ok: false, refusal: { code: 'IMPORT_HEADING_MISSING' } });
    if (!decision.ok && decision.refusal.code === 'IMPORT_HEADING_MISSING') expect(decision.refusal.missing).toHaveLength(11);
  });

  it('has "Customer Code" together with "Customer Short Name": one pair, the portal does not pick', () => {
    expect(decideHeader(row(...all(), 'Customer Short Name'))).toEqual({ ok: false, refusal: { code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: true } });
  });

  it('has "Customer Short Name" twice: the doubled heading is named as it is in the file, not "Customer Code" (SQR-583-18)', () => {
    const withoutCode = all().filter((heading) => heading !== 'Customer Code');
    expect(decideHeader(row(...withoutCode, 'Customer Short Name', 'customer short name'))).toEqual({ ok: false, refusal: { code: 'IMPORT_HEADING_TWICE', headings: ['Customer Short Name'] } });
  });

  it('has a heading twice in any other way, the capitals ignored', () => {
    expect(decideHeader(row(...all(), 'EMAIL'))).toEqual({ ok: false, refusal: { code: 'IMPORT_HEADING_TWICE', headings: ['Email'] } });
    expect(decideHeader(row(...all(), 'Email', 'GSTIN'))).toEqual({ ok: false, refusal: { code: 'IMPORT_HEADING_TWICE', headings: ['Email', 'GSTIN'] } });
  });

  it('says what is missing before what is doubled', () => {
    const headings = all().filter((heading) => heading !== 'State');
    expect(decideHeader(row(...headings, 'Email'))).toMatchObject({ ok: false, refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['State'] } });
  });
});

describe('a column with no heading (AC-3)', () => {
  it('that holds data refuses the file and names the column letters', () => {
    expect(unnamedColumnRefusal([12, 14], new Set([12, 14, 3]))).toEqual({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L', 'N'] });
    expect(unnamedColumnRefusal([12], new Set([12]))).toEqual({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] });
  });

  it('whose cells are all empty is ignored silently', () => {
    expect(unnamedColumnRefusal([12, 13], new Set())).toBeNull();
    expect(unnamedColumnRefusal([], new Set([5]))).toBeNull();
  });
});

describe('helpers', () => {
  it('compare headings without capitals or surrounding spaces', () => {
    expect(normaliseHeading('  Customer CODE ')).toBe('customer code');
  });

  it('name columns by letters: 1 is A, 11 is K, 12 is L, 26 is Z, 27 is AA, 703 is AAA', () => {
    expect([1, 11, 12, 26, 27, 52, 53, 703].map(columnLetters)).toEqual(['A', 'K', 'L', 'Z', 'AA', 'AZ', 'BA', 'AAA']);
  });
});
