import { randomBytes } from 'node:crypto';

import { expect, type Page, type Request } from '@playwright/test';

import { createDisposableUser, E2E_PASSWORD, signInWithoutThePage, useFreshAddress } from './support/auth';
import { makeCustomer, makeCustomerWith, newCustomerName } from './support/customers';
import { waitUntilHydrated } from './support/design-system';
import { expectNoFieldInAnyAddress, expectNotHydrated, holdAppScripts, watchPage, type PageWatch } from './support/hold-app-scripts';
import { seedQueueTask } from './support/queue';
import { insertResetToken } from './support/reset-link';
import { ADMIN_STATE, DEVELOPMENT_URL, PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * DEF-205 (AQP-572, RISK-050, CWE-598): a form pressed BEFORE React has hydrated it is submitted by the browser itself, by GET, and every named field goes into the address
 * (`/masters/customers/<id>?name=...&phone=...`; on sign-in, a password). Architecture note `pre-hydration-form-submit-2026-12-08.md` sections 7 and 9, master's DL-662 (6) and DL-663.
 *
 * Every page here is held at the server's HTML: every script of the app waits until `release()` (`support/hold-app-scripts.ts`), so the form is on screen and React owns none of it. A person
 * types into it and presses (a click, twice; Enter in a field), and then the scripts are let go. What must hold, on every case:
 *   - Nothing leaves the page. The address does not change, no request or navigation has a field name or a typed value in its address (A1), no request is made to the API, and the page reports no
 *     Content Security Policy violation (C-5).
 *   - The press is visibly held (A2): the submit control is disabled in the server's HTML until the form is hydrated (DL-663, the accepted fallback), so a click or Enter in a field sends nothing.
 *   - After the scripts are let go, what the person typed BEFORE hydration is what one press sends (C-2, DL-663 (i), (ii)): ONE request that carries the typed values, whatever number of presses
 *     came before. The typed text is in the field from the first moment, but React's state is not told of it, so the form brings the values in the fields into state when it hydrates.
 * On `master` before the fix these cases fail on the first assertion about the address (the form went to a GET address); cases 5 and 6 fail on the form's method and on the policy.
 *
 * Data is invented: people made for the case, `example.invalid` addresses, passwords generated per run, `+99 555 0199`.
 */

const API_CALLS = /\/api\//;
const NEW_PASSWORD_PREFIX = 'Invented-';

/** A password that meets FR-098 and exists for this run only. */
const inventedPassword = (): string => `${NEW_PASSWORD_PREFIX}${randomBytes(4).toString('hex')}-9!`;

const apiRequests = (watch: PageWatch): Request[] => watch.requests.filter((request) => API_CALLS.test(new URL(request.url()).pathname));
const callsTo = (watch: PageWatch, method: string, pathEnd: string): Request[] =>
  watch.requests.filter((request) => request.method() === method && new URL(request.url()).pathname.endsWith(pathEnd));

/** What must be true while the scripts are still held (A1, A2 and C-5), whatever the press was. */
async function expectHeldAndNothingSent(page: Page, watch: PageWatch, opened: { readonly url: string; readonly navigations: number }, typed: { readonly values: string[]; readonly names: string[] }): Promise<void> {
  expect(page.url(), 'the address did not change (no ? added)').toBe(opened.url);
  expect(watch.navigations.length, 'the page did not navigate').toBe(opened.navigations);
  expectNoFieldInAnyAddress(watch, typed.values, typed.names);
  expect(apiRequests(watch), 'no request to the API while the page is not hydrated').toHaveLength(0);
  expect(await watch.violations(), 'no Content Security Policy violation').toEqual([]);
}

test.describe('sign in (case 1 and 2)', () => {
  test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });
  test.beforeEach(async ({ context }) => useFreshAddress(context));

  async function openHeld(page: Page): Promise<{ held: Awaited<ReturnType<typeof holdAppScripts>>; watch: PageWatch; opened: { url: string; navigations: number } }> {
    const watch = await watchPage(page);
    const held = await holdAppScripts(page);
    await page.goto('/sign-in', { waitUntil: 'commit' });
    await expect(page.locator('form[aria-label="Sign in"]')).toBeVisible();
    await expectNotHydrated(page, 'form[aria-label="Sign in"]');
    return { held, watch, opened: { url: page.url(), navigations: watch.navigations.length } };
  }

  async function sendsOnePressAfterRelease(page: Page, watch: PageWatch, email: string, password: string): Promise<void> {
    await waitUntilHydrated(page, 'form[aria-label="Sign in"]', 'onSubmit');
    const submit = page.getByRole('button', { name: 'Sign in' });
    await expect(submit).toBeEnabled();
    // Not typed again: the values are the ones typed before the form was hydrated (C-2).
    await submit.click();
    await expect(page).toHaveURL(/\/queue$/);
    const posts = callsTo(watch, 'POST', '/api/auth/callback/credentials');
    expect(posts, 'one sign-in request, however many presses came before').toHaveLength(1);
    const sent = new URLSearchParams(posts[0]?.postData() ?? '');
    expect(sent.get('email')).toBe(email);
    expect(sent.get('password')).toBe(password);
    expect(await watch.violations()).toEqual([]);
  }

  test('case 1: a click before hydration (twice) sends nothing and keeps the address; one press after sends one sign-in with the typed values', async ({ page }, testInfo) => {
    const person = await createDisposableUser('expiry', testInfo);
    const { held, watch, opened } = await openHeld(page);
    await page.getByLabel('E-mail').fill(person.email);
    await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD);
    const submit = page.getByRole('button', { name: 'Sign in' });
    // `force`: the press is made whatever state the control is in, as a person's tap is. A disabled control takes no click.
    await submit.click({ force: true });
    await submit.click({ force: true });
    await expectHeldAndNothingSent(page, watch, opened, { values: [person.email, E2E_PASSWORD], names: ['email', 'password'] });
    await expect(submit, 'visibly held: disabled in the server HTML').toBeDisabled();
    held.release();
    await sendsOnePressAfterRelease(page, watch, person.email, E2E_PASSWORD);
  });

  test('case 2: Enter in the Password field before hydration (twice) sends nothing; one press after sends one sign-in', async ({ page }, testInfo) => {
    const person = await createDisposableUser('expiry', testInfo);
    const { held, watch, opened } = await openHeld(page);
    await page.getByLabel('E-mail').fill(person.email);
    const password = page.getByLabel('Password', { exact: true });
    await password.fill(E2E_PASSWORD);
    await password.press('Enter');
    await password.press('Enter');
    await expectHeldAndNothingSent(page, watch, opened, { values: [person.email, E2E_PASSWORD], names: ['email', 'password'] });
    held.release();
    await sendsOnePressAfterRelease(page, watch, person.email, E2E_PASSWORD);
  });
});

