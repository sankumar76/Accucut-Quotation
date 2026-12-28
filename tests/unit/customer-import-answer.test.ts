import { describe, expect, it } from 'vitest';

import {
  CUSTOMER_IMPORT_MAX_FILE_BYTES,
  CUSTOMER_IMPORT_MAX_ROWS,
  CUSTOMER_IMPORT_PREVIEW_VERSION,
  customerImportPreviewSchema,
  IMPORT_REFUSAL_CODES,
  importPreviewRowSchema,
  importReasonSchema,
  importRefusalSchema,
  importWarningSchema,
  type CustomerImportPreview,
} from '@/lib/masters/customer-import-preview';
import { CUSTOMER_IMPORT_PREVIEW_LIFE_MS, customerImportTokenClaimsSchema } from '@/lib/masters/customer-import-token';

/**
 * The preview's answer schema and the token's claims (STORY-14.02 AQP-599; AC-9; ADR-023 decisions 1 and "finalised against the drafts" items 1 and 2). They are the seam the screens of 14.02, 14.03 and 14.04
 * are built against, so what they accept, what they refuse and the numbers they hold are pinned here.
 */

const warning = { code: 'W04', column: 'Mobile' } as const;
const base = { excelRow: 7, shortName: 'EXVALVE', name: 'Example Valves Ltd', warnings: [warning] };

const preview: CustomerImportPreview = {
  version: CUSTOMER_IMPORT_PREVIEW_VERSION,
  token: 'claims.mac',
  previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
  previewedAt: '2026-12-13T10:00:00.000Z',
  expiresAt: '2026-12-13T10:30:00.000Z',
  totals: {
    rowsRead: 6,
    toAdd: 1,
    toUpdate: 1,
    toRestore: 1,
    noChange: 1,
    problemRows: 2,
    rowsWithWarnings: 1,
    clearedFields: 1,
    customersWithClearedFields: 1,
    removedNumbers: 2,
    customersWithRemovedNumbers: 1,
    spellingChanges: 1,
  },
  howRead: { ignoredColumns: ['Remarks'], shortNameReadAsCode: true },
  rows: [
    {
      kind: 'add',
      excelRow: 2,
      shortName: 'EXPUMP',
      name: 'Example Pumps Pvt Ltd',
      warnings: [],
      fields: { customerType: 'Direct', address: null, state: null, pincode: '012345', country: null, email: null, gstin: null },
      phones: ['00000 00000'],
    },
    {
      kind: 'update',
      ...base,
      spellingChange: { from: 'EXVALVE', to: 'ExValve' },
      changes: [{ field: 'email', before: 'sales@example.invalid', after: null, cleared: true }],
      phones: {
        changed: true,
        entries: [
          { number: '00000 00000', status: 'removed' },
          { number: '11111 11111', status: 'removed' },
        ],
        stored: ['00000 00000', '00000 00001'],
        removedCount: 2,
        allRemoved: true,
      },
      clearedFields: 1,
    },
    {
      kind: 'restore',
      ...base,
      excelRow: 9,
      shortName: 'EXOLD',
      spellingChange: null,
      changes: [],
      phones: { changed: false, stored: [], entries: [{ number: '00000 00000', status: 'kept' }], removedCount: 0, allRemoved: false },
      clearedFields: 0,
      storedName: 'Example Old Ltd',
      ratesDiffer: 2,
    },
    { kind: 'noChange', ...base, excelRow: 10 },
    { kind: 'problem', excelRow: 11, shortName: null, name: 'Example Nameless', reasons: [{ code: 'P01', column: 'Customer Code' }, { code: 'P08', column: 'Mobile', limit: 10, numbers: 12 }], emailCell: 'a@example.invalid; b@example.invalid' },
    { kind: 'problem', excelRow: 12, shortName: 'EXNUT', name: 'Example Nuts', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 20, otherCode: 'exnut' }] },
  ],
};

