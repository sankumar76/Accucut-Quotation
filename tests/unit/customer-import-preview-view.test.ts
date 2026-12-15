import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { IMPORT_BUTTON_ID } from '@/components/features/masters/customer-import-confirm-texts';
import { CustomerImportPreviewView, PreviewPanel } from '@/components/features/masters/customer-import-preview-view';
import type { ConfirmState } from '@/components/features/masters/use-customer-import';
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
    version: 2,
    token: 'invented.token',
    previewId: '22222222-2222-4222-8222-222222222222',
    previewedAt: '2026-12-14T10:00:00.000Z',
    expiresAt: '2026-12-14T10:30:00.000Z',
    totals: { ...ZERO, rowsRead: rows.length, toAdd: count('add'), toUpdate: count('update'), toRestore: count('restore'), noChange: count('noChange'), problemRows: count('problem'), ...totals },
    howRead: { ignoredColumns: [], shortNameReadAsCode: false },
    rows: [...rows],
  };
}

const CLOSED: ConfirmState = { dialog: 'closed', passwordError: null, locked: false, failed: false, outOfDate: false };

const html = (preview: CustomerImportPreview, confirm: ConfirmState = CLOSED) =>
  renderToStaticMarkup(
    createElement(CustomerImportPreviewView, { preview, fileName: 'example-customers.xlsx', fileSize: '48 KB', onCancel: () => undefined, confirm, onImport: () => undefined, onPreviewAgain: () => undefined, onChooseAnother: () => undefined }),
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

  it('has no password box in the page (the dialog holds it) and no download of the problem rows (DL-748)', () => {
    expect(markup).not.toMatch(/type="password"/);
    expect(markup).not.toMatch(/Download/i);
  });
});

