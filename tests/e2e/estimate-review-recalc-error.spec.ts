import { expect, type Page, type Request, type Route, type TestInfo } from '@playwright/test';

import { stopRoutes } from '../support/controls-route-handler';

import { approvedEstimate, unlockThroughTheApi } from './support/approved-estimate';
import { saveCanaryQuantity } from './support/auth';
import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { columnReady } from './support/review-tree';
import { test } from './support/test';

/**
 * TL-22 and TL-23 (UX ruling `scr06-tree-look-2026-12-16.md` A2.10, A2.12, A2.13; DL-844 C7 and C8; DL-847; DEF-232 for the sentence): the failed-Recalculate message of SCR-06 is a row of its own, the first row of the bar, above every
 * button, and while the page refreshes after the failure the busy line is a second row of its own between the message and the buttons. The request is forced to answer 500, as N-prime did; the refresh that follows is held by
 * delaying the page's RSC request (`router.refresh()`), so the busy state is read while the message is on screen, and then released. The three states are a Prepared estimate with cleared figures (five buttons), an estimate
 * never calculated (four) and an unlocked Draft (four); the looks are 1366 x 768, 1024 x 768 and 768 x 1024 with a mouse and 360 x 800 and 320 x 640 with a finger. Every look reads the bar, every button's box and the message
 * before the press, during the refresh and after it, relative to the bar (a pinned bar grows upward, so its top moves on screen). A look prints a line, `[A] ...`, so CI gives the values the ruling marks "fixed from the first CI
 * run" (the message's lines at 360 and 320 px, the bar's heights there): those are caps here, with the relations asserted strictly. Every name and path is invented.
 */

const OWN_WIDTH = 'the widths of this case are its own; it runs in the desktop project';
const print = (text: string): void => { process.stdout.write(`${text}\n`); };

/** The spec's sentence (ux-spec SCR-06 Error row; ruling A2.12 item 1). */
const SENTENCE = 'We could not confirm the calculation. Reload the page to see the latest figures, then try again if you need to.';
const BUSY_LINE = 'Calculating. This takes a moment.';
/** The bar's top border and top padding (1 px + 12 px), the gap between its rows (12 px) and a row of buttons (44 px + 12 px). */
const BAR_TOP = 13;
const GAP = 12;
const BUTTON_ROW = 56;
/** The busy line: one line of the label type, 12 px on 16 px. */
const BUSY_ROW = 16;

type State = 'cleared' | 'never' | 'unlocked';
interface Look {
  readonly width: number;
  readonly height: number;
}
const MOUSE_LOOKS: ReadonlyArray<Look> = [{ width: 768, height: 1_024 }, { width: 1_024, height: 768 }, { width: 1_366, height: 768 }];
const TOUCH_LOOKS: ReadonlyArray<Look> = [{ width: 360, height: 800 }, { width: 320, height: 640 }];

/** The buttons the bar has in each state, in order (A2.12 item 3: five, four and four). */
const LABELS: Readonly<Record<State, ReadonlyArray<string>>> = {
  cleared: ['Ignore RFQ', 'Download .xlsx', 'Recalculate', 'Send back to Engineer', 'Approve and lock'],
  never: ['Ignore RFQ', 'Download .xlsx', 'Calculate', 'Approve and lock'],
  unlocked: ['Ignore RFQ', 'Download .xlsx', 'Recalculate', 'Approve and lock'],
};
/** The settled bar's height at the model's line count (DL-844 C8, A2.12 item 3), by look width; the bar is at most this + 2. At 1024 and 768 px it is the dearer of the two values (a message of two lines). */
const SETTLED_BAR: Readonly<Record<State, Readonly<Record<number, number>>>> = {
  cleared: { 1_366: 115, 1_024: 187, 768: 187, 360: 315, 320: 331 },
  never: { 1_366: 115, 1_024: 131, 768: 131, 360: 203, 320: 219 },
  unlocked: { 1_366: 115, 1_024: 131, 768: 131, 360: 203, 320: 275 },
};
/** The most lines of the message by look width (C8): exactly 1 at 1366, at most 2 at 1024 and 768, at most 3 at 360 and 4 at 320. */
const MOST_LINES: Readonly<Record<number, number>> = { 1_366: 1, 1_024: 2, 768: 2, 360: 3, 320: 4 };

