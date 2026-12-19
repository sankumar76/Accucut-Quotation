import { expect, type Page, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../support/customer-canary';
import { defined } from '../support/defined';

import { ESTIMATE_PAGE_TITLE, expectDialogSettled, expectPageTitle } from './support/axe-settle';
import { E2E_ENGINEER, E2E_LEAD, E2E_PASSWORD, ensureCanaryCustomers, signInWithoutThePage, useFreshAddress } from './support/auth';
import { expectNoAxeViolations } from './support/design-system';
import { addMainAssemblyButton, columnReady, openTreePanel, reviewButton, reviewRow } from './support/review-tree';
import { PRODUCTION_URL } from './support/servers';
import { test } from './support/test';
import { recordTitleChanges } from './support/title-diagnostic';

/**
 * [DIAG-T] (DEF-161 finding 2, AQP-525; master's DL-891, DL-892 (3)): the two ED-37 cases of `estimate-review-tree.spec.ts` ("+" menu, delete dialog) on the **production server** (`next start`, the build every user gets), at the
 * three widths, with the title recorder installed BEFORE the row is pressed, so the log holds the whole soft navigation of the row's link: the `<title>` mutations, the history writes with their stacks, the `_rsc` entries, the
 * scan's start and end on the recorder's clock, and what Next's route announcer holds after the press and at the scan. The question: is the moment with no title (seen on the development server) there on the build that ships?
 *
 * It reaches the production server as `estimate-review-production.spec.ts` does (AQP-488): `baseURL` is `PRODUCTION_URL` (the second web server of `playwright.config.ts`, `next start` on `E2E_PRODUCTION_PORT`, which every shard
 * starts), the Lead signs in through the API, and each case makes a task of its own through the API with an origin header of that server. Records and prints; it asserts what the ED-37 cases assert (the menu or the dialog is
 * shown, the exact title, the dialog at rest, axe) and nothing more. One task per case, no person made. Every name and path is invented. Removed with the other [DIAG-T] code (DL-882).
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

// A client address of this case's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const HEADERS = { origin: PRODUCTION_URL, 'content-type': 'application/json' };
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);

/** The Lead, signed in on the production server, with a task of this case's own: a Main Assembly (1) and `parts` Parts under it, made through the API. */
async function leadWithRows(page: Page, testInfo: TestInfo, parts: number): Promise<string> {
  await ensureCanaryCustomers();
  await signInWithoutThePage(page, E2E_LEAD.email, E2E_PASSWORD);
  const context = (await (await page.request.get('/api/v1/options/assign-context')).json()) as { engineers: ReadonlyArray<{ id: string; name: string }> };
  const engineer = defined(context.engineers.find((candidate) => candidate.name === E2E_ENGINEER.name));
  const created = await page.request.post('/api/v1/tasks', {
    headers: HEADERS,
    data: { engineerId: engineer.id, customerId: CUSTOMER.id, folderPath: `\\\\e2e-server\\e2e-share\\RFQ-diag-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`, deadline: '2099-12-31T10:00', title: 'Invented diagnostic case', subject: 'Invented subject' },
  });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { code: string; estimate: { id: string } };
  const main = await page.request.post(`/api/v1/estimates/${task.estimate.id}/nodes`, { headers: HEADERS, data: { parentId: null, nodeKind: 'MAIN_ASSEMBLY' } });
  expect(main.status()).toBe(201);
  const mainId = defined(((await main.json()) as { nodeId: string | null }).nodeId);
  for (let index = 0; index < parts; index += 1) {
    expect((await page.request.post(`/api/v1/estimates/${task.estimate.id}/nodes`, { headers: HEADERS, data: { parentId: mainId, nodeKind: 'PART' } })).status()).toBe(201);
  }
  return task.code;
}

/** The estimate page as the Lead opens it, with the editing island up (as `openedByTheLead` of the ED-37 cases does). */
async function openedByTheLead(page: Page, code: string): Promise<void> {
  const response = await page.goto(`/estimates/${code}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  if ((page.viewportSize()?.width ?? 1_366) >= 1024) await expect(addMainAssemblyButton(page)).toBeVisible();
}

test.describe('[DIAG-T] the ED-37 checks on the production server, with the title recorder', () => {
  test('[DIAG-T] ED-37 on the production server: axe finds nothing serious with the "+" menu open', async ({ page }, testInfo) => {
    const code = await leadWithRows(page, testInfo, 0);
    await openedByTheLead(page, code);

    const titleLog = await recordTitleChanges(page);
    await openTreePanel(page);
    await reviewRow(page, '1').click();
    await titleLog.noteAnnouncer('after the row press');
    await openTreePanel(page);
    await reviewButton(page, 'Add under', '1').click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expectPageTitle(page, ESTIMATE_PAGE_TITLE);
    await titleLog.noteAnnouncer('after the title wait, at the scan');
    await expectNoAxeViolations(page);
    await titleLog.finish();
  });

  test('[DIAG-T] ED-37 on the production server: axe finds nothing serious with the delete dialog open', async ({ page }, testInfo) => {
    const code = await leadWithRows(page, testInfo, 1);
    await openedByTheLead(page, code);

    const titleLog = await recordTitleChanges(page);
    await openTreePanel(page);
    await reviewRow(page, '1').click();
    await titleLog.noteAnnouncer('after the row press');
    await openTreePanel(page);
    await reviewButton(page, 'Delete', '1').click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expectPageTitle(page, ESTIMATE_PAGE_TITLE);
    await expectDialogSettled(page);
    await titleLog.noteAnnouncer('after the title wait, at the scan');
    await expectNoAxeViolations(page);
    await titleLog.finish();
  });
});
