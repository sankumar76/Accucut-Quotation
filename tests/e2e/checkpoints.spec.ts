import { expect, type Locator, type Page } from '@playwright/test';

import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { ADMIN_STATE, SIGNED_IN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * STORY-08.06 (AC-2 to AC-4, AC-7, AC-9, AC-10; FR-077, FR-078, FR-080; NFR-016 to NFR-018): SCR-21 "Checkpoints and versions" at 360x800, 768x1024 and 1366x768 on the development server, as the E2E Admin (the saved
 * browser state of the set-up project). The words are the UX spec's and the story's, written out here and not imported. Each case opens one page and scans axe at most once.
 *
 * What is checked: the Default state (the current configuration card, the list newest first, a Revert on every row but the one that names the current version, the table inside its own named focusable region from 768 px
 * and cards below it, no sideways scroll, axe 0); Name missing (the sentence under the field, no request sent); Saved and a name that is taken; the revert dialog (an alertdialog that says what happens, a labelled
 * password with a hint, the safe button holding focus, a wrong password announced under the field and emptied, a right one closing the dialog with the sentence and the undo, focus on the page heading); the undo
 * (a revert like any other, the password asked again, on the version the revert made); the keyboard; Loading, Error with "Try again", and Empty; and the Lead, who is refused (403) on the page and on all three routes.
 *
 * **The lists and the writes are answered by the test, never stored**: the three projects share one database, a real save or revert would add a version and a checkpoint every other spec sees, and wrong passwords would
 * count against the one Admin's step-up for every other spec. The real list, save, revert, the order of the refusals, the audit entry, the throttle and the races are
 * `tests/integration/config/checkpoints-revert.test.ts` and `tests/unit/config-checkpoint-routes.test.ts`; that a revert leaves every estimate as it was is `checkpoints-estimates.test.ts`.
 */

const WRONG = 'Not-the-right-1!';
const RIGHT = 'Invented-right-password-1';
const id = (n: number): string => `00000000-0000-4000-8000-0ddd${String(n).padStart(8, '0')}`;

/** The mock-up's own story: "Before AY insert" is version 7, a formula edit made version 8, a revert made version 9, which is current; a revert now would make version 10. Newest first. */
// `current` and `protected` are the server's (AQP-670): the screen compares nothing.
const MASTERS = { kind: 'MANUAL', scope: 'configuration-and-masters', protected: false } as const;
const ROWS = [
  { id: id(3), name: 'After rework column', versionNumber: 9, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Meera Iyer', ...MASTERS, current: true },
  { id: id(2), name: 'Before AY insert', versionNumber: 7, savedAt: '2026-11-01T11:30:00.000Z', savedBy: 'Meera Iyer', ...MASTERS, current: false },
  { id: id(1), name: 'Original configuration', versionNumber: 1, savedAt: '2026-10-20T04:30:00.000Z', savedBy: null, kind: 'MANUAL', scope: 'configuration-only', current: false, protected: true },
];
const SAME_STATE = (earlier: string): Answer => ({
  status: 409,
  body: { type: 'about:blank', title: 'This state already has a checkpoint.', status: 409, code: 'CHECKPOINT_SAME_STATE', requestId: 'req-00000000', sameAs: { id: id(3), name: earlier } },
});
const CURRENT = { number: 9, savedBy: 'Meera Iyer', savedAt: '2026-11-02T06:00:00.000Z', estimatesInUse: 3 };

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

const problem = (status: number, code: string, title: string, extra: Record<string, unknown> = {}): Answer => ({ status, body: { type: 'about:blank', title, status, code, requestId: 'req-00000000', ...extra } });
const WRONG_PASSWORD = problem(422, 'STEP_UP_FAILED', 'That password is not correct.');
const NAME_TAKEN = problem(409, 'CHECKPOINT_NAME_TAKEN', 'A checkpoint with this name already exists. Names must be unique.', { where: 'listed' });
const NAME_IN_DELETED = problem(409, 'CHECKPOINT_NAME_TAKEN', 'A checkpoint with this name is in Deleted checkpoints.', { where: 'deleted' });
const COUNTS = (changed: number, added: number, removed: number) => ({ changed, added, removed });
const MASTER_COUNTS = { processRates: COUNTS(2, 0, 0), customerRates: COUNTS(0, 0, 0), materials: COUNTS(1, 1, 1), treatments: COUNTS(0, 2, 0), exchangeRates: COUNTS(3, 0, 0) };
const ESTIMATE_COUNTS = { draft: 2, prepared: 1, lockedBlocked: 2 };
/** An opaque identity of the master data: the check answers it, and the revert sends it back as its base. All invented. */
const MASTER_STATE = 'ab'.repeat(32);
const REVERTED: Answer = { status: 200, body: { scope: 'configuration-and-masters', configuration: { copiedFrom: 7, version: 10 }, masters: MASTER_COUNTS, estimates: ESTIMATE_COUNTS, undoCheckpointId: id(9) } };
const FAILED_CHECK = problem(503, 'DATABASE_BUSY', 'The portal is busy.');

/** The revert preview's answers (CR-03, ADR-022 Addendum 1 point 1): counts, names and versions only, never a value. */
const PREVIEW_BASE = { configuration: null, masters: null, estimates: null, refusals: null } as const;
const READY = (checkpointId: string, name: string): Answer => ({
  status: 200,
  body: { checkpoint: { id: checkpointId, name, scope: 'configuration-and-masters' }, outcome: 'ready', base: { version: 9, masterState: MASTER_STATE }, ...PREVIEW_BASE, configuration: { copiedFrom: 7, newVersion: 10 }, masters: MASTER_COUNTS, estimates: ESTIMATE_COUNTS },
});
const READY_CONFIGURATION_ONLY = (checkpointId: string): Answer => ({
  status: 200,
  body: { checkpoint: { id: checkpointId, name: 'Original configuration', scope: 'configuration-only' }, outcome: 'ready', base: { version: 9, masterState: null }, ...PREVIEW_BASE, configuration: { copiedFrom: 1, newVersion: 10 } },
});
const NOTHING = (checkpointId: string, name: string): Answer => ({
  status: 200,
  body: { checkpoint: { id: checkpointId, name, scope: 'configuration-and-masters' }, outcome: 'nothing-to-revert', base: { version: 9, masterState: MASTER_STATE }, ...PREVIEW_BASE },
});
const REFUSED = (checkpointId: string, name: string): Answer => ({
  status: 200,
  body: {
    checkpoint: { id: checkpointId, name, scope: 'configuration-and-masters' },
    outcome: 'refused',
    base: { version: 9, masterState: MASTER_STATE },
    ...PREVIEW_BASE,
    refusals: {
      materialsInUse: { total: 14, rows: Array.from({ length: 10 }, (_, index) => ({ name: index === 0 ? 'Brushed grey sheet' : `Invented sheet ${String(index + 1)}`, openEstimates: 2 })) },
      nameCollisions: { total: 1, rows: [{ list: 'treatments', name: 'Textured grey' }] },
      fieldsWithoutRate: { total: 2, rows: [{ letter: 'AW', label: 'Foam Cost' }, { letter: 'AX', label: 'Soft Anodize Cost' }] },
    },
  },
});

const fulfil = (route: Parameters<Parameters<Page['route']>[1]>[0], answer: Answer) =>
  route.fulfill({ status: answer.status, contentType: answer.status < 300 ? 'application/json' : 'application/problem+json', body: JSON.stringify(answer.body) });

/** Answers the two reads (`GET /config/checkpoints`, `GET /config/current`) with the mock-up's data; `list` may be another answer, and `delayMs` holds the list back. */
async function answerReads(page: Page, options: { readonly list?: Answer | ReadonlyArray<Answer>; readonly delayMs?: number } = {}): Promise<{ readonly reads: { count: number; failing: boolean } }> {
  // `failing` answers every list read with a server error until the test turns it off (the dev server reads twice on mount, so "the first read fails" would not hold).
  const reads = { count: 0, failing: false };
  const lists = options.list === undefined ? [{ status: 200, body: { checkpoints: ROWS } }] : Array.isArray(options.list) ? options.list : [options.list];
  await page.route('**/api/v1/config/current', (route) => fulfil(route, { status: 200, body: CURRENT }));
  await page.route('**/api/v1/config/checkpoints', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    reads.count += 1;
    if (reads.failing) return fulfil(route, { status: 500, body: {} });
    if (options.delayMs !== undefined) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    return fulfil(route, lists[Math.min(reads.count, lists.length) - 1] ?? { status: 500, body: {} });
  });
  return { reads };
}

/** Answers the save (`POST /config/checkpoints`) in turn, the last answer repeating. Returns what the browser sent. */
async function answerSave(page: Page, answers: ReadonlyArray<Answer>): Promise<{ readonly sent: unknown[] }> {
  const sent: unknown[] = [];
  await page.route('**/api/v1/config/checkpoints', (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    sent.push(route.request().postDataJSON());
    return fulfil(route, answers[Math.min(sent.length, answers.length) - 1] ?? { status: 500, body: {} });
  });
  return { sent };
}

/** Answers the check that opens the revert dialog (`GET /config/checkpoints/{id}/revert-preview`) for each checkpoint in turn, the last answer repeating; `delayMs` holds each answer back. Returns the paths asked. */
/** `failing` answers every check with a server error until the test turns it off (the development server asks twice on mount, so "the first answer fails" would not hold). */
async function answerPreview(page: Page, byId: Readonly<Record<string, ReadonlyArray<Answer>>>, delayMs = 0, control: { failing: boolean } = { failing: false }): Promise<{ readonly paths: string[] }> {
  const paths: string[] = [];
  const counts = new Map<string, number>();
  await page.route('**/api/v1/config/checkpoints/*/revert-preview', async (route) => {
    const path = new URL(route.request().url()).pathname;
    paths.push(path);
    const checkpoint = path.split('/').at(-2) ?? '';
    const n = (counts.get(checkpoint) ?? 0) + 1;
    counts.set(checkpoint, n);
    const answers = byId[checkpoint] ?? [];
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    return fulfil(route, control.failing ? FAILED_CHECK : (answers[Math.min(n, answers.length) - 1] ?? { status: 500, body: {} }));
  });
  return { paths };
}

/** Answers the revert (`POST /config/checkpoints/{id}/revert`) in turn, the last answer repeating. Returns the path and body of each request. */
async function answerRevert(page: Page, answers: ReadonlyArray<Answer>): Promise<{ readonly sent: Array<{ readonly path: string; readonly body: unknown }> }> {
  const sent: Array<{ path: string; body: unknown }> = [];
  await page.route('**/api/v1/config/checkpoints/*/revert', (route) => {
    sent.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() });
    return fulfil(route, answers[Math.min(sent.length, answers.length) - 1] ?? { status: 500, body: {} });
  });
  return { sent };
}

