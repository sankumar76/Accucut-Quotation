import { expect, type Browser, type BrowserContext, type Page, type TestInfo } from '@playwright/test';

import { defined } from '../support/defined';

import { approvedEstimate } from './support/approved-estimate';
import { expectNoAxeViolations, horizontalOverflow } from './support/design-system';
import { formatFigure } from '../../src/lib/money';

import { assignedEstimate, assignedEstimates } from './support/assigned-estimate';
import { control, hasUnsavedWork, isPatchOfInputs, nextSave } from './support/part-form';
import { ChunkGate, type ChunkMatcher } from './support/chunk-gate';
import { CLEARED_NOTICE_TITLE } from '../../src/components/features/estimate-review/review-texts';
import { closeDrawer, columnReady, expectTreeFolded, isPhoneWidth, openTreePanel, phoneButton, reviewCard, reviewRow, reviewTree } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { test } from './support/test';
import { column, columnWidth, DEFAULT_WIDTH, expectWidth, FORM_MINIMUM, handleOf, hitAreaOf, layout, MAXIMUM, MINIMUM, widthButton } from './support/tree-width';

/**
 * DEF-174 slice 3b (AQP-540; UX spec 0.41 SCR-06 "Parts tree on SCR-06", LT-6; DL-548): the Lead's and the Admin's parts tree is where the Engineer's is at each width, for an estimate that can be edited (the island) and for
 * one that cannot (the locked tree). From 1024 px a persistent column with the resize separator and the "Tree width" button at 320 px, no horizontal scroll; from 768 to 1023 px a "Parts tree" button that shows and hides it;
 * below 768 px a full-width button that opens it as a drawer, and a press on a row closes the drawer and puts the focus on the open row's title. The added check of DL-548: showing, hiding, opening or resizing the tree
 * never discards text that is typed and not saved. **One check per case; each gets a task of its own through the API** (DL-422), the signed-in Lead of the set-up project is used as it is, the page is the Lead's at the
 * three widths of the projects. The stored width is the one number of SCR-05's, so each case clears it. Every name is invented.
 */

/** A context and a page of the project's own (its signed-in state, address and width) for a serial group of cases that share one page, as `estimate-review.spec.ts` and `leave-guard-history.spec.ts` do (AQP-488). */
async function sharedPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const { baseURL, viewport, hasTouch, storageState } = testInfo.project.use;
  const context = await browser.newContext({
    ...(storageState === undefined ? {} : { storageState }),
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(hasTouch === undefined ? {} : { hasTouch }),
  });
  return { context, page: await context.newPage() };
}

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
      // The resize separator and the Tree width button are the persistent card's, from 1024 px: not in the drawer (the negatives of the old `expectTreeControls`, LT-6).
      await expect(handleOf(page)).toHaveCount(0);
      await expect(widthButton(page)).toHaveCount(0);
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
      const [x, y] = await pointOnEdge(page);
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

/**
 * A point on the edge that is in the window: the figure tiles are above the Lead's card, so the middle of the (tall) edge can be below the bottom of the window, where the pointer reaches nothing. The edge is brought into view and the
 * point is the middle of the part of it that shows.
 */
