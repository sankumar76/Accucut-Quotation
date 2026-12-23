import { expect, type Locator, type Page } from '@playwright/test';

import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-3 to AC-C37-6 and AC-C37-9: the Delete of SCR-21 "Checkpoints and versions" at 360x800, 768x1024 and 1366x768 on the development server, as the E2E Admin. The words are ux-spec 0.87 item 5 and
 * 0.88 and the mock-up `SCR-21.html`, written out here and not imported. Each case opens one page and scans axe at most once.
 *
 * What is checked: a Delete on every row but the original configuration; the dialog (an alertdialog with the name in the title, what it does, the four lines with the name that stays taken, the password with its hint,
 * "Keep checkpoint" holding focus); the warnings for the Current row and for an automatic one; a wrong password under the field (emptied and focused); the lock (field and Delete off, Keep stays on, the shared sentence);
 * busy; no answer; a delete that works (the dialog closes, the list is read again, focus goes to the notice, which links to Deleted checkpoints); a checkpoint that is gone (404); and the keyboard.
 *
 * **The lists and the delete are answered by the test, never stored**: the three projects share one database, a real delete would hide a checkpoint every other spec sees, and wrong passwords would count against the one
 * Admin's step-up for every other spec. The real delete, its order of refusals, the audit entry, the hide guard and the races are `tests/integration/config/checkpoints-delete.test.ts` and
 * `tests/unit/config-checkpoint-delete-route.test.ts`.
 */

const WRONG = 'Not-the-right-1!';
const RIGHT = 'Invented-right-password-1';
const id = (n: number): string => `00000000-0000-4000-8000-0ddd${String(n).padStart(8, '0')}`;
const versionId = (n: number): string => `00000000-0000-4000-8000-0ccc${String(n).padStart(8, '0')}`;

const MASTERS = { kind: 'MANUAL', scope: 'configuration-and-masters', protected: false } as const;
const ROWS = [
  { id: id(4), name: 'Before revert to Before AY insert', versionId: versionId(8), versionNumber: 8, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Meera Iyer', ...MASTERS, kind: 'AUTO_BEFORE_REVERT', current: false },
  { id: id(3), name: 'After rework column', versionId: versionId(9), versionNumber: 9, savedAt: '2026-11-02T05:00:00.000Z', savedBy: 'Meera Iyer', ...MASTERS, current: true },
  { id: id(2), name: 'Before AY insert', versionId: versionId(7), versionNumber: 7, savedAt: '2026-11-01T11:30:00.000Z', savedBy: 'Meera Iyer', ...MASTERS, current: false },
  { id: id(1), name: 'Original configuration', versionId: versionId(1), versionNumber: 1, savedAt: '2026-10-20T04:30:00.000Z', savedBy: null, kind: 'MANUAL', scope: 'configuration-only', current: false, protected: true },
];
const AFTER_DELETE = ROWS.filter((row) => row.id !== id(2));
const CURRENT = { number: 9, savedBy: 'Meera Iyer', savedAt: '2026-11-02T06:00:00.000Z', estimatesInUse: 3 };

interface Answer {
  readonly status: number;
  readonly body?: unknown;
}

const problem = (status: number, code: string, title: string): Answer => ({ status, body: { type: 'about:blank', title, status, code, requestId: 'req-00000000' } });
const WRONG_PASSWORD = problem(422, 'STEP_UP_FAILED', 'That password is not correct.');
const LOCKED = problem(429, 'STEP_UP_LOCKED', 'Too many wrong passwords. Try again in 15 minutes.');
const BUSY = problem(409, 'CHECKPOINT_BUSY', 'This checkpoint is in use by another change. Try again.');
const NOT_FOUND = problem(404, 'CHECKPOINT_NOT_FOUND', 'That checkpoint is not in the list.');
const DELETED: Answer = { status: 204 };

const fulfil = (route: Parameters<Parameters<Page['route']>[1]>[0], answer: Answer) =>
  answer.body === undefined
    ? route.fulfill({ status: answer.status })
    : route.fulfill({ status: answer.status, contentType: answer.status < 300 ? 'application/json' : 'application/problem+json', body: JSON.stringify(answer.body) });

/**
 * Answers the two reads with the mock-up's data. The list is the full one until a delete has been answered with success or "not in the list" (`world.gone`), and `AFTER_DELETE` from then on: the list is read more than once
 * on mount on the development server, so the answer follows the delete and never the number of reads.
 */
async function answerReads(page: Page): Promise<{ readonly reads: { count: number }; readonly world: { gone: boolean } }> {
  const reads = { count: 0 };
  const world = { gone: false };
  await page.route('**/api/v1/config/current', (route) => fulfil(route, { status: 200, body: CURRENT }));
  await page.route('**/api/v1/config/checkpoints', (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    reads.count += 1;
    return fulfil(route, { status: 200, body: { checkpoints: world.gone ? AFTER_DELETE : ROWS } });
  });
  return { reads, world };
}

/** Answers `DELETE /config/checkpoints/{id}` in turn, the last answer repeating. Returns the path and body of each request. `holdFirst` keeps the first answer back until it is released. */
async function answerDelete(
  page: Page,
  answers: ReadonlyArray<Answer>,
  options: { readonly holdFirst?: Promise<void>; readonly world?: { gone: boolean } } = {},
): Promise<{ readonly sent: Array<{ readonly path: string; readonly body: unknown }> }> {
  const sent: Array<{ path: string; body: unknown }> = [];
  await page.route('**/api/v1/config/checkpoints/*', async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback();
    sent.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() });
    if (sent.length === 1 && options.holdFirst !== undefined) await options.holdFirst;
    const answer = answers[Math.min(sent.length, answers.length) - 1] ?? { status: 500, body: {} };
    // From the moment the server has said the checkpoint is gone, the list does not hold it.
    if (options.world !== undefined && (answer.status === 204 || answer.status === 404)) options.world.gone = true;
    return fulfil(route, answer);
  });
  return { sent };
}