describe('the preview answer schema (AQP-599)', () => {
  it('accepts a preview with one row of every kind and every member the screens need', () => {
    expect(customerImportPreviewSchema.parse(preview)).toEqual(preview);
  });

  it('is strict: a key it does not name is refused, so nothing unplanned can leave (NFR-002)', () => {
    expect(customerImportPreviewSchema.safeParse({ ...preview, extra: 1 }).success).toBe(false);
    expect(importPreviewRowSchema.safeParse({ kind: 'noChange', ...base, rates: [1, 2] }).success).toBe(false);
    expect(importPreviewRowSchema.safeParse({ ...preview.rows[1], rates: [] }).success).toBe(false);
  });

  it('a reason or a warning has no member that could hold a cell value (DL-622 (6) (i))', () => {
    expect(importReasonSchema.safeParse({ code: 'P09', column: 'Email', several: true, value: 'a@example.invalid' }).success).toBe(false);
    expect(importWarningSchema.safeParse({ code: 'W01', column: 'GSTIN', value: '22EXPMP' }).success).toBe(false);
    expect(Object.keys(importReasonSchema.shape).sort()).toEqual(['code', 'column', 'holderCode', 'holderDeleted', 'limit', 'now', 'numbers', 'otherCode', 'otherRow', 'restoring', 'several', 'taken', 'was', 'why']);
    // `why` is one of the closed words of an unreadable cell (never the value); `restoring` and `taken` (the confirm's P11, STORY-14.03) are the literal true, so none of them can hold a cell value.
    expect(importReasonSchema.safeParse({ code: 'P11', column: 'Customer Name', taken: 'EXOLD' }).success).toBe(false);
    expect(importReasonSchema.safeParse({ code: 'P10', column: 'Pincode', why: '12345.5' }).success).toBe(false);
    expect(importReasonSchema.safeParse({ code: 'P10', column: 'Pincode', why: 'fraction' }).success).toBe(true);
    expect(importReasonSchema.safeParse({ code: 'P06', column: 'Customer Name', restoring: 'EXOLD' }).success).toBe(false);
    // `was` and `now` (ADR-023 12.2.4) are names of actions from closed lists, never a value; `problem` can be what the preview showed and never what a row would now be.
    expect(importReasonSchema.safeParse({ code: 'P11', column: 'Customer Code', was: 'problem', now: 'update' }).success).toBe(true);
    expect(importReasonSchema.safeParse({ code: 'P11', column: 'Customer Code', was: 'problem', now: 'problem' }).success).toBe(false);
    expect(importReasonSchema.safeParse({ code: 'P11', column: 'Customer Code', was: 'EXOLD', now: 'update' }).success).toBe(false);
  });

  it('names the closed lists: P07 is retired and never a code, P11 is the confirm\'s, and a code outside the lists is refused', () => {
    expect(importReasonSchema.safeParse({ code: 'P07', column: 'Customer Code' }).success).toBe(false);
    expect(importReasonSchema.safeParse({ code: 'P11', column: null }).success).toBe(true);
    expect(importReasonSchema.safeParse({ code: 'P12', column: null }).success).toBe(false);
    expect(importWarningSchema.safeParse({ code: 'W05', column: 'Mobile' }).success).toBe(false);
  });

  it('a problem row has at least one reason, and the version is pinned', () => {
    expect(importPreviewRowSchema.safeParse({ kind: 'problem', excelRow: 3, shortName: null, name: null, reasons: [] }).success).toBe(false);
    expect(customerImportPreviewSchema.safeParse({ ...preview, version: 1 }).success).toBe(false);
  });

  it('a row starts at Excel row 2 (row 1 is the headings), and a count is never negative', () => {
    expect(importPreviewRowSchema.safeParse({ kind: 'noChange', ...base, excelRow: 1 }).success).toBe(false);
    expect(customerImportPreviewSchema.safeParse({ ...preview, totals: { ...preview.totals, toAdd: -1 } }).success).toBe(false);
  });

  it('holds the limits of the file in one place: 1 MB and 2,000 rows', () => {
    expect(CUSTOMER_IMPORT_MAX_FILE_BYTES).toBe(1_048_576);
    expect(CUSTOMER_IMPORT_MAX_ROWS).toBe(2_000);
  });
});