interface Box {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly width: number;
  readonly height: number;
}
interface BarReading {
  readonly bar: Box & { readonly position: string; readonly paddingLeft: number; readonly paddingRight: number; readonly scrollWidth: number; readonly clientWidth: number };
  /** The buttons and links of the bar that are not inside the message. */
  readonly buttons: ReadonlyArray<{ readonly label: string; readonly box: Box }>;
  readonly alerts: number;
  readonly alert: {
    readonly box: Box;
    readonly text: string;
    readonly fontSize: number;
    readonly lineHeight: number;
    readonly padding: readonly [number, number, number, number];
    readonly icon: { readonly width: number; readonly height: number } | null;
    readonly description: { readonly text: string; readonly scrollHeight: number; readonly clientHeight: number } | null;
    readonly controls: number;
  } | null;
  /** Every polite line of the bar that is not inside the message. */
  readonly lines: ReadonlyArray<{ readonly box: Box; readonly text: string; readonly position: string; readonly fontSize: number; readonly lineHeight: number; readonly opacity: string; readonly visibility: string; readonly clip: string; readonly clipPath: string; readonly scrollWidth: number; readonly clientWidth: number }>;
}

/** The bar as drawn, in one step. */
function readBar(page: Page): Promise<BarReading> {
  return page.locator('#review-actions').evaluate((bar) => {
    const boxOf = (element: Element): Box => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
    };
    const barStyle = getComputedStyle(bar);
    const alertElement = bar.querySelector('[data-slot="alert"]');
    const description = alertElement?.querySelector('[data-slot="alert-description"]') ?? null;
    const alertStyle = alertElement === null ? null : getComputedStyle(alertElement);
    const icon = alertElement?.querySelector(':scope > svg') ?? null;
    return {
      bar: { ...boxOf(bar), position: barStyle.position, paddingLeft: parseFloat(barStyle.paddingLeft), paddingRight: parseFloat(barStyle.paddingRight), scrollWidth: bar.scrollWidth, clientWidth: bar.clientWidth },
      buttons: Array.from(bar.querySelectorAll('button, a'))
        .filter((element) => alertElement === null || !alertElement.contains(element))
        .map((element) => ({ label: (element.textContent ?? '').trim(), box: boxOf(element) })),
      alerts: bar.querySelectorAll('[role="alert"]').length,
      alert:
        alertElement === null || alertStyle === null
          ? null
          : {
              box: boxOf(alertElement),
              text: (alertElement.textContent ?? '').trim(),
              fontSize: parseFloat(alertStyle.fontSize),
              lineHeight: parseFloat(alertStyle.lineHeight),
              padding: [parseFloat(alertStyle.paddingTop), parseFloat(alertStyle.paddingRight), parseFloat(alertStyle.paddingBottom), parseFloat(alertStyle.paddingLeft)] as const,
              icon: icon === null ? null : { width: icon.getBoundingClientRect().width, height: icon.getBoundingClientRect().height },
              description: description === null ? null : { text: (description.textContent ?? '').trim(), scrollHeight: description.scrollHeight, clientHeight: description.clientHeight },
              controls: alertElement.querySelectorAll('a, button, [role="button"]').length,
            },
      lines: Array.from(bar.querySelectorAll('p[aria-live="polite"]'))
        .filter((element) => alertElement === null || !alertElement.contains(element))
        .map((element) => {
          const style = getComputedStyle(element);
          return {
            box: boxOf(element),
            text: (element.textContent ?? '').trim(),
            position: style.position,
            fontSize: parseFloat(style.fontSize),
            lineHeight: parseFloat(style.lineHeight),
            opacity: style.opacity,
            visibility: style.visibility,
            clip: style.clip,
            clipPath: style.clipPath,
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          };
        }),
    };
  });
}

