import { expect, type Page } from '@playwright/test';
import { z } from 'zod';

import { CUSTOMER_CANARIES } from '../support/customer-canary';
import { shortNameOf } from '../support/customer-short-name';
import { defined } from '../support/defined';

import { E2E_ENGINEER, ensureCanaryCustomers } from './support/auth';
import { deadlineHours, deadlineMinutes, expectDeadlineTime, fillDeadlineTime } from './support/deadline-time';
import { expectNoAxeViolations, horizontalOverflow, TOUCH_TARGET, waitUntilHydrated } from './support/design-system';
import { DEVELOPMENT_URL } from './support/servers';
import { test } from './support/test';

/**
 * STORY-04.01 T6, T8 (AC-1, AC-3, AC-4, AC-6, AC-7): SCR-04 "Assign task", at 360x800, 768x1024 and 1366x768 on the development server, signed in as the E2E
 * Lead (the saved browser state of the set-up project). No sideways scroll (the side card moves below the form on a phone and a tablet), controls of 44 px,
 * axe 0 violations, the date and time with visible labels and "IST" read with the time field, and the whole flow by keyboard: type, Enter to assign, the
 * notice takes focus, Copy path and Assign another are reached with Tab. The words are the UX spec's and the story's, written out here and not imported, so a
 * changed sentence fails a test. What the database holds (the transaction, the numbering, the lock) is judged in `tests/integration/tasks/assign.test.ts`.
 * Every name and path is invented; each test uses a path of its own.
 */

const HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
/** The customer of the Customer master that the specs choose (CR-01 item 6): the canary customer, whose short name the E2E database makes from its name. */
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);
const CUSTOMER_SHORT_NAME = shortNameOf(CUSTOMER.name);
const CUSTOMER_MESSAGE = 'Choose a customer.';
const TITLE_MESSAGE = 'Enter a title.';
const SUBJECT_MESSAGE = 'Enter the subject.';
const FUTURE_DATE = '2099-12-31';
const FUTURE_TIME = '10:00';
const PATH_MESSAGE = 'Enter the folder path or link. Use a network path, a drive path or a web address.';
const DEADLINE_MESSAGE = 'Choose a deadline later than now.';
const ENGINEER_MESSAGE = 'Choose an Engineer.';
const LINK_NOTE = 'Your browser may block links to network folders. If nothing opens, choose Copy path and paste it into File Explorer.';

test.beforeAll(async () => {
  await ensureCanaryCustomers();
});

function pathFor(testInfo: { readonly project: { readonly name: string }; readonly workerIndex: number }): string {
  return `\\\\e2e-server\\e2e-share\\RFQ-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`;
}

async function openAssign(page: Page): Promise<void> {
  await page.goto('/assign');
  await expect(page.getByRole('heading', { level: 1, name: 'Assign task' })).toBeVisible();
  // The form is plain HTML until React has attached its handler; a press before that would send the form the browser's way.
  await waitUntilHydrated(page, 'main form', 'onSubmit');
}

async function fillValid(page: Page, folderPath: string): Promise<void> {
  await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
  await page.getByLabel('Customer Name').selectOption({ label: CUSTOMER.name });
  await page.getByLabel('Folder path or link').fill(folderPath);
  await page.getByLabel('Deadline date').fill(FUTURE_DATE);
  await fillDeadlineTime(page, FUTURE_TIME);
  await page.getByLabel('Title').fill('E2E hopper cover');
  await page.getByLabel('Subject (project name)').fill('E2E feed hopper');
  await page.getByLabel('Notes').fill('E2E notes for the Engineer.');
}

