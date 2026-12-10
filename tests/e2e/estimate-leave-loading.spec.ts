import { expect, type Page } from '@playwright/test';

import { useFreshAddress } from './support/auth';
import { ChunkGate, isGuardChunk } from './support/chunk-gate';
import { waitUntilAccountMenuIsLive } from './support/design-system';
import { canaryTaskCodeFor } from '../support/estimate-recipe';
import { control, fieldIdOf, hasUnsavedWork, isPhone, openForm, partForm, showTree, waitForForm } from './support/part-form';
import { test } from './support/test';

/**
 * DEF-178 (AQP-544; DL-555, DL-560): typed input on the Engineer's estimate page is not lost with no warning while the page's leave guard is still loading for an Engineer, at 360x800, 768x1024 and 1366x768. The guard is a separate lazy script
 * (`estimate-workspace.tsx`). A `ChunkGate` finds it by what it contains (never by its file name, which the bundler changes) and holds it back. The values are typed with the keyboard into the field's own control, as a person does, and a save that cannot be sent is made by refusing the route of the
 * save, as `estimate-save.spec.ts` does.
 * Part A: the guard's script is held, so no guard has registered while the person types. The page then still asks, with the browser's own `confirm` (the words of the leave dialog), before another part or Sign out
 * takes the typing away; "Cancel" keeps the typed value in the field; "OK" goes, and the server holds the value that WAS saved, not the one that was not; and the browser's own prompt answers a reload or a closing tab.
 * The page's own guard dialog, once the guard is there, is judged by `estimate-save.spec.ts` (STORY-05.08 AC-4), unchanged. A failed autosave script (DEF-179, AQP-545) is not judged here.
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
    const guard = new ChunkGate(isGuardChunk);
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
    const guard = new ChunkGate(isGuardChunk);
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

  test('A: a link to another page (the bell) asks first; "Cancel" keeps the typed value; "OK" goes, and the server holds the value that was saved', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    const dialogs = recordDialogs(page);
    const part = watchPartRead(page);
    try {
      await openForm(page, testInfo, { waitUntil: 'commit' });
      await saveLength(page, SAVED_VALUE);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      expect(part.url(), 'the part was read by the page, so the server can be asked what it holds').not.toBe('');
      const here = page.url();
      const bell = page.getByRole('link', { name: /^Overdue tasks/ });

      await bell.click();
      await expect.poll(() => dialogs.seen.length, { message: `a link to another page with a value that is not saved was not asked about (the page is now ${page.url()})` }).toBe(1);
      expect(dialogs.seen[0]?.type).toBe('confirm');
      expect(dialogs.seen[0]?.message).toContain(LEAVE_TITLE);
      // "Cancel": the person is still on the page, the typed value is in the field, and the server still holds the saved value.
      expect(page.url()).toBe(here);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
      expect(await savedLength(page, part.url())).toBe(SAVED_VALUE);

      // "OK": the link is followed, once and with no second question, and the server still holds the value that was saved.
      dialogs.answer = 'accept';
      await bell.click();
      await expect(page).not.toHaveURL(here);
      expect(dialogs.seen).toHaveLength(2);
      expect(await savedLength(page, part.url())).toBe(SAVED_VALUE);
    } finally {
      guard.release();
    }
  });

  test('A: when the guard arrives after the typing, the guard asks with its own dialog and the browser asks nothing more', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    const dialogs = recordDialogs(page);
    try {
      await openForm(page, testInfo, { waitUntil: 'commit' });
      await expect(saveDraftButton(page)).toBeVisible();
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      await showTree(page);

      await expect.poll(() => guard.attempts, { message: 'the guard script was asked for and is being held back, so this case really hands over' }).toBeGreaterThanOrEqual(1);
      guard.release();
      // Until the guard has registered, the fallback asks (and is answered "Cancel"); once it has, the guard's own dialog is the only question.
      const guardDialog = page.getByRole('alertdialog').filter({ hasText: LEAVE_TITLE });
      await expect(async () => {
        const asked = dialogs.seen.length;
        await page.getByRole('button', { name: 'Add main assembly' }).click();
        await expect(guardDialog).toBeVisible({ timeout: 2_000 });
        expect(dialogs.seen.length, 'the guard is here: the browser asked nothing').toBe(asked);
      }).toPass({ timeout: 20_000 });

      await guardDialog.getByRole('button', { name: 'Keep editing' }).click();
      await expect(guardDialog).toHaveCount(0);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));

      // A link of the shell (the bell) is the guard's too, once it is here: its own dialog, and the fallback's click listener is gone, so the browser is asked nothing (QLT-05).
      // On a phone the tree is a sheet that holds the rest of the page out of reach (the bell included) until it is closed: the person closes it first, as they would.
      if (isPhone(page)) {
        await page.getByRole('button', { name: 'Close parts tree' }).click();
        await expect(page.getByRole('link', { name: /^Overdue tasks/ })).toBeVisible();
      }
      const nativeSoFar = dialogs.seen.length;
      await page.getByRole('link', { name: /^Overdue tasks/ }).click();
      await expect(guardDialog).toBeVisible();
      expect(dialogs.seen.length, 'the guard is here: the link asks with the guard\'s dialog and the browser asks nothing').toBe(nativeSoFar);
      await guardDialog.getByRole('button', { name: 'Keep editing' }).click();
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
    } finally {
      guard.release();
    }
  });
});

/**
 * DEF-180 (AQP-546; DL-563): the browser's Back and Forward buttons while the leave guard is still loading. A browser does not let a page cancel either, so a page that has nothing on the history cannot ask: the soft
 * navigation (`popstate`) is answered by the router and the form is gone with what was typed. The history below the estimate is the router's own (the estimate is reached by the queue's link), so a full page load that
 * `beforeunload` would have answered is not what is judged. Back asks, and "Cancel" keeps the person on the page with the typed value; Forward, with a forward entry above the estimate, does not take the typed value away.
 */
