import { expect, test, type Page } from '@playwright/test';

import { renderedTitle } from '../../../src/lib/page-metadata';
import { ESTIMATE_META_TITLE } from '../../../src/components/features/estimate-workspace/estimate-texts';

/**
 * DEF-161 (AQP-525, #891; master's DL-867): two waits that stand just before an axe scan in the cases where the finding has been seen, and nowhere else. `expectNoAxeViolations` is not changed: its rules, tags, scope,
 * exclusions and its wait for the document's animations stay as they were, and the other call sites of it are not touched.
 *
 * - Finding 2 (`document-title` on `html`, the ED-37 cases of `estimate-review-tree.spec.ts`): `expectPageTitle` waits until the page's title is the exact string the route sets.
 * - Finding 1 (`color-contrast` on `.bg-danger` in `[role="alertdialog"]`, `estimate-tree-names.spec.ts`): `expectDialogSettled` waits until each open dialog and its overlay is at the end state a person reads
 *   (opacity 1, no transform). The document-wide wait for registered animations has been in place since DEF-009 and did not prevent the recurrences.
 *
 * Both use the project's default `expect` timeout (`playwright.config.ts`) and nothing longer: no loop of their own, no sleep. A timeout fails the case, with the reading in the failure and in the line printed first; it is
 * not skipped, not soft and not `fixme`. A failure at the timeout is a finding on the page (a title that is missing or wrong, a settled dialog that still fails `color-contrast`), not something to retry past.
 *
 * Every call prints one line, prefixed `[DEF-161]` (DL-295, DL-867 (d)): the project, the attempt and the case; whether the state was already met when the wait began; if it was not, the first value seen and the
 * milliseconds until it was met. The lines are how the mechanism is read from a run's log.
 */

export const DEF161_TAG = '[DEF-161]';

/**
 * The title of the estimate page, SCR-05 for an Engineer and SCR-06 for a Lead or an Admin (one route, `src/app/(portal)/estimates/[code]/page.tsx`): the root layout's template applied to the page's own title, the
 * two constants that route and the layout use. Not a copy of their text, so a change to either is followed here and the case still asserts a full, exact title.
 */
export const ESTIMATE_PAGE_TITLE = renderedTitle(ESTIMATE_META_TITLE);

/** The computed `transform` values that mean "not moved": none, and the identity matrix as the browser writes it (spaces ignored). */
const IDENTITY_TRANSFORMS: ReadonlyArray<string> = ['none', 'matrix(1,0,0,1,0,0)', 'matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)'];
/**
 * Tailwind 4 writes `scale-*`, `rotate-*` and `translate-*` (and the `-translate-x-1/2` that centres the panel) to the separate CSS properties `scale`, `rotate` and `translate`, not to `transform`, so a zoom-in
 * that runs on `scale` leaves `transform` at `none` for its whole length. The end state is therefore all four: the computed values below, as the browser writes them at rest.
 */
const SCALE_AT_REST = 'none';
const ROTATE_AT_REST = 'none';
/** The centring of the panel (`top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`, `DIALOG_PANEL_CLASSES`): half of its own size back on both axes. */
const CENTRING_HALF = '-50%';
/** How far a rect may differ between two frames, and a pixel value may differ from half the panel's size, and still be the same place (a half pixel of rounding). */
export const RECT_TOLERANCE = 0.5;

/** What one dialog, alert dialog or overlay looks like at the moment of reading. */
export interface StyleReading {
  readonly what: string;
  readonly opacity: string;
  readonly transform: string;
  readonly scale: string;
  readonly rotate: string;
  readonly translate: string;
  /** Whether the element is the centred panel (a `dialog-content` or `alert-dialog-content`), so its settled `translate` is its centring and not `none`. */
  readonly centred: boolean;
  /** The layout size of the element (not the size after a transform): half of each is what the centring moves it back by. */
  readonly width: number;
  readonly height: number;
  /** The most any of the four sides of the element's rect moved between two consecutive animation frames, in px; `null` for an overlay, which has no rect to wait for. */
  readonly rectMoved: number | null;
}

const tokensOf = (value: string): string[] => value.trim().split(/\s+/);
const isZeroLength = (token: string): boolean => /^-?0(?:\.0+)?(?:px)?$/.test(token);