/** The distinct tops of the buttons, relative to the bar's top (within 2 px is one row). */
function rowTops(reading: BarReading): number[] {
  const tops: number[] = [];
  for (const { box } of reading.buttons) {
    const top = box.top - reading.bar.top;
    if (!tops.some((known) => Math.abs(known - top) <= 2)) tops.push(top);
  }
  return tops;
}

const within = (actual: number, expected: number, tolerance: number): boolean => Math.abs(actual - expected) <= tolerance;

/** One failure per broken term, named by `where`, so one CI run shows everything. */
class Failures {
  readonly list: string[] = [];

  constructor(readonly where: string) {}

  check(ok: boolean, message: string): void {
    if (!ok) this.list.push(`${this.where}: ${message}`);
  }

  near(actual: number, expected: number, tolerance: number, message: string): void {
    this.check(within(actual, expected, tolerance), `${message}: ${actual.toFixed(1)} px, ${expected.toFixed(1)} px (+/-${tolerance})`);
  }

  async axe(page: Page): Promise<void> {
    try {
      await expectNoAxeViolations(page);
    } catch (error) {
      this.list.push(`${this.where}: axe: ${error instanceof Error ? error.message.slice(0, 600) : String(error)}`);
    }
  }
}

/** The inner width of the bar: its box less its side padding (it has no side border). */
const innerWidth = (reading: BarReading): number => reading.bar.width - reading.bar.paddingLeft - reading.bar.paddingRight;

/** What the message is, wherever it is read (settled or during the refresh): exactly one alert with the spec's words and no control, 12 on 16 px, 8 by 12 px padding, a 16 px icon, a full-width first row at the bar's top + 13. */
function judgeMessage(f: Failures, reading: BarReading, look: Look, phase: string): number {
  f.check(reading.alerts === 1, `${phase}: ${reading.alerts} elements with role="alert" in the bar, 1`);
  const alert = reading.alert;
  if (alert === null) {
    f.check(false, `${phase}: the message was not found in the bar`);
    return 0;
  }
  f.check(alert.text === SENTENCE, `${phase}: the message reads "${alert.text}"`);
  f.check(!/Nothing was changed|reference/i.test(alert.text), `${phase}: the message says "Nothing was changed" or offers a reference`);
  f.check(alert.description?.text === SENTENCE, `${phase}: the description is "${alert.description?.text ?? 'missing'}", the whole sentence`);
  f.check((alert.description?.scrollHeight ?? Infinity) <= (alert.description?.clientHeight ?? 0) + 1, `${phase}: the clamp is reached: the description's scrollHeight is ${alert.description?.scrollHeight}, its clientHeight ${alert.description?.clientHeight}`);
  f.check(alert.controls === 0, `${phase}: ${alert.controls} links or buttons inside the message, 0 (the retry is Recalculate)`);
  f.check(alert.fontSize === 12 && alert.lineHeight === 16, `${phase}: the message is ${alert.fontSize} px on ${alert.lineHeight} px, 12 on 16`);
  f.check(alert.padding.join(',') === '8,12,8,12', `${phase}: the message's padding is ${alert.padding.join(' ')} px, 8 12 8 12`);
  f.check(alert.icon !== null && within(alert.icon.width, 16, 0.5) && within(alert.icon.height, 16, 0.5), `${phase}: the icon is ${alert.icon?.width} by ${alert.icon?.height} px, 16 by 16`);
  f.near(alert.box.width, innerWidth(reading), 1, `${phase}: the message is as wide as the bar's inner width`);
  f.near(alert.box.top - reading.bar.top, BAR_TOP, 1, `${phase}: the message's top is the bar's top + 13`);
  f.check(reading.buttons.every((button) => button.box.top >= alert.box.bottom - 1), `${phase}: a button is above the message's bottom`);
  const lines = Math.round((alert.box.height - 18) / 16);
  f.near(alert.box.height, 18 + 16 * lines, 2, `${phase}: the message is 18 + 16 n high (n = ${lines})`);
  f.check(lines >= 1 && lines <= (MOST_LINES[look.width] ?? 4), `${phase}: the message takes ${lines} lines, at most ${MOST_LINES[look.width] ?? 4}`);
  if (look.width === 1_366) f.near(alert.box.height, 34, 2, `${phase}: one line at 1366`);
  return lines;
}

