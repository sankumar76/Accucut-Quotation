import { expect, type Locator, type Page, type Request as PageRequest } from '@playwright/test';

import { shortNameOf } from '../support/customer-short-name';
import { defined } from '../support/defined';

import { expectNoAxeViolations, horizontalOverflow, isDesktopProject, openDrawer, ROW_TARGET, TOUCH_TARGET, waitUntilHydrated } from './support/design-system';
import {
  ADD,
  addButton,
  DIFFERS,
  EDIT,
  EMAIL_FORMAT,
  errorSummary,
  expectEveryRateSame,
  expectSummaryFocused,
  FAILED_WITH_FORM,
  FIRST_RATE,
  followSummaryLink,
  LEAVE_TITLE,
  makeCustomer,
  makeCustomerWith,
  type MadeCustomer,
  NAME_REQUIRED,
  NAME_TAKEN,
  NEW_TITLE,
  NOT_ENTERED,
  NOTHING_TO_SAVE,
  newCustomerName,
  openCustomer,
  openCustomerForEdit,
  openCustomers,
  openNewCustomer,
  PERCENT_RATE,
  phoneInput,
  PHONE_LIMIT,
  PHONE_ONE_PER_ROW,
  RATE_DECIMALS,
  rateInput,
  rateRow,
  rowOf,
  saveButton,
  setRates,
  SHORT_NAME_REQUIRED,
  SHORT_NAME_TAKEN,
  SHORT_NAME_TOO_LONG,
  TITLE,
} from './support/customers';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';
import { afterOneFrame, BUSY, pressWithKeyboard, recordFocus } from './support/treatments';

/**
 * CR-04 story 14.01 (AQP-597; STORY-02.02 T5, T7): SCR-12 "Customers" (the list) and SCR-27 (the customer page, read-only first, its edit mode, and the New customer
 * page that replaced the Add customer dialog), at 360x800, 768x1024 and 1366x768 on the development server, signed in as the E2E Admin. The mock-ups are the design
 * of record (DL-754): the cards, the words, the Edit customer button, the sticky save bar. No sideways scroll of the page (the rates table scrolls inside its own
 * container), axe 0 violations, targets of 44 px (36 px for the icon button of a table row), and every step works by keyboard.
 *
 * Each test works on customers it makes for itself through the API, so the three screen sizes and the retries never meet on one customer. Where focus goes
 * when a refusal names two controls is `customers-focus.spec.ts`; the table at eleven widths is `masters-table-actions.spec.ts`. The audit entry, the rows
 * written and the database are judged against PostgreSQL in `tests/integration/masters/`. The words are the UX spec's, written out in `support/customers.ts`.
 * The invented phone numbers are `+99 555 01nn`; no real customer value is in this file.
 */

test.use({ storageState: ADMIN_STATE });

/** A value that is not `current`, for a rate whose default is not known to the test. */
const otherThan = (current: string, ...choices: string[]): string => choices.find((choice) => Number(choice) !== Number(current)) ?? '1';

/** The longest name the form accepts: 100 characters in one unbroken run (DEF-031), the hyphens removed so a browser cannot break a line after one (QLT-10). */
const longNameOf = (name: string): string => name.replaceAll('-', '').padEnd(100, 'W');

/** A link of the side menu, at any width: the persistent menu at 1024 px and over, the drawer below it. */
async function chooseMenuLink(page: Page, projectName: string, href: string): Promise<void> {
  const menu = isDesktopProject(projectName) ? page.getByRole('navigation', { name: 'Main' }) : (await openDrawer(page)).getByRole('navigation', { name: 'Main' });
  await menu.locator(`a[href="${href}"]`).click();
}

async function defaultOf(page: Page, rate: { readonly id: string }): Promise<string> {
  const text = (await rateRow(page, rate).getByRole('cell').nth(0).innerText()).replace(/[^\d.]/g, '');
  return text === '' ? '0' : text;
}

/**
 * DEF-032 (kept): a save that fails (the server answers 503) puts focus on the notice and nowhere else, keeps what was typed, and the next accepted save
 * leaves the page read-only again with the notice.
 */
async function failASaveThenSaveAgain(page: Page, customer: MadeCustomer): Promise<void> {
  let failing = true;
  await page.route('**/api/v1/customers/*', (route) => (route.request().method() === 'PATCH' && failing ? route.fulfill(BUSY) : route.fallback()));
  await page.getByLabel('Address').fill('2 Invented Road');
  const save = saveButton(page);
  await save.focus();
  const focusLog = await recordFocus(page);
  await save.press('Enter');
  const failed = page.getByRole('alert').filter({ hasText: 'We could not save the changes.' });
  await expect(failed).toBeVisible();
  await expect(failed.getByText(FAILED_WITH_FORM)).toBeVisible();
  await expect(failed.locator('xpath=..')).toBeFocused();
  await afterOneFrame(page);
  expect(focusLog).toHaveLength(1);
  expect(focusLog[0]).toContain('We could not save the changes.');
  await expect(page.getByLabel('Address')).toHaveValue('2 Invented Road');

  failing = false;
  await pressWithKeyboard(save);
  await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
  await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
}

/** A GET of the customer's page with the RSC header that is not a prefetch: the refresh the page asks for after a Save (`router.refresh()`). */
function isPostSaveRefresh(request: PageRequest, customer: MadeCustomer): boolean {
  const headers = request.headers();
  return request.method() === 'GET' && new URL(request.url()).pathname === `/masters/customers/${customer.id}` && headers['rsc'] === '1' && headers['next-router-prefetch'] === undefined;
}

