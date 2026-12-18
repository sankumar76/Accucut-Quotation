import { expect, type Page, type TestInfo } from '@playwright/test';

import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { waitUntilHydrated } from './support/design-system';
import { openForm } from './support/part-form';
import { columnReady } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { activeNow } from './support/tab-stops';
import { test } from './support/test';

/**
 * DEF-235 (AQP-662, DL-874; found by probe P of AQP-656): keyboard focus onto a control that is IN a sticky bar made the page jump. The page keeps a focused field clear of the bars with `scroll-padding-top: var(--sticky-top)`
 * and `scroll-padding-bottom: var(--sticky-bottom)` on `html`, and a control of a bar sits in that very padding, so the browser's own scroll for the focus moved the document to bring it out of the padding. The fix is CSS only: the
 * bar and everything in it take an equal negative scroll margin on the bar's own edge, keyed on `[data-sticky-bar]`, the attribute `use-sticky-offsets.ts` measures.
 *
 * **What a case asserts.** The page is scrolled to its middle first (a jump needs somewhere to go). Then Tab goes from the stop before a bar onto its first control and on through its controls, Shift+Tab comes back through them, and
 * Shift+Tab goes from the stop after the bar onto its last control; after every key the page's `scrollY` is the same as before it (+/-1 px), and every `scroll` event of the step is counted, so a jump that settles back is
 * caught too. Tab is never pressed from the last stop of a page: the Next.js overlay of the development server is the next stop there (DL-860), so the review bar's own last control (Calculate) is only ever Tab's target.
 * The four bars: the top bar and the review's action bar on the Lead's page (`?row=1.1`, the long page of `estimate-review-action-bar.spec.ts`); the top bar, the section strip and the calculate bar on the Engineer's SCR-05.
 * Each project runs at its own size: 360 x 800 (mobile), 768 x 1024 (tablet) and 1024 x 768 (desktop). Without the rule these cases are red: the scroll for the focus of a bar's control is the padding's, up to the bar's own height.
 *
 * **2.4.11 guards (WCAG).** The rule cancels the padding for the bars and for nothing else, so a content control must still be revealed clear of the bars. A content control is put 13 px under the bottom bar (and, in the other
 * case, 10 px under the top bars) by scrolling the page, its neighbour in the tab order is focused without scrolling, and Tab (Shift+Tab for the top) goes onto it: it ends fully between the bars. These pass with and without the
 * rule; they are there so the rule cannot take a content control from view.
 *
 * **Sticky, but not bars (2d).** The side navigation (an `aside` from 1024 px), the review's tree card and the cost details' tree panel are sticky and are NOT in the rule: the same walk is made through each, from 1024 px (desktop
 * project), to show that the page does not jump for them either. Every name and path is invented.
 */

const SIZES = { mobile: { width: 360, height: 800 }, tablet: { width: 768, height: 1_024 }, desktop: { width: 1_024, height: 768 } } as const;
const sizeOf = (testInfo: TestInfo): { readonly width: number; readonly height: number } => SIZES[testInfo.project.name as keyof typeof SIZES] ?? SIZES.desktop;
const FROM_1024 = 'sticky but not a bar: it is a column from 1024 px, so it runs in the desktop project';
const STOP_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

/** The page is as long as the case needs, and it is scrolled to its middle: the page's scrollY there. */
async function scrolledToMiddle(page: Page, least: number): Promise<number> {
  const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(room, 'the page is taller than the window, so a jump has somewhere to go').toBeGreaterThanOrEqual(least);
  await page.evaluate((y) => window.scrollTo(0, y), Math.floor(room / 2));
  await settle(page);
  return scrollY(page);
}

const scrollY = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** A few frames: a scroll that the focus causes is made in the same task as the focus, so it has happened by then. */
const settle = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const tick = (): void => {
          frames += 1;
          if (frames >= 6) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

/** From here on, every scroll event of the window is recorded (a jump that settles back is a jump). */
const trackScroll = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const seen: number[] = [];
    Reflect.set(window, '__scrollSeen', seen);
    window.addEventListener('scroll', () => { seen.push(window.scrollY); }, { passive: true });
  });

/** The scroll positions seen since the last call. */
const takeScroll = (page: Page): Promise<number[]> =>
  page.evaluate(() => {
    const seen = Reflect.get(window, '__scrollSeen') as number[];
    return seen.splice(0, seen.length);
  });

interface Around {
  readonly inside: ReadonlyArray<string>;
  readonly before: string | null;
  readonly after: string | null;
}

