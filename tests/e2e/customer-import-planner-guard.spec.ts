import { guardMessage, placeholderTraces, readSourceFiles } from '../support/planner-placeholder';

import { expect } from '@playwright/test';

import { test } from './support/test';

/**
 * A deliberate red guard (security-and-quality review SQR-583-06; delta-1 SQR-583-19; DL-734, DL-735: the import, its confirm and its download are one release unit).
 *
 * The production composition wires a placeholder planner that answers every file the reader accepts with 501 `IMPORT_PLAN_NOT_BUILT`, while "Import from Excel" is live. This spec FAILS for as long
 * as the placeholder, or the string `IMPORT_PLAN_NOT_BUILT`, is anywhere under `src/`, so no pull request that ships it can be green and nothing can be merged over it by mistake. It goes green by itself
 * when the planner story replaces the placeholder. Remove when the planner story lands (this file and `tests/support/planner-placeholder.ts`; the unit test of the logic goes with them).
 *
 * Why here and not in the unit stage: a failing unit test stops CI stage 6, so the audit, the build, the integration tests, the coverage and the JS budget (stages 7 to 11b) are skipped on every run.
 * In the E2E job the failure costs one test and leaves every other stage running.
 *
 * It reads files only: the test takes no `page` and no request and calls no server. (The E2E job starts its servers for every spec; this one does not use them.) It runs at one width, tagged `@one-width`,
 * because it reads no layout, and with no retry, because a retry of a read of files cannot change the answer. The detection is a pure function proved both ways in
 * `tests/unit/planner-placeholder-detection.test.ts`.
 *
 * What it depends on (SQR-583-24): (1) the working directory is the repository root, since it reads `src` by a relative path, as `canary-scan.spec.ts` reads `public`; Playwright runs from the root in CI and
 * locally; (2) it finds more than 200 files under `src/`, and fails with its own message if it finds fewer, so a read of the wrong place cannot pass for the right reason; (3) the shared `test` of
 * `./support/test`, which the lint rule QLT-01 (`tests/unit/e2e-test-import.test.ts`) requires of every spec. That `test` has three automatic fixtures that judge every test for Content Security Policy
 * violations. Here they see no page, so there is nothing of this test's own to report; the one thing they can still do is hand this test a violation that a `beforeAll` page of ANOTHER spec reported while no
 * test was running (`held from outside any test`, `tests/e2e/support/test.ts`), and that would fail this test under the title "Content Security Policy violations". It cannot be switched off here without
 * leaving the watched `test` (QLT-01) or changing the fixture, both of which are not this spec's to do. Such a failure is told apart from this guard's: it has a different assertion message and prints `held from
 * outside any test`; this guard's own failure always begins "SQR-583-06".
 */

test.describe.configure({ retries: 0 });

test('SQR-583-06: the placeholder planner (501 IMPORT_PLAN_NOT_BUILT) is not in src/ (red on purpose; remove when the planner story lands)', { tag: '@one-width' }, () => {
  const files = readSourceFiles('src');
  // A read that found nothing would pass for the wrong reason.
  expect(files.length, 'the guard read the sources of src/').toBeGreaterThan(200);
  const traces = placeholderTraces(files);
  expect(traces, guardMessage(traces)).toEqual([]);
});