async function pointOnEdge(page: Page): Promise<[number, number]> {
  await hitAreaOf(page).scrollIntoViewIfNeeded();
  const edge = defined(await hitAreaOf(page).boundingBox());
  const height = defined(page.viewportSize()).height;
  const [top, bottom] = [Math.max(edge.y, 0), Math.min(edge.y + edge.height, height)];
  return [edge.x + edge.width / 2, (top + bottom) / 2];
}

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
    const [x, y] = await pointOnEdge(page);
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
    const link = defined(await rows.first().locator('[data-review-row] > a[data-row-link]').first().boundingBox());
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
/** Development server only (QLT-07): the function's own name is in the script as the development bundler writes it; a minified build renames it, and a matcher that finds nothing fails the case at `gate.attempts`, so this is never a quiet pass. */
const ROW_BUTTONS: ChunkMatcher = (text) => /function RowActionsBody\(/.test(text);

/** More Tab stops than any page of this screen has: a walk that gets here has not come round, which fails the case (it is never a reason to stop quietly). */
const MAX_TAB_STOPS = 400;

/**
 * The WHOLE keyboard order. Every walk starts from the same place, the first control of the page (of the drawer, when it is open: its focus trap is walked), which is focused by the script and not found by a Tab press, since
 * Chromium starts a Tab from where the last press or focus was, and two walks would then not begin in the same place. Each following stop is a Tab press; the walk ends when focus comes back to an element it has already visited or
 * leaves the page. A stop is told by tag, role and name (the aria-label or the text), the label of a field and its number among the stops that read the same (the form's unlabelled inputs all read alike).
 */
async function tabStops(page: Page): Promise<string[]> {
  const stops: string[] = [];
  const counted = new Map<string, number>();
  const read = (): Promise<string | null> =>
    page.evaluate(() => {
      const element = document.activeElement;
      const seen = (window as unknown as { __tabSeen?: WeakSet<Element> }).__tabSeen;
      if (element === null || element === document.body || seen === undefined || seen.has(element)) return null;
      seen.add(element);
      const label = element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement ? (element.labels?.[0]?.textContent ?? '') : '';
      const name = element.getAttribute('aria-label') ?? element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60) ?? '';
      return [element.tagName.toLowerCase(), element.getAttribute('role') ?? '', name, label.trim()].join('|');
    });
  const keep = (stop: string): void => {
    const nth = (counted.get(stop) ?? 0) + 1;
    counted.set(stop, nth);
    stops.push(stop + '|#' + String(nth));
  };
  await page.evaluate(() => {
    Object.assign(window, { __tabSeen: new WeakSet<Element>() });
    window.scrollTo(0, 0);
    const root = document.querySelector('[role="dialog"]') ?? document;
    root.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')?.focus();
  });
  for (let press = 0; press < MAX_TAB_STOPS; press += 1) {
    const stop = await read();
    if (stop === null) return stops;
    keep(stop);
    await page.keyboard.press('Tab');
  }
  throw new Error('more than ' + String(MAX_TAB_STOPS) + ' tab stops: the walk did not come round');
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
    // The form's picture control is a lazy chunk of its own (picture-slot.tsx): its "Choose a file" button is drawn before the first walk, or the walk would meet that stop only the second time (a race of the case, not of the page).
    await expect(page.locator('[data-picture-zone]').getByRole('button', { name: 'Choose a file' })).toBeVisible();
    await openTreePanel(page);
    await expect.poll(() => gate.attempts, { message: 'the row buttons\' code was asked for and is being held\n' + gate.report() }).toBeGreaterThan(0);
    await expect(page.locator('[data-move-standin]')).toHaveCount(3);

    const held = await tabStops(page);
    expect(held.filter((stop) => stop.includes('Move 1')), 'the stand-ins of the three rows are in the order').toHaveLength(3);
    // The walk is the whole order and not a prefix: every visible field of the form is in it (below 768 px the drawer's trap is walked, which holds no form).
    if (!isPhoneWidth(page)) {
      const fields = await page.locator('form[data-part-form]').evaluate((form) => [...form.querySelectorAll<HTMLElement>('input, select, textarea')].filter((field) => field.offsetParent !== null && field.tabIndex >= 0 && !(field as HTMLInputElement).disabled && (field as HTMLInputElement).type !== 'hidden').length);
      expect(fields, 'the form has fields to walk').toBeGreaterThan(1);
      expect(held.filter((stop) => /^(input|select|textarea)\|/.test(stop)).length, 'the walk went through every field of the form').toBeGreaterThanOrEqual(fields);
    }

    // The element that has the focus when the code arrives keeps it: the first row's stand-in is focused, and its real handle has the focus once the code is here.
    await page.locator('[data-move-standin]').first().focus();
    gate.release();
    await expect(page.locator('[data-move-standin]')).toHaveCount(0);
    await expect(page.locator('[data-move-handle]').first(), 'the focus went with the stand-in to the real handle').toBeFocused();
    await expect(page.locator('[data-move-handle]')).toHaveCount(3);
    const arrived = await tabStops(page);
    // The code adds the "+" and "-" of each row (the stand-in holds the place of the handle, DL-551: they are not stops until they arrive). Every other stop is where it was, in the same order: nothing is lost, moved or added.
    // By position, not by count: each new stop is a "+" or "-" of a row and comes IMMEDIATELY after that row's move handle (or after the row's other new stop).
    const moveOf = (stop: string): string | undefined => /^button\|\|Move (\S+) /.exec(stop)?.[1];
    const addedOf = (stop: string): string | undefined => /^button\|\|(?:Add (?:fastener )?under|Delete) (\S+) /.exec(stop)?.[1];
    arrived.forEach((stop, index) => {
      if (held.includes(stop)) return;
      const row = addedOf(stop);
      expect(row, 'a new stop is the "+" or "-" of a row: ' + stop).toBeDefined();
      let before = index - 1;
      while (before >= 0 && !held.includes(defined(arrived[before])) && addedOf(defined(arrived[before])) === row) before -= 1;
      expect(moveOf(defined(arrived[before])), 'the new stop "' + stop + '" is right after the move handle of its own row').toBe(row);
    });
    expect(arrived.filter((stop) => held.includes(stop)), 'the stops that were there are in the same order').toEqual(held);
    if (isPhoneWidth(page)) await closeDrawer(page);
  });
});

/**
 * DL-547 T-DL555, DL-555 / DEF-178 (AQP-540): no protection may answer "nothing to protect" before its code arrives. On the Lead's page the leave guard is part of the editing island, and the code that loads on
 * demand around it (the row buttons, the drawer) is held back by a route: with a value typed and not saved, leaving by the browser's Back (and, from 768 px, by another row's link) must STOP, ask "Leave
 * without saving?" and keep the page, the row and the typed text; "Keep editing" keeps them. Not only a report that something is unsaved: the address does not change.
 */
/** Development server only, as `ROW_BUTTONS` (QLT-07). */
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
    await expect(length).toHaveValue('77.50');

    if (widthOfPage(page) >= 768) {
      await openTreePanel(page);
      await reviewRow(page, '1.2').click();
      await expect(dialog, 'another row\'s link asks').toBeVisible();
      expect(page.url(), 'and the address has not changed').toBe(here);
      await dialog.getByRole('button', { name: 'Keep editing', exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(length).toHaveValue('77.50');
    }
    gate.release();
  });
});