/**
 * The guard's script comes (it was held back) after something was typed: until the guard has registered, the fallback asks (and is answered "Cancel"); once it has, its own dialog is the only question. Answers the
 * dialog, after "Keep editing" has been pressed once.
 */
async function guardTakesOver(page: Page, guard: ChunkGate) {
  await showTree(page);
  await expect.poll(() => guard.attempts, { message: 'the guard script was asked for and is being held back, so this case really hands over' }).toBeGreaterThanOrEqual(1);
  guard.release();
  const guardDialog = page.getByRole('alertdialog').filter({ hasText: LEAVE_TITLE });
  await expect(async () => {
    await page.getByRole('button', { name: 'Add main assembly' }).click();
    await expect(guardDialog).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await guardDialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(guardDialog).toHaveCount(0);
  // On a phone the tree is a sheet that holds the rest of the page out of reach (the action bar and the shell) until it is closed: the person closes it, as they would.
  if (isPhone(page)) await page.getByRole('button', { name: 'Close parts tree' }).click();
  return guardDialog;
}

test.describe('DEF-180: Back and Forward while the leave guard is still loading', () => {
  test('Back asks first; "Cancel" keeps the person on the page with the typed value; "OK" goes back, and the server holds the value that was saved', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    const dialogs = recordDialogs(page);
    const part = watchPartRead(page);
    try {
      const owner = await openForm(page, testInfo, { waitUntil: 'commit' });
      const code = canaryTaskCodeFor(owner.id);
      // The estimate is reached by a link from the queue, as a person does, so the entry below it is the router's own.
      await page.goto('/queue');
      await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
      await waitForForm(page);
      await saveLength(page, SAVED_VALUE);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      const here = page.url();

      await page.goBack();
      await expect.poll(() => dialogs.seen.length, { message: `Back with a value that is not saved was not asked about: the page is now ${page.url()} (it was ${here})` }).toBe(1);
      expect(dialogs.seen[0]?.type).toBe('confirm');
      expect(dialogs.seen[0]?.message).toContain(LEAVE_TITLE);
      // "Cancel": still on the estimate, in the same form, with the typed value in the field.
      expect(page.url()).toBe(here);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));

      // "OK": the person goes back to the queue, once and with no second question.
      dialogs.answer = 'accept';
      await page.goBack();
      await expect(page).toHaveURL(/\/queue/);
      expect(dialogs.seen).toHaveLength(2);
      expect(await savedLength(page, part.url())).toBe(SAVED_VALUE);
    } finally {
      guard.release();
    }
  });

  test('Back after the guard has arrived: the guard asks with its own dialog; "Keep editing" stays and the next Back asks again; "Leave without saving" goes back to the queue, not to the estimate again', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    const dialogs = recordDialogs(page);
    try {
      const owner = await openForm(page, testInfo, { waitUntil: 'commit' });
      const code = canaryTaskCodeFor(owner.id);
      await page.goto('/queue');
      await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
      await waitForForm(page);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      const here = page.url();

      // The guard arrives after the typing, with the fallback's extra history entry already on the history: the guard takes it as its own and does not stack a second one (DL-573).
      const guardDialog = await guardTakesOver(page, guard);
      const nativeSoFar = dialogs.seen.length;

      await page.goBack();
      await expect(guardDialog, "Back with the guard here asks with the guard's own dialog").toBeVisible();
      expect(dialogs.seen.length, 'the guard is here: the browser asks nothing').toBe(nativeSoFar);
      expect(page.url()).toBe(here);
      await guardDialog.getByRole('button', { name: 'Keep editing' }).click();
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
      // One more Back asks again.
      await page.goBack();
      await expect(guardDialog).toBeVisible();
      expect(page.url()).toBe(here);
      await guardDialog.getByRole('button', { name: 'Leave without saving' }).click();
      await expect(page, 'leaving went two steps back, over the page itself, to the queue').toHaveURL(/\/queue/);
    } finally {
      guard.release();
    }
  });

  test('Back after the guard has arrived, with nothing unsaved any more: one Back leaves, with no question', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    recordDialogs(page);
    try {
      const owner = await openForm(page, testInfo, { waitUntil: 'commit' });
      const code = canaryTaskCodeFor(owner.id);
      await page.goto('/queue');
      await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
      await waitForForm(page);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      const guardDialog = await guardTakesOver(page, guard);

      // The save goes through now: nothing is unsaved, and one press of Back is all it takes.
      await page.unroute(SAVE_ROUTE);
      await saveDraftButton(page).click();
      await expect(page.locator('[data-draft-status]')).toHaveText(DRAFT_SAVED);
      await page.goBack();
      await expect(page).toHaveURL(/\/queue/);
      await expect(guardDialog).toHaveCount(0);
    } finally {
      guard.release();
    }
  });

  test('Forward after the guard has arrived, with a forward entry above the estimate, does not take the typed value away', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    recordDialogs(page);
    try {
      const owner = await openForm(page, testInfo, { waitUntil: 'commit' });
      const code = canaryTaskCodeFor(owner.id);
      await page.goto('/queue');
      await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
      await waitForForm(page);
      const here = page.url();
      await page.getByRole('link', { name: /^Overdue tasks/ }).click();
      await expect(page).not.toHaveURL(here);
      await page.goBack();
      await waitForForm(page);
      expect(page.url()).toBe(here);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
      await guardTakesOver(page, guard);

      await page.goForward();
      expect(page.url(), `Forward with the guard here took the person to ${page.url()} and the typed value with it`).toBe(here);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
    } finally {
      guard.release();
    }
  });

  test('Forward, with a forward entry above the estimate, does not take the typed value away', async ({ page }, testInfo) => {
    const guard = new ChunkGate(isGuardChunk);
    await guard.install(page);
    // A question, if the page asks one, is answered "Cancel".
    recordDialogs(page);
    try {
      const owner = await openForm(page, testInfo, { waitUntil: 'commit' });
      const code = canaryTaskCodeFor(owner.id);
      // History: the queue, the estimate (by the queue's link), then the bell's page; Back lands on the estimate with a forward entry above it. Nothing is typed yet, so neither Back nor the link asks.
      await page.goto('/queue');
      await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
      await waitForForm(page);
      const here = page.url();
      await page.getByRole('link', { name: /^Overdue tasks/ }).click();
      await expect(page).not.toHaveURL(here);
      await page.goBack();
      await waitForForm(page);
      expect(page.url()).toBe(here);
      await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);

      // Either the page asks or the press has nowhere to go: what it must not do is leave with the value, and say nothing.
      await page.goForward();
      expect(page.url(), `Forward with a value that is not saved took the person to ${page.url()} and the typed value with it`).toBe(here);
      await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
    } finally {
      guard.release();
    }
  });
});

