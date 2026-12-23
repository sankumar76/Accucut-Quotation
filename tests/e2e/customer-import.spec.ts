import { randomBytes } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';

import { buildCustomerWorkbook, inventedRow, type InventedRow } from '../support/customer-workbook';

import { API, JSON_HEADERS, makeCustomerWith } from './support/customers';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET, tokenColour } from './support/design-system';
import { E2E_PASSWORD } from './support/auth';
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

const PREVIEW_PATH = '/api/v1/customers/import/preview';
const IMPORT_ANSWER_PATHS: ReadonlyArray<string> = [PREVIEW_PATH, '/api/v1/customers/import/confirm'];
/** A busy answer is pressed again once, after the wait it names. */
const MOST_PRESSES = 2;
/** The wait when a busy answer names none (`EXPORT_RETRY_AFTER_SECONDS` is 10), and the longest wait taken. */
const RETRY_AFTER_FALLBACK_SECONDS = 10;
const RETRY_AFTER_CEILING_SECONDS = 15;

/**
 * DEF-214, print only: every answer of the import's two POSTs (preview and confirm), with its status, its `Retry-After` and its time, one line each, in the job log. The next CI run shows whether the attempt-1 failures
 * were a 503 EXPORT_BUSY (the pool has two places), a 200 the page did not draw, or no answer at all. It changes no test, and it also prints the answers a test mocks.
 */
test.beforeEach(({ page }, testInfo) => {
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (response.request().method() !== 'POST' || !IMPORT_ANSWER_PATHS.includes(path)) return;
    const retryAfter = response.headers()['retry-after'] ?? 'none';
    const took = Math.round(response.request().timing().responseEnd);
    process.stdout.write(`[DEF-214 import answers] ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | ${path.split('/').pop() ?? path} | ${String(response.status())} | retry-after ${retryAfter} | ${String(took)} ms | ${testInfo.title}\n`);
  });
});

/**
 * Presses "Preview import" and returns once the server has answered. The preview takes one of the two places of the export pool (ADR-017), and a busy pool answers 503 EXPORT_BUSY with `Retry-After`, never a queue:
 * the screen then tells the person to press again, and so does this (DEF-214: customer-import tests of one shard run side by side, and three can ask at once). It presses again once, after the wait the answer names; any
 * other answer, and a busy one after the second press, is left for the test to judge. A test that mocks the answer presses the button itself.
 */
async function pressPreview(page: Page): Promise<void> {
  for (let press = 1; press <= MOST_PRESSES; press += 1) {
    const answered = page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === PREVIEW_PATH);
    await previewButton(page).click();
    const response = await answered;
    if (response.status() !== 503 || press === MOST_PRESSES) return;
    const named = Number(response.headers()['retry-after']);
    await page.waitForTimeout(1_000 * (Number.isFinite(named) && named > 0 ? Math.min(named, RETRY_AFTER_CEILING_SECONDS) : RETRY_AFTER_FALLBACK_SECONDS));
  }
}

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
  await pressPreview(page);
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
  // The refusal page (0.11.14 part 3): no file box, no "How this import works", and "Choose another file" as the primary button, with "Download the current list" beside it (story 14.04: a heading missing is one of the five refusals that offer the template).
  await expect(page.getByRole('heading', { name: 'Choose the file' })).toHaveCount(0);
  await expect(page.getByText('How this import works')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download the current list' })).toHaveCount(1);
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
  await pressPreview(page);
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
  await pressPreview(page);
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
  // This guards the future: on the refusal page the hidden input is unmounted, so the old `input.current?.click()` could not open a dialog here either. The listener is armed only after the refusal page is up, and it fails
  // for any later effect that opens the chooser (the page returning to Choose and clicking the input for the person).
  expect(dialogOpened).toBe(false);
});

test('a refusal with the pair and another repeated heading names the pair once, and the repeated headings are marked in words (ux-spec 0.11.14 parts 2 and 4)', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { duplicate: { 'Customer Code': 'Customer Short Name', Mobile: 'Mobile' } });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await pressPreview(page);
  const notice = page.getByRole('alert').filter({ hasText: 'This file cannot be imported.' });
  await expect(notice).toContainText('Row 1 has "Customer Code or Customer Short Name" and "Mobile" more than once. Keep one column for each heading.');
  await expect(page.getByRole('heading', { level: 3, name: 'Headings that appear more than once (2)' })).toBeVisible();
  await expect(page.getByText('Mobile (repeated)')).toBeVisible();
  await expect(page.getByText('The portal accepts "Customer Short Name" in place of "Customer Code", but not both.')).toBeVisible();
});