/** `translate` at rest: `none` (or a zero offset) for anything that is not the centred panel; for the panel, `-50%` on both axes, or the pixels of that (half its own size back), to the half pixel. */
function translateIsAtRest(reading: StyleReading): boolean {
  const tokens = tokensOf(reading.translate);
  if (!reading.centred) return reading.translate.trim() === 'none' || tokens.every(isZeroLength);
  if (tokens.length !== 2) return false;
  const halves = [reading.width / 2, reading.height / 2];
  return tokens.every((token, axis) => token === CENTRING_HALF || (token.endsWith('px') && Math.abs(Number.parseFloat(token) + (halves[axis] ?? Number.NaN)) <= RECT_TOLERANCE));
}

/** The state the wait is for: the dialog at rest, as a person reads it. Opacity is exactly 1 (not "close to 1"), no transform, scale or rotation is left, the translate is the centring, and the rect has not moved. */
export function isSettled(reading: StyleReading): boolean {
  const rectStill = reading.rectMoved === null ? !reading.what.startsWith('dialog') : reading.rectMoved <= RECT_TOLERANCE;
  return (
    Number(reading.opacity) === 1 &&
    IDENTITY_TRANSFORMS.includes(reading.transform.replaceAll(' ', '')) &&
    (reading.scale.trim() === SCALE_AT_REST || tokensOf(reading.scale).every((token) => Number(token) === 1)) &&
    (reading.rotate.trim() === ROTATE_AT_REST || reading.rotate.trim() === '0deg') &&
    translateIsAtRest(reading) &&
    rectStill
  );
}

export const SETTLED = 'settled';
export const NO_OPEN_DIALOG = 'no open dialog';

/** Every value of one reading, for the printed line. */
function describeReading(reading: StyleReading): string {
  const moved = reading.rectMoved === null ? 'n/a' : String(reading.rectMoved);
  return `${reading.what} opacity ${reading.opacity} transform ${reading.transform} scale ${reading.scale} rotate ${reading.rotate} translate ${reading.translate} rect-moved ${moved}`;
}

/** Every value of every reading, at rest or not: the first values and the final values of the printed line. */
export function describeReadings(readings: ReadonlyArray<StyleReading>): string {
  return readings.length === 0 ? NO_OPEN_DIALOG : readings.map(describeReading).join('; ');
}

/** One word for a set of readings: `settled`, `no open dialog`, or what is not yet at rest. Compared whole by the wait, so a failure shows the reading. */
export function describeDialogState(readings: ReadonlyArray<StyleReading>): string {
  if (!readings.some((reading) => reading.what.startsWith('dialog'))) return NO_OPEN_DIALOG;
  const moving = readings.filter((reading) => !isSettled(reading));
  if (moving.length === 0) return SETTLED;
  return `not at rest: ${moving.map(describeReading).join('; ')}`;
}

/**
 * The computed opacity, transform, scale, rotate and translate of every open `[role="alertdialog"]` and `[role="dialog"]` and of every overlay that is open, and the rect of each dialog at two consecutive animation
 * frames (the first frame's rect and the next one's). Read in the page, one reading per element, the styles after the two frames.
 */
async function readDialogStyles(page: Page): Promise<ReadonlyArray<StyleReading>> {
  return page.evaluate(
    async ({ dialogSelector, overlaySelector, centredSlots }) => {
      const isOpen = (element: Element): boolean => element.getAttribute('data-state') !== 'closed';
      const dialogs = [...document.querySelectorAll(dialogSelector)].filter(isOpen);
      const overlays = [...document.querySelectorAll(overlaySelector)].filter(isOpen);
      const rectsAtNextFrame = (): Promise<DOMRect[]> => new Promise((resolve) => requestAnimationFrame(() => resolve(dialogs.map((element) => element.getBoundingClientRect()))));
      const before = await rectsAtNextFrame();
      const after = await rectsAtNextFrame();
      const read = (element: Element, what: string, rectMoved: number | null): StyleReading => {
        const style = getComputedStyle(element);
        const box = element instanceof HTMLElement ? { width: element.offsetWidth, height: element.offsetHeight } : { width: 0, height: 0 };
        return {
          what,
          opacity: style.opacity,
          transform: style.transform,
          scale: style.scale,
          rotate: style.rotate,
          translate: style.translate,
          centred: centredSlots.includes(element.getAttribute('data-slot') ?? ''),
          ...box,
          rectMoved,
        };
      };
      const moved = (index: number): number => {
        const [one, other] = [before[index], after[index]];
        if (one === undefined || other === undefined) return Number.POSITIVE_INFINITY;
        return Math.round(Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y), Math.abs(one.width - other.width), Math.abs(one.height - other.height)) * 100) / 100;
      };
      return [
        ...dialogs.map((element, index) => read(element, `dialog ${element.getAttribute('role') ?? ''}`.trim(), moved(index))),
        ...overlays.map((element) => read(element, `overlay ${element.getAttribute('data-slot') ?? ''}`.trim(), null)),
      ];
    },
    { dialogSelector: '[role="alertdialog"], [role="dialog"]', overlaySelector: '[data-slot$="-overlay"]', centredSlots: ['dialog-content', 'alert-dialog-content'] },
  );
}

