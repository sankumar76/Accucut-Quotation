import { test as base, expect, type BrowserContext, type TestInfo } from '@playwright/test';

import { describeViolation, flushReports, judgeViolations, ViolationLog } from '../../support/csp-violation';

/**
 * The `test` every E2E spec imports (QLT-01 of #1052, DEF-205 follow-up; DL-664, DL-674, DL-701). It is Playwright's `test` with one change: the browser context a test uses
 * (`context`, `page`) and the ones the test makes itself during the test (`browser.newContext`, `browser.newPage`) listen for `securitypolicyviolation` events from before the
 * page's own scripts run, and report each one to the test process. Why: DEF-205's third layer is a Content Security Policy (`form-action 'none'`), and a policy that blocks something
 * the app does is a bug the page hides (the action simply does nothing). Only the sign-in specs looked for a violation; now every test does.
 *
 * Every violation is printed, one line each, as `[CSP-violations] <project> <file>:<line> <title> | <entry>`. A test FAILS if it recorded a violation of a directive it did not
 * expect. `expectCspViolations` (default: none) is the list of directives a CONTROL expects, set with `test.use` in a describe that holds only that control; a control that recorded
 * none of its expected directives also fails, so the three controls (security-headers, pre-hydration-submit case 6, canary-scan AC-4) prove on every run that the watch sees a violation.
 * A product page that records a violation is not given an expectation: it is a defect.
 *
 * The judgement is an `auto: true` fixture, so it runs for EVERY test, whether or not the test names a fixture: the context Playwright makes is made for every test, and watched.
 *
 * Reports are asynchronous (the browser queues the event, then it travels binding, DevTools connection, test process). Before the judgement, a no-op round trip is evaluated in every
 * open page of the watched contexts (`flushReports`), so a report that the page already sent has arrived by then. That narrows the window; it is NOT proved to close it (the event is
 * a queued task, and the browser does not promise its order against the timer the round trip uses). So a report that still arrives after the judgement is printed, marked
 * `late, after the verdict`, and NEVER fails the test: a missed report is possible, a flaky verdict is not.
 *
 * Coverage gap (#1086): the watch lives in the test's own scope. NOT watched: a context or page built in `beforeAll` or `afterAll` (no test-scoped fixture exists yet), so a test that
 * drives a page made there is unwatched; a context made any other way than `browser.newContext` / `browser.newPage`; and `request` contexts (no page). At the time of review (#1085, head
 * `71cae6f7`), 75 of 856 tests in 24 specs asked for neither `context` nor `page` (67 of them drive a page built in `beforeAll`), and 47 `beforeAll` hooks build contexts. #1086 holds the fix.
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

/** What one test has recorded: its violations, and the contexts the test made itself (the one Playwright makes is `context`). */
type Watch = { log: ViolationLog; made: BrowserContext[] };

/** A page's no-op round trip: its reply comes back after every binding call the page made before it. */
const ROUND_TRIP = (): Promise<void> => new Promise<void>((done) => setTimeout(done, 0));

export const test = base.extend<{ expectCspViolations: ReadonlyArray<string>; _cspWatch: Watch; _cspJudgement: void }>({
  expectCspViolations: [[], { option: true }],

  // The record of one test. A report after the verdict is printed at once, marked late, and does not count.
  _cspWatch: async ({}, provide, testInfo) => {
    await provide({ log: new ViolationLog((entry) => printViolation(testInfo, `late, after the verdict: ${entry}`)), made: [] });
  },

  // Watches the context Playwright makes, and the ones the test makes with `browser.newContext` / `newPage` for as long as the test runs. A worker runs one test at a time.
  context: async ({ browser, context, _cspWatch }, provide) => {
    await listenForViolations(context, (entry) => _cspWatch.log.record(entry));
    const original = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
      const made = await original(options);
      await listenForViolations(made, (entry) => _cspWatch.log.record(entry));
      _cspWatch.made.push(made);
      return made;
    };
    try {
      await provide(context);
    } finally {
      browser.newContext = original;
    }
  },

  // `auto: true`: runs for every test. It depends on `context`, so it is set up after the listener is in place and torn down before the context is closed, while its pages are still open.
  // The code after `provide` runs whether the test passed or failed; a test that failed for its own reason shows that error and this one.
  _cspJudgement: [
    async ({ context, _cspWatch, expectCspViolations }, provide, testInfo) => {
      await provide();
      const pages = [context, ..._cspWatch.made].flatMap((watched) => watched.pages());
      await flushReports(pages.map((page) => () => page.evaluate(ROUND_TRIP)));
      const violations = _cspWatch.log.close();
      for (const entry of violations) printViolation(testInfo, entry);
      expect(judgeViolations(violations, expectCspViolations), 'Content Security Policy violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
