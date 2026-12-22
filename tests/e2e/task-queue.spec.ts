import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { z } from 'zod';

import { createDisposableUser, E2E_LEAD, E2E_PASSWORD, expectOnQueue, signInThroughThePage, useFreshAddress } from './support/auth';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET, waitUntilHydrated } from './support/design-system';
import { seedQueueTask, type SeededQueueTask } from './support/queue';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';
import { isTouchLayout } from './support/touch-link';

/**
 * STORY-04.02 T6, T7 (AC-1 to AC-8): SCR-03 "Task queue" and "My tasks", at 360x800, 768x1024 and 1366x768 on the development server. Each test of an Engineer signs in as
 * a person of its own, whose tasks it puts into the database in any state (`support/queue.ts`), so what the person sees is known whatever other specs have assigned.
 * The Lead's tests use the saved browser state of the set-up project. The words are the UX spec's and the story's, written out here and not imported, so a changed
 * sentence fails a test. What the queries return on real rows is judged in `tests/integration/tasks/queue.test.ts`. Every name and path is invented.
 */

const DAY_MS = 86_400_000;
const NOTE = 'Sorted by deadline, earliest first. Overdue tasks stay in Open as well.';
const MINIMUM_LG = 1024;
const MINIMUM_MD = 768;

const visibleCodes = (page: Page): Promise<string[]> =>
  page.locator('[data-task-code]:visible').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-task-code') ?? ''));
const widthOf = (page: Page): number => page.viewportSize()?.width ?? 0;
const tab = (page: Page, name: string): Locator => page.getByRole('tab', { name: new RegExp(`^${name}`) });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

/** Signs in as a new Engineer, who has no task yet. */
async function signInAsNewEngineer(page: Page, testInfo: TestInfo): Promise<{ readonly id: string; readonly name: string }> {
  await page.context().clearCookies();
  const person = await createDisposableUser('queue', testInfo);
  await page.goto('/sign-in');
  await signInThroughThePage(page, person.email, E2E_PASSWORD);
  await expectOnQueue(page, 'My tasks');
  return person;
}

/** Signs in as a new Engineer after `seed` has put tasks in the database for them, and waits until the tabs are live. Returns the person and what `seed` returned. */
async function openQueueAs<T>(page: Page, testInfo: TestInfo, seed: (engineerId: string) => Promise<T>): Promise<{ readonly person: { readonly id: string; readonly name: string }; readonly seeded: T }> {
  await page.context().clearCookies();
  const person = await createDisposableUser('queue', testInfo);
  const seeded = await seed(person.id);
  await page.goto('/sign-in');
  await signInThroughThePage(page, person.email, E2E_PASSWORD);
  await expectOnQueue(page, 'My tasks');
  await waitUntilHydrated(page, '[role="tab"]', 'onMouseDown');
  return { person, seeded };
}

interface SeededSet {
  readonly lateNight: SeededQueueTask;
  readonly earlyMorning: SeededQueueTask;
  readonly overdue: SeededQueueTask;
  readonly closed: SeededQueueTask;
}

/** Two open tasks with the deadlines of AC-6 (23:30 IST and 03:00 IST, which is the evening before in UTC), one overdue and one closed. */
async function seedFour(engineerId: string): Promise<SeededSet> {
  const now = Date.now();
  return {
    lateNight: await seedQueueTask(engineerId, '2030-03-05T18:00:00.000Z', 'DRAFT', 'E2E late night'),
    earlyMorning: await seedQueueTask(engineerId, '2030-03-05T21:30:00.000Z', 'PREPARED', 'E2E early morning'),
    overdue: await seedQueueTask(engineerId, new Date(now - 3 * DAY_MS).toISOString(), 'DRAFT', 'E2E overdue'),
    closed: await seedQueueTask(engineerId, new Date(now - 10 * DAY_MS).toISOString(), 'APPROVED', 'E2E closed'),
  };
}

