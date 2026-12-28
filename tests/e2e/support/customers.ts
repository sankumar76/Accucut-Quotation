import { randomBytes } from 'node:crypto';

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

import { PHONE_ONE_PER_ROW_MESSAGE, PHONES_LIMIT_MESSAGE } from '../../../src/lib/masters/customer-details';
import { shortNameOf } from '../../support/customer-short-name';

import { waitUntilHydrated } from './design-system';
import { DEVELOPMENT_URL } from './servers';

/**
 * What the Customers specs share (STORY-02.02): the words of SCR-12 written out, the list opened and the customer's page opened, the customers a test makes
 * for itself through the API, and the 503 for a read that fails. Each test works on customers it makes (an invented name with the screen size, the repeat,
 * the retry and a random part), so the three screen sizes and the retries never meet on one customer. No test here waits for a fixed time. The focus
 * recorder, the keyboard press and the 503 are the Treatment / Color specs' (`support/treatments.ts`): they are not about treatments.
 */

/** UX spec SCR-12 and ux-spec v0.22, written out. */
export const TITLE = 'Customers';
export const ADD = 'Add customer';
export const EDIT = 'Edit customer';
export const NEW_TITLE = 'New customer';
export const NOT_ENTERED = 'Not entered';
export const NOTHING_TO_SAVE = 'Nothing to save.';
export const LEAVE_TITLE = 'Leave without saving?';
/** The error summary that takes focus after a refused Add or Save (SQR-07); its links go to the fields. */
export const errorSummary = (page: Page): Locator => page.locator('#customer-error-summary');

/** After a refusal focus is on the summary, whose first line counts the things to fix; the link for a message then moves focus to its field (ux-spec SCR-27). */
export async function expectSummaryFocused(page: Page, count: number): Promise<void> {
  await expect(errorSummary(page)).toBeFocused();
  await expect(errorSummary(page)).toContainText(`${count} ${count === 1 ? 'thing needs' : 'things need'} fixing.`);
  await expect(errorSummary(page)).toHaveAttribute('role', 'alert');
}

/** The summary's link for a message, pressed: focus goes to the field the message is about. */
export async function followSummaryLink(page: Page, message: string, field: Locator): Promise<void> {
  await errorSummary(page).getByRole('link', { name: message }).click();
  await expect(field).toBeFocused();
}

/** The product's own sentence (ux-spec SCR-27), so the test cannot drift from it. */
export const PHONE_LIMIT = PHONES_LIMIT_MESSAGE;
/** SQR-04: one phone row is one number. */
export const PHONE_ONE_PER_ROW = PHONE_ONE_PER_ROW_MESSAGE;
export const NAME_REQUIRED = 'Enter the customer name.';
export const NAME_TAKEN = 'A customer with this name already exists.';
/** CR-01 item 6 (AQP-390): the short name's words, as the story gives them. */
export const SHORT_NAME_REQUIRED = 'Enter a short name.';
export const SHORT_NAME_TOO_LONG = 'Keep the short name under 10 characters.';
export const SHORT_NAME_TAKEN = 'A customer with this short name already exists.';
export const EMAIL_FORMAT = 'Enter an e-mail address like name@company.com.';
export const RATE_DECIMALS = 'Enter a number, 0 or more, with up to 2 decimals.';
export const LOAD_ERROR_TITLE = 'We could not load customers';
export const SAVED_BUT_NOT_SHOWN = 'The change was saved, but we could not show the list. Check your connection and try again.';
export const DIFFERS = 'Differs from default';
export const SAME = 'Same as default';
export const FAILED_WITH_FORM = 'Check your connection and try again. What you typed is still in the form.';
export const API = `${DEVELOPMENT_URL}/api/v1/customers`;
export const JSON_HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };

/** The first seed item (a rate per second) and the first percent item, as the migration inserts them. */
export const FIRST_RATE = { id: '00000000-0000-4000-8000-000400000001', name: 'Cutting-Rate-per-Sec' };
export const PERCENT_RATE = { id: '00000000-0000-4000-8000-000400000013', name: 'OH Profit %' };

/** A customer the test made: its name and ID. */
export interface MadeCustomer {
  readonly name: string;
  readonly id: string;
}

/** The row (table) or card (phone) of a customer: whichever of the two is shown. */
export function rowOf(page: Page, name: string): Locator {
  return page.locator('[data-item-id]:visible').filter({ hasText: name });
}

/** A customer name nobody else has: it carries the screen size, the repeat and the retry, plus a random part. */
export function newCustomerName(testInfo: TestInfo): string {
  return `E2E-customer-${testInfo.project.name}-r${testInfo.repeatEachIndex}-t${testInfo.retry}-${randomBytes(3).toString('hex')}`;
}

/** Makes a customer through the API, the way the screen does (every rate at the current default), and returns its name and ID. */
export async function makeCustomer(page: Page, name: string): Promise<MadeCustomer> {
  const response = await page.request.post(API, { headers: JSON_HEADERS, data: { name, shortName: shortNameOf(name) } });
  expect(response.status()).toBe(201);
  const body: unknown = await response.json();
  const id = typeof body === 'object' && body !== null && 'id' in body && typeof body.id === 'string' ? body.id : '';
  expect(id).not.toBe('');
  return { name, id };
}

