import { expect, test, type Page } from '@playwright/test';

import { assignedEstimate } from './support/assigned-estimate';
import { PRODUCTION_URL } from './support/servers';
import { useFreshAddress } from './support/auth';

/**
 * G8-C-DEF150-PROD (DEF-150, AQP-507; DL-486): the first save's `router.refresh()` must not undo a row link pressed just after it, and must not take the text typed in the next row. Read on the **production server**
 * (`next build` and `next start`, the build every user gets), the one build mode the 46 earlier runs on `next dev` did not cover. This is QA's "case C" (test plan 7.1 D), at the widths of the condition: the phone (360 px,
 * the `mobile` project) and the desktop (1366 px); the `tablet` project skips it, as the condition names two widths.
 *   1. The Lead opens row 1.1 of a Prepared estimate and makes the first real save (edits the Description, leaves the box). That save asks the page for one `router.refresh()` after a 300 ms quiet period.
 *   2. The link of row 1 is pressed in the page 150, 170 or 190 ms after the save's answer reached the test (inside that window; the press is a timer in the page, so the test's own round trips add nothing).
 *   3. A few words are typed in row 1's Description and left unsaved.
 *   4. The page is watched for 8 s: at every reading the address is `row=1#row-inputs`, the form is row 1's, and the box still holds the typed words.
 *   5. Back is pressed: the leave dialog must be up. "Keep editing" is chosen: the address, the form row and the box are as before, and `history.length` is what it was before Back.
 * **Nothing is loosened**: the timings, the widths and every assertion are QA's; no wait on the refresh, no retry (a retry that passed would hide the race this case looks for, so the case sets `retries: 0` where the
 * suite has one), and the time limit is the suite's own `test.slow()`. The waits of 1 s (eight of them), 1.2 s and 1.5 s are the observation window of steps 4 and 5, not waits for an event: the case is
 * about what does NOT change over that time. The task is made through the API as the set-up's Lead for the set-up's Engineer, on the production server (the person ledger is +0, DL-422). Every name and path is invented.
 */

const FIRST = 'Invented description, first save';
const TYPED = 'Invented text typed in the second row';
const DELAYS_MS = [150, 170, 190] as const;
const WATCH_SECONDS = 8;

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });
test.describe.configure({ retries: 0 });

test.beforeEach(async ({ context }, testInfo) => {
  test.skip(testInfo.project.name === 'tablet', 'the condition G8-C-DEF150-PROD names two widths: 360 px (mobile) and 1366 px (desktop)');
  // A client address of this case's own, so the sign-in limit of one run never counts against another.
  await useFreshAddress(context);
});

const description = (page: Page) => page.getByRole('textbox', { name: /Description/ }).first();

const line = (text: string): void => {
  // eslint-disable-next-line no-console -- the readings of G8-C-DEF150-PROD (what the page showed at each step), read from the CI log
  console.log(`[G8-C-DEF150-PROD] ${text}`);
};

interface Reading {
  readonly url: string;
  readonly historyLength: number;
  readonly formTitle: string | null;
  readonly description: string | null;
  readonly dialog: boolean;
}

/** What the page shows now: the address, the history's length, the title of the part form, the Description box's text and whether a dialog is up. Logged with the project and the delay it belongs to. */
async function reading(page: Page, label: string, step: string): Promise<Reading> {
  const read = await page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('form[data-part-form] input, form[data-part-form] textarea')) as Array<HTMLInputElement | HTMLTextAreaElement>;
    const box = boxes.find((element) => /description/i.test(element.getAttribute('aria-label') ?? '') || /description/i.test(element.labels?.[0]?.textContent ?? ''));
    return {
      url: location.pathname + location.search + location.hash,
      historyLength: history.length,
      formTitle: document.querySelector('#part-form-title')?.textContent ?? null,
      description: box ? box.value : null,
      dialog: document.querySelector('[role="alertdialog"]') !== null,
    };
  });
  line(`${label} | ${step}: url ${read.url} | history.length ${String(read.historyLength)} | form title "${String(read.formTitle)}" | Description "${String(read.description)}" | dialog ${String(read.dialog)}`);
  return read;
}