/**
 * QLT-01 (round 1 of #938), ux-expert's rule (DL-594 note (4)): a press on a row is a CLIENT navigation at every width, and the tree closes only after the row has really been chosen. The window carries a mark that a
 * full load would drop; the row's form shows; the panel (768 to 1023 px) or the drawer (below 768 px) is closed and the form's title has the focus. With a value typed and not saved the leave guard asks first: "Keep editing"
 * leaves the tree open (the drawer with the focus inside it), the address and the text as they were, and the same document; "Leave without saving" then chooses the row and the tree closes. One case for each width of the project; the
 * tablet project is read again at 1023 px, the widest the panel is a panel.
 */
async function markDocument(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.assign(window, { __sameDocument: true });
  });
}
const sameDocument = (page: Page): Promise<boolean> => page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument === true);

/** The tree is open where it can be closed (the drawer with the focus inside it, the panel with its button pressed), or in the page from 1024 px. */
async function expectTreeStillOpen(page: Page): Promise<void> {
  if (isPhoneWidth(page)) {
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null), 'the focus stays inside the drawer').toBe(true);
  } else if (widthOfPage(page) < 1024) {
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  }
  await expect(reviewTree(page)).toBeVisible();
}

/** Where the focus is, as a short line for a failure message (DEF-240): the element's tag and id, its role, and whether it is inside a dialog. No text, no values. */
const whereIsTheFocus = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (active === null) return 'nothing has the focus';
    return `<${active.tagName.toLowerCase()}${active.id === '' ? '' : '#' + active.id}${active.getAttribute('role') === null ? '' : ' role=' + active.getAttribute('role')}>${active.closest('[role="dialog"]') === null ? '' : ' inside a dialog'}`;
  });

/** The tree is out of the way where it can be (the drawer closed, the panel collapsed) and the open row's title has the focus. */
async function expectChosenAndFolded(page: Page, row: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp('[?]row=' + row.replace('.', '[.]') + '(#row-inputs)?$'));
  await expect(page.locator('#part-form-title')).toContainText(row);
  await expectTreeFolded(page);
  // The assertion is the same one. When it fails, the message says where the focus went (DEF-240: it was seen "inactive" twice, with no trace to show where it had gone).
  try {
    await expect(page.locator('#part-form-title')).toBeFocused();
  } catch (error) {
    throw new Error(`the title of row ${row} does not have the focus; it is on: ${await whereIsTheFocus(page)}`, { cause: error });
  }
}

async function pressedRowIsAClientNavigation(page: Page, testInfo: TestInfo): Promise<void> {
  const { code, estimateId } = await assignedTask(page, testInfo);
  await withParts(page, estimateId, 2);
  expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
  await islandUp(page);
  await markDocument(page);
  await openTreePanel(page);
  await reviewRow(page, '1.2').click();
  await expectChosenAndFolded(page, '1.2');
  expect(await sameDocument(page), 'the press was a client navigation: this is the document that was loaded').toBe(true);
}

test.describe('QLT-01: a row press is a client navigation and the tree closes after the row is chosen', () => {
  test('the press changes the row in place (no document load), the drawer or the panel closes and the title has the focus', async ({ page }, testInfo) => {
    await pressedRowIsAClientNavigation(page, testInfo);
  });

  test('the same at 1023 px, the widest the tree is a panel', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet', 'the panel is a tablet width: 768 px is the project, 1023 px is read here');
    await page.setViewportSize({ width: 1023, height: 900 });
    await pressedRowIsAClientNavigation(page, testInfo);
  });

  test('typed and not saved: the guard asks, "Keep editing" keeps the tree open, the address, the text and the document; "Leave without saving" chooses the row and the tree closes', async ({ page }, testInfo) => {
    await guardedRowPress(page, testInfo);
  });

  test('the same guarded press at 1023 px, the widest the tree is a panel (QLT-19)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet', 'the panel is a tablet width: 768 px is the project, 1023 px is read here');
    await page.setViewportSize({ width: 1023, height: 900 });
    await guardedRowPress(page, testInfo);
  });
});

