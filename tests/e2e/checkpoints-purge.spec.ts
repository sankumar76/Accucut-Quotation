import { expect, type Locator, type Page } from '@playwright/test';

import { STEP_UP_LOCKED_MESSAGE } from '../../src/lib/auth/step-up';
import type { DeletedCheckpointRow } from '../../src/lib/config/deleted-checkpoints-client';

import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { ADMIN_STATE, SIGNED_IN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * CR-03 C3-9 (AQP-679; FR-142; ux-spec SCR-21 item 11.3 and 12): "Delete permanently" in Deleted checkpoints at 360x800, 768x1024 and 1366x768 on the development server, as the E2E Admin (the saved browser state of the
 * set-up project). The words are the UX spec's, written out here and not imported; the only imports are the type of a row of the list and the server's own lock sentence (`STEP_UP_LOCKED_MESSAGE`, which the server owns and
 * the page shows as it is).
 *
 * What is checked: the button on every row, named by its visible words first and then the checkpoint, Restore above it, both 36 px high; the `alertdialog` (what it does in the honest words, a labelled password with a
 * hint, the safe button "Keep it in Deleted checkpoints" holding focus, the danger button disabled until a password is typed, axe 0); the two warnings of DL-950 (a checkpoint that matches the current state, an
 * automatic one, both for one row with the current-state sentence first); the safe button and Escape sending nothing; a wrong password (announced under the field, emptied, focus on it); the right one (the row gone, the
 * notice with focus saying what is true: removed from the live database, backup copies made before now still hold it); Busy; Locked with the whole line; a checkpoint that is gone (404: the dialog closes and the page
 * warns, with focus); a lost answer (the dialog stays and says it is not known); and the Lead, who is refused (403) on the route.
 *
 * **The reads and the writes are answered by the test, never stored**: the three projects share one database, a real permanent delete would remove a checkpoint every other spec sees, and wrong passwords would count
 * against the one Admin's step-up for every other spec. The real delete, the order of the refusals, the audit entry, the throttle and the races are `tests/integration/config/checkpoints-purge.test.ts` and
 * `tests/unit/config-deleted-checkpoint-routes.test.ts`.
 */

const RIGHT = 'Invented-right-password-1';
const WRONG = 'Invented-wrong-password-1';
const id = (n: number): string => `00000000-0000-4000-8000-0fff${String(n).padStart(8, '0')}`;

const ROWS = [
  { id: id(3), name: 'Before price review', versionNumber: 9, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Meera Iyer', deletedAt: '2026-11-05T10:25:00.000Z', deletedBy: 'Meera Iyer', kind: 'MANUAL', scope: 'configuration-and-masters', matchesCurrent: false },
  { id: id(2), name: "Before revert to 'Original configuration', 04/11/2026, 14:30 IST", versionNumber: 8, savedAt: '2026-11-04T09:00:00.000Z', savedBy: null, deletedAt: '2026-11-04T10:00:00.000Z', deletedBy: 'Meera Iyer', kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters', matchesCurrent: false },
  { id: id(1), name: 'Quote batch 12', versionNumber: 7, savedAt: '2026-10-20T04:30:00.000Z', savedBy: 'Meera Iyer', deletedAt: '2026-11-03T08:00:00.000Z', deletedBy: 'Meera Iyer', kind: 'MANUAL', scope: 'configuration-only', matchesCurrent: true },
  { id: id(4), name: "Before revert to 'Earlier', 03/11/2026, 10:00 IST", versionNumber: 6, savedAt: '2026-11-03T05:00:00.000Z', savedBy: null, deletedAt: '2026-11-03T06:00:00.000Z', deletedBy: 'Meera Iyer', kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters', matchesCurrent: true },
] as const satisfies ReadonlyArray<DeletedCheckpointRow>;

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

const problem = (status: number, code: string, title: string): Answer => ({ status, body: { type: 'about:blank', title, status, code, requestId: 'req-00000000' } });
const WRONG_PASSWORD = problem(422, 'STEP_UP_FAILED', 'That password is not correct.');
// The server's own sentence (the step-up service's constant), so the locked dialog is checked against the words the portal really sends.
const LOCKED = problem(429, 'STEP_UP_LOCKED', STEP_UP_LOCKED_MESSAGE);
const BUSY = problem(409, 'CHECKPOINT_BUSY', 'This checkpoint is in use by another change. Try again.');
const NOT_FOUND = problem(404, 'CHECKPOINT_NOT_FOUND', 'That checkpoint is not in Deleted checkpoints.');
const DELETED: Answer = { status: 204, body: undefined };
const LIST: Answer = { status: 200, body: { checkpoints: ROWS } };
const AFTER_PURGE: Answer = { status: 200, body: { checkpoints: ROWS.slice(1) } };

const fulfil = (route: Parameters<Parameters<Page['route']>[1]>[0], answer: Answer) =>
  route.fulfill(
    answer.status === 204
      ? { status: 204 }
      : { status: answer.status, contentType: answer.status < 300 ? 'application/json' : 'application/problem+json', body: JSON.stringify(answer.body) },
  );

/** What the test's server has done so far: the list is the full one until a permanent delete has been answered with a 204 (or a 404: the row is gone already), and the shorter one after it. */
interface World {
  purged: boolean;
}

/**
 * Answers `GET /config/checkpoints/deleted` from the state of the world and never from a count of reads: the development server reads the list more than once on mount, so a switch on the second read
 * would take the row away before the test presses it (QLT-01 of the review of #1205).
 */
async function answerList(page: Page, world: World = { purged: false }): Promise<World> {
  await page.route('**/api/v1/config/checkpoints/deleted', (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    return fulfil(route, world.purged ? AFTER_PURGE : LIST);
  });
  return world;
}

/**
 * Answers the permanent delete (`DELETE /config/checkpoints/deleted/{id}`) in turn, the last answer repeating, and marks the world purged **before** it answers a 204 or a 404, so the list the page reads after the
 * answer is the shorter one. Returns the method, path and body of each request.
 */
async function answerPurge(page: Page, answers: ReadonlyArray<Answer>, world: World = { purged: false }): Promise<{ readonly sent: Array<{ readonly method: string; readonly path: string; readonly body: unknown }> }> {
  const sent: Array<{ method: string; path: string; body: unknown }> = [];
  await page.route('**/api/v1/config/checkpoints/deleted/*', (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback();
    sent.push({ method: route.request().method(), path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() });
    const answer = answers[Math.min(sent.length, answers.length) - 1] ?? { status: 500, body: {} };
    if (answer.status === 204 || answer.status === 404) world.purged = true;
    return fulfil(route, answer);
  });
  return { sent };
}

const dialogOf = (page: Page): Locator => page.getByRole('alertdialog');
const purgeButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Delete permanently: ${name}` });
const restoreButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Restore checkpoint ${name}` });
const rows = (page: Page): Locator => page.locator('[data-item-id]:visible');

/** SCR-21 (Deleted checkpoints) by its address, then its read, then React's handlers on the controls (a press before that is lost). */
async function openDeleted(page: Page): Promise<void> {
  await page.goto('/config/checkpoints/deleted');
  await expect(page.getByRole('heading', { level: 1, name: 'Deleted checkpoints' })).toBeVisible();
  await expect(rows(page).first()).toBeVisible();
  await waitUntilHydrated(page, '[data-action="purge"]');
}

/** Opens the Delete permanently dialog of a checkpoint. */
async function openPurge(page: Page, name: string): Promise<Locator> {
  await purgeButton(page, name).click();
  const dialog = dialogOf(page);
  await expect(dialog.getByRole('heading', { name: `Delete "${name}" permanently?` })).toBeVisible();
  return dialog;
}

test.describe('the Admin', () => {
  test.use({ storageState: ADMIN_STATE });

  test('every row has Restore and, below it, Delete permanently, named by the visible words and the checkpoint, both 36 px high; no sideways scroll, axe 0', async ({ page }) => {
    await answerList(page);
    await openDeleted(page);
    await expect(rows(page)).toHaveCount(ROWS.length);
    for (const row of ROWS) {
      const restore = restoreButton(page, row.name);
      const purge = purgeButton(page, row.name);
      await expect(purge).toBeVisible();
      await expect(purge).toHaveText('Delete permanently');
      const restoreBox = await restore.boundingBox();
      const purgeBox = await purge.boundingBox();
      expect(purgeBox?.y ?? 0).toBeGreaterThan((restoreBox?.y ?? 0) + (restoreBox?.height ?? 0) - 1);
      expect(Math.round(restoreBox?.height ?? 0)).toBe(36);
      expect(Math.round(purgeBox?.height ?? 0)).toBe(36);
    }
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('Delete permanently opens an alertdialog that says what happens in the honest words, with a labelled password and a hint; the safe button holds focus and the danger button is disabled until a password is typed; axe 0', async ({ page }) => {
    await answerList(page);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await expect(dialog).toContainText('This deletes the checkpoint permanently. It can no longer be restored in the portal.');
    await expect(dialog.getByRole('list', { name: 'What deleting permanently does' }).getByRole('listitem')).toHaveText([
      'The checkpoint is removed from the live database. Backup copies made before now still hold it, and restoring one of those backups brings it back.',
      'Any master-data copy saved with it is erased too, unless another checkpoint, in the list or in Deleted checkpoints, uses the same copy. A shared copy stays until the last checkpoint that uses it is deleted permanently.',
      'The configuration, the master data and every estimate stay as they are.',
      'This is written to the audit log. Earlier entries about the checkpoint stay as they were written.',
    ]);
    await expect(dialog).not.toContainText('erased everywhere');
    // An ordinary row has no warning.
    await expect(dialog).not.toContainText('This checkpoint matches the current state.');
    await expect(dialog).not.toContainText('is the undo for the revert');
    const password = dialog.getByLabel('Your password');
    await expect(password).toHaveAttribute('aria-describedby', /password-hint|hint/);
    await expect(dialog.getByRole('button', { name: 'Keep it in Deleted checkpoints' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Delete permanently', exact: true })).toBeDisabled();
    await password.fill(RIGHT);
    await expect(dialog.getByRole('button', { name: 'Delete permanently', exact: true })).toBeEnabled();
    await expectNoAxeViolations(page);
  });

  test('a checkpoint that matches the current state, and an automatic one, each show the delivery lead\'s sentence above the text; a row that is both shows both, the current-state one first', async ({ page }) => {
    await answerList(page);
    await openDeleted(page);

    const current = await openPurge(page, 'Quote batch 12');
    await expect(current).toContainText('This checkpoint matches the current state. After you change anything you cannot go back to it.');
    await expect(current).not.toContainText('is the undo for the revert');
    await expectNoAxeViolations(page);
    await current.getByRole('button', { name: 'Keep it in Deleted checkpoints' }).click();
    await expect(current).toHaveCount(0);

    // The time is the row's saved time in IST, dd/mm/yyyy hh:mm: no comma and no "IST".
    const automatic = await openPurge(page, "Before revert to 'Original configuration', 04/11/2026, 14:30 IST");
    await expect(automatic).toContainText('This checkpoint is the undo for the revert of 04/11/2026 14:30. After you delete it you cannot undo that revert.');
    await expect(automatic).not.toContainText('This checkpoint matches the current state.');
    await automatic.getByRole('button', { name: 'Keep it in Deleted checkpoints' }).click();
    await expect(automatic).toHaveCount(0);

    const both = await openPurge(page, "Before revert to 'Earlier', 03/11/2026, 10:00 IST");
    const text = (await both.textContent()) ?? '';
    expect(text).toContain('This checkpoint is the undo for the revert of 03/11/2026 10:30. After you delete it you cannot undo that revert.');
    expect(text.indexOf('This checkpoint matches the current state.')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('This checkpoint matches the current state.')).toBeLessThan(text.indexOf('This checkpoint is the undo for the revert of'));
    await expectNoAxeViolations(page);
  });

  test('"Keep it in Deleted checkpoints" and Escape close the dialog, send nothing and give focus back to the Delete permanently button', async ({ page }) => {
    await answerList(page);
    const { sent } = await answerPurge(page, [DELETED]);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Quote batch 12');
    await dialog.getByRole('button', { name: 'Keep it in Deleted checkpoints' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(purgeButton(page, 'Quote batch 12')).toBeFocused();
    await openPurge(page, 'Quote batch 12');
    await page.keyboard.press('Escape');
    await expect(dialogOf(page)).toHaveCount(0);
    await expect(purgeButton(page, 'Quote batch 12')).toBeFocused();
    expect(sent).toEqual([]);
  });

  test('a wrong password is the server\'s sentence under the field with "Try again.", the field is emptied and has focus, and the dialog stays; the request is a DELETE of that checkpoint with the password in its body', async ({ page }) => {
    await answerList(page);
    const { sent } = await answerPurge(page, [WRONG_PASSWORD]);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    const password = dialog.getByLabel('Your password');
    await password.fill(WRONG);
    await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();
    await expect(dialog.getByText('That password is not correct. Try again.')).toBeVisible();
    await expect(password).toBeFocused();
    await expect(password).toHaveValue('');
    expect(sent).toEqual([{ method: 'DELETE', path: `/api/v1/config/checkpoints/deleted/${id(3)}`, body: { password: WRONG } }]);
    await expectNoAxeViolations(page);
  });

  test('the right password, sent with Enter, closes the dialog, takes the row out of the list, and the notice says what is true, has focus and is a status; Restore of that row is gone with it', async ({ page }) => {
    const world = await answerList(page);
    const { sent } = await answerPurge(page, [DELETED], world);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('status').filter({ hasText: 'Checkpoint "Before price review" deleted permanently.' });
    await expect(notice).toBeVisible();
    await expect(notice).toBeFocused();
    await expect(notice).toContainText('It is removed from the live database, so it can no longer be restored in the portal. Backup copies made before now still hold it.');
    await expect(notice).not.toContainText('erased everywhere');
    await expect(rows(page)).toHaveCount(ROWS.length - 1);
    await expect(purgeButton(page, 'Before price review')).toHaveCount(0);
    await expect(restoreButton(page, 'Before price review')).toHaveCount(0);
    expect(sent.map((request) => request.body)).toEqual([{ password: RIGHT }]);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('Busy says the checkpoint is being used by another change, asks to wait, and keeps the dialog and the row', async ({ page }) => {
    await answerList(page);
    await answerPurge(page, [BUSY]);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();
    const alert = dialog.getByRole('alert').filter({ hasText: 'This checkpoint is being used by another change.' });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Wait a moment, then try again.');
    await expect(dialog).toBeVisible();
    await expect(rows(page)).toHaveCount(ROWS.length);
  });

  test('Locked is an alert that takes focus and says the checkpoint is still in Deleted checkpoints, with the server\'s sentence and the shared one; the field and the danger button are disabled', async ({ page }) => {
    await answerList(page);
    await answerPurge(page, [LOCKED]);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();
    const alert = dialog.getByRole('alert').filter({ hasText: 'The checkpoint is still in Deleted checkpoints.' });
    await expect(alert).toBeVisible();
    // The whole line, not a part of it: the server's sentence, that the checkpoint is still deleted, and the shared sentence.
    await expect(alert).toHaveText('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.');
    // Focus is on the wrapper of the alert (it has tabindex -1), which holds it.
    await expect(dialog.locator('#purge-alert')).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Delete permanently', exact: true })).toBeDisabled();
    await expectNoAxeViolations(page);
  });
});

test.describe('the Admin, when the permanent delete cannot finish', () => {
  test.use({ storageState: ADMIN_STATE });

  test('a checkpoint that is no longer in Deleted checkpoints (404) closes the dialog with a warning above the list, which is read again and takes focus', async ({ page }) => {
    const world = await answerList(page);
    await answerPurge(page, [NOT_FOUND], world);
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('alert').filter({ hasText: 'Checkpoint "Before price review" is no longer in Deleted checkpoints.' });
    await expect(notice).toContainText('It may already have been restored, or removed, in another window. The list is up to date.');
    await expect(notice).toBeFocused();
    await expect(purgeButton(page, 'Before price review')).toHaveCount(0);
    await expect(rows(page)).toHaveCount(ROWS.length - 1);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('a lost answer says in the dialog that it is not known whether the checkpoint was deleted permanently, and where to look', async ({ page }) => {
    await answerList(page);
    await page.route('**/api/v1/config/checkpoints/deleted/*', (route) => (route.request().method() === 'DELETE' ? route.abort('failed') : route.fallback()));
    await openDeleted(page);
    const dialog = await openPurge(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('The portal did not answer.');
    await expect(dialog.getByRole('alert')).toContainText('It is not known whether the checkpoint was deleted permanently. Look at Deleted checkpoints and the list before you try again.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByText('Nothing was changed')).toHaveCount(0);
  });
});

test.describe('the Lead', () => {
  test.use({ storageState: SIGNED_IN_STATE });

  test('is refused (403) on the permanent delete route, and nothing is asked for first', async ({ page }) => {
    await page.goto('/config/checkpoints/deleted');
    const origin = new URL(page.url()).origin;
    const refused = await page.request.delete(`/api/v1/config/checkpoints/deleted/${id(1)}`, { headers: { origin }, data: { password: RIGHT } });
    expect(refused.status()).toBe(403);
  });
});
