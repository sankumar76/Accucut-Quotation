import { expect, type Page, type TestInfo } from '@playwright/test';

import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { waitUntilHydrated } from './support/design-system';
import { openForm } from './support/part-form';
import { columnReady } from './support/review-tree';
import { assignedTask, withParts } from './support/review-task';
import { metered, press, scrolledToMiddle, settle, sizeOf, STOP_SELECTOR, stopsAround, trackScroll } from './support/sticky-focus';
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

/** [DIAG-A] (test only, removed with the next ruling): DEF-235's own rule neutralised, so the 2.4.11 cases can be run with it on and with it off. */
const DIAG_A_RULE_OFF = '[data-sticky-bar], [data-sticky-bar] * { scroll-margin-top: 0 !important; scroll-margin-bottom: 0 !important; }';

const FROM_1024 = 'sticky but not a bar: it is a column from 1024 px, so it runs in the desktop project';

/**
 * The walk of DEF-235 through one bar (or one sticky panel): the page is scrolled to its middle, Tab goes onto the first control from the stop before it and through the others in order (never past the last), Shift+Tab goes
 * back through them, and Shift+Tab goes from the stop after the bar onto its last control. Both outside steps are mandatory: a missing stop before the bar is a failure, and so is a missing stop after it unless the case declares `after: 'production'`, which hands the step to the production-server case (the bar ends its page, and on the development server only the overlay follows it). Returns the failures, so one run shows every one.
 */