/** Makes a customer with details and phone numbers through the API, so a page test starts from a customer that has them. */
export async function makeCustomerWith(page: Page, name: string, extra: Record<string, unknown>): Promise<MadeCustomer> {
  const response = await page.request.post(API, { headers: JSON_HEADERS, data: { name, shortName: shortNameOf(name), ...extra } });
  expect(response.status()).toBe(201);
  const body = (await response.json()) as { readonly id: string };
  return { name, id: body.id };
}

/**
 * The input of a phone number row, found by its accessible name: "Phone number 2" exactly (the "New" badge of a row not yet saved is hidden from the name, so a new row is "Phone number 2" too, and the
 * Remove button, "Remove phone number 2", is not a text box). Doing it by name is also the proof that every phone input has its visible label (SCR-27 Accessibility).
 */
export const phoneInput = (page: Page, position: number): Locator => page.getByRole('textbox', { name: `Phone number ${position}`, exact: true });

/** Sets rates of a customer through the API (decimal text by Process Master item ID), so a test starts from a customer whose rates differ. */
export async function setRates(page: Page, customer: MadeCustomer, rates: Readonly<Record<string, string>>): Promise<void> {
  const body = { rates: Object.entries(rates).map(([processItemId, value]) => ({ processItemId, value })) };
  const response = await page.request.patch(`${API}/${customer.id}`, { headers: JSON_HEADERS, data: body });
  expect(response.status()).toBe(200);
}

/** The Add customer link of the page header (CR-04: a link to the New customer page, not a dialog). An empty list shows a second one in its empty state, so the first is meant. */
export const addButton = (page: Page): Locator => page.getByRole('link', { name: ADD }).first();

/** Types a customer's name in the list's Search box, once the box is live. The list draws 50 customers at a time (DEF-248) and the database holds more, so a test that looks for a row searches for it first. */
export async function searchCustomers(page: Page, name: string): Promise<void> {
  await waitUntilHydrated(page, '#customer-search', 'onChange');
  await page.getByLabel('Search').fill(name);
}

/** Opens the list and waits for the Add customer link. With `find`, the list is searched for that customer. */
export async function openCustomers(page: Page, find?: string): Promise<void> {
  await page.goto('/masters/customers');
  await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  await expect(addButton(page)).toBeVisible();
  if (find !== undefined) await searchCustomers(page, find);
}

/** Opens the New customer page and waits for its form to be live (a press before React attaches the handler is a plain form post, DEF-011, DEF-205). */
export async function openNewCustomer(page: Page): Promise<void> {
  await page.goto('/masters/customers/new');
  await expect(page.getByRole('heading', { level: 1, name: NEW_TITLE })).toBeVisible();
  await waitUntilHydrated(page, 'main form', 'onSubmit');
}

/** Opens a customer's page, read-only, and waits for its heading, the Edit customer button (live) and its rates table. */
export async function openCustomer(page: Page, customer: MadeCustomer): Promise<void> {
  await page.goto(`/masters/customers/${customer.id}`);
  await expect(page.getByRole('heading', { level: 1, name: customer.name })).toBeVisible();
  await waitUntilHydrated(page, 'main button[data-action="edit-customer"]');
  await expect(page.getByRole('region', { name: `Rates for ${customer.name}, scrollable` })).toBeVisible();
}

/** Opens a customer's page in edit mode (`?edit=1`, the pencil of the list) and waits for the form to be live. */
export async function openCustomerForEdit(page: Page, customer: MadeCustomer): Promise<void> {
  await page.goto(`/masters/customers/${customer.id}?edit=1`);
  await expect(page.getByRole('heading', { level: 1, name: customer.name })).toBeVisible();
  await waitUntilHydrated(page, 'main form', 'onSubmit');
  await expect(page.getByRole('region', { name: `Rates for ${customer.name}, scrollable` })).toBeVisible();
}

/** The Save button of the edit page's sticky bar. */
export const saveButton = (page: Page): Locator => page.getByRole('button', { name: 'Save customer' });

/** The input of one rate on the customer's page: its accessible name holds the rate and the customer. */
export function rateInput(page: Page, customer: MadeCustomer, rate: { readonly name: string }): Locator {
  return page.getByLabel(`${rate.name} for ${customer.name}`, { exact: true });
}

/** The row of one rate in the rates table. */
export function rateRow(page: Page, rate: { readonly id: string }): Locator {
  return page.locator(`tr[data-rate-id="${rate.id}"]`);
}

/** Makes `GET /api/v1/customers` answer 503 from the moment `fail.value` is true, and lets every other call through. */
export async function failListWhen(page: Page, busy: { readonly status: number; readonly contentType: string; readonly body: string }): Promise<{ value: boolean }> {
  const fail = { value: false };
  await page.route('**/api/v1/customers', (route) => (route.request().method() === 'GET' && fail.value ? route.fulfill(busy) : route.continue()));
  return fail;
}

/** The Process Master items the migration seeds: every customer has a rate for at least these. Other specs add and delete items in the same database, so the count is not exactly this. */
export const SEED_RATE_COUNT = 15;

/**
 * Every rate of the customer's page is "Same as default": the table has at least the seeded items, and as many "Same as default" lines as rows, and none
 * says "Differs from default". The exact number is not asserted because the Process specs add and delete items in the same database while this one runs.
 */
export async function expectEveryRateSame(page: Page): Promise<void> {
  const rows = page.locator('tr[data-rate-id]');
  await expect
    .poll(async () => {
      const count = await rows.count();
      return count >= SEED_RATE_COUNT && (await page.getByText(SAME).count()) === count;
    })
    .toBe(true);
  await expect(page.getByText(DIFFERS)).toHaveCount(0);
}