/** WCAG 2.5.8 (target size, minimum): 24 CSS px, the least a control is with a mouse. NFR-017's 44 px is for a touch layout. */
const MOUSE_TARGET = 24;
/** Half a pixel: layout rounds to a fraction of a pixel. */
const TOLERANCE = 0.5;
/** One pixel: two boxes on one line may differ by this much in the middle. */
const SAME_LINE = 1;
const DRIVE_PATH = 'D:\\Invented\\Projects\\RFQ-queue';
const LONG_PATH = `\\\\invented-server\\invented-share\\${'RFQ-with-a-very-long-folder-name-'.repeat(4)}end`;

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** What one visible folder block of a row looks like on the page (DEF-218): its own box, its path, its two controls (the link is null for a path that has none) and the cell or card it sits in. */
interface FolderBlockReading {
  readonly block: Box;
  readonly path: Box;
  readonly actions: Box;
  readonly link: Box | null;
  readonly copy: Box;
  readonly holder: Box;
  readonly linkText: string | null;
  readonly pathIsInsideALink: boolean;
}

/** Reads every folder block that is on the page now (a hidden column or the other layout's copy is not). */
const readFolderBlocks = (page: Page): Promise<ReadonlyArray<FolderBlockReading>> =>
  page.locator('[data-folder-block]:visible').evaluateAll((blocks) =>
    blocks.map((block) => {
      const box = (element: Element): Box => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      };
      const path = block.querySelector('[data-folder-path]');
      const actions = block.querySelector('[data-folder-actions]');
      const link = block.querySelector('a');
      const copy = block.querySelector('button');
      const holder = block.closest('td, li');
      if (path === null || actions === null || copy === null || holder === null) throw new Error('A folder block is missing its path, its actions, its Copy path button or its row.');
      return {
        block: box(block),
        path: box(path),
        actions: box(actions),
        link: link === null ? null : box(link),
        copy: box(copy),
        holder: box(holder),
        linkText: link === null ? null : (link.textContent ?? '').trim(),
        pathIsInsideALink: path.closest('a') !== null,
      };
    }),
  );

const middleOf = (box: Box): number => (box.top + box.bottom) / 2;