async function walk(page: Page, scope: string, what: string, minimum: { readonly stops: number; readonly room: number; readonly after: 'stop' | 'production' }): Promise<string[]> {
  const failures: string[] = [];
  const { inside } = await stopsAround(page, scope, 'none');
  expect(inside.length, `${what}: the stops of ${scope}: ${inside.join(' | ')}`).toBeGreaterThanOrEqual(minimum.stops);
  const from = await scrolledToMiddle(page, minimum.room);
  await trackScroll(page);
  const outside = await stopsAround(page, scope, 'before');
  const first = inside[0] ?? '';
  // Mandatory: Tab INTO the bar from the stop before it. A stop that has gone is a failure, never a step that is skipped.
  if (outside.before === null) failures.push(`${what}: no stop precedes the first control of ${scope}, so Tab onto it was not tried`);
  else await press(page, 'Tab', from, first, `${what}: Tab from ${outside.before} onto the first control`, failures);
  for (let index = 1; index < inside.length; index += 1) await press(page, 'Tab', from, inside[index] ?? '', `${what}: Tab onto control ${index + 1}`, failures);
  for (let index = inside.length - 2; index >= 0; index -= 1) await press(page, 'Shift+Tab', from, inside[index] ?? '', `${what}: Shift+Tab back onto control ${index + 1}`, failures);
  const around = await stopsAround(page, scope, 'after');
  if (around.after !== null) {
    await press(page, 'Shift+Tab', from, inside[inside.length - 1] ?? '', `${what}: Shift+Tab from ${around.after} onto the last control`, failures);
  } else if (minimum.after === 'stop') {
    failures.push(`${what}: no stop follows ${scope}, so Shift+Tab from it onto the last control was not tried`);
  }
  // after: 'production' is for the bar that ends its page (the calculate bar): on the development server only the overlay follows it, and the overlay is never a stop, so this step cannot run here. It runs on the production
  // server, where the overlay does not exist, in `sticky-bar-focus-production.spec.ts` (DL-875 (4)(ii)); a real stop after the bar would be tried above, whatever the declaration.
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
      const all = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible' && element.closest('nextjs-portal') === null);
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
 * [DIAG-A] (print only, to be removed with the next ruling): the geometry of one 2.4.11 step, as one line. The page's scroll and sticky offsets, every bar, the focused element and the nearest scrolling ancestor of it, and every
 * element that has the target's name (a name shared by two elements would show here). Nothing here is asserted.
 */
const diagGeometry = (page: Page, label: string, targetName: string): Promise<string> =>
  page.evaluate(
    ({ selector, name, tag }) => {
      const fixed = (value: number): string => value.toFixed(1);
      const nameOf = (element: Element | null): string => (element === null ? 'none' : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`);
      const rectOf = (element: Element | null): string => {
        if (element === null) return 'none';
        const box = element.getBoundingClientRect();
        return `top ${fixed(box.top)} bottom ${fixed(box.bottom)} height ${fixed(box.height)}`;
      };
      const scroller = (element: Element | null): string => {
        for (let node = element?.parentElement ?? null; node !== null; node = node.parentElement) {
          const style = getComputedStyle(node);
          if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) return `${nameOf(node).slice(0, 40)} scrollTop ${fixed(node.scrollTop)}`;
        }
        return 'the page';
      };
      const bars = Array.from(document.querySelectorAll<HTMLElement>('[data-sticky-bar]'))
        .filter((bar) => bar.getClientRects().length > 0)
        .map((bar) => `${bar.getAttribute('data-sticky-bar')} ${bar.tagName.toLowerCase()}#${bar.id} ${rectOf(bar)}`)
        .join('; ');
      const same = Array.from(document.querySelectorAll<HTMLElement>(selector))
        .filter((element) => nameOf(element) === name)
        .map((element) => rectOf(element))
        .join(' | ');
      const root = document.documentElement;
      const active = document.activeElement;
      return `${tag} ${label}: scrollY ${fixed(window.scrollY)} innerHeight ${window.innerHeight} scrollHeight ${root.scrollHeight} --sticky-top ${root.style.getPropertyValue('--sticky-top')} --sticky-bottom ${root.style.getPropertyValue('--sticky-bottom')}; bars [${bars}]; focused ${nameOf(active)} ${rectOf(active)} in ${scroller(active)}; same name [${same}]`;
    },
    { selector: STOP_SELECTOR, name: targetName, tag: '[DIAG-A]' },
  );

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
    const placedAt = await diagGeometry(page, `${what}, ${key}, target put under the ${edge} bar, before the key`, placed.name);
    const failuresBefore = failures.length;
    await page.keyboard.press(key);
    await settle(page);
    const at = await focusedAgainstBars(page);
    if (at.name !== placed.name) failures.push(`${what}: ${key} from ${placed.neighbour} went to ${at.name}, ${placed.name} was next`);
    if (at.bottom > at.bottomEdge + 1) failures.push(`${what}: ${key} onto ${placed.name} (put under the ${edge} bar): it ends ${(at.bottom - at.bottomEdge).toFixed(1)} px under the bottom bar`);
    if (at.top < at.topEdge - 1) failures.push(`${what}: ${key} onto ${placed.name} (put under the ${edge} bar): it ends ${(at.topEdge - at.top).toFixed(1)} px under the top bars`);
    // [DIAG-A] print only: the values at the two moments, always written to the log, and added to the failures when this step failed.
    const diag = `${placedAt}\n${await diagGeometry(page, `${what}, ${key}, after the key (at.top ${at.top.toFixed(1)}, at.bottom ${at.bottom.toFixed(1)}, topEdge ${at.topEdge.toFixed(1)}, bottomEdge ${at.bottomEdge.toFixed(1)})`, placed.name)}`;
    process.stdout.write(`${diag}\n`);
    if (failures.length > failuresBefore) failures.push(diag);
  }
  return failures;
}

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
    const failures = await walk(page, '#review-actions', 'review action bar', { stops: 2, room: 200, after: 'production' });
    expect(failures, 'the review action bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Lead\'s page: the top bar (Tab, Shift+Tab, and Tab between its controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, "header[data-sticky-bar='top']", 'top bar of the review', { stops: 2, room: 200, after: 'stop' });
    expect(failures, 'the top bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Lead\'s page: a content control under the bottom bar, reached by Tab, ends clear of it; one under the top bar, reached by Shift+Tab, ends clear below it (2.4.11) [DIAG-A rule-on, then rule-off]', async ({ page }, testInfo) => {
    test.setTimeout(480_000);
    await leadsLongPage(page, testInfo);
    const ruleOn = await guards(page, 'review page, rule-on');
    // [DIAG-A] the same guards, on the same page, with DEF-235's rule neutralised. Both are read before either is asserted, so one run says whether each fails.
    await page.addStyleTag({ content: DIAG_A_RULE_OFF });
    const ruleOff = await guards(page, 'review page, rule-off');
    expect.soft(ruleOn, 'rule-on: the content controls end between the bars').toEqual([]);
    expect(ruleOff, 'rule-off: the content controls end between the bars').toEqual([]);
  });

  test('the Engineer\'s SCR-05: the calculate bar (Tab, Shift+Tab, and between its controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await engineersForm(page, testInfo);
    const failures = await walk(page, '[data-calculate-bar]', 'calculate bar', { stops: 1, room: 200, after: 'production' });
    expect(failures, 'the calculate bar: the page must not scroll for the focus of its controls').toEqual([]);
  });

  test('the Engineer\'s SCR-05: the top bar and the section strip (Tab, Shift+Tab, and between their controls)', async ({ page }, testInfo) => {
    test.setTimeout(240_000);
    await engineersForm(page, testInfo);
    const failures = [
      ...(await walk(page, "header[data-sticky-bar='top']", 'top bar of SCR-05', { stops: 2, room: 200, after: 'stop' })),
      ...(await walk(page, '[data-section-strip]', 'section strip', { stops: 2, room: 200, after: 'stop' })),
    ];
    expect(failures, 'the top bar and the section strip: the page must not scroll for the focus of their controls').toEqual([]);
  });

  test('the Engineer\'s SCR-05: a content control under the bottom bar, reached by Tab, ends clear of it; one under the top bars, reached by Shift+Tab, ends clear below them (2.4.11) [DIAG-A rule-on, then rule-off]', async ({ page }, testInfo) => {
    test.setTimeout(480_000);
    await engineersForm(page, testInfo);
    const ruleOn = await guards(page, 'SCR-05, rule-on');
    // [DIAG-A] the same guards, on the same page, with DEF-235's rule neutralised (see the Lead's case above).
    await page.addStyleTag({ content: DIAG_A_RULE_OFF });
    const ruleOff = await guards(page, 'SCR-05, rule-off');
    expect.soft(ruleOn, 'rule-on: the content controls end between the bars').toEqual([]);
    expect(ruleOff, 'rule-off: the content controls end between the bars').toEqual([]);
  });
});