test('a heading missing and a column renamed: the guess is shown, before the list of the 11 headings (SQR-583-25, 29 a)', async ({ page }) => {
  await openImport(page);
  // The second extra heading is one long word with no space: it must wrap inside the chip, whole, and never scroll the page sideways (ux-spec 0.56, SQR-583-34).
  const longWord = 'CustomerAlternateReferenceNumberForLegacySystemXXXXXXXXXXXXX';
  const bytes = await buildCustomerWorkbook([inventedRow()], { omit: ['Mobile'], extra: [{ heading: 'Mobile No.', values: ['9999999999'] }, { heading: longWord, values: ['invented'] }] });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await pressPreview(page);
  const guess = page.getByText('"Mobile No." may be the "Mobile" column renamed.');
  await expect(guess).toBeVisible();
  const template = page.getByRole('heading', { level: 3, name: 'The 11 headings, in the template' });
  await expect(template).toBeVisible();
  // Document order: the paragraph that explains the chips comes before the list of the 11 headings (the mock-up and 0.11.8), on a phone too.
  const guessFirst = await guess.evaluate((element, other) => Boolean(element.compareDocumentPosition(other as Node) & Node.DOCUMENT_POSITION_FOLLOWING), await template.elementHandle());
  expect(guessFirst).toBe(true);
  // The refusal card is a named region (SQR-583-27 (e)).
  const card = page.getByRole('region', { name: 'What does not match' });
  await expect(card).toBeVisible();
  // The long word: the chip shows the whole word, stays inside the card, and the page has no sideways scroll.
  const longChip = page.getByText(longWord, { exact: true });
  await expect(longChip).toHaveText(longWord);
  const inside = await longChip.evaluate((chip, cardElement) => chip.getBoundingClientRect().right <= (cardElement as Element).getBoundingClientRect().right + 0.5, await card.elementHandle());
  expect(inside).toBe(true);
  expect(await horizontalOverflow(page)).toBe(0);
});

test('a column with data and no heading is refused whole: its letter is named, the note comes before the 11 headings, and no heading in the list is marked (ux-spec 0.11.14 part 2)', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { extra: [{ heading: null, values: ['invented'] }] });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await pressPreview(page);
  await expect(page.getByRole('heading', { level: 3, name: 'Columns without a heading that hold data (1)' })).toBeVisible();
  await expect(page.getByText('Column L', { exact: true })).toBeVisible();
  const note = page.getByText('A column with data and no heading could be a column whose heading was lost, so it is not guessed at.');
  await expect(note).toBeVisible();
  const template = page.getByRole('heading', { level: 3, name: 'The 11 headings, in the template' });
  await expect(template).toBeVisible();
  const noteFirst = await note.evaluate((element, other) => Boolean(element.compareDocumentPosition(other as Node) & Node.DOCUMENT_POSITION_FOLLOWING), await template.elementHandle());
  expect(noteFirst).toBe(true);
  await expect(page.getByText(/\((missing|repeated)/)).toHaveCount(0);
});

test('the heading chips are small mono tags, not status pills, and wrap with no sideways scroll at the longest entry (ux-spec 0.55 0.11.15 part 2)', async ({ page }) => {
  await openImport(page);
  const bytes = await buildCustomerWorkbook([inventedRow()], { rename: { 'Customer Code': 'Customer Short Name' }, duplicate: { 'Customer Code': 'Customer Short Name' } });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await pressPreview(page);
  // The longest entry, a danger chip, and a plain one.
  for (const text of ['Customer Code (repeated as Customer Short Name)', 'Customer Name']) {
    const chip = page.getByText(text, { exact: true });
    await expect(chip).toBeVisible();
    const style = await chip.evaluate((element) => {
      const computed = getComputedStyle(element);
      return { family: computed.fontFamily, radius: computed.borderTopLeftRadius, height: element.getBoundingClientRect().height, fontSize: computed.fontSize };
    });
    expect(style.family).toMatch(/mono|consolas|courier/i);
    expect(style.radius).toBe('4px');
    expect(style.height).toBeGreaterThanOrEqual(28);
    expect(style.fontSize).toBe('12px');
  }
  expect(await horizontalOverflow(page)).toBe(0);
});

