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

/** What one dialog, alert dialog or overlay looks like at the moment of reading. */
export interface StyleReading {
  readonly what: string;
  readonly opacity: string;
  readonly transform: string;
}

/** The state the wait is for: the dialog at rest, as a person reads it. Opacity is exactly 1 (not "close to 1") and the transform is none or the identity. */
export function isSettled(reading: StyleReading): boolean {
  return Number(reading.opacity) === 1 && IDENTITY_TRANSFORMS.includes(reading.transform.replaceAll(' ', ''));
}

export const SETTLED = 'settled';
export const NO_OPEN_DIALOG = 'no open dialog';

/** One word for a set of readings: `settled`, `no open dialog`, or what is not yet at rest. Compared whole by the wait, so a failure shows the reading. */
export function describeDialogState(readings: ReadonlyArray<StyleReading>): string {
  if (!readings.some((reading) => reading.what.startsWith('dialog'))) return NO_OPEN_DIALOG;
  const moving = readings.filter((reading) => !isSettled(reading));
  if (moving.length === 0) return SETTLED;
  return `not at rest: ${moving.map((reading) => `${reading.what} opacity ${reading.opacity} transform ${reading.transform}`).join('; ')}`;
}

/** The computed opacity and transform of every open `[role="alertdialog"]` and `[role="dialog"]`, and of every overlay that is open. Read in the page, one reading per element. */
async function readDialogStyles(page: Page): Promise<ReadonlyArray<StyleReading>> {
  return page.evaluate(
    ({ dialogSelector, overlaySelector }) => {
      const isOpen = (element: Element): boolean => element.getAttribute('data-state') !== 'closed';
      const read = (element: Element, what: string): { what: string; opacity: string; transform: string } => {
        const style = getComputedStyle(element);
        return { what, opacity: style.opacity, transform: style.transform };
      };
      return [
        ...[...document.querySelectorAll(dialogSelector)].filter(isOpen).map((element) => read(element, `dialog ${element.getAttribute('role') ?? ''}`.trim())),
        ...[...document.querySelectorAll(overlaySelector)].filter(isOpen).map((element) => read(element, `overlay ${element.getAttribute('data-slot') ?? ''}`.trim())),
      ];
    },
    { dialogSelector: '[role="alertdialog"], [role="dialog"]', overlaySelector: '[data-slot$="-overlay"]' },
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
 * the page behind it (DEF-009, DEF-161).
 */
export async function expectDialogSettled(page: Page): Promise<void> {
  const began = Date.now();
  const first = describeDialogState(await readDialogStyles(page));
  try {
    await expect.poll(async () => describeDialogState(await readDialogStyles(page)), { message: 'every open dialog and its overlay is at rest (opacity 1, no transform) before the axe scan' }).toBe(SETTLED);
  } catch (error) {
    const last = await readDialogStyles(page).then(describeDialogState, () => '(unreadable)');
    print(`dialog wait: NOT met after ${String(Date.now() - began)} ms | first seen ${first} | last seen ${last}`);
    throw error;
  }
  print(first === SETTLED ? 'dialog wait: already met when the wait began' : `dialog wait: not met when the wait began | first seen ${first} | met after ${String(Date.now() - began)} ms`);
}
