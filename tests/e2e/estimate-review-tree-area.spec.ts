import { expect, test, type Page } from '@playwright/test';

import { defined } from '../support/defined';

import { approvedEstimate } from './support/approved-estimate';
import { expectNoAxeViolations, horizontalOverflow } from './support/design-system';
import { hasUnsavedWork } from './support/part-form';
import { ChunkGate, type ChunkMatcher } from './support/chunk-gate';
import { closeDrawer, columnReady, isPhoneWidth, openTreePanel, reviewCard, reviewRow, reviewTree } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { column, columnWidth, DEFAULT_WIDTH, expectWidth, FORM_MINIMUM, handleOf, hitAreaOf, layout, MAXIMUM, MINIMUM, widthButton } from './support/tree-width';

/**
 * DEF-174 slice 3b (AQP-540; UX spec 0.41 SCR-06 "Parts tree on SCR-06", LT-6; DL-548): the Lead's and the Admin's parts tree is where the Engineer's is at each width, for an estimate that can be edited (the island) and for
 * one that cannot (the locked tree). From 1024 px a persistent column with the resize separator and the "Tree width" button at 320 px, no horizontal scroll; from 768 to 1023 px a "Parts tree" button that shows and hides it;
 * below 768 px a full-width button that opens it as a drawer, and a press on a row closes the drawer and puts the focus on the open row's title. The added check of DL-548: showing, hiding, opening or resizing the tree
 * never discards text that is typed and not saved. **One check per case; each gets a task of its own through the API** (DL-422), the signed-in Lead of the set-up project is used as it is, the page is the Lead's at the
 * three widths of the projects. The stored width is the one number of SCR-05's, so each case clears it. Every name is invented.
 */

const widthOfPage = (page: Page): number => page.viewportSize()?.width ?? 1_366;
const toggle = (page: Page) => page.locator('button[aria-controls="parts-tree-panel"]');
/** The island is up and, below 1024 px, the column's code has taken the place of the stand-in for the "Parts tree" button (DEF-176). The drawer's own rows are not in the page while it is closed, so the foot button cannot be waited for. */
async function islandUp(page: Page): Promise<void> {
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => window.localStorage.clear()).catch(() => undefined);
});