describe('the action bar (STORY-14.03 AC-3; the mock-up "Import actions")', () => {
  const loses = previewOf([add(2), update, restore], { clearedFields: 4, customersWithClearedFields: 2, removedNumbers: 4, customersWithRemovedNumbers: 2 });

  it('holds the tick box with the counts, its line, "Cancel import" and an Import button that is off until the box is ticked', () => {
    const markup = html(loses);
    expect(markup).toContain('aria-label="Import actions"');
    expect(markup).toContain('I have checked the 4 fields and 4 phone numbers that will be cleared or removed.');
    expect(markup).toContain('Tick the box to continue.');
    expect(markup).toContain('Cancel import');
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*aria-describedby="[^"]*"[^>]*>(?:<svg.*?<\/svg>)?Import 3 customers<\/button>|<button[^>]*aria-describedby="[^"]*"[^>]*disabled=""[^>]*>(?:<svg.*?<\/svg>)?Import 3 customers<\/button>/s);
  });

  it('has no tick box when the preview clears no field and removes no number, and the Import button is on', () => {
    const markup = html(previewOf([add(2), add(3)]));
    expect(markup).not.toContain('I have checked');
    expect(markup).not.toContain('Tick the box');
    const button = /<button[^>]*>(?:(?!<button).)*?Import 2 customers<\/button>/s.exec(markup)?.[0] ?? '';
    expect(button).not.toBe('');
    expect(button).not.toContain('disabled=""');
  });

  it('gives the Import button the ID the password dialog returns focus to when it closes (AC-8)', () => {
    const markup = html(previewOf([add(2), add(3)]));
    const button = /<button[^>]*>(?:(?!<button).)*?Import 2 customers<\/button>/s.exec(markup)?.[0] ?? '';
    expect(button).toContain(`id="${IMPORT_BUTTON_ID}"`);
  });

  it('says "Import 1 customer" for one', () => {
    expect(html(previewOf([add(2)]))).toContain('Import 1 customer<');
  });

  it('with every row a problem there is nothing to import: the button is off and says why', () => {
    const markup = html(previewOf([problem]));
    expect(markup).toContain('No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.');
    expect(markup).not.toContain('Fix the skipped rows');
    expect(markup).not.toContain('type="checkbox"');
    // The button names the sentence as its description, so a screen reader reads why it is off.
    const id = /<span id="([^"]+)"[^>]*>No row can be imported/.exec(markup)?.[1];
    expect(id).toBeDefined();
    expect(markup).toContain(`aria-describedby="${id ?? ''}"`);
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>(?:<svg.*?<\/svg>)?Import 0 customers<\/button>/s);
  });

  it('is held while the password dialog is open: it says what the import does and both buttons are off', () => {
    const markup = html(loses, { ...CLOSED, dialog: 'password' });
    expect(markup).toContain('Adds 1, updates 1, brings back 1, skips 0.');
    expect(markup).not.toContain('I have checked');
    expect(markup.match(/<button[^>]*disabled=""/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('says the preview is out of date and offers "Preview again" in place of Import', () => {
    const markup = html(loses, { ...CLOSED, outOfDate: true });
    expect(markup).toContain('This preview is out of date, so Import is not available.');
    expect(markup).toContain('Preview again');
    expect(markup).toContain('Cancel import');
    expect(markup).not.toMatch(/Import 3 customers/);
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
    expect(markup).toContain('Show only rows that clear or remove data');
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

/** The table of a panel, from its `<table` to the `</table>`: the Add table's own cells, apart from the card list that holds the same rows. */
const tableOf = (markup: string): string => markup.slice(markup.indexOf('<table'), markup.indexOf('</table>') + '</table>'.length);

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
    const markup = tableOf(panel('add', [noPhone]));
    expect(markup).toContain('Example State, 123457, India');
    expect(markup).not.toContain(' / ');
    expect(markup).not.toMatch(/>Empty</);
    expect(markup).toContain('Not entered');
  });

  it('Add table: every column of a full row holds its own value, in the table and not only in the cards (SQR-583-49)', () => {
    const cells = [...tableOf(panel('add', [full])).matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((cell) => (cell[1] ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
    expect(cells).toEqual(['2', 'EXADD2', 'Example Add 2 Ltd OEM', '00000 00001 sales@example.invalid', 'Example State, 123456', 'Not entered']);
  });

  it('Add table: a row with a warning is followed by a full-width row that says "Warning, row 5, EXADD5." and the sentence (SQR-583-48, mock-up row-note)', () => {
    const markup = tableOf(panel('add', [noPhone, full]));
    expect(markup).toMatch(/<td[^>]*colSpan="6"[^>]*>.*Warning, row 5, EXADD5\..*Pincode is not 6 digits\. It is imported as typed\./);
    // Only the row that has a warning gets one.
    expect(markup.split('Warning, row').length - 1).toBe(1);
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
    expect(markup).not.toContain('shadow-[inset_4px_0_0_var(--accent)]');
    const left = markup.indexOf('00000 00001');
    const right = markup.indexOf('00000 00002');
    expect(left).toBeGreaterThan(-1);
    expect(left).toBeLessThan(right);
    expect(markup.lastIndexOf('00000 00002')).toBeLessThan(markup.lastIndexOf('00000 00001'));
  });
});

describe('the markers of what is cleared and removed (AC-6, ux-spec accessibility, mock-up changeCards; SQR-583-44)', () => {
  const TONE = { warn: 'bg-accent-soft', info: 'bg-info-soft' } as const;
  /** A badge of the given tone that has an icon (an svg) before its words. */
  const iconBadge = (tone: keyof typeof TONE, words: string) => new RegExp(`<span data-slot="badge" class="[^"]*${TONE[tone]}[^"]*"><svg[^>]*>(?:(?!</svg>).)*</svg>${words}</span>`);
  const struck = (value: string) => new RegExp(`<span class="[^"]*line-through[^"]*">${value}</span>`);
  const everyNumberGoes: ImportPreviewRow = {
    ...(update as Extract<ImportPreviewRow, { kind: 'update' }>),
    warnings: [],
    spellingChange: null,
    changes: [{ field: 'email', before: 'old@example.invalid', after: null, cleared: true }],
    clearedFields: 1,
    phones: {
      changed: true,
      allRemoved: true,
      stored: ['00000 00001', '00000 00002'],
      removedCount: 2,
      entries: [
        { number: '00000 00001', status: 'removed' },
        { number: '00000 00002', status: 'removed' },
      ],
    },
  };

  it('a cleared field shows its old value struck through and "Will be cleared" in an amber badge with an icon', () => {
    const markup = panel('update', [update]);
    expect(markup).toMatch(struck('old@example.invalid'));
    expect(markup).toMatch(iconBadge('warn', 'Will be cleared'));
    expect(markup).not.toMatch(/bg-danger-soft/);
  });

  it('a removed number is struck through and marked "Will be removed" in an amber badge with an icon; a kept number is not struck', () => {
    const markup = panel('update', [update]);
    expect(markup).toMatch(struck('00000 00002'));
    expect(markup).not.toMatch(struck('00000 00001'));
    expect(markup).toMatch(iconBadge('warn', 'Will be removed'));
  });

  it('a value that appears for the first time is marked "New" in an information badge with an icon', () => {
    expect(panel('update', [update])).toMatch(iconBadge('info', 'New'));
  });

  it('when every number goes the header says "Removes 2 phone numbers" and the After cell says "All phone numbers will be removed", both amber with an icon', () => {
    const markup = panel('update', [everyNumberGoes]);
    expect(markup).toMatch(iconBadge('warn', 'Removes 2 phone numbers'));
    expect(markup).toMatch(iconBadge('warn', 'All phone numbers will be removed'));
    expect(markup).not.toContain('Removes all phone numbers');
    // One "Will be removed" badge for each of the two numbers, and the After cell's own badge is a different one: three badges hold those words, two of them exactly.
    expect(markup.split('>Will be removed<').length - 1).toBe(2);
    expect(markup.split('>All phone numbers will be removed<').length - 1).toBe(1);
  });

  it('the header badges carry an icon: the amber ones, the spelling change and the restore (mock-up: edit and undo)', () => {
    expect(panel('update', [update])).toMatch(iconBadge('warn', '1 field cleared'));
    expect(panel('update', [update])).toMatch(iconBadge('info', 'Short name spelling changes'));
    expect(panel('restore', [restore])).toMatch(iconBadge('info', 'Deleted customer, comes back'));
  });

  it('a card that clears and removes nothing says "No field is cleared" in its header; a card that clears does not', () => {
    const quietUpdate: ImportPreviewRow = { ...(update as Extract<ImportPreviewRow, { kind: 'update' }>), changes: [{ field: 'state', before: null, after: 'Example State', cleared: false }], clearedFields: 0, phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false } };
    expect(panel('update', [quietUpdate])).toContain('No field is cleared');
    expect(panel('update', [update])).not.toContain('No field is cleared');
    expect(panel('update', [everyNumberGoes])).not.toContain('No field is cleared');
  });

  it('a card that clears or removes has the amber edge in the accent colour; one that does not has none', () => {
    expect(panel('update', [update])).toContain('shadow-[inset_4px_0_0_var(--accent)]');
    expect(panel('restore', [restore])).not.toContain('shadow-[inset_4px_0_0_var(--accent)]');
  });
});

describe('the filter on To update (ux-spec 0.58, 0.11.17; AC-6; SQR-583-47)', () => {
  const base = update as Extract<ImportPreviewRow, { kind: 'update' }>;
  const none = { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false };
  const onlyRemoves: ImportPreviewRow = { ...base, excelRow: 20, spellingChange: null, warnings: [], changes: [], clearedFields: 0, phones: { changed: true, allRemoved: false, stored: ['00000 00001', '00000 00002'], removedCount: 1, entries: [{ number: '00000 00001', status: 'kept' }, { number: '00000 00002', status: 'removed' }] } };
  const onlyClears: ImportPreviewRow = { ...base, excelRow: 21, spellingChange: null, warnings: [], changes: [{ field: 'email', before: 'old@example.invalid', after: null, cleared: true }], clearedFields: 1, phones: none };
  const reorders: ImportPreviewRow = { ...base, excelRow: 22, spellingChange: null, warnings: [], changes: [], clearedFields: 0, phones: { changed: true, allRemoved: false, stored: ['00000 00001', '00000 00002'], removedCount: 0, entries: [{ number: '00000 00002', status: 'kept' }, { number: '00000 00001', status: 'kept' }] } };
  const addsNumber: ImportPreviewRow = { ...base, excelRow: 23, spellingChange: null, warnings: [], changes: [], clearedFields: 0, phones: { changed: true, allRemoved: false, stored: ['00000 00001'], removedCount: 0, entries: [{ number: '00000 00001', status: 'kept' }, { number: '00000 00003', status: 'new' }] } };
  const respells: ImportPreviewRow = { ...base, excelRow: 24, changes: [], clearedFields: 0, warnings: [], phones: none };
  const NEW_LABEL = 'Show only rows that clear or remove data';
  const REASON = 'No row here clears or removes data.';
  const box = (markup: string) => markup.match(/<button[^>]*role="checkbox"[^>]*>/)?.[0] ?? '';
  /** The native attribute, not the `disabled:` utility class in the box's styles. */
  const isDisabled = (tag: string) => / disabled=""/.test(tag);

  it('a row that only removes a phone number gives the box, enabled, with the new label and no reason', () => {
    const markup = panel('update', [onlyRemoves]);
    expect(markup).toContain(NEW_LABEL);
    expect(box(markup)).not.toBe('');
    expect(isDisabled(box(markup))).toBe(false);
    expect(markup).not.toContain(REASON);
  });

  it('a row that only clears a field gives the box, enabled, with no reason', () => {
    const markup = panel('update', [onlyClears]);
    expect(markup).toContain(NEW_LABEL);
    expect(isDisabled(box(markup))).toBe(false);
    expect(markup).not.toContain(REASON);
  });

  it('rows that only reorder, add a number or change a spelling give a disabled box, the reason named by aria-describedby, and no amber edge', () => {
    const markup = panel('update', [reorders, addsNumber, respells]);
    expect(markup).toContain(NEW_LABEL);
    expect(isDisabled(box(markup))).toBe(true);
    const described = box(markup).match(/aria-describedby="([^"]+)"/)?.[1];
    expect(described).toBeTruthy();
    expect(markup).toMatch(new RegExp(`<[^>]*id="${described}"[^>]*>${REASON}</`));
    expect(markup).not.toContain('shadow-[inset_4px_0_0_var(--accent)]');
  });

  it('a box that is enabled has no aria-describedby of the reason', () => {
    expect(box(panel('update', [onlyClears]))).not.toContain('aria-describedby');
  });

  it('no row on the tab gives no box', () => {
    const markup = panel('update', []);
    expect(box(markup)).toBe('');
    expect(markup).not.toContain(REASON);
  });

  it('To restore has no filter', () => {
    expect(box(panel('restore', [restore]))).toBe('');
    expect(panel('restore', [restore])).not.toContain(NEW_LABEL);
  });

  it('the old label is gone', () => {
    expect(panel('update', [onlyClears])).not.toContain('Show only rows that clear data');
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
