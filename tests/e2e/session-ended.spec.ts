import { expect, type Page } from '@playwright/test';

import { TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE } from '../../src/lib/auth/tab-session';

import { createDisposableUser, E2E_PASSWORD, signInWithoutThePage, useFreshAddress } from './support/auth';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET, waitUntilHydrated } from './support/design-system';
import { addEndedSession } from './support/ended-session';
import { PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * STORY-01.06 AC-3, AC-4 and AC-6: SCR-26 "Session ended" and the "Session ended" state of SCR-01, at 360x800, 768x1024 and
 * 1366x768, against the PRODUCTION build (`next start`) and a real database. A session of the age that matters is made by writing
 * the cookie with the servers' own invented secret (`support/ended-session.ts`); nothing here waits 12 hours.
 *
 * Seven tests, each at all three widths (21 entries), and none of them tagged for one width or limited to the desktop project: the layout
 * checks (no sideways scroll, 44 px, axe) are what AC-6 asks per width, and the journey is one test that goes through both screens
 * with the keyboard alone. The test of SCR-01 also asks the real server for data with an ended session and checks the 401 `SESSION_ENDED`
 * answer (proxy header, session state, route, response), which no unit test runs end to end. The other server rules (the 12-hour
 * boundary, activity not extending it, deactivation and role change) are in `tests/unit/auth-session.test.ts` and
 * `tests/integration/auth/session-expiry.test.ts`.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

const SESSION_ENDED_TITLE = 'Your session ended';
const SESSION_ENDED_TEXT = 'Sessions last 12 hours from the time you sign in, so you were signed out. Sign in again. Anything you had saved is still there.';
const SIGN_IN_NOTICE = 'Your session ended. Sign in again to continue where you left off.';
const SESSION_ENDED_PROBLEM_TITLE = 'Your session ended. Sign in again.';
const LOG_RELAY_PATH = '/api/auth/_log';
const LOG_RELAY_PROBE = { level: 'error', code: 'SEC01_E2E_PROBE' };

test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

/**
 * Makes this tab one that has been signed in, as the portal does while a person works in it (DEF-172: the marker is in the tab's own
 * `sessionStorage`). The tests of AC-3 that show SCR-26 need the tab whose session ended; a tab opened afterwards has no marker.
 */
async function asTheTabThatWasSignedIn(page: Page): Promise<void> {
  await page.addInitScript(([key, value]) => sessionStorage.setItem(key ?? '', value ?? ''), [TAB_SIGNED_IN_KEY, TAB_SIGNED_IN_VALUE]);
}

test.describe('AC-3 and AC-6: SCR-26 "Session ended"', () => {
  test('a page request in the tab whose session ended shows it: no sideways scroll, a 44 px action, axe clean, announced, focus on the heading', async ({ page, context }) => {
    await asTheTabThatWasSignedIn(page);
    await addEndedSession(context, 'expired-token');
    const response = await page.goto('/masters/materials');
    expect(response?.status()).toBe(401);

    const heading = page.getByRole('heading', { level: 1, name: SESSION_ENDED_TITLE });
    await expect(heading).toBeVisible();
    // Next.js has a live region of its own with the same role, so the alert is looked for inside the page's own `main`.
    await expect(page.locator('main [role="alert"]')).toHaveText(SESSION_ENDED_TEXT);
    await expect(heading).toBeFocused();

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    const action = await page.getByRole('link', { name: 'Sign in again' }).boundingBox();
    expect(action?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    expect(action?.width ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    await expectNoAxeViolations(page);
  });
});

test.describe('DEF-172: "Your session ended" is shown only in the tab whose session ended', () => {
  for (const kind of ['expired-token', 'old-sign-in'] as const) {
    test(`a new tab or browser with a cookie of an ended session (${kind}) gets the plain sign-in screen, with the page it asked for kept`, async ({ page, context }) => {
      await addEndedSession(context, kind);
      await page.goto('/masters/materials');
      await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fmasters%2Fmaterials$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
      await expect(page.locator('[data-slot="alert"]')).toHaveCount(0);
      await expect(page.getByText('Your session ended')).toHaveCount(0);
    });
  }

  test('the tab that was signed in shows it; a tab opened next to it, which shares the cookie, gets the plain sign-in screen', async ({ page, context }, testInfo) => {
    const person = await createDisposableUser('expiry', testInfo);
    await page.goto('/sign-in');
    await waitUntilHydrated(page, 'form[aria-label="Sign in"]', 'onSubmit');
    await page.getByLabel('E-mail').fill(person.email);
    await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/queue$/);

    // Twelve hours later: the same cookie is still in the browser, the token in it is dead. The 12 hours themselves are not touched.
    await addEndedSession(context, 'expired-token', person.id);

    await page.goto('/queue');
    await expect(page.getByRole('heading', { level: 1, name: SESSION_ENDED_TITLE })).toBeVisible();
    await expect(page.locator('main [role="alert"]')).toHaveText(SESSION_ENDED_TEXT);

    // A page that is not the person's home page, so the address the gate goes to carries it (the home page, /queue, is left out of the address by `signInPathFor`).
    const another = await context.newPage();
    await another.goto('/account');
    await expect(another).toHaveURL(/\/sign-in\?callbackUrl=%2Faccount$/);
    await expect(another.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    await expect(another.locator('[data-slot="alert"]')).toHaveCount(0);
    await expect(another.getByText('Your session ended')).toHaveCount(0);

    // The tab that was signed in keeps its page.
    await expect(page.getByRole('heading', { level: 1, name: SESSION_ENDED_TITLE })).toBeVisible();
  });
});

test.describe('DEF-172: a tab that opened a portal page is the tab whose session ended, whatever way it got there', () => {
  test('a tab that was never at the sign-in form, only at a signed-in page, shows it when its session ends', async ({ page, context }, testInfo) => {
    const person = await createDisposableUser('expiry', testInfo);
    await signInWithoutThePage(page, person.email, E2E_PASSWORD);
    await page.goto('/queue');
    await expect(page.getByRole('heading', { level: 1, name: 'My tasks' })).toBeVisible();

    await addEndedSession(context, 'expired-token', person.id);
    await page.goto('/queue');
    await expect(page.getByRole('heading', { level: 1, name: SESSION_ENDED_TITLE })).toBeVisible();
    await expect(page.locator('main [role="alert"]')).toHaveText(SESSION_ENDED_TEXT);
  });
});

test.describe('AC-4 and AC-6: SCR-01 in its "Session ended" state', () => {
  test('an ended session gets 401 SESSION_ENDED with no data; SCR-01 then shows the notice as an alert: no sideways scroll, 44 px controls, axe clean, focus on the heading', async ({ page, context }) => {
    // What a tab left open overnight sends: the cookie is still there, the token inside it has expired. The browser's next call for data
    // gets this answer, and `handleSessionEnded` takes it from here to the address below (QLT-03).
    await addEndedSession(context, 'expired-token');
    const refusal = await context.request.get('/api/v1/users');
    expect(refusal.status()).toBe(401);
    expect(refusal.headers()['content-type']).toContain('application/problem+json');
    expect(refusal.headers()['cache-control']).toBe('private, no-store');
    const refusalBody: unknown = await refusal.json();
    // Exactly these members: the code that makes the browser leave, fixed words, and nothing about people or records.
    expect(refusalBody).toEqual({
      type: 'about:blank',
      title: SESSION_ENDED_PROBLEM_TITLE,
      status: 401,
      code: 'SESSION_ENDED',
      requestId: expect.any(String),
    });

    await page.goto('/sign-in?reason=session-ended');

    const heading = page.getByRole('heading', { level: 1, name: 'Sign in' });
    await expect(heading).toBeVisible();
    const notice = page.locator('[data-slot="alert"]');
    await expect(notice).toHaveText(SIGN_IN_NOTICE);
    await expect(notice).toHaveAttribute('role', 'alert');
    await expect(heading).toBeFocused();

    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    for (const control of [page.getByLabel('E-mail'), page.getByLabel('Password', { exact: true }), page.getByRole('button', { name: 'Show password' }), page.getByRole('button', { name: 'Sign in' })]) {
      const box = await control.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }
    await expectNoAxeViolations(page);

    // SEC-01 (QLT-11): next-auth's log relay stays closed through the real server and routing. The unit test uses a stand-in for next-auth's
    // request adapter, so a release that derives the action in another way would reopen it with that test still green; these two requests
    // would not. The probe code must never reach a log line.
    const relay = await context.request.post(LOG_RELAY_PATH, { form: LOG_RELAY_PROBE });
    expect(relay.status()).toBe(404);
    const relayWithSegment = await context.request.post(`${LOG_RELAY_PATH}/x`, { form: LOG_RELAY_PROBE });
    expect(relayWithSegment.status()).toBe(404);
  });
});

test.describe('AC-3 and AC-6: from "Session ended" back to the page that was asked for, by keyboard only', () => {
  test('the action leads to SCR-01, and signing in again returns to the requested address', async ({ page, context }, testInfo) => {
    const person = await createDisposableUser('expiry', testInfo);
    // The token can still be read and says the person signed in 13 hours ago: the portal's own 12-hour check refuses it.
    await asTheTabThatWasSignedIn(page);
    await addEndedSession(context, 'old-sign-in', person.id);

    await page.goto('/');
    const heading = page.getByRole('heading', { level: 1, name: SESSION_ENDED_TITLE });
    await expect(heading).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Sign in again' })).toBeFocused();
    await page.keyboard.press('Enter');
    // The page that was asked for is kept in the address, as a same-origin relative path.
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2F$/);

    await waitUntilHydrated(page, 'form[aria-label="Sign in"]', 'onSubmit');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.getByRole('main').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('E-mail')).toBeFocused();
    await page.keyboard.type(person.email);
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
    await page.keyboard.type(E2E_PASSWORD);
    await page.keyboard.press('Enter');

    // "/" redirects to the landing page (AQP-530): the disposable person is an Engineer.
    await expect(page).toHaveURL(/\/queue$/);
    await expect(page.getByRole('heading', { level: 1, name: 'My tasks' })).toBeVisible();
  });
});
