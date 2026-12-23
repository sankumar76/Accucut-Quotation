import { expect, type Page } from '@playwright/test';

import { expectNoAxeViolations, waitUntilHydrated } from './support/design-system';
import { holdAppScripts, expectNotHydrated } from './support/hold-app-scripts';
import { ADMIN_STATE, PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * DEF-208 (AQP-576, master's DL-669 (2)): a submit button of a `GuardedForm` is disabled in the server's HTML and released when the form is hydrated (DEF-205). The shared `Button` carries
 * `transition-colors duration-200`, so on that release its colours faded for 200 ms from the disabled look (`bg-surface-2`, `text-ink-3`) to the variant's colours, and an axe scan inside the
 * window read a mid-fade contrast: `color-contrast`, serious, on `.border-transparent` (`settings.spec.ts:78` [desktop], run 48195336561). It also showed as a grey-to-colour flash on every page load.
 * The scan can land in the window because `expectNoAxeViolations` waits for the animations that are running when it is called, and the release comes after (hydration is later than the heading).
 *
 * What is proven here, on /settings (Admin) and /sign-in (signed out), both server-drawn forms with a SubmitButton:
 *   - The page is the server's HTML (every script held), the submit button is disabled; the scripts are let go and the form hydrates.
 *   - Release must not animate: no CSS transition runs on any button of a guarded form once the button is enabled.
 *   - An axe scan made at once after the release finds no violation. To make the window certain and not a matter of timing, the fade is slowed to 5 s by a constructed style sheet (not subject to the page's
 *     style policy) before the release, and any colour transition that runs is paused half way before the scan. With the fix there is none to pause. Every axe rule, tag and the whole-page scope of
 *     `expectNoAxeViolations` are unchanged; its wait for running animations ignores a paused one, so the scan is made at the paused colours.
 * On `master` before the fix both cases fail on both pages (a transition runs, and the paused mid-fade colours fail `color-contrast`).
 */

const GUARDED_FORM = '[data-guarded-form]';
const SUBMIT = `${GUARDED_FORM} button[type="submit"]`;

/** Makes a colour fade last 5 s on the buttons of guarded forms. Only the duration: a `transition-property: none` (the fix) stays none. */
async function slowTheFade(page: Page): Promise<void> {
  await page.evaluate((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, `${GUARDED_FORM} button { transition-duration: 5s !important; }`);
}

/** The colour transitions that run on a button of a guarded form right now. */
async function runningButtonTransitions(page: Page): Promise<number> {
  return page.evaluate((selector) => document.getAnimations().filter((animation) => animation instanceof CSSTransition && animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element && animation.effect.target.matches(selector)).length, SUBMIT);
}

/** Pauses every such transition half way: the colours a scan would read in the middle of the fade. */
async function pauseButtonTransitionsHalfWay(page: Page): Promise<void> {
  await page.evaluate((selector) => {
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition && animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element && animation.effect.target.matches(selector)) {
        animation.pause();
        animation.currentTime = 2500;
      }
    }
  }, SUBMIT);
}

async function openHeldThenRelease(page: Page, path: string, ready: () => Promise<void>): Promise<void> {
  const held = await holdAppScripts(page);
  await page.goto(path, { waitUntil: 'commit' });
  await ready();
  await expectNotHydrated(page, GUARDED_FORM);
  await expect(page.locator(SUBMIT), 'the submit button is disabled in the server HTML').toBeDisabled();
  await slowTheFade(page);
  held.release();
  await waitUntilHydrated(page, GUARDED_FORM, 'onSubmit');
  await expect(page.locator(SUBMIT), 'the form is hydrated: the button is released').toBeEnabled();
}

test.describe('the held submit button on /settings (Admin)', () => {
  test.use({ storageState: ADMIN_STATE });

  test('DEF-208: releasing the button runs no colour transition, and an axe scan at once after the release finds nothing', async ({ page }) => {
    await openHeldThenRelease(page, '/settings', () => expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible());
    expect.soft(await runningButtonTransitions(page), 'no colour transition runs on the released submit button').toBe(0);
    await pauseButtonTransitionsHalfWay(page);
    await expectNoAxeViolations(page);
    await expect(page.locator(SUBMIT), 'the hover and press fades are back after the release').not.toHaveClass(/(^|\s)transition-none(\s|$)/);
  });
});

test.describe('the held submit button on /sign-in', () => {
  test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

  test('DEF-208: releasing the button runs no colour transition, and an axe scan at once after the release finds nothing', async ({ page }) => {
    await openHeldThenRelease(page, '/sign-in', () => expect(page.locator('form[aria-label="Sign in"]')).toBeVisible());
    expect.soft(await runningButtonTransitions(page), 'no colour transition runs on the released submit button').toBe(0);
    await pauseButtonTransitionsHalfWay(page);
    await expectNoAxeViolations(page);
    await expect(page.locator(SUBMIT), 'the hover and press fades are back after the release').not.toHaveClass(/(^|\s)transition-none(\s|$)/);
  });
});