/**
 * Presses Save (by click unless `press` says otherwise) and returns once the refresh the page asks for after a Save has landed and been drawn (DEF-213). The page calls `router.refresh()` in the same tick as the notice, a GET of
 * the page with the RSC header (not a prefetch). A step that follows the notice at once (Edit, typing, Back, a reload) reaches the router while that refresh may still be in flight on a slow runner, which is not what the check
 * after it is about: the same Back check with no Save before it never failed, and this one failed about one run in five at the tablet width. The two frames let React draw what the refresh brought, as the SQR-31 check does.
 */
async function saveAndAwaitRefresh(page: Page, customer: MadeCustomer, press: (button: Locator) => Promise<void> = (button) => button.click()): Promise<void> {
  const refreshed = page.waitForResponse((response) => isPostSaveRefresh(response.request(), customer));
  await press(saveButton(page));
  await refreshed;
  await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
  await afterOneFrame(page);
  await afterOneFrame(page);
}

test.describe('the list (AC-1, AC-8; CR-04 AC-2)', () => {
  test('a customer is a row (a card on a phone) with its name as the one link, every phone number, an Edit pencil named for it and a Delete button; no sideways scroll, axe 0 violations, targets of 44 px', async ({ page }, testInfo) => {
    const { name, id } = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0101', '+99 555 0102', '+99 555 0103'] });
    await openCustomers(page, name);
    await expect(page.getByLabel('Search')).toBeVisible();
    const row = rowOf(page, name);
    await expect(row).toContainText(name);
    await expect(row.getByRole('link')).toHaveCount(1);
    await expect(row.getByRole('link', { name })).toHaveAttribute('href', `/masters/customers/${id}`);
    for (const number of ['+99 555 0101', '+99 555 0102', '+99 555 0103']) await expect(row).toContainText(number);
    await expect(row.getByRole('button', { name: `Edit ${name}` })).toBeVisible();
    const width = page.viewportSize()?.width ?? 0;
    if (width >= 768) {
      await expect(page.getByRole('region', { name: 'Customers, scrollable' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: 'Customer' })).toBeVisible();
      await expect(page.getByRole('columnheader', { name: 'E-mail' })).toBeVisible({ visible: width >= 1024 });
    } else {
      await expect(page.getByRole('list', { name: 'Customers' })).toBeVisible();
    }
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    expect((await addButton(page).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    expect((await page.getByLabel('Search').boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    const edit = await row.getByRole('button', { name: `Edit ${name}` }).boundingBox();
    expect(edit?.height ?? 0).toBeGreaterThanOrEqual(width >= 768 ? ROW_TARGET : TOUCH_TARGET);
  });

  test('a click on the row opens the customer read-only; the pencil opens it in edit mode; a double click that selects text opens nothing', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0104'] });
    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByRole('button', { name: `Edit ${customer.name}` }).click();
    await expect(saveButton(page)).toBeVisible();
    // `?edit=1` is an instruction to open the form: the page takes it off the address once it is open (ux-spec 0.51).
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));

    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByText('+99 555 0104').dblclick();
    await afterOneFrame(page);
    await expect(page).toHaveURL(/\/masters\/customers$/);

    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByText('+99 555 0104').click();
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
  });

  test('Delete on a row opens only its own dialog: the address stays the list and nothing else opens (SQR-09)', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByRole('button', { name: `Delete ${customer.name}` }).click();
    const dialog = page.getByRole('alertdialog', { name: `Delete ${customer.name}?` });
    await expect(dialog).toBeVisible();
    await afterOneFrame(page);
    await expect(page).toHaveURL(/\/masters\/customers$/);
    await expect(page.getByRole('alertdialog')).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Keep customer' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/masters\/customers$/);
  });

  test('the customer page on its way (SQR-08): after 300 ms the list is replaced by the Loading state with a hidden "Loading customer", then the page arrives', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page, customer.name);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route((url) => url.pathname === `/masters/customers/${customer.id}`, async (route) => {
      await held;
      await route.continue();
    });
    await rowOf(page, customer.name).getByRole('link', { name: customer.name }).click();
    const loading = page.locator('main [aria-busy="true"]');
    await expect(loading).toBeVisible();
    await expect(page.getByText('Loading customer', { exact: false })).toBeAttached();
    await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
    await expect(page.locator('#customer-search')).toHaveCount(0);
    release();
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: customer.name })).toBeVisible();
  });

  test('the name link is the way in by keyboard: Enter on it opens the customer', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByRole('link', { name: customer.name }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
  });

  test('a customer with only a Code and a Name says Not entered for each of the seven other details and in the phone numbers card (AC-1)', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomer(page, customer);
    for (const label of ['Customer type', 'Address', 'State', 'Pincode', 'Country', 'E-mail', 'GSTIN']) {
      await expect(page.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd'), label).toHaveText(NOT_ENTERED);
    }
    await expect(page.getByRole('heading', { name: 'Phone numbers (0)' })).toBeVisible();
    await expect(page.locator('[data-slot="card"]').filter({ has: page.getByRole('heading', { name: 'Phone numbers (0)' }) }).getByText(NOT_ENTERED)).toBeVisible();
  });

  test('a customer with no phone number says Not entered', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page, customer.name);
    await expect(rowOf(page, customer.name)).toContainText(NOT_ENTERED);
  });
});