test.describe('the screen (AC-7)', () => {
  test('AC-7: no sideways scroll, controls of 44 px, labels for the date and time, "IST" read with the time field, the side card below the form on a phone and a tablet, axe 0 violations', async ({ page }) => {
    await openAssign(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);

    for (const label of ['Engineer', 'Customer Name', 'Customer Short Name', 'Folder path or link', 'Deadline date', 'Deadline time', 'Title', 'Subject (project name)', 'Notes']) {
      await expect(page.getByLabel(label).first()).toBeVisible();
    }
    for (const control of [
      page.getByLabel('Engineer'),
      page.getByLabel('Customer Name'),
      page.getByLabel('Folder path or link'),
      page.getByLabel('Deadline date'),
      deadlineHours(page),
      page.getByLabel('Title'),
      page.getByLabel('Subject (project name)'),
    ]) {
      expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }
    for (const name of ['Assign task', 'Cancel']) {
      const box = await page.getByRole('main').getByRole(name === 'Cancel' ? 'link' : 'button', { name }).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    }

    // "IST" is visible beside the time and is part of its description, with the hint.
    await expect(page.getByText('IST', { exact: true })).toBeVisible();
    await expect(deadlineHours(page)).toHaveAccessibleDescription(/IST.*India Standard Time \(UTC\+5:30\)/);

    const form = await page.getByRole('form', { name: 'Assign task' }).boundingBox();
    const side = await page.getByRole('heading', { name: 'What happens next' }).boundingBox();
    const width = page.viewportSize()?.width ?? 0;
    if (form !== null && side !== null && width < 1024) expect(side.y).toBeGreaterThanOrEqual(form.y + form.height - 1);
    if (form !== null && side !== null && width >= 1024) expect(side.x).toBeGreaterThan(form.x + form.width - 1);
  });
});

test.describe('the customer, its short name and the subject (CR-01 item 6, AQP-390 AC-1, AC-2, AC-3)', () => {
  test('AC-2: Customer Short Name is a read-only output with its label, empty until a customer is chosen, then the master\'s short name at once, and empty again when the choice is taken back', async ({ page }) => {
    await openAssign(page);
    const shortName = page.getByLabel('Customer Short Name');
    await expect(shortName).toHaveText('');
    expect(await shortName.evaluate((element) => element.tagName)).toBe('OUTPUT');

    await page.getByLabel('Customer Name').selectOption({ label: CUSTOMER.name });
    await expect(shortName).toHaveText(CUSTOMER_SHORT_NAME);
    await page.getByLabel('Customer Name').selectOption({ label: 'Choose the customer' });
    await expect(shortName).toHaveText('');
  });

  test('AC-1: Customer Name lists the customers that are not deleted by name, with a placeholder first', async ({ page }) => {
    await openAssign(page);
    const names = await page.getByLabel('Customer Name').locator('option').allTextContents();
    expect(names[0]).toBe('Choose the customer');
    expect(names).toContain(CUSTOMER.name);
    // The database's collation sets the order (it ignores spaces and hyphens at the first level), so the order is checked on the letters and digits alone.
    const letters = names.slice(1).map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, ''));
    expect(letters).toEqual([...letters].sort());
  });

  test('AC-3: a subject of exactly 80 characters is accepted and one more is refused with the number from the limit; a title is required', async ({ page }, testInfo) => {
    await openAssign(page);
    await fillValid(page, pathFor(testInfo));
    await page.getByLabel('Subject (project name)').fill('S'.repeat(81));
    await page.getByLabel('Title').fill('');
    await page.getByRole('button', { name: 'Assign task' }).click();
    const summary = page.getByRole('alert').filter({ hasText: '2 things need fixing before this task can be assigned.' });
    await expect(summary.getByRole('link', { name: 'Keep the subject under 80 characters.' })).toBeVisible();
    await expect(summary.getByRole('link', { name: TITLE_MESSAGE })).toBeVisible();
    await expect(page.getByLabel('Title')).toBeFocused();

    await page.getByLabel('Title').fill('E2E title');
    await page.getByLabel('Subject (project name)').fill('S'.repeat(80));
    await page.getByRole('button', { name: 'Assign task' }).click();
    await expect(page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` })).toBeVisible();
  });
});

test.describe('the alerts notice (STORY-09.03 AC-6)', () => {
  const ALERTS_OFF_TITLE = 'E-mail alerts are OFF.';
  const ALERTS_OFF_BODY = `${E2E_ENGINEER.name} will not be e-mailed about this task. It still appears in their queue.`;

  // The stored state of the E2E database is alerts OFF: `settings-alerts.spec.ts` never saves ON for real, because the three widths share one database. The ON state (no notice) is
  // `tests/unit/tasks/alerts-off-notice.test.ts` and the service's own tests.
  test('AC-6: with alerts OFF, choosing an Engineer shows "E-mail alerts are OFF." with their name', async ({ page }) => {
    await openAssign(page);
    await expect(page.getByText(ALERTS_OFF_TITLE)).toHaveCount(0);

    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await expect(page.getByRole('main').getByText(ALERTS_OFF_TITLE)).toBeVisible();
    await expect(page.getByRole('main').getByText(ALERTS_OFF_BODY)).toBeVisible();
  });

  test('AC-6: choosing no Engineer again takes the notice away', async ({ page }) => {
    await openAssign(page);
    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await expect(page.getByRole('main').getByText(ALERTS_OFF_TITLE)).toBeVisible();

    await page.getByLabel('Engineer').selectOption({ label: 'Choose an Engineer' });
    await expect(page.getByText(ALERTS_OFF_TITLE)).toHaveCount(0);
  });

  test('AC-6: with the notice showing there is no sideways scroll', async ({ page }) => {
    await openAssign(page);
    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await expect(page.getByRole('main').getByText(ALERTS_OFF_BODY)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('AC-6: with the notice showing axe finds 0 violations', async ({ page }) => {
    await openAssign(page);
    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await expect(page.getByRole('main').getByText(ALERTS_OFF_BODY)).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('AC-6: the notice is information, not a block: with it showing, the task is still assigned as before', async ({ page }, testInfo) => {
    await openAssign(page);
    await fillValid(page, pathFor(testInfo));
    await expect(page.getByText(ALERTS_OFF_TITLE)).toBeVisible();
    await page.getByRole('button', { name: 'Assign task' }).click();
    await expect(page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` })).toBeVisible();
  });
});