/** The buttons did not move relative to each other (A2.10.6 item 3, A2.13.6 item 3): the same rows, each button `shift` lower relative to the bar's top, as wide as before, and the same distance above the bar's bottom edge. */
function judgeButtons(f: Failures, pre: BarReading, now: BarReading, shift: number, phase: string): void {
  f.check(now.buttons.map((button) => button.label).join('|') === pre.buttons.map((button) => button.label).join('|'), `${phase}: the buttons are ${now.buttons.map((button) => button.label).join(', ')}`);
  f.check(rowTops(now).length === rowTops(pre).length, `${phase}: ${rowTops(now).length} button rows, ${rowTops(pre).length} before the error`);
  for (const [index, button] of now.buttons.entries()) {
    const before = pre.buttons[index];
    if (before === undefined) continue;
    f.near(button.box.top - now.bar.top, before.box.top - pre.bar.top + shift, 1, `${phase}: ${button.label}: its top (from the bar's top) is its old top + ${shift}`);
    f.near(button.box.width, before.box.width, 1, `${phase}: ${button.label}: its width`);
    f.near(now.bar.bottom - button.box.bottom, pre.bar.bottom - before.box.bottom, 1, `${phase}: ${button.label}: its distance above the bar's bottom edge`);
  }
}

/** The settled state, `data-recalculating="false"` (A2.10.6 items 1 to 7 and A2.12 item 5). */
function judgeSettled(f: Failures, pre: BarReading, now: BarReading, look: Look, state: State): void {
  judgeMessage(f, now, look, 'settled');
  const alertHeight = now.alert?.box.height ?? 0;
  const first = Math.min(...now.buttons.map((button) => button.box.top));
  f.near((now.alert?.box.bottom ?? 0) + GAP, first, 1, 'settled: the first button is 12 px under the message');
  judgeButtons(f, pre, now, GAP + alertHeight, 'settled');
  const rows = rowTops(now).length;
  if (look.width >= 1_024) f.check(rows <= 2, `settled: ${rows} button rows at ${look.width} px, never 3`);
  f.near(now.bar.height, BAR_TOP + BUTTON_ROW * rows + GAP + alertHeight, 2, `settled: the bar is 13 + 56 x ${rows} + 12 + the message (${alertHeight.toFixed(0)})`);
  f.near(now.bar.height, pre.bar.height + GAP + alertHeight, 2, 'settled: the bar is its height before the error + 12 + the message');
  const cap = (SETTLED_BAR[state][look.width] ?? 0) + 2;
  f.check(now.bar.height <= cap, `settled: the bar is ${now.bar.height.toFixed(1)} px high, at most ${cap} px (C8)`);
  if (look.width === 1_366) f.near(now.bar.height, 115, 2, 'settled: the bar at 1366');
  // The polite line is idle: the same sr-only paragraph, 1 px, with no text.
  f.check(now.lines.length === 1, `settled: ${now.lines.length} polite lines in the bar, 1`);
  const idle = now.lines[0];
  if (idle !== undefined) f.check(idle.text === '' && idle.box.height <= 1.01 && idle.box.width <= 1.01, `settled: the polite line is not idle: "${idle.text}", ${idle.box.width} by ${idle.box.height} px`);
  f.check(now.bar.scrollWidth - now.bar.clientWidth <= 1, `settled: the bar scrolls sideways by ${now.bar.scrollWidth - now.bar.clientWidth} px`);
}