test.describe('change password (case 3)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('case 3: three passwords typed and the form pressed (click twice, Enter) before hydration send nothing; one press after sends one change with the typed values', async ({ page }, testInfo) => {
    const person = await createDisposableUser('password', testInfo);
    await useFreshAddress(page.context());
    await signInWithoutThePage(page, person.email, E2E_PASSWORD);
    const watch = await watchPage(page);
    const held = await holdAppScripts(page);
    await page.goto('/account', { waitUntil: 'commit' });
    const form = 'form[aria-label="Change password"]';
    await expect(page.locator(form)).toBeVisible();
    await expectNotHydrated(page, form);
    const opened = { url: page.url(), navigations: watch.navigations.length };

    const next = inventedPassword();
    await page.getByLabel('Current password', { exact: true }).fill(E2E_PASSWORD);
    await page.getByLabel('New password', { exact: true }).fill(next);
    const repeat = page.getByLabel('Repeat new password', { exact: true });
    await repeat.fill(next);
    const submit = page.getByRole('button', { name: 'Change password', exact: true });
    await submit.click({ force: true });
    await submit.click({ force: true });
    await repeat.press('Enter');
    await expectHeldAndNothingSent(page, watch, opened, { values: [E2E_PASSWORD, next], names: ['currentPassword', 'newPassword', 'repeatPassword'] });
    await expect(submit, 'visibly held: disabled in the server HTML').toBeDisabled();

    held.release();
    await waitUntilHydrated(page, form, 'onSubmit');
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByRole('status').filter({ hasText: 'Your password has been changed.' })).toBeVisible();
    const changes = callsTo(watch, 'POST', '/api/v1/account/password');
    expect(changes, 'one change request, however many presses came before').toHaveLength(1);
    const sent: unknown = changes[0]?.postDataJSON();
    expect(sent).toMatchObject({ currentPassword: E2E_PASSWORD, newPassword: next });
    expect(await watch.violations()).toEqual([]);
  });
});

