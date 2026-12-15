import { describe, expect, it } from 'vitest';

import {
  cardBadges,
  firstTab,
  howReadLines,
  nothingToImport,
  reasonSentence,
  summaryLines,
  tabCount,
  tiles,
  warningSentence,
} from '@/components/features/masters/customer-import-preview-texts';
import { announcement } from '@/components/features/masters/customer-import-texts';
import type { ImportPreviewRow, ImportPreviewTotals } from '@/lib/masters/customer-import-preview';

/**
 * The words of SCR-28's preview (STORY-14.02 AC-5 to AC-8, AC-10; ux-spec 0.11.8). Each sentence is written out here as the spec has it, on purpose: a test that built them from the source would pass for any change.
 */

const TOTALS: ImportPreviewTotals = {
  rowsRead: 12,
  toAdd: 5,
  toUpdate: 4,
  toRestore: 0,
  noChange: 1,
  problemRows: 2,
  rowsWithWarnings: 0,
  clearedFields: 0,
  customersWithClearedFields: 0,
  removedNumbers: 0,
  customersWithRemovedNumbers: 0,
  spellingChanges: 0,
};

const problem = (extra: Partial<Extract<ImportPreviewRow, { kind: 'problem' }>> = {}): Extract<ImportPreviewRow, { kind: 'problem' }> => ({ kind: 'problem', excelRow: 5, shortName: 'EXPUMP', name: 'Example', reasons: [{ code: 'P01', column: 'Customer Code' }], ...extra });

describe('the announcement when the preview appears (AC-10)', () => {
  it('says the groups that have rows, in the order of the tabs, and the problem rows last', () => {
    expect(announcement(TOTALS)).toBe('Preview ready: 5 to add, 4 to update, 2 problem rows.');
    expect(announcement({ ...TOTALS, toAdd: 0, toUpdate: 0, toRestore: 1, problemRows: 1 })).toBe('Preview ready: 1 to restore, 1 problem row.');
  });
});

describe('the reasons (AC-8), in the spec\'s sentences', () => {
  const say = (reason: Parameters<typeof reasonSentence>[0], row = problem()) => reasonSentence(reason, row);

  it('P01 to P04', () => {
    expect(say({ code: 'P01', column: 'Customer Code' })).toBe('Customer Code is empty.');
    expect(say({ code: 'P02', column: 'Customer Name' })).toBe('Customer Name is empty.');
    expect(say({ code: 'P03', column: 'Customer Code', limit: 10 })).toBe('Customer Code is longer than 10 characters.');
    expect(say({ code: 'P04', column: 'Address' })).toBe('Address has a character that cannot be printed (a hidden or control character).');
  });

  it('P05 names the other row and its Code, and says both rows are skipped', () => {
    expect(say({ code: 'P05', column: 'Customer Code', otherRow: 20, otherCode: 'EXNUT' })).toBe('This Customer Code is also on row 20, as EXNUT. Capital letters do not make a different code. Both rows are skipped.');
  });

  it('P06 against a customer, a deleted customer, a restore and another row of the file', () => {
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP' })).toBe('The name is already used by the customer with short name EXPUMP.');
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', holderDeleted: true })).toBe('The name is already used by the customer with short name EXPUMP (deleted).');
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', restoring: true })).toBe('The name is already used by the customer with short name EXPUMP, so this deleted customer is not brought back.');
    expect(say({ code: 'P06', column: 'Customer Name', otherRow: 5, otherCode: 'EXOTHER' })).toBe('The name is already used by row 5 of this file (EXOTHER).');
  });

  it('P08 for a long value, for too many numbers and for one long number', () => {
    expect(say({ code: 'P08', column: 'Address', limit: 100 })).toBe('Address is longer than 100 characters.');
    expect(say({ code: 'P08', column: 'Mobile', limit: 10, numbers: 12 })).toBe('This row has 12 phone numbers. A customer can have up to 10.');
    expect(say({ code: 'P08', column: 'Mobile', limit: 30 })).toBe('A number in Mobile is longer than 30 characters.');
  });

  it('P09 quotes the cell only for several addresses, and the cell comes from the row', () => {
    expect(say({ code: 'P09', column: 'Email' })).toBe('Email is not an e-mail address.');
    expect(say({ code: 'P09', column: 'Email', several: true }, problem({ emailCell: 'a@example.invalid;b@example.invalid' }))).toBe(
      'Email has more than one e-mail address ("a@example.invalid;b@example.invalid"). One e-mail address per customer. Keep one address in the cell.',
    );
  });

  it('P10 for a date, a boolean or an error, for a fraction, and for a number that cannot be kept', () => {
    expect(say({ code: 'P10', column: 'Pincode', why: 'date' })).toBe('Pincode holds a date, a true or false value or an error. Enter text or a number.');
    expect(say({ code: 'P10', column: 'Pincode', why: 'fraction' })).toBe('Pincode has digits after the decimal point.');
    expect(say({ code: 'P10', column: 'Pincode', why: 'negative' })).toBe('Pincode holds a negative number or one that is too large. Enter it as text.');
  });
});

