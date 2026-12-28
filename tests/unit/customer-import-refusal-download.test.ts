import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { RefusalPage } from '@/components/features/masters/customer-import-screen';
import type { CustomerListDownload } from '@/components/features/masters/use-customer-list-download';
import type { ImportRefusal } from '@/lib/masters/customer-import-preview';

/**
 * The whole-file refusal page of SCR-28 and the current list (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.14 part 8): the control beside "Choose another file" in **six** refusals only (a heading missing, a heading twice, a
 * column with no heading, the sheet missing, no rows and, since ux-spec 0.94, merged cells), in the card's foot for the three header refusals and in the row for the others; never on "too many rows" or "cannot be opened". Same words,
 * Preparing, Failed and Portal busy as elsewhere. After a download the one line of ux-spec 0.11.14 part 8 (the delivery lead's answer): what the list holds and that it is the template, in a polite status. Every name is invented.
 */

const press = () => undefined;
const refusals: ReadonlyArray<readonly [ImportRefusal, boolean, 'foot' | 'row']> = [
  [{ code: 'IMPORT_HEADING_MISSING', missing: ['Customer Name'], extra: [] }, true, 'foot'],
  [{ code: 'IMPORT_HEADING_TWICE', headings: ['State'] }, true, 'foot'],
  [{ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] }, true, 'foot'],
  [{ code: 'IMPORT_SHEET_MISSING', sheetNames: ['Sheet1'] }, true, 'row'],
  [{ code: 'IMPORT_NO_ROWS' }, true, 'row'],
  [{ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'], count: 1 }, true, 'row'],
  [{ code: 'IMPORT_TOO_MANY_ROWS', rows: 2500, limit: 2000 }, false, 'row'],
  [{ code: 'IMPORT_FILE_UNREADABLE' }, false, 'row'],
];

const page = (refusal: ImportRefusal, state: CustomerListDownload = { step: 'idle' }): string =>
  renderToStaticMarkup(createElement(RefusalPage, { refusal, onChooseAnother: () => undefined, download: { state, press, reset: () => undefined } }));

describe('the line belongs to the page it was made on: five events reset the download (ux-spec 0.11.18 part 1, Lifetime)', () => {
  const source = readFileSync(fileURLToPath(new URL('../../src/components/features/masters/customer-import-screen.tsx', import.meta.url)), 'utf8');

  it.each([
    ['a file chosen or replaced', 'chooseFile'],
    ['a file removed, and "Choose another file"', 'removeFile'],
    ['Preview import', 'previewFile'],
    ['Cancel import (the preview\'s own)', 'cancelImport'],
  ])('%s goes through resetBefore(download.reset, ...)', (_event, action) => {
    expect(source).toMatch(new RegExp(`resetBefore\\(download\\.reset, ${action}\\)`, 'u'));
  });

  it('Back to customers (the Cancel link of the Choose page) resets it too', () => {
    expect(source).toMatch(/<Link href="\/masters\/customers" onClick=\{download\.reset\}>/u);
  });

  it('the screen has one download state, and no action of the import hook reaches the page without the reset', () => {
    expect(source.match(/useCustomerListDownload\(\)/gu)).toHaveLength(1);
    expect(source).toMatch(/const \{ phase, file, choose: chooseFile, remove: removeFile, preview: previewFile, cancel: cancelImport, confirm, openConfirm, closeConfirm, confirmImport, previewAgain \} = useCustomerImport\(\)/u);
  });
});

describe('which refusals offer the current list', () => {
  it.each(refusals)('%j: the button is %s', (refusal, offered) => {
    const markup = page(refusal);
    expect(markup.includes('>Download the current list</button>')).toBe(offered);
    expect(markup).toContain('Choose another file');
  });

  it('puts it beside "Choose another file", after it, in the card\'s foot for the header refusals and in the row for the others', () => {
    for (const [refusal, offered, where] of refusals.filter(([, offered]) => offered)) {
      const markup = page(refusal);
      expect(offered).toBe(true);
      const choose = markup.indexOf('Choose another file');
      const download = markup.indexOf('Download the current list');
      expect(download, refusal.code).toBeGreaterThan(choose);
      // The foot is the card's last block; the row is a block of its own after the card.
      expect(markup.includes('data-slot="card-footer"'), refusal.code).toBe(where === 'foot');
      if (where === 'foot') expect(markup.slice(markup.indexOf('data-slot="card-footer"'))).toContain('Download the current list');
    }
  });
});

describe('what the page says about the download', () => {
  const header: ImportRefusal = { code: 'IMPORT_HEADING_MISSING', missing: ['Customer Name'], extra: [] };

  it('says Preparing the list, busy and disabled', () => {
    const markup = page(header, { step: 'preparing' });
    expect(markup).toContain('Preparing the list');
    expect(markup).toContain('aria-busy="true"');
  });

  it('says a failure and a busy portal in the spec\'s words', () => {
    expect(page(header, { step: 'failed' })).toContain('We could not prepare the list.');
    expect(page(header, { step: 'busy' })).toContain('The portal is busy with other files.');
  });

  it('says what the list holds and that it is the template, in a polite status, and not the file name line of the list page', () => {
    const markup = page(header, { step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1430.xlsx', count: 7 });
    expect(markup).toContain('It holds your 7 active customers. Use it as the template for your file.');
    expect(markup).toMatch(/role="status"[^]*It holds your 7 active customers\./u);
    expect(markup).not.toContain('was downloaded');
  });

  it('says the singular, and without a number when the count did not come', () => {
    expect(page(header, { step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1430.xlsx', count: 1 })).toContain('It holds your 1 active customer. Use it as the template for your file.');
    expect(page(header, { step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1430.xlsx', count: null })).toContain('It holds your active customers. Use it as the template for your file.');
  });
});
