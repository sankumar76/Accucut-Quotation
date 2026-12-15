import { readFile } from 'node:fs/promises';

import { expect, type Page } from '@playwright/test';

import { buildCustomerWorkbook, inventedRow } from '../support/customer-workbook';
import { loadWorkbook } from '../support/xlsx-parts';

import { makeCustomerWith, newCustomerName, openCustomers } from './support/customers';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET } from './support/design-system';
import { withExportTurn } from './support/export-slot';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * STORY-14.04 T-E2E (AC-1, AC-3, AC-8, AC-9; CR-04, SCR-12 and SCR-28), "Download the current list", at 360x800, 768x1024 and 1366x768 as the E2E Admin. Written here and run in CI only. Every name is invented.
 *   - SCR-12: the button first in the header, before "Import from Excel" and "Add customer", a 44 px target; one press gives a file named `Customer-Master-<date>-<time>.xlsx` with the 11 headings and the
 *     customer the test made, and a line that names it; a busy portal and a failed download say so in words and leave the button usable again;
 *   - SCR-28: the file-help details holds the button and the template line; the preview has the card "Download the current list first" and, after the press, says what the copy holds; a refusal that
 *     names a missing heading has the button beside "Choose another file" and, after the press, the one line "It holds your N active customers. Use it as the template for your file." in a polite status (ux-spec 0.11.14 part 8).
 * The build of the file takes the one turn at the export that the specs share (`withExportTurn`), as `export.spec.ts` does.
 */

test.use({ storageState: ADMIN_STATE });

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FILE_NAME = /^Customer-Master-\d{4}-\d{2}-\d{2}-\d{4}\.xlsx$/;
const DOWNLOAD = 'Download the current list';
const API_ROUTE = '**/api/v1/customers/export';
/** AQP-585 AC-5: row 1 holds the 11 headings in A to K, in the order of the format of record (the import's own order). */
const HEADINGS = ['S.No', 'Customer Code', 'Customer Name', 'Customer Type', 'Address', 'State', 'Pincode', 'Country', 'Mobile', 'Email', 'GSTIN'];

const downloadButton = (page: Page) => page.getByRole('button', { name: DOWNLOAD, exact: true });
const problem = (status: number, code: string, title: string) => ({ status, contentType: 'application/problem+json', body: JSON.stringify({ type: 'about:blank', title, status, code }) });

/** The line the refusal page and the file help say after a download: N is the file's own count of customers (the header and the rows come from the one request). */
const templateLineFor = (customers: number): string =>
  `It holds ${customers === 0 ? 'the headings only' : `your ${customers} active ${customers === 1 ? 'customer' : 'customers'}`}. Use it as the template for your file.`;

/** Presses the button once, takes the turn at the export and returns the file it gave. */
async function pressAndRead(page: Page, press: () => Promise<void>) {
  const [download] = await withExportTurn(() => Promise.all([page.waitForEvent('download'), press()]));
  const bytes = new Uint8Array(await readFile(await download.path()));
  return { name: download.suggestedFilename(), sheet: (await loadWorkbook(bytes)).worksheets[0] };
}

async function openImport(page: Page): Promise<void> {
  await page.goto('/masters/customers/import');
  await expect(page.getByRole('heading', { level: 1, name: 'Import customers from Excel' })).toBeVisible();
}