test.describe('the list draws 50 customers at a time (DEF-248)', () => {
  test('the first 50 and "Show 50 more"; the search covers the whole list and starts again at 50; axe 0 violations and no sideways scroll', async ({ page }, testInfo) => {
    // 51 customers are made one after another before the list is read.
    test.slow();
    // A shared start makes these 51 the ones a search finds, whatever else the database holds. The numbers are zero-padded so that the list's order by name is the order they are made in.
    const start = newCustomerName(testInfo);
    const names = Array.from({ length: 51 }, (_, index) => `${start}-${String(index + 1).padStart(2, '0')}`);
    for (const name of names) await makeCustomer(page, name);
    const last = names[50] ?? '';

    await openCustomers(page, start);
    const rows = page.locator('[data-item-id]:visible');
    await expect(rows).toHaveCount(50);
    await expect(page.getByText('Showing 50 of 51 customers.')).toBeVisible();
    await expect(rowOf(page, last)).toHaveCount(0);
    const more = page.getByRole('button', { name: 'Show 1 more customer' });
    expect((await more.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await more.click();
    await expect(rows).toHaveCount(51);
    await expect(rowOf(page, last)).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: '1 more customer shown' })).toBeAttached();
    await expect(more).toHaveCount(0);
    // The button went with the last page: focus is on the line that counts the customers, not lost to the top of the page (WCAG 2.4.3).
    await expect(page.getByText('Showing 51 of 51 customers.')).toBeFocused();

    // A customer past the first 50 is found by the search, and clearing back to the shared start draws 50 again.
    await page.getByLabel('Search').fill(last);
    await expect(rows).toHaveCount(1);
    await expect(rowOf(page, last)).toBeVisible();
    await page.getByLabel('Search').fill(start);
    await expect(rows).toHaveCount(50);
  });
});

test.describe('the New customer page (CR-04 AC-1, AC-5, AC-6)', () => {
  test('by keyboard: Add customer opens the page; a Short name, a Customer name and two phone numbers are saved, the page goes to the customer read-only with the notice, and the list shows both', async ({ page }, testInfo) => {
    const name = newCustomerName(testInfo);
    await openCustomers(page);
    await addButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/masters\/customers\/new$/);
    await expect(page.getByRole('heading', { level: 1, name: NEW_TITLE })).toBeVisible();
    await waitUntilHydrated(page, 'main form', 'onSubmit');
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await page.getByLabel('Short name').fill(`  ${shortNameOf(name)}  `);
    await page.getByLabel('Customer name').fill(`  ${name}  `);
    await expect(page.getByText('No phone numbers yet.')).toBeVisible();
    await page.getByRole('button', { name: 'Add phone number' }).click();
    await phoneInput(page, 1).fill('+99 555 0111');
    await page.getByRole('button', { name: 'Add phone number' }).click();
    await phoneInput(page, 2).fill('+99 555 0112');
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page).toHaveURL(/\/masters\/customers\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: `${name} was added.` })).toBeVisible();
    // Focus is on the notice that says it worked (SQR-17).
    await expect(page.getByRole('status').filter({ hasText: `${name} was added.` }).locator('xpath=..')).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Phone numbers (2)' })).toBeVisible();

    await openCustomers(page, name);
    await expect(rowOf(page, name)).toContainText('+99 555 0111');
    await expect(rowOf(page, name)).toContainText('+99 555 0112');
  });

  test('refuses an empty name and short name, a short name that is too long or taken, a bad e-mail and a name that is taken, in words under the field, with focus on the first and nothing stored', async ({ page }, testInfo) => {
    const { name: existing } = await makeCustomer(page, newCustomerName(testInfo));
    await openNewCustomer(page);
    const submit = page.getByRole('button', { name: ADD });

    await pressWithKeyboard(submit);
    await expect(page.getByText(NAME_REQUIRED).first()).toBeVisible();
    await expect(page.getByText(SHORT_NAME_REQUIRED).first()).toBeVisible();
    await expectSummaryFocused(page, 2);
    await followSummaryLink(page, SHORT_NAME_REQUIRED, page.getByLabel('Short name'));

    await page.getByLabel('Customer name').fill('E2E-never-stored');
    await page.getByLabel('Short name').fill('S'.repeat(11));
    await pressWithKeyboard(submit);
    await expect(page.getByText(SHORT_NAME_TOO_LONG).first()).toBeVisible();
    await page.getByLabel('Short name').fill(shortNameOf(existing).toUpperCase());
    await pressWithKeyboard(submit);
    await expect(page.getByText(SHORT_NAME_TAKEN).first()).toBeVisible();
    await expectSummaryFocused(page, 1);
    await followSummaryLink(page, SHORT_NAME_TAKEN, page.getByLabel('Short name'));
    await expect(page.getByText(existing)).toHaveCount(0);

    await page.getByLabel('Short name').fill(shortNameOf('E2E-never-stored'));
    await page.getByLabel('E-mail').fill('not-an-address');
    await pressWithKeyboard(submit);
    await expect(page.getByText(EMAIL_FORMAT).first()).toBeVisible();
    await expectSummaryFocused(page, 1);
    await followSummaryLink(page, EMAIL_FORMAT, page.getByLabel('E-mail'));

    await page.getByLabel('E-mail').fill('buying@invented.example.test');
    await page.getByLabel('Customer name').fill(existing.toUpperCase());
    await pressWithKeyboard(submit);
    await expect(page.getByText(NAME_TAKEN).first()).toBeVisible();
    await expectSummaryFocused(page, 1);
    await followSummaryLink(page, NAME_TAKEN, page.getByLabel('Customer name'));

    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/masters\/customers$/);
    await openCustomers(page, 'E2E-never-stored');
    await expect(rowOf(page, 'E2E-never-stored')).toHaveCount(0);
  });

  test('a warning (an odd GSTIN) is shown beside the field and never blocks the add', async ({ page }, testInfo) => {
    const name = newCustomerName(testInfo);
    await openNewCustomer(page);
    await page.getByLabel('Short name').fill(shortNameOf(name));
    await page.getByLabel('Customer name').fill(name);
    await page.getByLabel('GSTIN').fill('NOT-A-GSTIN');
    await page.getByLabel('GSTIN').blur();
    await expect(page.locator('#customer-gstin-warning')).toBeVisible();
    await page.getByRole('button', { name: ADD }).click();
    await expect(page).toHaveURL(/\/masters\/customers\/[0-9a-f-]{36}$/);
  });

  // ux-spec 0.49: a press with the mouse on Add customer, while a field with a format message to show still has focus, must not lose the click. The delay is the time between pressing and releasing the mouse;
  // without it the test never meets the fault (the message moved the button between the two).
  test('a mouse press on Add customer, with a malformed e-mail still in focus, is not lost: the page refuses with the summary and stays open; with a valid e-mail and an odd GSTIN the same press adds', async ({ page }, testInfo) => {
    const name = newCustomerName(testInfo);
    await openNewCustomer(page);
    await expect(page.getByText('Not saved yet.')).toBeVisible();
    await page.getByLabel('Short name').fill(shortNameOf(name));
    await page.getByLabel('Customer name').fill(name);
    await page.getByLabel('E-mail').fill('not-an-address');
    await page.getByRole('button', { name: ADD }).click({ delay: 150 });
    await expect(page.getByText('1 thing needs fixing.')).toBeVisible();
    await expect(page).toHaveURL(/\/masters\/customers\/new$/);

    await page.getByLabel('E-mail').fill('buying@invented.example.test');
    await page.getByLabel('GSTIN').fill('NOT-A-GSTIN');
    await page.getByRole('button', { name: ADD }).click({ delay: 150 });
    await expect(page).toHaveURL(/\/masters\/customers\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  });
});

