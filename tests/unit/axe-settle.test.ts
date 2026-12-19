import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ESTIMATE_META_TITLE } from '@/components/features/estimate-workspace/estimate-texts';
import { SITE_NAME, TITLE_TEMPLATE } from '@/lib/page-metadata';

import { ESTIMATE_PAGE_TITLE, NO_OPEN_DIALOG, SETTLED, describeDialogState, describeReadings, isSettled, type StyleReading } from '../e2e/support/axe-settle';

/**
 * DEF-161 (AQP-525, #891; master's DL-867): the two waits of `tests/e2e/support/axe-settle.ts`, `expectPageTitle` (finding 2, `document-title` on `html`) and `expectDialogSettled` (finding 1, `color-contrast`
 * on `.bg-danger` in the alert dialog), and where they are called. The browser proof is the CI run of the two specs at three widths and QA's read of the next ten runs; these tests pin what a unit test can: the
 * pure rule of "at rest", the exact title and the constants it is built from, the SHAPE of the two functions (an exact string, the project's default `expect` timeout, no loop, no sleep, no skip, nothing soft, a
 * failure thrown and not swallowed, the print), and that the waits stand just before the scan in the DEF-161 cases (the [DIAG-T] recorder, which asserts nothing, may stand between the last wait and the scan) and nowhere else (`expectNoAxeViolations` and its 268 other call sites are not touched).
 * Nothing here starts a browser.
 */

const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');

/** The code of a source with its comments taken out, so a rule about what the code does is not met or broken by a sentence that names it. */
const withoutComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** The text of one exported function: from its `export async function` line to the closing brace at the start of a line. */
function functionOf(source: string, name: string): string {
  const start = source.indexOf(`export async function ${name}(`);
  expect(start, `${name} is exported from the support file`).toBeGreaterThanOrEqual(0);
  const end = source.indexOf('\n}\n', start);
  return withoutComments(source.slice(start, end + 3));
}

/** The text of one test case: from its `test('<title start>` line to the next test at the same depth (or the end of the file). */
function caseOf(source: string, titleStart: string): string {
  const start = source.indexOf(`test('${titleStart}`);
  expect(start, `the case "${titleStart}" is in the spec`).toBeGreaterThanOrEqual(0);
  const next = source.indexOf('\n  test(', start + 1);
  return source.slice(start, next === -1 ? undefined : next);
}

const SUPPORT = read('../e2e/support/axe-settle.ts');
const REVIEW_SPEC = read('../e2e/estimate-review-tree.spec.ts');
const NAMES_SPEC = read('../e2e/estimate-tree-names.spec.ts');

/** A reading of a dialog at rest unless a field is given: no animation running, the rect still, not the centred panel. */
const reading = (what: string, over: Partial<StyleReading> = {}): StyleReading => ({
  what,
  opacity: '1',
  transform: 'none',
  scale: 'none',
  rotate: 'none',
  translate: 'none',
  centred: false,
  width: 400,
  height: 200,
  rectMoved: 0,
  ...over,
});
/** The panel of a dialog or alert dialog: Tailwind 4 centres it with `translate` (`-translate-x-1/2 -translate-y-1/2`), not `transform`. */
const panel = (over: Partial<StyleReading> = {}): StyleReading => reading('dialog alertdialog', { centred: true, translate: '-50% -50%', ...over });
const overlay = (over: Partial<StyleReading> = {}): StyleReading => reading('overlay alert-dialog-overlay', { rectMoved: null, ...over });