const dialogOf = (page: Page): Locator => page.getByRole('alertdialog');
const revertButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Revert to ${name}` });

/** SCR-21 by its address, then its first reads, then React's handlers on the controls (a press before that is lost). */
async function openCheckpoints(page: Page): Promise<void> {
  await page.goto('/config/checkpoints');
  await expect(page.getByRole('heading', { level: 1, name: 'Checkpoints and versions' })).toBeVisible();
  await waitUntilHydrated(page, '#checkpoint-name', 'onChange');
  await expect(page.locator('[data-item-id]:visible').filter({ hasText: 'Before AY insert' }).first()).toBeVisible();
}

test.describe('the Admin', () => {
  test.use({ storageState: ADMIN_STATE });

  test('AC-3, AC-10: the Default state shows the current configuration, the list newest first with a Revert on every row but the current one, the table in its own named region or cards on a phone; no sideways scroll, axe 0', async ({ page }, testInfo) => {
    await answerReads(page);
    await openCheckpoints(page);
    await expect(page.getByRole('heading', { name: 'Current configuration' })).toBeVisible();
    await expect(page.getByRole('term').filter({ hasText: /^Configuration version$/ })).toBeVisible();
    // Exact: a card for the row of version 9 says "Saved 02/11/2026, 11:30 IST by Meera Iyer", which a part-text match would also find (strict mode).
    await expect(page.getByText('02/11/2026, 11:30 IST by Meera Iyer', { exact: true })).toBeVisible();
    await expect(page.getByText('3 estimates')).toBeVisible();

    // Newest first; the row that names version 9 has the tag "Current" and no Revert, the others have a Revert named for the checkpoint.
    const names = page.locator('[data-item-id]:visible').getByText(/^(After rework column|Before AY insert|Original configuration)$/);
    await expect(names).toHaveText(['After rework column', 'Before AY insert', 'Original configuration']);
    await expect(revertButton(page, 'After rework column')).toHaveCount(0);
    await expect(revertButton(page, 'Before AY insert')).toBeVisible();
    await expect(revertButton(page, 'Original configuration')).toBeVisible();
    await expect(page.locator('[data-item-id]:visible').getByText('Current', { exact: true })).toBeVisible();
    // The seed checkpoint (the server's `protected` flag) has no person: the mock-up (ux-spec 0.88) shows "Made when the portal was installed" with its date under it (after a comma on a card), no "by" line and no hidden words about a person. It is always kept. There is no "What it holds" column.
    const seed = page.locator('[data-item-id]:visible').filter({ hasText: 'Original configuration' });
    await expect(seed).toContainText(/Made when the portal was installed,?\s*20\/10\/2026, 10:00 IST/);
    await expect(seed).not.toContainText('No person');
    await expect(seed).not.toContainText(/\bby\b/);
    await expect(seed.getByText('Always kept')).toBeVisible();
    await expect(page.getByText('What it holds')).toHaveCount(0);
    await expect(page.getByText('Configuration version 7')).toHaveCount(0);

    const wide = (testInfo.project.use.viewport?.width ?? 0) >= 768;
    if (wide) await expect(page.getByRole('region', { name: 'Saved checkpoints, scrollable' })).toHaveAttribute('tabindex', '0');
    else await expect(page.getByRole('list', { name: 'Saved checkpoints' })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('DEF-250: the tab is named "Checkpoints", and a save with no answer says in an alert that it is not known whether it was saved', async ({ page }) => {
    await answerReads(page);
    await page.route('**/api/v1/config/checkpoints', (route) => (route.request().method() === 'POST' ? route.abort('failed') : route.fallback()));
    await openCheckpoints(page);
    await expect(page).toHaveTitle('Checkpoints · Accucut RFQ Portal');
    await page.getByLabel('Save as a checkpoint').fill('Another checkpoint');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    const alert = page.getByRole('alert').filter({ hasText: 'The portal did not answer.' });
    await expect(alert).toContainText('It is not known whether the checkpoint was saved. Look at the list before you try again.');
  });

  test('AC-C32-4: the help line says that a checkpoint holds the master data, and Save sends the name with confirmSameState false', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerSave(page, [{ status: 201, body: { ...ROWS[1], name: 'Another checkpoint' } }]);
    await openCheckpoints(page);
    await expect(page.getByText("A new version is made only when a formula is changed, a field is added or deleted, or you revert. A checkpoint also holds the master data: process rates, materials, exchange rates, the Treatment / Color list and each customer's own rates. A change to master data does not make a new version.")).toBeVisible();
    await expect(page.getByLabel('Save as a checkpoint')).toHaveAttribute('aria-describedby', 'checkpoint-name-hint checkpoint-name-help');
    // The screen compares nothing, so there is no notice before Save is pressed, however the rows look.
    await expect(page.getByRole('alert').filter({ hasText: 'This state already has a checkpoint.' })).toHaveCount(0);
    await page.getByLabel('Save as a checkpoint').fill('Another checkpoint');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Checkpoint "Another checkpoint" saved.' })).toBeVisible();
    expect(sent).toEqual([{ name: 'Another checkpoint', confirmSameState: false }]);
  });

  test('AC-C32-4: the same-state warning after Save names the earlier checkpoint (a 100-character name wraps), takes focus, replaces Save checkpoint with Save anyway and Do not save; Save anyway sends the confirmation; no sideways scroll, axe 0', async ({ page }) => {
    // The name has no space or hyphen to break at (RISK-028, NFR-016).
    const longName = 'Q'.repeat(100);
    await answerReads(page);
    const { sent } = await answerSave(page, [SAME_STATE(longName), { status: 201, body: { ...ROWS[1], name: 'Quote batch 12' } }]);
    await openCheckpoints(page);
    await page.getByLabel('Save as a checkpoint').fill('Quote batch 12');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();

    const warning = page.getByRole('alert').filter({ hasText: 'This state already has a checkpoint.' });
    await expect(warning).toBeVisible();
    await expect(warning).toContainText(`The fields, formulas and master data are the same as in checkpoint "${longName}". Save "Quote batch 12" anyway?`);
    await expect(warning).toBeFocused();
    await expect(page.getByRole('button', { name: 'Save checkpoint' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save anyway' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Do not save' })).toBeEnabled();
    const box = await warning.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    expect(sent).toEqual([{ name: 'Quote batch 12', confirmSameState: false }]);

    await page.getByRole('button', { name: 'Save anyway' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Checkpoint "Quote batch 12" saved.' })).toBeVisible();
    await expect(warning).toHaveCount(0);
    expect(sent).toEqual([
      { name: 'Quote batch 12', confirmSameState: false },
      { name: 'Quote batch 12', confirmSameState: true },
    ]);
  });

  test('AC-C32-4: Do not save takes the warning away and sends nothing; typing another name takes it away too and brings Save checkpoint back, and that name is sent without the confirmation', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerSave(page, [SAME_STATE('After rework column'), SAME_STATE('After rework column'), { status: 201, body: { ...ROWS[1], name: 'Quote batch 13' } }]);
    await openCheckpoints(page);
    const field = page.getByLabel('Save as a checkpoint');
    await field.fill('Quote batch 12');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    const warning = page.getByRole('alert').filter({ hasText: 'This state already has a checkpoint.' });
    await expect(warning).toBeVisible();
    await page.getByRole('button', { name: 'Do not save' }).click();
    await expect(warning).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save checkpoint' })).toBeVisible();
    await expect(field).toHaveValue('Quote batch 12');
    expect(sent).toHaveLength(1);

    // The same refusal again, then another name: the answer belonged to the earlier name.
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(warning).toBeVisible();
    await field.fill('Quote batch 13');
    await expect(warning).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save anyway' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Checkpoint "Quote batch 13" saved.' })).toBeVisible();
    expect(sent).toEqual([
      { name: 'Quote batch 12', confirmSameState: false },
      { name: 'Quote batch 12', confirmSameState: false },
      { name: 'Quote batch 13', confirmSameState: false },
    ]);
  });

  test('AC-2, AC-10: Name missing says "Enter a name for this checkpoint." under the field, puts focus on it and sends nothing', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerSave(page, [{ status: 201, body: ROWS[1] }]);
    await openCheckpoints(page);
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    const field = page.getByLabel('Save as a checkpoint');
    await expect(page.getByText('Enter a name for this checkpoint.')).toBeVisible();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toBeFocused();
    // Name missing is drawn like the other refusals of the name: the notice above the form, and no link.
    await expect(page.getByRole('alert').filter({ hasText: 'Choose a different name.' })).toContainText('Nothing was saved.');
    await expect(page.getByRole('link', { name: 'Open Deleted checkpoints' })).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test('AC-2, AC-10: a name that is taken is the server\'s sentence under the field; the next try is saved, announced politely, and the field is emptied', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerSave(page, [NAME_TAKEN, { status: 201, body: { ...ROWS[1], name: 'After rework column 2' } }]);
    await openCheckpoints(page);
    const field = page.getByLabel('Save as a checkpoint');
    await field.fill('  after rework   column ');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(page.getByText('A checkpoint with this name already exists. Names must be unique.')).toBeVisible();
    await expect(field).toBeFocused();
    // The danger notice of ux-spec 0.87 stands above the form, and a name in the list has no link (DL-959).
    await expect(page.getByRole('alert').filter({ hasText: 'Choose a different name.' })).toContainText('Nothing was saved.');
    await expect(page.getByRole('link', { name: 'Open Deleted checkpoints' })).toHaveCount(0);
    // The name is sent trimmed and with single spaces, so the server compares what will be stored.
    expect(sent).toEqual([{ name: 'after rework column', confirmSameState: false }]);

    await field.fill('After rework column 2');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Checkpoint "After rework column 2" saved.' })).toBeVisible();
    await expect(field).toHaveValue('');
    expect(sent).toEqual([
      { name: 'after rework column', confirmSameState: false },
      { name: 'After rework column 2', confirmSameState: false },
    ]);
  });

  test('DL-959: a name that is in Deleted checkpoints is the delivery lead\'s sentence under the field and a notice with the link Open Deleted checkpoints (to the Deleted checkpoints address), which typing another name takes away', async ({ page }) => {
    await answerReads(page);
    const { sent } = await answerSave(page, [NAME_IN_DELETED]);
    await openCheckpoints(page);
    const field = page.getByLabel('Save as a checkpoint');
    await field.fill('Before AY insert');
    await page.getByRole('button', { name: 'Save checkpoint' }).click();
    await expect(page.getByText('A checkpoint with this name is in Deleted checkpoints.')).toBeVisible();
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    const notice = page.getByRole('alert').filter({ hasText: 'Choose a different name.' });
    await expect(notice).toContainText('Nothing was saved.');
    const link = notice.getByRole('link', { name: 'Open Deleted checkpoints' });
    await expect(link).toHaveAttribute('href', '/config/checkpoints/deleted');
    expect(sent).toEqual([{ name: 'Before AY insert', confirmSameState: false }]);
    // Typing another name takes the refusal away, the notice and the link with it.
    await field.fill('Before AY insert 2');
    await expect(page.getByRole('link', { name: 'Open Deleted checkpoints' })).toHaveCount(0);
    await expect(page.getByText('Choose a different name.')).toHaveCount(0);
  });

  test('AC-C35-1, AC-C35-3, AC-C35-7: Revert opens at once and checks; the counts come before the password; a wrong password is announced under the field and emptied; the right one is sent on the base the check showed, closes the dialog and moves focus to the success notice with its counts and "Undo this revert"; axe 0', async ({ page }) => {
    await answerReads(page);
    const checks = await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')] });
    const { sent } = await answerRevert(page, [WRONG_PASSWORD, REVERTED]);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('heading', { name: 'Revert to "Before AY insert"?' })).toBeVisible();
    await expect(dialog).toContainText('The fields and formulas and the master data go back to the way they were when this checkpoint was saved.');
    await expect(dialog).toHaveCSS('max-width', '720px');
    await expect(dialog.getByRole('heading', { name: 'Undo', exact: true })).toBeVisible();
    await expect(dialog).toContainText('Fields and formulas: version 7 is copied as a new version 10.');
    const counts = dialog.getByRole('table', { name: 'Master data this revert changes, counts only' });
    await expect(counts.getByRole('row')).toHaveCount(6);
    await expect(counts.getByRole('columnheader').first()).toHaveText('Master list');
    await expect(dialog.getByRole('region', { name: 'Master data this revert changes, counts only, scrollable' })).toHaveAttribute('tabindex', '0');
    // The row is a row header and one cell for each count: the cells carry no spacing between them, so they are read one by one.
    await expect(counts.getByRole('row', { name: /^Materials/ }).getByRole('cell')).toHaveText(['1', '1', '1']);
    await expect(dialog).toContainText('2 Draft estimates and 1 Prepared estimate use master data that changes.');
    await expect(dialog).toContainText('2 estimates that are Approved or Quoted use a material that is removed.');
    // No value is shown anywhere: counts and names only.
    expect(await dialog.innerText()).not.toMatch(/[$€£₹]|\d+\.\d{2}/);
    // The development server mounts an effect twice, so the check may be asked for twice: it is the same read of the same checkpoint.
    expect([...new Set(checks.paths)]).toEqual([`/api/v1/config/checkpoints/${id(2)}/revert-preview`]);
    const password = dialog.getByLabel('Your password');
    await expect(password).toHaveAttribute('aria-describedby', /revert-password-hint/);
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toBeDisabled();
    // The polite line says how the check ended, and the state of the check chooses it (not the password's phase).
    const checkDone = dialog.getByRole('status');
    await expect(checkDone).toHaveText('The check is done. What this revert changes is below.');
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    // A wrong password: the server's sentence and what to do, under the field, which is empty and has focus again; nothing changed and the dialog stays.
    await password.fill(WRONG);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    await expect(dialog.getByText('That password is not correct. Try again.')).toBeVisible();
    await expect(password).toBeFocused();
    await expect(password).toHaveValue('');
    await expect(checkDone).toHaveText('The check is done. What this revert changes is below.');
    expect(sent.map((request) => request.body)).toEqual([{ password: WRONG, baseVersion: 9, baseMasterState: MASTER_STATE }]);
    expect(sent[0]?.path).toBe(`/api/v1/config/checkpoints/${id(2)}/revert`);

    // The right one, sent with Enter: the dialog closes, the success notice shows the revert's own counts and the undo, and focus is on the notice.
    await password.fill(RIGHT);
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    const notice = page.getByRole('status').filter({ hasText: 'Reverted to "Before AY insert". The configuration is now version 10.' });
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('Process rates: 2 changed, 0 added, 0 removed');
    await expect(notice).toContainText('Estimates are unchanged. 2 Draft estimates and 1 Prepared estimate use the restored values from their next Calculate.');
    await expect(page.getByRole('button', { name: 'Undo this revert' })).toBeVisible();
    await expect(notice.locator('xpath=..')).toBeFocused();
    expect(sent.map((request) => request.body)).toEqual([
      { password: WRONG, baseVersion: 9, baseMasterState: MASTER_STATE },
      { password: RIGHT, baseVersion: 9, baseMasterState: MASTER_STATE },
    ]);
  });

  test('AC-C35-1: Checking draws a polite status, placeholder rows and a disabled Revert with no password; a failed check says it was only a check and offers Try again, which returns to Checking with focus on Keep the current state', async ({ page }) => {
    await answerReads(page);
    const control = { failing: true };
    const checks = await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')] }, 600, control);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await expect(dialog.getByText('Checking what this revert would change. This check does not change anything.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toBeDisabled();
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);

    const failed = dialog.getByRole('alert').filter({ hasText: 'We could not check what this revert would change.' });
    await expect(failed).toContainText('This was only a check: nothing was changed, and your password was not asked for. Try again.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    control.failing = false;
    await dialog.getByRole('button', { name: 'Try again' }).click();
    await expect(dialog.getByText('Checking what this revert would change.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeVisible();
    // One check when the dialog opened (two on the development server, which mounts an effect twice) and one for Try again.
    expect(checks.paths.length).toBeGreaterThanOrEqual(2);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-C35-2: a refused answer shows the three groups with names, "and N more" when there are more, no password and no Revert, and only Back to the list', async ({ page }) => {
    await answerReads(page);
    await answerPreview(page, { [id(2)]: [REFUSED(id(2), 'Before AY insert')] });
    const { sent } = await answerRevert(page, [REVERTED]);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('heading', { name: 'Cannot revert to "Before AY insert" yet' })).toBeVisible();
    await expect(dialog).toContainText('The revert has not started, and your password was not asked for. Fix the points below, then try again.');
    await expect(dialog.getByRole('status')).toHaveText('The check is done. Cannot revert yet. The points to fix are below.');
    await expect(dialog.getByRole('heading', { name: 'A material that this checkpoint does not have is in use' })).toBeVisible();
    await expect(dialog).toContainText('Brushed grey sheet: used by 2 open estimates');
    await expect(dialog).toContainText('and 4 more. Fix these first, then try again to see the rest.');
    await expect(dialog.getByRole('heading', { name: 'A name would be used twice' })).toBeVisible();
    await expect(dialog).toContainText('Treatment "Textured grey": a treatment with this name was added since');
    await expect(dialog.getByRole('heading', { name: 'A field reads a rate that the Process master no longer has' })).toBeVisible();
    await expect(dialog).toContainText('Excel column AW Foam Cost');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Back to the list' })).toBeFocused();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    await dialog.getByRole('button', { name: 'Back to the list' }).click();
    await expect(dialog).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test('AC-C35-1, AC-C35-6: "Nothing to revert" says what the revert would do, with Back to the list and no password; a Configuration only checkpoint has the one note and no counts', async ({ page }) => {
    await answerReads(page);
    await answerPreview(page, { [id(2)]: [NOTHING(id(2), 'Before AY insert')], [id(1)]: [READY_CONFIGURATION_ONLY(id(1))] });
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('heading', { name: 'Nothing to revert' })).toBeVisible();
    // The title of the notice and its sentence are two elements (the mock-up draws them so), so each is read on its own.
    await expect(dialog).toContainText('Nothing to revert.');
    await expect(dialog).toContainText('A revert to this checkpoint would change nothing.');
    await expect(dialog.getByRole('status')).toHaveText('The check is done. Nothing to revert.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Back to the list' }).click();
    await expect(dialog).toHaveCount(0);

    await revertButton(page, 'Original configuration').click();
    await expect(dialog.getByRole('heading', { name: 'Revert to "Original configuration"?' })).toBeVisible();
    await expect(dialog).toContainText('Configuration only: master data is not changed.');
    await expect(dialog).toContainText('Only the fields and formulas go back; the rates, materials and lists stay as they are now.');
    await expect(dialog.getByRole('table')).toHaveCount(0);
    await expect(dialog.getByLabel('Your password')).toBeVisible();
    // The note is said in the dialog and nowhere else on the screen.
    await expect(page.locator('[data-item-id]:visible').getByText('Configuration only')).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('AC-C35-3: a base that changed shows "Something changed since you opened this.", drops the password, offers Back to the list only, reads nothing again and writes nothing; a pause shows the lock sentence with the shared pause sentence and disables the field', async ({ page }) => {
    const { reads } = await answerReads(page);
    await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')] });
    const { sent } = await answerRevert(page, [problem(409, 'REVERT_BASE_CHANGED', 'The configuration or the master data changed.'), problem(429, 'STEP_UP_LOCKED', 'Too many wrong passwords. Try again in 15 minutes.')]);
    await openCheckpoints(page);
    const readsBefore = reads.count;
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    const changed = dialog.getByRole('alert').filter({ hasText: 'Something changed since you opened this.' });
    await expect(changed).toContainText('Close this window and open Revert again to see the new counts. Nothing was changed.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toHaveCount(0);
    await expect(dialog).not.toContainText('The configuration or the master data changed while this window was open.');
    expect(reads.count).toBe(readsBefore);
    await dialog.getByRole('button', { name: 'Back to the list' }).click();
    await expect(dialog).toHaveCount(0);

    // Opening again checks again; the next answer is the pause.
    await revertButton(page, 'Before AY insert').click();
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    const locked = dialog.getByRole('alert').filter({ hasText: 'Too many wrong passwords.' });
    await expect(locked).toHaveText('Too many wrong passwords. Try again in 15 minutes. The state is unchanged. Other actions that ask for your password are paused for that time too.');
    // The alert is read out; Keep the current state holds focus (ux-spec 0.88 item 3: the field and Revert are disabled).
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toBeDisabled();
    expect(sent).toHaveLength(2);
    await expectNoAxeViolations(page);
  });

  test('AC-C35-4: "Undo this revert" opens the same dialog for the automatic checkpoint with the password asked again; when that checkpoint was deleted the check answers 404 and the page says "This undo point was deleted" with Back to the list and a link to Deleted checkpoints', async ({ page }) => {
    await answerReads(page);
    await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')], [id(9)]: [problem(404, 'CHECKPOINT_NOT_FOUND', 'That checkpoint is not in the list.')] });
    await answerRevert(page, [REVERTED]);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    await dialogOf(page).getByLabel('Your password').fill(RIGHT);
    await dialogOf(page).getByRole('button', { name: 'Revert', exact: true }).click();
    await page.getByRole('button', { name: 'Undo this revert' }).click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('heading', { name: 'This undo point was deleted' })).toBeVisible();
    await expect(dialog.getByRole('alert')).toContainText('The checkpoint that would undo this revert was deleted.');
    await expect(dialog).toContainText('Nothing was changed, and your password was not asked for.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Back to the list' })).toBeFocused();
    await expect(dialog.getByRole('link', { name: 'Open Deleted checkpoints' })).toHaveAttribute('href', '/config/checkpoints/deleted');
    await expectNoAxeViolations(page);
  });

  test('QLT-05 (#1213): a refusal that comes after the password (a race) shows the same groups as the check, drops the password and Revert, writes nothing, and focus is on Back to the list', async ({ page }) => {
    const { reads } = await answerReads(page);
    await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')] });
    const groups = (REFUSED(id(2), 'Before AY insert').body as { readonly refusals: unknown }).refusals;
    const { sent } = await answerRevert(page, [problem(422, 'REVERT_REFUSED', 'This checkpoint cannot be restored as it is.', { refusals: groups })]);
    await openCheckpoints(page);
    const readsBefore = reads.count;
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Cannot revert to "Before AY insert" yet' })).toBeVisible();
    await expect(dialog).toContainText('The revert has not started, and your password was not checked. Fix the points below, then try again.');
    await expect(dialog.getByRole('status')).toHaveText('The revert has not started. The points to fix are below.');
    await expect(dialog.getByRole('heading', { name: 'A material that this checkpoint does not have is in use' })).toBeVisible();
    await expect(dialog).toContainText('Brushed grey sheet: used by 2 open estimates');
    await expect(dialog).toContainText('Treatment "Textured grey": a treatment with this name was added since');
    await expect(dialog).toContainText('Excel column AW Foam Cost');
    await expect(dialog).not.toContainText('This checkpoint cannot be restored as it is.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Revert', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Back to the list' })).toBeFocused();
    expect(sent).toHaveLength(1);
    expect(reads.count).toBe(readsBefore);
    await expectNoAxeViolations(page);
  });

  test('QLT-06 (#1213): the check answers 404 for a checkpoint that was deleted in another window: the dialog says so in the server\'s words, the list is read again so the row is gone, the notice of an earlier revert stays and focus goes to the page heading', async ({ page }) => {
    await answerReads(page);
    // The checkpoint is reverted to once. After that it is deleted "elsewhere" at the moment the check asks for it again: from then on the list is read without its row.
    let reverted = false;
    let deletedElsewhere = false;
    await page.route('**/api/v1/config/checkpoints', (route) =>
      route.request().method() === 'GET' && deletedElsewhere ? fulfil(route, { status: 200, body: { checkpoints: ROWS.filter((row) => row.id !== id(2)) } }) : route.fallback(),
    );
    await page.route('**/api/v1/config/checkpoints/*/revert-preview', (route) => {
      if (!reverted) return fulfil(route, READY(id(2), 'Before AY insert'));
      deletedElsewhere = true;
      return fulfil(route, problem(404, 'CHECKPOINT_NOT_FOUND', 'That checkpoint is not in the list.'));
    });
    await answerRevert(page, [REVERTED]);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    const dialog = dialogOf(page);
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    const notice = page.getByRole('status').filter({ hasText: 'Reverted to "Before AY insert". The configuration is now version 10.' });
    await expect(notice.locator('xpath=..')).toBeFocused();
    await expect(dialog).toHaveCount(0);
    reverted = true;

    await revertButton(page, 'Before AY insert').click();
    await expect(dialog.getByRole('alert')).toContainText('That checkpoint is not in the list.');
    await expect(dialog.getByLabel('Your password')).toHaveCount(0);
    // The list is read again behind the open dialog, where a role locator does not look. Wait for the row to leave the page: while it is there, "Back to the list" puts focus back on its Revert button.
    await expect(page.locator(`main [data-item-id="${id(2)}"]`)).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Back to the list' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1, name: 'Checkpoints and versions' })).toBeFocused();
    await expect(notice).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo this revert' })).toBeVisible();
    await expect(revertButton(page, 'Before AY insert')).toHaveCount(0);
    await expect(revertButton(page, 'Original configuration')).toBeVisible();
  });

  test('AC-C35-4 (QLT-07): "Undo this revert" that is not deleted opens the dialog for the automatic checkpoint, asks for the password again, and sends the undo to that checkpoint on the base of its own check', async ({ page }) => {
    const UNDO_NAME = 'Before revert to Before AY insert';
    await answerReads(page);
    await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')], [id(9)]: [READY(id(9), UNDO_NAME)] });
    const { sent } = await answerRevert(page, [REVERTED, REVERTED]);
    await openCheckpoints(page);
    await revertButton(page, 'Before AY insert').click();
    await dialogOf(page).getByLabel('Your password').fill(RIGHT);
    await dialogOf(page).getByRole('button', { name: 'Revert', exact: true }).click();
    await page.getByRole('button', { name: 'Undo this revert' }).click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('heading', { name: `Revert to "${UNDO_NAME}"?` })).toBeVisible();
    await expect(dialog.getByLabel('Your password')).toHaveValue('');
    await dialog.getByLabel('Your password').fill(RIGHT);
    await dialog.getByRole('button', { name: 'Revert', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.path).toBe(`/api/v1/config/checkpoints/${id(9)}/revert`);
    expect(sent[1]?.body).toEqual({ password: RIGHT, baseVersion: 9, baseMasterState: MASTER_STATE });
  });

  test('AC-C35-5: the list marks Current, Automatic, Always kept and "Made when the portal was installed" come from the server\'s flags, there is no Revert on the Current row and no "What it holds" anywhere, and nothing scrolls sideways', async ({ page }) => {
    await answerReads(page, { list: { status: 200, body: { checkpoints: [{ ...ROWS[0] }, { ...ROWS[1], id: id(4), name: `Before revert to 'Before AY insert', 02/11/2026, 11:30 IST`, kind: 'AUTO_BEFORE_REVERT' }, ROWS[1], ROWS[2]] } } });
    await openCheckpoints(page);
    const visible = page.locator('[data-item-id]:visible');
    await expect(visible.filter({ hasText: 'After rework column' }).getByText('Current', { exact: true })).toBeVisible();
    await expect(visible.filter({ hasText: 'After rework column' }).getByRole('button', { name: /^Revert/ })).toHaveCount(0);
    await expect(visible.filter({ hasText: `Before revert to 'Before AY insert'` }).getByText('Automatic', { exact: true })).toBeVisible();
    await expect(visible.filter({ hasText: 'Original configuration' }).getByText('Always kept', { exact: true })).toBeVisible();
    await expect(visible.filter({ hasText: 'Original configuration' })).toContainText('Made when the portal was installed');
    await expect(page.getByText('What it holds')).toHaveCount(0);
    await expect(page.getByText('Configuration only')).toHaveCount(0);
    await expect(page.getByText('Configuration version 7')).toHaveCount(0);
    for (const button of await visible.getByRole('button', { name: /^Revert/ }).all()) expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(36);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-C35-7: keyboard only: Revert opens with Enter, the safe button holds focus while the check answers and after it, and Escape closes with nothing sent and focus back on the Revert that opened it', async ({ page }) => {
    await answerReads(page);
    await answerPreview(page, { [id(2)]: [READY(id(2), 'Before AY insert')] }, 300);
    const { sent } = await answerRevert(page, [REVERTED]);
    await openCheckpoints(page);
    const button = revertButton(page, 'Before AY insert');
    await button.focus();
    await page.keyboard.press('Enter');
    const dialog = dialogOf(page);
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await expect(dialog.getByLabel('Your password')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep the current state' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
    expect(sent).toEqual([]);
  });

  test('AC-10: Loading shows a polite status while the list is on its way, then the Empty state "No checkpoints yet"', async ({ page }) => {
    await answerReads(page, { list: { status: 200, body: { checkpoints: [] } }, delayMs: 900 });
    await page.goto('/config/checkpoints');
    await expect(page.getByRole('heading', { level: 1, name: 'Checkpoints and versions' })).toBeVisible();
    await expect(page.getByText('Loading checkpoints')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No checkpoints yet' })).toBeVisible();
    await expect(page.getByText('Save one before you change formulas or master data, so you can go back.')).toBeVisible();
  });

  test('AC-10: Error shows "We could not load the checkpoints" with "Try again", which reads again and shows the list', async ({ page }) => {
    const { reads } = await answerReads(page);
    reads.failing = true;
    await page.goto('/config/checkpoints');
    await expect(page.getByRole('heading', { name: 'We could not load the checkpoints' })).toBeVisible();
    reads.failing = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('[data-item-id]:visible').filter({ hasText: 'Before AY insert' }).first()).toBeVisible();
  });
});

test.describe('the Lead', () => {
  test.use({ storageState: SIGNED_IN_STATE });

  test('AC-9: is refused (403) on the page and on all three routes, and the menu offers no Checkpoints', async ({ page }) => {
    await page.goto('/config/fields');
    await expect(page.getByText('View only.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Checkpoints' })).toHaveCount(0);
    const refusedPage = await page.goto('/config/checkpoints');
    expect(refusedPage?.status()).toBe(403);
    const origin = new URL(page.url()).origin;
    expect((await page.request.get('/api/v1/config/checkpoints')).status()).toBe(403);
    expect((await page.request.post('/api/v1/config/checkpoints', { headers: { origin }, data: { name: 'Invented' } })).status()).toBe(403);
    expect((await page.request.post(`/api/v1/config/checkpoints/${id(1)}/revert`, { headers: { origin }, data: { password: RIGHT, baseVersion: 1, baseMasterState: null } })).status()).toBe(403);
  });
});
