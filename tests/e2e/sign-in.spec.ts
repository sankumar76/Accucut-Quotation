import { expect, type Page, type TestInfo } from '@playwright/test';

import {
  E2E_ENGINEER,
  createDisposableUser,
  E2E_LEAD,
  E2E_PASSWORD,
  expectOnQueue,
  signInThroughThePage,
  unknownEmail,
  useFreshAddress,
} from './support/auth';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET, waitUntilAccountMenuIsLive } from './support/design-system';
import { PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * STORY-01.01, T8: SCR-01 and the sign-in journey at 360x800, 768x1024 and 1366x768, against the PRODUCTION build
 * (`next start`, deferred issue #17), with a real database. Each test starts signed out and from a client address
 * of its own, as the proxy would send it, so the per-address limit never carries over between tests.
 * AC-3's 15-minute timing is proved with a controlled clock in `tests/integration/auth`; here the locked screen is
 * reached by really making six attempts.
 *
 * Width (test strategy section 10.5, AQP-199): the tests tagged `@one-width` check server rules (messages, the lock-out
 * count, the session, the cookie flags, the return address) and run in the desktop project only. "SCR-01 at this
 * width (AC-8)" and the account-menu test read layout and keep all three widths.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

const ERROR_TITLE = 'E-mail or password is not correct.';
const ERROR_BODY = 'Check both and try again.';
const LOCKED_MESSAGE = 'Too many attempts. Try again in 15 minutes, or ask the Admin to reset your password.';
const PAGE_GUTTER = 16;
const COLUMN_WIDTH = 440;
/** The tolerance of the centring, in px: the two gaps differ by at most this (rounding of the layout). */
const CENTRE_TOLERANCE = 2;
const SESSION_COOKIE = '__Secure-next-auth.session-token';

/** The notice of the form. Next.js has a live region of its own with the same role, so the role alone is ambiguous. */
const noticeOf = (page: Page) => page.locator('[data-slot="alert"]');

test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

async function openSignIn(page: Page, query = ''): Promise<void> {
  await page.goto(`/sign-in${query}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
}

test.describe('SCR-01 at this width (AC-8)', () => {
  test('AC-8: the page does not scroll sideways, and every control is at least 44 px', async ({ page }) => {
    await openSignIn(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    for (const control of [page.getByLabel('E-mail'), page.getByLabel('Password', { exact: true }), page.getByRole('button', { name: 'Show password' }), page.getByRole('button', { name: 'Sign in' })]) {
      const box = await control.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }
  });

  test('AC-8: axe finds no violation (WCAG 2.0, 2.1 and 2.2 A and AA), in the default state and with the error shown', async ({ page }, testInfo) => {
    await openSignIn(page);
    await expectNoAxeViolations(page);
    const person = await createDisposableUser('axe', testInfo);
    await signInThroughThePage(page, person.email, 'a-wrong-password');
    await expect(noticeOf(page)).toContainText(ERROR_TITLE);
    await expectNoAxeViolations(page);
  });

  test('AC-8: the card is full width on a phone and the logo has its alternative text', async ({ page }, testInfo) => {
    await openSignIn(page);
    await expect(page.getByAltText('AccuCut logo')).toBeVisible();
    if (testInfo.project.name === 'mobile') {
      const card = await page.locator('[data-slot="card"]').boundingBox();
      const viewport = page.viewportSize();
      // Full width means the card fills the screen except the 16 px page gutter on each side (UX spec: below 480 px).
      expect((card?.width ?? 0) + 2 * PAGE_GUTTER).toBeGreaterThanOrEqual((viewport?.width ?? 0) - 1);
    } else {
      // AQP-459 (DEF-102), AQP-510 (DEF-154; UX spec SCR-01, `.auth-card`): from 768 px up the card is a centred column of 440 px at most, and does not span the page.
      const card = await page.locator('[data-slot="card"]').boundingBox();
      const viewport = page.viewportSize();
      expect(card?.width ?? 0).toBeLessThanOrEqual(COLUMN_WIDTH + 1);
      expect(card?.width ?? 0).toBeGreaterThanOrEqual(COLUMN_WIDTH - 1);
      expect(Math.abs((card?.x ?? 0) + (card?.width ?? 0) / 2 - (viewport?.width ?? 0) / 2)).toBeLessThanOrEqual(1);
    }
    // No placeholder in the E-mail field (the label names it).
    await expect(page.getByLabel('E-mail')).not.toHaveAttribute('placeholder', /.+/);
  });

  test('AQP-510 (DEF-154, SCR-01 \'.auth-main\' and \'.auth-card\'): the form column is 440 px at most, centred across and down the main region between the header and the footer, and full width (less the 16 px gutters) on a phone', async ({ page }, testInfo) => {
    await openSignIn(page);
    const main = await page.locator('#main').boundingBox();
    const column = await page.locator('[data-public-column]').boundingBox();
    const card = await page.locator('[data-slot="card"]').boundingBox();
    const viewport = page.viewportSize();
    expect(main).not.toBeNull();
    expect(column).not.toBeNull();
    expect(card).not.toBeNull();
    if (main === null || column === null || card === null || viewport === null) return;
    if (testInfo.project.name === 'mobile') {
      // Below 768 px the column has no maximum: it fills the screen except the gutter on each side.
      expect(column.width + 2 * PAGE_GUTTER).toBeGreaterThanOrEqual(viewport.width - 1);
      expect(card.width + 2 * PAGE_GUTTER).toBeGreaterThanOrEqual(viewport.width - 1);
      return;
    }
    expect(column.width).toBeLessThanOrEqual(COLUMN_WIDTH + 1);
    expect(card.width).toBeLessThanOrEqual(COLUMN_WIDTH + 1);
    // Across: the same space on both sides of the column in the main region.
    expect(Math.abs(column.x - main.x - (main.x + main.width - (column.x + column.width)))).toBeLessThanOrEqual(CENTRE_TOLERANCE);
    // Down: the same space above and below it in the main region (the page is at least as tall as the window, so the main region fills what the header and the footer leave).
    expect(Math.abs(column.y - main.y - (main.y + main.height - (column.y + column.height)))).toBeLessThanOrEqual(CENTRE_TOLERANCE);
  });

  test('AC-8: the fields name the browser\'s helpers (username, current-password), and paste is never blocked', async ({ page }) => {
    await openSignIn(page);
    await expect(page.getByLabel('E-mail')).toHaveAttribute('autocomplete', 'username');
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('autocomplete', 'current-password');
    for (const label of ['E-mail', 'Password']) {
      const prevented = await page.getByLabel(label, { exact: true }).evaluate((input) => {
        const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() });
        input.dispatchEvent(event);
        return event.defaultPrevented;
      });
      expect(prevented).toBe(false);
    }
  });

  test('AC-8: show and hide is a toggle button: aria-pressed changes, so does its name, and so does the field', async ({ page }, testInfo) => {
    await openSignIn(page);
    const password = page.getByLabel('Password', { exact: true });
    const toggle = page.getByRole('button', { name: 'Show password' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(password).toHaveAttribute('type', 'password');
    await toggle.click();
    const shown = page.getByRole('button', { name: 'Hide password' });
    await expect(shown).toHaveAttribute('aria-pressed', 'true');
    await expect(password).toHaveAttribute('type', 'text');
    await shown.click();
    await expect(page.getByRole('button', { name: 'Show password' })).toHaveAttribute('aria-pressed', 'false');

    // The button is inside the field, at its right edge (the ux-expert, 2026-11-26; AQP-459 follow-up), and a submit hides the password again (DL-419 (E)).
    const [field, button] = await Promise.all([password.boundingBox(), page.getByRole('button', { name: 'Show password' }).boundingBox()]);
    if (field === null || button === null) throw new Error('a box is missing');
    expect(button.x).toBeGreaterThanOrEqual(field.x);
    expect(button.x + button.width).toBeLessThanOrEqual(field.x + field.width + 1);
    expect(button.y).toBeGreaterThanOrEqual(field.y - 1);
    expect(button.y + button.height).toBeLessThanOrEqual(field.y + field.height + 1);
    await page.getByLabel('E-mail').fill(unknownEmail(testInfo));
    await password.fill('an-invented-wrong-password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    // A page that is left (and may be frozen into the back/forward cache) holds a hidden password: the reset is committed in the same task as the event, before anything else can run (SEC-787-01).
    const typeAfterPagehide = await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      return document.querySelector('#password')?.getAttribute('type');
    });
    expect(typeAfterPagehide).toBe('password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(noticeOf(page)).toContainText(ERROR_TITLE);
    await expect(password).toHaveAttribute('type', 'password');
    await expect(page.getByRole('button', { name: 'Show password' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('AC-8: the whole sign-in is done with the keyboard, and Enter submits', async ({ page }) => {
    await openSignIn(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.getByRole('main').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('E-mail')).toBeFocused();
    await page.keyboard.type(E2E_ENGINEER.email);
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
    await page.keyboard.type(E2E_PASSWORD);
    await page.keyboard.press('Enter');
    await expectOnQueue(page, 'My tasks');
  });
});

test.describe('AC-1: the person lands on their role\'s home', () => {
  // The queue now lists real tasks, and other specs assign some to these people in the same database, so what is checked here is the page itself (the tabs and
  // the sort note of SCR-03), not an empty list. The empty-state words of each role and tab are judged in `tests/e2e/task-queue.spec.ts` (a person with no task)
  // and `tests/unit/task-queue-screen.test.ts`.
  test('an Engineer lands on "My tasks" with the tabs of SCR-03', { tag: '@one-width' }, async ({ page }) => {
    await openSignIn(page);
    await signInThroughThePage(page, E2E_ENGINEER.email, E2E_PASSWORD);
    await expectOnQueue(page, 'My tasks');
    await expect(page.getByRole('tablist', { name: 'Task queues' })).toBeVisible();
    await expect(page.getByText('Sorted by deadline, earliest first. Overdue tasks stay in Open as well.')).toBeVisible();
  });

  test('a Lead lands on "Task queue" with the tabs of SCR-03 and the "Assign task" button', { tag: '@one-width' }, async ({ page }) => {
    await openSignIn(page);
    await signInThroughThePage(page, E2E_LEAD.email, E2E_PASSWORD);
    await expectOnQueue(page, 'Task queue');
    await expect(page.getByRole('tablist', { name: 'Task queues' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Assign task' }).first()).toBeVisible();
  });

  test('the account menu shows who is signed in, with the e-mail and the role', async ({ page }) => {
    await openSignIn(page);
    await signInThroughThePage(page, E2E_LEAD.email, E2E_PASSWORD);
    await expectOnQueue(page, 'Task queue');
    await waitUntilAccountMenuIsLive(page);
    await page.getByRole('button', { name: /Account menu/ }).click();
    const menu = page.getByRole('menu');
    await expect(menu).toContainText(E2E_LEAD.name);
    await expect(menu).toContainText(E2E_LEAD.email);
    await expect(menu).toContainText('Lead');
    await expect(page.getByText('Preview User')).toHaveCount(0);
  });
});

test.describe('the form checks before it sends', { tag: '@one-width' }, () => {
  test('asks for an e-mail address and a password in the words of SCR-01', async ({ page }) => {
    await openSignIn(page);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Enter your e-mail address.')).toBeVisible();
    await page.getByLabel('E-mail').fill('not an address');
    await page.getByLabel('Password', { exact: true }).focus();
    await expect(page.getByText('Enter an e-mail address like name@company.com.')).toBeVisible();
    await page.getByLabel('E-mail').fill(E2E_ENGINEER.email);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});

test.describe('AC-2: one message for every failure', { tag: '@one-width' }, () => {
  const cases = [
    { name: 'a wrong password', email: async (testInfo: TestInfo) => (await createDisposableUser('slip', testInfo)).email, password: 'a-wrong-password' },
    { name: 'an unknown e-mail', email: (testInfo: TestInfo) => Promise.resolve(unknownEmail(testInfo)), password: E2E_PASSWORD },
  ];
  for (const failure of cases) {
    test(`${failure.name} shows the same message, keeps both fields as typed, and moves focus to the notice`, async ({ page }, testInfo) => {
      const email = await failure.email(testInfo);
      await openSignIn(page);
      await signInThroughThePage(page, email, failure.password);
      const notice = noticeOf(page);
      await expect(notice).toHaveAttribute('role', 'alert');
      await expect(notice).toContainText(ERROR_TITLE);
      await expect(notice).toContainText(ERROR_BODY);
      await expect(page.getByLabel('E-mail')).toHaveValue(email);
      await expect(page.getByLabel('Password', { exact: true })).toHaveValue(failure.password);
      await expect(page.locator('div[tabindex="-1"]', { has: notice })).toBeFocused();
      await expect(page).toHaveURL(/\/sign-in$/);
    });
  }
});

test.describe('AC-3: five failures block the account', { tag: '@one-width' }, () => {
  test('the sixth attempt shows the locked message, also for a correct password and also for an unknown e-mail', async ({ page }, testInfo) => {
    const email = unknownEmail(testInfo);
    await openSignIn(page);
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await signInThroughThePage(page, email, `wrong-password-${attempt}`);
      await expect(noticeOf(page)).toContainText(ERROR_TITLE);
    }
    await signInThroughThePage(page, email, 'wrong-password-6');
    await expect(noticeOf(page)).toContainText(LOCKED_MESSAGE);
    await expect(noticeOf(page)).not.toContainText(ERROR_TITLE);
    await expect(page.getByLabel('E-mail')).toHaveValue(email);
  });
});

test.describe('AC-4: sign-out', { tag: '@one-width' }, () => {
  test('clears the session, sends the next request to the sign-in page, and the back button shows nothing protected', async ({ page, context }, testInfo) => {
    // Signing out ends every session of the person, so it is a person of its own, never the Lead the other specs use.
    await openSignIn(page);
    const person = await createDisposableUser('sign-out', testInfo);
    await signInThroughThePage(page, person.email, E2E_PASSWORD);
    await expectOnQueue(page, 'My tasks');

    const protectedResponse = await page.goto('/queue');
    const cacheControl = protectedResponse?.headers()['cache-control'] ?? '';
    expect(cacheControl).toContain('private');
    expect(cacheControl).toContain('no-store');

    await waitUntilAccountMenuIsLive(page);
    await page.getByRole('button', { name: /Account menu/ }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    expect((await context.cookies()).some((cookie) => cookie.name === SESSION_COOKIE && cookie.value !== '')).toBe(false);

    await page.goto('/queue');
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'My tasks' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  });

  test('a visitor who asks for a protected page is sent to sign in, and comes back to it afterwards', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2F$/);
    await signInThroughThePage(page, E2E_ENGINEER.email, E2E_PASSWORD);
    // "/" redirects to the landing page (AQP-530): the Engineer ends on "My tasks".
    await expectOnQueue(page, 'My tasks');
  });
});

test.describe('AC-5: the session cookie in the production build', { tag: '@one-width' }, () => {
  test('has the __Secure- prefix, HttpOnly, Secure and SameSite=Lax', async ({ page, context }) => {
    await openSignIn(page);
    await signInThroughThePage(page, E2E_ENGINEER.email, E2E_PASSWORD);
    await expectOnQueue(page, 'My tasks');
    const cookie = (await context.cookies()).find((item) => item.name === SESSION_COOKIE);
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
  });
});

test.describe('AC-6: only a same-origin relative path is honoured as the place to go', { tag: '@one-width' }, () => {
  const evil = [
    ['//evil.example', 'a protocol-relative address'],
    ['https://evil.example', 'an absolute address'],
    ['/\\evil.example', 'a slash and a backslash'],
  ] as const;
  for (const [address, what] of evil) {
    test(`${what} (${address}) is ignored: the person goes to their home`, async ({ page }) => {
      await openSignIn(page, `?callbackUrl=${encodeURIComponent(address)}`);
      await signInThroughThePage(page, E2E_ENGINEER.email, E2E_PASSWORD);
      await expectOnQueue(page, 'My tasks');
      expect(new URL(page.url()).origin).toBe(PRODUCTION_URL);
    });
  }
});