/** During the refresh (A2.13.6 item 9): the busy line is a row of its own between the message and the buttons, and the buttons are where they were in the bar. */
function judgeBusy(f: Failures, pre: BarReading, now: BarReading, look: Look, state: State): void {
  judgeMessage(f, now, look, 'busy');
  const alert = now.alert;
  const alertHeight = alert?.box.height ?? 0;
  f.check(now.lines.length === 1, `busy: ${now.lines.length} polite lines in the bar, 1`);
  const line = now.lines[0];
  if (line !== undefined && alert !== null) {
    f.check(line.text === BUSY_LINE, `busy: the line reads "${line.text}"`);
    f.check(line.position === 'static', `busy: the line's position is ${line.position}, static`);
    f.check(line.fontSize === 12 && line.lineHeight === 16, `busy: the line is ${line.fontSize} px on ${line.lineHeight} px, 12 on 16`);
    f.near(line.box.height, BUSY_ROW, 1, 'busy: the line is one line high');
    f.near(line.box.width, innerWidth(now), 1, "busy: the line is as wide as the bar's inner width");
    f.check(line.scrollWidth <= line.clientWidth + 1, `busy: the line is cut: scrollWidth ${line.scrollWidth}, clientWidth ${line.clientWidth}`);
    f.check(line.opacity === '1' && line.visibility === 'visible' && (line.clip === 'auto' || line.clip === '') && line.clipPath === 'none', `busy: the line is clipped or hidden (${line.opacity}, ${line.visibility}, ${line.clip}, ${line.clipPath})`);
    f.near(line.box.top, alert.box.bottom + GAP, 1, 'busy: the line is 12 px under the message');
    const first = Math.min(...now.buttons.map((button) => button.box.top));
    f.near(first, line.box.bottom + GAP, 1, 'busy: the first button is 12 px under the line');
    f.check(now.buttons.every((button) => button.box.top >= line.box.bottom - 1), 'busy: a button is above the line');
  }
  judgeButtons(f, pre, now, GAP + alertHeight + GAP + BUSY_ROW, 'busy');
  const rows = rowTops(now).length;
  f.check(rows === rowTops(pre).length, `busy: ${rows} button rows, ${rowTops(pre).length} before the error`);
  if (look.width >= 1_024) f.check(rows <= 2, `busy: ${rows} button rows at ${look.width} px, never 3`);
  f.near(now.bar.height, BAR_TOP + BUTTON_ROW * rows + GAP + alertHeight + GAP + BUSY_ROW, 2, `busy: the bar is 13 + 56 x ${rows} + 12 + the message (${alertHeight.toFixed(0)}) + 12 + 16`);
  const cap = (SETTLED_BAR[state][look.width] ?? 0) + 2 + GAP + BUSY_ROW;
  f.check(now.bar.height <= cap, `busy: the bar is ${now.bar.height.toFixed(1)} px high, at most ${cap} px (C8 + 28)`);
  f.check(now.bar.scrollWidth - now.bar.clientWidth <= 1, `busy: the bar scrolls sideways by ${now.bar.scrollWidth - now.bar.clientWidth} px`);
}

interface LookReading {
  readonly pre: BarReading;
  readonly settled: BarReading;
  readonly gate: Gate;
}

/** The refresh that follows the failed press is the page's RSC request: held until `open()`. */
class Gate {
  private holding = false;
  private release: () => void = () => undefined;
  private held: Promise<void> = Promise.resolve();

  hold(): void {
    this.holding = true;
    this.held = new Promise<void>((resolve) => {
      this.release = resolve;
    });
  }

  open(): void {
    this.holding = false;
    this.release();
  }

