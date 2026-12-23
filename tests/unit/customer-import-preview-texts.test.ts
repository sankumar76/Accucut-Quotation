import { describe, expect, it } from 'vitest';

import { OUT_OF_DATE_TEXT } from '@/components/features/masters/customer-import-confirm-texts';

import {
  P11_CHANGED_OR_DELETED,
  P11_TAKEN,
  SPELLING_FOOT,
  actionChangedSentence,
  cardBadges,
  firstTab,
  howReadLines,
  losesData,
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

const ZERO: ImportPreviewTotals = { ...TOTALS, rowsRead: 0, toAdd: 0, toUpdate: 0, toRestore: 0, noChange: 0, problemRows: 0 };

const problem = (extra: Partial<Extract<ImportPreviewRow, { kind: 'problem' }>> = {}): Extract<ImportPreviewRow, { kind: 'problem' }> => ({ kind: 'problem', excelRow: 5, shortName: 'EXPUMP', name: 'Example', reasons: [{ code: 'P01', column: 'Customer Code' }], ...extra });

describe('the announcement when the preview appears (AC-10)', () => {
  it('says the groups that have rows, in the order of the tabs, and the problem rows last', () => {
    expect(announcement(TOTALS)).toBe('Preview ready: 5 to add, 4 to update, 2 problem rows.');
    expect(announcement({ ...TOTALS, toAdd: 0, toUpdate: 0, toRestore: 1, problemRows: 1 })).toBe('Preview ready: 1 to restore, 1 problem row.');
    expect(announcement({ ...TOTALS, toAdd: 5, toUpdate: 0, noChange: 0, problemRows: 0 })).toBe('Preview ready: 5 to add.');
    expect(announcement({ ...TOTALS, toAdd: 1, toUpdate: 2, toRestore: 3, problemRows: 4 })).toBe('Preview ready: 1 to add, 2 to update, 3 to restore, 4 problem rows.');
    expect(announcement({ ...TOTALS, toAdd: 0, toUpdate: 0, noChange: 0, problemRows: 1 })).toBe('Preview ready: 1 problem row.');
  });

  it('says "nothing to import" when every row is no change, and not "no rows" (ux-spec 0.57 part 9)', () => {
    expect(announcement({ ...TOTALS, toAdd: 0, toUpdate: 0, toRestore: 0, noChange: 3, problemRows: 0 })).toBe('Preview ready: nothing to import.');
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

  it('P11 says the customer changed after the preview and where to look (STORY-14.03, SCR-28 "Skipped rows"; ux-spec 0.60 part 1, name-only for "taken")', () => {
    expect(say({ code: 'P11', column: 'Customer Code' })).toBe('Changed after the preview: this customer was changed or deleted in the meantime. Check the Customers list and import this row again.');
    expect(say({ code: 'P11', column: 'Customer Name', taken: true })).toBe(
      'Changed after the preview: this name was taken by another customer in the meantime. Check the Customers list and import this row again.',
    );
    expect(P11_TAKEN).toBe(say({ code: 'P11', column: 'Customer Name', taken: true }));
    expect(P11_CHANGED_OR_DELETED).toBe(say({ code: 'P11', column: 'Customer Code' }));
  });

  describe('the third P11 sentence, a row whose action is not the one the preview showed (ux-spec 0.61 part 2)', () => {
    const changedTo = (was: 'add' | 'update' | 'restore' | 'noChange' | 'problem', now: 'add' | 'update' | 'restore' | 'noChange') => say({ code: 'P11', column: 'Customer Code', was, now });

    it('says each of the five examples of the spec, word for word', () => {
      expect(changedTo('problem', 'add')).toBe('Changed after the preview: this row was to be skipped, and it would now be added. Preview the file again and import this row.');
      expect(changedTo('update', 'restore')).toBe('Changed after the preview: this row was to be updated, and it would now be brought back. Preview the file again and import this row.');
      expect(changedTo('add', 'update')).toBe('Changed after the preview: this row was to be added, and it would now be updated. Preview the file again and import this row.');
      expect(changedTo('noChange', 'update')).toBe('Changed after the preview: this row was to be left as it is, and it would now be updated. Preview the file again and import this row.');
      expect(changedTo('update', 'noChange')).toBe('Changed after the preview: this row was to be updated, and it now matches the portal. Nothing more is needed for it.');
    });

    it('is made for every pair of different actions, with words only from the fixed lists, and never for a pair of equal actions', () => {
      const was = ['add', 'update', 'restore', 'noChange', 'problem'] as const;
      const now = ['add', 'update', 'restore', 'noChange'] as const;
      for (const before of was) {
        for (const after of now) {
          const sentence = actionChangedSentence(before, after);
          if (before === after) expect(sentence).toBeNull();
          else expect(sentence).toMatch(/^Changed after the preview: this row was to be (added|updated|brought back|skipped|left as it is), and (it would now be (added|updated|brought back)\. Preview the file again and import this row|it now matches the portal\. Nothing more is needed for it)\.$/);
        }
      }
    });

    it('a P11 that holds only one of the two members, or equal ones, falls back to the changed-or-deleted sentence', () => {
      expect(say({ code: 'P11', column: 'Customer Code', was: 'add' })).toBe(P11_CHANGED_OR_DELETED);
      expect(say({ code: 'P11', column: 'Customer Code', was: 'update', now: 'update' })).toBe(P11_CHANGED_OR_DELETED);
    });

    it('rule 1 comes before rule 2: a reason that is "taken" gets the taken sentence even with was and now', () => {
      expect(say({ code: 'P11', column: 'Customer Name', taken: true, was: 'add', now: 'update' })).toBe(P11_TAKEN);
    });
  });

  it('P05 names the other row and its Code, and says both rows are skipped', () => {
    expect(say({ code: 'P05', column: 'Customer Code', otherRow: 20, otherCode: 'EXNUT' })).toBe('This Customer Code is also on row 20, as EXNUT. Capital letters do not make a different code. Both rows are skipped.');
  });

  it('P06 against a customer, a deleted customer, a restore and another row of the file', () => {
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP' })).toBe('The name is already used by the customer with short name EXPUMP.');
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', holderDeleted: true })).toBe('The name is already used by the deleted customer with short name EXPUMP.');
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', holderDeleted: true, restoring: true })).toBe(
      'The name is already used by the deleted customer with short name EXPUMP, so this deleted customer is not brought back.',
    );
    expect(say({ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', restoring: true })).toBe('The name is already used by the customer with short name EXPUMP, so this deleted customer is not brought back.');
    expect(say({ code: 'P06', column: 'Customer Name', otherRow: 5, otherCode: 'EXOTHER' })).toBe('The name is already used by row 5 of this file (EXOTHER).');
  });

  it('P08 for a long value, for too many numbers and for one long number', () => {
    expect(say({ code: 'P08', column: 'Address', limit: 100 })).toBe('Address is longer than 100 characters.');
    expect(say({ code: 'P08', column: 'Mobile', limit: 10, numbers: 12 })).toBe('This row has 12 phone numbers. A customer can have up to 10.');
    expect(say({ code: 'P08', column: 'Mobile', limit: 30 })).toBe(
      'A phone number in Mobile is longer than 30 characters. If the cell holds more than one number, separate them with a comma, a semicolon or a line break.',
    );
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
    for (const why of ['negative', 'unsafe'] as const) {
      expect(say({ code: 'P10', column: 'Pincode', why })).toBe('Pincode holds a negative number or a number that is too large to be kept exactly. Format the cell as Text and type it again.');
    }
    expect(say({ code: 'P10', column: 'Address', why: 'negative' })).toBe('Address holds a negative number or a number that is too large to be kept exactly. Format the cell as Text and type it again.');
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

describe('which rows lose data (ux-spec 0.58 part 1; SQR-583-47)', () => {
  const phones = (removedCount: number, entries: Array<{ number: string; status: 'kept' | 'new' | 'removed' }> = []) => ({ changed: removedCount > 0 || entries.length > 0, stored: [], entries, removedCount, allRemoved: false });

  it('is true for a cleared field, for a removed number, for a swap of one number for another, and for both', () => {
    expect(losesData({ clearedFields: 1, phones: phones(0) })).toBe(true);
    expect(losesData({ clearedFields: 0, phones: phones(2) })).toBe(true);
    expect(losesData({ clearedFields: 0, phones: phones(1, [{ number: '00000 00002', status: 'new' }, { number: '00000 00001', status: 'removed' }]) })).toBe(true);
    expect(losesData({ clearedFields: 3, phones: phones(1) })).toBe(true);
  });

  it('is false for an added number, for the same numbers in a new order, and for a change that clears nothing (a spelling or a value)', () => {
    expect(losesData({ clearedFields: 0, phones: phones(0, [{ number: '00000 00001', status: 'kept' }, { number: '00000 00002', status: 'new' }]) })).toBe(false);
    expect(losesData({ clearedFields: 0, phones: phones(0, [{ number: '00000 00002', status: 'kept' }, { number: '00000 00001', status: 'kept' }]) })).toBe(false);
    expect(losesData({ clearedFields: 0, phones: phones(0) })).toBe(false);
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

  describe('the tab the preview opens on (AC-6, UXA-13, R-C4-1): To update when a row clears or removes, then To restore, then Problems, then To add, then To update', () => {
    const rows = (...list: ImportPreviewRow[]) => ({ rows: list });
    const updateRow = (more: Partial<Extract<ImportPreviewRow, { kind: 'update' }>> = {}): Extract<ImportPreviewRow, { kind: 'update' }> => ({
      kind: 'update',
      excelRow: 4,
      shortName: 'EXPUMP',
      name: 'Example',
      warnings: [],
      spellingChange: null,
      changes: [],
      phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false },
      clearedFields: 0,
      ...more,
    });
    const removing = { changed: true, stored: ['00000 00001', '00000 00002'], entries: [], removedCount: 1, allRemoved: false };

    it('opens on To update when an update clears a field, ahead of everything else', () => {
      expect(firstTab({ totals: { ...TOTALS, toRestore: 1 }, ...rows(updateRow({ clearedFields: 1 })) })).toBe('update');
    });

    it('opens on To update when an update removes a phone number, even with no field cleared', () => {
      expect(firstTab({ totals: TOTALS, ...rows(updateRow({ phones: removing })) })).toBe('update');
    });

    it('does not open on To update for an update that only changes a value: five adds, four such updates and two problems open on Problems', () => {
      expect(firstTab({ totals: TOTALS, ...rows(updateRow()) })).toBe('problems');
    });

    it('opens on To restore, before Problems and To add', () => {
      expect(firstTab({ totals: { ...TOTALS, toRestore: 1 }, ...rows() })).toBe('restore');
    });

    it('opens on Problems when there are problem rows and nothing to restore, before To add', () => {
      expect(firstTab({ totals: { ...TOTALS, toUpdate: 0 }, ...rows() })).toBe('problems');
    });

    it('opens on To add when there are adds and no problem, no restore and no clearing update', () => {
      expect(firstTab({ totals: { ...TOTALS, toUpdate: 0, problemRows: 0 }, ...rows() })).toBe('add');
    });

    it('opens on To update when the updates only change values and there is nothing else to look at', () => {
      expect(firstTab({ totals: { ...TOTALS, toAdd: 0, problemRows: 0 }, ...rows(updateRow()) })).toBe('update');
    });

    it('opens on To restore, not To update, for a restore row that clears data when no update row does (SQR-583-64 (a); ux-spec 0.59)', () => {
      const restoreThatClears: ImportPreviewRow = { ...updateRow({ clearedFields: 1 }), kind: 'restore', storedName: 'Example', ratesDiffer: 0 };
      expect(firstTab({ totals: { ...TOTALS, toUpdate: 0, toRestore: 1 }, ...rows(restoreThatClears) })).toBe('restore');
    });

    it('opens on No change when nothing else has rows', () => {
      expect(firstTab({ totals: { ...ZERO, noChange: 3 }, ...rows() })).toBe('noChange');
    });
  });

  it('is "nothing to import" only when no row would be written and none is a problem', () => {
    expect(nothingToImport({ ...TOTALS, toAdd: 0, toUpdate: 0, problemRows: 0 })).toBe(true);
    expect(nothingToImport({ ...TOTALS, toAdd: 0, toUpdate: 0 })).toBe(false);
    expect(nothingToImport(TOTALS)).toBe(false);
  });

  it('"How your file was read": the ignored columns first, in the spec\'s words, singular and plural, no quotes, and the synonym second (ux-spec 0.57 part 4)', () => {
    expect(howReadLines({ ignoredColumns: [], shortNameReadAsCode: false })).toEqual([]);
    expect(howReadLines({ ignoredColumns: ['Remarks', 'Region'], shortNameReadAsCode: false })).toEqual(['2 columns are not in the template and were ignored: Remarks, Region. Nothing from them is saved.']);
    expect(howReadLines({ ignoredColumns: ['Remarks'], shortNameReadAsCode: false })).toEqual(['1 column is not in the template and was ignored: Remarks. Nothing from it is saved.']);
    expect(howReadLines({ ignoredColumns: ['Remarks'], shortNameReadAsCode: true })).toEqual([
      '1 column is not in the template and was ignored: Remarks. Nothing from it is saved.',
      'The column "Customer Short Name" was read as Customer Code.',
    ]);
    expect(howReadLines({ ignoredColumns: [], shortNameReadAsCode: true })).toEqual(['The column "Customer Short Name" was read as Customer Code.']);
  });

  it('"How your file was read" shows the first five names and then "and N more"', () => {
    expect(howReadLines({ ignoredColumns: ['A', 'B', 'C', 'D', 'E'], shortNameReadAsCode: false })).toEqual(['5 columns are not in the template and were ignored: A, B, C, D, E. Nothing from them is saved.']);
    expect(howReadLines({ ignoredColumns: ['A', 'B', 'C', 'D', 'E', 'F'], shortNameReadAsCode: false })).toEqual([
      '6 columns are not in the template and were ignored: A, B, C, D, E and 1 more. Nothing from them is saved.',
    ]);
    expect(howReadLines({ ignoredColumns: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], shortNameReadAsCode: false })).toEqual([
      '7 columns are not in the template and were ignored: A, B, C, D, E and 2 more. Nothing from them is saved.',
    ]);
  });
});

describe('the summary notice (ux-spec 0.57 part 5)', () => {
  const phones = (removed: number) => ({ changed: removed > 0, stored: [], entries: [], removedCount: removed, allRemoved: false });
  const changed = (kind: 'update' | 'restore', more: Record<string, unknown> = {}): ImportPreviewRow =>
    ({
      kind,
      excelRow: 4,
      shortName: 'EXPUMP',
      name: 'Example',
      warnings: [],
      spellingChange: null,
      changes: [],
      phones: phones(0),
      clearedFields: 0,
      ...(kind === 'restore' ? { storedName: 'Example', ratesDiffer: 0 } : {}),
      ...more,
    }) as ImportPreviewRow;
  const lines = (totals: Partial<ImportPreviewTotals>, rows: ReadonlyArray<ImportPreviewRow> = []) => summaryLines({ totals: { ...ZERO, ...totals }, rows: [...rows] });
  const said = (line: { readonly lead: string | null; readonly rest: string }) => (line.lead ?? '') + line.rest;
  const labels = (line: { readonly links: ReadonlyArray<{ readonly label: string }> }) => line.links.map((link) => link.label);

  it('has no line for a file with nothing to say', () => {
    expect(lines({})).toEqual([]);
  });

  it('line 1, fields cleared: the lead clause is bold, singular and plural, and "2 fields on 1 customer" has plural cells', () => {
    const [one] = lines({ clearedFields: 1, customersWithClearedFields: 1 }, [changed('update', { clearedFields: 1 })]);
    expect(one?.lead).toBe('1 field will be cleared on 1 customer,');
    expect(said(one ?? { lead: null, rest: '' })).toBe('1 field will be cleared on 1 customer, because its cell in the file is empty.');
    const [many] = lines({ clearedFields: 5, customersWithClearedFields: 3 }, [changed('update', { clearedFields: 5 })]);
    expect(said(many ?? { lead: null, rest: '' })).toBe('5 fields will be cleared on 3 customers, because their cells in the file are empty.');
    const [two] = lines({ clearedFields: 2, customersWithClearedFields: 1 }, [changed('update', { clearedFields: 2 })]);
    expect(said(two ?? { lead: null, rest: '' })).toBe('2 fields will be cleared on 1 customer, because their cells in the file are empty.');
  });

  it('line 1 links to each group that holds a row it counts: one field in an update row and one in a restore row give both links', () => {
    const both = lines({ clearedFields: 2, customersWithClearedFields: 2 }, [changed('update', { clearedFields: 1 }), changed('restore', { clearedFields: 1 })]);
    expect(said(both[0] ?? { lead: null, rest: '' })).toBe('2 fields will be cleared on 2 customers, because their cells in the file are empty.');
    expect(labels(both[0] ?? { links: [] })).toEqual(['See the rows to update', 'the rows to restore']);
    expect(both[0]?.links.map((link) => link.tab)).toEqual(['update', 'restore']);
    const restoreOnly = lines({ clearedFields: 1, customersWithClearedFields: 1 }, [changed('restore', { clearedFields: 1 })]);
    expect(labels(restoreOnly[0] ?? { links: [] })).toEqual(['See the rows to restore']);
  });

  it('line 2, phone numbers removed, singular and plural, with the Mobile sentence', () => {
    const [one] = lines({ removedNumbers: 1, customersWithRemovedNumbers: 1 }, [changed('update', { phones: phones(1) })]);
    expect(one?.lead).toBe('1 phone number will be removed from 1 customer.');
    expect(said(one ?? { lead: null, rest: '' })).toBe('1 phone number will be removed from 1 customer. The Mobile cell replaces every number the portal holds, including numbers added by hand.');
    const [many] = lines({ removedNumbers: 4, customersWithRemovedNumbers: 2 }, [changed('update', { phones: phones(2) }), changed('restore', { phones: phones(2) })]);
    expect(said(many ?? { lead: null, rest: '' })).toBe('4 phone numbers will be removed from 2 customers. The Mobile cell replaces every number the portal holds, including numbers added by hand.');
    expect(labels(many ?? { links: [] })).toEqual(['See the rows to update', 'the rows to restore']);
  });

  it('line 3, deleted customers brought back, links to the restore group', () => {
    const [one] = lines({ toRestore: 1 }, [changed('restore')]);
    expect(said(one ?? { lead: null, rest: '' })).toBe('1 deleted customer will be brought back, with the rates it had, and updated from the file.');
    const [many] = lines({ toRestore: 2 }, [changed('restore'), changed('restore')]);
    expect(said(many ?? { lead: null, rest: '' })).toBe('2 deleted customers will be brought back, with the rates they had, and updated from the file.');
    expect(many?.lead).toBe('2 deleted customers will be brought back,');
    expect(labels(many ?? { links: [] })).toEqual(['See the rows to restore']);
  });

  it('line 4, short names that change in capital letters only, in the portal\'s word "short names"', () => {
    const spelling = { from: 'EXPUMP', to: 'ExPump' };
    const [one] = lines({ spellingChanges: 1 }, [changed('update', { spellingChange: spelling })]);
    expect(said(one ?? { lead: null, rest: '' })).toBe("1 short name changes in capital letters only. It is the same customer; the file's spelling is kept.");
    const [many] = lines({ spellingChanges: 2 }, [changed('update', { spellingChange: spelling }), changed('restore', { spellingChange: spelling })]);
    expect(said(many ?? { lead: null, rest: '' })).toBe("2 short names change in capital letters only. It is the same customer; the file's spelling is kept.");
    expect(labels(many ?? { links: [] })).toEqual(['See the rows to update', 'the rows to restore']);
  });

  it('line 5, problem rows, and line 6, warnings (no bold lead)', () => {
    const [one] = lines({ problemRows: 1 });
    expect(said(one ?? { lead: null, rest: '' })).toBe('1 problem row will be skipped. No other row is imported.');
    expect(one?.lead).toBe('1 problem row will be skipped.');
    const [withAdd] = lines({ problemRows: 1, toAdd: 1 });
    expect(said(withAdd ?? { lead: null, rest: '' })).toBe('1 problem row will be skipped. The other rows are imported.');
    expect(labels(one ?? { links: [] })).toEqual(['See the problem rows']);
    const [many] = lines({ problemRows: 3 });
    expect(said(many ?? { lead: null, rest: '' })).toBe('3 problem rows will be skipped. No other row is imported.');
    expect(said(lines({ problemRows: 3, toUpdate: 2 })[0] ?? { lead: null, rest: '' })).toBe('3 problem rows will be skipped. The other rows are imported.');
    expect(said(lines({ problemRows: 3, toRestore: 1 }).at(-1) ?? { lead: null, rest: '' })).toBe('3 problem rows will be skipped. The other rows are imported.');
    const [warn1] = lines({ rowsWithWarnings: 1 });
    expect(warn1?.lead).toBeNull();
    expect(said(warn1 ?? { lead: null, rest: '' })).toBe('1 row has a warning. It is imported as typed.');
    expect(labels(warn1 ?? { links: [] })).toEqual(['See the warnings']);
    const [warn2] = lines({ rowsWithWarnings: 2 });
    expect(said(warn2 ?? { lead: null, rest: '' })).toBe('2 rows have a warning. They are imported as typed.');
  });

  it('puts the six lines in the drawn order', () => {
    const all = lines(
      { clearedFields: 1, customersWithClearedFields: 1, removedNumbers: 1, customersWithRemovedNumbers: 1, toRestore: 1, spellingChanges: 1, problemRows: 1, rowsWithWarnings: 1 },
      [changed('update', { clearedFields: 1, phones: phones(1), spellingChange: { from: 'EXPUMP', to: 'ExPump' } }), changed('restore')],
    );
    expect(all.map((line) => line.rest.slice(0, 12))).toHaveLength(6);
    expect(all.map((line) => said(line).split(' ').slice(0, 4).join(' '))).toEqual([
      '1 field will be',
      '1 phone number will',
      '1 deleted customer will',
      '1 short name changes',
      '1 problem row will',
      '1 row has a',
    ]);
  });
});

describe('the foot of a Code spelling change (ux-spec 0.57 part 6)', () => {
  it('names the spelling of the file and the old spelling the earlier files keep', () => {
    expect(SPELLING_FOOT('EXDRILL', 'ExDrill')).toBe('Excel file names made after this import start with ExDrill. Earlier files keep EXDRILL.');
  });
});

describe('the body of the Preview out of date notice (ux-spec 0.62 part 1, 0.11.8)', () => {
  it('names a name that is now taken, and no short name: under ADR-023 12.2 only a name can be taken', () => {
    expect(OUT_OF_DATE_TEXT).toBe(
      'Nothing was changed. A customer may have been edited, added, deleted or given a name that is now taken, since you previewed or while the import ran. Preview the file again to see what it would do now.',
    );
    expect(OUT_OF_DATE_TEXT).not.toContain('short name');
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
    phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false },
    clearedFields: 0,
    ...more,
  });

  it('say what is cleared and removed, in words', () => {
    expect(cardBadges(update())).toEqual([]);
    expect(cardBadges(update({ clearedFields: 2 })).map((badge) => badge.text)).toEqual(['2 fields cleared']);
    expect(cardBadges(update({ phones: { changed: true, stored: [], entries: [], removedCount: 1, allRemoved: false } })).map((badge) => badge.text)).toEqual(['Removes 1 phone number']);
    expect(cardBadges(update({ phones: { changed: true, stored: [], entries: [], removedCount: 2, allRemoved: true } })).map((badge) => badge.text)).toEqual(['Removes 2 phone numbers']);
    expect(cardBadges(update({ spellingChange: { from: 'EXPUMP', to: 'ExPump' } })).map((badge) => badge.text)).toEqual(['Short name spelling changes']);
  });

  it('come in the order of the mock-up: the restore, the spelling change, the fields cleared, the numbers removed (SQR-583-58 (b); ux-spec 0.59)', () => {
    const restore = { ...update({ clearedFields: 2, spellingChange: { from: 'EXOLD', to: 'ExOld' }, phones: { changed: true, stored: [], entries: [], removedCount: 1, allRemoved: false } }), kind: 'restore', storedName: 'Example', ratesDiffer: 0 } as const;
    expect(cardBadges(restore).map((badge) => badge.text)).toEqual(['Deleted customer, comes back', 'Short name spelling changes', '2 fields cleared', 'Removes 1 phone number']);
    expect(cardBadges(update({ clearedFields: 1, spellingChange: { from: 'EXPUMP', to: 'ExPump' } })).map((badge) => badge.text)).toEqual(['Short name spelling changes', '1 field cleared']);
  });
});
