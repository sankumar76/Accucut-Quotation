import { expect, test, type Page } from '@playwright/test';

import { useFreshAddress } from './support/auth';
import { ChunkGate, isAutosaveChunk, isGuardChunk } from './support/chunk-gate';
import { waitUntilAccountMenuIsLive } from './support/design-system';
import { control, fieldIdOf, hasUnsavedWork, openForm, partForm, showTree } from './support/part-form';

/**
 * DEF-178 (AQP-544; DL-555, DL-560): typed input on the Engineer's estimate page is not lost with no warning while the page's leave guard is still loading, and (DEF-179, AQP-545) the page says so when the autosave
 * cannot be fetched, for an Engineer, at 360x800, 768x1024 and 1366x768. Both are separate lazy scripts (`estimate-workspace.tsx`). A `ChunkGate` finds the one script by what it contains (never by its file name,
 * which the bundler changes) and holds it back or fails it. The values are typed with the keyboard into the field's own control, as a person does, and a save that cannot be sent is made by refusing the route of the
 * save, as `estimate-save.spec.ts` does.
 * Part A: the guard's script is held, so no guard has registered while the person types. The page then still asks, with the browser's own `confirm` (the words of the leave dialog), before another part or Sign out
 * takes the typing away; "Cancel" keeps the typed value in the field; "OK" goes, and the server holds the value that WAS saved, not the one that was not; and the browser's own prompt answers a reload or a closing tab.
 * Part B: the autosave's script cannot be fetched, the page asks for it again once, and then says so. The gate counts the asks made after a refusal, so the two requests that React Strict Mode makes on the development
 * server's mount are not mistaken for a second try. The page's own guard dialog, once the guard is there, is judged by `estimate-save.spec.ts` (STORY-05.08 AC-4), unchanged.
 * The words are the story's and the UX hand-off's, written out here and not imported. Every name is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ context }) => {
  // The precedent of `estimate-save.spec.ts`: each case signs in and opens the form, which is most of its time.
  test.setTimeout(60_000);
  await useFreshAddress(context);
});

const SAVE_ROUTE = '**/api/v1/estimates/*/nodes/*/inputs';
const NODE_READ = /\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+$/;
const NOT_SAVED_TITLE = 'The change was not saved';
const LEAVE_TITLE = 'Leave without saving?';
const LEAVE_BODY = 'You have changes that are not saved. If you leave now, they are lost.';
const AUTOSAVE_FAILED_TITLE = 'Automatic saving is not working on this page. Press Save draft to keep your work, then reload the page to try again.';
const DRAFT_SAVED = /^Draft saved at \d{2}:\d{2} IST\.$/;
const SAVED_VALUE = 5;
const UNSAVED_VALUE = 7;

const saveDraftButton = (page: Page) => page.getByRole('button', { name: 'Save draft', exact: true });

interface SeenDialog {
  readonly type: string;
  readonly message: string;
}

interface Dialogs {
  readonly seen: SeenDialog[];
  /** What the next native dialog is answered with: `dismiss` is "Cancel" (the person stays), `accept` is "OK". */
  answer: 'dismiss' | 'accept';
}

/** Every native dialog the page raises is recorded and answered as `answer` says. */
function recordDialogs(page: Page): Dialogs {
  const dialogs: Dialogs = { seen: [], answer: 'dismiss' };
  page.on('dialog', (dialog) => {
    dialogs.seen.push({ type: dialog.type(), message: dialog.message() });
    void (dialogs.answer === 'accept' ? dialog.accept() : dialog.dismiss());
  });
  return dialogs;
}

/** The address of the part's own read, taken from the page's first request for it: where the server's saved values can be asked for. */
function watchPartRead(page: Page): { readonly url: () => string } {
  let found = '';
  page.on('request', (request) => {
    if (found === '' && request.method() === 'GET' && NODE_READ.test(new URL(request.url()).pathname)) found = request.url();
  });
  return { url: () => found };
}

/** What the server holds for Length of the part now, read from the part's own address. `null` when it holds nothing. */
async function savedLength(page: Page, partUrl: string): Promise<number | null> {
  const response = await page.request.get(partUrl);
  expect(response.ok(), 'the part could be read from the server').toBe(true);
  const fieldId = fieldIdOf('J');
  const find = (node: unknown): string | null => {
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = find(item);
        if (found !== null) return found;
      }
    } else if (typeof node === 'object' && node !== null) {
      if (Reflect.get(node, 'fieldId') === fieldId && typeof Reflect.get(node, 'value') === 'string') return Reflect.get(node, 'value') as string;
      for (const value of Object.values(node)) {
        const found = find(value);
        if (found !== null) return found;
      }
    }
    return null;
  };
  const value = find(await response.json());
  return value === null || value === '' ? null : Number(value);
}

/** Types a number into Length with the keyboard, replacing what is there, and leaves the field. */
async function typeLength(page: Page, value: number): Promise<void> {
  await control(page, 'J').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(String(value));
  await page.keyboard.press('Tab');
}

/** Saves a value for real (Save draft), so the server holds it: the state a value that is not saved is later told apart from. */
async function saveLength(page: Page, value: number): Promise<void> {
  await expect(saveDraftButton(page)).toBeVisible();
  await typeLength(page, value);
  await saveDraftButton(page).click();
  await expect(page.locator('[data-draft-status]')).toHaveText(DRAFT_SAVED);
}

