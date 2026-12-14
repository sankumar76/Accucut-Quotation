import { describe, expect, it } from 'vitest';

import { guardMessage, placeholderTraces, readSourceFiles } from '../support/planner-placeholder';

/**
 * The logic of the deliberate red guard (SQR-583-06, delta-1 SQR-583-19), proved both ways on made-up sources: a source with the placeholder is found, a source with a stub planner is not, and the
 * ways round the first check (a re-export under another name, a comment) behave as ruled. This test is green. The red application to the real sources of `src/` is the Playwright spec
 * `tests/e2e/customer-import-planner-guard.spec.ts`, which stays in the E2E job so that the unit stage of CI can go green and the stages after it run.
 */

const file = (path: string, text: string) => ({ path, text });

describe('placeholderTraces: what the guard fails on', () => {
  it('finds the placeholder wired as the planner', () => {
    const traces = placeholderTraces([file('src/server/composition.ts', 'createCustomerImportService({ builder, planner: unplannedImport, authSecret })')]);
    expect(traces).toEqual(['src/server/composition.ts: uses the placeholder planner `unplannedImport`']);
  });

  it('finds the string IMPORT_PLAN_NOT_BUILT wherever it stands, also where the name has been changed (a re-export under another name)', () => {
    const definition = file('src/server/services/customer-import-service.ts', "export const noPlanner = { plan: () => Promise.reject(new AppError('IMPORT_PLAN_NOT_BUILT', 501, 'x')) };");
    const reexport = file('src/server/composition.ts', "import { noPlanner as planner } from './services/customer-import-service';\ncreateCustomerImportService({ planner });");
    expect(placeholderTraces([definition, reexport])).toEqual(['src/server/services/customer-import-service.ts: holds the string IMPORT_PLAN_NOT_BUILT']);
  });

  it('finds the string also in a comment, since "anywhere under src/" is the ruling', () => {
    expect(placeholderTraces([file('src/a.ts', '// answers IMPORT_PLAN_NOT_BUILT until the planner lands')])).toHaveLength(1);
  });

  it('does not read a comment that only names the placeholder as a use of it', () => {
    expect(placeholderTraces([file('src/a.ts', '// the placeholder unplannedImport is gone\n/* unplannedImport */ const planner = realPlanner;')])).toEqual([]);
  });

  it('does not find a stub or a real planner', () => {
    expect(placeholderTraces([file('src/server/composition.ts', 'createCustomerImportService({ builder, planner: stubPlanner, authSecret })'), file('src/b.ts', 'const unplannedImportCount = 0;')])).toEqual([]);
  });

  it('lists each file once for each trace, sorted by path', () => {
    const both = "import { unplannedImport } from './x';\nconst code = 'IMPORT_PLAN_NOT_BUILT';";
    expect(placeholderTraces([file('src/z.ts', both), file('src/a.ts', both)])).toEqual([
      'src/a.ts: holds the string IMPORT_PLAN_NOT_BUILT',
      'src/a.ts: uses the placeholder planner `unplannedImport`',
      'src/z.ts: holds the string IMPORT_PLAN_NOT_BUILT',
      'src/z.ts: uses the placeholder planner `unplannedImport`',
    ]);
  });
});

describe('the message of the guard', () => {
  it('names SQR-583-06, the traces, and says when to remove the guard', () => {
    const message = guardMessage(['src/a.ts: holds the string IMPORT_PLAN_NOT_BUILT']);
    expect(message).toContain('SQR-583-06');
    expect(message).toContain('Remove when the planner story lands');
    expect(message).toContain('src/a.ts: holds the string IMPORT_PLAN_NOT_BUILT');
  });
});

describe('readSourceFiles: the guard reads the real sources, so it cannot pass by reading nothing', () => {
  it('finds the composition and the import service under src/, with their text', () => {
    const files = readSourceFiles('src');
    expect(files.length).toBeGreaterThan(200);
    const paths = files.map((one) => one.path);
    expect(paths).toContain('src/server/composition.ts');
    expect(paths).toContain('src/server/services/customer-import-service.ts');
    expect(files.find((one) => one.path === 'src/server/composition.ts')?.text).toContain('createCustomerImportService');
  });
});