for (const delay of DELAYS_MS) {
  test.describe(`row link ${String(delay)} ms after the first save's answer`, () => {
    test(`G8-C-DEF150-PROD: text typed in row 1, watched ${String(WATCH_SECONDS)} s, Back, Keep editing`, async ({ page }, testInfo) => {
      test.slow();
      const label = `${testInfo.project.name} | delay ${String(delay)} ms`;
      const { code } = await assignedEstimate(page, testInfo, true, undefined, PRODUCTION_URL);
      await page.goto(`/estimates/${code}?row=1.1`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('form[data-part-form]')).toBeVisible();
      await expect(description(page)).toBeEnabled();
      await reading(page, label, 'start (row 1.1)');

      // The press: a timer in the page, started when the first save's answer reaches the test, clicks the link of row 1 `delay` ms later.
      let pressed = false;
      let gapMs = -1;
      page.on('response', (response) => {
        if (pressed || response.request().method() === 'GET' || !/\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+(\/inputs)?$/.test(new URL(response.url()).pathname)) return;
        pressed = true;
        void page
          .evaluate(
            (ms) =>
              new Promise<number>((resolve) => {
                const startedAt = performance.now();
                setTimeout(() => {
                  (document.querySelector('a[href*="row=1#row-inputs"]') as HTMLAnchorElement | null)?.click();
                  resolve(performance.now() - startedAt);
                }, ms);
              }),
            delay,
          )
          .then((gap) => {
            gapMs = Math.round(gap);
          });
      });
      await description(page).fill(FIRST);
      await description(page).blur();
      await expect.poll(() => pressed, { timeout: 30_000 }).toBe(true);
      await expect(page).toHaveURL(/row=1#row-inputs$/, { timeout: 60_000 });
      line(`${label} | in-page click ran ${String(gapMs)} ms after the save answer reached the test (asked ${String(delay)})`);
      await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/, { timeout: 60_000 });
      await expect(description(page)).toBeEnabled();
      await description(page).fill(TYPED);

      const readings: Reading[] = [await reading(page, label, 'row 1 open, text typed (not blurred)')];
      for (let second = 1; second <= WATCH_SECONDS; second += 1) {
        await page.waitForTimeout(1000);
        readings.push(await reading(page, label, `watch +${String(second)}s`));
      }
      const before = await reading(page, label, 'before Back');
      await page.evaluate(() => window.history.back());
      await page.waitForTimeout(1200);
      const afterBack = await reading(page, label, 'after Back (the leave dialog must be up)');
      const keepEditing = page.getByRole('alertdialog').getByRole('button', { name: 'Keep editing', exact: true });
      const dialogUp = await keepEditing.isVisible().catch(() => false);
      let afterKeep: Reading | null = null;
      if (dialogUp) {
        await keepEditing.click();
        await page.waitForTimeout(1500);
        afterKeep = await reading(page, label, 'after Keep editing');
      } else {
        line(`${label} | NO Keep editing button visible after Back`);
      }

      for (const watched of readings) {
        expect(watched.url).toMatch(/row=1#row-inputs$/);
        expect(watched.formTitle ?? '').toMatch(/^1 ·/);
        expect(watched.description).toBe(TYPED);
      }
      expect(afterBack.dialog, 'the leave dialog after Back').toBe(true);
      expect(afterKeep, 'Keep editing was available').not.toBeNull();
      expect(afterKeep?.url).toMatch(/row=1#row-inputs$/);
      expect(afterKeep?.formTitle ?? '').toMatch(/^1 ·/);
      expect(afterKeep?.description).toBe(TYPED);
      expect(afterKeep?.historyLength, 'history.length after Keep editing equals the length before Back').toBe(before.historyLength);
      line(`${label} | RESULT: pass`);
    });
  });
}
