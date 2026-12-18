import { expect, type Page, type Request, type Route, type TestInfo } from '@playwright/test';

import { stopRoutes } from '../support/controls-route-handler';

import { approvedEstimate, unlockThroughTheApi } from './support/approved-estimate';
import { saveCanaryQuantity } from './support/auth';
import { calculateWithoutThePage, engineerWithEstimate, signInAsLead } from './support/calculated-estimate';
import { expectNoAxeViolations, horizontalOverflow, waitUntilHydrated } from './support/design-system';
import { columnReady } from './support/review-tree';
import { DEVELOPMENT_URL } from './support/servers';
import { activeNow, focusAfterTheLastStop, nextStopAfter } from './support/tab-stops';
import { test } from './support/test';

/**
 * TL-22 and TL-23 (UX ruling `scr06-tree-look-2026-12-16.md` A2.10, A2.12, A2.13; DL-844 C7 and C8; DL-847; DEF-232 for the sentence): the failed-Recalculate message of SCR-06 is a row of its own, the first row of the bar, above every
 * button, and while the page refreshes after the failure the busy line is a second row of its own between the message and the buttons. The request is forced to answer 500, as N-prime did; the refresh that follows is held by
 * delaying the page's RSC request (`router.refresh()`), so the busy state is read while the message is on screen, and then released. The three states are a Prepared estimate with cleared figures (five buttons), an estimate
 * never calculated (four) and an unlocked Draft (four); the looks are 1366 x 768, 1024 x 768 and 768 x 1024 with a mouse and 360 x 800 and 320 x 640 with a finger. Every look reads the bar, every button's box and the message
 * before the press, during the refresh and after it, relative to the bar (a pinned bar grows upward, so its top moves on screen). A look prints a line, `[A] ...`, so CI gives the values the ruling marks "fixed from the first CI
 * run" (the message's lines, the bar's heights): they are PINNED here to the first print (CI run 50298366520, DL-849 (5)), the ruled caps stay as guards, and the relations are asserted strictly. After a good press the bar is
 * compared with a fresh load of the same estimate at every look (DL-849 (1)), and Tab is checked against the stops of the page before the error (DL-849 (2)). Every name and path is invented.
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
/** The most lines of the message by look width (C8): exactly 1 at 1366, at most 2 at 1024 and 768, at most 3 at 360 and 4 at 320. These stay as guards; the print below is what is asserted. */
const MOST_LINES: Readonly<Record<number, number>> = { 1_366: 1, 1_024: 2, 768: 2, 360: 3, 320: 4 };
/**
 * The message's lines by look width, as the first CI print has them (DL-849 (5)): one at 1366, 1024 and 768 px, three at 360 and 320 px. At 320 px the ruled table models four (a bar of 331, 219 and 275 px); the print is 315, 203 and
 * 259 px, 16 px under it, and is what is asserted.
 */
const PRINTED_LINES: Readonly<Record<number, number>> = { 1_366: 1, 1_024: 1, 768: 1, 360: 3, 320: 3 };
/** The settled bar's height as the first CI print has it, by state and look width (+/-2); during the refresh it is this + 28. */
const PRINTED_BAR: Readonly<Record<State, Readonly<Record<number, number>>>> = {
  cleared: { 1_366: 115, 1_024: 171, 768: 171, 360: 315, 320: 315 },
  never: { 1_366: 115, 1_024: 115, 768: 115, 360: 203, 320: 203 },
  unlocked: { 1_366: 115, 1_024: 115, 768: 115, 360: 203, 320: 259 },
};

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
  readonly buttons: ReadonlyArray<{ readonly id: string; readonly label: string; readonly box: Box }>;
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
        .map((element) => ({ id: element.id, label: (element.textContent ?? '').trim(), box: boxOf(element) })),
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

  async axe(page: Page, phase: string): Promise<void> {
    try {
      await expectNoAxeViolations(page);
    } catch (error) {
      this.list.push(`${this.where}: axe (${phase}): ${error instanceof Error ? error.message.slice(0, 600) : String(error)}`);
    }
  }
}

