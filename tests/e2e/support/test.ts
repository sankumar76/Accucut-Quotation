import { test as base, expect, type BrowserContext } from '@playwright/test';

/**
 * The `test` every E2E spec imports (QLT-01 of #1052, DEF-205 follow-up; DL-664). It is Playwright's `test` with one change: every browser context a test uses, the
 * one Playwright makes (`context`, `page`) and the ones the test makes itself (`browser.newContext`, `browser.newPage`), listens for `securitypolicyviolation` events
 * from before the page's own scripts run, and reports each one to the test process. Why: DEF-205's third layer is a Content Security Policy (`form-action 'none'`),
 * and a policy that blocks something the app does is a bug the page hides (the action simply does nothing). Only the sign-in specs looked for a violation; now every test does.
 *
 * A violation is recorded as `directive blocked-address @ document-address`, with each address cut to its origin and path (a query can carry a reset token).
 * Every violation is printed, one line each, as `[CSP-violations] <project> <file>:<line> <title> | <entry>`, and a test that recorded one FAILS unless it said it expects them with
 * `allowCspViolations(reason)` (the controls that plant a violation, or press a form on purpose to see `form-action` stop it). The first run, read by master, found only those controls (DL-664, DL-674).
 */

const REPORT_BINDING = '__reportCspViolation';
const EXPECTED = 'expects-csp-violations';

/** Called inside a test that causes a violation on purpose: its violations are printed as before but do not fail it. The reason stays in the report. */
export function allowCspViolations(reason: string): void {
  base.info().annotations.push({ type: EXPECTED, description: reason });
}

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
    // Outside the `finally`, so a failing test reports its own error and a passing one is failed here.
    if (!testInfo.annotations.some((annotation) => annotation.type === EXPECTED)) {
      expect(violations, 'the page reported Content Security Policy violations; a test that causes one on purpose says so with allowCspViolations(reason)').toEqual([]);
    }
  },
});

export { expect } from '@playwright/test';
