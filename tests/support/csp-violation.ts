/**
 * What the E2E watch for Content Security Policy violations (`tests/e2e/support/test.ts`, QLT-01 of #1052, DL-664, DL-674) does with one violation, kept out of the Playwright file so a unit test can read it.
 * A violation is written `directive blocked-address @ document-address`, with each address cut to its origin and path: a query or a fragment can carry a reset token.
 */

/** Cuts an address to its origin and path. A word that is not an address (`inline`, `eval`) is kept as it is. An address with no origin (`data:`, `about:`) is cut to its scheme, because its path is its content. */
export function withoutQuery(address: string): string {
  try {
    const parsed = new URL(address);
    return parsed.origin === 'null' ? parsed.protocol : `${parsed.origin}${parsed.pathname}`;
  } catch {
    return address;
  }
}

/** One violation as it is recorded and printed. */
export function describeViolation(directive: string, blocked: string, document: string): string {
  return `${directive} ${withoutQuery(blocked)} @ ${withoutQuery(document)}`;
}

/** The directive a recorded violation names: its first word. */
export function directiveOf(entry: string): string {
  return entry.split(' ')[0] ?? '';
}

/**
 * Judges a test's violations against the directives it said it expects (`expectCspViolations`; none by default). Returns what is wrong, one sentence each, or an empty list:
 * a violation of a directive the test did not expect, and an expected directive that was never reported (a control that sees nothing proves nothing).
 */
export function judgeViolations(recorded: ReadonlyArray<string>, expected: ReadonlyArray<string>): string[] {
  const problems: string[] = [];
  const unexpected = recorded.filter((entry) => !expected.includes(directiveOf(entry)));
  if (unexpected.length > 0) problems.push(`the page reported Content Security Policy violations the test did not expect: ${unexpected.join('; ')}`);
  const seen = new Set(recorded.map(directiveOf));
  const missing = expected.filter((directive) => !seen.has(directive));
  if (missing.length > 0) problems.push(`the test expected a violation of ${missing.join(', ')} and none was reported, so the policy or the watch is not doing its work`);
  return problems;
}
