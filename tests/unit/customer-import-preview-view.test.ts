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
    stored: ['00000 00001', '00000 00002'],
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
  phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false },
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

const IDLE_DOWNLOAD = { state: { step: 'idle' }, press: () => undefined, reset: () => undefined } as const;

const html = (preview: CustomerImportPreview) =>
  renderToStaticMarkup(
    createElement(CustomerImportPreviewView, { preview, fileName: 'example-customers.xlsx', fileSize: '48 KB', onCancel: () => undefined, onChooseAnother: () => undefined, download: IDLE_DOWNLOAD }),
  );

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
    expect(markup).toMatch(/<strong[^>]*>1 field will be cleared on 1 customer,<\/strong> because its cell in the file is empty\./);
    expect(markup).toMatch(/<strong[^>]*>1 problem row will be skipped\.<\/strong> The other rows are imported\./);
    expect(markup).toContain('See the problem rows');
    expect(markup).toContain('See the rows to update');
    expect(markup).toContain('See the warnings');
    expect(markup).toContain('1 row has a warning. It is imported as typed.');
  });

  it('holds "Cancel import" alone in the action bar: no Import button, no password, no download of rows (AC-5, DL-748)', () => {
    expect(markup).toContain('aria-label="Import actions"');
    expect(markup).toContain('Cancel import');
    expect(markup).not.toMatch(/>\s*Import\s*</);
    expect(markup).not.toMatch(/type="password"/);
    // The one download of the page is the card of the current list (story 14.04), above the tabs and not in the action bar.
    const bar = markup.slice(markup.indexOf('aria-label="Import actions"'));
    expect(bar).not.toMatch(/Download/i);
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
    expect(markup).toContain('Excel file names made after this import start with ExPump. Earlier files keep EXPUMP.');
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


/** The markup of one panel (the panels are what the tabs hold; the tab buttons themselves are Radix's). */
const panel = (tab: Parameters<typeof PreviewPanel>[0]['tab'], rows: ReadonlyArray<ImportPreviewRow>) => renderToStaticMarkup(createElement(PreviewPanel, { tab, rows: [...rows] }));

/** The part of the markup that is the card list of the given name: from its `<ul` to the `</ul>` that closes it. */
const cardList = (markup: string, name: string): string => {
  const start = markup.search(new RegExp(`<ul[^>]*aria-label="${name}"`));
  expect(start, `a card list named "${name}"`).toBeGreaterThanOrEqual(0);
  // The matching close, counting the lists inside the cards.
  let depth = 0;
  for (const tag of markup.slice(start).matchAll(/<ul[ >]|<\/ul>/g)) {
    depth += tag[0] === '</ul>' ? -1 : 1;
    if (depth === 0) return markup.slice(start, start + tag.index + tag[0].length);
  }
  return markup.slice(start);
};

describe('below 768 px the Add, Problems and Warnings tabs are card lists, and the tables are display:none (ux-spec 0.57 part 10)', () => {
  const noPhone: ImportPreviewRow = { ...(add(5) as Extract<ImportPreviewRow, { kind: 'add' }>), phones: [], fields: { customerType: null, address: null, state: 'Example State', pincode: '123457', country: 'India', email: null, gstin: null }, warnings: [{ code: 'W02', column: 'Pincode' }] };
  const full = add(2);

  it('Add: the table is hidden below 768 px and shown from it, and the card list is the other way', () => {
    const markup = panel('add', [full]);
    expect(markup).toMatch(/<div class="[^"]*max-md:hidden[^"]*"[^>]*><div[^>]*data-slot="table-container"/);
    expect(markup).toMatch(/<ul[^>]*aria-label="Customers the file adds"[^>]*class="[^"]*md:hidden/);
  });

  it('Add card: the name and the Short name badge, "Excel row 2 · OEM", the numbers in mono, the e-mail, the places and the GSTIN, with visually hidden labels', () => {
    const list = cardList(panel('add', [{ ...(full as Extract<ImportPreviewRow, { kind: 'add' }>), fields: { ...(full as Extract<ImportPreviewRow, { kind: 'add' }>).fields, country: 'India', gstin: '22EXPMP0001A1Z5' } }]), 'Customers the file adds');
    expect(list).toContain('Example Add 2 Ltd');
    expect(list).toContain('EXADD2');
    expect(list).toContain('Excel row 2 · OEM');
    expect(list).toContain('00000 00001');
    expect(list).toContain('sales@example.invalid');
    expect(list).toContain('Example State, 123456, India');
    expect(list).toContain('22EXPMP0001A1Z5');
    for (const label of ['Mobile', 'Email', 'State, Pincode and Country', 'GSTIN']) expect(list).toMatch(new RegExp(`<span class="sr-only">${label}</span>`));
  });

  it('Add card: "No type" for no type, "Not entered" for no phone, no e-mail line and no GSTIN line when there are none, and the warning with its bold word', () => {
    const list = cardList(panel('add', [{ ...(noPhone as Extract<ImportPreviewRow, { kind: 'add' }>), fields: { ...(noPhone as Extract<ImportPreviewRow, { kind: 'add' }>).fields } }]), 'Customers the file adds');
    expect(list).toContain('Excel row 5 · No type');
    expect(list).toContain('Not entered');
    expect(list).not.toContain('>Email<');
    expect(list).not.toContain('>GSTIN<');
    expect(list).toContain('Example State, 123457, India');
    expect(list).toMatch(/<strong[^>]*>Warning\.<\/strong>/);
    expect(list).toContain('Pincode is not 6 digits. It is imported as typed.');
    expect(list).not.toContain('Warning, row');
  });

  it('Add table, from 768 px: "Not entered" for an empty cell and the places joined by a comma and a space', () => {
    const markup = panel('add', [noPhone]);
    expect(markup).toContain('Example State, 123457, India');
    expect(markup).not.toContain(' / ');
    expect(markup).not.toMatch(/>Empty</);
    expect(markup).toContain('Not entered');
  });

  it('Problems: the table is hidden below 768 px; the card says "No code" and "No name", the row, and every reason in a list named "Why it is skipped"', () => {
    const noName: ImportPreviewRow = { kind: 'problem', excelRow: 16, shortName: null, name: null, reasons: [{ code: 'P01', column: 'Customer Code' }, { code: 'P02', column: 'Customer Name' }] };
    const markup = panel('problems', [noName, problem]);
    expect(markup).toMatch(/<div class="[^"]*max-md:hidden/);
    const list = cardList(markup, 'Rows that are skipped, and why');
    expect(list).toContain('No code');
    expect(list).toContain('No name');
    expect(list).toContain('Excel row 16');
    expect(list).toContain('aria-label="Why it is skipped"');
    expect(list).toContain('Customer Code is empty.');
    expect(list).toContain('Customer Name is empty.');
    expect(list).toContain('Pincode has digits after the decimal point.');
    // The table keeps "Empty", as drawn.
    expect(markup).toContain('>Empty<');
  });

  it('Warnings: a card per warning, "Excel row 3 · column Country", the group badge and the sentence; a row with two warnings has two cards', () => {
    const two: ImportPreviewRow = { ...(add(3) as Extract<ImportPreviewRow, { kind: 'add' }>), warnings: [{ code: 'W02', column: 'Pincode' }, { code: 'W03', column: 'Country' }], fields: { ...(add(3) as Extract<ImportPreviewRow, { kind: 'add' }>).fields, country: '123456' } };
    const markup = panel('warnings', [two]);
    expect(markup).toMatch(/<div class="[^"]*max-md:hidden/);
    const list = cardList(markup, 'Rows that are imported with a warning');
    expect(list).toContain('Excel row 3 · column Pincode');
    expect(list).toContain('Excel row 3 · column Country');
    expect(list).toContain('To add');
    expect(list).toContain('Country is only digits (123456). Check that it is a country and not a pincode. It is imported as typed.');
    expect(list.split('Excel row ').length - 1).toBe(2);
  });

  it('No change stays a three-column table at every width: no card list, and the cells wrap at any letter', () => {
    const markup = panel('noChange', [quiet]);
    expect(markup).not.toContain('max-md:hidden');
    expect(markup).not.toMatch(/<ul[^>]*aria-label="Rows/);
    expect(markup).toContain('Customer name');
    expect(markup.match(/<th /g)).toHaveLength(3);
    expect(markup.split('[overflow-wrap:anywhere]').length - 1).toBeGreaterThanOrEqual(2);
  });

  it('shows 50 cards and "Show 50 more" with the same live count as the table (ux-spec 0.57 part 10)', () => {
    const markup = panel('add', Array.from({ length: 60 }, (_, index) => add(index + 2)));
    // One "Excel row" line for each card (the card holds lists of its own, so `li` would count them too).
    expect(cardList(markup, 'Customers the file adds').split('Excel row ').length - 1).toBe(50);
    expect(markup).toContain('Show 50 more');
  });
});

