import { describe, expect, it } from 'vitest';

import {
  appliedWords,
  customerImportResultSchema,
  customerImportSummaryAfterSchema,
  importAcknowledgedSchema,
  previewedWords,
  reasonWords,
  safeImportFileName,
  type CustomerImportSummaryAfter,
} from '@/lib/masters/customer-import-result';

/**
 * STORY-14.03 AC-8, AC-9 (AQP-617, AQP-620): the shapes of the confirm's answer and of the import's summary entry, the file name an entry keeps, and the words of SCR-16 "Customer entries" (ux-spec 0.45) that the
 * summary reads in. Invented data only (`EX*` Codes).
 */

const applied = { added: 5, updated: 4, restored: 2, noChange: 2, skipped: 7, clearedFields: 2, removedNumbers: 3, rowsWithWarnings: 5 };

const summary: CustomerImportSummaryAfter = {
  fileName: 'example-customers.xlsx',
  applied,
  added: [{ excelRow: 3, shortName: 'EXGEAR' }],
  restored: [
    { excelRow: 6, shortName: 'EXSPRING' },
    { excelRow: 7, shortName: 'ExLathe' },
  ],
  skipped: [
    { excelRow: 9, shortName: 'EXBOLT', reasons: [{ code: 'P11', column: 'Customer Code' }] },
    { excelRow: 16, shortName: null, reasons: [{ code: 'P01', column: 'Customer Code' }] },
    { excelRow: 17, shortName: 'EXOTHER', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP' }] },
    { excelRow: 18, shortName: 'EXRELAY', reasons: [{ code: 'P09', column: 'Email', several: true }] },
    { excelRow: 19, shortName: 'exnut', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 20, otherCode: 'EXNUT' }] },
    { excelRow: 20, shortName: 'EXNUT', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 19, otherCode: 'exnut' }] },
    { excelRow: 21, shortName: 'EXOLD', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', holderDeleted: true, restoring: true }] },
  ],
  warnings: [{ excelRow: 5, shortName: 'EXCAST', code: 'W04', column: 'Mobile' }],
};

describe('the words of the import summary on SCR-16 (AC-9, ux-spec 0.45)', () => {
  it('reads the applied side with the restored Codes and one line per skipped row, a pair of rows as one line', () => {
    expect(appliedWords(summary)).toBe(
      'Applied 5 added, 4 updated, 2 restored, 2 fields cleared, 3 numbers removed. Restored: EXSPRING, ExLathe. ' +
        'Skipped 7: row 9 EXBOLT, changed after the preview; row 16, Customer Code empty; row 17 EXOTHER, name already used; row 18 EXRELAY, more than one e-mail address; ' +
        'rows 19 and 20, the same Code in different capitals; row 21 EXOLD, name already used',
    );
  });

  it('ends after the restored Codes when nothing was skipped, and after the counts when nothing was restored', () => {
    expect(appliedWords({ ...summary, skipped: [] })).toBe('Applied 5 added, 4 updated, 2 restored, 2 fields cleared, 3 numbers removed. Restored: EXSPRING, ExLathe.');
    expect(appliedWords({ ...summary, skipped: [], restored: [], applied: { ...applied, clearedFields: 1, removedNumbers: 1 } })).toBe(
      'Applied 5 added, 4 updated, 2 restored, 1 field cleared, 1 number removed.',
    );
  });

  it('reads the previewed side with the seven totals the token proves, in the words and order of SCR-16', () => {
    expect(previewedWords({ toAdd: 5, toUpdate: 5, restored: 2, noChange: 1, problemRows: 3, clearedFields: 4, removedNumbers: 4 })).toBe('Previewed 5 to add, 5 to update, 2 to restore, 4 fields to clear, 4 numbers to remove');
    expect(previewedWords({ toAdd: 1, toUpdate: 0, restored: 1, noChange: 0, problemRows: 0, clearedFields: 1, removedNumbers: 1 })).toBe('Previewed 1 to add, 0 to update, 1 to restore, 1 field to clear, 1 number to remove');
  });

  it('gives every reason code of the catalogue words, and the P09 words depend on the several-addresses fact', () => {
    for (const code of ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P08', 'P09', 'P10', 'P11'] as const) {
      expect(reasonWords({ code, column: 'X' }).length).toBeGreaterThan(5);
    }
    expect(reasonWords({ code: 'P09', column: 'Email', several: true })).toBe('more than one e-mail address');
    expect(reasonWords({ code: 'P09', column: 'Email' })).toBe('not an e-mail address');
  });
});