test.describe('save customer (case 4)', () => {
  test.use({ storageState: ADMIN_STATE });

  test('case 4: a phone typed and Save pressed (click twice, Enter) before hydration send nothing; one press after sends one save with the typed phone, and a reload shows it', async ({ page }, testInfo) => {
    const customer = await makeCustomerWith(page, newCustomerName(testInfo), { phones: ['+99 555 0100'] });
    const watch = await watchPage(page);
    const held = await holdAppScripts(page);
    // CR-04: the form is the edit mode of the customer page (`?edit=1`, the pencil of the list).
    const path = `/masters/customers/${customer.id}?edit=1`;
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1, name: customer.name })).toBeVisible();
    await expectNotHydrated(page, 'main form');
    const opened = { url: page.url(), navigations: watch.navigations.length };

    const phone = '+99 555 0199';
    const address = '1 Invented Road';
    const phoneField = page.getByLabel('Phone number 1', { exact: true });
    await phoneField.fill(phone);
    await page.getByLabel('Address').fill(address);
    const save = page.getByRole('button', { name: 'Save customer' });
    await save.click({ force: true });
    await save.click({ force: true });
    await phoneField.press('Enter');
    await expectHeldAndNothingSent(page, watch, opened, { values: [phone, address], names: ['name', 'shortName', 'phones', 'phone', 'email', 'address'] });
    await expect(save, 'visibly held: disabled in the server HTML').toBeDisabled();

    held.release();
    await waitUntilHydrated(page, 'main form', 'onSubmit');
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole('status').filter({ hasText: `${customer.name} was saved.` })).toBeVisible();
    const saves = callsTo(watch, 'PATCH', `/api/v1/customers/${customer.id}`);
    expect(saves, 'one save request, however many presses came before').toHaveLength(1);
    expect(saves[0]?.postDataJSON()).toMatchObject({ phones: [phone], address });
    expect(await watch.violations()).toEqual([]);

    await page.reload();
    // The page went back to read-only with the save, and its address no longer says ?edit=1, so the reload shows the number as text.
    await expect(page.getByText(phone)).toBeVisible();
  });
});

