import { randomBytes } from 'node:crypto';

import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { createDisposableUser, E2E_ADMIN } from './support/auth';
import { expectNoAxeViolations, horizontalOverflow, ROW_TARGET, TABLET_MIN_WIDTH, TOUCH_TARGET, waitUntilHydrated, widthOf } from './support/design-system';
import { ADMIN_STATE } from './support/servers';
import { test } from './support/test';

/**
 * STORY-01.04 T6 (AC-1, AC-3, AC-4, AC-5, AC-7): SCR-14 at 360x800, 768x1024 and 1366x768 on the development server, signed in
 * as the E2E Admin (the saved browser state of the set-up project). No sideways scroll, axe 0 violations, targets of 44 px
 * (36 px for the icon buttons of a table row), and the add, edit, reset and deactivate dialogs by keyboard: the
 * alert dialog starts on the safe choice, Escape closes, focus returns. Each test works on a person made for it, so the
 * three screen sizes and the retries never meet on one. The words are the UX spec's, written out here.
 *
 * Width (test strategy section 10.5, AQP-199): seven tests check server rules and message text and read no layout (add a
 * person, a used e-mail, a second Admin, edit name and role, the own role, and the two disabled own-row controls). They are
 * tagged `@one-width` and run in the desktop project only. Everything that reads layout stays at three widths: the list (scroll
 * and axe), the 44 px targets, the keyboard test of the add dialog, the messages under the fields, and the reset and
 * deactivate dialogs. `tests/unit/one-width-tag.test.ts` pins the exact set.
 */

test.use({ storageState: ADMIN_STATE });

const ADMIN_TAKEN = 'There is already an active Admin. Only one Admin can be active.';
/** UX spec (ux-expert, AQP-65 comment 11038): the name of the disabled Reset on the Admin's own row, written out here and not imported. */
const OWN_RESET_NAME = 'Reset password is not available for your own account. Use Change password in the account menu.';
const OWN_ROW_NAME = 'You cannot deactivate your own account';
/** UX spec v0.15 (SCR-14, "The Admin's own row"): the visible reason on the Admin's own phone card, written out here and not imported. */
const OWN_PHONE_LINE = 'To change your own password, use Change password in the account menu.';
/** UX spec section 6.0 and SCR-14: the rule sentence that begins both password hints (STORY-01.05 T7). */
const RULE_HINT = 'At least 10 and at most 128 characters, with at least one number and one symbol, such as ! # $ or %.';
const NEEDS_NUMBER_AND_SYMBOL = 'Add at least one number and one symbol, such as ! # $ or %.';
const SAME_AS_EMAIL = "The password cannot be the same as the user's e-mail address.";
const TOO_COMMON = 'That password is too common. Choose a different one.';
const FIRST_PASSWORD = 'invented-first-password-1';
const NEW_PASSWORD = 'invented-temporary-password-2';

/** The row (table) or card (phone) of a person: whichever of the two is shown. */
function rowOf(page: Page, name: string): Locator {
  return page.locator('[data-user-id]:visible').filter({ hasText: name });
}

async function openUsers(page: Page): Promise<void> {
  await page.goto('/users');
  await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible();
  // The buttons are plain HTML until React has attached their handlers; a press before that is lost (DEF-011).
  await waitUntilHydrated(page, 'main button[data-action="add"]');
}

/** Presses a button with the keyboard, the way a person who does not use a pointer does. */
async function pressWithKeyboard(button: Locator): Promise<void> {
  await button.focus();
  await button.press('Enter');
}