/** One line to the log of the run (the reporter prints a worker's output), with the case it belongs to. */
function print(line: string): void {
  const info = test.info();
  process.stdout.write(`${DEF161_TAG} ${info.project.name} | attempt ${String(info.retry + 1)} | ${info.title} | ${line}\n`);
}

/** The path of the page, with no query: where the wait ran, for the reading of a title that is wrong. */
function pathOf(page: Page): string {
  try {
    return new URL(page.url()).pathname;
  } catch {
    return '(unreadable)';
  }
}

/**
 * Waits until the page's title is exactly `expected` (a string, not a pattern, so a bare site name or an empty title is not a pass), then returns. SC 2.4.2: axe's `document-title` rule fails a page whose title is empty
 * at the moment of the scan; this waits for the title to be there first, and says whether it had to.
 */
export async function expectPageTitle(page: Page, expected: string): Promise<void> {
  const began = Date.now();
  const first = await page.title();
  try {
    await expect(page, `the title of the page is "${expected}" before the axe scan`).toHaveTitle(expected);
  } catch (error) {
    const last = await page.title().catch(() => '(unreadable)');
    print(`title wait: NOT met after ${String(Date.now() - began)} ms | path ${pathOf(page)} | expected "${expected}" | first seen "${first}" | last seen "${last}"`);
    throw error;
  }
  print(
    first === expected
      ? `title wait: already met when the wait began | path ${pathOf(page)} | title "${first}"`
      : `title wait: not met when the wait began | path ${pathOf(page)} | first seen "${first}" | met after ${String(Date.now() - began)} ms`,
  );
}

/**
 * Waits until every open dialog and its overlay is at rest, asserts it, then returns. Call it only where the case has opened a dialog: with none open the wait fails (`no open dialog`) and does not pass by having
 * nothing to look at. Radix opens the dialog and the overlay with a 200 ms fade from opacity 0, and `toBeVisible()` counts an element at opacity 0 as visible, so a scan made at once reads the blend of the dialog with
 * the page behind it (DEF-009, DEF-161). "At rest" is opacity 1, no transform, scale or rotation, the panel's own centring as `translate`, and a rect that is the same in two consecutive frames (`isSettled`).
 * The line printed has every value of every reading, the first ones and the final ones.
 */
export async function expectDialogSettled(page: Page): Promise<void> {
  const began = Date.now();
  let latest = await readDialogStyles(page);
  const first = describeDialogState(latest);
  const firstValues = describeReadings(latest);
  try {
    await expect
      .poll(
        async () => {
          latest = await readDialogStyles(page);
          return describeDialogState(latest);
        },
        { message: 'every open dialog and its overlay is at rest (opacity 1, no transform, scale or rotate, its own centring, a still rect) before the axe scan' },
      )
      .toBe(SETTLED);
  } catch (error) {
    print(`dialog wait: NOT met after ${String(Date.now() - began)} ms | first seen ${first} | first values ${firstValues} | final values ${describeReadings(latest)}`);
    throw error;
  }
  print(
    first === SETTLED
      ? `dialog wait: already met when the wait began | first values ${firstValues} | final values ${describeReadings(latest)}`
      : `dialog wait: not met when the wait began | first seen ${first} | first values ${firstValues} | met after ${String(Date.now() - began)} ms | final values ${describeReadings(latest)}`,
  );
}
