import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ESTIMATE_META_TITLE } from '@/components/features/estimate-workspace/estimate-texts';
import { SITE_NAME, TITLE_TEMPLATE } from '@/lib/page-metadata';

import { ESTIMATE_PAGE_TITLE, NO_OPEN_DIALOG, SETTLED, describeDialogState, isSettled, type StyleReading } from '../e2e/support/axe-settle';

/**
 * DEF-161 (AQP-525, #891; master's DL-867): the two waits of `tests/e2e/support/axe-settle.ts`, `expectPageTitle` (finding 2, `document-title` on `html`) and `expectDialogSettled` (finding 1, `color-contrast`
 * on `.bg-danger` in the alert dialog), and where they are called. The browser proof is the CI run of the two specs at three widths and QA's read of the next ten runs; these tests pin what a unit test can: the
 * pure rule of "at rest", the exact title and the constants it is built from, the SHAPE of the two functions (an exact string, the project's default `expect` timeout, no loop, no sleep, no skip, nothing soft, a
 * failure thrown and not swallowed, the print), and that the waits stand just before the scan in the DEF-161 cases and nowhere else (`expectNoAxeViolations` and its 268 other call sites are not touched).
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

const reading = (what: string, opacity: string, transform: string): StyleReading => ({ what, opacity, transform });

describe('DEF-161: the state a dialog is waited for (opacity exactly 1, transform none or the identity)', () => {
  it.each([
    ['1', 'none'],
    ['1', 'matrix(1, 0, 0, 1, 0, 0)'],
    ['1', 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)'],
  ])('is settled at opacity %s and transform %s', (opacity, transform) => {
    expect(isSettled(reading('dialog alertdialog', opacity, transform))).toBe(true);
  });

  it.each([
    ['0', 'none'],
    ['0.43', 'none'],
    ['0.9999', 'none'],
    ['1', 'matrix(1, 0, 0, 1, 0, -12)'],
    ['1', 'matrix(0.97, 0, 0, 0.97, 0, 0)'],
    ['1', 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 12, 1)'],
  ])('is not settled at opacity %s and transform %s', (opacity, transform) => {
    expect(isSettled(reading('dialog alertdialog', opacity, transform))).toBe(false);
  });

  it('says "no open dialog" when only an overlay, or nothing, is open, so the wait never passes by having nothing to look at', () => {
    expect(describeDialogState([])).toBe(NO_OPEN_DIALOG);
    expect(describeDialogState([reading('overlay alert-dialog-overlay', '1', 'none')])).toBe(NO_OPEN_DIALOG);
    expect(NO_OPEN_DIALOG).not.toBe(SETTLED);
  });

  it('is settled only when the dialog and its overlay both are, and names what is not at rest', () => {
    const panel = reading('dialog alertdialog', '1', 'none');
    expect(describeDialogState([panel, reading('overlay alert-dialog-overlay', '1', 'none')])).toBe(SETTLED);
    const half = describeDialogState([panel, reading('overlay alert-dialog-overlay', '0.4', 'none')]);
    expect(half).toBe('not at rest: overlay alert-dialog-overlay opacity 0.4 transform none');
    expect(describeDialogState([reading('dialog alertdialog', '0', 'none'), reading('overlay alert-dialog-overlay', '0', 'none')])).toContain('dialog alertdialog opacity 0');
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
    expect(code).toMatch(/expect\.poll\([\s\S]*?\{ message: '[^']*' \}\)\.toBe\(SETTLED\)/);
    expect(code, 'no timeout and no intervals of its own').not.toMatch(/timeout|intervals/i);
    expect(code, 'no loop and no sleep').not.toMatch(/\bwhile\b|\bfor\s*\(|waitForTimeout|setTimeout|setInterval/);
    expect(code, 'the failure is thrown again after it is printed').toMatch(/catch \(error\) \{[\s\S]*throw error;\s*\}/);
    const reader = withoutComments(SUPPORT);
    expect(reader).toContain(`dialogSelector: '[role="alertdialog"], [role="dialog"]'`);
    expect(reader).toContain(`overlaySelector: '[data-slot$="-overlay"]'`);
    expect(reader).toMatch(/style\.opacity/);
    expect(reader).toMatch(/style\.transform/);
    expect(reader).toMatch(/Number\(reading\.opacity\) === 1/);
  });

  it('the rule of "at rest" accepts none and the identity matrix and nothing else', () => {
    const code = withoutComments(SUPPORT);
    expect(code).toMatch(/IDENTITY_TRANSFORMS: ReadonlyArray<string> = \['none', 'matrix\(1,0,0,1,0,0\)', 'matrix3d\(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1\)'\]/);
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
    expect(body).toMatch(/await expect\(page\.getByRole\('menu'\)\)\.toBeVisible\(\);\n(?: *\/\/.*\n)*\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n\s*await expectNoAxeViolations\(page\);/);
    expect(body).not.toContain('expectDialogSettled');
  });

  it('ED-37, the delete dialog: the exact title, then the dialog and its overlay at rest, just before the scan and after the dialog is open', () => {
    const body = caseOf(REVIEW_SPEC, 'ED-37: axe finds nothing serious with the delete dialog open');
    expect(body).toMatch(
      /await expect\(page\.getByRole\('alertdialog'\)\)\.toBeVisible\(\);\n(?: *\/\/.*\n)*\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n\s*await expectDialogSettled\(page\);\n\s*await expectNoAxeViolations\(page\);/,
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
    expect(helper).toMatch(/await expectPageTitle\(target, ESTIMATE_PAGE_TITLE\);\n\s*await expectNoAxeViolations\(target\);/);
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