test.describe('SCR-12 (AQP-585 AC-1, AC-8)', () => {
  test('the button is first in the header, a 44 px target, and one press gives the file and a line that names it', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0134', '+99 555 0135'] });
    await openCustomers(page);
    const links = page.locator('main').getByRole('button', { name: DOWNLOAD, exact: true }).or(page.getByRole('link', { name: /^(Import from Excel|Add customer)$/ }));
    await expect(links.first()).toHaveText(DOWNLOAD);
    const box = await downloadButton(page).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    const before = (await downloadButton(page).boundingBox())?.x ?? 0;
    const importLink = (await page.getByRole('link', { name: 'Import from Excel' }).boundingBox())?.x ?? 0;
    const narrow = (page.viewportSize()?.width ?? 1366) < 768;
    if (!narrow) expect(before).toBeLessThan(importLink);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
    // The polite status is in the page before the press and is empty (ux-spec 0.11.18 part 1 (a)).
    await expect(page.getByRole('status').filter({ hasText: 'was downloaded.' })).toHaveCount(0);

    const { name, sheet } = await pressAndRead(page, () => downloadButton(page).click());
    expect(name).toMatch(FILE_NAME);
    expect(sheet?.name).toBe('Customer Master');
    expect(HEADINGS.map((_, index) => sheet?.getRow(1).getCell(index + 1).value)).toEqual(HEADINGS);
    const row = sheet?.getRows(2, sheet.rowCount - 1)?.find((candidate) => candidate.getCell(3).value === customer.name);
    expect(row?.getCell(9).value).toBe('+99 555 0134, +99 555 0135');
    const line = page.getByRole('status').filter({ hasText: `${name} was downloaded.` });
    await expect(line).toBeVisible();
    await expect(line).toContainText('The download is in the audit log.');
    // The line is in the one status, not in a second one inside it, and focus stays on the button (ux-spec 0.11.18 part 1 (b), (c)).
    await expect(page.getByRole('status').filter({ hasText: 'The download is in the audit log.' })).toHaveCount(1);
    await expect(downloadButton(page)).toBeFocused();
    await expect(downloadButton(page)).toBeEnabled();
  });

  test('a busy portal says so and the button can be pressed again (AC-1 busy pool)', async ({ page }) => {
    await openCustomers(page);
    await page.route(API_ROUTE, (route) => route.fulfill({ ...problem(503, 'EXPORT_BUSY', 'The portal is busy.'), headers: { 'retry-after': '10' } }));
    await downloadButton(page).click();
    const busy = page.getByRole('status').filter({ hasText: 'The portal is busy with other files.' });
    await expect(busy).toBeVisible();
    await expect(busy).toContainText('Wait a moment and choose Download the current list again. Nothing was changed.');
    await expect(downloadButton(page)).toBeEnabled();
  });

  test('a failed download says so in words, with nothing changed, and the button can be pressed again', async ({ page }) => {
    await openCustomers(page);
    await page.route(API_ROUTE, (route) => route.fulfill(problem(500, 'INTERNAL', 'Something went wrong.')));
    await downloadButton(page).click();
    const failed = page.getByRole('alert').filter({ hasText: 'We could not prepare the list.' });
    await expect(failed).toBeVisible();
    await expect(failed).toContainText('Check your connection and try again. Nothing was changed.');
    await expect(downloadButton(page)).toBeEnabled();
  });
});