test.describe('the "was added" notice shows once (SQR-32, ux-spec 0.52)', () => {
  test('it shows on the arrival after the Add and holds focus; after the side menu and Back, and after Forward and Back again, the page is plain and read-only with no notice and focus on the title', async ({ page }, testInfo) => {
    const name = newCustomerName(testInfo);
    await openNewCustomer(page);
    await page.getByLabel('Short name').fill(shortNameOf(name));
    await page.getByLabel('Customer name').fill(name);
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    const added = page.getByRole('status').filter({ hasText: `${name} was added.` });
    await expect(added).toBeVisible();
    await expect(added.locator('xpath=..')).toBeFocused();
    const plainAddress = /\/masters\/customers\/[0-9a-f-]{36}$/;
    await expect(page).toHaveURL(plainAddress);

    const readOnlyWithNoNotice = async (): Promise<void> => {
      await expect(page).toHaveURL(plainAddress);
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
      await expect(page.getByText('was added')).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
    };

    await chooseMenuLink(page, testInfo.project.name, '/masters/process');
    await expect(page).toHaveURL(/\/masters\/process/);
    await page.goBack();
    await readOnlyWithNoNotice();

    await page.goForward();
    await expect(page).toHaveURL(/\/masters\/process/);
    await page.goBack();
    await readOnlyWithNoNotice();
  });
});

test.describe('the rates card on the New customer page (DL-754)', () => {
  test('starts at the defaults, refuses a bad rate under it, and saves one rate typed to another value with the add while every other rate stays at the default', async ({ page }, testInfo) => {
    const name = newCustomerName(testInfo);
    const fresh = { name, id: 'new' };
    await openNewCustomer(page);
    await expect(page.getByRole('heading', { name: 'Rates for this customer' })).toBeVisible();
    await expect(page.getByText('Percent rates are typed as plain numbers: 12 means 12%, 12.5 means 12.5%')).toBeVisible();
    await expectEveryRateSame(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await page.getByLabel('Short name').fill(shortNameOf(name));
    await page.getByLabel('Customer name').fill(name);
    const first = rateInput(page, fresh, FIRST_RATE);
    const typed = otherThan(await first.inputValue(), '8.5', '7.5');
    await first.fill('1.234');
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page.getByText(RATE_DECIMALS).first()).toBeVisible();
    await expectSummaryFocused(page, 1);
    await followSummaryLink(page, RATE_DECIMALS, first);
    await expect(page).toHaveURL(/\/masters\/customers\/new$/);

    await first.fill(typed);
    await expect(rateRow(page, FIRST_RATE).getByText(DIFFERS)).toBeVisible();
    await expect(page.getByText(DIFFERS)).toHaveCount(1);
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page).toHaveURL(/\/masters\/customers\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(rateRow(page, FIRST_RATE).getByText(DIFFERS)).toBeVisible();
    await expect(page.getByText(DIFFERS)).toHaveCount(1);
    await expect(page.getByRole('status').filter({ hasText: `${name} was added. 1 rate differs from the defaults. The change is in the audit log.` })).toBeVisible();
  });

  test('the notice after an add counts the rates that differ: none, one and two (a rate typed equal to its default is not one) (SQR-06)', async ({ page }, testInfo) => {
    const none = newCustomerName(testInfo);
    await openNewCustomer(page);
    await page.getByLabel('Short name').fill(shortNameOf(none));
    await page.getByLabel('Customer name').fill(none);
    const first = rateInput(page, { name: none, id: 'new' }, FIRST_RATE);
    // The same number, written with two decimals: typed, and equal to its default.
    await first.fill(Number(await first.inputValue()).toFixed(2));
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page.getByRole('status').filter({ hasText: `${none} was added. Every rate starts at the current default. The change is in the audit log.` })).toBeVisible();

    const two = newCustomerName(testInfo);
    await openNewCustomer(page);
    await page.getByLabel('Short name').fill(shortNameOf(two));
    await page.getByLabel('Customer name').fill(two);
    const fresh = { name: two, id: 'new' };
    await rateInput(page, fresh, FIRST_RATE).fill(otherThan(await rateInput(page, fresh, FIRST_RATE).inputValue(), '8.5', '7.5'));
    await rateInput(page, fresh, PERCENT_RATE).fill(otherThan(await rateInput(page, fresh, PERCENT_RATE).inputValue(), '12', '13'));
    await pressWithKeyboard(page.getByRole('button', { name: ADD }));
    await expect(page.getByRole('status').filter({ hasText: `${two} was added. 2 rates differ from the defaults. The change is in the audit log.` })).toBeVisible();
  });
});