/**
 * The tab stops (a link, an enabled button or a field that is drawn: the page's own order) inside `scope`, and the stop just before the first and just after the last. `focus` moves the focus to the one before or after WITHOUT
 * scrolling, so a case starts a Tab or a Shift+Tab from where the page is. A stop is named `tag#id:text`, as `activeNow` names the focused element.
 */
function stopsAround(page: Page, scope: string, focus: 'before' | 'after' | 'none'): Promise<Around> {
  return page.evaluate(
    ({ selector, within, which }) => {
      const all = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible');
      const name = (element: HTMLElement | undefined): string | null => (element === undefined ? null : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`);
      const indexes = all.flatMap((element, index) => (element.closest(within) === null ? [] : [index]));
      const first = indexes[0];
      const last = indexes[indexes.length - 1];
      const before = first === undefined ? undefined : all[first - 1];
      const after = last === undefined ? undefined : all[last + 1];
      if (which === 'before') before?.focus({ preventScroll: true });
      if (which === 'after') after?.focus({ preventScroll: true });
      return { inside: indexes.map((index) => name(all[index]) ?? ''), before: name(before), after: name(after) };
    },
    { selector: STOP_SELECTOR, within: scope, which: focus },
  );
}

/** One key, and the page did not move: `scrollY` and every scroll event of the step are within 1 px of `from`, and the focus is on `expected`. */
async function press(page: Page, key: 'Tab' | 'Shift+Tab', from: number, expected: string, what: string, failures: string[]): Promise<void> {
  await takeScroll(page);
  await page.keyboard.press(key);
  await settle(page);
  const seen = [await scrollY(page), ...(await takeScroll(page))];
  const worst = Math.max(...seen.map((y) => Math.abs(y - from)));
  if (worst > 1) failures.push(`${what}: after ${key} the page scrolled from ${from.toFixed(1)} px (seen ${seen.map((y) => y.toFixed(1)).join(', ')}), ${worst.toFixed(1)} px away`);
  const active = await activeNow(page);
  if (active !== expected) failures.push(`${what}: ${key} went to ${active}, the next stop is ${expected}`);
}

/**
 * The walk of DEF-235 through one bar (or one sticky panel): the page is scrolled to its middle, Tab goes onto the first control from the stop before it and through the others in order (never past the last), Shift+Tab goes
 * back through them, and Shift+Tab goes from the stop after the bar onto its last control (where the page has a stop after it). Returns the failures, so one run shows every one.
 */
async function walk(page: Page, scope: string, what: string, minimum: { readonly stops: number; readonly room: number }): Promise<string[]> {
  const failures: string[] = [];
  const { inside } = await stopsAround(page, scope, 'none');
  expect(inside.length, `${what}: the stops of ${scope}: ${inside.join(' | ')}`).toBeGreaterThanOrEqual(minimum.stops);
  const from = await scrolledToMiddle(page, minimum.room);
  await trackScroll(page);
  const outside = await stopsAround(page, scope, 'before');
  const first = inside[0] ?? '';
  if (outside.before !== null) await press(page, 'Tab', from, first, `${what}: Tab from ${outside.before} onto the first control`, failures);
  for (let index = 1; index < inside.length; index += 1) await press(page, 'Tab', from, inside[index] ?? '', `${what}: Tab onto control ${index + 1}`, failures);
  for (let index = inside.length - 2; index >= 0; index -= 1) await press(page, 'Shift+Tab', from, inside[index] ?? '', `${what}: Shift+Tab back onto control ${index + 1}`, failures);
  const around = await stopsAround(page, scope, 'after');
  if (around.after !== null) await press(page, 'Shift+Tab', from, inside[inside.length - 1] ?? '', `${what}: Shift+Tab from ${around.after} onto the last control`, failures);
  return failures;
}

interface Placed {
  readonly name: string;
  readonly neighbour: string;
}

/**
 * Puts a content control where the guard needs it, by scrolling the page: 13 px under the top edge of the bottom bar ('bottom'), or 10 px under the bottom edge of the top bars ('top'), and focuses its neighbour in the tab order
 * (before it for 'bottom', after it for 'top') without scrolling. Only a control that moves with the page is used (not one in a sticky column or in a box that scrolls itself, not one in a bar, the side navigation or a
 * dialog), the cost-details links first, as the case of probe P was. Answers null when no control can be placed.
 */
function placeContent(page: Page, edge: 'bottom' | 'top'): Promise<Placed | null> {
  return page.evaluate(
    ({ selector, which }) => {
      const all = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible');
      const name = (element: HTMLElement): string => `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`;
      const bars = (side: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(`[data-sticky-bar='${side}']`)).filter((bar) => bar.getClientRects().length > 0);
      const topEdge = Math.max(0, ...bars('top').map((bar) => bar.getBoundingClientRect().bottom));
      const bottomEdge = Math.min(window.innerHeight, ...bars('bottom').map((bar) => bar.getBoundingClientRect().top));
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const movesWithThePage = (element: HTMLElement): boolean => {
        for (let node: HTMLElement | null = element; node !== null && node !== document.body; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.position === 'sticky' || style.position === 'fixed') return false;
          if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) return false;
        }
        return true;
      };
      const content = all
        .map((element, index) => ({ element, index }))
        .filter(({ element }) => element.closest('[data-sticky-bar]') === null && element.closest('aside') === null && element.closest('[role="dialog"]') === null && movesWithThePage(element));
      const ranked = [...content.filter(({ element }) => (element.textContent ?? '').trim() === 'View cost details'), ...content.filter(({ element }) => (element.textContent ?? '').trim() !== 'View cost details')];
      for (const { element, index } of ranked.slice(0, 60)) {
        const neighbour = all[which === 'bottom' ? index - 1 : index + 1];
        if (neighbour === undefined) continue;
        const want = which === 'bottom' ? bottomEdge + 13 : topEdge - 10;
        const target = window.scrollY + element.getBoundingClientRect().top - want;
        if (target < 0 || target > room) continue;
        window.scrollTo(0, target);
        if (Math.abs(element.getBoundingClientRect().top - want) > 1) continue;
        neighbour.focus({ preventScroll: true });
        return { name: name(element), neighbour: name(neighbour) };
      }
      return null;
    },
    { selector: STOP_SELECTOR, which: edge },
  );
}

/** Where the focused element is against the bars, in one step: its box, the bottom edge of the top bars and the top edge of the bottom bar. */
const focusedAgainstBars = (page: Page): Promise<{ readonly name: string; readonly top: number; readonly bottom: number; readonly topEdge: number; readonly bottomEdge: number }> =>
  page.evaluate(() => {
    const element = document.activeElement;
    const box = element === null ? new DOMRect() : element.getBoundingClientRect();
    const bars = (side: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(`[data-sticky-bar='${side}']`)).filter((bar) => bar.getClientRects().length > 0);
    return {
      name: element === null ? 'none' : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`,
      top: box.top,
      bottom: box.bottom,
      topEdge: Math.max(0, ...bars('top').map((bar) => bar.getBoundingClientRect().bottom)),
      bottomEdge: Math.min(window.innerHeight, ...bars('bottom').map((bar) => bar.getBoundingClientRect().top)),
    };
  });

/**
 * The 2.4.11 guards of one page: a content control that starts under the bottom bar is reached by Tab and ends fully clear above it (and below the top bars), and one that starts under the top bars is reached by Shift+Tab and ends
 * fully clear below them (and above the bottom bar). Returns the failures.
 */
async function guards(page: Page, what: string): Promise<string[]> {
  const failures: string[] = [];
  for (const [edge, key] of [['bottom', 'Tab'], ['top', 'Shift+Tab']] as const) {
    const placed = await placeContent(page, edge);
    if (placed === null) {
      failures.push(`${what}: no content control could be put under the ${edge} bar`);
      continue;
    }
    await page.keyboard.press(key);
    await settle(page);
    const at = await focusedAgainstBars(page);
    if (at.name !== placed.name) failures.push(`${what}: ${key} from ${placed.neighbour} went to ${at.name}, ${placed.name} was next`);
    if (at.bottom > at.bottomEdge + 1) failures.push(`${what}: ${key} onto ${placed.name} (put under the ${edge} bar): it ends ${(at.bottom - at.bottomEdge).toFixed(1)} px under the bottom bar`);
    if (at.top < at.topEdge - 1) failures.push(`${what}: ${key} onto ${placed.name} (put under the ${edge} bar): it ends ${(at.topEdge - at.top).toFixed(1)} px under the top bars`);
  }
  return failures;
}

/** The page has measured its bars (`use-sticky-offsets.ts` publishes `--sticky-top`, and `--sticky-bottom` where there is a bottom bar), so a focus before that is not read as a failure of the rule. */
const metered = (page: Page, bottomBar = true): Promise<unknown> =>
  page.waitForFunction(
    (withBottom) => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-top')) > 0 && (!withBottom || Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0),
    bottomBar,
  );

/** The Lead's page of a Draft with a Main Assembly and one Part, opened on the Part (`?row=1.1`): nothing calculated, the long form below the tiles; the bars are the top bar and the action bar. */
async function leadsLongPage(page: Page, testInfo: TestInfo): Promise<string> {
  const { code, estimateId } = await assignedTask(page, testInfo);
  await withParts(page, estimateId, 1);
  await page.setViewportSize(sizeOf(testInfo));
  expect((await page.goto(`/estimates/${code}?row=1.1`))?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  await expect(page.locator('#review-actions')).toBeVisible();
  await waitUntilHydrated(page, '#review-calculate');
  await metered(page);
  return code;
}

/** The Engineer's SCR-05: the part form of a new Engineer's task. The bars are the top bar, the section strip and the calculate bar. */
async function engineersForm(page: Page, testInfo: TestInfo): Promise<void> {
  await page.setViewportSize(sizeOf(testInfo));
  await openForm(page, testInfo);
  await expect(page.locator('[data-section-strip]')).toBeVisible();
  await expect(page.locator('[data-calculate-bar]')).toBeVisible();
  await metered(page);
}

test.describe('DEF-235: focus onto a control of a sticky bar does not move the page', () => {
  test('the Lead\'s page: the action bar (Ignore RFQ and Calculate; Tab, Shift+Tab, and Tab between the two)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, '#review-actions', 'review action bar', { stops: 2, room: 200 });
    expect(failures, 'the review action bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Lead\'s page: the top bar (Tab, Shift+Tab, and Tab between its controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, "header[data-sticky-bar='top']", 'top bar of the review', { stops: 2, room: 200 });
    expect(failures, 'the top bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Lead\'s page: a content control under the bottom bar, reached by Tab, ends clear of it; one under the top bar, reached by Shift+Tab, ends clear below it (2.4.11)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    expect(await guards(page, 'review page'), 'the content controls end between the bars').toEqual([]);
  });

  test('the Engineer\'s SCR-05: the calculate bar (Tab, Shift+Tab, and between its controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await engineersForm(page, testInfo);
    const failures = await walk(page, '[data-calculate-bar]', 'calculate bar', { stops: 1, room: 200 });
    expect(failures, 'the calculate bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Engineer\'s SCR-05: the top bar and the section strip (Tab, Shift+Tab, and between their controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await engineersForm(page, testInfo);
    const failures = [
      ...(await walk(page, "header[data-sticky-bar='top']", 'top bar of SCR-05', { stops: 2, room: 200 })),
      ...(await walk(page, '[data-section-strip]', 'section strip', { stops: 2, room: 200 })),
    ];
    expect(failures, 'the top bar and the section strip: the page must not scroll for the focus of their controls').toEqual([]);
  });

  test('the Engineer\'s SCR-05: a content control under the bottom bar, reached by Tab, ends clear of it; one under the top bars, reached by Shift+Tab, ends clear below them (2.4.11)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await engineersForm(page, testInfo);
    expect(await guards(page, 'SCR-05'), 'the content controls end between the bars').toEqual([]);
  });
});

test.describe('DEF-235 (2d): the sticky panels that are not bars do not move the page either, from 1024 px', () => {
  test('the side navigation on the Lead\'s page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', FROM_1024);
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, 'aside[data-on-dark]', 'side navigation', { stops: 2, room: 200 });
    expect(failures, 'the side navigation: the page must not scroll for the focus of its links').toEqual([]);
  });

  test('the parts-tree card of the review (SCR-06)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', FROM_1024);
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, '[data-review-tree]', 'tree card of the review', { stops: 2, room: 200 });
    expect(failures, 'the review tree card: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the parts-tree panel of the cost details (SCR-07)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', FROM_1024);
    test.setTimeout(240_000);
    const { owner, code } = await engineerWithEstimate(testInfo);
    await calculateWithoutThePage(page, owner);
    await signInAsLead(page, testInfo);
    await page.setViewportSize(sizeOf(testInfo));
    expect((await page.goto(`/estimates/${code}/costs/1`))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cost details');
    await expect(page.locator('[data-cost-tree]')).toBeVisible();
    // Every stage is opened, so the page is longer than the window and a jump has somewhere to go.
    await page.evaluate(() => document.querySelectorAll('details').forEach((details) => { details.open = true; }));
    await metered(page, false);
    const failures = await walk(page, '[data-cost-tree]', 'tree panel of the cost details', { stops: 1, room: 100 });
    expect(failures, 'the cost-details tree panel: the page must not scroll for the focus of its links').toEqual([]);
  });
});