test.describe('SCR-28 (AQP-585 AC-8)', () => {
  test('the file-help details holds the button and the template line, and a press there gives the file and the line of what it holds', async ({ page }) => {
    await openImport(page);
    const details = page.locator('details').filter({ has: page.getByText('What the file must look like', { exact: true }) });
    await details.locator('summary').click();
    await expect(details).toContainText('The current list is also the template.');
    const { name, sheet } = await pressAndRead(page, () => details.getByRole('button', { name: DOWNLOAD, exact: true }).click());
    expect(name).toMatch(FILE_NAME);
    const line = details.getByRole('status').filter({ hasText: 'Use it as the template for your file.' });
    await expect(line).toHaveText(templateLineFor((sheet?.rowCount ?? 1) - 1));
    await expect(page.getByText(`${name} was downloaded.`)).toHaveCount(0);
    // The line stands above the sentence "The current list is also the template." (AC-8 (e)).
    const lineBox = await line.boundingBox();
    const sentenceBox = await details.locator('p').filter({ hasText: 'The current list is also the template.' }).boundingBox();
    expect(lineBox).not.toBeNull();
    expect(sentenceBox).not.toBeNull();
    expect(lineBox?.y ?? Number.MAX_SAFE_INTEGER).toBeLessThan(sentenceBox?.y ?? 0);
  });

  test('the preview has the card "Download the current list first", and a press there says what the copy holds', async ({ page }) => {
    await openImport(page);
    const bytes = await buildCustomerWorkbook([inventedRow({ shortName: 'EXDLNA', name: 'Example Download Alpha Ltd' })]);
    await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
    await page.getByRole('button', { name: 'Preview import' }).click();
    const card = page.getByRole('region', { name: 'Download the current list first' });
    await expect(card).toBeVisible();
    expect(await horizontalOverflow(page)).toBe(0);
    const { name } = await pressAndRead(page, () => card.getByRole('button', { name: DOWNLOAD, exact: true }).click());
    const line = card.getByRole('status').filter({ hasText: `${name} was downloaded.` });
    await expect(line).toBeVisible();
    await expect(line).toContainText('Keep it until you have checked the import.');
    // A preview of problem rows only writes nothing, so it has no card: nothing to go back from (AC-8 (d); ux-spec 0.62, 0.11.21 part 2; SQR-585-02).
    // The preview above has a row to add, so it does not draw "Choose another file" (only "Nothing to import" does): a fresh import starts the next one (SQR-585-15).
    await openImport(page);
    const problemsOnly = await buildCustomerWorkbook([inventedRow({ shortName: '', name: 'Example Download Problem Ltd' })]);
    await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(problemsOnly) });
    await page.getByRole('button', { name: 'Preview import' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Check the preview' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Download the current list first' })).toHaveCount(0);
  });

  test('a refusal for a missing heading has the button beside "Choose another file", and a press there says what the list holds', async ({ page }) => {
    await openImport(page);
    const bytes = await buildCustomerWorkbook([inventedRow()], { omit: ['Mobile'] });
    await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
    await page.getByRole('button', { name: 'Preview import' }).click();
    const choose = page.getByRole('button', { name: 'Choose another file' });
    await expect(choose).toBeVisible();
    const chooseBox = await choose.boundingBox();
    const downloadBox = await downloadButton(page).boundingBox();
    expect(downloadBox?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    // Beside it: after it in the reading order, and on the same row from 768 px.
    if ((page.viewportSize()?.width ?? 1366) >= 768) expect(Math.abs((downloadBox?.y ?? 0) - (chooseBox?.y ?? 100))).toBeLessThan(TOUCH_TARGET);
    const { name, sheet } = await pressAndRead(page, () => downloadButton(page).click());
    expect(name).toMatch(FILE_NAME);
    await expect(page.getByRole('status').filter({ hasText: 'Use it as the template for your file.' })).toHaveText(templateLineFor((sheet?.rowCount ?? 1) - 1));
    await expect(page.getByText(`${name} was downloaded.`)).toHaveCount(0);
    // Focus is back on the button once the list is ready: a disabled button loses it (ux-spec 0.11.18 part 1 (c)).
    await expect(downloadButton(page)).toBeFocused();
    await expect(downloadButton(page)).toBeEnabled();
    await expectNoAxeViolations(page);
    // The line belongs to the page it was made on: "Choose another file" clears it, and a second refusal opens without it (ux-spec 0.11.18 part 1, Lifetime).
    await choose.click();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'It holds' })).toHaveCount(0);
    await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
    await page.getByRole('button', { name: 'Preview import' }).click();
    await expect(page.getByRole('button', { name: 'Choose another file' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'It holds' })).toHaveCount(0);
  });

  test('the refusal "cannot be opened" has no download button (the unit test has "too many rows" too)', async ({ page }) => {
    await openImport(page);
    await page.locator('input[type="file"]').setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('Customer Code;Customer Name\nEXDLNB;Example\n') });
    await page.getByRole('button', { name: 'Preview import' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'We could not open the file.' })).toBeVisible();
    await expect(downloadButton(page)).toHaveCount(0);
  });
});
