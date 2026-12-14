import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * A deliberate red guard (security-and-quality review SQR-583-06; DL-734, DL-735: the import, its confirm and its download are one release unit). The production composition wires the placeholder planner
 * `unplannedImport`, which answers every file that the reader accepts with 501 `IMPORT_PLAN_NOT_BUILT`, while the "Import from Excel" button is live. Nothing in CI reads a draft state or a label, so this test is the
 * mechanical guard: it fails for as long as the placeholder is wired in `src/server/composition.ts`, and so no pull request that carries it can be green. It goes green by itself when the planner story replaces
 * the placeholder (and the `unplannedImport` name leaves the composition). Remove this file when the planner story lands.
 *
 * The detection is one small function of the source text, tested both ways below (the placeholder is found; a stub planner is not), and the guard applies it to the real file.
 */

/** Does this source wire the placeholder planner? Comments are not code, so a comment that names it does not count. */
export function wiresThePlaceholder(source: string): boolean {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return /\bunplannedImport\b/.test(code);
}

describe('the detection (the logic of the guard, tested both ways)', () => {
  it('finds the placeholder wired as the planner', () => {
    expect(wiresThePlaceholder("createCustomerImportService({ builder, planner: unplannedImport, authSecret })")).toBe(true);
    expect(wiresThePlaceholder("import { createCustomerImportService, unplannedImport } from './customer-import-service';")).toBe(true);
  });

  it('does not find it when a stub planner is wired, or when only a comment names it', () => {
    expect(wiresThePlaceholder("createCustomerImportService({ builder, planner: stubPlanner, authSecret })")).toBe(false);
    expect(wiresThePlaceholder("// the placeholder unplannedImport is gone\n/* unplannedImport */ const planner = realPlanner;")).toBe(false);
  });
});

describe('SQR-583-06: the placeholder planner is not in the production composition', () => {
  it('src/server/composition.ts wires a real planner (remove this guard when the planner story lands)', () => {
    const source = readFileSync(join(__dirname, '../../src/server/composition.ts'), 'utf8');
    expect(
      wiresThePlaceholder(source),
      'SQR-583-06: src/server/composition.ts wires the 501 placeholder planner `unplannedImport`, so the live "Import from Excel" button answers every readable file with IMPORT_PLAN_NOT_BUILT. Remove when the planner story lands: this guard goes green by itself once the placeholder is replaced, and this file is then removed.',
    ).toBe(false);
  });
});