test.describe('LT-6: the Lead\'s parts tree at each width', () => {
  test('an estimate that can be edited: the column, the toggle or the drawer by width, and a press on a row in the drawer', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await islandUp(page);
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
    await islandUp(page);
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
      await expectWidth(page, MAXIMUM);
      // The drag of the edge, as a person with a mouse does it (the hit area is the whole edge).
      const edge = defined(await hitAreaOf(page).boundingBox());
      const [x, y] = [edge.x + edge.width / 2, edge.y + Math.min(edge.height / 2, 200)];
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let step = 1; step <= 6; step += 1) await page.mouse.move(x - step * 20, y);
      await page.mouse.up();
      await expectWidth(page, MAXIMUM - 120);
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

/** Where the width's number is kept: the one key of SCR-05's (`aqp.ui.treeWidth.<person>`), whoever the person is, read from the browser's own store. */
const storedWidths = (page: Page): Promise<Record<string, string>> =>
  page.evaluate(() => Object.fromEntries(Object.keys(window.localStorage).filter((key) => key.startsWith('aqp.ui.treeWidth.')).map((key) => [key, window.localStorage.getItem(key) ?? ''])));

test.describe('LT-6 from 1024 px: the width of the Lead\'s card', () => {
  test('the card is sticky, 320 px, resized by the edge, the keys and the Tree width button; the one stored number is applied again on a reload; the form keeps its room', async ({ page }, testInfo) => {
    test.skip(widthOfPage(page) < 1024, 'the persistent card with the separator is the desktop width; the narrower widths are the cases above');
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
    await islandUp(page);
    await expect(widthButton(page)).toBeVisible();
    await expectWidth(page, DEFAULT_WIDTH);
    expect(await reviewCard(page).evaluate((card) => getComputedStyle(card).position), 'the card is sticky').toBe('sticky');
    expect(await storedWidths(page), 'nothing is stored until a gesture is made').toEqual({});

    // The keys of the separator: 16 px, 64 px with Shift, Home and End, and Enter resets to the standard width.
    await handleOf(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expectWidth(page, DEFAULT_WIDTH - 16);
    await page.keyboard.press('Shift+ArrowRight');
    await expectWidth(page, DEFAULT_WIDTH + 48);
    await page.keyboard.press('Home');
    await expectWidth(page, MINIMUM);
    await page.keyboard.press('End');
    await expectWidth(page, MAXIMUM);
    await page.keyboard.press('Enter');
    await expectWidth(page, DEFAULT_WIDTH);
    expect(await storedWidths(page), 'a reset removes the stored width').toEqual({});

    // The drag of the right edge: nothing is stored while the pointer moves, the width is stored once at the end.
    const edge = defined(await hitAreaOf(page).boundingBox());
    const [x, y] = [edge.x + edge.width / 2, edge.y + Math.min(edge.height / 2, 200)];
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let step = 1; step <= 6; step += 1) await page.mouse.move(x + step * 10, y);
    await expect(handleOf(page)).toHaveAttribute('aria-valuenow', '380');
    expect(await storedWidths(page), 'nothing is stored while the pointer moves').toEqual({});
    await page.mouse.up();
    await expectWidth(page, 380);
    expect(Object.values(await storedWidths(page)), 'stored once, at the end of the gesture').toEqual(['380']);

    // The "Tree width" button: Narrow 256, Standard 320, Wide 400.
    await widthButton(page).click();
    const group = page.getByRole('radiogroup', { name: 'Tree width' });
    await expect(group.getByRole('radio')).toHaveCount(3);
    await group.getByRole('radio', { name: 'Narrow (256 px)' }).click();
    await expectWidth(page, 256);
    expect(Object.values(await storedWidths(page))).toEqual(['256']);

    // The stored number is applied again by the island, as the Engineer's page applies it when its code is up (the gap between the server's first paint at 320 px and the island is master's question, DL-594 (3)).
    await page.reload({ waitUntil: 'domcontentloaded' });
    await islandUp(page);
    await expectWidth(page, 256);
    const room = await layout(page);
    expect(room.card, 'the form keeps at least one card of 232 px').toBeGreaterThanOrEqual(FORM_MINIMUM);
    expect(room.overflow, 'no sideways scroll').toBeLessThanOrEqual(0);
    await expect(column(page)).toBeVisible();
  });
});

test.describe('LT-5: the rows\' toolbar and "Add main assembly" in the foot', () => {
  test('on an estimate that can be edited every row has the Engineer\'s toolbar and the foot holds "Add main assembly" under a hairline, above the legends; on an approved one none is drawn', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
    await islandUp(page);
    await openTreePanel(page);
    const rows = reviewTree(page).locator('[data-part-row]');
    await expect(rows).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      const toolbar = rows.nth(index).locator('[data-row-actions]').first();
      await expect(toolbar.getByRole('button', { name: /^Move / })).toHaveCount(1);
      await expect(toolbar.getByRole('button', { name: /^Delete / })).toHaveCount(1);
    }
    // The "+" is on a Main Assembly and a Part; the toolbar is under the row's link, never over it.
    await expect(reviewTree(page).getByRole('button', { name: /^Add under 1 / })).toHaveCount(1);
    const link = defined(await rows.first().locator('a[data-row-link]').boundingBox());
    const bar = defined(await rows.first().locator('[data-row-actions]').first().boundingBox());
    expect(bar.y + 1, 'the toolbar is on its own line under the row').toBeGreaterThanOrEqual(link.y + link.height);

    // The foot: a hairline, then the button, then the legends.
    const foot = reviewCard(page).locator('[data-tree-foot]');
    await expect(foot).toBeVisible();
    expect(Number.parseFloat(await foot.evaluate((element) => getComputedStyle(element).borderTopWidth)), 'a hairline above the foot').toBeGreaterThan(0);
    const add = defined(await foot.getByRole('button', { name: 'Add main assembly' }).boundingBox());
    const legend = defined(await foot.locator('[data-tree-legend]').boundingBox());
    expect(add.y + add.height, '"Add main assembly" is above the legends').toBeLessThanOrEqual(legend.y + 1);
    const lastRow = defined(await rows.last().boundingBox());
    expect(add.y, 'and under the last row').toBeGreaterThanOrEqual(lastRow.y + lastRow.height - 1);
    await closeDrawer(page);
  });

  test('an approved estimate has no toolbar and no "Add main assembly" (they are not drawn, not disabled)', async ({ page }, testInfo) => {
    const { code } = await approvedEstimate(page, testInfo);
    expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
    await openTreePanel(page);
    await expect(reviewTree(page).locator('[data-part-row]').first()).toBeVisible();
    await expect(page.locator('[data-row-actions]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add main assembly' })).toHaveCount(0);
    await closeDrawer(page);
  });
});

/**
 * DL-547 T-DEF176, DEF-176 (AQP-540): the parts that load on demand hold their place in the keyboard order BEFORE their code arrives. The row buttons' code (`row-actions-body`) is held back by a route
 * (found by what it contains, as the leave guard's is in `estimate-leave-loading.spec.ts`), the full order of the tab stops is read with the Tab key, the code is let go, and the order is read again: it is
 * the same list, name for name. A matcher that finds no script fails the case (`gate.attempts`), so the hold is proved to have held something. Below 768 px the tree is read with the drawer open (its code is not held).
 */