async function guardedRowPress(page: Page, testInfo: TestInfo): Promise<void> {
  const { code, estimateId } = await assignedTask(page, testInfo);
  await withParts(page, estimateId, 2);
  await page.route(/\/api\/v1\/estimates\/[^/]+\/nodes\/[^/]+\/inputs$/, (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
  expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
  await islandUp(page);
  await markDocument(page);
  const length = page.locator('#row-inputs').getByRole('textbox', { name: /Length/ }).first();
  await expect(length).toBeEnabled();
  await length.fill('88.5');
  await length.blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
  const here = page.url();
  const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?' });

  await openTreePanel(page);
  await reviewRow(page, '1.2').click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expectTreeStillOpen(page);
  expect(page.url(), 'the address is as it was').toBe(here);
  expect(await sameDocument(page), 'and so is the document').toBe(true);
  await closeDrawer(page);
  await expect(length).toHaveValue('88.50');
  await openTreePanel(page);

  await reviewRow(page, '1.2').click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Leave without saving', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expectChosenAndFolded(page, '1.2');
  expect(await sameDocument(page), 'the confirmed change is a client navigation too').toBe(true);
}

/**
 * QLT-02 and QLT-05 (round 1 of #938): while the editing island's code is on its way the page is the server's first paint, and it is a whole page. The figure tiles are in view and read (nothing in the first paint says "busy":
 * the review shows its tile skeleton only while it recalculates, data-recalculating, not for a busy element); below 768 px a press on the "Parts tree" button is not lost, and opens the drawer when the code has come; and when the code does not come at all the tree is drawn in the page
 * at every width and the two buttons that could not work are not. The island's code is found by the name of its function (the development server's bundle, as `ROW_BUTTONS`).
 */
const ISLAND_CODE: ChunkMatcher = (text) => /function ReviewTreeEditor\(/.test(text);

test.describe('QLT-02, QLT-05: before the island\'s code arrives, and when it never does', () => {
  test('QLT-02: the Totals and Tool Cost tiles are in view and nothing in the page is busy while the code is held', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const gate = new ChunkGate(ISLAND_CODE);
    await gate.install(page);
    expect((await page.goto(`/estimates/${code}`, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await expect.poll(() => gate.attempts, { message: 'the island\'s code was asked for and is held\n' + gate.report() }).toBeGreaterThan(0);
    const totals = page.getByRole('region', { name: 'Totals' });
    for (const tile of ['Total Unit Production Price', 'Tool Cost']) {
      await expect(totals.locator('[data-slot="card"]').filter({ hasText: tile }).locator('p.relative > span').first(), tile + ' tile is in view').toBeVisible();
    }
    await expect(page.locator('[aria-busy="true"]'), 'nothing is busy: the first paint is a whole page, and the figure-tile skeleton belongs to a recalculation only (data-recalculating)').toHaveCount(0);
    gate.release();
    await islandUp(page);
  });

  test('QLT-05: a press on the "Parts tree" button before the code has arrived opens the drawer when it has (below 768 px)', async ({ page }, testInfo) => {
    test.skip(!isPhoneWidth(page), 'the stand-in that keeps a press is the phone\'s button');
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const gate = new ChunkGate(ISLAND_CODE);
    await gate.install(page);
    expect((await page.goto(`/estimates/${code}`, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await expect.poll(() => gate.attempts, { message: 'the island\'s code was asked for and is held\n' + gate.report() }).toBeGreaterThan(0);
    await page.locator('[data-tree-stand-in]:visible').click();
    await expect(page.getByRole('dialog'), 'nothing opens until the code is here').toHaveCount(0);
    gate.release();
    await expect(page.getByRole('dialog'), 'the press was kept and the drawer opens').toBeVisible();
    await closeDrawer(page);
  });

  test('QLT-05: when the code does not come the first paint\'s tree is in the page at every width and the two dead buttons are not', async ({ page }, testInfo) => {
    const { code, estimateId } = await assignedTask(page, testInfo);
    await withParts(page, estimateId, 2);
    const gate = new ChunkGate(ISLAND_CODE, { kind: 'refuse-first-try' });
    await gate.install(page);
    expect((await page.goto(`/estimates/${code}`, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
    await expect.poll(() => gate.retryWaiting, { message: 'the first try was refused and the second waits\n' + gate.report() }).toBe(true);
    gate.release('refuse');
    await expect(page.locator('[data-column-gave-up]')).toHaveCount(1);
    await expect(reviewTree(page), 'the tree is drawn at this width too').toBeVisible();
    const standIns = page.locator('[data-tree-stand-in]');
    for (let index = 0; index < (await standIns.count()); index += 1) await expect(standIns.nth(index)).toBeHidden();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

/**
 * "Even rows" (2), ux-expert's view of 6 Dec 2026 (to be written into ux-spec 0.43, #972), as amended by the UX ruling of 16 Dec 2026 (DEF-216, AQP-643): rows of one kind AND one state are held equal, for the 316 px drawer below 768 px. A calculated
 * Part row is as high in every calculated state (open and closed, with the toolbar shown on the open row and hidden on the others, with the widest figure), its cost details link is drawn on a sub-line of its own, keeps its 44 px target and is
 * not clipped; a cleared Part has no link (the link is drawn only while the figures are current), so it is as high as the calculated one less that sub-line (44 px); an assembly row is as high in every state; nothing scrolls sideways. (The
 * cases of `estimate-review-tree.spec.ts` compare the rows of the not calculated state.)
 */
interface RowBox {
  readonly height: number;
  /** The second line's own height. */
  readonly line: number;
  readonly link: { readonly height: number; readonly left: number; readonly right: number } | null;
  readonly left: number;
  readonly right: number;
  /** The row's own toolbar is in view (the open row's), or clipped to a point (every other row's). */
  readonly toolbarShown: boolean;
}

/** The drawer's rows by Sl. No: the height of the row, and the cost details link's box where it has one. */
async function rowBoxes(page: Page): Promise<Record<string, RowBox>> {
  return reviewTree(page).locator('[data-review-row]').evaluateAll((rows) => {
    const found: Record<string, RowBox> = {};
    for (const row of rows) {
      const slNo = new URL(row.querySelector<HTMLAnchorElement>('a[data-row-link]')?.href ?? '', window.location.href).searchParams.get('row') ?? '';
      const link = row.querySelector<HTMLAnchorElement>('[data-tree-cost-link] a');
      const [box, linkBox] = [row.getBoundingClientRect(), link?.getBoundingClientRect()];
      const toolbar = row.closest('[data-part-row]')?.querySelector('[data-row-actions]')?.getBoundingClientRect();
      found[slNo] = { toolbarShown: toolbar !== undefined && toolbar.width > 8 && toolbar.height > 8, height: box.height, line: row.querySelector('[data-tree-fig]')?.getBoundingClientRect().height ?? 0, left: box.left, right: box.right, link: linkBox === undefined ? null : { height: linkBox.height, left: linkBox.left, right: linkBox.right } };
    }
    return found;
  });
}

/** One state of the drawer's rows: its name, the row whose form is open, and the rows as measured. */
interface EvenRowsState {
  readonly name: string;
  readonly openRow: string;
  readonly boxes: Record<string, RowBox>;
}

/**
 * DL-618 (DEF-189): the one case that read five states over three page loads took 25.2 s of its 30 s on a quiet runner, and is cut into four. Each has its own estimate and its own calculated, Part open baseline, so every other
 * state is still compared with that baseline and no assertion is dropped. The four estimates are made by one hook (a hook has its own limit, as in `leave-guard-history.spec.ts` c3b, DL-404), with one sign-in of the Lead and one of the Engineer
 * between them, so a case pays only for its page load and its reads. The page is loaded once per case; the one state that changes the page's own text (the widest figure) is read last. The Lead's page is the project's own (its stored sign-in).
 */
async function calculatedBaseline(page: Page, code: string, leaveTheDrawerOpen = false): Promise<{ readonly states: EvenRowsState[]; readonly read: (name: string, openRow: string, widestFigure?: boolean, closeAfter?: boolean) => Promise<void> }> {
  expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
  await islandUp(page);
  const states: EvenRowsState[] = [];
  const read = async (name: string, openRow: string, widestFigure = false, closeAfter = true): Promise<void> => {
    await openTreePanel(page);
    // A row's toolbar is also shown while the focus is within the row (a keyboard user): the drawer puts the focus on its first control when it opens (row 1's "Close branch" button), which is not what is measured. The focus is put on the drawer itself (its own container, outside every row) before the rows are measured; before this the first state passed only because it was read before the toolbar's reveal.
    await page.getByRole('dialog').evaluate((dialog) => dialog.focus());
    await expect(page.getByRole('dialog')).toBeFocused();
    // Test only, and geometric: the widest figure the formatter can write for the inputs' limits (12 digits before the point, two decimals, a sign) is put into the figure elements before the rows are measured.
    if (widestFigure) await reviewTree(page).locator('[data-tree-figure]').evaluateAll((figures, text) => figures.forEach((figure) => { figure.textContent = text; }), formatFigure('-' + '9'.repeat(12) + '.99'));
    states.push({ name, openRow, boxes: await rowBoxes(page) });
    expect(await horizontalOverflow(page), name + ': nothing scrolls sideways').toBeLessThanOrEqual(0);
    if (closeAfter) await closeDrawer(page);
  };
  await read('calculated, the Part open', '1.1', false, !leaveTheDrawerOpen);
  return { states, read };
}

/** A value changed and saved clears every figure (the second state of the figures). */
async function clearTheFigures(page: Page): Promise<void> {
  const length = control(page, 'J');
  await expect(length).toBeEnabled();
  const saved = nextSave(page, 'J');
  await length.fill('7.5');
  await length.blur();
  expect(await saved, 'the value is saved').toBe(200);
  // What an input save shows on the page itself: the notice that the total is cleared (the tree's own line is in the drawer, and its polite status is only for a change of the parts).
  await expect(page.getByRole('status').filter({ hasText: CLEARED_NOTICE_TITLE })).toHaveCount(1);
}

/** The assembly is pressed in the drawer: the drawer closes and the form is the assembly's. */
async function openTheAssembly(page: Page): Promise<void> {
  await openTreePanel(page);
  await reviewRow(page, '1').click();
  await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
}

function expectEvenRows(states: readonly EvenRowsState[]): void {
  const [first, ...others] = states;
  const part = (state: EvenRowsState): RowBox => defined(state.boxes['1.1']);
  const assembly = (state: EvenRowsState): RowBox => defined(state.boxes['1']);
  // Rows of one kind AND one state (ruling of 16 Dec 2026, with Amendment 1): a cleared Part has no cost-details sub-line, so it is shorter than a calculated one by that line (44 px: a finger, below 1024 px). Sub-line 1 is 24 px on one line and
  // 42 px when the figure drops to its own line (the drawer is 288 px with 16 px of padding, so 256 px for a row), which is 18 px more for a row that wraps; each Part's sub-line 1 is one or the other, never between. An assembly is the same in every state.
  const isCleared = (state: EvenRowsState): boolean => state.name.startsWith('cleared');
  const wrapped = (state: EvenRowsState): boolean => part(state).line > (24 + 42) / 2;
  const extra = (state: EvenRowsState): number => (wrapped(state) ? 42 - 24 : 0);
  for (const state of others) {
    const expected = part(defined(first)).height - (isCleared(state) ? 44 : 0) - extra(defined(first)) + extra(state);
    expect(Math.abs(part(state).height - expected), `a Part row is ${expected} px high (as in "${defined(first).name}"${isCleared(state) ? ', less the link\'s sub-line' : ''}, sub-line 1 ${wrapped(state) ? 'wrapped' : 'on one line'}): ${state.name}`).toBeLessThanOrEqual(isCleared(state) || wrapped(state) !== wrapped(defined(first)) ? 2 : 1);
    expect(Math.abs(assembly(state).height - assembly(defined(first)).height), `an assembly row is as high as in "${defined(first).name}": ${state.name}`).toBeLessThanOrEqual(1);
  }
  // The toolbar is shown on the open row and clipped on the others, in each state: the heights above were taken with it shown and with it hidden.
  for (const state of states) {
    for (const [slNo, box] of Object.entries(state.boxes)) expect(box.toolbarShown, state.name + ': the toolbar of row ' + slNo + (slNo === state.openRow ? ' is shown' : ' is clipped')).toBe(slNo === state.openRow);
  }
  for (const state of states) {
    // Sub-line 1 (the count and the figure) is 24 px on one line or 42 px wrapped, to the pixel (A1.4): never a height between the two.
    expect(Math.min(Math.abs(part(state).line - 24), Math.abs(part(state).line - 42)), state.name + ': the Part\'s sub-line 1 is one line of 24 px or a wrapped one of 42 px (it is ' + part(state).line + ' px)').toBeLessThanOrEqual(2);
    if (isCleared(state)) {
      expect(part(state).link, state.name + ': a cleared Part has no way to its cost details (the link is drawn only while the figures are current)').toBeNull();
      continue;
    }
    const link = defined(part(state).link, state.name + ': the Part has the way to its cost details');
    expect(link.height, state.name + ': the link keeps its 44 px target').toBeGreaterThanOrEqual(44);
    expect(link.left, state.name + ': not clipped on the left').toBeGreaterThanOrEqual(part(state).left - 1);
    expect(link.right, state.name + ': not clipped on the right').toBeLessThanOrEqual(part(state).right + 1);
  }
}

test.describe('Even rows (2) in the drawer below 768 px: rows of the same kind are as high in every state', () => {
  // One estimate for each of the three cases (a case that clears the figures keeps its own); made once, here, so that a retry makes three new ones. The fourth case, "cleared, assembly open", is a group of its own below (DEF-189).
  test.describe.configure({ mode: 'serial' });
  let codes: string[] = [];
  const codeOf = (index: number): string => defined(codes[index]);

  test.beforeEach(({ page }) => {
    test.skip(!isPhoneWidth(page), 'the drawer is below 768 px');
  });

  test.beforeAll(async ({ browser }, testInfo) => {
    const { baseURL, viewport, hasTouch, storageState } = testInfo.project.use;
    if ((viewport?.width ?? 1_366) >= 768) return; // the drawer is below 768 px: the cases skip themselves above it
    const context = await browser.newContext({
      ...(storageState === undefined ? {} : { storageState }),
      ...(baseURL === undefined ? {} : { baseURL }),
      ...(viewport === undefined ? {} : { viewport }),
      ...(hasTouch === undefined ? {} : { hasTouch }),
    });
    try {
      codes = (await assignedEstimates(await context.newPage(), testInfo, 3, true)).map((made) => made.code);
    } finally {
      await context.close();
    }
  });

  test('calculated: a Part and an assembly keep their height with the widest figure the formatter can write; the cost details link is 44 px and not clipped; no sideways scroll', async ({ page }) => {
    const { states, read } = await calculatedBaseline(page, codeOf(0));
    await read('calculated, the widest figure the formatter can write', '1.1', true);
    expectEvenRows(states);
  });

  test('calculated: a Part and an assembly keep their height when the assembly is the open row (the Part closed)', async ({ page }) => {
    const { states, read } = await calculatedBaseline(page, codeOf(1), true);
    await openTheAssembly(page);
    await read('calculated, the assembly open (the Part closed)', '1');
    expectEvenRows(states);
  });

  test('cleared: a Part and an assembly keep their height when the Part is the open row', async ({ page }) => {
    const { states, read } = await calculatedBaseline(page, codeOf(2));
    await clearTheFigures(page);
    await read('cleared, the Part open', '1.1');
    expectEvenRows(states);
  });
});

/**
 * DEF-189 (AQP-555, DL-623, DL-637): the fourth case, "cleared, assembly open", projected 27.5 s at a draw of 0.972 (the other three are well under). It is a serial group of this one case, on one page, as c3b and AC-2 are (DL-404,
 * DL-626): the hook makes its estimate and does what was the first half of the case, unchanged: the page load and the calculated, Part open baseline read (`calculatedBaseline`). The case keeps the live clear (the input save and the
 * "figures cleared" refresh), the press on the assembly, the read and every comparison, with no reload between the hook and the case. A retry re-runs the group, hook included, with an estimate of its own.
 */
test.describe('Even rows (2), cleared with the assembly open (DEF-189): a serial group of one case, its page load and baseline in the hook', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext | undefined;
  let page: Page;
  let baseline: Awaited<ReturnType<typeof calculatedBaseline>>;

  test.beforeEach(({}, testInfo) => {
    test.skip((testInfo.project.use.viewport?.width ?? 1_366) >= 768, 'the drawer is below 768 px');
  });

  test.beforeAll(async ({ browser }, testInfo) => {
    if ((testInfo.project.use.viewport?.width ?? 1_366) >= 768) return; // the drawer is below 768 px: the case skips itself above it
    ({ context, page } = await sharedPage(browser, testInfo));
    const [made] = await assignedEstimates(page, testInfo, 1, true);
    baseline = await calculatedBaseline(page, defined(made).code);
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test('cleared: a Part and an assembly keep their height when the assembly is the open row (the Part closed)', async () => {
    await clearTheFigures(page);
    await openTheAssembly(page);
    await baseline.read('cleared, the assembly open (the Part closed)', '1');
    expectEvenRows(baseline.states);
  });
});

/**
 * QLT-20 (DEF-174 slice 3b, round 3; ux-expert and master, DL-594 notes (8), (9)): below 768 px the drawer closes one task after a row press has been dispatched, unless the leave guard is asking about that press; a held read, a press
 * the guard took over and a late dialog no longer leave a modal drawer over the form. The guard's own state (`leave-asking.ts`) is set in the task of the press, before its dialog is drawn, so a late dialog still counts. These
 * cases are the new proofs (the ten `[mobile]` master cases of `leave-guard-history.spec.ts` are the other): each is red on the parent of the fix, where the drawer stays open until the row is drawn (a held read) or for good (a
 * same-row press the guard took over). Phone only.
 */
const TYPED_UNSAVED = 'Invented text typed and not saved';
const descriptionBox = (page: Page) => page.getByRole('textbox', { name: /Description/ }).first();
const askDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Leave without saving?' });
const openDrawer = (page: Page) => page.locator('[role="dialog"][data-state="open"]');

/** The form's saves cannot go through: what is typed after this stays typed and not saved, so the guard asks. */
async function failSaves(page: Page): Promise<void> {
  await page.route(
    (url) => isPatchOfInputs(url.toString(), 'PATCH'),
    (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()),
  );
}

async function openedOn(page: Page, testInfo: TestInfo, row = '1.1'): Promise<string> {
  const { code } = await assignedEstimate(page, testInfo, false);
  expect((await page.goto(`/estimates/${code}?row=${row}`))?.status()).toBe(200);
  await islandUp(page);
  await expect(page.locator('#part-form-title')).toContainText(row);
  await expect(descriptionBox(page)).toBeEditable();
  return code;
}

/** The read of row 1 is held: it has been asked for (`reached`) and is answered when `release` is called. */
async function holdRowOneRead(page: Page, code: string): Promise<{ readonly reached: Promise<void>; readonly release: () => void }> {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reach: () => void = () => undefined;
  const reached = new Promise<void>((resolve) => {
    reach = resolve;
  });
  await page.route(
    (url) => url.pathname === `/estimates/${code}` && url.searchParams.has('_rsc') && url.searchParams.get('row') === '1',
    async (route) => {
      reach();
      await held;
      await route.continue().catch(() => undefined);
    },
  );
  return { reached, release };
}

async function typedAndNotSaved(page: Page): Promise<void> {
  await failSaves(page);
  await descriptionBox(page).fill(TYPED_UNSAVED);
  await descriptionBox(page).blur();
  await expect(page.getByRole('alert').filter({ hasText: 'The change was not saved' })).toBeVisible();
}

async function pressRow(page: Page, slNo: string): Promise<void> {
  await openTreePanel(page);
  await reviewRow(page, slNo).click();
}

test.describe('QLT-20: below 768 px the drawer closes after the press, and stays only while the leave guard asks', () => {
  test.beforeEach(({ page }) => {
    test.skip(!isPhoneWidth(page), 'the drawer is below 768 px');
  });

  test('a row whose read is held: the drawer is closed at once, the form is behind it and read-only, focus is on the "Parts tree" button, and the notice and "Reload the page" are reachable by Tab', async ({ page }, testInfo) => {
    const code = await openedOn(page, testInfo);
    const held = await holdRowOneRead(page, code);
    await pressRow(page, '1');
    await held.reached;
    // The read is held and the row on screen is still 1.1: the drawer has gone and the form is in the accessibility tree again (it was not, with the drawer over it).
    await expect(openDrawer(page)).toHaveCount(0);
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(descriptionBox(page)).toHaveAttribute('readonly', '');
    await expect(phoneButton(page)).toBeFocused();
    // After the hold's 5 s the notice says so, with a button that comes next in the Tab order from the "Parts tree" button's neighbourhood: it is reached by Tab alone, in a bounded number of presses.
    await expect(page.locator('[data-input-held-slow]')).toBeVisible({ timeout: 12_000 });
    await expect(page.locator('[data-input-held-region] [role="alert"]')).toHaveCount(0);
    // WCAG 4.1.3: the line stays a polite status and the notice takes no focus on its own.
    await expect(page.locator('[data-input-held-region] [role="status"]')).toHaveCount(1);
    await expect(phoneButton(page)).toBeFocused();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    let reachedReload = false;
    for (let presses = 0; presses < 40 && !reachedReload; presses += 1) {
      await page.keyboard.press('Tab');
      reachedReload = await page.evaluate(() => document.activeElement?.hasAttribute('data-input-held-reload') === true);
    }
    expect(reachedReload, '"Reload the page" is reached by Tab').toBe(true);
    held.release();
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  });

  test('a row whose read is held, with the focus on something else: when the row arrives its title does not take the focus (WCAG 3.2.2)', async ({ page }, testInfo) => {
    const code = await openedOn(page, testInfo);
    const held = await holdRowOneRead(page, code);
    await pressRow(page, '1');
    await held.reached;
    // The drawer's close (its animation, then the focus handed back to the "Parts tree" button, WCAG 2.4.3) is over before the focus is put somewhere else: a focus moved during that animation is the drawer's to take back.
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    await expect(phoneButton(page)).toBeFocused();
    // A control of the person's own choosing outside the form (a stand-in for the account menu or a link): the focus is on it when the row arrives.
    await page.evaluate(() => {
      const probe = document.createElement('button');
      probe.id = 'focus-probe';
      probe.textContent = 'probe';
      document.body.append(probe);
      probe.focus();
    });
    held.release();
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
    await expect(page.locator('#focus-probe')).toBeFocused();
  });

  test('the guard asks about a press of another row: the drawer stays under the question; "Keep editing" leaves it open and the text typed; the press is forgotten', async ({ page }, testInfo) => {
    await openedOn(page, testInfo);
    await typedAndNotSaved(page);
    await pressRow(page, '1');
    await expect(askDialog(page)).toBeVisible();
    await expect(openDrawer(page)).toHaveCount(1);
    await askDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(askDialog(page)).toHaveCount(0);
    await expect(openDrawer(page)).toHaveCount(1);
    await expect(page).toHaveURL(/row=1\.1/);
    // The press was forgotten: closing the drawer by hand and coming back to the page leaves the typed text where it was.
    await closeDrawer(page);
    await expect(descriptionBox(page)).toHaveValue(TYPED_UNSAVED);
  });

  test('a press back to the row on screen while the read of another row is held (u2): the guard takes it and the drawer is closed at the press, with the read still pending', async ({ page }, testInfo) => {
    const code = await openedOn(page, testInfo);
    const held = await holdRowOneRead(page, code);
    await pressRow(page, '1');
    await held.reached;
    await expect(openDrawer(page)).toHaveCount(0);
    // The row on screen is still 1.1: the link back to it is pressed before row 1 has been drawn (the guard takes it and writes it once row 1 has landed). Nothing is unsaved, so it does not ask; on the parent of the fix the open row never changes, so the drawer stayed open for good.
    await pressRow(page, '1.1');
    await expect(askDialog(page)).toHaveCount(0);
    await expect(openDrawer(page)).toHaveCount(0);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    held.release();
    await expect(page).toHaveURL(/row=1.1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toContainText('1.1');
    await expect(descriptionBox(page)).toBeEditable();
    await expect(openDrawer(page)).toHaveCount(0);
  });

  test('the guard asks about a press of another row: "Leave without saving" closes the drawer and opens that row', async ({ page }, testInfo) => {
    await openedOn(page, testInfo);
    await typedAndNotSaved(page);
    await pressRow(page, '1');
    await expect(askDialog(page)).toBeVisible();
    await askDialog(page).getByRole('button', { name: 'Leave without saving', exact: true }).click();
    await expect(openDrawer(page)).toHaveCount(0);
    await expect(page).toHaveURL(/row=1#row-inputs$/);
    await expect(page.locator('#part-form-title')).toHaveText(/^1 ·/);
  });

  test('a late guard (its question is owed while a save is still in flight): the drawer stays open before the dialog is drawn, and under it when it is', async ({ page }, testInfo) => {
    await openedOn(page, testInfo);
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    let reach: () => void = () => undefined;
    const reached = new Promise<void>((resolve) => {
      reach = resolve;
    });
    await page.route(
      (url) => isPatchOfInputs(url.toString(), 'PATCH'),
      async (route) => {
        if (route.request().method() !== 'PATCH') return route.continue();
        reach();
        await finished;
        return route.abort();
      },
    );
    await descriptionBox(page).fill(TYPED_UNSAVED);
    await descriptionBox(page).blur();
    await reached;
    await pressRow(page, '1');
    // Several tasks later the guard is still waiting for the save: no dialog yet, and the drawer is where it was.
    await page.evaluate(() => new Promise<void>((resolve) => window.setTimeout(resolve, 100)));
    await expect(askDialog(page)).toHaveCount(0);
    await expect(openDrawer(page)).toHaveCount(1);
    finish();
    await expect(askDialog(page)).toBeVisible();
    await expect(openDrawer(page)).toHaveCount(1);
    await askDialog(page).getByRole('button', { name: 'Keep editing', exact: true }).click();
    await expect(openDrawer(page)).toHaveCount(1);
  });
});