describe('reordered phone numbers (ux-spec 0.57 part 8)', () => {
  const reordered: ImportPreviewRow = {
    ...(update as Extract<ImportPreviewRow, { kind: 'update' }>),
    spellingChange: null,
    changes: [],
    clearedFields: 0,
    warnings: [],
    phones: {
      changed: true,
      stored: ['00000 00001', '00000 00002'],
      allRemoved: false,
      removedCount: 0,
      entries: [
        { number: '00000 00002', status: 'kept' },
        { number: '00000 00001', status: 'kept' },
      ],
    },
  };

  it('says "Same numbers, new order", lists the portal\'s order on the left and the file\'s on the right, and has no badge', () => {
    const markup = panel('update', [reordered]);
    expect(markup).toContain('Same numbers, new order');
    expect(markup).not.toContain('2 now, 2 after');
    expect(markup).not.toContain('Will be removed');
    expect(markup).not.toContain('>New<');
    expect(markup).not.toContain('Removes');
    expect(markup).not.toContain('border-l-accent-line');
    const left = markup.indexOf('00000 00001');
    const right = markup.indexOf('00000 00002');
    expect(left).toBeGreaterThan(-1);
    expect(left).toBeLessThan(right);
    expect(markup.lastIndexOf('00000 00002')).toBeLessThan(markup.lastIndexOf('00000 00001'));
  });
});

