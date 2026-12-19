import { expect, type Page, type TestInfo } from '@playwright/test';

import { activeNow } from './tab-stops';

/**
 * The helpers of the sticky-bar focus cases (DEF-235, AQP-662): the sizes of the three projects, the page's tab stops, a scroll that is watched event by event, and one key that must not move the page. Shared by
 * `sticky-bar-focus.spec.ts` (the development server) and `sticky-bar-focus-production.spec.ts` (the production server, where the development overlay does not exist). No tests here.
 */

export const SIZES = { mobile: { width: 360, height: 800 }, tablet: { width: 768, height: 1_024 }, desktop: { width: 1_024, height: 768 } } as const;
export const sizeOf = (testInfo: TestInfo): { readonly width: number; readonly height: number } => SIZES[testInfo.project.name as keyof typeof SIZES] ?? SIZES.desktop;
export const STOP_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

/** The page is as long as the case needs, and it is scrolled to its middle: the page's scrollY there. */
export async function scrolledToMiddle(page: Page, least: number): Promise<number> {
  const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(room, 'the page is taller than the window, so a jump has somewhere to go').toBeGreaterThanOrEqual(least);
  await page.evaluate((y) => window.scrollTo(0, y), Math.floor(room / 2));
  await settle(page);
  return scrollY(page);
}

export const scrollY = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** A few frames: a scroll that the focus causes is made in the same task as the focus, so it has happened by then. */
export const settle = (page: Page): Promise<void> =>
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
export const trackScroll = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const seen: number[] = [];
    Reflect.set(window, '__scrollSeen', seen);
    window.addEventListener('scroll', () => { seen.push(window.scrollY); }, { passive: true });
  });

/** The scroll positions seen since the last call. */
export const takeScroll = (page: Page): Promise<number[]> =>
  page.evaluate(() => {
    const seen = Reflect.get(window, '__scrollSeen') as number[];
    return seen.splice(0, seen.length);
  });

export interface Around {
  readonly inside: ReadonlyArray<string>;
  readonly before: string | null;
  readonly after: string | null;
}

/**
 * The tab stops (a link, an enabled button or a field that is drawn: the page's own order; the development server's overlay, `nextjs-portal` and anything inside it, is never a stop of the page: DL-860) inside `scope`, and the stop just before the first and just after the last. `focus` moves the focus to the one before, to the one after or to the last one of the scope WITHOUT
 * scrolling, so a case starts a Tab or a Shift+Tab from where the page is. A stop is named `tag#id:text`, as `activeNow` names the focused element.
 */
export function stopsAround(page: Page, scope: string, focus: 'before' | 'after' | 'last' | 'none'): Promise<Around> {
  return page.evaluate(
    ({ selector, within, which }) => {
      const all = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible' && element.closest('nextjs-portal') === null);
      const name = (element: HTMLElement | undefined): string | null => (element === undefined ? null : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`);
      const indexes = all.flatMap((element, index) => (element.closest(within) === null ? [] : [index]));
      const first = indexes[0];
      const last = indexes[indexes.length - 1];
      const before = first === undefined ? undefined : all[first - 1];
      const after = last === undefined ? undefined : all[last + 1];
      if (which === 'before') before?.focus({ preventScroll: true });
      if (which === 'after') after?.focus({ preventScroll: true });
      if (which === 'last') (last === undefined ? undefined : all[last])?.focus({ preventScroll: true });
      return { inside: indexes.map((index) => name(all[index]) ?? ''), before: name(before), after: name(after) };
    },
    { selector: STOP_SELECTOR, within: scope, which: focus },
  );
}

/** One key, and the page did not move: `scrollY` and every scroll event of the step are within 1 px of `from`, and the focus is on `expected`. */
export async function press(page: Page, key: 'Tab' | 'Shift+Tab', from: number, expected: string, what: string, failures: string[]): Promise<void> {
  await takeScroll(page);
  await page.keyboard.press(key);
  await settle(page);
  const seen = [await scrollY(page), ...(await takeScroll(page))];
  const worst = Math.max(...seen.map((y) => Math.abs(y - from)));
  if (worst > 1) failures.push(`${what}: after ${key} the page scrolled from ${from.toFixed(1)} px (seen ${seen.map((y) => y.toFixed(1)).join(', ')}), ${worst.toFixed(1)} px away`);
  const active = await activeNow(page);
  if (active !== expected) failures.push(`${what}: ${key} went to ${active}, the next stop is ${expected}`);
}

/** Waits until the page has measured its sticky bars: the top one, and the bottom one unless the page has none (`--sticky-top`, `--sticky-bottom` on `<html>`). */
export const metered = (page: Page, bottomBar = true): Promise<unknown> =>
  page.waitForFunction(
    (withBottom) => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-top')) > 0 && (!withBottom || Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0),
    bottomBar,
  );
