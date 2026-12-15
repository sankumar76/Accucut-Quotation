import { createHash } from 'node:crypto';

import { expect } from 'vitest';

/**
 * The append-only record of the golden tests (ADR-023 12.2.2; SQR-583-67). A golden test keeps one SHA-256 of what the rules produce for its fixed input **for each version of the preview**. A rule change
 * alters the digest of the current version, and the only ways to make the test pass are to add a digest under a **new** version (which raises `CUSTOMER_IMPORT_PREVIEW_VERSION`, so a token made under the old
 * rules is refused as `Preview expired`). Editing the expectation alone cannot make the test green. **Not caught by any test:** changing a version's expectation and its digest in the same edit, because the check compares with the value it is given. Review catches that, and a released version's digest is never edited.
 */

/** The digest of a value, taken over its JSON text (keys in the order the code builds them, which the test fixes). */
export function digestOf(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/** The versions a record must name: every one from the first the golden test knew up to the current one, none missing. */
export function versionsFrom(first: number, current: number): number[] {
  return Array.from({ length: current - first + 1 }, (_, index) => first + index);
}

/** Checks the record is whole (one entry per version, first to current) and that the current version's entry is the digest of what the rules produce now. */
export function expectDigestFor(record: Readonly<Record<number, string>>, first: number, current: number, produced: unknown): void {
  expect(Object.keys(record).map(Number).sort((a, b) => a - b), 'one digest per version, none removed and none for a version that is not released').toEqual(versionsFrom(first, current));
  expect(digestOf(produced), `the rules now make a different result than version ${current} recorded: raise CUSTOMER_IMPORT_PREVIEW_VERSION and add its digest, never edit the old one`).toBe(record[current]);
}
