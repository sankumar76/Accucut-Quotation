import { test as base, type BrowserContext } from '@playwright/test';

/**
 * The `test` every E2E spec imports (QLT-01 of #1052, DEF-205 follow-up; DL-664). It is Playwright's `test` with one change: every browser context a test uses, the
 * one Playwright makes (`context`, `page`) and the ones the test makes itself (`browser.newContext`, `browser.newPage`), listens for `securitypolicyviolation` events
 * from before the page's own scripts run, and reports each one to the test process. Why: DEF-205's third layer is a Content Security Policy (`form-action 'none'`),
 * and a policy that blocks something the app does is a bug the page hides (the action simply does nothing). Only the sign-in specs looked for a violation; now every test does.
 *
 * A violation is recorded as `directive blocked-address @ document-address`, with each address cut to its origin and path (a query can carry a reset token).
 * PHASE 1 (this commit): the violations are printed, one line each, as `[CSP-violations] <project> <file>:<line> <title> | <entry>`; no test fails. The run is read first,
 * and the failing is added only after master has seen what already exists (DL-664).
 */

const REPORT_BINDING = '__reportCspViolation';

/** Cuts an address to its origin and path; anything that is not an address (`inline`, `eval`, `data`) is kept as it is. */
function withoutQuery(address: string): string {
  try {
    const parsed = new URL(address);
    return `${parsed.origin === 'null' ? parsed.protocol : parsed.origin}${parsed.pathname}`;
  } catch {
    return address;
  }
}

async function listenForViolations(context: BrowserContext, into: string[]): Promise<void> {
  await context.exposeFunction(REPORT_BINDING, (directive: string, blocked: string, document: string) => {
    into.push(`${directive} ${withoutQuery(blocked)} @ ${withoutQuery(document)}`);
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

export const test = base.extend({
  context: async ({ browser, context }, provide, testInfo) => {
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
  },
});

export { expect } from '@playwright/test';
