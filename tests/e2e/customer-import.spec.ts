import { expect, type Page } from '@playwright/test';

import { buildCustomerWorkbook, inventedRow } from '../support/customer-workbook';

import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET } from './support/design-system';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * STORY-14.02 T10 (AC-1, AC-2; CR-04, SCR-28), the first step of "Customer import": the page, the choice of a file and the refusals that need no database, at 360x800, 768x1024 and 1366x768
 * as the E2E Admin. It writes the files at run time from invented data (`tests/support/customer-workbook.ts`); no workbook is committed. The server's preview of rows (the tabs, the totals) is judged
 * in the unit and integration tests and, with the planner, in the preview E2E of the same story. Written here and run in CI only.
 *   - the page opens from the "Import from Excel" button of SCR-12, has one h1, no sideways scroll and no axe violation;
 *   - "Preview import" is disabled until a file is chosen; an `.xls` and a file over 1 MB are refused on the spot, in words, with the button still off;
 *   - a workbook with no "Mobile" heading is refused whole by the server, and the notice names the heading and says that nothing was changed.
 */

test.use({ storageState: ADMIN_STATE });

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TITLE = 'Import customers from Excel';
const MEGABYTE = 1024 * 1024;

async function openImport(page: Page): Promise<void> {
  await page.goto('/masters/customers/import');
  await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
}

const chooser = (page: Page) => page.locator('input[type="file"]');
const previewButton = (page: Page) => page.getByRole('button', { name: 'Preview import' });

test('opens from the Import from Excel button of the customer list, with the page in order', async ({ page }) => {
  await page.goto('/masters/customers');
  await page.getByRole('link', { name: 'Import from Excel' }).click();
  await expect(page).toHaveURL(/\/masters\/customers\/import$/);
  await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  expect(await horizontalOverflow(page)).toBe(0);
  await expectNoAxeViolations(page);
  await expect(page.getByText('How this import works')).toBeVisible();
});

test('Preview import is off until a file is chosen, and the targets are 44 px', async ({ page }) => {
  await openImport(page);
  await expect(previewButton(page)).toBeDisabled();
  await expect(page.getByText('Choose a file first.')).toBeVisible();
  for (const name of ['Choose file', 'Cancel']) {
    const box = await page.getByRole(name === 'Cancel' ? 'link' : 'button', { name }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
  }
});

test('an older .xls file is refused on the spot and nothing is sent', async ({ page }) => {
  await openImport(page);
  let sent = false;
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/customers/import/preview')) sent = true;
  });
  await chooser(page).setInputFiles({ name: 'old-customers.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('invented') });
  await expect(page.getByRole('alert').filter({ hasText: '"old-customers.xls" is an older Excel format' })).toBeVisible();
  await expect(previewButton(page)).toBeDisabled();
  expect(sent).toBe(false);
});

test('a file over 1 MB is refused on the spot with the limit and the way out', async ({ page }) => {
  await openImport(page);
  await chooser(page).setInputFiles({ name: 'all-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.alloc(MEGABYTE + 400 * 1024) });
  await expect(page.getByRole('alert').filter({ hasText: 'The limit is 1 MB. Split the file and import each part.' })).toBeVisible();
  await expect(previewButton(page)).toBeDisabled();
  expect(await horizontalOverflow(page)).toBe(0);
});

test('a workbook with a heading missing is refused whole, naming the heading, and nothing is changed', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { omit: ['Mobile'] });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  // The name is also in the Remove button's screen-reader label (an `sr-only` span), so the match is the one element that is not that label.
  await expect(page.getByText('example-customers.xlsx', { exact: true }).and(page.locator(':not(.sr-only)'))).toBeVisible();
  await expect(previewButton(page)).toBeEnabled();
  await previewButton(page).click();
  const notice = page.getByRole('alert').filter({ hasText: 'This file cannot be imported.' });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('no column headed "Mobile"');
  await expect(notice).toContainText('No customer was read and nothing was changed.');
  // Focus is on the notice (AC-10), the headings are shown as chips (AC-3), and the way on is a button.
  await expect(notice).toBeFocused();
  await expect(page.getByText('In the template, not in your file (1)')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: /^Mobile$/ }).first()).toBeVisible();
  // In the list of the 11 headings the missing one is marked by words too, not by colour alone (SQR-583-20); the group labels are h3 headings (ux-spec 0.11.14 part 2).
  await expect(page.getByText('Mobile (missing)')).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'The 11 headings, in the template' })).toBeVisible();
  // The refusal page (0.11.14 part 3): no file box, no "How this import works", and "Choose another file" alone, as the primary button.
  await expect(page.getByRole('heading', { name: 'Choose the file' })).toHaveCount(0);
  await expect(page.getByText('How this import works')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /download/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Choose another file' })).toBeVisible();
  expect(await horizontalOverflow(page)).toBe(0);
  await expectNoAxeViolations(page);
});

const PREVIEW_ROUTE = '**/api/v1/customers/import/preview';
const problem = (status: number, code: string, title: string) => ({ status, contentType: 'application/problem+json', body: JSON.stringify({ type: 'about:blank', title, status, code }) });

test('a busy portal shows the busy state, and the file stays chosen so the Admin can press again (SQR-583-01)', async ({ page }) => {
  await openImport(page);
  await page.route(PREVIEW_ROUTE, (route) => route.fulfill({ ...problem(503, 'EXPORT_BUSY', 'The portal is busy.'), headers: { 'retry-after': '10' } }));
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('invented') });
  await previewButton(page).click();
  const busy = page.getByRole('status').filter({ hasText: 'The portal is busy with other files.' });
  await expect(busy).toBeVisible();
  await expect(busy).toContainText('Wait a moment and press Preview import again. Nothing was changed.');
  await expect(busy).toBeFocused();
  await expect(previewButton(page)).toBeEnabled();
  await expect(page.getByText('example-customers.xlsx', { exact: true }).and(page.locator(':not(.sr-only)'))).toBeVisible();
});

