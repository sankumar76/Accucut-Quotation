import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CustomerImportPreviewView, PreviewPanel } from '@/components/features/masters/customer-import-preview-view';
import type { CustomerImportPreview, ImportPreviewRow, ImportPreviewTotals } from '@/lib/masters/customer-import-preview';

/**
 * The preview step of SCR-28, rendered to markup (STORY-14.02 AC-5 to AC-8, AC-10; ux-spec 0.11.8): the heading that takes focus, the tiles, the tabs with their counts, one panel by tab, the card of an update
 * with what is cleared and removed said in words, the restore card, and the action bar that holds "Cancel import" alone in this story. Every name and value is invented.
 */

const ZERO: ImportPreviewTotals = {
  rowsRead: 0,
  toAdd: 0,
  toUpdate: 0,
  toRestore: 0,
  noChange: 0,
  problemRows: 0,
  rowsWithWarnings: 0,
  clearedFields: 0,
  customersWithClearedFields: 0,
  removedNumbers: 0,
  customersWithRemovedNumbers: 0,
  spellingChanges: 0,
};

const add = (excelRow: number): ImportPreviewRow => ({
  kind: 'add',
  excelRow,
  shortName: `EXADD${excelRow}`,
  name: `Example Add ${excelRow} Ltd`,
  warnings: [],
  fields: { customerType: 'OEM', address: null, state: 'Example State', pincode: '123456', country: null, email: 'sales@example.invalid', gstin: null },
  phones: ['00000 00001'],
});

const update: ImportPreviewRow = {
  kind: 'update',
  excelRow: 7,
  shortName: 'EXPUMP',
  name: 'Example Pumps Ltd',
  warnings: [{ code: 'W02', column: 'Pincode' }],
  spellingChange: { from: 'EXPUMP', to: 'ExPump' },
  changes: [
    { field: 'email', before: 'old@example.invalid', after: null, cleared: true },
    { field: 'state', before: null, after: 'Example State', cleared: false },
  ],
  phones: {
    changed: true,
    allRemoved: false,
    removedCount: 1,
    entries: [
      { number: '00000 00001', status: 'kept' },
      { number: '00000 00003', status: 'new' },
      { number: '00000 00002', status: 'removed' },
    ],
  },
  clearedFields: 1,
};

const restore: ImportPreviewRow = {
  kind: 'restore',
  excelRow: 9,
  shortName: 'EXOLD',
  name: 'Example Olds Ltd',
  warnings: [],
  spellingChange: null,
  changes: [],
  phones: { changed: false, entries: [], removedCount: 0, allRemoved: false },
  clearedFields: 0,
  storedName: 'Example Olds Ltd',
  ratesDiffer: 2,
};

const problem: ImportPreviewRow = { kind: 'problem', excelRow: 11, shortName: null, name: 'Example Seals Ltd', reasons: [{ code: 'P01', column: 'Customer Code' }, { code: 'P10', column: 'Pincode', why: 'fraction' }] };
const quiet: ImportPreviewRow = { kind: 'noChange', excelRow: 12, shortName: 'EXQUIET', name: 'Example Quiet Ltd', warnings: [] };

function previewOf(rows: ReadonlyArray<ImportPreviewRow>, totals: Partial<ImportPreviewTotals> = {}): CustomerImportPreview {
  const count = (kind: ImportPreviewRow['kind']) => rows.filter((row) => row.kind === kind).length;
  return {
    version: 1,
    token: 'invented.token',
    previewId: '22222222-2222-4222-8222-222222222222',
    previewedAt: '2026-12-14T10:00:00.000Z',
    expiresAt: '2026-12-14T10:30:00.000Z',
    totals: { ...ZERO, rowsRead: rows.length, toAdd: count('add'), toUpdate: count('update'), toRestore: count('restore'), noChange: count('noChange'), problemRows: count('problem'), ...totals },
    howRead: { ignoredColumns: [], shortNameReadAsCode: false },
    rows: [...rows],
  };
}

const html = (preview: CustomerImportPreview) =>
  renderToStaticMarkup(createElement(CustomerImportPreviewView, { preview, fileName: 'example-customers.xlsx', fileSize: '48 KB', onCancel: () => undefined, onChooseAnother: () => undefined }));

describe('the head of the step', () => {
  const markup = html(previewOf([add(2), update, problem], { clearedFields: 1, customersWithClearedFields: 1, removedNumbers: 1, customersWithRemovedNumbers: 1, spellingChanges: 1, rowsWithWarnings: 1 }));

  it('has a heading "Check the preview" that can take focus, and the file line with the 30 minutes', () => {
    expect(markup).toMatch(/<h2[^>]*tabindex="-1"[^>]*>Check the preview<\/h2>/);
    expect(markup).toContain('File example-customers.xlsx 48 KB. The preview is kept for 30 minutes.');
  });

  it('has the six tiles and the six tabs with their counts', () => {
    for (const label of ['Rows in the file', 'To add', 'To update', 'To restore', 'No change', 'Problem rows, skipped']) expect(markup).toContain(label);
    for (const tab of ['To add 1', 'To update 1', 'To restore 0', 'Problems 1', 'Warnings 1', 'No change 0']) expect(markup).toContain(tab);
  });

  it('says what to check in a warning notice, with a link to each group', () => {
    expect(markup).toContain('Check these before you confirm.');
    expect(markup).toContain('1 field is cleared on 1 customer, because the cell is empty.');
    expect(markup).toContain('See problems');
  });

  it('holds "Cancel import" alone in the action bar: no Import button, no password, no download (AC-5, DL-748)', () => {
    expect(markup).toContain('aria-label="Import actions"');
    expect(markup).toContain('Cancel import');
    expect(markup).not.toMatch(/>\s*Import\s*</);
    expect(markup).not.toMatch(/type="password"/);
    expect(markup).not.toMatch(/Download/i);
  });
});