describe('the file name an entry keeps (AC-9)', () => {
  it('strips the path of both kinds, removes control and invisible characters, and keeps at most 100 characters', () => {
    expect(safeImportFileName('C:\\Users\\someone\\Desktop\\example-customers.xlsx')).toBe('example-customers.xlsx');
    expect(safeImportFileName('/home/someone/example-customers.xlsx')).toBe('example-customers.xlsx');
    expect(safeImportFileName('exa\u0000mple\u202e-cust\u200bomers\r\n.xlsx')).toBe('example-customers.xlsx');
    expect(Array.from(safeImportFileName(`${'a'.repeat(150)}.xlsx`)).length).toBe(100);
    // Counted as characters: an emoji is one, so 100 of them are kept whole and never cut in the middle of a pair.
    expect(Array.from(safeImportFileName('\u{1F4C4}'.repeat(120))).length).toBe(100);
    expect(safeImportFileName('\u0007\u0008')).toBe('file');
    expect(safeImportFileName('')).toBe('file');
  });
});

describe('the shapes (AC-8, AC-9)', () => {
  it('accept the summary above, and refuse a member that could hold a value', () => {
    expect(customerImportSummaryAfterSchema.safeParse(summary).success).toBe(true);
    expect(customerImportSummaryAfterSchema.safeParse({ ...summary, email: 'x' }).success).toBe(false);
    expect(customerImportSummaryAfterSchema.safeParse({ ...summary, fileName: 'a'.repeat(101) }).success).toBe(false);
    expect(customerImportSummaryAfterSchema.safeParse({ ...summary, added: [{ excelRow: 3, shortName: 'EXGEAR', name: 'Example Gears' }] }).success).toBe(false);
  });

  it('accept an answer with names and an e-mail cell beside a skipped row, and refuse a missing replayed flag', () => {
    const answer = {
      version: 2,
      replayed: false,
      previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
      fileName: 'example-customers.xlsx',
      previewed: { toAdd: 5, toUpdate: 5, restored: 2, noChange: 4, problemRows: 7, clearedFields: 4, removedNumbers: 4 },
      applied,
      added: [{ excelRow: 3, shortName: 'EXGEAR', name: 'Example Gears Pvt Ltd' }],
      restored: [],
      skipped: [{ excelRow: 18, shortName: 'EXRELAY', name: 'Example Relays Ltd', reasons: [{ code: 'P09', column: 'Email', several: true }], emailCell: 'a@example.invalid; b@example.invalid' }],
      warnings: summary.warnings,
    };
    expect(customerImportResultSchema.safeParse(answer).success).toBe(true);
    const without: Partial<typeof answer> = { ...answer };
    delete without.replayed;
    expect(customerImportResultSchema.safeParse(without).success).toBe(false);
  });

  it('read the acknowledged counts strictly: two whole numbers and nothing else', () => {
    expect(importAcknowledgedSchema.safeParse({ clearedFields: 2, removedNumbers: 3 }).success).toBe(true);
    expect(importAcknowledgedSchema.safeParse({ clearedFields: -1, removedNumbers: 3 }).success).toBe(false);
    expect(importAcknowledgedSchema.safeParse({ clearedFields: 1.5, removedNumbers: 3 }).success).toBe(false);
    expect(importAcknowledgedSchema.safeParse({ clearedFields: 2, removedNumbers: 3, note: 'x' }).success).toBe(false);
  });
});
