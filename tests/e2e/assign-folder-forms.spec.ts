import { expect, type Page } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../support/customer-canary';
import { canaryTaskCodeFor } from '../support/estimate-recipe';
import { defined } from '../support/defined';

import { createDisposableUser, E2E_ENGINEER, ensureCanaryCustomers, setCanaryCustomer, setCanaryFolderPath, useFreshAddress } from './support/auth';
import { signInAs, signInAsLead } from './support/calculated-estimate';
import { fillDeadlineTime } from './support/deadline-time';
import { waitUntilHydrated } from './support/design-system';
import { test } from './support/test';

/**
 * DEF-173 (AQP-539, DL-547): the folder of a task is free text. A drive path (`D:\...`) and a web address are accepted, kept and shown as **plain text with Copy path, never as a link**; a UNC path keeps its
 * link (that is `assign-task.spec.ts`). At 360x800, 768x1024 and 1366x768 on the development server: SCR-04 takes each form and its success notice shows text and Copy path with no anchor; a `javascript:` value and
 * a web address with a user name and password are refused with their own messages; the Engineer's task card on SCR-05 and the head of SCR-06 (a Lead's) show the folder without a link and say so, and SCR-06 has no
 * Open folder. The words are the UX spec's, written out here and not imported. Every name, path and address is invented; each test uses a folder of its own.
 */

const CUSTOMER = defined(CUSTOMER_CANARIES[0]);
const FUTURE_DATE = '2099-12-31';
const FUTURE_TIME = '10:00';
const PATH_MESSAGE = 'Enter the folder path or link. Use a network path, a drive path or a web address.';
const CREDENTIALS_MESSAGE = 'Remove the user name and password from the link. The folder is shown to everyone on the task and sent in e-mails.';
const NO_LINK_NOTE = 'This is not a link. Choose Copy path, then paste it into File Explorer or your browser.';
const LINK_NOTE_START = 'Your browser may block links to network folders.';

test.beforeAll(async () => {
  await ensureCanaryCustomers();
});

// A client address of this test's own, so the sign-in limit of one run never counts against another (the tests that sign in as another person).
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const stamp = (testInfo: { readonly project: { readonly name: string }; readonly workerIndex: number }): string => `${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`;

async function openAssign(page: Page): Promise<void> {
  await page.goto('/assign');
  await expect(page.getByRole('heading', { level: 1, name: 'Assign task' })).toBeVisible();
  await waitUntilHydrated(page, 'main form', 'onSubmit');
}

async function fillForm(page: Page, folderPath: string): Promise<void> {
  await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
  await page.getByLabel('Customer Name').selectOption({ label: CUSTOMER.name });
  await page.getByLabel('Folder path or link').fill(folderPath);
  await page.getByLabel('Deadline date').fill(FUTURE_DATE);
  await fillDeadlineTime(page, FUTURE_TIME);
  await page.getByLabel('Title').fill('E2E folder forms');
  await page.getByLabel('Subject (project name)').fill('E2E folder forms subject');
}

test.describe('SCR-04 takes a drive path and a web address, and shows them as text (DEF-173)', () => {
  test('a drive path is assigned, and the notice shows it as text with Copy path, with no link and no note about blocked links', async ({ page }, testInfo) => {
    const folderPath = `D:\\E2E\\RFQ-${stamp(testInfo)}`;
    await openAssign(page);
    await fillForm(page, folderPath);
    await page.getByRole('button', { name: 'Assign task' }).click();

    const notice = page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` });
    await expect(notice).toBeVisible();
    await expect(notice.getByText(folderPath)).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Copy path' })).toBeVisible();
    await expect(notice.getByRole('link')).toHaveCount(0);
    await expect(notice).not.toContainText(LINK_NOTE_START);
  });

  test('a web address is assigned, and the notice shows it as text with Copy path, with no link', async ({ page }, testInfo) => {
    const folderPath = `https://e2e.example.test/rfq/${stamp(testInfo)}`;
    await openAssign(page);
    await fillForm(page, folderPath);
    await page.getByRole('button', { name: 'Assign task' }).click();

    const notice = page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` });
    await expect(notice).toBeVisible();
    await expect(notice.getByText(folderPath)).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Copy path' })).toBeVisible();
    await expect(notice.getByRole('link')).toHaveCount(0);
  });

  test('a javascript: value and a web address with a user name and password are refused with their own messages, and nothing is sent', async ({ page }) => {
    let sent = 0;
    await page.route('**/api/v1/tasks', (route) => {
      sent += 1;
      return route.fallback();
    });
    await openAssign(page);
    await fillForm(page, 'javascript:alert(1)');
    await page.getByRole('button', { name: 'Assign task' }).click();
    const summary = page.getByRole('alert').filter({ hasText: '1 thing needs fixing before this task can be assigned.' });
    await expect(summary.getByRole('link', { name: PATH_MESSAGE })).toBeVisible();
    await expect(page.getByLabel('Folder path or link')).toBeFocused();

    await page.getByLabel('Folder path or link').fill('https://user:secret@e2e.example.test/rfq');
    await page.getByRole('button', { name: 'Assign task' }).click();
    await expect(page.getByRole('alert').filter({ hasText: '1 thing needs fixing before this task can be assigned.' }).getByRole('link', { name: CREDENTIALS_MESSAGE })).toBeVisible();
    expect(sent).toBe(0);
  });
});

test.describe('the folder of a task that has no link is text, on SCR-05 and SCR-06 (DEF-173)', () => {
  const DRIVE_PATH = 'D:\\E2E\\RFQ-canary';

  test('SCR-05: the Engineer\'s task card shows the path as text with Copy path and the note that it is not a link, and no link', async ({ page }, testInfo) => {
    const owner = await createDisposableUser('scan', testInfo);
    await setCanaryFolderPath(owner.id, DRIVE_PATH);
    await signInAs(page, owner);
    const code = canaryTaskCodeFor(owner.id);
    await page.goto(`/estimates/${code}`);
    await expect(page.getByRole('heading', { level: 1, name: code })).toBeVisible();

    const folder = page.locator('[data-task-row="folder"]');
    await expect(folder).toContainText(DRIVE_PATH);
    await expect(folder.getByRole('button', { name: 'Copy path' })).toBeVisible();
    await expect(folder).toContainText(NO_LINK_NOTE);
    await expect(folder.getByRole('link')).toHaveCount(0);
    await expect(folder).not.toContainText(LINK_NOTE_START);
  });

  test('SCR-06: the head of a Lead has Copy path and the note, and no Open folder', async ({ page }, testInfo) => {
    const owner = await createDisposableUser('scan', testInfo);
    await setCanaryCustomer(owner.id, CUSTOMER.id);
    await setCanaryFolderPath(owner.id, 'https://e2e.example.test/rfq/canary');
    await signInAsLead(page, testInfo);
    const code = canaryTaskCodeFor(owner.id);
    await page.goto(`/estimates/${code}`);
    await expect(page.getByRole('heading', { level: 1, name: code })).toBeVisible();

    await expect(page.getByRole('button', { name: 'Copy path' })).toBeVisible();
    await expect(page.getByText(NO_LINK_NOTE)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open folder' })).toHaveCount(0);
  });
});