test('the Choose card: the thumb and the problem message carry their icons (SQR-583-27 (a), (b), (e))', async ({ page }) => {
  await openImport(page);
  const card = page.getByRole('region', { name: 'Choose the file' });
  await expect(card).toBeVisible();
  const box = card.getByRole('group', { name: 'Customer file' });
  const thumb = box.locator('svg').first();
  // A different drawing for each state: an upload arrow when empty, a file when chosen, an X for a refused file.
  const drawing = async () => thumb.evaluate((svg) => svg.getAttribute('class') ?? '');
  // The class token exactly: `lucide-file` must not pass for `lucide-file-spreadsheet` (SQR-583-35 (b)).
  const has = (classes: string, name: string) => classes.split(/\s+/).includes(name);
  // The three states of the box, as drawn in the mock-up (SQR-583-33): dashed on white, solid on the grey surface, solid red on the red surface; the thumb is a 64 px frame.
  const frame = async () =>
    box.evaluate((element) => {
      const computed = getComputedStyle(element);
      const thumbFrame = element.firstElementChild?.getBoundingClientRect();
      return { style: computed.borderTopStyle, width: computed.borderTopWidth, colour: computed.borderTopColor, background: computed.backgroundColor, thumb: thumbFrame === undefined ? null : Math.round(thumbFrame.width) };
    });
  const empty = await drawing();
  expect(has(empty, 'lucide-upload')).toBe(true);
  expect(await frame()).toEqual({ style: 'dashed', width: '2px', colour: await tokenColour(page, '--border-strong'), background: await tokenColour(page, '--surface'), thumb: 64 });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('invented') });
  await expect(page.getByText('example-customers.xlsx', { exact: true }).and(page.locator(':not(.sr-only)'))).toBeVisible();
  expect(has(await drawing(), 'lucide-file')).toBe(true);
  expect(await frame()).toEqual({ style: 'solid', width: '2px', colour: await tokenColour(page, '--border-strong'), background: await tokenColour(page, '--surface-2'), thumb: 64 });
  await chooser(page).setInputFiles({ name: 'old-customers.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('invented') });
  const message = page.getByRole('alert').filter({ hasText: '"old-customers.xls" is an older Excel format' });
  await expect(message).toBeVisible();
  expect(has(await drawing(), 'lucide-x')).toBe(true);
  expect(await frame()).toEqual({ style: 'solid', width: '2px', colour: await tokenColour(page, '--danger'), background: await tokenColour(page, '--danger-soft'), thumb: 64 });
  // The alert is the first element of the text column: no empty title above it, so no 4 px the mock-up does not draw (SQR-583-38).
  expect(await message.evaluate((element) => element.parentElement?.firstElementChild === element)).toBe(true);
  await expect(message.locator('svg')).toHaveCount(1);
  // The message is the portal's field error (SQR-583-32): 12 px, semibold, with a 14 px icon.
  expect(await message.evaluate((element) => ({ size: getComputedStyle(element).fontSize, weight: getComputedStyle(element).fontWeight }))).toEqual({ size: '12px', weight: '600' });
  expect(await message.locator('svg').getAttribute('width')).toBe('14');
});

test('"Choose a file first." follows the Preview import button in the document, as in the mock-up (SQR-583-27 (c))', async ({ page }) => {
  await openImport(page);
  const why = page.getByText('Choose a file first.');
  await expect(why).toBeVisible();
  const afterButton = await previewButton(page).evaluate((button, other) => Boolean(button.compareDocumentPosition(other as Node) & Node.DOCUMENT_POSITION_FOLLOWING), await why.elementHandle());
  expect(afterButton).toBe(true);
});

test('the Preview import button shows its spinner and aria-busy only when the answer takes longer than 300 ms (SQR-583-29 (c))', async ({ page }) => {
  await openImport(page);
  await page.route(PREVIEW_ROUTE, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fulfill(problem(503, 'EXPORT_BUSY', 'The portal is busy.'));
  });
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from('invented') });
  await previewButton(page).click();
  const checking = page.getByRole('button', { name: 'Checking the file' });
  await expect(checking).toBeDisabled();
  await expect(checking).toHaveAttribute('aria-busy', 'true');
  await expect(checking.locator('svg.animate-spin')).toHaveCount(1);
  // The answer comes: the spinner goes and the file stays chosen.
  await expect(page.getByRole('status').filter({ hasText: 'The portal is busy with other files.' })).toBeVisible();
  await expect(previewButton(page)).toBeEnabled();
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
  test('is a closed details with the paragraph and the table of the 11 headings, keyboard-operable, scrolling inside its own region, and the button and template line of the current list after it (story 14.04)', async ({ page }) => {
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
    await expect(details.getByRole('button', { name: 'Download the current list' })).toBeVisible();
    await expect(details).toContainText('The current list is also the template.');
    await region.focus();
    await expect(region).toBeFocused();
    // No box of its own (ux-spec 0.55 0.11.15 part 3): the border width of the details is 0, and the summary shows its native marker (SQR-583-26).
    expect(await details.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe('0px');
    expect(await details.locator('summary').evaluate((element) => getComputedStyle(element).display)).toBe('list-item');
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
  });
});

/** The words the rows below are named by: a 60-letter name with no space, a row of two warnings, a row with no Customer Code and a row with no Customer Name. */
const LONG_NAME = `Example${'A'.repeat(53)}`;

/** A file of two new customers (one with a name of 60 letters and no space, one with two warnings) and two problem rows (no Customer Code, and no Customer Name). Excel rows 2 to 5. */
async function chooseFileOfFour(page: Page, more: ReadonlyArray<InventedRow> = []): Promise<void> {
  await chooseRows(page, [
    inventedRow({ shortName: 'EXPRVA', name: LONG_NAME, mobile: '' }),
    inventedRow({ shortName: 'EXPRVB', name: 'Example Preview Beta Ltd', mobile: '00000 00002', pincode: '12345', country: '123456' }),
    inventedRow({ shortName: '', name: 'Example Preview Gamma Ltd' }),
    inventedRow({ shortName: 'EXPRVD', name: '' }),
    ...more,
  ]);
}

/** Builds the invented workbook of these rows, chooses it and asks for the preview. */
async function chooseRows(page: Page, rows: ReadonlyArray<InventedRow>): Promise<void> {
  const bytes = await buildCustomerWorkbook([...rows]);
  await chooser(page).setInputFiles({ name: 'example-customers.xlsx', mimeType: XLSX_TYPE, buffer: Buffer.from(bytes) });
  await pressPreview(page);
}