/** From now on every save fails, then types a value into Length and leaves the field: it shows a value the server does not hold, and says so. */
async function typeAValueThatCannotBeSaved(page: Page, value: number): Promise<void> {
  await page.route(SAVE_ROUTE, (route) => route.abort('failed'));
  await typeLength(page, value);
  await expect(partForm(page).getByRole('alert')).toContainText(NOT_SAVED_TITLE);
  await expect(control(page, 'J')).toHaveValue(`${value.toFixed(2)}`);
}

test.describe('DEF-178 (A): the leave guard is still loading while the person types', () => {
  test('A: choosing another part asks first; "Cancel" keeps the typed value; "OK" goes, and the server holds the value that was saved', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk, { kind: 'hold' });
    await guard.install(page);
    const dialogs = recordDialogs(page);
    const part = watchPartRead(page);
    try {
      // `commit`: the held script is added to the page before the `load` event on some widths, and `goto` would wait for it.
      await openForm(page, testInfo, { waitUntil: 'commit' });
      await saveLength(page, SAVED_VALUE);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);

      await showTree(page);
      await page.getByRole('button', { name: 'Add main assembly' }).click();
      await expect.poll(() => dialogs.seen.length, { message: 'choosing another part with a value that is not saved was not asked about' }).toBe(1);
      expect(dialogs.seen[0]?.type).toBe('confirm');
      expect(dialogs.seen[0]?.message).toContain(LEAVE_TITLE);
      expect(dialogs.seen[0]?.message).toContain(LEAVE_BODY);
      // "Cancel": the typed value is in the field, the form is the same one, and the server still holds the saved value.
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
      expect(await savedLength(page, part.url())).toBe(SAVED_VALUE);

      // "OK": the person goes (the main assembly's form has no Length), and what the server holds is still the value that was saved.
      dialogs.answer = 'accept';
      await page.getByRole('button', { name: 'Add main assembly' }).click();
      await expect.poll(() => dialogs.seen.length).toBe(2);
      await expect(control(page, 'J')).toHaveCount(0);
      expect(await savedLength(page, part.url())).toBe(SAVED_VALUE);
    } finally {
      guard.release();
    }
  });

  test('A: Sign out asks first and "Cancel" keeps the typed value, and a reload or a closing tab brings up the browser\'s own prompt', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk, { kind: 'hold' });
    await guard.install(page);
    const dialogs = recordDialogs(page);
    try {
      await openForm(page, testInfo, { waitUntil: 'commit' });
      await expect(saveDraftButton(page)).toBeVisible();
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      const here = page.url();

      await waitUntilAccountMenuIsLive(page);
      await page.getByRole('button', { name: /Account menu/ }).click();
      await page.getByRole('menuitem', { name: 'Sign out' }).click();
      await expect.poll(() => dialogs.seen.length, { message: 'Sign out with a value that is not saved was not asked about' }).toBe(1);
      expect(dialogs.seen[0]?.type).toBe('confirm');
      expect(dialogs.seen[0]?.message).toContain(LEAVE_TITLE);
      expect(page.url()).toBe(here);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));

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

test.describe('DEF-179 (B): the autosave cannot be fetched', () => {
  test('B: the autosave is asked for again after it failed, and when that fails too the page says in a danger notice that automatic saving is not working; Save draft is still there', async ({ page }, testInfo) => {
    // Every request for the script fails.
    const autosave = new ChunkGate(isAutosaveChunk, { kind: 'fail', times: Number.POSITIVE_INFINITY });
    await autosave.install(page);
    await openForm(page, testInfo);

    try {
      await expect(page.getByRole('alert').filter({ hasText: AUTOSAVE_FAILED_TITLE })).toBeVisible();
    } catch (error) {
      // Says what the gate saw, so a notice that is missing can be told from a script that was never recognised.
      throw new Error(`${String(error)}\nThe autosave's script was asked for ${autosave.attempts} time(s), ${autosave.askedAgain} of them after a refusal; the gate looked at ${autosave.scriptsSeen} scripts.\n${autosave.log.join('\n')}`);
    }
    // The second try: at least one request was made after the first had failed. (On master the script is asked for at mount only, and there is no notice.)
    await expect.poll(() => autosave.askedAgain, { message: 'the autosave was not asked for again after it failed' }).toBeGreaterThanOrEqual(1);
    // No loop: the number of requests holds still for a second and a half (a page that asked again each time it failed never would). The hook's own count, one retry and then `failed`, is held by
    // `tests/unit/use-lazy-component-retry.test.ts`.
    await expect(async () => {
      const before = autosave.attempts;
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      expect(autosave.attempts, 'the autosave was still being asked for').toBe(before);
    }).toPass({ timeout: 12_000 });
    // What the gate saw, kept in the output so a count that differs between widths can be read (which address, how long after, after how many refusals).
    process.stdout.write(`DEF-179 (B) autosave requests, ${testInfo.project.name}:\n${autosave.log.join('\n')}\n`);
    // The sentence is true: the button it names is not in the script that failed.
    await expect(saveDraftButton(page)).toBeVisible();
  });
});
