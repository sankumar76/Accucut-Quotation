import { expect, type Page } from '@playwright/test';

import { useFreshAddress } from './support/auth';
import { ChunkGate, isAutosaveChunk } from './support/chunk-gate';
import { control, isPatchOfInputs, openForm } from './support/part-form';
import { test } from './support/test';

/**
 * DEF-179 (AQP-545; DL-555 (B), DL-560): when the autosave's script cannot be fetched the page asks for it once more, and says in a danger notice that automatic saving is not working ONLY after that second try
 * has failed too, never while it is in flight. For an Engineer, at 360x800, 768x1024 and 1366x768. A `ChunkGate` finds the autosave's script by what it contains (never by its file name) and refuses the first try; the
 * second try waits until the test answers it. The gate counts the requests the PAGE makes after a refusal. The development server's chunk loader repeats a failed request by itself before it tells the page, so that repeat is
 * told apart by who started it and is not counted as the page asking again; neither are the two requests that React Strict Mode may make at a mount (both are the first try). A refused first try is therefore followed by
 * exactly one request of the page, and the notice must not come while that one is held. The script is shared with the page's other lazy parts, whose own retries join the same request. The hook's own count is held by `tests/unit/use-lazy-component-retry.test.ts`. The notice's words are the ux-expert's, written out here and not imported. Every name is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ context }) => {
  // The precedent of `estimate-save.spec.ts`: each case signs in and opens the form, which is most of its time.
  test.setTimeout(60_000);
  await useFreshAddress(context);
});

const AUTOSAVE_FAILED_TITLE = 'Automatic saving could not be loaded. Save your work, then reload the page to try again.';
const NO_LOOP_MS = 1_500;

const saveDraftButton = (page: Page) => page.getByRole('button', { name: 'Save draft', exact: true });
const noticeOf = (page: Page) => page.getByRole('alert').filter({ hasText: AUTOSAVE_FAILED_TITLE });

/** The tab becomes hidden: the browser's `visibilitychange` with `visibilityState` hidden (as `estimate-autosave-leave.spec.ts` does), and back. Only the autosave listens for it. */
const tabHidden = (page: Page): Promise<void> =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
const tabShown = (page: Page): Promise<void> =>
  page.evaluate(() => {
    Reflect.deleteProperty(document, 'visibilityState');
    document.dispatchEvent(new Event('visibilitychange'));
  });

test.describe('DEF-179 (B): the autosave cannot be fetched', () => {
  test('B: the notice is not there while the second try is in flight, and is there once it has failed; Save draft is still there; the page does not ask in a loop', async ({ page }, testInfo) => {
    const autosave = new ChunkGate(isAutosaveChunk, { kind: 'refuse-first-try' });
    await autosave.install(page);
    // `commit`: the second try is added to the page, and held, before the `load` event on some widths, and `goto` would wait for it.
    await openForm(page, testInfo, { waitUntil: 'commit' });

    // The first try was refused and the second is in flight: the page has not said anything yet.
    await expect.poll(() => autosave.retryWaiting, { message: `the autosave was not asked for again after it was refused\n${autosave.report()}` }).toBe(true);
    await expect(noticeOf(page)).toHaveCount(0);
    expect(autosave.askedAgain, 'the second try is one request').toBe(1);

    // The second try fails too: now it says so.
    autosave.release('refuse');
    await expect(noticeOf(page), `the notice did not come after the second try failed\n${autosave.report()}`).toBeVisible();
    // The page's other controls are not taken away by the failure: Save draft is still there.
    await expect(saveDraftButton(page)).toBeVisible();

    // Exactly one second try, and no loop: the requests hold still for a while after the notice.
    await expect(async () => {
      const before = autosave.attempts;
      await new Promise((resolve) => setTimeout(resolve, NO_LOOP_MS));
      expect(autosave.attempts, 'the autosave was still being asked for').toBe(before);
    }).toPass({ timeout: 12_000 });
    expect(autosave.askedAgain, `exactly one request was made after a refusal\n${autosave.report()}`).toBe(1);
    process.stdout.write(`DEF-179 (B) autosave requests, ${testInfo.project.name}:\n${autosave.report()}\n`);
  });

  test('B: when the second try comes, there is no notice at all', async ({ page }, testInfo) => {
    const autosave = new ChunkGate(isAutosaveChunk, { kind: 'refuse-first-try' });
    await autosave.install(page);
    // `commit`: the second try is added to the page, and held, before the `load` event on some widths, and `goto` would wait for it.
    await openForm(page, testInfo, { waitUntil: 'commit' });

    await expect.poll(() => autosave.retryWaiting, { message: `the autosave was not asked for again after it was refused\n${autosave.report()}` }).toBe(true);
    autosave.release('pass');
    await expect(saveDraftButton(page)).toBeVisible();
    await expect(async () => {
      const before = autosave.attempts;
      await new Promise((resolve) => setTimeout(resolve, NO_LOOP_MS));
      expect(autosave.attempts, 'the autosave was still being asked for').toBe(before);
    }).toPass({ timeout: 12_000 });
    await expect(noticeOf(page)).toHaveCount(0);
    expect(autosave.askedAgain, 'exactly one request was made after a refusal').toBe(1);

    // The autosave is LIVE, not only the absence of a notice (QLT-24): a typed value is saved at once when the tab is hidden, which only the autosave's listener does (`use-autosave.ts`). Where its script never
    // came there is no listener and no request. The listener is added when the script has arrived and mounted, so the hide is repeated, with a new value each time, until a save answers.
    let typed = 8;
    await expect(async () => {
      typed += 1;
      await control(page, 'J').fill(String(typed));
      const savedOnHide = page.waitForResponse((response) => isPatchOfInputs(response.url(), response.request().method()), { timeout: 2_000 });
      await tabHidden(page);
      expect((await savedOnHide).status(), 'the tab was hidden with a value typed and nothing was saved: the autosave is not live').toBe(200);
      await tabShown(page);
    }).toPass({ timeout: 15_000 });
  });
});