/** The invented portal customers the update and restore cards are made from (SQR-583-46), each with a Code and a name no other run has, and the rows of the file that change them. */
interface ChangeWorld {
  /** Clears its Email. */
  readonly clearsEmail: { readonly name: string; readonly email: string };
  /** Empties its Mobile cell: both numbers go. */
  readonly emptiesMobile: { readonly name: string };
  /** Changes its Pincode only. */
  readonly changesPincode: { readonly name: string };
  /** Holds the same two numbers in the other order. */
  readonly reorders: { readonly name: string };
  /** Differs from the file's Code in capital letters only. */
  readonly respells: { readonly name: string };
  /** Was deleted, and comes back. */
  readonly restored: { readonly name: string };
  /** The rows of the file: the four updates, the restore and the respelling, in this order. */
  readonly rows: Readonly<Record<'clearsEmail' | 'emptiesMobile' | 'changesPincode' | 'reorders' | 'respells' | 'restored', InventedRow>>;
}

const ONE = '+99 555 0161';
const TWO = '+99 555 0162';

/** A row of the file that holds the customer as the portal has it, every cell not named left empty, so the change under test is the only one. */
const emptyRow = (shortName: string, name: string, more: InventedRow = {}): InventedRow =>
  inventedRow({ shortName, name, customerType: '', address: '', state: '', pincode: '', country: '', mobile: '', email: '', gstin: '', ...more });

/** Makes the customers through the API (an invented random part in every Code and name, so the three screen sizes and the retries never meet) and returns the rows of the file. */
async function makeChangeWorld(page: Page): Promise<ChangeWorld> {
  const tag = randomBytes(3).toString('hex');
  const made = async (code: string, label: string, extra: Record<string, unknown>) => {
    const name = `Example ${label} ${tag}`;
    const customer = await makeCustomerWith(page, name, { shortName: code, ...extra });
    return { name, id: customer.id, code };
  };
  const clears = await made(`CL${tag}`, 'Clears', { email: 'old.email@example.invalid' });
  const empties = await made(`EM${tag}`, 'Empties', { phones: [ONE, TWO] });
  const pin = await made(`PN${tag}`, 'Pincode', { pincode: '560001' });
  const order = await made(`OR${tag}`, 'Orders', { phones: [ONE, TWO] });
  const spell = await made(`Sp${tag}`, 'Spelling', {});
  const gone = await made(`GN${tag}`, 'Gone', { email: 'held.email@example.invalid' });
  const deleted = await page.request.delete(`${API}/${gone.id}`, { headers: JSON_HEADERS });
  expect(deleted.status()).toBe(204);
  return {
    clearsEmail: { name: clears.name, email: 'old.email@example.invalid' },
    emptiesMobile: { name: empties.name },
    changesPincode: { name: pin.name },
    reorders: { name: order.name },
    respells: { name: spell.name },
    restored: { name: gone.name },
    rows: {
      clearsEmail: emptyRow(clears.code, clears.name),
      emptiesMobile: emptyRow(empties.code, empties.name),
      changesPincode: emptyRow(pin.code, pin.name, { pincode: '560002' }),
      reorders: emptyRow(order.code, order.name, { mobile: `${TWO}, ${ONE}` }),
      respells: emptyRow(spell.code.toUpperCase(), spell.name),
      restored: emptyRow(gone.code, gone.name),
    },
  };
}

/** The card of an update or restore: a group named by the customer's name. */
const changeCard = (page: Page, name: string): Locator => page.getByRole('group', { name });
const lossFilter = (page: Page): Locator => page.getByRole('checkbox', { name: 'Show only rows that clear or remove data' });

/** Below 768 px the Add, Problems and Warnings tabs are cards and their tables are `display: none`; from 768 px it is the other way (ux-spec 0.57 part 10). */
const isNarrow = (page: Page): boolean => (page.viewportSize()?.width ?? 1366) < 768;
const tableNamed = (page: Page, caption: string) => page.locator('table').filter({ has: page.locator('caption', { hasText: caption }) });
const cardsNamed = (page: Page, name: string) => page.getByRole('list', { name, exact: true });

/**
 * The text of a card as it is drawn at the width of the page. An update or restore card holds its changes twice, as a table from 768 px and as a stacked list below it, and one of the two is `display: none`
 * (ux-spec 0.59, SQR-583-59), so a plain `getByText` finds the words twice and Playwright refuses it.
 */
const shown = (scope: Locator, text: string | RegExp, exact = false): Locator => scope.getByText(text, { exact }).locator('visible=true');

/**
 * The layout of the changes of one update or restore card at this width (SQR-583-59; ux-spec 0.59, 0.11.18 part 4). Below 768 px the table is hidden and the stacked list is shown, every badge named is drawn inside the
 * screen (what `toBeVisible` cannot tell for a value pushed off to the right inside a scroll region), and no element of the card scrolls sideways. From 768 px the table is shown, the list is hidden, and the table's
 * region has nothing to scroll.
 */