describe('the warnings (AC-8)', () => {
  const add = (country: string | null): ImportPreviewRow => ({
    kind: 'add',
    excelRow: 8,
    shortName: 'EXPUMP',
    name: 'Example',
    warnings: [],
    fields: { customerType: null, address: null, state: null, pincode: null, country, email: null, gstin: null },
    phones: [],
  });

  it('W01, W02 and W04 are fixed sentences', () => {
    expect(warningSentence({ code: 'W01', column: 'GSTIN' }, add(null))).toBe('GSTIN is not 15 characters or not in the GSTIN format. It is imported as typed.');
    expect(warningSentence({ code: 'W02', column: 'Pincode' }, add(null))).toBe('Pincode is not 6 digits. It is imported as typed.');
    expect(warningSentence({ code: 'W04', column: 'Mobile' }, add(null))).toBe(
      "Mobile has a number with more than 15 digits or a letter. It may be two numbers run together. It is imported as one number: fix it on the customer's page.",
    );
  });

  it('W03 quotes the Country from the row', () => {
    expect(warningSentence({ code: 'W03', column: 'Country' }, add('123456'))).toBe('Country is only digits (123456). Check that it is a country and not a pincode. It is imported as typed.');
  });
});

describe('the tiles, the tabs and the summary', () => {
  it('the tiles are the six numbers of the mock-up, in its order', () => {
    expect(tiles(TOTALS).map((tile) => [tile.label, tile.value])).toEqual([
      ['Rows in the file', 12],
      ['To add', 5],
      ['To update', 4],
      ['To restore', 0],
      ['No change', 1],
      ['Problem rows, skipped', 2],
    ]);
  });

  it('a tab counts its rows, and the Warnings tab counts the rows that have a warning', () => {
    expect(tabCount('warnings', { ...TOTALS, rowsWithWarnings: 3 })).toBe(3);
    expect(tabCount('problems', TOTALS)).toBe(2);
  });

  it('opens on the first tab that has rows', () => {
    expect(firstTab(TOTALS)).toBe('add');
    expect(firstTab({ ...TOTALS, toAdd: 0, toUpdate: 0 })).toBe('problems');
    expect(firstTab({ ...TOTALS, toAdd: 0, toUpdate: 0, problemRows: 0, noChange: 0 })).toBe('noChange');
  });

  it('is "nothing to import" only when no row would be written and none is a problem', () => {
    expect(nothingToImport({ ...TOTALS, toAdd: 0, toUpdate: 0, problemRows: 0 })).toBe(true);
    expect(nothingToImport({ ...TOTALS, toAdd: 0, toUpdate: 0 })).toBe(false);
    expect(nothingToImport(TOTALS)).toBe(false);
  });

  it('the summary lists only what is there, and every line links to the tab that shows it', () => {
    expect(summaryLines({ ...TOTALS, problemRows: 0 })).toEqual([]);
    const lines = summaryLines({ ...TOTALS, toRestore: 2, clearedFields: 3, customersWithClearedFields: 2, removedNumbers: 4, customersWithRemovedNumbers: 1, spellingChanges: 1, rowsWithWarnings: 2 });
    expect(lines.map((line) => line.tab)).toEqual(['problems', 'restore', 'update', 'update', 'update', 'warnings']);
    expect(lines.map((line) => line.text)).toEqual([
      '2 rows are problems and are skipped.',
      '2 deleted customers come back.',
      '3 fields are cleared on 2 customers, because the cell is empty.',
      '4 phone numbers are removed from 1 customer.',
      '1 Customer Code changes in capital letters only.',
      '2 rows have warnings. They are imported as typed.',
    ]);
  });

  it('"How your file was read" says the ignored columns and the synonym, and is empty for a plain file', () => {
    expect(howReadLines({ ignoredColumns: [], shortNameReadAsCode: false })).toEqual([]);
    expect(howReadLines({ ignoredColumns: ['Notes'], shortNameReadAsCode: true })).toEqual([
      'The column "Customer Short Name" was read as Customer Code.',
      'This column is not part of the import and was ignored: "Notes".',
    ]);
  });
});

describe('the badges of an update card', () => {
  const update = (more: Record<string, unknown> = {}): Extract<ImportPreviewRow, { kind: 'update' }> => ({
    kind: 'update',
    excelRow: 4,
    shortName: 'EXPUMP',
    name: 'Example',
    warnings: [],
    spellingChange: null,
    changes: [],
    phones: { changed: false, entries: [], removedCount: 0, allRemoved: false },
    clearedFields: 0,
    ...more,
  });

  it('say what is cleared and removed, in words', () => {
    expect(cardBadges(update())).toEqual([]);
    expect(cardBadges(update({ clearedFields: 2 })).map((badge) => badge.text)).toEqual(['2 fields cleared']);
    expect(cardBadges(update({ phones: { changed: true, entries: [], removedCount: 1, allRemoved: false } })).map((badge) => badge.text)).toEqual(['Removes 1 phone number']);
    expect(cardBadges(update({ phones: { changed: true, entries: [], removedCount: 2, allRemoved: true } })).map((badge) => badge.text)).toEqual(['Removes all phone numbers']);
    expect(cardBadges(update({ spellingChange: { from: 'EXPUMP', to: 'ExPump' } })).map((badge) => badge.text)).toEqual(['Short name spelling changes']);
  });
});