describe('DEF-161: the state a dialog is waited for (opacity exactly 1, transform, scale, rotate and translate at rest, the rect still)', () => {
  it.each([
    ['1', 'none'],
    ['1', 'matrix(1, 0, 0, 1, 0, 0)'],
    ['1', 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)'],
  ])('is settled at opacity %s and transform %s', (opacity, transform) => {
    expect(isSettled(reading('dialog alertdialog', { opacity, transform }))).toBe(true);
  });

  it.each([
    ['0', 'none'],
    ['0.43', 'none'],
    ['0.9999', 'none'],
    ['1', 'matrix(1, 0, 0, 1, 0, -12)'],
    ['1', 'matrix(0.97, 0, 0, 0.97, 0, 0)'],
    ['1', 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 12, 1)'],
  ])('is not settled at opacity %s and transform %s', (opacity, transform) => {
    expect(isSettled(reading('dialog alertdialog', { opacity, transform }))).toBe(false);
  });

  it.each([['none'], ['1'], ['1 1'], ['1 1 1']])('is settled at scale %s', (scale) => {
    expect(isSettled(reading('dialog alertdialog', { scale }))).toBe(true);
  });

  it.each([['0.95'], ['0.95 0.95'], ['1 0.9'], ['1.02']])('is not settled at scale %s (a zoom-in still running, the `scale` property that `transform` does not show)', (scale) => {
    expect(isSettled(reading('dialog alertdialog', { scale }))).toBe(false);
  });

  it.each([['none'], ['0deg']])('is settled at rotate %s', (rotate) => {
    expect(isSettled(reading('dialog alertdialog', { rotate }))).toBe(true);
  });

  it.each([['3deg'], ['-0.5deg'], ['90deg']])('is not settled at rotate %s', (rotate) => {
    expect(isSettled(reading('dialog alertdialog', { rotate }))).toBe(false);
  });

  it('the centred panel is settled at its own centring, as the percentage or as the pixels of the same value, and at no other translate', () => {
    expect(isSettled(panel())).toBe(true);
    // The computed value as pixels: half the width and half the height of the panel, with the half pixel of rounding.
    expect(isSettled(panel({ translate: '-200px -100px' }))).toBe(true);
    expect(isSettled(panel({ translate: '-200.4px -99.6px' }))).toBe(true);
    for (const translate of ['none', '0px 0px', '-50% -40%', '-40% -50%', '-50% 0px', '-200px -90px', '-190px -100px', '-200px -101px', '-50% -50% 10px']) {
      expect(isSettled(panel({ translate })), `translate ${translate}`).toBe(false);
    }
  });

  it('a panel that is not centred (a drawer, a plain dialog) is settled at translate none and at no other', () => {
    expect(isSettled(reading('dialog dialog', { translate: 'none' }))).toBe(true);
    expect(isSettled(reading('dialog dialog', { translate: '0px 0px' }))).toBe(true);
    expect(isSettled(reading('dialog dialog', { translate: '-50% -50%' }))).toBe(false);
    expect(isSettled(reading('dialog dialog', { translate: '12px 0px' }))).toBe(false);
  });

  it('the rect of a dialog is the same across two animation frames, to half a pixel', () => {
    expect(isSettled(panel({ rectMoved: 0 }))).toBe(true);
    expect(isSettled(panel({ rectMoved: 0.5 }))).toBe(true);
    expect(isSettled(panel({ rectMoved: 0.6 }))).toBe(false);
    expect(isSettled(panel({ rectMoved: 24 }))).toBe(false);
    expect(isSettled(panel({ rectMoved: null })), 'a dialog whose rect was not measured is not settled').toBe(false);
    expect(isSettled(overlay({ rectMoved: null })), 'an overlay has no rect to wait for').toBe(true);
  });

  it('an overlay is held to opacity, transform, scale, rotate and translate none', () => {
    expect(isSettled(overlay())).toBe(true);
    expect(isSettled(overlay({ opacity: '0.4' }))).toBe(false);
    expect(isSettled(overlay({ scale: '0.95' }))).toBe(false);
    expect(isSettled(overlay({ rotate: '2deg' }))).toBe(false);
    expect(isSettled(overlay({ translate: '-50% -50%' }))).toBe(false);
  });

  it('says "no open dialog" when only an overlay, or nothing, is open, so the wait never passes by having nothing to look at', () => {
    expect(describeDialogState([])).toBe(NO_OPEN_DIALOG);
    expect(describeDialogState([overlay()])).toBe(NO_OPEN_DIALOG);
    expect(NO_OPEN_DIALOG).not.toBe(SETTLED);
  });

  it('is settled only when the dialog and its overlay both are, and names what is not at rest with every value', () => {
    expect(describeDialogState([panel(), overlay()])).toBe(SETTLED);
    const half = describeDialogState([panel(), overlay({ opacity: '0.4' })]);
    expect(half).toBe('not at rest: overlay alert-dialog-overlay opacity 0.4 transform none scale none rotate none translate none rect-moved n/a');
    expect(describeDialogState([panel({ opacity: '0' }), overlay({ opacity: '0' })])).toContain('dialog alertdialog opacity 0 transform none scale none rotate none translate -50% -50% rect-moved 0');
    expect(describeDialogState([panel({ scale: '0.95' }), overlay()])).toContain('scale 0.95');
    expect(describeDialogState([panel({ rectMoved: 3 }), overlay()])).toContain('rect-moved 3');
  });

  it('describes every reading, settled or not, for the first and the final values of the printed line', () => {
    expect(describeReadings([])).toBe('no open dialog');
    expect(describeReadings([panel(), overlay()])).toBe(
      'dialog alertdialog opacity 1 transform none scale none rotate none translate -50% -50% rect-moved 0; overlay alert-dialog-overlay opacity 1 transform none scale none rotate none translate none rect-moved n/a',
    );
  });
});