test.describe('an Engineer', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('AC-1, AC-3, AC-6: the Open, Closed and Overdue tabs with counts, the sort note, only their own tasks by deadline, and the deadlines in IST', async ({ page }, testInfo) => {
    const { seeded: own } = await openQueueAs(page, testInfo, async (id) => {
      const set = await seedFour(id);
      // Another Engineer's task, which must never appear.
      await seedQueueTask((await createDisposableUser('queue', testInfo)).id, '2030-03-01T10:00:00.000Z', 'DRAFT', 'E2E belongs to someone else');
      return set;
    });

    await expect(tab(page, 'Open')).toHaveText('Open3');
    await expect(tab(page, 'Closed')).toHaveText('Closed1');
    await expect(tab(page, 'Overdue')).toHaveText('Overdue1');
    await expect(page.getByText(NOTE)).toBeVisible();
    // Earliest deadline first: the overdue task, then 23:30 IST, then 03:00 IST the next day. The overdue task is in Open as well.
    await expect.poll(() => visibleCodes(page)).toEqual([own.overdue.code, own.lateNight.code, own.earlyMorning.code]);
    await expect(page.locator('[data-task-code]:visible', { hasText: own.lateNight.code })).toContainText('05/03/2030, 23:30 IST');
    await expect(page.locator('[data-task-code]:visible', { hasText: own.earlyMorning.code })).toContainText('06/03/2030, 03:00 IST');
    await expect(page.getByText('E2E belongs to someone else')).toHaveCount(0);

    await tab(page, 'Closed').click();
    await expect.poll(() => visibleCodes(page)).toEqual([own.closed.code]);
    await tab(page, 'Overdue').click();
    await expect.poll(() => visibleCodes(page)).toEqual([own.overdue.code]);
  });

  test('AC-3: the task code is the one link to the task, the Engineer has no Engineer or Customer column and no Assign button, and the folder has Copy path', async ({ page, context }, testInfo) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { seeded: task } = await openQueueAs(page, testInfo, (id) => seedQueueTask(id, '2030-03-05T18:00:00.000Z', 'DRAFT', 'E2E <b>markup</b> title'));

    const row = page.locator('[data-task-code]:visible');
    await expect(row.getByRole('link', { name: task.code })).toHaveAttribute('href', `/estimates/${task.code}`);
    await expect(row).toContainText('E2E <b>markup</b> title');
    await expect(page.getByRole('columnheader', { name: 'Engineer' })).toHaveCount(0);
    await expect(page.getByRole('columnheader', { name: 'Customer' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Assign task' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Assign task' })).toHaveCount(0);
    if (widthOf(page) >= MINIMUM_LG || widthOf(page) < MINIMUM_MD) {
      // DEF-218 (C-09): the path is plain text, and the link is "Open folder" under it, in the one block with Copy path.
      await expect(row.getByText('\\\\invented-server\\invented-share\\RFQ-queue')).toBeVisible();
      await expect(row.getByRole('link', { name: '\\\\invented-server\\invented-share\\RFQ-queue' })).toHaveCount(0);
      await expect(row.getByRole('link', { name: 'Open folder' })).toHaveAttribute('href', 'file:////invented-server/invented-share/RFQ-queue');
      await row.getByRole('button', { name: 'Copy path' }).click();
      await expect(page.getByText('Path copied to the clipboard.')).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('\\\\invented-server\\invented-share\\RFQ-queue');
    }
  });

  test('AC-7: no sideways scroll, a card for each task on a phone, Task, Deadline and Status on a tablet, controls of 44 px, and axe 0 violations', async ({ page }, testInfo) => {
    await openQueueAs(page, testInfo, seedFour);
    await expect.poll(() => visibleCodes(page).then((codes) => codes.length)).toBe(3);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    const width = widthOf(page);
    if (width < MINIMUM_MD) {
      await expect(page.locator('li[data-task-code]:visible')).toHaveCount(3);
      await expect(page.getByRole('table')).toBeHidden();
    } else {
      await expect(page.locator('tr[data-task-code]:visible')).toHaveCount(3);
      for (const name of ['Task', 'Deadline (IST)', 'Status']) await expect(page.getByRole('columnheader', { name })).toBeVisible();
      for (const name of ['Folder', 'Assigned by']) await expect(page.getByRole('columnheader', { name })).toHaveCount(width >= MINIMUM_LG ? 1 : 0);
    }
    for (const name of ['Open', 'Closed', 'Overdue']) expect((await tab(page, name).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    // NFR-017: 44 px on a touch layout; DEF-218: a compact control with a mouse from 1024 px, never under WCAG 2.5.8's 24 px.
    const touch = await isTouchLayout(page);
    for (const control of [...(await page.getByRole('button', { name: 'Copy path' }).all()), ...(await page.getByRole('link', { name: 'Open folder' }).all())]) {
      if (await control.isVisible()) expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual((touch ? TOUCH_TARGET : MOUSE_TARGET) - TOLERANCE);
    }
  });

  test('DEF-218 (C-09): the folder of every row is one block, the path as text with Open folder and Copy path under it, the same on every row, with targets of 44 px on touch and 24 px or more with a mouse', async ({ page }, testInfo) => {
    await openQueueAs(page, testInfo, async (id) => {
      await seedQueueTask(id, '2030-03-05T18:00:00.000Z', 'DRAFT', 'E2E short path');
      await seedQueueTask(id, '2030-03-06T18:00:00.000Z', 'DRAFT', 'E2E long path', E2E_LEAD.email, LONG_PATH);
      await seedQueueTask(id, '2030-03-07T18:00:00.000Z', 'DRAFT', 'E2E drive path', E2E_LEAD.email, DRIVE_PATH);
    });
    await expect.poll(() => visibleCodes(page).then((codes) => codes.length)).toBe(3);
    const width = widthOf(page);
    if (width >= MINIMUM_MD && width < MINIMUM_LG) {
      // The design hides the Engineer's Folder column on a tablet (the mock-up at 768 px): no block is on the page, and nothing is left half hidden.
      await expect(page.locator('[data-folder-block]:visible')).toHaveCount(0);
      return;
    }

    const blocks = await readFolderBlocks(page);
    expect(blocks, 'one block for each of the three tasks, and no second copy of the other layout').toHaveLength(3);
    const touch = await isTouchLayout(page);
    const least = touch ? TOUCH_TARGET : MOUSE_TARGET;
    const first = blocks[0];
    if (first === undefined) throw new Error('No block was read.');

    for (const [index, one] of blocks.entries()) {
      const where = `row ${index + 1} at ${width} px`;
      // One block: the path is text (not a link) and the controls are under it, on a line of their own, left edge to left edge.
      expect(one.pathIsInsideALink, `${where}: the path is plain text`).toBe(false);
      expect(one.actions.top, `${where}: the controls are under the path, not beside it`).toBeGreaterThanOrEqual(one.path.bottom - TOLERANCE);
      expect(Math.abs(one.path.left - one.block.left), `${where}: the path starts at the block's left edge`).toBeLessThanOrEqual(TOLERANCE);
      expect(Math.abs(one.actions.left - one.block.left), `${where}: the controls start at the block's left edge`).toBeLessThanOrEqual(TOLERANCE);
      // Inside its cell or card: nothing is cut off or pushed out.
      for (const [name, box] of [['path', one.path], ['Copy path', one.copy], ['Open folder', one.link]] as const) {
        if (box === null) continue;
        expect(box.right, `${where}: ${name} is inside its cell`).toBeLessThanOrEqual(one.holder.right + TOLERANCE);
        expect(box.left, `${where}: ${name} is inside its cell`).toBeGreaterThanOrEqual(one.holder.left - TOLERANCE);
      }
      // Even alignment: every block starts at the same left edge as the first one and the controls sit the same distance under the path.
      expect(Math.abs(one.block.left - first.block.left), `${where}: the same left edge as row 1`).toBeLessThanOrEqual(TOLERANCE);
      expect(Math.abs(one.actions.top - one.path.bottom - (first.actions.top - first.path.bottom)), `${where}: the controls are the same distance under the path as in row 1`).toBeLessThanOrEqual(SAME_LINE);
      // Targets (NFR-017 on touch, WCAG 2.5.8 with a mouse).
      expect(one.copy.bottom - one.copy.top, `${where}: Copy path is at least ${least} px high`).toBeGreaterThanOrEqual(least - TOLERANCE);
      if (one.link !== null) {
        expect(one.link.bottom - one.link.top, `${where}: Open folder is at least ${least} px high`).toBeGreaterThanOrEqual(least - TOLERANCE);
        expect(Math.abs(middleOf(one.link) - middleOf(one.copy)), `${where}: Open folder and Copy path are on one line`).toBeLessThanOrEqual(SAME_LINE);
        expect(one.link.right, `${where}: Open folder comes before Copy path`).toBeLessThanOrEqual(one.copy.left + TOLERANCE);
      }
    }

    // Two network paths have the link, the drive path has Copy path alone and no link.
    expect(blocks.map((one) => one.linkText)).toEqual(['Open folder', 'Open folder', null]);
    await expect(page.locator('[data-folder-block]:visible a')).toHaveCount(2);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-7: the tabs are a tablist, and the arrow keys move between them and show each tab\'s tasks', async ({ page }, testInfo) => {
    const { seeded: own } = await openQueueAs(page, testInfo, seedFour);

    await expect(page.getByRole('tablist', { name: 'Task queues' })).toBeVisible();
    await expect(page.getByRole('tabpanel')).toBeVisible();
    await tab(page, 'Open').focus();
    // FR-034 order: Open, Overdue, Closed, Ignored (DEF-103).
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'Overdue')).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => visibleCodes(page)).toEqual([own.overdue.code]);
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'Closed')).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => visibleCodes(page)).toEqual([own.closed.code]);
    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, 'Overdue')).toHaveAttribute('aria-selected', 'true');
    expect(await page.getByRole('tab').allTextContents().then((names) => names.map((name) => name.replace(/\d+$/, '')))).toEqual(['Open', 'Overdue', 'Closed', 'Ignored']);
  });

  test('AC-4: with no task, each tab says so in the Engineer\'s words, with no Assign button', async ({ page }, testInfo) => {
    await signInAsNewEngineer(page, testInfo);
    await waitUntilHydrated(page, '[role="tab"]', 'onMouseDown');
    await expect(page.getByText('Nothing assigned to you right now')).toBeVisible();
    await expect(page.getByText('When a Lead assigns you a task it appears here, with its folder and deadline.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Assign task' })).toHaveCount(0);
    await expectNoAxeViolations(page);
    await tab(page, 'Closed').click();
    await expect(page.getByText('No closed tasks yet')).toBeVisible();
    await tab(page, 'Overdue').click();
    await expect(page.getByText('Nothing is overdue')).toBeVisible();
  });

  test('AC-4: a tab that cannot be read shows "We could not load the tasks" with Try again, and Try again reads it', async ({ page }, testInfo) => {
    await signInAsNewEngineer(page, testInfo);
    await waitUntilHydrated(page, '[role="tab"]', 'onMouseDown');
    const failing = /\/api\/v1\/tasks\?tab=closed/;
    await page.route(failing, (route) => route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{}' }));
    await tab(page, 'Closed').click();
    const alert = page.getByRole('heading', { name: 'We could not load the tasks' });
    await expect(alert).toBeVisible();
    await expect(page.getByText('Check your connection and try again. Nothing was changed.')).toBeVisible();
    await expectNoAxeViolations(page);
    await page.unroute(failing);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('No closed tasks yet')).toBeVisible();
  });

  test('AC-2, AC-8: the API answers with their own tasks only, in a strict shape with no cost or rate, and refuses a filter that would widen it', async ({ page }, testInfo) => {
    const { person, seeded: otherCode } = await openQueueAs(page, testInfo, async (id) => {
      await seedFour(id);
      return (await seedQueueTask((await createDisposableUser('queue', testInfo)).id, '2030-03-01T10:00:00.000Z', 'DRAFT', 'E2E belongs to someone else')).code;
    });
    const response = await page.request.get(`${DEVELOPMENT_URL}/api/v1/tasks?tab=open&limit=200`);
    expect(response.status()).toBe(200);
    const body = z
      .strictObject({
        tab: z.literal('open'),
        tasks: z.array(
          z.strictObject({
            id: z.string(),
            code: z.string(),
            title: z.string().nullable(),
            engineer: z.strictObject({ id: z.string(), name: z.string() }),
            customerName: z.string().nullable(),
            folderPath: z.string(),
            folderUrl: z.string().nullable(),
            deadlineAt: z.string(),
            status: z.enum(['DRAFT', 'PREPARED', 'APPROVED']),
            assignedByName: z.string(),
            ignoredRemarks: z.string().nullable(),
          }),
        ),
        counts: z.strictObject({ open: z.number(), closed: z.number(), overdue: z.number(), ignored: z.number() }),
        nextCursor: z.string().nullable(),
        asOf: z.iso.datetime(),
      })
      .parse(await response.json());
    expect(body.tasks.map((task) => task.code)).not.toContain(otherCode);
    expect(new Set(body.tasks.map((task) => task.engineer.id))).toEqual(new Set([person.id]));
    expect(body.tasks).toHaveLength(3);
    expect(body.counts).toEqual({ open: 3, closed: 1, overdue: 1, ignored: 0 });
    for (const query of ['engineer=00000000-0000-4000-8000-000000000000', 'tab=all', 'limit=0', 'cursor=junk']) {
      expect((await page.request.get(`${DEVELOPMENT_URL}/api/v1/tasks?${query}`)).status(), query).toBe(422);
    }
    expect((await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, { headers: { origin: DEVELOPMENT_URL, 'content-type': 'application/json' }, data: {} })).status()).toBe(403);
  });
});