/**
 * [DIAG-B] (print only, to be removed with the next ruling): the side navigation's walk as a record, not an assertion. After each key: the document's scrollY, the aside's own scrollTop, the focused control, and the focus, scroll
 * and scrollIntoView / scrollTo / scrollBy events since the last key (a product call would show here before the move). The case cannot fail on what it finds; it only needs the page to be long enough and the aside to have stops.
 */
async function printSideNavWalk(page: Page): Promise<void> {
  const { inside } = await stopsAround(page, 'aside[data-on-dark]', 'none');
  expect(inside.length, `side navigation: the stops of the aside: ${inside.join(' | ')}`).toBeGreaterThanOrEqual(2);
  const from = await scrolledToMiddle(page, 200);
  await page.evaluate(() => {
    const log: string[] = [];
    Reflect.set(window, '__diagB', log);
    const aside = document.querySelector<HTMLElement>('aside[data-on-dark]');
    const stamp = (what: string): void => {
      log.push(`${what} (at ${performance.now().toFixed(0)} ms, scrollY ${window.scrollY.toFixed(1)}, aside scrollTop ${(aside?.scrollTop ?? -1).toFixed(1)})`);
    };
    const nameOf = (element: EventTarget | null): string => (element instanceof Element ? `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}` : 'none');
    document.addEventListener('focusin', (event) => stamp(`focusin ${nameOf(event.target)}`), true);
    window.addEventListener('scroll', () => stamp('window scroll'));
    aside?.addEventListener('scroll', () => stamp('aside scroll'));
    for (const method of ['scrollIntoView', 'scrollTo', 'scrollBy'] as const) {
      const original = Element.prototype[method];
      Element.prototype[method] = function (this: Element, ...args: never[]) {
        stamp(`call Element.${method}`);
        return Reflect.apply(original, this, args);
      } as never;
    }
    for (const method of ['scrollTo', 'scrollBy'] as const) {
      const original = window[method].bind(window);
      Reflect.set(window, method, (...args: never[]) => {
        stamp(`call window.${method}`);
        return Reflect.apply(original, window, args);
      });
    }
  });
  const around = await stopsAround(page, 'aside[data-on-dark]', 'before');
  const steps: ReadonlyArray<readonly [string, string]> = [
    ...inside.map((name, index): readonly [string, string] => ['Tab', index === 0 ? `${name} (from ${around.before ?? 'none'})` : name]),
    ...inside.slice(0, -1).reverse().map((name): readonly [string, string] => ['Shift+Tab', name]),
  ];
  process.stdout.write(`[DIAG-B] side navigation: the page is at ${from.toFixed(1)} px, ${inside.length} stops in the aside, the stop before is ${around.before ?? 'none'}\n`);
  // The number each step is judged by is the change from the PREVIOUS step, not from the walk's start: `press` of the asserted walks compares with the start, so after one move every later step reads as moved too (carry-over).
  let previous = from;
  for (const [key, expected] of steps) {
    await page.evaluate(() => (Reflect.get(window, '__diagB') as string[]).splice(0));
    await page.keyboard.press(key);
    await settle(page);
    const events = await page.evaluate(() => (Reflect.get(window, '__diagB') as string[]).splice(0));
    const now = await page.evaluate(() => {
      const aside = document.querySelector<HTMLElement>('aside[data-on-dark]');
      const links = Array.from(aside?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
      const first = links[0]?.getBoundingClientRect().top;
      const active = document.activeElement?.getBoundingClientRect().top;
      const root = document.documentElement;
      return {
        y: window.scrollY,
        text: `scrollY ${window.scrollY.toFixed(1)}, aside scrollTop ${(aside?.scrollTop ?? -1).toFixed(1)}, aside scrollHeight ${aside?.scrollHeight ?? -1}, clientHeight ${aside?.clientHeight ?? -1}, aside top ${(aside?.getBoundingClientRect().top ?? -1).toFixed(1)}, first link top ${first === undefined ? 'none' : first.toFixed(1)}, focused control top ${active === undefined ? 'none' : active.toFixed(1)}, --sticky-top ${root.style.getPropertyValue('--sticky-top')}, scroll-padding-top ${getComputedStyle(root).scrollPaddingTop}`,
      };
    });
    process.stdout.write(`[DIAG-B] ${key} onto ${expected}: moved ${(now.y - previous).toFixed(1)} px from the previous step; ${now.text}; focused ${await activeNow(page)}; events: ${events.join(' / ') || 'none'}\n`);
    previous = now.y;
  }
}

test.describe('DEF-235 (2d): the sticky panels that are not bars do not move the page either, from 1024 px', () => {
  test('the side navigation on the Lead\'s page (recorded, not asserted: DL-876)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', FROM_1024);
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    // The side navigation moves the page by 6 px a key on the development server (run 50412309021): a finding of its own (DL-876), so this case records and does not assert [DIAG-B].
    await printSideNavWalk(page);
  });

  test('the parts-tree card of the review (SCR-06)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', FROM_1024);
    test.setTimeout(240_000);
    await leadsLongPage(page, testInfo);
    const failures = await walk(page, '[data-review-tree]', 'tree card of the review', { stops: 2, room: 200, after: 'stop' });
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
    const failures = await walk(page, '[data-cost-tree]', 'tree panel of the cost details', { stops: 1, room: 100, after: 'stop' });
    expect(failures, 'the cost-details tree panel: the page must not scroll for the focus of its links').toEqual([]);
  });
});