test('an upload the server cannot read clears the file and turns Preview import off (SQR-583-03)', async ({ page }) => {
  await openImport(page);
  await page.route(PREVIEW_ROUTE, (route) => route.fulfill(problem(400, 'MALFORMED_UPLOAD', 'The upload could not be read.')));
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('invented') });
  await previewButton(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'We could not read the upload. Choose the file again, then press Preview import.' })).toBeVisible();
  await expect(previewButton(page)).toBeDisabled();
  await expect(page.getByText('Choose a file first.')).toBeVisible();
});

test('a file that is not a workbook is refused with the words for a file that cannot be opened', async ({ page }) => {
  await openImport(page);
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('Customer Code;Customer Name\nEXPUMP;Example\n') });
  await previewButton(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'We could not open the file.' })).toBeVisible();
});

test('Cancel returns to the customer list without sending anything', async ({ page }) => {
  await openImport(page);
  await page.getByRole('link', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(/\/masters\/customers$/);
});

test('"Choose another file" returns to the Choose state with focus on "Choose file", and does not open the file dialog (ux-spec 0.11.14 part 3)', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { omit: ['Mobile'] });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await previewButton(page).click();
  await expect(page.getByRole('button', { name: 'Choose another file' })).toBeVisible();
  let dialogOpened = false;
  page.on('filechooser', () => {
    dialogOpened = true;
  });
  await page.getByRole('button', { name: 'Choose another file' }).click();
  await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
  await expect(previewButton(page)).toBeDisabled();
  await expect(page.getByText('Choose a file first.')).toBeVisible();
  await expect(page.getByText('How this import works')).toBeVisible();
  expect(dialogOpened).toBe(false);
});

test('a refusal with the pair and another repeated heading names the pair once, and the repeated headings are marked in words (ux-spec 0.11.14 parts 2 and 4)', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { duplicate: { 'Customer Code': 'Customer Short Name', Mobile: 'Mobile' } });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await previewButton(page).click();
  const notice = page.getByRole('alert').filter({ hasText: 'This file cannot be imported.' });
  await expect(notice).toContainText('Row 1 has "Customer Code or Customer Short Name" and "Mobile" more than once. Keep one column for each heading.');
  await expect(page.getByRole('heading', { level: 3, name: 'Headings that appear more than once (2)' })).toBeVisible();
  await expect(page.getByText('Mobile (repeated)')).toBeVisible();
  await expect(page.getByText('The portal accepts "Customer Short Name" in place of "Customer Code", but not both.')).toBeVisible();
});

test('"Could not check" keeps the file and Preview import enabled, so pressing it again is the retry (ux-spec 0.11.14 part 5)', async ({ page }) => {
  await openImport(page);
  await page.route(PREVIEW_ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Something failed.', status: 500, code: 'INTERNAL' }) }));
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('invented') });
  await previewButton(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'We could not check the file.' })).toBeFocused();
  await expect(previewButton(page)).toBeEnabled();
  // The file line shows the name and the size, and nothing about when it was chosen.
  await expect(page.getByText('example-customers.xlsx', { exact: true }).and(page.locator(':not(.sr-only)'))).toBeVisible();
  await expect(page.getByText(/chosen just now/i)).toHaveCount(0);
});

test('the disabled Preview import is tied to "Choose a file first." and the buttons carry their icons (ux-spec 0.11.14 part 6)', async ({ page }) => {
  await openImport(page);
  const why = page.getByText('Choose a file first.');
  await expect(why).toBeVisible();
  const describedBy = await previewButton(page).getAttribute('aria-describedby');
  expect(describedBy).toBeTruthy();
  await expect(page.locator(`[id="${describedBy}"]`)).toHaveText('Choose a file first.');
  for (const name of ['Choose file', 'Preview import']) await expect(page.getByRole('button', { name }).locator('svg')).toHaveCount(1);
});

test.describe('What the file must look like (AQP-583 AC-11)', () => {
  test('is a closed details with the paragraph and the table of the 11 headings, keyboard-operable, scrolling inside its own region, and no download control', async ({ page }) => {
    await openImport(page);
    const details = page.locator('details').filter({ has: page.getByText('What the file must look like', { exact: true }) });
    await expect(details).not.toHaveAttribute('open', '');
    await details.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');
    await expect(details.getByText('Row 1 holds these 11 headings, each once, in columns A to K.')).toBeVisible();
    const region = details.getByRole('region', { name: 'The 11 headings of the file, scrollable' });
    await expect(region).toBeVisible();
    await expect(region.getByRole('columnheader')).toHaveText(['Heading', 'What it holds', 'Value required']);
    await expect(region.getByRole('row')).toHaveCount(12);
    await expect(region.getByRole('row', { name: /Email/ })).toContainText('One e-mail address. A cell with more than one address is a problem row.');
    await expect(region.getByRole('row', { name: /^Customer Code/ })).toContainText('Yes');
    await expect(region.getByRole('row', { name: /^Mobile/ })).toContainText('No');
    await expect(details.getByRole('button', { name: /download/i })).toHaveCount(0);
    await expect(details).not.toContainText('also the template');
    await region.focus();
    await expect(region).toBeFocused();
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
  });
});
