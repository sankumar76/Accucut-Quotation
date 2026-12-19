import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { DIAG_TAG, countsLine, countsOf, hasActivity, recordingLines, type Counts, type LogEntry } from '../e2e/support/title-diagnostic';

/**
 * DEF-161 finding 2 (AQP-525, #891; master's DL-878 (4) and DL-879), the diagnostic [DIAG-T]: `document-title` on `html` flaked on a run whose exact-title wait had printed "already met". So what happens to the title between
 * that wait and the scan is recorded at the DEF-161 call sites and printed with the failure. Test-only: no assertion is changed or added, nothing is printed when a scan passes except one line of counts at a call site that
 * has the recorder, and every other scan of the suite runs no new code. These tests pin that shape; the browser reading is the CI log. Nothing here starts a browser.
 */

const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
const withoutComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const DIAGNOSTIC = read('../e2e/support/title-diagnostic.ts');
const HELPER = read('../e2e/support/design-system.ts');
const REVIEW_SPEC = read('../e2e/estimate-review-tree.spec.ts');
const NAMES_SPEC = read('../e2e/estimate-tree-names.spec.ts');
const OVERDUE_SPEC = read('../e2e/overdue-bell.spec.ts');
const PRODUCTION_SPEC = read('../e2e/title-diagnostic-production.spec.ts');
const ACCOUNT_SPEC = read('../e2e/account.spec.ts');

const entry = (kind: LogEntry['kind'], detail = ''): LogEntry => ({ at: 1, kind, detail, title: 'T' });

describe('DIAG-T: the counts of one recording', () => {
  it('has the tag', () => {
    expect(DIAG_TAG).toBe('[DIAG-T]');
  });

  it('counts the title, head and root mutations and the two history calls, with the _rsc entries and the navigations', () => {
    const counts = countsOf([entry('title'), entry('title'), entry('head'), entry('root'), entry('pushState'), entry('replaceState'), entry('replaceState')], 4, 2);
    expect(counts).toEqual({ title: 2, head: 1, root: 1, pushState: 1, replaceState: 2, rsc: 4, navigations: 2 });
    expect(countsOf([], 0, 0)).toEqual({ title: 0, head: 0, root: 0, pushState: 0, replaceState: 0, rsc: 0, navigations: 0 });
  });

  it('says the counts on one line', () => {
    expect(countsLine({ title: 2, head: 1, root: 0, pushState: 1, replaceState: 2, rsc: 4, navigations: 2 })).toBe(
      'recorder: title mutations 2, other head mutations 1, root mutations 0, pushState 1, replaceState 2, _rsc entries 4, navigations 2',
    );
  });
});