const ROW_BUTTONS: ChunkMatcher = (text) => /function RowActionsBody\(/.test(text);

/** The tab stops, by pressing Tab from the top of the page (or round the drawer's focus trap) until a stop comes round again: role, name and tag of each. */
async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    window.scrollTo(0, 0);
  });
  const seen: string[] = [];
  for (let press = 0; press < 160; press += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const element = document.activeElement;
      if (element === null || element === document.body) return null;
      const name = element.getAttribute('aria-label') ?? element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60) ?? '';
      return `${element.tagName.toLowerCase()}|${element.getAttribute('role') ?? ''}|${name}`;
    });
    if (stop === null || seen.includes(stop)) break;
    seen.push(stop);
  }
  return seen;
}

test.describe('DEF-176: the keyboard order does not change when the row buttons\' code arrives', () => {
  test('the same tab stops, in the same order, with the code held and after it has come', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const gate = new ChunkGate(ROW_BUTTONS);
    await gate.install(page);
    expect((await page.goto(`/estimates/${code}?row=1.1`, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await islandUp(page);
    if (widthOfPage(page) >= 1024) await expect(widthButton(page)).toBeVisible();
    await openTreePanel(page);
    await expect.poll(() => gate.attempts, { message: 'the row buttons\' code was asked for and is being held\n' + gate.report() }).toBeGreaterThan(0);
    await expect(page.locator('[data-move-standin]')).toHaveCount(3);

    const held = await tabStops(page);
    expect(held.filter((stop) => stop.includes('Move 1')), 'the stand-ins of the three rows are in the order').toHaveLength(3);

    gate.release();
    await expect(page.locator('[data-move-standin]')).toHaveCount(0);
    await expect(page.locator('[data-move-handle]')).toHaveCount(3);
    const arrived = await tabStops(page);
    expect(arrived, 'the full keyboard order is the same before and after the code arrives').toEqual(held);
    if (isPhoneWidth(page)) await closeDrawer(page);
  });
});

/**
 * DL-547 T-DL555, DL-555 / DEF-178 (AQP-540): no protection may answer "nothing to protect" before its code arrives. On the Lead's page the leave guard is part of the editing island, and the code that loads on
 * demand around it (the row buttons, the drawer) is held back by a route: with a value typed and not saved, leaving by the browser's Back (and, from 768 px, by another row's link) must STOP, ask "Leave
 * without saving?" and keep the page, the row and the typed text; "Keep editing" keeps them. Not only a report that something is unsaved: the address does not change.
 */
const LAZY_CODE: ChunkMatcher = (text) => /function RowActionsBody\(/.test(text) || /function PartsTreeDrawer\(/.test(text);

test.describe('DL-555: with the column\'s code held back the leave guard still stops a navigation', () => {
  test('a value typed and not saved, then Back and another row\'s link: the page asks, stays on its address and keeps the text', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const gate = new ChunkGate(LAZY_CODE);
    await gate.install(page);
    // A save that is refused leaves the value typed and not saved, which arms the guard.
    await page.route(/\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+\/inputs$/, (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
    await page.goto('/queue');
    expect((await page.goto(`/estimates/${code}?row=1.1`, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await islandUp(page);
    if (isPhoneWidth(page)) {
      // The drawer's code is asked for by the first press and held: the button is busy and nothing opens.
      await page.getByRole('button', { name: /^Parts tree/ }).click();
    }
    await expect.poll(() => gate.attempts, { message: 'the held code was asked for\n' + gate.report() }).toBeGreaterThan(0);

    const length = page.locator('#row-inputs').getByRole('textbox', { name: /Length/ }).first();
    await expect(length).toBeEnabled();
    await length.fill('77.5');
    await length.blur();
    await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
    const here = page.url();
    const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?' });

    await page.evaluate(() => window.history.back());
    await expect(dialog, 'Back asks').toBeVisible();
    expect(page.url(), 'and the address has not changed').toBe(here);
    await dialog.getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(page.url()).toBe(here);
    await expect(length).toHaveValue('77.5');

    if (widthOfPage(page) >= 768) {
      await openTreePanel(page);
      await reviewRow(page, '1.2').click();
      await expect(dialog, 'another row\'s link asks').toBeVisible();
      expect(page.url(), 'and the address has not changed').toBe(here);
      await dialog.getByRole('button', { name: 'Keep editing', exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(length).toHaveValue('77.5');
    }
    gate.release();
  });
});