test.describe('the action bar never covers the focused field (CR-04 AC-10, WCAG 2.4.11)', () => {
  test('at 360 px a field below the fold, reached by Tab, ends above the sticky bar (edit mode and the New customer page)', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    for (const open of [() => openCustomerForEdit(page, customer), () => openNewCustomer(page)]) {
      await open();
      const lastRate = page.locator('tr[data-rate-id] input').last();
      const bar = page.getByRole('region', { name: 'Customer actions' });
      await expect(bar).toHaveAttribute('data-sticky-bar', 'bottom');
      // Tab from the first control until the last rate input has focus: a keyboard user's own way down the page.
      await page.getByLabel('Short name').focus();
      for (let presses = 0; presses < 80 && !(await lastRate.evaluate((element) => element === document.activeElement)); presses += 1) await page.keyboard.press('Tab');
      await expect(lastRate).toBeFocused();
      const field = defined(await lastRate.boundingBox());
      const barBox = defined(await bar.boundingBox());
      expect(field.y + field.height, 'the focused field ends above the top of the bar').toBeLessThanOrEqual(barBox.y + 1);
    }
  });
});

test.describe('the customer page, read-only (CR-04 AC-4)', () => {
  test('shows the three cards, "Not entered" for what is not given, the numbers in order; no sideways scroll, axe 0 violations', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), {
      customerType: 'Dealer',
      state: 'Invented State',
      pincode: '999001',
      country: 'India',
      phones: ['+99 555 0121', '+99 555 0122'],
    });
    await openCustomer(page, customer);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: TITLE })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Customer details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Phone numbers (2)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Rates for this customer' })).toBeVisible();
    await expect(page.getByText('Dealer')).toBeVisible();
    await expect(page.getByText('+99 555 0121')).toBeVisible();
    await expect(page.getByText('+99 555 0122')).toBeVisible();
    // Every detail that is not given says so in words, each one checked on its own (AC-1): a customer type, state, pincode and country were given above, the rest were not.
    for (const label of ['Address', 'E-mail', 'GSTIN']) {
      await expect(page.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd'), label).toHaveText(NOT_ENTERED);
    }
    await expectEveryRateSame(page);
    await expect(page.getByLabel('Customer name')).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    expect((await page.getByRole('button', { name: EDIT }).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
  });

  test('a customer with no rate of its own says every rate is at the default; one with a rate of its own does not', async ({ page }, testInfo) => {
    const plain = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomer(page, plain);
    await expect(page.getByText('Every rate is at the current default').first()).toBeVisible();
    await expect(page.getByText('All default')).toBeVisible();

    const own = await makeCustomer(page, newCustomerName(testInfo));
    await setRates(page, own, { [FIRST_RATE.id]: '9.5' });
    await openCustomer(page, own);
    await expect(page.getByText('Every rate is at the current default')).toHaveCount(0);
    await expect(page.getByText(DIFFERS)).toHaveCount(1);
  });

  test('the longest name wraps in the title (DEF-031): no sideways scroll, read-only or in edit mode', async ({ page }, testInfo) => {
    const longCustomer = await makeCustomer(page, longNameOf(newCustomerName(testInfo)));
    await openCustomer(page, longCustomer);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await openCustomerForEdit(page, longCustomer);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('the edit mode (CR-04 AC-3, AC-5)', () => {
  test('Edit customer turns the page into a form with the nine details, the phone list and the rates; targets of 44 px; axe 0 violations', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0131'] });
    await openCustomer(page, customer);
    await pressWithKeyboard(page.getByRole('button', { name: EDIT }));
    await expect(saveButton(page)).toBeVisible();
    await expect(page.getByText('Editing')).toBeVisible();
    for (const label of ['Short name', 'Customer name', 'Customer type', 'Address', 'State', 'Pincode', 'Country', 'E-mail', 'GSTIN', 'Phone number 1']) {
      await expect(page.getByLabel(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByLabel('Short name', { exact: true })).toHaveValue(shortNameOf(customer.name));
    await expectEveryRateSame(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    for (const control of [saveButton(page), page.getByRole('button', { name: 'Reset to defaults' }), rateInput(page, customer, FIRST_RATE), phoneInput(page, 1)]) {
      expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }
  });

  test('a rate, details and a phone number are changed and saved by keyboard; the page is read-only again with the notice, it survives a reload, and a save with nothing changed sends nothing', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0141'] });
    await openCustomerForEdit(page, customer);
    const typed = otherThan(await defaultOf(page, FIRST_RATE), '8.5', '7.5');
    const typedPercent = otherThan(await defaultOf(page, PERCENT_RATE), '12', '13');
    await rateInput(page, customer, FIRST_RATE).fill(typed);
    await expect(rateRow(page, FIRST_RATE).getByText(DIFFERS)).toBeVisible();
    await rateInput(page, customer, PERCENT_RATE).fill(typedPercent);
    await phoneInput(page, 1).fill('+99 555 0142');
    await page.getByLabel('Address').fill('1 Invented Road');
    await page.getByLabel('Customer type').fill('Dealer');
    // The page was opened with `?edit=1`, so the router's own address keeps it after the page took it off the address bar (SQR-29). The refresh of the Save has landed before the reload here, and the address must still be plain
    // then: were it written back with `?edit=1`, the reload below would open the form, where a number is an input's value and no text. Two runs in CI lost the text after this reload (49449433855, 49449707235; AQP-582).
    await saveAndAwaitRefresh(page, customer, pressWithKeyboard);
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
    await expect(page.getByText('+99 555 0142')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
    expect(page.url()).not.toContain('edit=1');

    await page.reload();
    await expect(page.getByText('+99 555 0142')).toBeVisible();
    await expect(page.getByText('1 Invented Road')).toBeVisible();
    await expect(page.getByText(DIFFERS)).toHaveCount(2);

    await openCustomerForEdit(page, customer);
    let patches = 0;
    await page.route('**/api/v1/customers/*', (route) => {
      if (route.request().method() === 'PATCH') patches += 1;
      return route.continue();
    });
    await saveButton(page).click();
    await expect(page.getByText(NOTHING_TO_SAVE)).toBeVisible();
    expect(patches).toBe(0);

    await failASaveThenSaveAgain(page, customer);

    // The same Save and reload with the refresh of the Save still in flight (the shape of the two CI failures: the reload came before the refresh landed). The refresh is held at the browser, the notice shows, and the reload comes
    // while the router waits for it. The page was opened with `?edit=1` again, and the reloaded page must still be the read-only page with what was saved. This fails if the saved address is not what the server sends after the reload,
    // if the reload opens the form, or if the page does not come back at all; the held request is let go in the end.
    await openCustomerForEdit(page, customer);
    await page.getByLabel('Address').fill('3 Invented Road');
    let holding = false;
    let letThrough: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      letThrough = resolve;
    });
    let heldNow: () => void = () => undefined;
    const refreshHeld = new Promise<void>((resolve) => {
      heldNow = resolve;
    });
    await page.route((url) => url.pathname === `/masters/customers/${customer.id}`, async (route) => {
      if (!holding || !isPostSaveRefresh(route.request(), customer)) return route.fallback();
      holding = false;
      heldNow();
      await released;
      // The reload abandons the held request: there is nothing left to continue, and that is expected.
      await route.continue().catch(() => undefined);
    });
    try {
      holding = true;
      await pressWithKeyboard(saveButton(page));
      await refreshHeld;
      await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
      await page.reload();
      await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
      await expect(saveButton(page)).toHaveCount(0);
      await expect(page.getByText('3 Invented Road')).toBeVisible();
      expect(page.url()).not.toContain('edit=1');
    } finally {
      letThrough();
    }
  });

  test('a phone number is removed with Undo before the save and is gone after it; at 10 numbers Add phone number is disabled and says why', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0151', '+99 555 0152'] });
    await openCustomerForEdit(page, customer);
    await page.getByRole('button', { name: 'Remove phone number 1', exact: true }).click();
    await expect(page.getByText('Phone number 1, +99 555 0151, will be removed when you save.')).toBeVisible();
    await page.getByRole('button', { name: 'Undo removing phone number 1', exact: true }).click();
    await expect(phoneInput(page, 1)).toHaveValue('+99 555 0151');
    await page.getByRole('button', { name: 'Remove phone number 1', exact: true }).click();
    await saveButton(page).click();
    await expect(page.getByRole('heading', { name: 'Phone numbers (1)' })).toBeVisible();
    await expect(page.getByText('+99 555 0151')).toHaveCount(0);
    await expect(page.getByText('+99 555 0152')).toBeVisible();

    await openCustomerForEdit(page, customer);
    for (let index = 2; index <= 10; index += 1) {
      await page.getByRole('button', { name: 'Add phone number' }).click();
      await phoneInput(page, index).fill(`+99 555 01${60 + index}`);
    }
    await expect(page.getByRole('button', { name: 'Add phone number' })).toBeDisabled();
    await expect(page.getByText(PHONE_LIMIT).first()).toBeVisible();
    // The reason is the button's description, and the button is not marked disabled twice (SQR-13).
    await expect(page.getByRole('button', { name: 'Add phone number' })).toHaveAccessibleDescription(PHONE_LIMIT);
    await expect(page.getByRole('button', { name: 'Add phone number' })).not.toHaveAttribute('aria-disabled', /.*/);

    // Removing a saved number and adding another leaves ten numbers and one removed row: its Undo would make eleven, so it is disabled and says why.
    await page.getByRole('button', { name: 'Remove phone number 1', exact: true }).click();
    await page.getByRole('button', { name: 'Add phone number' }).click();
    await expect(page.getByRole('button', { name: 'Undo removing phone number 1', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Undo removing phone number 1', exact: true })).toHaveAccessibleDescription(PHONE_LIMIT);
  });

  test('a phone row holding two numbers is refused as typed (SQR-04): a message under the row on blur, the summary and Save blocked, nothing split or cut', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0151'] });
    await openCustomerForEdit(page, customer);
    await page.getByRole('button', { name: 'Add phone number' }).click();
    const second = phoneInput(page, 2);
    const typed = '+99 555 0152, +99 555 0153';
    await second.fill(typed);
    await second.press('Tab');
    await expect(page.getByText(PHONE_ONE_PER_ROW).first()).toBeVisible();
    await expect(second).toHaveValue(typed);

    await saveButton(page).click();
    await expectSummaryFocused(page, 1);
    await followSummaryLink(page, PHONE_ONE_PER_ROW, second);
    await expect(second).toHaveValue(typed);
    await expect(page.getByRole('status').filter({ hasText: 'was saved.' })).toHaveCount(0);

    await second.fill('+99 555 0152');
    // Fixing the only message takes the summary away; the page has settled before the press.
    await expect(errorSummary(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Add phone number' }).click();
    await expect(phoneInput(page, 3)).toBeVisible();
    await phoneInput(page, 3).fill('+99 555 0153');
    await saveButton(page).click();
    await expect(page.getByRole('heading', { name: 'Phone numbers (3)' })).toBeVisible();
  });

  test('changing the Short name asks first; keeping the form changes nothing, confirming saves it', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomerForEdit(page, customer);
    const was = shortNameOf(customer.name);
    await page.getByLabel('Short name', { exact: true }).fill('NEWCODE9');
    await saveButton(page).click();
    const dialog = page.getByRole('alertdialog', { name: `Change the short name from ${was} to NEWCODE9?` });
    await expect(dialog).toBeVisible();
    await expectNoAxeViolations(page);
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel('Short name', { exact: true })).toHaveValue('NEWCODE9');
    await saveButton(page).click();
    await dialog.getByRole('button', { name: 'Change short name' }).click();
    await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
    await expect(page.getByText('NEWCODE9').first()).toBeVisible();
  });

  test('Cancel with nothing typed goes back to read-only; with something typed it asks "Leave without saving?"', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomerForEdit(page, customer);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();

    await page.getByRole('button', { name: EDIT }).click();
    await page.getByLabel('Address').fill('Typed and not saved');
    await page.getByRole('button', { name: 'Cancel' }).click();
    const dialog = page.getByRole('alertdialog', { name: LEAVE_TITLE });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByLabel('Address')).toHaveValue('Typed and not saved');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await dialog.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
    await expect(page.getByText('Typed and not saved')).toHaveCount(0);
  });

  test('leaving by the side menu or by Back with something typed asks "Leave without saving?" too; Keep editing keeps what was typed (AC-5)', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomers(page);
    await openCustomerForEdit(page, customer);
    await page.getByLabel('Address').fill('Typed and not saved');
    const dialog = page.getByRole('alertdialog', { name: LEAVE_TITLE });
    const here = page.url();

    const menu = isDesktopProject(testInfo.project.name) ? page.getByRole('navigation', { name: 'Main' }) : (await openDrawer(page)).getByRole('navigation', { name: 'Main' });
    await menu.locator('a[href="/masters/process"]').click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    expect(page.url()).toBe(here);
    await expect(page.getByLabel('Address')).toHaveValue('Typed and not saved');

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByLabel('Address')).toHaveValue('Typed and not saved');

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).toHaveURL(/\/masters\/customers$/);
  });

  /** The customer opened by the pencil of its row, as a person does: the router pushes the entry, with `?edit=1` on it. */
  async function openByPencil(page: Page, customer: MadeCustomer): Promise<void> {
    await openCustomers(page, customer.name);
    await rowOf(page, customer.name).getByRole('button', { name: `Edit ${customer.name}` }).click();
    await waitUntilHydrated(page, 'main form', 'onSubmit');
    await expect(saveButton(page)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
  }

  test('SQR-29: the form opened by the pencil leaves the plain address; a reload of the open form shows the page read-only; the pencil opens the form again each time it is used', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0105'] });
    await openByPencil(page, customer);
    await page.reload();
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
    await expect(saveButton(page)).toHaveCount(0);
    await expect(page.getByText('+99 555 0105')).toBeVisible();

    await openByPencil(page, customer);
    await expect(phoneInput(page, 1)).toHaveValue('+99 555 0105');
  });

  test('SQR-29: after a Save, Edit again, typing and Back asks "Leave without saving?"; Keep editing keeps the text and the address has no ?edit=1; leaving goes to the list', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openByPencil(page, customer);
    await page.getByLabel('Address').fill('First address');
    await saveAndAwaitRefresh(page, customer);
    await page.getByRole('button', { name: EDIT }).click();
    await page.getByLabel('Address').fill('Second address, typed and not saved');
    const dialog = page.getByRole('alertdialog', { name: LEAVE_TITLE });

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByLabel('Address')).toHaveValue('Second address, typed and not saved');
    expect(page.url()).not.toContain('edit=1');

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).toHaveURL(/\/masters\/customers$/);

    // DEF-213, the same steps with the refresh of the Save still in flight: the request is held at the browser until the end, so Edit, the typing and Back all come while the router waits for it. Back must still ask,
    // and Keep editing must still give back what was typed, then and after the refresh is let through. Only the first RSC GET of the page after `holding` is set is held; every other request goes on.
    await openByPencil(page, customer);
    await page.getByLabel('Address').fill('Third address');
    let holding = false;
    let letThrough: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      letThrough = resolve;
    });
    let heldNow: () => void = () => undefined;
    const refreshHeld = new Promise<void>((resolve) => {
      heldNow = resolve;
    });
    await page.route((url) => url.pathname === `/masters/customers/${customer.id}`, async (route) => {
      if (!holding || !isPostSaveRefresh(route.request(), customer)) return route.fallback();
      holding = false;
      heldNow();
      await released;
      // A refresh the router dropped when Back came is gone from the page, and there is nothing left to continue: that answer is expected, not a failure of the check.
      await route.continue().catch(() => undefined);
    });
    const typed = 'Fourth address, typed while the refresh is held';
    try {
      holding = true;
      await saveButton(page).click();
      await refreshHeld;
      await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
      await page.getByRole('button', { name: EDIT }).click();
      await page.getByLabel('Address').fill(typed);
      await page.goBack();
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Keep editing' }).click();
      await expect(page.getByLabel('Address')).toHaveValue(typed);
    } finally {
      letThrough();
    }
    await afterOneFrame(page);
    await afterOneFrame(page);
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel('Address')).toHaveValue(typed);
    expect(page.url()).not.toContain('edit=1');
  });

  test('SQR-29: after a Save, the side menu and then Back open the customer read-only, with no ?edit=1', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openByPencil(page, customer);
    await page.getByLabel('Address').fill('Saved address');
    await saveAndAwaitRefresh(page, customer);

    const menu = isDesktopProject(testInfo.project.name) ? page.getByRole('navigation', { name: 'Main' }) : (await openDrawer(page)).getByRole('navigation', { name: 'Main' });
    await menu.locator('a[href="/masters/process"]').click();
    await expect(page).toHaveURL(/\/masters\/process/);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
    await expect(page.getByText('Saved address')).toBeVisible();
  });

  test('SQR-31: after a Save, once the refresh has landed, the address is still plain, the guard\'s entry still carries its mark, and a reload shows the page read-only', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0106'] });
    await openByPencil(page, customer);
    await page.getByLabel('Address').fill('Refresh address');
    await saveAndAwaitRefresh(page, customer);
    await expect(page).toHaveURL(new RegExp(`/masters/customers/${customer.id}$`));
    // The mark the leave guard puts in the state of its own entry (`GUARD_MARK`, lib/estimates/leave-entry-mark.ts).
    expect(await page.evaluate(() => typeof history.state === 'object' && history.state !== null && typeof Reflect.get(history.state, 'leaveGuardEntryAbove') === 'string')).toBe(true);

    await page.reload();
    await expect(page.getByRole('button', { name: EDIT })).toBeVisible();
    await expect(saveButton(page)).toHaveCount(0);
    await expect(page.getByText('Refresh address')).toBeVisible();
  });

  test('SQR-34: leaving a dirty form through the menu drawer and choosing "Leave without saving" puts focus on the new page\'s title, not on the menu button (QLT-02)', async ({ page }, testInfo) => {
    test.skip(isDesktopProject(testInfo.project.name), 'the menu is a drawer below 1024 px; the side menu is not');
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openByPencil(page, customer);
    await page.getByLabel('Address').fill('Typed and not saved');
    const drawer = await openDrawer(page);
    await drawer.getByRole('navigation', { name: 'Main' }).locator('a[href="/masters/process"]').click();
    const dialog = page.getByRole('alertdialog', { name: LEAVE_TITLE });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).toHaveURL(/\/masters\/process/);
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Open menu' })).not.toBeFocused();
  });

  test('a rate with three decimals and a percent rate with three decimals are each refused under their own rate, in words, with focus on the first control with a message; accepted values save', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomerForEdit(page, customer);
    await rateInput(page, customer, FIRST_RATE).fill('1.234');
    await rateInput(page, customer, PERCENT_RATE).fill('11.555');
    await page.getByLabel('E-mail', { exact: true }).fill('not-an-address');
    await saveButton(page).click();
    await expect(rateRow(page, FIRST_RATE).getByText(RATE_DECIMALS)).toBeVisible();
    await expect(rateRow(page, PERCENT_RATE).getByText(RATE_DECIMALS)).toBeVisible();
    await expect(page.getByText(EMAIL_FORMAT).first()).toBeVisible();
    await expectSummaryFocused(page, 3);
    await followSummaryLink(page, EMAIL_FORMAT, page.getByLabel('E-mail', { exact: true }));

    await page.getByLabel('E-mail', { exact: true }).fill('');
    await rateInput(page, customer, FIRST_RATE).fill('2.25');
    await rateInput(page, customer, PERCENT_RATE).fill('12.5');
    await saveButton(page).click();
    await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
    await expect(page.getByText(RATE_DECIMALS)).toHaveCount(0);
  });
});