describe('Nothing to import (AC-10)', () => {
  const markup = html(previewOf([quiet, { ...quiet, excelRow: 13 }]));

  it('says it in an information notice with no role of its own, keeps the tiles, and offers "Back to customers" and "Choose another file" and no Import button', () => {
    expect(markup).toContain('Nothing to import.');
    // The page's polite region already says it, so the notice has no role of its own (ux-spec 0.57 part 9).
    expect(markup).not.toMatch(/role="status"[^>]*>[^<]*<[^>]*>[^<]*<[^>]*>[^<]*Nothing to import/);
    expect(markup).not.toContain('role="status"');
    expect(markup).toContain('Every row already matches the portal, so there is nothing to add or change. Nothing was changed.');
    expect(markup).toContain('Back to customers');
    expect(markup).toContain('Choose another file');
    expect(markup).toContain('Rows in the file');
    expect(markup).not.toContain('Cancel import');
    expect(markup).not.toContain('role="tablist"');
  });
});

describe('How your file was read', () => {
  it('shows in Nothing to import too (ux-spec 0.57 part 4)', () => {
    const preview = { ...previewOf([quiet]), howRead: { ignoredColumns: ['Remarks', 'Region'], shortNameReadAsCode: false } };
    const markup = html(preview);
    expect(markup).toContain('Nothing to import.');
    expect(markup).toContain('2 columns are not in the template and were ignored: Remarks, Region. Nothing from them is saved.');
  });

  it('shows the ignored columns of the answer', () => {
    const preview = { ...previewOf([add(2)]), howRead: { ignoredColumns: ['Notes'], shortNameReadAsCode: true } };
    const markup = html(preview);
    expect(markup).toContain('How your file was read');
    expect(markup).toContain('1 column is not in the template and was ignored: Notes. Nothing from it is saved.');
    expect(markup).not.toContain('&quot;Notes&quot;');
  });
});