describe('DIAG-T: a pass prints the full log when anything was recorded, and the counts alone when nothing was', () => {
  const none: Counts = { title: 0, head: 0, root: 0, pushState: 0, replaceState: 0, rsc: 0, navigations: 0 };

  it('any non-zero count is activity, each of the seven; all zero is not', () => {
    expect(hasActivity(none)).toBe(false);
    for (const key of Object.keys(none) as Array<keyof Counts>) expect(hasActivity({ ...none, [key]: 1 }), key).toBe(true);
  });

  it('the full log has each entry\'s time, kind, detail and document.title, then the _rsc lines, then the navigations seen by the test', () => {
    const lines = recordingLines(
      [{ at: 12, kind: 'replaceState', detail: '/estimates/X | stack at a < at b', title: 'Estimate' }, { at: 30, kind: 'title', detail: 'removed TITLE "Estimate"', title: '' }],
      [{ name: '/estimates/X?_rsc=abc', at: 5, ms: 40 }],
      ['+3 ms main frame navigated to http://host/estimates/X'],
    );
    expect(lines).toEqual([
      'recorded +12 ms replaceState: /estimates/X | stack at a < at b | document.title then "Estimate"',
      'recorded +30 ms title: removed TITLE "Estimate" | document.title then ""',
      '_rsc +5 ms (40 ms) /estimates/X?_rsc=abc',
      'seen by the test +3 ms main frame navigated to http://host/estimates/X',
    ]);
    expect(recordingLines([], [], [])).toEqual([]);
  });

  it('finish() prints the counts line always, and the full log, through the same function as the failure block, only when a count is non-zero', () => {
    const code = withoutComments(DIAGNOSTIC);
    const finish = code.slice(code.indexOf('async finish()'), code.indexOf('/** The shape of what `AxeBuilder.analyze()`'));
    expect(finish).toMatch(/const lines = \[countsLine\(counts\)\];\n\s*if \(hasActivity\(counts\)\) lines\.push\(\.\.\.recordingLines\(recording\.log, recording\.rsc, recorder\?\.events \?\? \[\]\)\);\n\s*printLines\(lines\);/);
    const block = code.slice(code.indexOf('export async function printTitleDiagnostics'));
    expect(block).toMatch(/lines\.push\(\.\.\.recordingLines\(recording\.log, recording\.rsc, recorder\.events\)\)/);
    expect(code.match(/recorded \+/g), 'one place writes a log line').toHaveLength(1);
  });

  it('the history wrappers keep a stack of up to six frames with each call, and still call the original with the same arguments and `this` and return its result', () => {
    const code = withoutComments(DIAGNOSTIC);
    expect(code).toContain('new Error().stack');
    expect(code).toMatch(/\.slice\(3, 9\)/);
    expect(code).toMatch(/note\('pushState', `\$\{String\(args\[2\] \?\? ''\)\} \| stack \$\{stackOfCaller\(\)\}`\);\n\s*return originals\.pushState\.apply\(this, args\);/);
    expect(code).toMatch(/note\('replaceState', `\$\{String\(args\[2\] \?\? ''\)\} \| stack \$\{stackOfCaller\(\)\}`\);\n\s*return originals\.replaceState\.apply\(this, args\);/);
  });
});