/**
 * DEF-053 (AQP-383; DL-427, DL-430): the list case was one test that made a person, loaded /users (about 4.6 s) and ran every check and one whole-page axe scan, which is about 15 s of a 20 s case on desktop with
 * the list at 820 people and 21,549 DOM nodes, and it timed out at 30 s on slow draws. It is now **two cases on one page**, in one serial group: the page is made and loaded once, in `beforeAll`, with the same sign-in
 * (`ADMIN_STATE`), address (`baseURL`) and viewport as every case of this file; case A runs **every check** of the old case except the scan; case B first asserts that the page is as A left it and then runs the **same**
 * `expectNoAxeViolations` on the whole page, with the same rules and context. A failure of A skips B and a retry runs the whole group again from `beforeAll`, so the retry and coverage semantics are the old case's.
 * No click, navigation, dialog, focus move, viewport change or reload happens between the load and the scan. No timeout is set, raised or lowered anywhere here.
 */
test.describe('the list: one page, checked and then scanned (DEF-053)', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let person: Awaited<ReturnType<typeof createDisposableUser>>;
  let rowsOnLoad = 0;

  test.beforeAll(async ({ browser }, testInfo) => {
    const { baseURL, viewport, hasTouch } = testInfo.project.use;
    context = await browser.newContext({ storageState: ADMIN_STATE, ...(baseURL === undefined ? {} : { baseURL }), ...(viewport === undefined ? {} : { viewport }), ...(hasTouch === undefined ? {} : { hasTouch }) });
    page = await context.newPage();
    person = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    rowsOnLoad = await page.locator('[data-user-id]:visible').count();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('AC-1, AC-7: shows name, e-mail, role and status, and does not scroll sideways', async () => {
    const row = rowOf(page, person.name);
    await expect(row).toContainText(person.email);
    await expect(row).toContainText('Engineer');
    await expect(row).toContainText('Active');
    await expect(rowOf(page, E2E_ADMIN.name)).toContainText('Admin');
    // STORY-01.05 T7: on the phone card, and only there, the Admin's own row says in text why Reset password is disabled; no other card does.
    if ((await widthOf(page)) < TABLET_MIN_WIDTH) {
      await expect(rowOf(page, E2E_ADMIN.name).getByText(OWN_PHONE_LINE, { exact: true })).toBeVisible();
      await expect(rowOf(page, person.name).getByText(OWN_PHONE_LINE)).toHaveCount(0);
      await expect(page.getByText(OWN_PHONE_LINE)).toHaveCount(1);
    } else {
      await expect(page.getByText(OWN_PHONE_LINE)).toBeHidden();
    }
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('AC-7: the list has no axe violations, scanned on the page the case before it checked', async ({}, testInfo) => {
    // The state that the old single case scanned: the list as it was rendered (the same rows), no dialog or overlay open, and the viewport as the project sets it.
    await expect(page.locator('[data-user-id]:visible')).toHaveCount(rowsOnLoad);
    await expect(rowOf(page, person.name)).toHaveCount(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    expect(page.viewportSize()).toEqual(testInfo.project.use.viewport);
    await expectNoAxeViolations(page);
  });
});

test.describe('the list', () => {
  test('AC-7: controls are at least 44 px, and the icon buttons of a table row at least 36 px', async ({ page }, testInfo) => {
    const person = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    const addBox = await page.getByRole('button', { name: 'Add user' }).boundingBox();
    expect(addBox?.height ?? 0).toBeGreaterThanOrEqual(TOUCH_TARGET);
    const buttons = rowOf(page, person.name).getByRole('button');
    const count = await buttons.count();
    expect(count).toBe(3);
    for (let index = 0; index < count; index += 1) {
      const box = await buttons.nth(index).boundingBox();
      const isIconRow = (await buttons.nth(index).getAttribute('data-size')) === 'icon-row';
      const least = isIconRow ? ROW_TARGET : TOUCH_TARGET;
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(least);
      if (isIconRow) expect(box?.width ?? 0).toBeGreaterThanOrEqual(least);
    }
  });

  test('AC-4: the own row cannot be deactivated: the control is disabled and its name says why', { tag: '@one-width' }, async ({ page }) => {
    await openUsers(page);
    const own = rowOf(page, E2E_ADMIN.name).getByRole('button', { name: OWN_ROW_NAME });
    await expect(own).toBeVisible();
    await expect(own).toBeDisabled();
  });

  test('STD-01: the own row cannot be reset either: the control is disabled and its name says why', { tag: '@one-width' }, async ({ page }) => {
    await openUsers(page);
    const own = rowOf(page, E2E_ADMIN.name).getByRole('button', { name: /^Reset password is not available for your own account/ });
    await expect(own).toBeVisible();
    await expect(own).toBeDisabled();
    // DEF-016: the WHOLE accessible name, exactly as the UX spec writes it, full stop included (a regex on its start let a missing stop pass).
    await expect(own).toHaveAccessibleName(OWN_RESET_NAME);
    await expect(rowOf(page, E2E_ADMIN.name).getByRole('button', { name: `Reset password for ${E2E_ADMIN.name}` })).toHaveCount(0);
  });
});

test.describe('add a user (AC-1, AC-3, AC-7)', () => {
  test('by keyboard: the dialog opens on the name, Escape closes it and focus returns to "Add user"', async ({ page }) => {
    await openUsers(page);
    const add = page.getByRole('button', { name: 'Add user' });
    await pressWithKeyboard(add);
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(add).toBeFocused();
  });

  test('adds a person, shows them in the list, and never shows the password', { tag: '@one-width' }, async ({ page }) => {
    const suffix = randomBytes(3).toString('hex');
    const name = `E2E Added ${suffix}`;
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('Name').fill(name);
    await dialog.getByLabel('E-mail (used to sign in)').fill(`e2e.added.${suffix}@example.test`);
    await dialog.getByLabel('First password').fill(FIRST_PASSWORD);
    await dialog.getByLabel('First password').press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: `${name} was added.` })).toBeVisible();
    const row = rowOf(page, name);
    await expect(row).toContainText(`e2e.added.${suffix}@example.test`);
    await expect(row).toContainText('Engineer');
    expect(await page.content()).not.toContain(FIRST_PASSWORD);
  });

  test('refuses a wrong e-mail and an empty password in words, under the field, and keeps what was typed', async ({ page }) => {
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('Name').fill('E2E Never Added');
    await dialog.getByLabel('E-mail (used to sign in)').fill('not-an-address');
    await dialog.getByRole('button', { name: 'Add user' }).click();
    await expect(dialog.getByText('Enter an e-mail address like name@company.com.')).toBeVisible();
    await expect(dialog.getByText('Enter a password.')).toBeVisible();
    await expect(dialog.getByLabel('Name')).toHaveValue('E2E Never Added');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
  });

  test('STORY-01.05 T7: the First password hint begins with the rule, and the password-rule states are named under the field with focus on it', async ({ page }) => {
    const suffix = randomBytes(3).toString('hex');
    const email = `e2e.rule.${suffix}@example.test`;
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    const password = dialog.getByLabel('First password');
    await expect(password).toHaveAccessibleDescription(
      `${RULE_HINT} Tell the person in person or by phone; the portal does not e-mail it until Release 2. The person must change it at their first sign-in.`,
    );
    await dialog.getByLabel('Name').fill(`E2E Rule ${suffix}`);
    await dialog.getByLabel('E-mail (used to sign in)').fill(email);

    // "Needs number and symbol" and "Password same as e-mail" are the screen's own checks; "Password too common" is the server's.
    const states: ReadonlyArray<readonly [string, string]> = [
      ['abcdefghijkl', NEEDS_NUMBER_AND_SYMBOL],
      [email.toUpperCase(), SAME_AS_EMAIL],
      ['Password1!', TOO_COMMON],
    ];
    for (const [attempt, message] of states) {
      await password.fill(attempt);
      await dialog.getByRole('button', { name: 'Add user' }).click();
      await expect(dialog.getByText(message, { exact: true })).toBeVisible();
      await expect(password).toHaveAttribute('aria-invalid', 'true');
      await expect(password).toBeFocused();
    }
    await expect(dialog.getByLabel('Name')).toHaveValue(`E2E Rule ${suffix}`);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(rowOf(page, `E2E Rule ${suffix}`)).toHaveCount(0);
  });

  test('DEF-026: after a refusal of several fields, typing into the name keeps focus and every letter there, and so does the e-mail', async ({ page }) => {
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('E-mail (used to sign in)').fill('not-an-address');
    await dialog.getByRole('button', { name: 'Add user' }).click();
    await expect(dialog.getByText('Enter a password.')).toBeVisible();
    await expect(dialog.getByLabel('Name')).toBeFocused();

    // The later refused field first, while the one before it still has its message (the old code jumped back to it).
    await page.keyboard.press('Tab');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('abc@example.test');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toHaveValue('abc@example.test');
    await expect(dialog.getByLabel('Name')).toHaveValue('');
    await page.keyboard.press('Shift+Tab');

    // The keys go to whatever has focus, as a keyboard user does. Each key clears a message; none of them may move focus.
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await page.keyboard.type('xyz');
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await expect(dialog.getByLabel('Name')).toHaveValue('xyz');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toHaveValue('abc@example.test');

    // Tab to the e-mail, replace it, and focus stays there while the password still has its message.
    await page.keyboard.press('Tab');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('xyz@example.test');
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toHaveValue('xyz@example.test');
    await expect(dialog.getByLabel('Name')).toHaveValue('xyz');
    await expect(dialog.getByText('Enter a password.')).toBeVisible();
  });

  test('refuses an e-mail that is already used, whatever its letter case', { tag: '@one-width' }, async ({ page }, testInfo) => {
    const existing = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('Name').fill('E2E Duplicate');
    await dialog.getByLabel('E-mail (used to sign in)').fill(existing.email.toUpperCase());
    await dialog.getByLabel('First password').fill(FIRST_PASSWORD);
    await dialog.getByLabel('First password').press('Enter');
    await expect(dialog.getByText('A user with this e-mail already exists.')).toBeVisible();
    await expect(dialog).toBeVisible();
    // The server refusal takes focus to the field it names (UX spec 6.0 "Forms"; QLT-03 of AQP-269).
    await expect(dialog.getByLabel('E-mail (used to sign in)')).toBeFocused();
  });

  test('AC-3: a second Admin is refused, the current Admin is named, and nobody is added', { tag: '@one-width' }, async ({ page }) => {
    const suffix = randomBytes(3).toString('hex');
    const name = `E2E Second Admin ${suffix}`;
    await openUsers(page);
    await pressWithKeyboard(page.getByRole('button', { name: 'Add user' }));
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('Name').fill(name);
    await dialog.getByLabel('E-mail (used to sign in)').fill(`e2e.second.admin.${suffix}@example.test`);
    await dialog.getByRole('combobox', { name: 'Role' }).click();
    await page.getByRole('option', { name: 'Admin' }).click();
    await dialog.getByLabel('First password').fill(FIRST_PASSWORD);
    await dialog.getByLabel('First password').press('Enter');
    await expect(dialog.getByText(ADMIN_TAKEN)).toBeVisible();
    await expect(dialog).toBeVisible();
    // The message sits under Role and takes focus (SCR-14 "Second Admin"; QLT-03 of AQP-269).
    await expect(dialog.getByRole('combobox', { name: 'Role' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('alert').filter({ hasText: `There is already an active Admin: ${E2E_ADMIN.name}.` })).toBeVisible();
    await expect(rowOf(page, name)).toHaveCount(0);
  });
});

test.describe('edit (AC-1)', () => {
  test('changes the name and the role of a person', { tag: '@one-width' }, async ({ page }, testInfo) => {
    const person = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    await pressWithKeyboard(rowOf(page, person.name).getByRole('button', { name: `Edit ${person.name}` }));
    const dialog = page.getByRole('dialog', { name: `Edit ${person.name}` });
    await expect(dialog).toContainText(person.email);
    const renamed = `${person.name} Renamed`;
    await dialog.getByLabel('Name').fill(renamed);
    await dialog.getByRole('combobox', { name: 'Role' }).click();
    await page.getByRole('option', { name: 'Lead' }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    const row = rowOf(page, renamed);
    await expect(row).toContainText('Lead');
    await expect(row).toContainText(person.email);
  });

  test('AC-4: the Admin cannot change their own role: the role list is disabled and says why', { tag: '@one-width' }, async ({ page }) => {
    await openUsers(page);
    await pressWithKeyboard(rowOf(page, E2E_ADMIN.name).getByRole('button', { name: `Edit ${E2E_ADMIN.name}` }));
    const dialog = page.getByRole('dialog', { name: `Edit ${E2E_ADMIN.name}` });
    await expect(dialog.getByRole('combobox', { name: 'Role' })).toBeDisabled();
    await expect(dialog.getByText('You cannot change your own role.')).toBeVisible();
  });
});

test.describe('reset a password (AC-5, AC-7)', () => {
  test('asks for a password, then sets it; Escape closes the dialog and focus returns to the button', async ({ page }, testInfo) => {
    const person = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    const opener = rowOf(page, person.name).getByRole('button', { name: `Reset password for ${person.name}` });
    await pressWithKeyboard(opener);
    const dialog = page.getByRole('dialog', { name: `Reset password for ${person.name}` });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await pressWithKeyboard(opener);
    // STORY-01.05 T7: the hint begins with the rule, and the two reset states are named under the field.
    await expect(dialog.getByLabel('New password')).toHaveAccessibleDescription(
      `${RULE_HINT} The old password stops working straight away. The person must change it at their next sign-in.`,
    );
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog.getByText('Enter a password.')).toBeVisible();
    await dialog.getByLabel('New password').fill('abcdefghijkl');
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog.getByText(NEEDS_NUMBER_AND_SYMBOL, { exact: true })).toBeVisible();
    await expect(dialog.getByLabel('New password')).toBeFocused();
    await dialog.getByLabel('New password').fill(person.email.toUpperCase());
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog.getByText(SAME_AS_EMAIL, { exact: true })).toBeVisible();
    await dialog.getByLabel('New password').fill('Welcome@123');
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog.getByText(TOO_COMMON, { exact: true })).toBeVisible();
    await dialog.getByLabel('New password').fill(NEW_PASSWORD);
    await dialog.getByLabel('New password').press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: `Password set for ${person.name}.` })).toBeVisible();
    expect(await page.content()).not.toContain(NEW_PASSWORD);
  });
});