describe('the refusals of a whole file (AQP-599, ADR-023 finalise item 1)', () => {
  it('has one code for each cause, and each carries only the facts its state shows', () => {
    expect(IMPORT_REFUSAL_CODES).toEqual([
      'IMPORT_FILE_UNREADABLE',
      'IMPORT_TOO_MANY_ROWS',
      'IMPORT_SHEET_MISSING',
      'IMPORT_NO_ROWS',
      'IMPORT_HEADING_MISSING',
      'IMPORT_HEADING_TWICE',
      'IMPORT_COLUMN_UNNAMED',
      'IMPORT_MERGED_CELLS',
    ]);
    expect(importRefusalSchema.parse({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Mobile No.', 'Remarks'] })).toEqual({
      code: 'IMPORT_HEADING_MISSING',
      missing: ['Mobile'],
      extra: ['Mobile No.', 'Remarks'],
    });
    expect(importRefusalSchema.parse({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] }).code).toBe('IMPORT_COLUMN_UNNAMED');
    expect(importRefusalSchema.parse({ code: 'IMPORT_TOO_MANY_ROWS', rows: 2_413, limit: 2_000 }).code).toBe('IMPORT_TOO_MANY_ROWS');
  });

  it('refuses a refusal with no cause named, an unknown code, an unknown member or a column that is not a column letter', () => {
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_HEADING_MISSING', missing: [], extra: [] }).success).toBe(false);
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_SOMETHING' }).success).toBe(false);
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_NO_ROWS', cell: 'x' }).success).toBe(false);
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['a1'] }).success).toBe(false);
    // Merged cells carry positions only (AQP-693): anything else is not a range.
    expect(importRefusalSchema.parse({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3', 'AA10:AB2001'], count: 2 }).code).toBe('IMPORT_MERGED_CELLS');
    for (const ranges of [[], ['E3'], ['Example Pumps'], ['E3:F3 Example'], ['A2:A3', 'B2:B3', 'C2:C3', 'D2:D3', 'E2:E3', 'F2:F3']]) expect(importRefusalSchema.safeParse({ code: 'IMPORT_MERGED_CELLS', ranges, count: 6 }).success).toBe(false);
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'] }).success).toBe(false);
  });
});

describe('the token claims (AQP-599, AC-9)', () => {
  const claims = {
    v: 2,
    previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
    actorId: 'actor-1',
    fileSha256: 'a'.repeat(64),
    previewedAt: '2026-12-13T10:00:00.000Z',
    expiresAt: '2026-12-13T10:30:00.000Z',
    clearedFields: 4,
    removedNumbers: 4,
    restored: 2,
    intents: 'aurruunnpp',
  };

  it('has exactly the ten claims of ADR-023 and no member that holds a customer value', () => {
    expect(Object.keys(customerImportTokenClaimsSchema.shape).sort()).toEqual(['actorId', 'clearedFields', 'expiresAt', 'fileSha256', 'intents', 'previewId', 'previewedAt', 'removedNumbers', 'restored', 'v']);
    expect(customerImportTokenClaimsSchema.parse(claims)).toEqual(claims);
  });

  it('is strict, wants a lower-case hex SHA-256 and a UUID, and never a negative count', () => {
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, name: 'Example Pumps' }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, fileSha256: 'A'.repeat(64) }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, fileSha256: 'a'.repeat(63) }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, previewId: 'not-a-uuid' }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, restored: -1 }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, v: 1 }).success).toBe(false);
  });

  it('lives a fixed 30 minutes from the preview', () => {
    expect(CUSTOMER_IMPORT_PREVIEW_LIFE_MS).toBe(30 * 60 * 1000);
  });
});