test.describe('assigning a task (AC-1, AC-4)', () => {
  test('AC-1, AC-4: by keyboard, a valid form assigns the task, the notice names the code and the Engineer and takes focus, the path is a link and Copy path copies it', async ({ page, context }, testInfo) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const folderPath = pathFor(testInfo);
    await openAssign(page);
    await fillValid(page, folderPath);
    await page.getByLabel('Folder path or link').press('Enter');

    const notice = page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` });
    await expect(notice).toBeVisible();
    await expect(notice).toContainText(/Task Q-\d{4}-\d{4,} assigned to /);
    await expect(notice.locator('xpath=..')).toBeFocused();
    // The form is empty again, so a second press cannot make a second task.
    await expect(page.getByLabel('Folder path or link')).toHaveValue('');

    const link = notice.getByRole('link', { name: folderPath });
    await expect(link).toHaveAttribute('href', /^file:\/\/\/\//);
    await expect(link).toHaveAttribute('href', `file:////${folderPath.slice(2).split('\\').map(encodeURIComponent).join('/')}`);
    await expect(notice.getByText(LINK_NOTE)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await page.keyboard.press('Tab');
    const copy = notice.getByRole('button', { name: 'Copy path' });
    await expect(copy).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(notice.getByText('Path copied to the clipboard.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(folderPath);

    await page.keyboard.press('Tab');
    const another = notice.getByRole('button', { name: 'Assign another' });
    await expect(another).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(notice).toHaveCount(0);
    await expect(page.getByLabel('Engineer')).toBeFocused();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('the deadline time as typed (DEF-238, AQP-665)', () => {
  test('DEF-238: a time typed box by box is kept as typed, with a minute of two digits, an hour with a leading 0 and PM, in the boxes and in the value the form sends, and the task is assigned with it', async ({ page }, testInfo) => {
    const folderPath = pathFor(testInfo);
    await openAssign(page);
    await fillValid(page, folderPath);
    // Typing 11:35 gave 11:03, and typing 09 left the hours empty: the box that was completed gave the focus away before the page was drawn again, and its blur settled the digit before it.
    for (const [time, hours, minutes] of [
      ['11:35', '11', '35'],
      ['21:45', '9', '45'],
      ['09:05', '9', '05'],
    ] as const) {
      await fillDeadlineTime(page, time);
      await expect(deadlineHours(page)).toHaveValue(hours);
      await expect(deadlineMinutes(page)).toHaveValue(minutes);
      await expectDeadlineTime(page, time);
    }
    const sending = page.waitForRequest((request) => request.method() === 'POST' && request.url().endsWith('/api/v1/tasks'));
    await page.getByRole('button', { name: 'Assign task' }).click();
    expect(z.looseObject({ deadline: z.string() }).parse((await sending).postDataJSON()).deadline).toBe(`${FUTURE_DATE}T09:05`);
    await expect(page.getByRole('status').filter({ hasText: `assigned to ${E2E_ENGINEER.name}.` })).toBeVisible();
  });
});

test.describe('a form that cannot be assigned (AC-3)', () => {
  test('AC-3: an empty form is refused with an alert that links to each field, the messages under the fields, focus on the first, and nothing is sent', async ({ page }) => {
    let sent = 0;
    await page.route('**/api/v1/tasks', (route) => {
      sent += 1;
      return route.fallback();
    });
    await openAssign(page);
    await page.getByRole('button', { name: 'Assign task' }).click();

    const summary = page.getByRole('alert').filter({ hasText: '6 things need fixing before this task can be assigned.' });
    await expect(summary).toBeVisible();
    for (const message of [ENGINEER_MESSAGE, CUSTOMER_MESSAGE, PATH_MESSAGE, DEADLINE_MESSAGE, TITLE_MESSAGE, SUBJECT_MESSAGE]) {
      await expect(summary.getByRole('link', { name: message })).toBeVisible();
      await expect(page.getByRole('main').getByText(message).first()).toBeVisible();
    }
    await expect(page.getByLabel('Engineer')).toBeFocused();

    await summary.getByRole('link', { name: PATH_MESSAGE }).click();
    await expect(page.getByLabel('Folder path or link')).toBeFocused();
    await summary.getByRole('link', { name: DEADLINE_MESSAGE }).click();
    await expect(page.getByLabel('Deadline date')).toBeFocused();
    // The user's rule (WCAG 2.4.11 Focus Not Obscured), read where the focus is: the focused control lies wholly outside every sticky bar, top and bottom. The scan below then starts from the top of the
    // page, so what it finds does not depend on where the summary link left the scroll (DEF-173, QLT-07: the Engineer select, which is not the focused control, sat half under the top bar at 768 px).
    const underBars = await page.getByLabel('Deadline date').evaluate((control) => {
      const box = control.getBoundingClientRect();
      return [...document.querySelectorAll('[data-sticky-bar]')]
        .map((bar) => ({ place: bar.getAttribute('data-sticky-bar'), rect: bar.getBoundingClientRect() }))
        .filter(({ rect }) => rect.height > 0 && box.top < rect.bottom && box.bottom > rect.top && box.left < rect.right && box.right > rect.left)
        .map(({ place, rect }) => `the ${place} sticky bar (${Math.round(rect.top)} to ${Math.round(rect.bottom)} px) covers the focused Deadline date (${Math.round(box.top)} to ${Math.round(box.bottom)} px)`);
    });
    expect(underBars, 'the focused control lies clear of every sticky bar').toEqual([]);
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(sent).toBe(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('AC-3: a folder that is not a path or a link (DEF-173: a drive path is one now), a deadline in the past and a long title and notes are refused with the spec’s words, and what was typed is kept', async ({ page }) => {
    await openAssign(page);
    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await page.getByLabel('Customer Name').selectOption({ label: CUSTOMER.name });
    await page.getByLabel('Subject (project name)').fill('E2E feed hopper');
    await page.getByLabel('Folder path or link').fill('javascript:alert(1)');
    await page.getByLabel('Deadline date').fill('2020-01-01');
    await fillDeadlineTime(page, '09:00');
    // DEF-238: the time typed is kept (the refusal below would be given for an empty time too, so it does not show this).
    await expectDeadlineTime(page, '09:00');
    await page.getByLabel('Title').fill('T'.repeat(121));
    await page.getByLabel('Notes').fill('N'.repeat(1_001));
    await page.getByRole('button', { name: 'Assign task' }).click();

    const summary = page.getByRole('alert').filter({ hasText: '4 things need fixing before this task can be assigned.' });
    await expect(summary).toBeVisible();
    for (const message of [PATH_MESSAGE, DEADLINE_MESSAGE, 'Keep the title under 120 characters.', 'Keep the notes under 1,000 characters.']) {
      await expect(summary.getByRole('link', { name: message })).toBeVisible();
    }
    await expect(page.getByLabel('Folder path or link')).toHaveValue('javascript:alert(1)');
    await expect(page.getByLabel('Title')).toHaveValue('T'.repeat(121));
    await expect(page.getByLabel('Engineer')).toHaveValue(/.+/);
  });

  test('AC-3: a message goes when the field is changed, and the summary counts one thing in the singular', async ({ page }) => {
    await openAssign(page);
    await page.getByLabel('Engineer').selectOption({ label: E2E_ENGINEER.name });
    await page.getByLabel('Customer Name').selectOption({ label: CUSTOMER.name });
    await page.getByLabel('Title').fill('E2E hopper cover');
    await page.getByLabel('Subject (project name)').fill('E2E feed hopper');
    await page.getByLabel('Deadline date').fill(FUTURE_DATE);
    await fillDeadlineTime(page, FUTURE_TIME);
    await page.getByRole('button', { name: 'Assign task' }).click();
    await expect(page.getByRole('alert').filter({ hasText: '1 thing needs fixing before this task can be assigned.' })).toBeVisible();
    await page.getByLabel('Folder path or link').fill('\\\\e2e-server\\e2e-share');
    await expect(page.getByRole('alert').filter({ hasText: 'needs fixing' })).toHaveCount(0);
  });

  test('AC-3: a server that cannot be reached says nothing was saved and keeps the form', async ({ page }, testInfo) => {
    await page.route('**/api/v1/tasks', (route) => route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{}' }));
    const folderPath = pathFor(testInfo);
    await openAssign(page);
    await fillValid(page, folderPath);
    await page.getByRole('button', { name: 'Assign task' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'We could not assign the task.' })).toBeVisible();
    await expect(page.getByLabel('Folder path or link')).toHaveValue(folderPath);
  });
});

test.describe('the routes (AC-3, AC-5, AC-6)', () => {
  test('AC-3, AC-6: the API refuses an unknown Engineer and a javascript: path with 422, and keeps script text in the notes as text', async ({ page }, testInfo) => {
    const unknownEngineer = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
      headers: HEADERS,
      data: { engineerId: '00000000-0000-4000-8000-00000000dead', customerId: CUSTOMER.id, folderPath: pathFor(testInfo), deadline: `${FUTURE_DATE}T${FUTURE_TIME}`, title: 'E2E title', subject: 'E2E subject' },
    });
    expect(unknownEngineer.status()).toBe(422);
    expect(JSON.stringify(await unknownEngineer.json())).toContain(ENGINEER_MESSAGE);

    // AC-5: a customer that does not exist is a 422 under customerId, together with the unknown Engineer (a body the schema accepts reaches the service, which reports both).
    const unknownCustomer = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
      headers: HEADERS,
      data: { engineerId: '00000000-0000-4000-8000-00000000dead', customerId: '00000000-0000-4000-8000-00000000dead', folderPath: pathFor(testInfo), deadline: `${FUTURE_DATE}T${FUTURE_TIME}`, title: 'E2E title', subject: 'E2E subject' },
    });
    expect(unknownCustomer.status()).toBe(422);
    const refused = JSON.stringify(await unknownCustomer.json());
    for (const message of [ENGINEER_MESSAGE, CUSTOMER_MESSAGE]) expect(refused).toContain(message);

    const scriptPath = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
      headers: HEADERS,
      data: { engineerId: '00000000-0000-4000-8000-00000000dead', customerId: CUSTOMER.id, folderPath: 'javascript:alert(1)', deadline: `${FUTURE_DATE}T${FUTURE_TIME}`, title: 'E2E title', subject: 'E2E subject' },
    });
    expect(scriptPath.status()).toBe(422);
    expect(JSON.stringify(await scriptPath.json())).toContain('Enter the folder path or link.');

    const options = z
      // The one boolean of the settings a Lead may see (STORY-09.03 AC-6), and nothing else of them: no sender, no address.
      .strictObject({
        engineers: z.array(z.strictObject({ id: z.string(), name: z.string() })),
        // The customers that are not deleted, with their short names and nothing else of them (CR-01 item 6, NFR-002).
        customers: z.array(z.strictObject({ id: z.string(), name: z.string(), shortName: z.string() })),
        alertsEnabled: z.boolean(),
      })
      .parse(await (await page.request.get(`${DEVELOPMENT_URL}/api/v1/options/assign-context`)).json());
    const ours = options.engineers.find((engineer) => engineer.name === E2E_ENGINEER.name);
    expect(ours).toBeDefined();
    expect(options.customers.find((customer) => customer.id === CUSTOMER.id)).toEqual({ id: CUSTOMER.id, name: CUSTOMER.name, shortName: CUSTOMER_SHORT_NAME });

    const created = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
      headers: HEADERS,
      data: {
        engineerId: ours?.id,
        customerId: CUSTOMER.id,
        folderPath: pathFor(testInfo),
        deadline: `${FUTURE_DATE}T${FUTURE_TIME}`,
        title: '<script>alert(1)</script>',
        subject: '<b>E2E</b> subject',
        notes: '<img src=x onerror=alert(1)>',
      },
    });
    expect(created.status()).toBe(201);
    expect(await created.json()).toMatchObject({
      title: '<script>alert(1)</script>',
      subject: '<b>E2E</b> subject',
      customer: { id: CUSTOMER.id, name: CUSTOMER.name, shortName: CUSTOMER_SHORT_NAME },
      notes: '<img src=x onerror=alert(1)>',
      estimate: { status: 'DRAFT', customerId: CUSTOMER.id },
    });

    // AC-5: the short name has no key in the body: a request that tries to send one is refused, and nothing is stored.
    const typedShortName = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
      headers: HEADERS,
      data: { engineerId: ours?.id, customerId: CUSTOMER.id, shortName: 'FAKE', folderPath: pathFor(testInfo), deadline: `${FUTURE_DATE}T${FUTURE_TIME}`, title: 'E2E title', subject: 'E2E subject' },
    });
    expect(typedShortName.status()).toBe(422);
  });

  test('AC-5: a signed-out caller gets 401 from both routes and no page', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      expect((await context.request.get(`${DEVELOPMENT_URL}/api/v1/options/assign-context`)).status()).toBe(401);
      expect((await context.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, { headers: HEADERS, data: {} })).status()).toBe(401);
    } finally {
      await context.close();
    }
  });
});