test.describe('deactivate and activate (AC-1, AC-2, AC-7)', () => {
  test('an alert dialog on the safe choice; Escape closes it and focus returns; then deactivates and activates', async ({ page }, testInfo) => {
    const person = await createDisposableUser('managed', testInfo);
    await openUsers(page);
    const opener = rowOf(page, person.name).getByRole('button', { name: `Deactivate ${person.name}` });
    await pressWithKeyboard(opener);
    const alert = page.getByRole('alertdialog', { name: `Deactivate ${person.name}?` });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(`${person.name} can no longer sign in. Their tasks and estimates stay as they are. You can reassign their open tasks. You can activate them again later.`);
    await expect(alert.getByRole('button', { name: 'Keep active' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(alert).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(rowOf(page, person.name)).toContainText('Active');

    await pressWithKeyboard(opener);
    await alert.getByRole('button', { name: 'Deactivate' }).click();
    await expect(alert).toBeHidden();
    await expect(rowOf(page, person.name)).toContainText('Deactivated');
    await expect(page.getByRole('status').filter({ hasText: `${person.name} was deactivated and can no longer sign in.` })).toBeVisible();

    await pressWithKeyboard(rowOf(page, person.name).getByRole('button', { name: `Activate ${person.name}` }));
    await expect(rowOf(page, person.name)).toContainText('Active');
    await expect(rowOf(page, person.name).getByRole('button', { name: `Deactivate ${person.name}` })).toBeVisible();
  });
});