describe('DEF-161: the title the page is waited for is the exact title the route sets', () => {
  it('is the root layout\'s template applied to the estimate page\'s own title, and more than the bare site name', () => {
    expect(ESTIMATE_PAGE_TITLE).toBe(TITLE_TEMPLATE.replace('%s', ESTIMATE_META_TITLE));
    expect(ESTIMATE_PAGE_TITLE).toContain(ESTIMATE_META_TITLE);
    expect(ESTIMATE_PAGE_TITLE).toContain(SITE_NAME);
    expect(ESTIMATE_PAGE_TITLE).not.toBe(SITE_NAME);
  });

  it('is built from the constants the route and the layout use, and nothing in that route sets another title', () => {
    expect(read('../../src/app/(portal)/estimates/[code]/page.tsx')).toMatch(/export const metadata = pageMetadata\(ESTIMATE_META_TITLE, /);
    expect(read('../../src/app/(portal)/estimates/[code]/review-page.tsx')).not.toMatch(/generateMetadata|export const metadata/);
    expect(read('../../src/app/layout.tsx')).toMatch(/title: \{ default: SITE_NAME, template: TITLE_TEMPLATE \}/);
    expect(SUPPORT).toMatch(/ESTIMATE_PAGE_TITLE = renderedTitle\(ESTIMATE_META_TITLE\)/);
    expect(SUPPORT).toMatch(/from '\.\.\/\.\.\/\.\.\/src\/components\/features\/estimate-workspace\/estimate-texts'/);
  });
});

describe('DEF-161: the shape of the two waits (DL-867 (a), (b), (c), (d))', () => {
  it('expectPageTitle: an exact string, the default `expect` timeout, no loop, no sleep, and a timeout that fails the case', () => {
    const code = functionOf(SUPPORT, 'expectPageTitle');
    expect(code).toMatch(/expectPageTitle\(page: Page, expected: string\)/);
    expect(code).toMatch(/\.toHaveTitle\(expected\)/);
    expect(code, 'no pattern: a pattern would pass a bare site name').not.toMatch(/RegExp|toHaveTitle\(\//);
    expect(code, 'no timeout of its own').not.toMatch(/timeout|intervals/i);
    expect(code, 'no loop and no sleep').not.toMatch(/\bwhile\b|\bfor\s*\(|waitForTimeout|setTimeout|setInterval/);
    expect(code, 'the failure is thrown again after it is printed').toMatch(/catch \(error\) \{[\s\S]*throw error;\s*\}/);
  });

  it('expectDialogSettled: `expect.poll` on the default timeout, every open alert dialog and dialog, asserted equal to "settled", and a timeout that fails the case', () => {
    const code = functionOf(SUPPORT, 'expectDialogSettled');
    expect(code).toMatch(/expect\s*\.poll\([\s\S]*?\{ message: '[^']*' \},?\s*\)\s*\.toBe\(SETTLED\)/);
    expect(code, 'no timeout and no intervals of its own').not.toMatch(/timeout|intervals/i);
    expect(code, 'no loop and no sleep').not.toMatch(/\bwhile\b|\bfor\s*\(|waitForTimeout|setTimeout|setInterval/);
    expect(code, 'the failure is thrown again after it is printed').toMatch(/catch \(error\) \{[\s\S]*throw error;\s*\}/);
    const reader = withoutComments(SUPPORT);
    expect(reader).toContain(`dialogSelector: '[role="alertdialog"], [role="dialog"]'`);
    expect(reader).toContain(`overlaySelector: '[data-slot$="-overlay"]'`);
    expect(reader).toMatch(/Number\(reading\.opacity\) === 1/);
  });

  it('the reader takes the computed opacity, transform, scale, rotate and translate, and the rect of each dialog across two animation frames', () => {
    const reader = withoutComments(SUPPORT);
    for (const property of ['opacity', 'transform', 'scale', 'rotate', 'translate']) expect(reader, property).toContain(`style.${property}`);
    expect(reader.match(/requestAnimationFrame/g), 'one frame helper').toHaveLength(1);
    expect(reader.match(/await rectsAtNextFrame\(\)/g), 'two consecutive frames, read in one evaluate').toHaveLength(2);
    expect(reader).toContain('getBoundingClientRect()');
    expect(reader).toMatch(/RECT_TOLERANCE = 0\.5/);
  });

  it('the settled translate of the panel is the panel\'s own centring: the class string of the panel holds -translate-x-1/2 -translate-y-1/2 on top-1/2 left-1/2, and the reader marks the panels that carry it', () => {
    const panelClasses = /DIALOG_PANEL_CLASSES =\s*'([^']*)'/.exec(read('../../src/components/ui/dialog.tsx'))?.[1] ?? '';
    expect(panelClasses).toMatch(/\btop-1\/2\b/);
    expect(panelClasses).toMatch(/\bleft-1\/2\b/);
    expect(panelClasses).toMatch(/(?:^| )-translate-x-1\/2(?: |$)/);
    expect(panelClasses).toMatch(/(?:^| )-translate-y-1\/2(?: |$)/);
    // Both content components use that class string, so both slots are the centred panel; no other dialog-like element in the app is.
    expect(read('../../src/components/ui/dialog.tsx')).toMatch(/data-slot="dialog-content" className=\{cn\(DIALOG_PANEL_CLASSES/);
    expect(read('../../src/components/ui/alert-dialog.tsx')).toMatch(/data-slot="alert-dialog-content" className=\{cn\(DIALOG_PANEL_CLASSES/);
    expect(read('../../src/components/ui/sheet.tsx')).not.toContain('DIALOG_PANEL_CLASSES');
    const reader = withoutComments(SUPPORT);
    expect(reader).toContain(`centredSlots: ['dialog-content', 'alert-dialog-content']`);
    expect(reader).toMatch(/CENTRING_HALF = '-50%'/);
  });

  it('the rule of "at rest" accepts none and the identity matrix and nothing else', () => {
    const code = withoutComments(SUPPORT);
    expect(code).toMatch(/IDENTITY_TRANSFORMS: ReadonlyArray<string> = \['none', 'matrix\(1,0,0,1,0,0\)', 'matrix3d\(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1\)'\]/);
    expect(code).toMatch(/SCALE_AT_REST/);
    expect(code).toMatch(/ROTATE_AT_REST/);
  });

  it('every call prints one `[DEF-161]` line with the project, the attempt and the case, and says whether the state was already met, the first value seen and the ms until met', () => {
    const code = withoutComments(SUPPORT);
    expect(code).toContain("export const DEF161_TAG = '[DEF-161]'");
    expect(code).toMatch(/process\.stdout\.write\(`\$\{DEF161_TAG\} \$\{info\.project\.name\} \| attempt \$\{String\(info\.retry \+ 1\)\} \| \$\{info\.title\} \| \$\{line\}\\n`\)/);
    for (const name of ['expectPageTitle', 'expectDialogSettled']) {
      const body = functionOf(SUPPORT, name);
      expect(body, `${name}: met at once`).toContain('already met when the wait began');
      expect(body, `${name}: not met at once`).toContain('not met when the wait began');
      expect(body, `${name}: the first value`).toContain('first seen');
      expect(body, `${name}: the time until met`).toMatch(/met after \$\{String\(Date\.now\(\) - began\)\} ms/);
      expect(body, `${name}: a timeout is printed too`).toContain('NOT met after');
    }
    // The dialog wait prints every value of every reading, the first and the final ones.
    const dialog = functionOf(SUPPORT, 'expectDialogSettled');
    expect(dialog).toContain('describeReadings(');
    expect(dialog).toContain('first values');
    expect(dialog).toContain('final values');
  });

  it('nothing in the support file skips, softens or parks a case, or waits by the clock', () => {
    const code = withoutComments(SUPPORT);
    expect(code).not.toMatch(/test\.skip|\.skip\(|test\.fixme|\.fixme\(|expect\.soft|\.soft\(|waitForTimeout|setTimeout|setInterval|\bretries\b/);
  });
});

describe('DEF-161: where the waits stand (DL-867 (a), (c), (g))', () => {
  const importLine = /import \{ ESTIMATE_PAGE_TITLE, expectDialogSettled, expectPageTitle \} from '\.\/support\/axe-settle';/;

  it('ED-37, the "+" menu: the exact title just before the scan, and no dialog wait (no dialog is open)', () => {
    expect(REVIEW_SPEC).toMatch(importLine);
    const body = caseOf(REVIEW_SPEC, 'ED-37: axe finds nothing serious with the "+" menu open');
    expect(body).toMatch(/await expect\(page\.getByRole\('menu'\)\)\.toBeVisible\(\);\n(?: *\/\/.*\n)*\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n(?: *\/\/.*\n)*(?:\s*const titleLog = await recordTitleChanges\(\w+\);\n)?\s*await expectNoAxeViolations\(page\);/);
    expect(body).not.toContain('expectDialogSettled');
  });

  it('ED-37, the delete dialog: the exact title, then the dialog and its overlay at rest, just before the scan and after the dialog is open', () => {
    const body = caseOf(REVIEW_SPEC, 'ED-37: axe finds nothing serious with the delete dialog open');
    expect(body).toMatch(
      /await expect\(page\.getByRole\('alertdialog'\)\)\.toBeVisible\(\);\n(?: *\/\/.*\n)*\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n\s*await expectDialogSettled\(page\);\n(?: *\/\/.*\n)*(?:\s*const titleLog = await recordTitleChanges\(\w+\);\n)?\s*await expectNoAxeViolations\(page\);/,
    );
  });

  it('TS-9, TS-10, TS-16: the dialog at rest before the scan of the delete dialog only, and the exact title just before the scan of the whole page in every state', () => {
    expect(NAMES_SPEC).toMatch(importLine);
    const body = caseOf(NAMES_SPEC, 'TS-9, TS-10, TS-16: axe at the normal scroll position');
    expect(body.match(/expectDialogSettled\(page\)/g)).toHaveLength(1);
    expect(body).toMatch(/await expect\(page\.getByRole\('alertdialog'\)\)\.toBeVisible\(\);\n[\s\S]*?\n\s*await expectDialogSettled\(page\);\n(?:.*\n)*?\s*await expectStateAccessible\(page, '\[role="alertdialog"\]'\);/);
    const start = NAMES_SPEC.indexOf('async function expectStateAccessible(');
    expect(start, 'the case\'s own helper of a state is in the spec').toBeGreaterThanOrEqual(0);
    const helper = NAMES_SPEC.slice(start, NAMES_SPEC.indexOf('\n}\n', start));
    expect(helper).toMatch(/await expectPageTitle\(target, ESTIMATE_PAGE_TITLE\);\n(?: *\/\/.*\n)*(?:\s*const titleLog = await recordTitleChanges\(\w+\);\n)?\s*await expectNoAxeViolations\(target\);/);
  });

  it('the shared helper and the other call sites are not changed: the waits are named in no other file, and `expectNoAxeViolations` keeps its own wait, rules and scope', () => {
    const helper = read('../e2e/support/design-system.ts');
    expect(helper).not.toMatch(/axe-settle|expectPageTitle|expectDialogSettled|toHaveTitle/);
    expect(helper).toContain("await test.step('wait for animations and transitions to finish before the axe scan', () => waitForAnimationsToFinish(page));");
    expect(helper).toContain('const builder = new AxeBuilder({ page }).options({ resultTypes: [\'violations\'] }).withTags(AXE_TAGS);');
    expect(helper).toMatch(/expect\(summary\)\.toEqual\(\[\]\);/);
    // The two ED-37 cases and the TS-9 case, and no other case of the two specs.
    expect(REVIEW_SPEC.match(/expectPageTitle\(/g)).toHaveLength(2);
    expect(REVIEW_SPEC.match(/expectDialogSettled\(/g)).toHaveLength(1);
    expect(NAMES_SPEC.match(/expectPageTitle\(/g)).toHaveLength(1);
    expect(NAMES_SPEC.match(/expectDialogSettled\(/g)).toHaveLength(1);
  });
});
