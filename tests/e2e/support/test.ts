import { test as base, expect, type BrowserContext, type TestInfo } from '@playwright/test';

import { describeViolation, flushReports, judgeViolations, ViolationLog, ViolationSink } from '../../support/csp-violation';

/**
 * The `test` every E2E spec imports (QLT-01 of #1052, DEF-205 follow-up; DL-664, DL-674, DL-701; QLT-1085-01 of #1086). It is Playwright's `test` with one change: EVERY browser context the
 * worker makes, whoever makes it (the one Playwright makes for a test, `browser.newContext`, `browser.newPage`, in a test or in a `beforeAll`), listens for `securitypolicyviolation` events
 * from before the page's own scripts run, and reports each one to the test process. Why: DEF-205's third layer is a Content Security Policy (`form-action 'none'`), and a policy that blocks
 * something the app does is a bug the page hides (the action simply does nothing). Only the sign-in specs looked for a violation; now every test does.
 *
 * How: a worker-scoped `auto` fixture (`_cspWorker`) wraps `browser.newContext` once for the worker, so no test has to ask for anything, and `browser.newPage` (which calls it) is covered too.
 * A test-scoped `auto` fixture (`_cspJudgement`) judges every test, whether or not the test names a fixture.
 *
 * Every violation is printed, one line each, as `[CSP-violations] <project> <file>:<line> <title> | <entry>`. A test FAILS if it recorded a violation of a directive it did not
 * expect. `expectCspViolations` (default: none) is the list of directives a CONTROL expects, set with `test.use` in a describe that holds only that control; a control that recorded
 * none of its expected directives also fails, so the controls (security-headers, pre-hydration-submit case 6, canary-scan AC-4) prove on every run that the watch sees a violation.
 * A product page that records a violation is not given an expectation: it is a defect.
 *
 * Which test a report is counted against: a context made while a test runs belongs to that test, and only that test's record takes its reports. A context made in a `beforeAll` belongs to the
 * group: its reports count against the test that is running. A report that arrives while NO test is running (a `beforeAll` page that loads before the first test, or one still reporting after the
 * last test of a group) is HELD and handed to the NEXT test of the worker, MARKED as held. That test fails and its failure names the entry as held from outside any test (it may not be that test's own); the entry is printed with the same mark, and it never counts towards a directive the test expects, so it cannot make a control pass. Held at the end of the worker, it is printed and fails nothing.
 *
 * Reports are asynchronous (the browser queues the event, then it travels binding, DevTools connection, test process). Before the verdict, and before a test starts, a no-op round trip is
 * evaluated in every open page of the watched contexts (`flushReports`), so a report that the page already sent has arrived by then. That narrows the window; it is NOT proved to close it (the
 * event is a queued task, and the browser does not promise its order against the timer the round trip uses). So a report of a context of the test that arrives after the verdict is printed,
 * marked `late, after the verdict`, and NEVER fails a test: a missed report is possible, a flaky verdict is not.
 *
 * Coverage gap: a context made any other way than `browser.newContext` / `browser.newPage` (a second browser, `browserType.launch`), `request` contexts (no page), and a page that the sweep
 * suite (`tests/e2e-sweep`, its own config) drives. A test that takes no fixture and drives a page made in a `beforeAll` IS watched (QLT-1085-01, 75 of 856 tests in 24 specs at the review of #1085).
 */

const REPORT_BINDING = '__reportCspViolation';

async function listenForViolations(context: BrowserContext, report: (entry: string) => void): Promise<void> {
  await context.exposeFunction(REPORT_BINDING, (directive: string, blocked: string, document: string) => {
    report(describeViolation(directive, blocked, document));
  });
  await context.addInitScript(
    ({ binding }) => {
      document.addEventListener(
        'securitypolicyviolation',
        (event) => {
          const report: unknown = Reflect.get(window, binding);
          if (typeof report === 'function') void report(event.violatedDirective, event.blockedURI, event.documentURI);
        },
        true,
      );
    },
    { binding: REPORT_BINDING },
  );
}

/** One line of the run's log. */
function printViolation(testInfo: TestInfo, entry: string): void {
  process.stdout.write(`[CSP-violations] ${testInfo.project.name} ${testInfo.file.split(/[\\/]/).pop() ?? ''}:${testInfo.line} ${testInfo.title} | ${entry}\n`);
}

/** What a worker keeps: where the reports go, and the contexts that are open (a page of a `beforeAll` outlives the test that started it). */
type WorkerWatch = { sink: ViolationSink; open: Set<BrowserContext> };

/** A page's no-op round trip: its reply comes back after every binding call the page made before it. */
const ROUND_TRIP = (): Promise<void> => new Promise<void>((done) => setTimeout(done, 0));

/** Waits until what every open page of the watched contexts has already sent has arrived. */
async function flushOpenPages(open: ReadonlySet<BrowserContext>, also?: BrowserContext): Promise<void> {
  const pages = [...(also === undefined ? [] : [also]), ...open].flatMap((watched) => watched.pages());
  await flushReports(pages.map((page) => () => page.evaluate(ROUND_TRIP)));
}

export const test = base.extend<{ expectCspViolations: ReadonlyArray<string>; _cspTest: ViolationLog; _cspJudgement: void }, { _cspWorker: WorkerWatch }>({
  expectCspViolations: [[], { option: true }],

  // Wraps `browser.newContext` for the whole worker: the context of every test, of every `beforeAll`, and `browser.newPage`, which calls it. The `browser` is the worker's own, shared by its tests.
  _cspWorker: [
    async ({ browser }, provide) => {
      const watch: WorkerWatch = { sink: new ViolationSink(), open: new Set() };
      const original = browser.newContext.bind(browser);
      browser.newContext = async (options) => {
        const made = await original(options);
        await listenForViolations(made, watch.sink.reporter());
        watch.open.add(made);
        made.once('close', () => watch.open.delete(made));
        return made;
      };
      try {
        await provide(watch);
      } finally {
        browser.newContext = original;
        for (const entry of watch.sink.takeHeld()) process.stdout.write(`[CSP-violations] worker | outside a test, no test left to judge it: ${entry}\n`);
      }
    },
    { scope: 'worker', auto: true },
  ],

  // `auto: true`: set up first for every test, before any fixture the test names, so the context Playwright makes for it belongs to it. What a `beforeAll` page reported meanwhile arrives first.
  _cspTest: [
    async ({ _cspWorker }, provide, testInfo) => {
      await flushOpenPages(_cspWorker.open);
      await provide(_cspWorker.sink.begin((entry) => printViolation(testInfo, `late, after the verdict: ${entry}`)));
    },
    { auto: true },
  ],

  // `auto: true`: runs for every test. It depends on `context`, so it is torn down before Playwright closes the context, while its pages are still open.
  // The code after `provide` runs whether the test passed or failed; a test that failed for its own reason shows that error and this one.
  _cspJudgement: [
    async ({ _cspTest, context, _cspWorker, expectCspViolations }, provide, testInfo) => {
      await provide();
      await flushOpenPages(_cspWorker.open, context);
      const violations = _cspTest.close();
      const held = _cspTest.held();
      _cspWorker.sink.end();
      for (const entry of held) printViolation(testInfo, `held from outside any test: ${entry}`);
      for (const entry of violations) printViolation(testInfo, entry);
      expect(judgeViolations(violations, expectCspViolations, held), 'Content Security Policy violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