test.describe('the HTML and the policy (case 5, C-1)', () => {
  test.use({ storageState: ADMIN_STATE });

  /** Every `<form ...>` tag in the HTML the server sent. */
  const formTags = (html: string): string[] => html.match(/<form\b[^>]*>/g) ?? [];

  test('case 5: every form in the server HTML of the pages that draw one is a post form from GuardedForm with no action, and every page carries form-action none (A5, A6)', async ({ request, playwright, page }, testInfo) => {
    const customer = await makeCustomer(page, newCustomerName(testInfo));
    // QLT-05 (#1052): the reassign page (`/assign?task=<id>`, a task made for the sweep) and the reset-password page (a link made in the database, as an e-mail would carry it; a Critical row) are swept too.
    const engineer = await createDisposableUser('queue', testInfo);
    const task = await seedQueueTask(engineer.id, '2099-12-31T04:30:00.000Z', 'DRAFT', 'E2E sweep');
    const resetToken = await insertResetToken(engineer.id);
    // CR-04: the customer page is read-only first and draws a form only in edit mode, so the pages that draw one are the form (?edit=1) and the New customer page.
    const authenticated = ['/account', `/masters/customers/${customer.id}?edit=1`, '/masters/customers/new', '/config/checkpoints', '/settings', '/assign', `/assign?task=${task.id}`, '/queue'];
    const pages: Array<{ readonly path: string; readonly html: string; readonly policy: string }> = [];
    for (const path of authenticated) {
      const response = await request.get(`${DEVELOPMENT_URL}${path}`);
      expect(response.status(), path).toBe(200);
      expect(new URL(response.url()).pathname, `${path} was not redirected`).toBe(path.split('?')[0]);
      pages.push({ path, html: await response.text(), policy: response.headers()['content-security-policy'] ?? '' });
    }
    const signedOut = await playwright.request.newContext({ baseURL: PRODUCTION_URL });
    try {
      for (const path of ['/sign-in', `/reset-password?token=${resetToken}`]) {
        const response = await signedOut.get(path);
        expect(response.status(), path.split('?')[0]).toBe(200);
        pages.push({ path: path.split('?')[0] ?? path, html: await response.text(), policy: response.headers()['content-security-policy'] ?? '' });
      }
    } finally {
      await signedOut.dispose();
    }
    for (const { path, html, policy } of pages) {
      const tags = formTags(html);
      expect(tags.length, `${path} draws a form in its server HTML`).toBeGreaterThan(0);
      for (const tag of tags) {
        expect(tag, `${path}: ${tag}`).toContain('method="post"');
        expect(tag, `${path}: ${tag}`).toContain('data-guarded-form');
        expect(tag, `${path}: ${tag}`).not.toMatch(/\saction=/);
      }
      expect(policy.split('; '), `${path} policy`).toContain("form-action 'none'");
    }
  });

  test('C-1: a native POST to a page route is answered, never with a server error', async ({ playwright }) => {
    const signedOut = await playwright.request.newContext({ baseURL: PRODUCTION_URL });
    try {
      const response = await signedOut.post('/sign-in', { form: { email: 'nobody@example.invalid', password: 'Invented-1!' }, failOnStatusCode: false });
      process.stdout.write(`C-1: a native urlencoded POST to /sign-in answered ${response.status()}\n`);
      expect(response.status(), 'C-1: the answer to a native POST to a page').toBeLessThan(500);
    } finally {
      await signedOut.dispose();
    }
  });
});

test.describe('the backstop (case 6)', () => {
  test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

  test.describe('case 6: the policy reports the submit', () => {
    test.use({ expectCspViolations: ['form-action'] });
    test('case 6: a native form.submit() before hydration (no submit event, so no script could see it) goes nowhere, and the policy reports it', async ({ page }) => {
      const watch = await watchPage(page);
      await holdAppScripts(page);
      await page.goto('/sign-in', { waitUntil: 'commit' });
      await expect(page.locator('form[aria-label="Sign in"]')).toBeVisible();
      await expectNotHydrated(page, 'form[aria-label="Sign in"]');
      const opened = { url: page.url(), navigations: watch.navigations.length };
      const email = `e2e.backstop.${randomBytes(3).toString('hex')}@example.invalid`;
      await page.getByLabel('E-mail').fill(email);
      await page.getByLabel('Password', { exact: true }).fill(inventedPassword());
      await page.evaluate(() => {
        const form = document.querySelector('form[aria-label="Sign in"]');
        if (form instanceof HTMLFormElement) form.submit();
      });
      // The policy refuses the navigation before any request is made; the event is queued on the page.
      await expect.poll(() => watch.violations()).toContain('form-action');
      expect(page.url()).toBe(opened.url);
      expect(watch.navigations.length).toBe(opened.navigations);
      expectNoFieldInAnyAddress(watch, [email], ['email', 'password']);
    });
  });
});