  async pass(route: Route, request: Request): Promise<void> {
    const headers = request.headers();
    if (this.holding && headers['rsc'] === '1' && headers['next-router-prefetch'] === undefined) await this.held;
    await route.continue().catch(() => undefined);
  }
}

const isRecalculate = (request: Request): boolean => request.method() === 'POST' && /\/api\/v1\/estimates\/[^/]+\/recalculate$/.test(new URL(request.url()).pathname);
const RECALCULATE_ROUTE = '**/api/v1/estimates/*/recalculate';
const button = (page: Page) => page.locator('#review-calculate');
const alertOf = (page: Page) => page.locator('#review-actions [role="alert"]');

/** The element Tab goes to after Recalculate, as the page's own order has it (a link, an enabled button or a field): its tag, ID and text. */
const nextStop = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
      (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible',
    );
    const at = candidates.findIndex((element) => element.id === 'review-calculate');
    const next = candidates[at + 1];
    return next === undefined ? 'none' : `${next.tagName.toLowerCase()}#${next.id}:${(next.textContent ?? '').trim().slice(0, 30)}`;
  });

const activeNow = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element === null ? 'none' : `${element.tagName.toLowerCase()}#${element.id}:${(element.textContent ?? '').trim().slice(0, 30)}`;
  });

/** TL-23: Tab goes from Recalculate to the next stop of the page, and Shift+Tab comes back. */
async function expectTabOrder(page: Page, f: Failures, expectedNext: string, phase: string): Promise<void> {
  await page.keyboard.press('Tab');
  const reached = await activeNow(page);
  // With no stop after Recalculate in the page the focus leaves the button (to the browser's own controls or the document).
  if (expectedNext === 'none') f.check(!reached.startsWith('button#review-calculate'), `${phase}: Tab stays on Recalculate`);
  else f.check(reached === expectedNext, `${phase}: Tab goes to ${reached}, the next stop is ${expectedNext}`);
  await page.keyboard.press('Shift+Tab');
  if (expectedNext === 'none') await button(page).focus();
  await expect(button(page)).toBeFocused();
}

/** The Lead's estimate in each state, signed in. Returns the code. */
async function made(page: Page, testInfo: TestInfo, state: State): Promise<string> {
  if (state === 'unlocked') {
    const approved = await approvedEstimate(page, testInfo);
    expect(await unlockThroughTheApi(page, approved.owner.id, 'Invented reason to unlock.')).toBe(200);
    return approved.code;
  }
  const { owner, code } = await engineerWithEstimate(testInfo);
  if (state === 'cleared') {
    await calculateWithoutThePage(page, owner);
    // A save from another tab: the revision goes up and every figure is cleared.
    await saveCanaryQuantity(owner.id, '3');
  }
  await signInAsLead(page, testInfo);
  return code;
}

/**
 * One look of one state: the bar before the error, then the press with the answer forced to 500 and the refresh held (A2.13 item 9), then the release and the settled bar (items 1 to 8), with TL-23 at each. `first` also presses a second
 * time (the retry is Recalculate), `held` is the look TL-23 item 7 reads with axe and Tab.
 */
