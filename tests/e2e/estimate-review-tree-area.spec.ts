import { expect, test, type Page } from '@playwright/test';

import { approvedEstimate } from './support/approved-estimate';
import { expectNoAxeViolations, horizontalOverflow } from './support/design-system';
import { hasUnsavedWork } from './support/part-form';
import { openTreePanel, reviewRow, reviewTree } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { columnWidth, DEFAULT_WIDTH, expectWidth, handleOf, widthButton } from './support/tree-width';

/**
 * DEF-174 slice 3b (AQP-540; UX spec 0.41 SCR-06 "Parts tree on SCR-06", LT-6; DL-548): the Lead's and the Admin's parts tree is where the Engineer's is at each width, for an estimate that can be edited (the island) and for
 * one that cannot (the locked tree). From 1024 px a persistent column with the resize separator and the "Tree width" button at 320 px, no horizontal scroll; from 768 to 1023 px a "Parts tree" button that shows and hides it;
 * below 768 px a full-width button that opens it as a drawer, and a press on a row closes the drawer and puts the focus on the open row's title. The added check of DL-548: showing, hiding, opening or resizing the tree
 * never discards text that is typed and not saved. **One check per case; each gets a task of its own through the API** (DL-422), the signed-in Lead of the set-up project is used as it is, the page is the Lead's at the
 * three widths of the projects. The stored width is the one number of SCR-05's, so each case clears it. Every name is invented.
 */

const widthOfPage = (page: Page): number => page.viewportSize()?.width ?? 1_366;
const toggle = (page: Page) => page.locator('button[aria-controls="parts-tree-panel"]');

test.afterEach(async ({ page }) => {
  await page.evaluate(() => window.localStorage.clear()).catch(() => undefined);
});

test.describe('LT-6: the Lead\'s parts tree at each width', () => {
  test('an estimate that can be edited: the column, the toggle or the drawer by width, and a press on a row in the drawer', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    // The island is up when the row's own tools are there.
    await expect(page.getByRole('button', { name: 'Add main assembly' })).toBeAttached();
    const width = widthOfPage(page);

    if (width >= 1024) {
      // From 1024 px: persistent, 320 px, the separator and the button, and the Engineer's keys on the separator.
      await expect(widthButton(page)).toBeVisible();
      await expect(handleOf(page)).toBeVisible();
      await expectWidth(page, DEFAULT_WIDTH);
      await handleOf(page).focus();
      await page.keyboard.press('ArrowRight');
      await expectWidth(page, DEFAULT_WIDTH + 16);
      await page.keyboard.press('Enter');
      await expectWidth(page, DEFAULT_WIDTH);
      expect(await columnWidth(page)).toBe(DEFAULT_WIDTH);
      await expect(toggle(page)).toHaveCount(0);
    } else if (width >= 768) {
      // 768 to 1023 px: a "Parts tree" button shows and hides the panel, with no separator and no Tree width button.
      await expect(handleOf(page)).toHaveCount(0);
      await expect(widthButton(page)).toHaveCount(0);
      await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(reviewTree(page)).toBeVisible();
      await toggle(page).click();
      await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(reviewTree(page)).toHaveCount(0);
      await toggle(page).click();
      await expect(reviewTree(page)).toBeVisible();
    } else {
      // Below 768 px: one button that names the open row opens the drawer; a press on a row closes it and the row's title has the focus.
      await expect(reviewTree(page)).toHaveCount(0);
      const button = page.getByRole('button', { name: /^Parts tree 1 / });
      await expect(button).toHaveAttribute('aria-haspopup', 'dialog');
      await button.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await reviewRow(page, '1.2').click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.locator('#part-form-title')).toContainText('1.2');
      await expect(page.locator('#part-form-title')).toBeFocused();
      await expect(page.getByRole('button', { name: /^Parts tree 1\.2 / })).toBeVisible();
    }
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await openTreePanel(page);
    await expectNoAxeViolations(page);
  });

  test('an estimate that cannot be edited (approved) has the same column, toggle or drawer, and the figures stay', async ({ page }, testInfo) => {
    const { code } = await approvedEstimate(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    const width = widthOfPage(page);
    if (width >= 1024) {
      await expect(widthButton(page)).toBeVisible();
      await expectWidth(page, DEFAULT_WIDTH);
    } else if (width >= 768) {
      await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(reviewTree(page)).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: /^Parts tree/ })).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(reviewTree(page)).toHaveCount(0);
    }
    await openTreePanel(page);
    // The Lead's own figure line is still on the rows, and no row has a toolbar (the estimate is locked).
    await expect(reviewTree(page).locator('[data-part-row]').first()).toBeVisible();
    await expect(reviewTree(page).getByRole('button', { name: /^Delete / })).toHaveCount(0);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
  });

  test('DL-548: showing, hiding, opening and resizing the tree never discards text that is typed and not saved', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    // A save that is refused leaves the value typed and unsaved, which is the state this case asks about.
    await page.route(/\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+\/inputs$/, (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
    expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
    await expect(page.getByRole('button', { name: 'Add main assembly' })).toBeAttached();
    const length = page.locator('#row-inputs').getByRole('textbox', { name: /Length/ }).first();
    await expect(length).toBeEnabled();
    // The element itself is marked, so a form that was taken down and drawn again (which would also show the same text from a draft) is told from one that never moved.
    await length.evaluate((element) => element.setAttribute('data-kept', 'yes'));
    await length.fill('123.45');
    expect(await hasUnsavedWork(page)).toBe(true);
    const width = widthOfPage(page);

    if (width >= 1024) {
      await handleOf(page).focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expectWidth(page, DEFAULT_WIDTH + 32);
      await widthButton(page).click();
      await page.getByRole('radio', { name: /Wide/ }).click();
    } else if (width >= 768) {
      await toggle(page).click();
      await expect(reviewTree(page)).toHaveCount(0);
      await toggle(page).click();
      await expect(reviewTree(page)).toBeVisible();
    } else {
      await page.getByRole('button', { name: /^Parts tree/ }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }

    const same = page.locator('#row-inputs').locator('[data-kept="yes"]');
    await expect(same, 'the very same field is still on the page').toHaveCount(1);
    await expect(same).toHaveValue('123.45');
    expect(await hasUnsavedWork(page), 'and it is still held as unsaved').toBe(true);
  });
});