test.describe('a Lead', () => {
  test('AC-2, AC-3, AC-7: sees the tasks they assigned (STORY-04.06 default; the E2E Lead assigned this one) with the Engineer, Customer, Folder and Assigned by columns by width, "Not chosen yet", and the Assign task button', async ({ page }, testInfo) => {
    const engineer = await createDisposableUser('queue', testInfo);
    const seeded = await seedQueueTask(engineer.id, '2000-01-01T00:00:00.000Z', 'DRAFT', 'E2E lead view');
    await page.goto('/queue');
    await expectOnQueue(page, 'Task queue');
    await waitUntilHydrated(page, '[role="tab"]', 'onMouseDown');
    await expect(tab(page, 'Open')).toBeVisible();
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Assign task' }).first()).toBeVisible();
    // The earliest deadline is first, so this task is on the first page.
    const row = page.locator('[data-task-code]:visible', { hasText: seeded.code });
    await expect(row).toContainText(engineer.name);
    await expect(row).toContainText('Not chosen yet');
    // DEF-218: the folder is the same one block in the Task cell (or the card): the path as text, Open folder and Copy path under it.
    await expect(row.locator('[data-folder-block]')).toHaveCount(1);
    await expect(row.locator('[data-folder-block] [data-folder-path]')).toContainText('\\\\invented-server\\invented-share\\RFQ-queue');
    await expect(row.locator('[data-folder-block] a')).toHaveText('Open folder');
    await expect(row.locator('[data-folder-block]').getByRole('button', { name: 'Copy path' })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    const width = widthOf(page);
    if (width >= MINIMUM_MD) {
      await expect(page.getByRole('columnheader', { name: 'Engineer' })).toBeVisible();
      // DEF-077: the Customer, Folder and Assigned by of a Lead's row are lines of its Task and Engineer cells at every width, never columns.
      for (const name of ['Customer', 'Folder', 'Assigned by']) await expect(page.getByRole('columnheader', { name })).toHaveCount(0);
      await expect(row).toContainText('Customer: Not chosen yet');
      await expect(row).toContainText('Assigned by: E2E Lead');
    }
  });

  test('AC-2, AC-5: GET /api/v1/tasks answers a Lead with every task, and a signed-out caller with 401', async ({ page, browser }, testInfo) => {
    const engineer = await createDisposableUser('queue', testInfo);
    const seeded = await seedQueueTask(engineer.id, '2030-03-01T10:00:00.000Z', 'DRAFT', 'E2E lead api');
    const response = await page.request.get(`${DEVELOPMENT_URL}/api/v1/tasks?tab=open&limit=200`);
    expect(response.status()).toBe(200);
    const codes = z.object({ tasks: z.array(z.object({ code: z.string() })) }).parse(await response.json()).tasks.map((task) => task.code);
    expect(codes).toContain(seeded.code);

    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      expect((await context.request.get(`${DEVELOPMENT_URL}/api/v1/tasks?tab=open`)).status()).toBe(401);
      const signedOut = await context.newPage();
      await signedOut.goto(`${DEVELOPMENT_URL}/queue`);
      await expect(signedOut).toHaveURL(/\/sign-in/);
    } finally {
      await context.close();
    }
  });
});