describe('the panels', () => {
  it('To add: the table of new customers with the columns of the mock-up', () => {
    const markup = html(previewOf([add(2), add(3)]));
    for (const heading of ['Excel row', 'Short name', 'Customer name and type', 'Mobile and Email', 'State, Pincode and Country', 'GSTIN']) expect(markup).toContain(heading);
    expect(markup).toContain('Rows to add');
    expect(markup).toContain('New customers. Each starts at the current default rates.');
    expect(markup).toContain('EXADD2');
  });

  it('To update: a card per customer, what is cleared and removed in words and by badge, and the spelling change with its foot (AC-6)', () => {
    const markup = html(previewOf([update], { clearedFields: 1, customersWithClearedFields: 1 }));
    expect(markup).toContain('Example Pumps Ltd');
    expect(markup).toContain('Excel row 7');
    expect(markup).toContain('1 field cleared');
    expect(markup).toContain('Removes 1 phone number');
    expect(markup).toContain('Will be cleared');
    expect(markup).toContain('Will be removed');
    expect(markup).toContain('Capital letters only');
    expect(markup).toContain('Customer Code in your file');
    expect(markup).toContain('Mobile (phone numbers)');
    expect(markup).toContain('2 now, 2 after');
    expect(markup).toContain('In the portal now');
    expect(markup).toContain('Show only rows that clear data');
    expect(markup).toContain('Warning, row 7, EXPUMP.');
    expect(markup).toContain('Pincode is not 6 digits. It is imported as typed.');
    expect(markup).toContain('Excel file names made after this import start with ExPump.');
  });

  it('To restore: the column "Held for the deleted customer" and the rates foot', () => {
    const markup = html(previewOf([restore]));
    expect(markup).toContain('Rows to restore');
    expect(markup).toContain('Deleted customer, comes back');
    expect(markup).toContain('Comes back with the rates it had: 2 rates differ from the defaults. An import never changes rates.');
  });

  it('Problems: every reason of a row, and "Empty" for a missing Code', () => {
    const markup = html(previewOf([problem]));
    expect(markup).toContain('Why it is skipped');
    expect(markup).toContain('Customer Code is empty.');
    expect(markup).toContain('Pincode has digits after the decimal point.');
    expect(markup).toContain('Empty');
    expect(markup).toContain('These rows are skipped. Fix them in your file and import again.');
  });

  it('No change: the rows that already match', () => {
    const markup = renderToStaticMarkup(createElement(PreviewPanel, { tab: 'noChange', rows: [quiet] }));
    expect(markup).toContain('These rows already match the portal. Nothing is written for them.');
    expect(markup).toContain('EXQUIET');
  });

  it('shows 50 rows and "Show 50 more" for a list of 60 (AC-5)', () => {
    const markup = html(previewOf(Array.from({ length: 60 }, (_, index) => add(index + 2))));
    expect(markup).toContain('Show 50 more');
    expect(markup).toContain('Showing 50 of 60.');
    expect(markup).toContain('EXADD51');
    expect(markup).not.toContain('EXADD52');
  });
});

describe('Nothing to import (AC-10)', () => {
  const markup = html(previewOf([quiet, { ...quiet, excelRow: 13 }]));

  it('says it in a status notice, keeps the tiles, and offers "Back to customers" and "Choose another file" and no Import button', () => {
    expect(markup).toContain('Nothing to import.');
    expect(markup).toContain('Every row already matches the portal, so there is nothing to add or change. Nothing was changed.');
    expect(markup).toContain('Back to customers');
    expect(markup).toContain('Choose another file');
    expect(markup).toContain('Rows in the file');
    expect(markup).not.toContain('Cancel import');
    expect(markup).not.toContain('role="tablist"');
  });
});

describe('How your file was read', () => {
  it('shows the ignored columns of the answer', () => {
    const preview = { ...previewOf([add(2)]), howRead: { ignoredColumns: ['Notes'], shortNameReadAsCode: true } };
    const markup = html(preview);
    expect(markup).toContain('How your file was read');
    expect(markup).toContain('&quot;Notes&quot;');
  });
});

describe('what the lazy view must not do', () => {
  const ROOT = fileURLToPath(new URL('../../', import.meta.url));
  // Without its comments: a sentence that says there is no download is not a download.
  const source = readFileSync(`${ROOT}src/components/features/masters/customer-import-preview-view.tsx`, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

  it('has no control that downloads the problem rows, and no export of what the Admin sees (DL-748)', () => {
    expect(source).not.toMatch(/download|\.csv|Blob|createObjectURL/i);
  });
});
