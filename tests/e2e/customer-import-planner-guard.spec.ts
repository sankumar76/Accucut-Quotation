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
 */

test.describe.configure({ retries: 0 });

test('SQR-583-06: the placeholder planner (501 IMPORT_PLAN_NOT_BUILT) is not in src/ (red on purpose; remove when the planner story lands)', { tag: '@one-width' }, () => {
  const files = readSourceFiles('src');
  // A read that found nothing would pass for the wrong reason.
  expect(files.length, 'the guard read the sources of src/').toBeGreaterThan(200);
  const traces = placeholderTraces(files);
  expect(traces, guardMessage(traces)).toEqual([]);
});