async function readLook(page: Page, code: string, state: State, look: Look, failures: string[], options: { readonly secondPress: boolean; readonly heldChecks: boolean }): Promise<LookReading> {
  const f = new Failures(`${state}, ${look.width} x ${look.height}`);
  await page.setViewportSize(look);
  const response = await page.goto(`/estimates/${code}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  await expect(page.locator('#review-actions')).toBeVisible();
  await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
  await waitUntilHydrated(page, '#review-calculate');
  await expect(alertOf(page)).toHaveCount(0);

  const pre = await readBar(page);
  expect(pre.buttons.map((entry) => entry.label), `${f.where}: the buttons before the error`).toEqual(LABELS[state]);
  const stop = await nextStop(page);

  const gate = new Gate();
  await page.route((url) => url.pathname === `/estimates/${code}`, (route, request) => gate.pass(route, request));
  await page.route(RECALCULATE_ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
  gate.hold();
  await button(page).click();
  // The DEF-231 wait: the bar is present, the message is found once and the refresh is under way before any reading.
  await expect(alertOf(page)).toHaveCount(1);
  await expect(button(page)).toHaveAttribute('data-recalculating', 'true');

  const busy = await readBar(page);
  judgeBusy(f, pre, busy, look, state);
  f.check(busy.lines[0]?.text === BUSY_LINE, 'busy: the polite line carries the busy words');
  // The same paragraph before and after the release (A2.13.6 item 8).
  await page.locator('#review-actions p[aria-live="polite"]').evaluate((element) => Reflect.set(element, '__probe', 'same'));
  // TL-23 item 7: focus on Recalculate, busy and enabled, exactly one message, Tab from it goes on.
  f.check((await activeNow(page)).startsWith('button#review-calculate'), `busy: focus is on ${await activeNow(page)}, Recalculate`);
  await expect(button(page)).toHaveAttribute('aria-busy', 'true');
  await expect(button(page)).toBeEnabled();
  if (options.heldChecks) {
    await f.axe(page);
    await expectTabOrder(page, f, stop, 'busy');
  }
  print(`[A] ${look.width} x ${look.height} ${state} busy: alert h ${busy.alert?.box.height.toFixed(1)}, bar h ${busy.bar.height.toFixed(1)}, button tops ${busy.buttons.map((entry) => (entry.box.top - busy.bar.top).toFixed(0)).join(', ')}`);

  gate.open();
  await expect(button(page)).toHaveAttribute('data-recalculating', 'false');
  await expect(alertOf(page)).toHaveCount(1);
  const settled = await readBar(page);
  judgeSettled(f, pre, settled, look, state);
  f.near(busy.bar.height, settled.bar.height + GAP + BUSY_ROW, 2, 'busy: the bar is the settled bar read in the same case + 28');
  f.check(settled.alert?.text === busy.alert?.text && within(settled.alert?.box.height ?? -1, busy.alert?.box.height ?? -2, 1), 'settled: the message is the one the busy state showed (the release changes neither its words nor its height)');
  f.near((settled.alert?.box.top ?? 0) - settled.bar.top, (busy.alert?.box.top ?? 0) - busy.bar.top, 1, 'settled: the message keeps its place in the bar through the release');
  f.check((await page.locator('#review-actions p[aria-live="polite"]').evaluate((element) => Reflect.get(element, '__probe'))) === 'same', 'settled: the polite line is not the same node after the release');
  print(`[A] ${look.width} x ${look.height} ${state} settled: alert h ${settled.alert?.box.height.toFixed(1)}, bar h ${settled.bar.height.toFixed(1)}, pre bar h ${pre.bar.height.toFixed(1)}, button tops ${settled.buttons.map((entry) => (entry.box.top - settled.bar.top).toFixed(0)).join(', ')}`);

  // TL-23: focus stayed on Recalculate, enabled and not busy; the page has no sideways scroll and no violation; Tab goes on.
  f.check((await activeNow(page)).startsWith('button#review-calculate'), `settled: focus is on ${await activeNow(page)}, Recalculate`);
  await expect(button(page)).toBeEnabled();
  await expect(button(page)).not.toHaveAttribute('aria-busy', 'true');
  f.check((await horizontalOverflow(page)) === 0, 'settled: the page scrolls sideways');
  await f.axe(page);
  await expectTabOrder(page, f, stop, 'settled');

  if (options.secondPress) {
    // The retry is Recalculate: a second press sends the request again and shows the message again.
    const again = page.waitForRequest(isRecalculate);
    await button(page).click();
    await again;
    await expect(button(page)).toHaveAttribute('data-recalculating', 'false');
    await expect(alertOf(page)).toHaveCount(1);
    f.check((await readBar(page)).alert?.text === SENTENCE, 'a second press: the message is the sentence again');
  }
  failures.push(...f.list);
  return { pre, settled, gate };
}

async function run(page: Page, testInfo: TestInfo, state: State, looks: ReadonlyArray<Look>): Promise<void> {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_366, height: 768 });
  const code = await made(page, testInfo, state);
  const failures: string[] = [];
  let last: LookReading | null = null;
  try {
    for (const [index, look] of looks.entries()) {
      last = await readLook(page, code, state, look, failures, { secondPress: index === 0, heldChecks: look.width === 1_024 || look.width === 320 });
    }
    const final = looks[looks.length - 1];
    if (last !== null && final !== undefined) {
      const f = new Failures(`${state}, the last look`);
      if (final.width === 320) {
        // TL-21 with the message and the busy line present: under 521 px of window height the bar is static (A2.10.6 item 6, A2.13.6 item 9.6).
        await page.setViewportSize({ width: 320, height: 256 });
        await expect.poll(async () => (await readBar(page)).bar.position, { message: 'at 320 x 256 the bar is static with the message present' }).toBe('static');
        last.gate.hold();
        await button(page).click();
        await expect(button(page)).toHaveAttribute('data-recalculating', 'true');
        await expect(alertOf(page)).toHaveCount(1);
        const small = await readBar(page);
        f.check(small.bar.position === 'static', `320 x 256: the bar is ${small.bar.position} with the message and the busy line present, static`);
        f.check(small.lines[0]?.text === BUSY_LINE, '320 x 256: the busy line is present');
        f.check(small.bar.scrollWidth - small.bar.clientWidth <= 1 && (await horizontalOverflow(page)) === 0, '320 x 256: no sideways scroll');
        last.gate.open();
        await expect(button(page)).toHaveAttribute('data-recalculating', 'false');
        await page.setViewportSize(final);
      }
      // The way back (A2.10.6 item 7): after a good press the message is gone and the bar is whole rows again. The press changes the estimate, so it is the last step.
      await page.unroute(RECALCULATE_ROUTE);
      await button(page).click();
      await expect(alertOf(page)).toHaveCount(0);
      await expect(button(page)).toHaveCount(0);
      const back = await readBar(page);
      const rows = rowTops(back).length;
      f.near(back.bar.height, BAR_TOP + BUTTON_ROW * rows, 2, `after a good press: the bar is 13 + 56 x ${rows}`);
      if (final.width === 1_366) f.near(back.bar.height, last.pre.bar.height, 1, 'after a good press at 1366: the bar is its height before the error');
      print(`[A] ${final.width} x ${final.height} ${state} after a good press: bar h ${back.bar.height.toFixed(1)}, pre bar h ${last.pre.bar.height.toFixed(1)}`);
      failures.push(...f.list);
    }
  } finally {
    last?.gate.open();
    await stopRoutes(() => page.unrouteAll({ behavior: 'wait' }));
  }
  expect(failures, `the failed-Recalculate message, ${state}, every look (the failures of all looks together)`).toEqual([]);
}

test.describe('TL-22, TL-23 (A2.10, A2.12, A2.13): the failed-Recalculate message with a mouse', () => {
  for (const state of ['cleared', 'never', 'unlocked'] as const) {
    test(`TL-22, TL-23: ${state}: the message is the first row of the bar and the busy line a row between it and the buttons, at 768, 1024 and 1366 px`, async ({ page }, testInfo) => {
      await run(page, testInfo, state, MOUSE_LOOKS);
    });
  }
});

test.describe('TL-22, TL-23 (A2.10, A2.12, A2.13): the failed-Recalculate message with a finger', () => {
  test.use({ hasTouch: true });

  for (const state of ['cleared', 'never', 'unlocked'] as const) {
    test(`TL-22, TL-23: ${state}: the message is the first row of the bar and the busy line a row between it and the buttons, at 360 and 320 px`, async ({ page }, testInfo) => {
      await run(page, testInfo, state, TOUCH_LOOKS);
    });
  }
});
