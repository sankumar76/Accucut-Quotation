import { expect, test, type Page } from '@playwright/test';

import { useFreshAddress } from './support/auth';
import { ChunkGate, isAutosaveChunk, isGuardChunk } from './support/chunk-gate';
import { waitUntilAccountMenuIsLive } from './support/design-system';
import { control, hasUnsavedWork, openForm, partForm, showTree } from './support/part-form';

/**
 * DEF-178 (AQP-544; DL-555): typed input on the Engineer's estimate page is not lost with no warning while the page's leave guard or its autosave is still loading or has failed, for an Engineer, at
 * 360x800, 768x1024 and 1366x768. Both are separate lazy scripts (`estimate-workspace.tsx`). A `ChunkGate` finds the one script by what it contains (never by its file name, which the bundler changes) and holds it back
 * or fails it. The values are typed with the keyboard into the field's own control, as a person does, and a save that cannot be sent is made by refusing the route of the save, as `estimate-save.spec.ts` does.
 * Cases A and B: the guard's script is held, so no guard has registered while the person types. The page then still asks, with the browser's own `confirm` (the words of the leave dialog), before another
 * part or Sign out takes the typing away, and the browser's own prompt answers a closing tab. Case C: the autosave's script fails twice, and the page says so. The page's own guard dialog, once the guard is there,
 * is judged by `estimate-save.spec.ts` (STORY-05.08 AC-4), unchanged. The words are the story's and the UX hand-off's, written out here and not imported. Every name is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ context }) => {
  // The precedent of `estimate-save.spec.ts`: each case signs in and opens the form, which is most of its time.
  test.setTimeout(60_000);
  await useFreshAddress(context);
});

const SAVE_ROUTE = '**/api/v1/estimates/*/nodes/*/inputs';
const NOT_SAVED_TITLE = 'The change was not saved';
const LEAVE_TITLE = 'Leave without saving?';
const LEAVE_BODY = 'You have changes that are not saved. If you leave now, they are lost.';
const AUTOSAVE_FAILED_TITLE = 'Automatic saving is not working on this page. Press Save draft to keep your work, then reload the page to try again.';

const saveDraftButton = (page: Page) => page.getByRole('button', { name: 'Save draft', exact: true });

interface SeenDialog {
  readonly type: string;
  readonly message: string;
}

/** Every native dialog the page raises is recorded and dismissed (the person stays). */
function recordDialogs(page: Page): SeenDialog[] {
  const seen: SeenDialog[] = [];
  page.on('dialog', (dialog) => {
    seen.push({ type: dialog.type(), message: dialog.message() });
    void dialog.dismiss();
  });
  return seen;
}

/** Types 7 into Length with the keyboard and leaves the field while every save fails: the field shows a value the server does not hold, and says so. */
async function typeAValueThatCannotBeSaved(page: Page): Promise<void> {
  await expect(saveDraftButton(page)).toBeVisible();
  await page.route(SAVE_ROUTE, (route) => route.abort('failed'));
  await control(page, 'J').click();
  await page.keyboard.type('7');
  await page.keyboard.press('Tab');
  await expect(partForm(page).getByRole('alert')).toContainText(NOT_SAVED_TITLE);
  await expect(control(page, 'J')).toHaveValue('7.00');
}

test.describe('DEF-178 (A): the leave guard is still loading while the person types', () => {
  test('A: choosing another part asks first, and "Cancel" leaves the form and the typed value as they were', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk, { kind: 'hold' });
    await guard.install(page);
    const seen = recordDialogs(page);
    try {
      await openForm(page, testInfo);
      await typeAValueThatCannotBeSaved(page);

      await showTree(page);
      await page.getByRole('button', { name: 'Add main assembly' }).click();
      await expect.poll(() => seen.length, { message: 'choosing another part with a value that is not saved was not asked about' }).toBe(1);
      expect(seen[0]?.type).toBe('confirm');
      expect(seen[0]?.message).toContain(LEAVE_TITLE);
      expect(seen[0]?.message).toContain(LEAVE_BODY);
      await expect(control(page, 'J')).toHaveValue('7.00');
      await expect(page.getByRole('navigation', { name: 'Parts tree' }).getByRole('link')).toHaveCount(1);
    } finally {
      guard.release();
    }
  });

  test('A: Sign out asks first, and a reload or a closing tab brings up the browser\'s own prompt', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk, { kind: 'hold' });
    await guard.install(page);
    const seen = recordDialogs(page);
    try {
      await openForm(page, testInfo);
      await typeAValueThatCannotBeSaved(page);
      const here = page.url();

      await waitUntilAccountMenuIsLive(page);
      await page.getByRole('button', { name: /Account menu/ }).click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();
      await expect.poll(() => seen.length, { message: 'Sign out with a value that is not saved was not asked about' }).toBe(1);
      expect(seen[0]?.type).toBe('confirm');
      expect(seen[0]?.message).toContain(LEAVE_TITLE);
      expect(page.url()).toBe(here);
      await expect(control(page, 'J')).toHaveValue('7.00');

      // A reload and a closing tab are answered by the browser's `beforeunload`, which the page asks for only while something is unsaved (`hasUnsavedWork` asks the same question with a synthetic event).
      await expect.poll(() => hasUnsavedWork(page), { message: 'the page would be reloaded or closed with no warning' }).toBe(true);
      const asked = page.waitForEvent('dialog');
      await page.close({ runBeforeUnload: true });
      expect((await asked).type()).toBe('beforeunload');
      expect(page.isClosed()).toBe(false);
    } finally {
      guard.release();
    }
  });
});

test.describe('DEF-178 (B): the autosave cannot be fetched', () => {
  test('B: the autosave is tried a second time, and when that fails too the page says in a danger notice that automatic saving is not working; Save draft is still there', async ({ page }, testInfo) => {
    // Every request for the script fails. The development server runs the page in React Strict Mode, which runs the mount's effect twice, so the first try is two requests (the first one's answer is ignored)
    // and the second try is the third: a script that failed only twice would be fetched by the second try and the notice would go again.
    const autosave = new ChunkGate(isAutosaveChunk, { kind: 'fail', times: Number.POSITIVE_INFINITY });
    await autosave.install(page);
    await openForm(page, testInfo);

    try {
      await expect(page.getByRole('alert').filter({ hasText: AUTOSAVE_FAILED_TITLE })).toBeVisible();
    } catch (error) {
      // Says what the gate saw, so a notice that is missing can be told from a script that was never recognised.
      throw new Error(`${String(error)}\nThe autosave's script was asked for ${autosave.attempts} time(s); the gate looked at ${autosave.scriptsSeen} scripts.`);
    }
    // Two requests of Strict Mode's mount, one second try, and no more: the page does not ask in a loop. (On master the script is asked for the two of the mount only, and there is no notice.)
    await expect.poll(() => autosave.attempts, { message: 'the autosave was asked for again once after it failed' }).toBe(3);
    // The sentence is true: the button it names is not in the script that failed.
    await expect(saveDraftButton(page)).toBeVisible();
  });
});
