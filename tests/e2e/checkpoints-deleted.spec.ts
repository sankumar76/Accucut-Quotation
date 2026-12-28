import { expect, type Locator, type Page } from '@playwright/test';

import type { DeletedCheckpointRow } from '../../src/lib/config/deleted-checkpoints-client';
import { STEP_UP_LOCKED_MESSAGE } from '../../src/lib/auth/step-up';

import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { ADMIN_STATE, SIGNED_IN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * CR-03 C3-8 (AQP-678; FR-142; ux-spec SCR-21 items 11 and 12): "Deleted checkpoints" and its Restore dialog at 360x800, 768x1024 and 1366x768 on the development server, as the E2E Admin (the saved browser state of the
 * set-up project). The words are the UX spec's, written out here and not imported; the only two imports are the type of a row of the list and the server's own lock sentence (`STEP_UP_LOCKED_MESSAGE`, which the server owns and the page shows as it is). Each case opens one page and scans axe at most once.
 *
 * What is checked: the way in from the Checkpoints screen; the list (newest deleted first, Manual and Automatic, "Matches the current state", a Restore button named for the checkpoint, the table in its own named
 * focusable region from 768 px and cards below it, no sideways scroll, axe 0); Empty; Error with "Try again"; the Restore dialog (what a restore does, a labelled password with a hint, the safe button holding focus, Restore
 * disabled until a password is typed); a wrong password (announced under the field, emptied, focus on it); the right one (the row gone, the notice with focus and the link to the list); Busy; Locked; a checkpoint that is
 * gone (404: the dialog closes and the page warns, with focus); a lost answer (the dialog stays and says it is not known); and the Lead, who is refused (403) on the page and on both routes.
 *
 * **The reads and the writes are answered by the test, never stored**: the three projects share one database, a real restore would change a checkpoint every other spec sees, and wrong passwords would count against the
 * one Admin's step-up for every other spec. The real list, the restore, the order of the refusals, the audit entry, the throttle and the races are `tests/integration/config/checkpoints-restore.test.ts` and
 * `tests/unit/config-deleted-checkpoint-routes.test.ts`.
 */

const WRONG = 'Not-the-right-1!';
const RIGHT = 'Invented-right-password-1';
const id = (n: number): string => `00000000-0000-4000-8000-0eee${String(n).padStart(8, '0')}`;

const ROWS = [
  { id: id(3), name: 'Before price review', versionNumber: 9, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Meera Iyer', deletedAt: '2026-11-05T10:25:00.000Z', deletedBy: 'Meera Iyer', kind: 'MANUAL', scope: 'configuration-and-masters', matchesCurrent: true },
  { id: id(2), name: "Before revert to 'Original configuration', 04/11/2026, 14:30 IST", versionNumber: 8, savedAt: '2026-11-01T11:30:00.000Z', savedBy: 'Meera Iyer', deletedAt: '2026-11-04T09:00:00.000Z', deletedBy: 'Meera Iyer', kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters', matchesCurrent: false },
  { id: id(1), name: 'Quote batch 12', versionNumber: 7, savedAt: '2026-10-20T04:30:00.000Z', savedBy: 'Meera Iyer', deletedAt: '2026-11-03T08:00:00.000Z', deletedBy: 'Meera Iyer', kind: 'MANUAL', scope: 'configuration-only', matchesCurrent: false },
] as const satisfies ReadonlyArray<DeletedCheckpointRow>;
const RESTORED_ROW = { id: id(3), name: 'Before price review', versionId: '00000000-0000-4000-8000-0ccc00000009', versionNumber: 9, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Meera Iyer', kind: 'MANUAL', scope: 'configuration-and-masters', protected: false, current: false };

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
const RESTORED: Answer = { status: 200, body: { checkpoint: RESTORED_ROW } };

const fulfil = (route: Parameters<Parameters<Page['route']>[1]>[0], answer: Answer) =>
  route.fulfill({ status: answer.status, contentType: answer.status < 300 ? 'application/json' : 'application/problem+json', body: JSON.stringify(answer.body) });

/**
 * Answers `GET /config/checkpoints/deleted` in turn, the last answer repeating; `delayMs` holds each back. While `reads.failing` is true every read gets a server error (the dev server reads twice on mount, so "the
 * first read fails" would not hold). For the same reason the list is never switched on a count of reads: a case that needs the list after a restore sets `reads.after`, and `answerRestore` does that when it answers
 * the restore, so the row is still there when the test presses its button.
 */
async function answerList(page: Page, answers: ReadonlyArray<Answer>, delayMs = 0): Promise<{ readonly reads: { count: number; failing: boolean; after: Answer | null } }> {
  const reads: { count: number; failing: boolean; after: Answer | null } = { count: 0, failing: false, after: null };
  await page.route('**/api/v1/config/checkpoints/deleted', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    reads.count += 1;
    if (reads.failing) return fulfil(route, { status: 500, body: {} });
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (reads.after !== null) return fulfil(route, reads.after);
    return fulfil(route, answers[Math.min(reads.count, answers.length) - 1] ?? { status: 500, body: {} });
  });
  return { reads };
}
const LIST: Answer = { status: 200, body: { checkpoints: ROWS } };
const AFTER_RESTORE: Answer = { status: 200, body: { checkpoints: ROWS.slice(1) } };

/**
 * Answers the restore (`POST /config/checkpoints/deleted/{id}/restore`) in turn, the last answer repeating. Returns the path and body of each request. `whenGone` runs as an answer that takes the row out of the list is
 * sent, a restore that succeeded or a 404 (the list then changes: see `answerList`), never before the press.
 */
async function answerRestore(page: Page, answers: ReadonlyArray<Answer>, whenGone?: () => void): Promise<{ readonly sent: Array<{ readonly path: string; readonly body: unknown }> }> {
  const sent: Array<{ path: string; body: unknown }> = [];
  await page.route('**/api/v1/config/checkpoints/deleted/*/restore', (route) => {
    sent.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() });
    const answer = answers[Math.min(sent.length, answers.length) - 1] ?? { status: 500, body: {} };
    if (answer.status < 300 || answer.status === 404) whenGone?.();
    return fulfil(route, answer);
  });
  return { sent };
}

const dialogOf = (page: Page): Locator => page.getByRole('dialog');
const restoreButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Restore checkpoint ${name}` });
const rows = (page: Page): Locator => page.locator('[data-item-id]:visible');

/** SCR-21 (Deleted checkpoints) by its address, then its read, then React's handlers on the controls (a press before that is lost). */
async function openDeleted(page: Page): Promise<void> {
  await page.goto('/config/checkpoints/deleted');
  await expect(page.getByRole('heading', { level: 1, name: 'Deleted checkpoints' })).toBeVisible();
  await expect(rows(page).first()).toBeVisible();
  await waitUntilHydrated(page, '[data-action="restore"]');
}

/** Opens the Restore dialog of a checkpoint. */
async function openRestore(page: Page, name: string): Promise<Locator> {
  await restoreButton(page, name).click();
  const dialog = dialogOf(page);
  await expect(dialog.getByRole('heading', { name: `Restore checkpoint "${name}"?` })).toBeVisible();
  return dialog;
}

test.describe('the Admin', () => {
  test.use({ storageState: ADMIN_STATE });

  test('the Checkpoints screen has a "Deleted checkpoints" button that opens the page, and the page has a back link', async ({ page }) => {
    await page.route('**/api/v1/config/checkpoints', (route) => (route.request().method() === 'GET' ? fulfil(route, { status: 200, body: { checkpoints: [] } }) : route.fallback()));
    await page.route('**/api/v1/config/current', (route) => fulfil(route, { status: 200, body: { number: 1, savedBy: null, savedAt: '2026-10-20T04:30:00.000Z', estimatesInUse: 0 } }));
    await answerList(page, [LIST]);
    await page.goto('/config/checkpoints');
    const entry = page.getByRole('link', { name: 'Deleted checkpoints', exact: true });
    await expect(entry).toHaveAttribute('href', '/config/checkpoints/deleted');
    await entry.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Deleted checkpoints' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: 'Checkpoints', exact: true })).toHaveAttribute('href', '/config/checkpoints');
  });

  test('the Default state lists the deleted checkpoints newest first, with their kind, who and when, "Matches the current state" only where the server says so, and a Restore named for each; no sideways scroll, axe 0', async ({ page }, testInfo) => {
    await answerList(page, [LIST]);
    await openDeleted(page);
    await expect(rows(page)).toHaveCount(3);
    await expect(rows(page).nth(0)).toContainText('Before price review');
    await expect(rows(page).nth(1)).toContainText("Before revert to 'Original configuration', 04/11/2026, 14:30 IST");
    await expect(rows(page).nth(2)).toContainText('Quote batch 12');
    await expect(rows(page).nth(0)).toContainText('Manual');
    await expect(rows(page).nth(1)).toContainText('Automatic');
    // The table and the cards word it differently (a column, a sentence); both hold the time in IST and the person.
    await expect(rows(page).nth(0)).toContainText('05/11/2026, 15:55 IST');
    await expect(rows(page).nth(0)).toContainText('Meera Iyer');
    await expect(rows(page).filter({ hasText: 'Matches the current state' })).toHaveCount(1);
    await expect(rows(page).nth(0)).toContainText('Matches the current state');
    for (const row of ROWS) await expect(restoreButton(page, row.name)).toBeVisible();
    // C3-9 (AQP-679) adds the second action of each row: a Delete permanently button named for its checkpoint (its own spec, checkpoints-purge.spec.ts, holds its cases).
    for (const row of ROWS) await expect(page.getByRole('button', { name: `Delete permanently: ${row.name}` })).toBeVisible();

    const wide = (testInfo.project.use.viewport?.width ?? 0) >= 768;
    if (wide) await expect(page.getByRole('region', { name: 'Deleted checkpoints, newest deleted first, scrollable' })).toHaveAttribute('tabindex', '0');
    else await expect(page.getByRole('list', { name: 'Deleted checkpoints' })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('Empty says "No deleted checkpoints" and offers nothing to restore', async ({ page }) => {
    await answerList(page, [{ status: 200, body: { checkpoints: [] } }]);
    await page.goto('/config/checkpoints/deleted');
    await expect(page.getByText('No deleted checkpoints')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Restore checkpoint/ })).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('Error says it could not load, changes nothing, and "Try again" reads the list again', async ({ page }) => {
    const { reads } = await answerList(page, [LIST]);
    reads.failing = true;
    await page.goto('/config/checkpoints/deleted');
    await expect(page.getByText('We could not load the deleted checkpoints')).toBeVisible();
    await expect(page.getByText('Try again. Nothing was changed.')).toBeVisible();
    // The press is compulsory: the list is served again only after it, so the case cannot pass without the retry.
    reads.failing = false;
    const readsBefore = reads.count;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(rows(page).first()).toBeVisible();
    expect(reads.count).toBeGreaterThan(readsBefore);
  });

  test('Restore opens a dialog that says what happens, with a labelled password and a hint; the safe button holds focus and Restore is disabled until a password is typed; axe 0', async ({ page }) => {
    await answerList(page, [LIST]);
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await expect(dialog).toContainText('The checkpoint goes back in the list exactly as it was saved');
    await expect(dialog.getByRole('list', { name: 'What a restore does' }).getByRole('listitem')).toHaveText([
      'You can revert to it again.',
      'The fields and formulas, the master data and every estimate stay as they are now. A restore changes none of them.',
      'The restore is written to the audit log.',
    ]);
    const password = dialog.getByLabel('Your password');
    await expect(password).toHaveAttribute('aria-describedby', /password-hint|hint/);
    await expect(dialog.getByRole('button', { name: 'Keep it deleted' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Restore checkpoint', exact: true })).toBeDisabled();
    await password.fill(RIGHT);
    await expect(dialog.getByRole('button', { name: 'Restore checkpoint', exact: true })).toBeEnabled();
    await expectNoAxeViolations(page);
  });

  test('"Keep it deleted" and Escape close the dialog, send nothing and give focus back to the Restore button', async ({ page }) => {
    await answerList(page, [LIST]);
    const { sent } = await answerRestore(page, [RESTORED]);
    await openDeleted(page);
    const dialog = await openRestore(page, 'Quote batch 12');
    await dialog.getByRole('button', { name: 'Keep it deleted' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(restoreButton(page, 'Quote batch 12')).toBeFocused();
    await openRestore(page, 'Quote batch 12');
    await page.keyboard.press('Escape');
    await expect(dialogOf(page)).toHaveCount(0);
    await expect(restoreButton(page, 'Quote batch 12')).toBeFocused();
    expect(sent).toEqual([]);
  });

  test('a wrong password is the server\'s sentence under the field with "Try again.", the field is emptied and has focus, and the dialog stays', async ({ page }) => {
    await answerList(page, [LIST]);
    const { sent } = await answerRestore(page, [WRONG_PASSWORD]);
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    const password = dialog.getByLabel('Your password');
    await password.fill(WRONG);
    await dialog.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
    await expect(dialog.getByText('That password is not correct. Try again.')).toBeVisible();
    await expect(password).toBeFocused();
    await expect(password).toHaveValue('');
    expect(sent.map((request) => request.body)).toEqual([{ password: WRONG }]);
    expect(sent[0]?.path).toBe(`/api/v1/config/checkpoints/deleted/${id(3)}/restore`);
    await expectNoAxeViolations(page);
  });

  test('the right password, sent with Enter, closes the dialog, takes the row out of the list, and the notice names the checkpoint, has focus and links to the checkpoints list', async ({ page }) => {
    const { reads } = await answerList(page, [LIST]);
    const { sent } = await answerRestore(page, [RESTORED], () => {
      reads.after = AFTER_RESTORE;
    });
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('status').filter({ hasText: 'Checkpoint "Before price review" restored.' });
    await expect(notice).toBeVisible();
    await expect(notice).toBeFocused();
    await expect(notice).toContainText('It is back in the list with the name, date and time it had, and you can revert to it again.');
    await expect(notice.getByRole('link', { name: 'Open the checkpoints list' })).toHaveAttribute('href', '/config/checkpoints');
    await expect(rows(page)).toHaveCount(2);
    await expect(restoreButton(page, 'Before price review')).toHaveCount(0);
    expect(sent.map((request) => request.body)).toEqual([{ password: RIGHT }]);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('Busy says the checkpoint is being used by another change, asks to wait, and keeps the dialog and the row', async ({ page }) => {
    await answerList(page, [LIST]);
    await answerRestore(page, [BUSY]);
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
    const alert = dialog.getByRole('alert').filter({ hasText: 'This checkpoint is being used by another change.' });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Wait a moment, then try again.');
    await expect(dialog).toBeVisible();
    await expect(rows(page)).toHaveCount(3);
  });

  test('Locked is an alert that takes focus and says the checkpoint is still in Deleted checkpoints; the field and the Restore button are disabled', async ({ page }) => {
    await answerList(page, [LIST]);
    await answerRestore(page, [LOCKED]);
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
    const alert = dialog.getByRole('alert').filter({ hasText: 'The checkpoint is still in Deleted checkpoints.' });
    await expect(alert).toBeVisible();
    // The whole line of ux-spec 11.2: the server's sentence, that the checkpoint is still deleted, and the shared sentence.
    await expect(alert).toContainText('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.');
    // Focus is on the wrapper of the alert (it has tabindex -1), which holds it.
    await expect(dialog.locator('#restore-alert')).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Restore checkpoint', exact: true })).toBeDisabled();
    await expectNoAxeViolations(page);
  });
});

test.describe('the Admin, when the restore cannot finish', () => {
  test.use({ storageState: ADMIN_STATE });

  test('a checkpoint that is no longer in Deleted checkpoints (404) closes the dialog with a warning above the list, which is read again and takes focus', async ({ page }) => {
    const { reads } = await answerList(page, [LIST]);
    await answerRestore(page, [NOT_FOUND], () => {
      reads.after = AFTER_RESTORE;
    });
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('alert').filter({ hasText: 'Checkpoint "Before price review" is no longer in Deleted checkpoints.' });
    await expect(notice).toContainText('It may already have been restored, or removed, in another window. The list is up to date.');
    await expect(notice).toBeFocused();
    await expect(restoreButton(page, 'Before price review')).toHaveCount(0);
    await expect(rows(page)).toHaveCount(2);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('a lost answer says in the dialog that it is not known whether the checkpoint was restored, and where to look', async ({ page }) => {
    await answerList(page, [LIST]);
    await page.route('**/api/v1/config/checkpoints/deleted/*/restore', (route) => route.abort('failed'));
    await openDeleted(page);
    const dialog = await openRestore(page, 'Before price review');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Restore checkpoint', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('The portal did not answer.');
    await expect(dialog.getByRole('alert')).toContainText('It is not known whether the checkpoint was restored. Look at Deleted checkpoints and the list before you try again.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByText('Nothing was changed')).toHaveCount(0);
  });
});

test.describe('the Lead', () => {
  test.use({ storageState: SIGNED_IN_STATE });

  test('is refused (403) on the page and on both routes', async ({ page }) => {
    const refusedPage = await page.goto('/config/checkpoints/deleted');
    expect(refusedPage?.status()).toBe(403);
    const origin = new URL(page.url()).origin;
    expect((await page.request.get('/api/v1/config/checkpoints/deleted')).status()).toBe(403);
    expect((await page.request.post(`/api/v1/config/checkpoints/deleted/${id(1)}/restore`, { headers: { origin }, data: { password: RIGHT } })).status()).toBe(403);
  });
});