describe('the card "Download the current list first" (STORY-14.04, AQP-585 AC-8)', () => {
  const withWork = previewOf([add(2), update, restore], { clearedFields: 1, customersWithClearedFields: 1, removedNumbers: 1, customersWithRemovedNumbers: 1, toRestore: 1 });

  it('is in every preview that has something to import, after "How your file was read" and before the tabs, and names what that import does', () => {
    const preview = { ...withWork, howRead: { ignoredColumns: ['Notes'], shortNameReadAsCode: false } };
    const markup = html(preview);
    const read = markup.indexOf('How your file was read');
    const card = markup.indexOf('Download the current list first');
    const tabs = markup.indexOf('role="tablist"');
    expect(read).toBeGreaterThan(-1);
    expect(card).toBeGreaterThan(read);
    expect(tabs).toBeGreaterThan(card);
    expect(markup).toContain('This import clears 1 field, removes 1 phone number and brings back 1 deleted customer.');
    expect(markup).toContain('>Download the current list</button>');
  });

  it('is there for a preview that only adds, and then names nothing that is cleared, removed or brought back', () => {
    const markup = html(previewOf([add(2), add(3)]));
    expect(markup).toContain('Download the current list first');
    expect(markup).toContain('Keep a copy of your customers as they are now, before you confirm. If it turns out wrong, import this copy');
    expect(markup).not.toContain('This import');
  });

  it('is not in "Nothing to import": nothing is written, so there is nothing to go back from', () => {
    const markup = html(previewOf([quiet]));
    expect(markup).toContain('Nothing to import.');
    expect(markup).not.toContain('Download the current list');
  });

  it('is not in a preview with problem rows only, with or without No change rows: no row is written, so there is nothing to go back from (ux-spec 0.62, 0.11.21 part 2)', () => {
    for (const rows of [[problem], [problem, quiet]]) {
      const markup = html(previewOf(rows));
      expect(markup).not.toContain('Download the current list');
      expect(markup).toContain('role="tablist"');
    }
  });

  it('is there for a preview with one row to add and one problem row: a row is written', () => {
    const markup = html(previewOf([add(2), problem]));
    expect(markup).toContain('Download the current list first');
  });

  it('shows the state of the download it is given: Downloaded with its name, and Download again', () => {
    const markup = renderToStaticMarkup(
      createElement(CustomerImportPreviewView, {
        preview: withWork,
        fileName: 'example-customers.xlsx',
        fileSize: '48 KB',
        onCancel: () => undefined,
        onChooseAnother: () => undefined,
        download: { state: { step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1430.xlsx', count: 7 }, press: () => undefined, reset: () => undefined },
      }),
    );
    expect(markup).toContain('Customer-Master-2026-12-12-1430.xlsx was downloaded.');
    expect(markup).toContain('>Download again</button>');
  });
});

describe('what the lazy view must not do', () => {
  const ROOT = fileURLToPath(new URL('../../', import.meta.url));
  // Without its comments: a sentence that says there is no download is not a download.
  const source = readFileSync(`${ROOT}src/components/features/masters/customer-import-preview-view.tsx`, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    // The card of the current list (story 14.04) is the one download the page has, and its names are the only ones that may hold the word.
    .replace(/CustomerImportDownloadCard|customer-import-download-card|CustomerListDownloadState|use-customer-list-download|readonly download:|download=\{download\}|download,|download \}/g, '');

  it('has no control that downloads the problem rows, and no export of what the Admin sees (DL-748)', () => {
    expect(source).not.toMatch(/download|\.csv|Blob|createObjectURL/i);
  });
});