const dialogOf = (page: Page): Locator => page.getByRole('alertdialog');
const deleteButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Delete checkpoint ${name}` });

async function openCheckpoints(page: Page): Promise<void> {
  await page.goto('/config/checkpoints');
  await expect(page.getByRole('heading', { level: 1, name: 'Checkpoints and versions' })).toBeVisible();
  await waitUntilHydrated(page, '#checkpoint-name', 'onChange');
  await expect(page.locator('[data-item-id]:visible').filter({ hasText: 'Before AY insert' }).first()).toBeVisible();
}

async function openDelete(page: Page, name: string): Promise<Locator> {
  await deleteButton(page, name).click();
  const dialog = dialogOf(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Keep checkpoint' })).toBeFocused();
  return dialog;
}

test.describe('the Admin', () => {
  test.use({ storageState: ADMIN_STATE });

  test('AC-C37-5: every row but the original configuration has a Delete named for the checkpoint; no sideways scroll, axe 0', async ({ page }) => {
    await answerReads(page);
    await openCheckpoints(page);
    for (const name of ['Before revert to Before AY insert', 'After rework column', 'Before AY insert']) await expect(deleteButton(page, name)).toBeVisible();
    await expect(deleteButton(page, 'Original configuration')).toHaveCount(0);
    // The Current row has no Revert but does have a Delete.
    await expect(page.getByRole('button', { name: 'Revert to After rework column' })).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-C37-6: the dialog says where the checkpoint goes and that its name stays taken, asks for the password, and Keep checkpoint closes it with nothing sent; focus returns to the Delete that opened it; axe 0', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerDelete(page, [DELETED]);
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await expect(dialog.getByRole('heading', { name: 'Delete checkpoint "Before AY insert"?' })).toBeVisible();
    await expect(dialog).toContainText('The checkpoint moves to Deleted checkpoints. It is no longer in the list, and you cannot revert to it until you restore it there. Its record is kept for the audit trail.');
    for (const line of [
      'You can restore it from Deleted checkpoints.',
      'The configuration, the master data and every estimate stay as they are.',
      'The delete is written to the audit log.',
      'The name "Before AY insert" stays taken while the checkpoint is in Deleted checkpoints, so a new checkpoint cannot use it.',
    ]) {
      await expect(dialog.getByText(line)).toBeVisible();
    }
    await expect(dialog.getByLabel('Your password')).toHaveAttribute('type', 'password');
    await expect(dialog.getByText('The password you sign in with. It is asked each time.')).toBeVisible();
    await expect(dialog.getByText('matches the current state')).toHaveCount(0);
    const box = await dialog.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    await dialog.getByRole('button', { name: 'Keep checkpoint' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(deleteButton(page, 'Before AY insert')).toBeFocused();
    expect(sent).toEqual([]);
  });

  test('AC-C37-5: the Current row says what a delete means for it, and an automatic checkpoint names the revert it undoes by date and time', async ({ page }) => {
    await answerReads(page);
    await openCheckpoints(page);
    const current = await openDelete(page, 'After rework column');
    await expect(current.getByText('This checkpoint matches the current state. After you change anything, you cannot go back to it while it is deleted. You can restore it from Deleted checkpoints.')).toBeVisible();
    await current.getByRole('button', { name: 'Keep checkpoint' }).click();
    await expect(current).toHaveCount(0);

    const auto = await openDelete(page, 'Before revert to Before AY insert');
    await expect(auto.getByText('This checkpoint is the undo for the revert of 02/11/2026 11:30. While it is deleted, you cannot undo that revert. You can restore it from Deleted checkpoints.')).toBeVisible();
    await expect(auto.getByText('matches the current state')).toHaveCount(0);
  });

  test('AC-C37-5: the dialog is described by the warnings first and then the opening paragraph, once (the accessible description)', async ({ page }) => {
    await answerReads(page);
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'After rework column');
    const describedBy = await dialog.getAttribute('aria-describedby');
    expect(describedBy).not.toBeNull();
    const description = page.locator(`[id="${describedBy ?? ''}"]`);
    const text = (await description.innerText()).replace(/\s+/g, ' ');
    expect(text.indexOf('This checkpoint matches the current state.')).toBe(0);
    expect(text.indexOf('The checkpoint moves to Deleted checkpoints.')).toBeGreaterThan(text.indexOf('You can restore it from Deleted checkpoints.'));
    // The opening paragraph is on the page once.
    await expect(dialog.getByText('The checkpoint moves to Deleted checkpoints. It is no longer in the list')).toHaveCount(1);
  });

  test('AC-C37-6: Escape closes the dialog with nothing sent', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerDelete(page, [DELETED]);
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test('AC-C37-3: a wrong password is said under the field, which is emptied and focused, and the dialog stays; the right one deletes, closes the dialog, reads the list again and puts focus on the notice with its link', async ({ page }) => {
    const { reads, world } = await answerReads(page);
    const { sent } = await answerDelete(page, [WRONG_PASSWORD, DELETED], { world });
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    const field = dialog.getByLabel('Your password');
    await field.fill(WRONG);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog.getByText('That password is not correct. Try again.')).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    expect(sent).toEqual([{ path: `/api/v1/config/checkpoints/${id(2)}`, body: { password: WRONG } }]);

    const readsBefore = reads.count;
    await field.fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog).toHaveCount(0);
    expect(sent.at(-1)).toEqual({ path: `/api/v1/config/checkpoints/${id(2)}`, body: { password: RIGHT } });
    await expect.poll(() => reads.count).toBeGreaterThan(readsBefore);
    const notice = page.getByRole('status').filter({ hasText: 'Checkpoint "Before AY insert" deleted.' });
    await expect(notice).toContainText('It moved to Deleted checkpoints. It is no longer in the list, and you cannot revert to it until you restore it there. Its record is kept for the audit trail. A new checkpoint cannot use its name while it is there.');
    await expect(notice).toBeFocused();
    await expect(notice.getByRole('link', { name: 'Open Deleted checkpoints' })).toHaveAttribute('href', '/config/checkpoints/deleted');
    await expect(deleteButton(page, 'Before AY insert')).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-C37-9: too many wrong passwords turns off the field and Delete, keeps Keep checkpoint, and says the checkpoint is still in the list and that other password actions are paused; axe 0', async ({ page }) => {
    await answerReads(page);
    await answerDelete(page, [LOCKED]);
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await dialog.getByLabel('Your password').fill(WRONG);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    // The alert is read out by its role; focus is on the wrapper around it (`#delete-checkpoint-alert`), which has no role.
    const alert = dialog.getByRole('alert');
    await expect(alert).toContainText('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in the list. Other actions that ask for your password are paused for that time too.');
    await expect(dialog.locator('#delete-checkpoint-alert')).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Delete checkpoint' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Keep checkpoint' })).toBeEnabled();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    await dialog.getByRole('button', { name: 'Keep checkpoint' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('AC-C37-4: a checkpoint another change holds is said in the dialog, which stays open for another try', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerDelete(page, [BUSY, DELETED]);
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog.getByRole('alert')).toContainText('This checkpoint is being used by another change.');
    await expect(dialog.getByRole('alert')).toContainText('Wait a moment, then try again.');
    await expect(dialog.getByLabel('Your password')).toBeEnabled();
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog).toHaveCount(0);
    expect(sent).toHaveLength(2);
  });

  test('AC-C37-6: while the delete is under way both buttons are off, Delete reads Deleting and is busy, a polite status says to wait, and Escape does nothing', async ({ page }) => {
    await answerReads(page);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { sent } = await answerDelete(page, [DELETED], { holdFirst: held });
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    const working = dialog.getByRole('button', { name: 'Deleting' });
    await expect(working).toBeDisabled();
    await expect(working).toHaveAttribute('aria-busy', 'true');
    await expect(dialog.getByRole('button', { name: 'Keep checkpoint' })).toBeDisabled();
    await expect(dialog.getByText('Deleting the checkpoint. Please wait.')).toBeAttached();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    expect(sent).toHaveLength(1);
    release();
    await expect(dialog).toHaveCount(0);
  });

  test('AC-C37-6: a lost answer says it is not known whether the checkpoint was deleted, and never says nothing was changed', async ({ page }) => {
    await answerReads(page);
    await page.route('**/api/v1/config/checkpoints/*', (route) => (route.request().method() === 'DELETE' ? route.abort('failed') : route.fallback()));
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog.getByRole('alert')).toContainText('The portal did not answer.');
    await expect(dialog.getByRole('alert')).toContainText('It is not known whether the checkpoint was deleted. Look at the list before you try again.');
    await expect(dialog.getByText('Nothing was changed')).toHaveCount(0);
  });

  test('AC-C37-4: a checkpoint that is no longer in the list (404) closes the dialog with a warning above the list, which is read again and takes focus', async ({ page }) => {
    const { world } = await answerReads(page);
    await answerDelete(page, [NOT_FOUND], { world });
    await openCheckpoints(page);
    const dialog = await openDelete(page, 'Before AY insert');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Delete checkpoint' }).click();
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('alert').filter({ hasText: 'Checkpoint "Before AY insert" is no longer in the list.' });
    await expect(notice).toContainText('It may already have been deleted in another window. The list is up to date.');
    await expect(notice).toBeFocused();
    await expect(deleteButton(page, 'Before AY insert')).toHaveCount(0);
  });

  test('AC-C37-6: the keyboard reaches Delete after Revert on a row, opens the dialog with Enter, and Tab stays inside it', async ({ page }) => {
    await answerReads(page);
    await openCheckpoints(page);
    const button = deleteButton(page, 'Before AY insert');
    await button.focus();
    await page.keyboard.press('Enter');
    const dialog = dialogOf(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep checkpoint' })).toBeFocused();
    for (let step = 0; step < 4; step += 1) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    }
  });
});