const GUARD_FAILED_TITLE = 'The warning before leaving could not be loaded. Your browser will still ask before you leave with changes that are not saved. Save your work, then reload the page to try again.';

/** Refuses every request for the guard's script (found by what it contains), so the page's own second try fails as well: the guard has failed. Every other script goes through. */
async function refuseGuard(page: Page): Promise<void> {
  await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, async (route) => {
    let response;
    let text;
    try {
      response = await route.fetch();
      text = await response.text();
    } catch {
      await route.abort().catch(() => undefined);
      return;
    }
    if (isGuardChunk(text)) {
      await route.abort('failed').catch(() => undefined);
      return;
    }
    await route.fulfill({ response, body: text }).catch(() => undefined);
  });
}

/**
 * QLT-05 (DL-569): when the guard's script has failed for good, the page says so in its notice (in the ruled words) and the first-load fallback stays in place for as long as the page stands: a link, another part and
 * the Back button each ask, in the browser's own question.
 */
test.describe('DEF-178 and DEF-180: the guard has failed', () => {
  test('the notice is shown, and a link, another part and Back each still ask before the typed value is given up', async ({ page }, testInfo) => {
    await refuseGuard(page);
    const dialogs = recordDialogs(page);
    const owner = await openForm(page, testInfo);
    const code = canaryTaskCodeFor(owner.id);
    await page.goto('/queue');
    await page.locator(`[data-task-code="${code}"]:visible`).getByRole('link', { name: code, exact: true }).click();
    await waitForForm(page);
    await expect(page.getByRole('alert').filter({ hasText: GUARD_FAILED_TITLE }), 'the guard did not fail, or the notice is not in the ruled words').toBeVisible({ timeout: 20_000 });
    await typeAValueThatCannotBeSaved(page, UNSAVED_VALUE);
    const here = page.url();

    await page.getByRole('link', { name: /^Overdue tasks/ }).click();
    await expect.poll(() => dialogs.seen.length, { message: `a link with the guard failed was not asked about (the page is now ${page.url()})` }).toBe(1);
    expect(page.url()).toBe(here);

    await showTree(page);
    await page.getByRole('button', { name: 'Add main assembly' }).click();
    await expect.poll(() => dialogs.seen.length, { message: 'another part with the guard failed was not asked about' }).toBe(2);
    await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));

    await page.goBack();
    await expect.poll(() => dialogs.seen.length, { message: `Back with the guard failed was not asked about (the page is now ${page.url()})` }).toBe(3);
    expect(page.url()).toBe(here);
    await expect(control(page, 'J')).toHaveValue(UNSAVED_VALUE.toFixed(2));
    for (const seen of dialogs.seen) expect(seen.message).toContain(LEAVE_TITLE);
  });
});