test.describe('reset to defaults (AC-3, AC-8)', () => {
  test('by keyboard: the alert dialog names the rates it replaces and starts on "Keep current rates"; Escape changes nothing and focus returns to the button; confirming resets, says how many', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await setRates(page, customer, { [FIRST_RATE.id]: '9.5', [PERCENT_RATE.id]: '30' });
    await openCustomerForEdit(page, customer);
    await expect(page.getByText(DIFFERS)).toHaveCount(2);
    const reset = page.getByRole('button', { name: 'Reset to defaults' });
    await pressWithKeyboard(reset);
    const dialog = page.getByRole('alertdialog', { name: `Reset ${customer.name} to defaults?` });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep current rates' })).toBeFocused();
    const replaced = dialog.getByRole('list', { name: 'Rates that will be replaced' });
    await expect(replaced.getByRole('listitem')).toHaveCount(2);
    await expect(replaced).toContainText(`${FIRST_RATE.name} ₹ 9.50`);
    await expect(replaced).toContainText(`${PERCENT_RATE.name} 30.00 %`);
    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(reset).toBeFocused();
    await expect(page.getByText(DIFFERS)).toHaveCount(2);

    await pressWithKeyboard(reset);
    await dialog.getByRole('button', { name: 'Reset to defaults' }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: `${customer.name} was reset to the defaults. 2 rates were replaced.` })).toBeVisible();
    await expectEveryRateSame(page);
    await page.reload();
    await expectEveryRateSame(page);
  });

  test('a rate typed and not saved is replaced by a reset, and the details and phone numbers typed stay', async ({ page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    await openCustomerForEdit(page, customer);
    const defaultRate = await rateInput(page, customer, FIRST_RATE).inputValue();
    await rateInput(page, customer, FIRST_RATE).fill(otherThan(defaultRate, '8.5', '7.5'));
    await page.getByRole('button', { name: 'Add phone number' }).click();
    await phoneInput(page, 1).fill('+99 555 0142');
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    const dialog = page.getByRole('alertdialog', { name: `Reset ${customer.name} to defaults?` });
    await expect(dialog).toHaveAccessibleDescription(/A rate value you have typed on this page and not yet saved is replaced too\. The customer details and phone numbers stay as typed\./);
    await dialog.getByRole('button', { name: 'Reset to defaults' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(`${customer.name} is already at the defaults.`)).toBeVisible();
    await expect(rateInput(page, customer, FIRST_RATE)).toHaveValue(defaultRate);
    await expect(phoneInput(page, 1)).toHaveValue('+99 555 0142');
  });
});
