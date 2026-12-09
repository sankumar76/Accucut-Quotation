import { test as base, expect, type BrowserContext } from '@playwright/test';

import { describeViolation, judgeViolations } from '../../support/csp-violation';

/**
 * The `test` every E2E spec imports (QLT-01 of #1052, DEF-205 follow-up; DL-664, DL-674). It is Playwright's `test` with one change: every browser context a test uses, the one
 * Playwright makes (`context`, `page`) and the ones the test makes itself (`browser.newContext`, `browser.newPage`), listens for `securitypolicyviolation` events from before the
 * page's own scripts run, and reports each one to the test process. Why: DEF-205's third layer is a Content Security Policy (`form-action 'none'`), and a policy that blocks something
 * the app does is a bug the page hides (the action simply does nothing). Only the sign-in specs looked for a violation; now every test does.
 *
 * Every violation is printed, one line each, as `[CSP-violations] <project> <file>:<line> <title> | <entry>`. A test FAILS if it recorded a violation of a directive it did not
 * expect. `expectCspViolations` (default: none) is the list of directives a CONTROL expects, set with `test.use` in a describe that holds only that control; a control that recorded
 * none of its expected directives also fails, so the three controls (security-headers, pre-hydration-submit case 6, canary-scan AC-4) prove on every run that the watch sees a violation.
 * A product page that records a violation is not given an expectation: it is a defect.
 *
 * Coverage gap: a context made any other way than `browser.newContext` / `browser.newPage`, and `request` contexts (they have no page), are not watched.
 */

const REPORT_BINDING = '__reportCspViolation';

async function listenForViolations(context: BrowserContext, into: string[]): Promise<void> {
  await context.exposeFunction(REPORT_BINDING, (directive: string, blocked: string, document: string) => {
    into.push(describeViolation(directive, blocked, document));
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

export const test = base.extend<{ expectCspViolations: ReadonlyArray<string> }>({
  expectCspViolations: [[], { option: true }],

  context: async ({ browser, context, expectCspViolations }, provide, testInfo) => {
    const violations: string[] = [];
    await listenForViolations(context, violations);

    // A test that builds its own context (a second user, a fresh address) is watched too, for as long as this test runs. A worker runs one test at a time.
    const original = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
      const made = await original(options);
      await listenForViolations(made, violations);
      return made;
    };
    try {
      await provide(context);
    } finally {
      browser.newContext = original;
      for (const entry of violations) {
        process.stdout.write(`[CSP-violations] ${testInfo.project.name} ${testInfo.file.split(/[\\/]/).pop() ?? ''}:${testInfo.line} ${testInfo.title} | ${entry}\n`);
      }
    }
    // After the `finally`, so a test that failed for its own reason reports that error and a passing one is judged here.
    expect(judgeViolations(violations, expectCspViolations), 'Content Security Policy violations').toEqual([]);
  },
});

export { expect } from '@playwright/test';