async function expectChangeLayout(page: Page, card: Locator, badges: ReadonlyArray<string>): Promise<void> {
  const list = card.locator('ul[aria-label^="What changes for"]');
  if (isNarrow(page)) {
    const width = page.viewportSize()?.width ?? 0;
    await expect(card.locator('table')).toBeHidden();
    await expect(list).toBeVisible();
    for (const badge of badges) {
      const box = await shown(list, badge, true).boundingBox();
      expect(box, `the badge "${badge}" is drawn`).not.toBeNull();
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? Number.POSITIVE_INFINITY)).toBeLessThanOrEqual(width);
    }
    expect(await card.evaluate((element) => [...element.querySelectorAll('*')].filter((inner) => getComputedStyle(inner).overflowX !== 'visible' && inner.scrollWidth > inner.clientWidth + 1).length)).toBe(0);
  } else {
    await expect(card.locator('table')).toBeVisible();
    await expect(list).toBeHidden();
    expect(await card.getByRole('region').evaluate((region) => region.scrollWidth - region.clientWidth)).toBeLessThanOrEqual(0);
  }
}

test.describe('The preview (AQP-583 AC-5, AC-8, AC-10; ux-spec 0.57 part 10)', () => {
  test('shows the heading with focus, the tiles, the six tabs with their counts, the update and restore cards with their markers and the filter, and on each of the tabs the table from 768 px and the cards below it, with no sideways scroll, the card "Download the current list first" and no password box in the page', async ({ page }) => {
    // A measured reason (DL-229 (4)(b)): this one test makes six customers through the API, uploads two files and scans the page with axe about ten times. In CI run 49455376200 (head 717c3bb5) it took 9.4 s at 360 px,
    // 10.8 s at 1366 px and 14.2 s at 768 px, against the 30 s default, and the layout checks added for SQR-583-59 take a second or two more. 60 s is four times the slowest width; the three times of `test.slow()` was more than it needs.
    test.setTimeout(60_000);
    const world = await makeChangeWorld(page);
    await openImport(page);
    await chooseFileOfFour(page, [world.rows.clearsEmail, world.rows.emptiesMobile, world.rows.changesPincode, world.rows.reorders, world.rows.restored]);
    await expect(page.getByRole('heading', { level: 2, name: 'Check the preview' })).toBeFocused();
    await expect(page.getByText('File example-customers.xlsx')).toContainText('The preview is kept for 30 minutes.');
    await expect(page.getByRole('status').filter({ hasText: 'Preview ready: 2 to add, 4 to update, 1 to restore, 2 problem rows.' })).toHaveCount(1);
    // The rule of AC-6: a row that clears or removes puts To update first, ahead of To restore, Problems and To add.
    await expect(page.getByRole('tab', { name: 'To update 4' })).toHaveAttribute('aria-selected', 'true');
    for (const tab of ['To add 2', 'Problems 2', 'Warnings 1', 'To restore 1']) await expect(page.getByRole('tab', { name: tab })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Download the current list first' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download the current list' })).toHaveCount(1);
    await expect(page.getByLabel('Your password', { exact: true })).toHaveCount(0);

    // To update: the markers of what is cleared and removed, in words, by icon and by strike-through, in amber (AC-6).
    const clears = changeCard(page, world.clearsEmail.name);
    await expect(clears.getByText('1 field cleared')).toBeVisible();
    await expect(shown(clears, 'Will be cleared')).toBeVisible();
    await expect(shown(clears, world.clearsEmail.email)).toHaveCSS('text-decoration-line', 'line-through');
    const empties = changeCard(page, world.emptiesMobile.name);
    await expect(empties.getByText('Removes 2 phone numbers')).toBeVisible();
    await expect(shown(empties, 'All phone numbers will be removed')).toBeVisible();
    // Exact: `getByText` ignores case, so a plain 'Will be removed' also finds the After cell's 'All phone numbers will be removed' (a count of 3).
    await expect(shown(empties, 'Will be removed', true)).toHaveCount(2);
    await expect(shown(empties, ONE)).toHaveCSS('text-decoration-line', 'line-through');
    await expect(shown(changeCard(page, world.reorders.name), 'Same numbers, new order')).toBeVisible();
    await expect(changeCard(page, world.changesPincode.name).getByText('No field is cleared')).toBeVisible();
    // The amber edge (a 4 px inset shadow, beside the card's own drop shadow) belongs to the two cards that lose data, and to no other.
    const hasEdge = (card: Locator) => card.evaluate((element) => getComputedStyle(element).boxShadow.includes('inset'));
    expect(await hasEdge(clears)).toBe(true);
    expect(await hasEdge(empties)).toBe(true);
    expect(await hasEdge(changeCard(page, world.changesPincode.name))).toBe(false);
    expect(await hasEdge(changeCard(page, world.reorders.name))).toBe(false);
    // Below 768 px the changes are a stacked list, so the After column is never off screen; from 768 px they are the table, with nothing to scroll (SQR-583-59).
    await expectChangeLayout(page, clears, ['Will be cleared']);
    await expectChangeLayout(page, empties, ['All phone numbers will be removed']);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // The filter keeps the rows that clear a field or remove a number, says how many it shows, and unticking returns every row (ux-spec 0.58).
    const filter = lossFilter(page);
    await expect(filter).toBeEnabled();
    await filter.focus();
    await page.keyboard.press('Space');
    await expect(filter).toBeChecked();
    await expect(page.getByRole('status').filter({ hasText: 'Showing 2 of 4 rows.' })).toHaveCount(1);
    await expect(clears).toBeVisible();
    await expect(empties).toBeVisible();
    await expect(changeCard(page, world.changesPincode.name)).toHaveCount(0);
    await expect(changeCard(page, world.reorders.name)).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
    await page.keyboard.press('Space');
    await expect(filter).not.toBeChecked();
    await expect(changeCard(page, world.changesPincode.name)).toBeVisible();
    await expect(changeCard(page, world.reorders.name)).toBeVisible();

    // To restore: the column of what the deleted customer holds, the marker, the rates foot, and no filter.
    await page.getByRole('tab', { name: 'To restore 1' }).click();
    const back = changeCard(page, world.restored.name);
    await expect(back.getByText('Deleted customer, comes back')).toBeVisible();
    // The column of the table from 768 px, the label of the stacked list below it.
    if (isNarrow(page)) await expect(shown(back, 'Held for the deleted customer', true)).toBeVisible();
    else await expect(back.getByRole('columnheader', { name: 'Held for the deleted customer' })).toBeVisible();
    await expect(shown(back, 'Will be cleared')).toBeVisible();
    await expect(back.getByText(/^Comes back with the rates it had/)).toBeVisible();
    await expectChangeLayout(page, back, ['Will be cleared']);
    if (!isNarrow(page)) {
      // The narrowest region of the table is at 1024 px (710 px), and the restore card is the widest table (about 506 px): it must still have nothing to scroll there.
      const size = page.viewportSize();
      await page.setViewportSize({ width: 1024, height: size?.height ?? 768 });
      await expectChangeLayout(page, back, []);
      if (size !== null) await page.setViewportSize(size);
    }
    await expect(lossFilter(page)).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
    await page.getByRole('tab', { name: 'To add 2' }).click();

    // To add: the long name wraps and the page does not scroll sideways; a customer with no phone says "Not entered".
    if (isNarrow(page)) {
      await expect(tableNamed(page, 'Customers the file adds')).toBeHidden();
      const cards = cardsNamed(page, 'Customers the file adds');
      await expect(cards).toBeVisible();
      await expect(cards.getByText(LONG_NAME)).toBeVisible();
      await expect(cards.getByText('Excel row 2 · Direct')).toBeVisible();
      await expect(cards.getByText('Not entered')).toBeVisible();
    } else {
      await expect(cardsNamed(page, 'Customers the file adds')).toBeHidden();
      await expect(tableNamed(page, 'Customers the file adds').getByRole('row', { name: /EXPRVA/ })).toBeVisible();
    }
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // Problems: a missing Code and a missing Name, in the words of each width.
    await page.getByRole('tab', { name: 'Problems 2' }).click();
    if (isNarrow(page)) {
      await expect(tableNamed(page, 'Rows that are skipped, and why')).toBeHidden();
      const cards = cardsNamed(page, 'Rows that are skipped, and why');
      await expect(cards.getByText('No code')).toBeVisible();
      await expect(cards.getByText('No name')).toBeVisible();
      await expect(cards.getByText('Excel row 4')).toBeVisible();
    } else {
      await expect(cardsNamed(page, 'Rows that are skipped, and why')).toBeHidden();
      await expect(tableNamed(page, 'Rows that are skipped, and why').getByText('Empty').first()).toBeVisible();
    }
    await expect(page.getByText('Customer Code is empty.').locator('visible=true')).toBeVisible();
    await expect(page.getByText('Customer Name is empty.').locator('visible=true')).toBeVisible();
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // Warnings: a row with two warnings is two cards, or two table rows.
    await page.getByRole('tab', { name: 'Warnings 1' }).click();
    if (isNarrow(page)) {
      await expect(tableNamed(page, 'Rows that are imported with a warning')).toBeHidden();
      const cards = cardsNamed(page, 'Rows that are imported with a warning');
      await expect(cards.getByText('Excel row 3 · column Pincode')).toBeVisible();
      await expect(cards.getByText('Excel row 3 · column Country')).toBeVisible();
    } else {
      await expect(cardsNamed(page, 'Rows that are imported with a warning')).toBeHidden();
      await expect(tableNamed(page, 'Rows that are imported with a warning').getByRole('row')).toHaveCount(3);
    }
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // A file that changes a Pincode and a spelling and nothing else: the filter is shown, off, and says why (ux-spec 0.58).
    await page.getByRole('button', { name: 'Cancel import' }).click();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
    await chooseRows(page, [world.rows.changesPincode, world.rows.respells]);
    await expect(page.getByRole('tab', { name: 'To update 2' })).toHaveAttribute('aria-selected', 'true');
    await expect(lossFilter(page)).toBeDisabled();
    await expect(page.getByText('No row here clears or removes data.')).toBeVisible();
    await expect(lossFilter(page)).toHaveAccessibleDescription('No row here clears or removes data.');
    await expect(changeCard(page, world.respells.name).getByText('Short name spelling changes')).toBeVisible();
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
  });

  test('"Cancel import" returns to Choose with the file dropped, "The import was cancelled. Nothing was changed." and focus on "Choose file"', async ({ page }) => {
    await openImport(page);
    await chooseFileOfFour(page);
    // Two adds and two problem rows, and no row that clears or removes: the preview opens on Problems (AC-6).
    await expect(page.getByRole('tab', { name: 'Problems 2' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Cancel import' }).click();
    await expect(page.getByText('The import was cancelled. Nothing was changed.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
    await expect(previewButton(page)).toBeDisabled();

    // A file whose every row fails (no Customer Code, P01) has nothing to import (ux-spec 0.60 part 2): the summary says no other row is imported, Import 0 customers is off and says why, there is no tick box, and Cancel import is the way back.
    await chooseRows(page, [inventedRow({ shortName: '', name: 'Example Problem Alpha Ltd' }), inventedRow({ shortName: '', name: 'Example Problem Beta Ltd' }), inventedRow({ shortName: '', name: 'Example Problem Gamma Ltd' })]);
    await expect(page.getByText('No other row is imported.')).toBeVisible();
    const nothing = page.getByRole('button', { name: 'Import 0 customers' });
    await expect(nothing).toBeDisabled();
    await expect(nothing).toHaveAccessibleDescription('No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.');
    await expect(page.getByText('No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /I have checked/ })).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Cancel import' }).click();
    await expect(page.getByText('The import was cancelled. Nothing was changed.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
  });
});

test.describe('The confirm and the result (AQP-584 AC-3, AC-8; ux-spec 0.45)', () => {
  const importButton = (page: Page, customers: number): Locator => page.getByRole('button', { name: customers === 1 ? 'Import 1 customer' : `Import ${customers} customers` });
  const passwordBox = (page: Page): Locator => page.getByLabel('Your password', { exact: true });

  /** Two new customers with a Code and a name no other run has (the three screen sizes and the retries never meet). */
  const twoNewRows = (): { readonly rows: ReadonlyArray<InventedRow>; readonly codes: readonly [string, string] } => {
    const tag = randomBytes(3).toString('hex').toUpperCase();
    const codes: readonly [string, string] = [`EXCA${tag}`, `EXCB${tag}`];
    return { codes, rows: codes.map((code, index) => inventedRow({ shortName: code, name: `Example Confirm ${index === 0 ? 'Alpha' : 'Beta'} ${tag} Ltd`, mobile: '' })) };
  };

  test('a wrong password says so and saves nothing, the right one saves, and the result names what was added', async ({ page }) => {
    await openImport(page);
    const { rows, codes } = twoNewRows();
    await chooseRows(page, rows);
    // Nothing is cleared or removed, so there is no tick box and Import is on.
    await expect(page.getByText('I have checked')).toHaveCount(0);
    await expect(importButton(page, 2)).toBeEnabled();
    await importButton(page, 2).click();

    const dialog = page.getByRole('dialog', { name: 'Confirm the import with your password' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('This import adds 2, updates 0 and brings back 0 customers')).toBeVisible();
    await expect(page.getByText('Adds 2, updates 0, brings back 0, skips 0.')).toBeVisible();
    await expect(passwordBox(page)).toBeFocused();
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // An empty box sends nothing and says the password is needed (no attempt is counted). The message is not an alert (ux-spec 0.60 part 3): the box is invalid and described by it, and focus stays in the box.
    let sent = 0;
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/customers/import/confirm')) sent += 1;
    });
    await dialog.getByRole('button', { name: 'Import 2 customers' }).click();
    await expect(dialog.getByText('Enter your password.', { exact: true })).toBeVisible();
    await expect(passwordBox(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(passwordBox(page)).toHaveAccessibleDescription('Enter your password.');
    await expect(passwordBox(page)).toBeFocused();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    expect(sent).toBe(0);

    // A wrong password: the message under the box (described by it, not an alert), an empty box that has focus, and the dialog stays open.
    await passwordBox(page).fill(`${E2E_PASSWORD}-wrong`);
    await dialog.getByRole('button', { name: 'Import 2 customers' }).click();
    await expect(dialog.getByText('That password is not correct. Try again.', { exact: true })).toBeVisible();
    await expect(passwordBox(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(passwordBox(page)).toHaveAccessibleDescription('That password is not correct. Try again.');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await expect(passwordBox(page)).toHaveValue('');
    await expect(passwordBox(page)).toBeFocused();

    // Escape closes the dialog and focus returns to Import.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(importButton(page, 2)).toBeFocused();

    // The right password: the result.
    await importButton(page, 2).click();
    await passwordBox(page).fill(E2E_PASSWORD);
    await dialog.getByRole('button', { name: 'Import 2 customers' }).click();
    await expect(page.getByText('Import finished.')).toBeVisible();
    await expect(page.getByText('2 customers were saved: 2 added, 0 updated and 0 brought back.')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Result' })).toBeFocused();
    await expect(page.getByText('Customers added (2)')).toBeVisible();
    // The Added card draws each Short name twice, in the table (from 768 px) and in the phone card (below it); only the one the width shows counts, and exactly one of them is shown.
    for (const code of codes) await expect(page.getByText(code, { exact: true }).filter({ visible: true })).toHaveCount(1);
    await expect(page.getByText('Applied and previewed')).toBeVisible();
    // The password is nowhere in the page.
    expect(await page.content()).not.toContain(E2E_PASSWORD);
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Import another file' }).click();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
  });

  test('a preview that clears a field or removes a number holds Import off until the box is ticked', async ({ page }) => {
    await openImport(page);
    const world = await makeChangeWorld(page);
    await chooseRows(page, [world.rows.clearsEmail, world.rows.emptiesMobile]);
    const tick = page.getByRole('checkbox', { name: 'I have checked the 1 field and 2 phone numbers that will be cleared or removed.' });
    await expect(tick).toBeVisible();
    await expect(importButton(page, 2)).toBeDisabled();
    await expect(page.getByText('Tick the box to continue.')).toBeVisible();
    await expect(importButton(page, 2)).toHaveAccessibleDescription('Tick the box to continue.');
    await tick.check();
    await expect(importButton(page, 2)).toBeEnabled();
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);

    // The confirm answers that the preview is out of date (ux-spec 0.60 part 4): "Preview again" returns to the chosen file with focus on "Preview import", and nothing is read until that is pressed.
    await page.route('**/api/v1/customers/import/confirm', (route) => route.fulfill(problem(409, 'IMPORT_PREVIEW_CHANGED', 'The file or the data changed since the preview.')));
    // Counts the answers that are not 503: `pressPreview` presses again after a busy pool (503 EXPORT_BUSY), so counting every request could read 2 with nothing wrong (SQR-584-32).
    let previews = 0;
    page.on('response', (response) => {
      if (response.request().method() === 'POST' && new URL(response.url()).pathname === PREVIEW_PATH && response.status() !== 503) previews += 1;
    });
    await importButton(page, 2).click();
    await passwordBox(page).fill(E2E_PASSWORD);
    await page.getByRole('dialog', { name: 'Confirm the import with your password' }).getByRole('button', { name: 'Import 2 customers' }).click();
    await expect(page.getByText('This preview is out of date, so Import is not available.')).toBeVisible();
    await page.getByRole('button', { name: 'Preview again' }).click();
    await expect(previewButton(page)).toBeFocused();
    await expect(previewButton(page)).toBeEnabled();
    await expect(page.getByText('example-customers.xlsx').first()).toBeVisible();
    await expect(page.getByText('This preview is out of date, so Import is not available.')).toHaveCount(0);
    expect(previews).toBe(0);
    await pressPreview(page);
    await expect(tick).toBeVisible();
    expect(previews).toBe(1);

    // The confirm answers (through the test server) with a row whose action changed after the preview (ux-spec 0.60 part 1): the Skipped rows card holds the sentence of the pair, and "Rows skipped" is higher than previewed.
    // The audit words of the same case are asserted against the real database in tests/integration/masters/customer-import-confirm.test.ts (ADR-023 12.2.8).
    await page.unroute('**/api/v1/customers/import/confirm');
    const changed = { code: 'P11', column: 'Customer Code', was: 'problem', now: 'add' };
    await page.route('**/api/v1/customers/import/confirm', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          version: 2,
          replayed: false,
          previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
          fileName: 'example-customers.xlsx',
          previewed: { toAdd: 0, toUpdate: 2, restored: 0, noChange: 0, problemRows: 0, clearedFields: 1, removedNumbers: 2 },
          applied: { added: 0, updated: 1, restored: 0, noChange: 0, skipped: 1, clearedFields: 0, removedNumbers: 0, rowsWithWarnings: 0 },
          added: [],
          restored: [],
          skipped: [{ excelRow: 3, shortName: 'EXCHGD', name: 'Example Changed Ltd', reasons: [changed] }],
          warnings: [],
        }),
      }),
    );
    await tick.check();
    await importButton(page, 2).click();
    await passwordBox(page).fill(E2E_PASSWORD);
    await page.getByRole('dialog', { name: 'Confirm the import with your password' }).getByRole('button', { name: 'Import 2 customers' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Result' })).toBeFocused();
    const sentence = 'Changed after the preview: this row was to be skipped, and it would now be added. Preview the file again and import this row.';
    await expect(page.getByText(sentence, { exact: true }).filter({ visible: true })).toHaveCount(1);
    const compare = page.getByRole('region', { name: 'Applied and previewed' });
    await expect(compare.getByRole('row', { name: /Rows skipped/ })).toContainText('Higher');
    await expect(compare.getByRole('row', { name: /Fields cleared/ })).toContainText('Lower');
    expect(await horizontalOverflow(page)).toBe(0);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Import another file' }).click();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeFocused();
  });
});