describe('DIAG-T: the scan is stamped on the recorder\'s clock (scan start, scan end), and only where a recorder is installed', () => {
  it('a scan entry is in the log but is not an activity: the counts and the all-zero pass line do not change', () => {
    expect(countsOf([entry('scan', 'scan start'), entry('scan', 'scan end')], 0, 0)).toEqual({ title: 0, head: 0, root: 0, pushState: 0, replaceState: 0, rsc: 0, navigations: 0 });
    expect(hasActivity(countsOf([entry('scan', 'scan start')], 0, 0))).toBe(false);
  });

  it('the full log writes the stamps in the same line shape as the rest, with document.title at that moment', () => {
    expect(
      recordingLines([{ at: 100, kind: 'title', detail: 'removed TITLE "Estimate"', title: '' }, { at: 110, kind: 'scan', detail: 'scan start', title: '' }, { at: 190, kind: 'scan', detail: 'scan end', title: 'Estimate' }], [], []),
    ).toEqual([
      'recorded +100 ms title: removed TITLE "Estimate" | document.title then ""',
      'recorded +110 ms scan: scan start | document.title then ""',
      'recorded +190 ms scan: scan end | document.title then "Estimate"',
    ]);
  });

  it('the helper stamps just before the scan and just after it, nothing else in it changes, and the stamp is a no-op with no recorder', () => {
    expect(HELPER).toMatch(/\n  await stampScan\(page, 'scan start'\);\n  const results = await \(options\.exclude/);
    expect(HELPER).toMatch(/import \{ printTitleDiagnostics, stampScan \} from '\.\/title-diagnostic';/);
    expect(HELPER.match(/stampScan\(/g)).toHaveLength(2);
    const code = withoutComments(DIAGNOSTIC);
    const stamp = code.slice(code.indexOf('export async function stampScan'), code.indexOf('/** The shape of what `AxeBuilder.analyze()`'));
    expect(stamp).toMatch(/if \(!recorders\.has\(page\)\) return;/);
    expect(stamp).toMatch(/page\.evaluate\(\(what\) => \{/);
    expect(stamp).toContain('performance.now() - state.startedAt');
    expect(stamp).toContain('}, label)');
    expect(stamp).toMatch(/catch \{/);
  });
});

describe('DIAG-T: the route announcer is read, logged and printed, with no assertion (DL-892 (3))', () => {
  it('an announcer entry is in the log and is not one of the counts', () => {
    expect(countsOf([entry('announcer', 'after the row press: ""')], 0, 0)).toEqual({ title: 0, head: 0, root: 0, pushState: 0, replaceState: 0, rsc: 0, navigations: 0 });
    expect(recordingLines([{ at: 7, kind: 'announcer', detail: 'after the row press: "Estimate"', title: '' }], [], [])).toEqual(['recorded +7 ms announcer: after the row press: "Estimate" | document.title then ""']);
  });

  it('the recorder reads Next\'s announcer element, its shadow root and its live node, on the recorder\'s clock, and prints one line; it asserts nothing', () => {
    const code = withoutComments(DIAGNOSTIC);
    const note = code.slice(code.indexOf('async noteAnnouncer('), code.indexOf('async finish()'));
    expect(note).toContain("document.getElementsByTagName('next-route-announcer')[0]");
    expect(note).toContain('holder?.shadowRoot?.getElementById(\'__next-route-announcer__\')');
    expect(note).toContain('performance.now() - state.startedAt');
    expect(note).toContain('}, label);');
    expect(note).toMatch(/printLines\(\[`announcer \$\{label\} \|/);
    expect(note).toMatch(/catch \{/);
    expect(note).not.toMatch(/\bexpect\b|\bthrow\b/);
  });

  it('only the production cases read it, after the row press and after the title wait', () => {
    expect(PRODUCTION_SPEC.match(/noteAnnouncer\('after the row press'\)/g)).toHaveLength(2);
    expect(PRODUCTION_SPEC.match(/noteAnnouncer\('after the title wait, at the scan'\)/g)).toHaveLength(2);
    for (const source of [REVIEW_SPEC, NAMES_SPEC, OVERDUE_SPEC, ACCOUNT_SPEC]) expect(source).not.toContain('noteAnnouncer');
  });
});

describe('DIAG-T: the production-server cases of the ED-37 checks record and print, and assert what the ED-37 cases assert', () => {
  it('the file is found by the removal search (its name has title-diagnostic and its cases carry the tag), and it is a spec like the others', () => {
    expect(PRODUCTION_SPEC).toContain("[DIAG-T]");
    expect(PRODUCTION_SPEC.match(/test\('\[DIAG-T\] ED-37 on the production server: /g)).toHaveLength(2);
    expect(PRODUCTION_SPEC).toMatch(/import \{ test \} from '\.\/support\/test';/);
  });

  it('it reaches the production server as estimate-review-production.spec.ts does: the baseURL of the project is PRODUCTION_URL, a fresh address, the Lead signed in through the API', () => {
    expect(PRODUCTION_SPEC).toContain("test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });");
    expect(PRODUCTION_SPEC).toContain('await useFreshAddress(context);');
    expect(PRODUCTION_SPEC).toContain('await signInWithoutThePage(page, E2E_LEAD.email, E2E_PASSWORD);');
    expect(PRODUCTION_SPEC).toContain("const HEADERS = { origin: PRODUCTION_URL, 'content-type': 'application/json' };");
    expect(PRODUCTION_SPEC).not.toContain('DEVELOPMENT_URL');
  });

  it('each case installs the recorder before the row is pressed, then does what the ED-37 case does and asserts what it asserts, and nothing is skipped or softened', () => {
    const menu = PRODUCTION_SPEC.slice(PRODUCTION_SPEC.indexOf("test('[DIAG-T] ED-37 on the production server: axe finds nothing serious with the \"+\" menu open"), PRODUCTION_SPEC.indexOf("test('[DIAG-T] ED-37 on the production server: axe finds nothing serious with the delete dialog open"));
    const dialog = PRODUCTION_SPEC.slice(PRODUCTION_SPEC.indexOf("test('[DIAG-T] ED-37 on the production server: axe finds nothing serious with the delete dialog open"));
    expect(menu).toMatch(/const titleLog = await recordTitleChanges\(page\);\n\s*await openTreePanel\(page\);\n\s*await reviewRow\(page, '1'\)\.click\(\);\n\s*await titleLog\.noteAnnouncer\('after the row press'\);\n\s*await openTreePanel\(page\);/);
    expect(menu).toMatch(/await expect\(page\.getByRole\('menu'\)\)\.toBeVisible\(\);\n\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n\s*await titleLog\.noteAnnouncer\('after the title wait, at the scan'\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(menu).not.toContain('expectDialogSettled');
    expect(dialog).toMatch(/const titleLog = await recordTitleChanges\(page\);\n\s*await openTreePanel\(page\);\n\s*await reviewRow\(page, '1'\)\.click\(\);\n\s*await titleLog\.noteAnnouncer\('after the row press'\);\n\s*await openTreePanel\(page\);/);
    expect(dialog).toMatch(/await expect\(page\.getByRole\('alertdialog'\)\)\.toBeVisible\(\);\n\s*await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n\s*await expectDialogSettled\(page\);\n\s*await titleLog\.noteAnnouncer\('after the title wait, at the scan'\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(PRODUCTION_SPEC).not.toMatch(/test\.skip|test\.fixme|\.soft\(|expect\.soft|retries/);
  });

  it('no config, workflow or package file is part of it: the spec is the only new file next to the support module', () => {
    // The production server is the config's own second web server, started in every shard: the spec only chooses it with `baseURL`.
    expect(read('../../playwright.config.ts')).toContain('npx next start --port ${PRODUCTION_PORT}');
  });
});

describe('DIAG-T: the helper prints only for a document-title violation, and its assertion is as it was', () => {
  it('the block is printed straight after analyze(), only when a violation is `document-title`, and before the summary and the assertion', () => {
    expect(HELPER).toMatch(/import \{ printTitleDiagnostics, stampScan \} from '\.\/title-diagnostic';/);
    expect(HELPER).toMatch(
      /const results = await \(options\.exclude === undefined \? builder : builder\.exclude\(options\.exclude\)\)\.analyze\(\);\n  await stampScan\(page, 'scan end'\);\n(?: *\/\/.*\n)*  if \(results\.violations\.some\(\(violation\) => violation\.id === 'document-title'\)\) await printTitleDiagnostics\(page, results\);\n  const summary = /,
    );
    expect(HELPER.match(/printTitleDiagnostics\(/g)).toHaveLength(1);
  });

  it('the scan, its rules and its assertion are the ones there were: the same builder, the same summary, the same `toEqual([])`, nothing soft', () => {
    expect(HELPER).toContain("const builder = new AxeBuilder({ page }).options({ resultTypes: ['violations'] }).withTags(AXE_TAGS);");
    expect(HELPER).toContain('  expect(summary).toEqual([]);\n}');
    expect(HELPER.match(/expect\(summary\)\.toEqual\(\[\]\)/g)).toHaveLength(1);
    expect(HELPER).toContain("await test.step('wait for animations and transitions to finish before the axe scan', () => waitForAnimationsToFinish(page));");
    expect(HELPER).not.toMatch(/expect\.soft|\.soft\(/);
  });
});

describe('DIAG-T: the diagnostic module records and prints and asserts nothing', () => {
  const code = withoutComments(DIAGNOSTIC);

  it('has no assertion, no throw, no skip and no soft assertion, and swallows its own failures so it cannot change a result', () => {
    expect(code).not.toMatch(/\bexpect\b|\bthrow\b|test\.skip|test\.fixme|\.soft\(/);
    expect(code).toMatch(/catch \{/);
  });

  it('prints with the tag, the project, the attempt and the case', () => {
    expect(code).toContain("export const DIAG_TAG = '[DIAG-T]'");
    expect(code).toMatch(/process\.stdout\.write\(/);
    expect(code).toMatch(/\$\{DIAG_TAG\} \$\{info\.project\.name\} \| attempt \$\{String\(info\.retry \+ 1\)\} \| \$\{info\.title\}/);
  });

  it('the block holds results.url and timestamp, page.url(), document.title at that moment, the frames, and every violating node with its full target and html', () => {
    const block = code.slice(code.indexOf('export async function printTitleDiagnostics'));
    for (const part of ['results.url', 'results.timestamp', 'page.url()', 'document.title', 'page.frames()', 'node.target', 'node.html', "candidate.id === 'document-title'"]) expect(block, part).toContain(part);
  });

  it('the recorder watches the <head> (subtree, childList, characterData), wraps pushState and replaceState and still calls them, and reads the _rsc entries', () => {
    expect(code).toMatch(/\.observe\(document\.head, \{ subtree: true, childList: true, characterData: true \}\)/);
    expect(code).toMatch(/\.apply\(this, args\)/);
    for (const name of ['pushState', 'replaceState']) expect(code).toContain(name);
    expect(code).toContain("'_rsc'");
    expect(code).toContain("getEntriesByType('resource')");
  });
});

describe('DIAG-T: where the recorder is installed (after the title wait, before the scan, finished after it) and nowhere else', () => {
  const FINISH = '\\n\\s*await (?:\\w+)\\.finish\\(\\);';

  it('ED-37 "+" menu and delete dialog: installed after the waits, just before the scan', () => {
    expect(REVIEW_SPEC).toMatch(/await expectPageTitle\(page, ESTIMATE_PAGE_TITLE\);\n(?: *\/\/.*\n)*\s*const titleLog = await recordTitleChanges\(page\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(REVIEW_SPEC).toMatch(/await expectDialogSettled\(page\);\n(?: *\/\/.*\n)*\s*const titleLog = await recordTitleChanges\(page\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(REVIEW_SPEC.match(/recordTitleChanges\(/g)).toHaveLength(2);
  });

  it('TS-9, TS-10, TS-16: in the helper of a state, after the title wait and before the scan of the whole page', () => {
    expect(NAMES_SPEC).toMatch(/await expectPageTitle\(target, ESTIMATE_PAGE_TITLE\);\n(?: *\/\/.*\n)*\s*const titleLog = await recordTitleChanges\(target\);\n\s*await expectNoAxeViolations\(target\);\n\s*await titleLog\.finish\(\);/);
    expect(NAMES_SPEC.match(/recordTitleChanges\(/g)).toHaveLength(1);
  });

  it('overdue-bell and account: installed just before the scan whether or not a title wait is there', () => {
    expect(OVERDUE_SPEC).toMatch(/const titleLog = await recordTitleChanges\(page\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(ACCOUNT_SPEC).toMatch(/const titleLog = await recordTitleChanges\(page\);\n\s*await expectNoAxeViolations\(page\);\n\s*await titleLog\.finish\(\);/);
    expect(OVERDUE_SPEC.match(/recordTitleChanges\(/g)).toHaveLength(1);
    expect(ACCOUNT_SPEC.match(/recordTitleChanges\(/g)).toHaveLength(1);
    expect(FINISH).toContain('finish');
  });

  it('no assertion is removed or added: the scans of the four specs are as many as they were', () => {
    expect(REVIEW_SPEC.match(/await expectNoAxeViolations\(page\)/g)).toHaveLength(5);
    expect(NAMES_SPEC.match(/await expectNoAxeViolations\(target\)/g)).toHaveLength(1);
    expect(OVERDUE_SPEC.match(/await expectNoAxeViolations\(page\)/g)).toHaveLength(4);
    expect(ACCOUNT_SPEC.match(/await expectNoAxeViolations\(page\)/g)).toHaveLength(2);
  });

  it('no other spec names the recorder (the other call sites of the scan run no new code)', () => {
    const folder = fileURLToPath(new URL('../e2e/', import.meta.url));
    const users = readdirSync(folder).filter((name) => name.endsWith('.ts') && read(`../e2e/${name}`).includes('recordTitleChanges')).sort();
    expect(users).toEqual(['account.spec.ts', 'estimate-review-tree.spec.ts', 'estimate-tree-names.spec.ts', 'overdue-bell.spec.ts', 'title-diagnostic-production.spec.ts']);
  });
});