/**
 * DL-865 (print only): where everything is at one moment, so a target-size finding on the cost-details link can be placed. One `[A-geo]` line holds the phase, the scroll position, every "View cost details" link's box and
 * height, every `[data-sticky-bar]` box with its name, the account trigger's box, the active element, and each link's overlap with each sticky bar in px (across x down). It changes no state and asserts nothing; a failed read
 * prints its error and goes on.
 */
async function printGeometry(page: Page, look: Look, state: State, phase: string): Promise<void> {
  try {
    const reading = await page.evaluate(() => {
      const rectOf = (element: Element): DOMRect => element.getBoundingClientRect();
      const text = (rect: DOMRect): string => `x ${rect.left.toFixed(1)} y ${rect.top.toFixed(1)} ${rect.width.toFixed(1)}x${rect.height.toFixed(1)}`;
      const links = Array.from(document.querySelectorAll('a')).filter((element) => (element.textContent ?? '').trim() === 'View cost details');
      const bars = Array.from(document.querySelectorAll('[data-sticky-bar]'));
      const nameOf = (element: Element): string => `${element.tagName.toLowerCase()}#${element.id}[${element.getAttribute('data-sticky-bar') ?? ''}]`;
      const trigger = document.querySelector('button[aria-label^="Account menu"]');
      const active = document.activeElement;
      const overlap = (a: DOMRect, b: DOMRect): string => `${Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)).toFixed(1)}x${Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)).toFixed(1)}`;
      return [
        `scroll ${window.scrollX.toFixed(1)}, ${window.scrollY.toFixed(1)}`,
        `${links.length} cost links: ${links.map((link, index) => `#${index} ${text(rectOf(link))} h ${rectOf(link).height.toFixed(1)}`).join(' | ')}`,
        `bars: ${bars.map((bar) => `${nameOf(bar)} ${text(rectOf(bar))}`).join(' | ')}`,
        `account trigger: ${trigger === null ? 'none' : text(rectOf(trigger))}`,
        `active: ${active === null ? 'none' : `${active.tagName.toLowerCase()}#${active.id}:${(active.textContent ?? '').trim().slice(0, 30)}`}`,
        `overlaps (x by y px): ${links.flatMap((link, index) => bars.map((bar) => `link #${index} with ${nameOf(bar)} ${overlap(rectOf(link), rectOf(bar))}`)).join(' | ')}`,
      ].join('; ');
    });
    print(`[A-geo] ${state} ${look.width} x ${look.height} ${phase}: ${reading}`);
  } catch (error) {
    print(`[A-geo] ${state} ${look.width} x ${look.height} ${phase}: the geometry could not be read: ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`);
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
  f.check(lines === PRINTED_LINES[look.width], `${phase}: the message takes ${lines} lines, ${PRINTED_LINES[look.width]} (the first print)`);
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
  f.near(now.bar.height, PRINTED_BAR[state][look.width] ?? -1, 2, `settled: the bar is ${PRINTED_BAR[state][look.width]} px (the first print)`);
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
  f.near(now.bar.height, (PRINTED_BAR[state][look.width] ?? -1) + GAP + BUSY_ROW, 2, `busy: the bar is ${PRINTED_BAR[state][look.width]} + 28 px (the first print)`);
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

/** The element Tab goes to after Recalculate, as the page's own order has it (a link, an enabled button or a field): its tag, ID and text, or `none`. */
const nextStop = (page: Page): Promise<string> => nextStopAfter(page, 'review-calculate');

interface SentenceReading {
  /** The sentence's width on one line: a `Range` over the description's text, wrapping switched off for the reading and put back at once. */
  readonly oneLine: number;
  /** The room the description has in the message: the alert's grid text track when the alert is a grid, else its content width less the icon and the gap. */
  readonly room: number;
  /** The room by the other way, for the cross-check: the content width less the icon and the gap, read only when the alert is a grid (then `room` is its text track); null when it is not. */
  readonly other: number | null;
  /** The description's own width: a flex item of the alert, as wide as its text up to the room. */
  readonly description: number;
}

/**
 * The sentence's one-line width against the room it has (DL-849 (5), DL-857 (2)): the margin is `room - oneLine`. The description is a flex item of the alert and shrinks to its text, so its own width says nothing about the
 * margin until the text fills it (then it is the room: the cross-check of (2b)).
 */
const measureSentence = (page: Page): Promise<SentenceReading> =>
  page.locator('#review-actions [role="alert"]').evaluate((alert) => {
    const holder = alert.querySelector<HTMLElement>('[data-slot="alert-description"]');
    if (holder === null) throw new Error('the message has no description');
    const range = document.createRange();
    range.selectNodeContents(holder);
    const before = holder.style.whiteSpace;
    holder.style.whiteSpace = 'nowrap';
    const oneLine = range.getBoundingClientRect().width;
    holder.style.whiteSpace = before;
    const style = getComputedStyle(alert);
    const icon = alert.querySelector(':scope > svg');
    const byContent = alert.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - (icon?.getBoundingClientRect().width ?? 0) - parseFloat(style.columnGap || '0');
    const isGrid = style.display.includes('grid');
    const track = isGrid ? parseFloat(style.gridTemplateColumns.split(' ').pop() ?? '') : null;
    return { oneLine, room: track ?? byContent, other: track === null ? null : byContent, description: holder.getBoundingClientRect().width };
  });

/**
 * TL-23: Tab goes from Recalculate to the next stop of the page, and Shift+Tab comes back. Where nothing follows Recalculate, the focus is on the body (or on no element) after Tab; the one other place it may be is the development
 * server's overlay (`<nextjs-portal>` in `script[data-nextjs-dev-overlay="true"]` in the body, and the only portal: DL-860 (b1), `focusAfterTheLastStop`), which exists on the development server only (DL-857 (1b)): the case
 * asserts that it runs there before it uses the exception, and the production server's case has none. A change of that structure fails the case and goes to master with its print (DL-860 (b7)).
 */
async function expectTabOrder(page: Page, f: Failures, expectedNext: string, phase: string): Promise<void> {
  await page.keyboard.press('Tab');
  const reached = await activeNow(page);
  if (expectedNext === 'none') {
    const after = await focusAfterTheLastStop(page);
    print(`[A] development Tab past the last stop, ${phase}: ${after.where}: ${after.facts}`);
    if (after.where === 'dev-tools') expect(new URL(page.url()).origin, 'the overlay host is allowed on the development server only').toBe(new URL(DEVELOPMENT_URL).origin);
    f.check(after.where !== 'page', `${phase}: Tab went to ${reached}, the page has no stop after Recalculate and the focus is on an element of the page: ${after.facts}`);
  } else {
    f.check(reached === expectedNext, `${phase}: Tab goes to ${reached}, the next stop is ${expectedNext}`);
  }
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
  // DL-857 (1b): this case runs on the development server, where the overlay (`<nextjs-portal>` in the overlay's script in the body, DL-860) is the one element Tab may reach after the last stop; the production server's own case has no such allowance.
  expect(new URL(page.url()).origin, 'this case runs on the development server').toBe(new URL(DEVELOPMENT_URL).origin);
  await printGeometry(page, look, state, 'after load');
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  await expect(page.locator('#review-actions')).toBeVisible();
  await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
  await waitUntilHydrated(page, '#review-calculate');
  await expect(alertOf(page)).toHaveCount(0);
  await printGeometry(page, look, state, 'ready');

  const pre = await readBar(page);
  expect(pre.buttons.map((entry) => entry.label), `${f.where}: the buttons before the error`).toEqual(LABELS[state]);
  const stop = await nextStop(page);

  const gate = new Gate();
  await page.route((url) => url.pathname === `/estimates/${code}`, (route, request) => gate.pass(route, request));
  await page.route(RECALCULATE_ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
  gate.hold();
  await printGeometry(page, look, state, 'before the failed press');
  await button(page).click();
  await printGeometry(page, look, state, 'after the failed press');
  // The DEF-231 wait: the bar is present, the message is found once and the refresh is under way before any reading.
  await expect(alertOf(page)).toHaveCount(1);
  await expect(button(page)).toHaveAttribute('data-recalculating', 'true');

  const busy = await readBar(page);
  judgeBusy(f, pre, busy, look, state);
  f.check(busy.lines[0]?.text === BUSY_LINE, 'busy: the polite line carries the busy words');
  // DL-849 (2) i: no stop was inserted or removed by the message and the busy line.
  f.check((await nextStop(page)) === stop, `busy: the next stop after Recalculate is ${await nextStop(page)}, it was ${stop} before the error`);
  // The same paragraph before and after the release (A2.13.6 item 8).
  await page.locator('#review-actions p[aria-live="polite"]').evaluate((element) => Reflect.set(element, '__probe', 'same'));
  // TL-23 item 7: focus on Recalculate, busy and enabled, exactly one message, Tab from it goes on.
  f.check((await activeNow(page)).startsWith('button#review-calculate'), `busy: focus is on ${await activeNow(page)}, Recalculate`);
  await expect(button(page)).toHaveAttribute('aria-busy', 'true');
  await expect(button(page)).toBeEnabled();
  if (options.heldChecks) {
    await printGeometry(page, look, state, 'at the busy axe scan');
    await f.axe(page, 'busy');
    await expectTabOrder(page, f, stop, 'busy');
  }
  print(`[A] ${look.width} x ${look.height} ${state} busy: alert h ${busy.alert?.box.height.toFixed(1)}, bar h ${busy.bar.height.toFixed(1)}, button tops ${busy.buttons.map((entry) => (entry.box.top - busy.bar.top).toFixed(0)).join(', ')}`);

  gate.open();
  await expect(button(page)).toHaveAttribute('data-recalculating', 'false');
  await expect(alertOf(page)).toHaveCount(1);
  const settled = await readBar(page);
  judgeSettled(f, pre, settled, look, state);
  f.check((await nextStop(page)) === stop, `settled: the next stop after Recalculate is ${await nextStop(page)}, it was ${stop} before the error`);
  const sentence = await measureSentence(page);
  print(`[A] ${look.width} x ${look.height} ${state} sentence: one line ${sentence.oneLine.toFixed(1)} px, room ${sentence.room.toFixed(1)} px, margin ${(sentence.room - sentence.oneLine).toFixed(1)} px, description ${sentence.description.toFixed(1)} px`);
  // DL-857 (2a), (2b): the room by two ways agrees within 0.5 px, and where the text fills the description (it wraps) the description is the room.
  if (sentence.other !== null) f.check(Math.abs(sentence.other - sentence.room) <= 0.5, `sentence: the alert's text track is ${sentence.room.toFixed(1)} px, its content width less the icon and the gap ${sentence.other.toFixed(1)} px`);
  if (sentence.oneLine > sentence.room + 0.5) f.check(Math.abs(sentence.description - sentence.room) <= 0.5, `sentence: the sentence fills its description, which is ${sentence.description.toFixed(1)} px, and the room is ${sentence.room.toFixed(1)} px`);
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
  await printGeometry(page, look, state, 'at the settled axe scan');
  await f.axe(page, 'settled');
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

/** The bar once it has stopped changing (a resize or a load settles over a few frames): two readings in a row are the same. */
async function stableBar(page: Page): Promise<BarReading> {
  let last = '';
  let reading = await readBar(page);
  await expect
    .poll(
      async () => {
        reading = await readBar(page);
        const now = JSON.stringify([reading.bar.height, reading.buttons.map((entry) => entry.box.top - reading.bar.top)]);
        const same = now === last;
        last = now;
        return same;
      },
      { message: 'the bar has stopped changing', intervals: [150], timeout: 15_000 },
    )
    .toBe(true);
  return reading;
}

/** What the bar is after a good press, wherever it is read: no message, no Recalculate, whole rows (13 + 56 x rows, +/-2) and every polite line of it screen-reader-only. */
function judgeAfterPress(f: Failures, reading: BarReading, source: string): void {
  f.check(reading.alerts === 0, `${source}: ${reading.alerts} elements with role="alert" in the bar, 0`);
  f.check(!reading.buttons.some((entry) => entry.id === 'review-calculate'), `${source}: the bar still has the Calculate or Recalculate button`);
  const rows = rowTops(reading).length;
  f.near(reading.bar.height, BAR_TOP + BUTTON_ROW * rows, 2, `${source}: the bar is 13 + 56 x ${rows}`);
  for (const line of reading.lines) f.check(line.box.width <= 1.01 && line.box.height <= 1.01, `${source}: a polite line of the bar is ${line.box.width} by ${line.box.height} px, screen-reader-only (1 by 1)`);
}

/** The bar after the press and the bar of a fresh load of the same estimate at the same width are one bar (DL-849 (1)): the same buttons in the same order, the same height and each button's top from the bar's top, +/-1. */
function judgeFresh(f: Failures, post: BarReading, fresh: BarReading): void {
  const named = (reading: BarReading): string => reading.buttons.map((entry) => entry.id || entry.label).join(', ');
  f.check(named(post) === named(fresh), `the buttons after the press are ${named(post)}, after a fresh load ${named(fresh)}`);
  f.near(fresh.bar.height, post.bar.height, 1, 'the bar after a fresh load is the bar after the press');
  for (const [index, entry] of post.buttons.entries()) {
    const other = fresh.buttons[index];
    if (other !== undefined) f.near(other.box.top - fresh.bar.top, entry.box.top - post.bar.top, 1, `${entry.label}: its top from the bar's top after a fresh load`);
  }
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
      failures.push(...f.list);
      // The way back (A2.10.6 item 7, DL-849 (1)): after a good press the message is gone, Recalculate is gone and the refresh has ended; the bar is read at each look, then the page is loaded again and read at each look, and the two
      // agree. The press changes the estimate, so it is the last step.
      await page.unroute(RECALCULATE_ROUTE);
      await button(page).click();
      await expect(alertOf(page)).toHaveCount(0);
      await expect(button(page)).toHaveCount(0);
      const pressed: BarReading[] = [];
      for (const look of looks) {
        await page.setViewportSize(look);
        pressed.push(await stableBar(page));
      }
      await page.reload();
      await expect(page.locator('#review-actions')).toBeVisible();
      await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
      for (const [index, look] of looks.entries()) {
        const g = new Failures(`${state}, ${look.width} x ${look.height}, after a good press`);
        await page.setViewportSize(look);
        const fresh = await stableBar(page);
        const post = pressed[index];
        if (post === undefined) continue;
        judgeAfterPress(g, post, 'the page after the press');
        judgeAfterPress(g, fresh, 'a fresh load');
        judgeFresh(g, post, fresh);
        print(`[A] ${look.width} x ${look.height} ${state} after a good press: bar h ${post.bar.height.toFixed(1)}, fresh load bar h ${fresh.bar.height.toFixed(1)}, button tops ${post.buttons.map((entry) => (entry.box.top - post.bar.top).toFixed(0)).join(', ')}, fresh ${fresh.buttons.map((entry) => (entry.box.top - fresh.bar.top).toFixed(0)).join(', ')}`);
        failures.push(...g.list);
      }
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

// ---------------------------------------------------------------------------------------------------------------------------------------------------------
// [PROBE] DL-869 (probe P): RECORDING ONLY. Everything below this line is a probe of why the page scrolls under a failed press on Calculate (never calculated, 1024 x 768 and 768 x 1024, development server). It asserts no fact: a
// case fails only on a missing instrument or a timeout. A later, normal commit removes every `[PROBE]` line, the init script, the wrappers and the style tag before the run of record: `grep -n "PROBE"` finds them all.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------

/** [PROBE] The two looks of the probe. */
const PROBE_LOOKS: ReadonlyArray<Look> = [{ width: 1_024, height: 768 }, { width: 768, height: 1_024 }];

/** [PROBE] The CSS candidate: a control inside a sticky bar is not kept clear of that bar by the page's scroll padding (the padding is cancelled by an equal negative scroll margin, bottom bar and top bar). */
const PROBE_RULE = [
  '.review-action-bar :is(button, a, [tabindex]) { scroll-margin-bottom: calc(-1 * var(--sticky-bottom, 0px)); }',
  "header[data-sticky-bar='top'] :is(button, a, [tabindex]) { scroll-margin-top: calc(-1 * var(--sticky-top, 0px)); }",
].join('\n');

/**
 * [PROBE] The recorder, installed as an init script (it runs in the page, before the page's own scripts, again after every navigation). Capture-phase listeners on the window log pointerdown, mousedown, focusin, click, keydown
 * and every scroll; log-only wrappers on focus, scrollIntoView, scrollTo and scrollBy log the target, the options and a six-frame stack and then call the original with the arguments unchanged. Each entry is one console line,
 * `[PROBE-ev] ...`, which the case forwards to the log. It has no state of its own and changes nothing on the page.
 */
function installProbe(): void {
  const describeTarget = (target: unknown): string => {
    if (target instanceof Element) return `${target.tagName.toLowerCase()}#${target.id}`;
    if (target === window) return 'window';
    if (target === document) return 'document';
    return String(target);
  };
  const log = (type: string, detail: string): void => {
    const bar = document.querySelector('.review-action-bar');
    const rect = bar === null ? null : bar.getBoundingClientRect();
    const active = document.activeElement;
    const calculate = document.querySelector('#review-calculate');
    const root = document.documentElement;
    // eslint-disable-next-line no-console -- [PROBE] the recorder's only output: the page's console is how the entry reaches the case's log
    console.log(
      `[PROBE-ev] [PROBE] ${performance.now().toFixed(1)} ${type} scrollY ${window.scrollY.toFixed(1)} maxScroll ${root === null ? 'none' : (root.scrollHeight - window.innerHeight).toFixed(1)} active ${active === null ? 'none' : describeTarget(active)} bar ${rect === null ? 'none' : `top ${rect.top.toFixed(1)} h ${rect.height.toFixed(1)}`} alert ${bar !== null && bar.querySelector('[role="alert"]') !== null} recalculating ${calculate === null ? 'none' : (calculate.getAttribute('data-recalculating') ?? 'none')}${detail === '' ? '' : ` ${detail}`}`,
    );
  };
  for (const type of ['pointerdown', 'mousedown', 'focusin', 'click', 'keydown', 'scroll']) {
    window.addEventListener(type, (event) => log(type, `target ${describeTarget(event.target)}${event instanceof KeyboardEvent ? ` key ${event.key}` : ''}`), true);
  }
  const wrap = (owner: object, name: string, label: string): void => {
    const original: unknown = Reflect.get(owner, name);
    if (typeof original !== 'function') return;
    Object.defineProperty(owner, name, {
      configurable: true,
      writable: true,
      value: function wrapped(this: unknown, ...args: unknown[]): unknown {
        const stack = (new Error().stack ?? '').split('\n').slice(2, 8).map((frame) => frame.trim()).join(' <- ');
        log(label, `target ${describeTarget(this)} options ${JSON.stringify(args)} stack ${stack}`);
        return Reflect.apply(original, this, args);
      },
    });
  };
  wrap(HTMLElement.prototype, 'focus', 'focus()');
  wrap(Element.prototype, 'scrollIntoView', 'scrollIntoView()');
  wrap(Element.prototype, 'scrollTo', 'element.scrollTo()');
  wrap(Element.prototype, 'scrollBy', 'element.scrollBy()');
  wrap(window, 'scrollTo', 'window.scrollTo()');
  wrap(window, 'scrollBy', 'window.scrollBy()');
  Reflect.set(window, '__probeMark', (text: string) => log('mark', text));
}

/** [PROBE] A mark in the recorder's own log, so the phases of a case sit between its events. */
const probeMark = (page: Page, text: string): Promise<void> => page.evaluate((mark) => Reflect.apply(Reflect.get(window, '__probeMark') as (text: string) => void, window, [mark]), text);

/** [PROBE] Focuses the stop before Recalculate (or before the first cost-details link) with preventScroll, and says which it was. The stops are the page's own, as `nextStopAfter` reads them. */
const probeFocusBefore = (page: Page, anchor: 'calculate' | 'link'): Promise<string> =>
  page.evaluate((which) => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
      (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible',
    );
    const target = which === 'calculate' ? candidates.find((element) => element.id === 'review-calculate') : candidates.find((element) => element.tagName === 'A' && (element.textContent ?? '').trim() === 'View cost details');
    if (target === undefined) return 'no target';
    const before = candidates[candidates.indexOf(target) - 1];
    if (before === undefined) return 'no stop before the target';
    before.focus({ preventScroll: true });
    return `${before.tagName.toLowerCase()}#${before.id}:${(before.textContent ?? '').trim().slice(0, 30)}`;
  }, anchor);

/** [PROBE] Where the first cost-details link ended against the two sticky bars. */
const probeLinkAgainstBars = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const link = Array.from(document.querySelectorAll('a')).find((element) => (element.textContent ?? '').trim() === 'View cost details');
    const bar = document.querySelector('.review-action-bar');
    const header = document.querySelector('header[data-sticky-bar="top"]');
    if (link === undefined) return 'no cost-details link in the page';
    const box = link.getBoundingClientRect();
    const barBox = bar === null ? null : bar.getBoundingClientRect();
    const headerBox = header === null ? null : header.getBoundingClientRect();
    const clearOfBar = barBox === null ? true : box.bottom <= barBox.top || box.top >= barBox.bottom;
    const clearOfHeader = headerBox === null ? true : box.top >= headerBox.bottom || box.bottom <= headerBox.top;
    const active = document.activeElement;
    return `link y ${box.top.toFixed(1)} to ${box.bottom.toFixed(1)}; bar ${barBox === null ? 'none' : `y ${barBox.top.toFixed(1)} to ${barBox.bottom.toFixed(1)}`}; header ${headerBox === null ? 'none' : `y ${headerBox.top.toFixed(1)} to ${headerBox.bottom.toFixed(1)}`}; clear of the bar ${clearOfBar}; clear of the header ${clearOfHeader}; active ${active === null ? 'none' : `${active.tagName.toLowerCase()}#${active.id}:${(active.textContent ?? '').trim().slice(0, 30)}`}; scrollY ${window.scrollY.toFixed(1)}`;
  });

type ProbeKind = 'click' | 'mouse' | 'key' | 'link';

/** [PROBE] One case at both looks. The facts are printed, never asserted: a look that cannot be driven (a timeout) is collected and the others still run. */
async function probeCase(page: Page, testInfo: TestInfo, kind: ProbeKind, withRule: boolean): Promise<void> {
  test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1_366, height: 768 });
  const code = await made(page, testInfo, 'never');
  let label = '';
  const say = (text: string): void => print(`[PROBE] ${label} ${text}`);
  page.on('console', (message) => {
    const text = message.text();
    if (text.startsWith('[PROBE-ev]')) print(text.replace('[PROBE-ev] ', `[PROBE-ev] ${label} `));
  });
  await page.addInitScript(installProbe);
  const gate = new Gate();
  const problems: string[] = [];
  try {
    await page.route((url) => url.pathname === `/estimates/${code}`, (route, request) => gate.pass(route, request));
    await page.route(RECALCULATE_ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    for (const look of PROBE_LOOKS) {
      label = `P-${kind} ${withRule ? 'rule' : 'no-rule'} ${look.width}x${look.height}`;
      try {
        await page.setViewportSize(look);
        expect((await page.goto(`/estimates/${code}`))?.status()).toBe(200);
        await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
        await columnReady(page);
        await expect(page.locator('#review-actions')).toBeVisible();
        await page.waitForFunction(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--sticky-bottom')) > 0);
        await waitUntilHydrated(page, '#review-calculate');
        await expect(alertOf(page)).toHaveCount(0);
        if (withRule) await page.addStyleTag({ content: PROBE_RULE });
        await probeMark(page, 'loaded, rule ' + (withRule ? 'added' : 'not added'));

        if (kind === 'link') {
          say(`stop before the link focused with preventScroll: ${await probeFocusBefore(page, 'link')}`);
          say(`link against the bars before Tab: ${await probeLinkAgainstBars(page)}`);
          await page.keyboard.press('Tab');
          await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
          await probeMark(page, 'Tab pressed to the link');
          say(`link against the bars after Tab: ${await probeLinkAgainstBars(page)}`);
          continue;
        }

        gate.hold();
        await probeMark(page, 'before the press');
        if (kind === 'click') {
          await button(page).click();
        } else if (kind === 'mouse') {
          const box = await button(page).boundingBox();
          if (box === null) throw new Error('Calculate has no box');
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          const hit = await page.evaluate(([px, py]) => {
            const element = document.elementFromPoint(px ?? 0, py ?? 0);
            const calculate = document.querySelector('#review-calculate');
            return `${element === null ? 'none' : `${element.tagName.toLowerCase()}#${element.id}`}, is the button or inside it: ${calculate !== null && element !== null && calculate.contains(element)}`;
          }, [x, y]);
          say(`elementFromPoint at the button's centre (${x.toFixed(1)}, ${y.toFixed(1)}): ${hit}`);
          await page.mouse.click(x, y);
        } else {
          say(`stop before Recalculate focused with preventScroll: ${await probeFocusBefore(page, 'calculate')}`);
          say(`scrollY after that focus: ${await page.evaluate(() => window.scrollY.toFixed(1))}`);
          await page.keyboard.press('Tab');
          say(`after Tab the active element is ${await activeNow(page)}`);
          await page.keyboard.press('Enter');
        }
        await probeMark(page, 'the press returned');
        await expect(alertOf(page)).toHaveCount(1);
        await expect(button(page)).toHaveAttribute('data-recalculating', 'true');
        await probeMark(page, 'busy');
        await page.keyboard.press('Tab');
        say(`busy, after Tab the active element is ${await activeNow(page)}`);
        await page.keyboard.press('Shift+Tab');
        say(`busy, after Shift+Tab the active element is ${await activeNow(page)}`);
        gate.open();
        await expect(button(page)).toHaveAttribute('data-recalculating', 'false');
        await probeMark(page, 'released');
        say(`settled: scrollY ${await page.evaluate(() => window.scrollY.toFixed(1))}, active ${await activeNow(page)}`);
      } catch (error) {
        gate.open();
        problems.push(`${label}: ${error instanceof Error ? error.message.slice(0, 300) : String(error)}`);
      }
    }
  } finally {
    gate.open();
    await stopRoutes(() => page.unrouteAll({ behavior: 'wait' }));
  }
  expect(problems, '[PROBE] a look could not be driven (the facts are in the printed lines)').toEqual([]);
}

test.describe('[PROBE] DL-869 probe P: where the page scrolls under a failed press (never calculated, mouse)', () => {
  for (const withRule of [false, true] as const) {
    for (const kind of ['click', 'mouse', 'key', 'link'] as const) {
      test(`[PROBE] P-${kind}, never, ${withRule ? 'with the scroll-margin rule' : 'without a rule'}, 1024 x 768 and 768 x 1024: recording only`, async ({ page }, testInfo) => {
        await probeCase(page, testInfo, kind, withRule);
      });
    }
  }
});
