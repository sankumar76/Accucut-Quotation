import { expect, type Page } from '@playwright/test';

import { createDisposableUser, E2E_PASSWORD, expectOnQueue, signInThroughThePage, useFreshAddress, type E2eUser } from './support/auth';
import { ADMIN_STATE, DEVELOPMENT_URL, PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * AQP-530 (DEF-164), AC-A, AC-D, AC-H and AC-I: the bare address "/" is not a page. A signed-in person who opens it goes straight to their
 * landing page, `/queue`: an Engineer to "My tasks", a Lead and an Admin to the "Task queue". It takes one step (the address asked for, then
 * the landing page), the old placeholder words are nowhere, and the landing page's title is on the page. Three widths. The Engineer and the Lead are people
 * made for the run, on the production build; the portal allows one active Admin, so the Admin is the saved browser state of the set-up project, on the
 * development server (a redirect behaves the same there). The signed-out case is in `sign-in.spec.ts`.
 */

const PLACEHOLDER = 'The portal is being built one screen at a time.';

/** Opens "/" and requires the landing page in one step, with none of the placeholder. */
async function expectLandingInOneStep(page: Page, title: string): Promise<void> {
  // Every page load the browser makes from here on: "/" must answer with a redirect to the landing page, which answers itself (no loop, one hop).
  const loads: string[] = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) loads.push(new URL(request.url()).pathname);
  });
  await page.goto('/');

  await expectOnQueue(page, title);
  expect(loads).toEqual(['/', '/queue']);
  await expect(page.getByText(PLACEHOLDER)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Accucut RFQ Portal' })).toHaveCount(0);
  // The queue page has one browser title for every role (its own metadata); the heading above is what differs.
  await expect(page).toHaveTitle(/^Task queue · Accucut RFQ Portal$/);
}

test.describe('a person made for the run, on the production build', () => {
  test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ context }) => {
    await useFreshAddress(context);
  });

  const CASES: ReadonlyArray<{ readonly role: E2eUser['role']; readonly title: string }> = [
    { role: 'ENGINEER', title: 'My tasks' },
    { role: 'LEAD', title: 'Task queue' },
  ];

  for (const { role, title } of CASES) {
    test(`DEF-164: a signed-in ${role} who opens "/" goes to "${title}" in one step, with no placeholder`, async ({ page }, testInfo) => {
      const person = await createDisposableUser('axe', testInfo, role);
      await page.goto('/sign-in');
      await signInThroughThePage(page, person.email, E2E_PASSWORD);
      await expectOnQueue(page, title);
      await expectLandingInOneStep(page, title);
    });
  }
});

test.describe('the Admin (saved browser state), on the development server', () => {
  test.use({ baseURL: DEVELOPMENT_URL, storageState: ADMIN_STATE });

  test('DEF-164: a signed-in ADMIN who opens "/" goes to "Task queue" in one step, with no placeholder', async ({ page }) => {
    await expectLandingInOneStep(page, 'Task queue');
  });
});
