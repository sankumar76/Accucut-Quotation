import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { forbiddenStrings } from '../support/canary-masters';
import { nonEmpty } from '../support/security-loops';
import { seedFormulaTexts } from '../support/seed-formula-texts';

/**
 * STORY-08.01 AC-5 (NFR-002), the static half: a formula and a rate name must reach no Engineer, through a page, a route or a script. The live half is the response scan
 * (`engineer-refused-before-lookup.test.ts`, and `tests/e2e/canary-scan.spec.ts`, which also reads every script an Engineer's pages load). Two things are held here, from the source:
 *   1. The code that draws SCR-17 holds no formula text and no rate or operand name of its own. A formula reaches the browser only in the answer of a route that the Admin and the Lead
 *      alone can call, so no script of the portal, in any chunk, carries one: a chunk scan of an Engineer's pages could never find one that was not in a file.
 *   2. Nothing an Engineer can reach imports the Configuration feature, its client module, the read service or its schema file: the importers are listed, and a new one fails here until
 *      someone decides it is not an Engineer's.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function sourceFilesIn(directory: string): string[] {
  const path = join(ROOT, directory);
  return readdirSync(path).flatMap((name) => {
    const child = join(path, name);
    if (statSync(child).isDirectory()) return sourceFilesIn(relative(ROOT, child));
    return /\.(ts|tsx)$/.test(name) ? [relative(ROOT, child).split('\\').join('/')] : [];
  });
}

const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');

/** The code of SCR-17 that is sent to a browser or builds what is. */
const SCR_17_FILES: ReadonlyArray<string> = nonEmpty('files of the SCR-17 screen', [
  ...sourceFilesIn('src/components/features/config'),
  ...sourceFilesIn('src/lib/config'),
  ...sourceFilesIn('src/app/(portal)/config'),
]);

describe('the code of SCR-17 holds no formula and no rate name (AC-5)', () => {
  const secrets = forbiddenStrings(seedFormulaTexts()).filter((entry) => ['rate or operand name', 'formula marker', 'formula text'].includes(entry.reason));

  it('has names, markers and formulas to look for', () => {
    expect(secrets.length).toBeGreaterThan(40);
    expect(secrets.map((entry) => entry.text)).toEqual(expect.arrayContaining(['Cutting-Rate-per-Sec', '{{rate:', 'IF(Material-Specific-Gravity > 0, M - N, 0)']));
  });

  it.each(SCR_17_FILES)('%s holds none of them', (file) => {
    const source = read(file);
    expect(secrets.filter((entry) => source.includes(entry.text)).map((entry) => entry.text)).toEqual([]);
  });

  it('the control: the search does find one in a file that holds it', () => {
    const planted = `export const x = '${secrets.find((entry) => entry.reason === 'rate or operand name')?.text ?? ''}';`;
    expect(secrets.some((entry) => planted.includes(entry.text))).toBe(true);
  });
});

describe('only the Configuration routes, page and composition import the Configuration feature (AC-5)', () => {
  /** What an Engineer-reachable file must never import: the screen, the client module and the list helpers, the read service, and the schema file. */
  const RESTRICTED_SPECIFIERS = [
    'features/config/',
    'lib/config/',
    'services/config-read-service',
    'schemas/config',
  ];

  /** The files that may, and why. */
  const ALLOWED_IMPORTERS: ReadonlyArray<string> = [
    'src/app/(portal)/config/fields/error.tsx',
    'src/app/(portal)/config/fields/page.tsx',
    // STORY-08.02: the formula editor's page, three routes, screen and service. The page and the routes are the Admin's alone (the manifest), and the service is blocked for every Engineer view.
    'src/app/(portal)/config/fields/[id]/formula/page.tsx',
    'src/app/api/v1/config/current/route.ts',
    'src/app/api/v1/config/fields/route.ts',
    'src/app/api/v1/config/fields/[id]/formula/route.ts',
    'src/app/api/v1/config/formula-check/route.ts',
    'src/app/api/v1/config/sample-rows/route.ts',
    // STORY-08.03: the insert wizard's page, three routes (the insert is a `POST` in the file above), screen, service and schema. The page and the routes are the Admin's alone (the manifest), the service is blocked
    // for every Engineer view, and the schemas and the audit words name column labels and formulas the Admin typed.
    'src/app/(portal)/config/fields/new/page.tsx',
    'src/app/api/v1/config/fields/preview/route.ts',
    'src/app/api/v1/config/insert-options/route.ts',
    'src/components/features/config/insert-field-controls.tsx',
    'src/components/features/config/insert-field-input-fields.tsx',
    'src/components/features/config/insert-field-letters.tsx',
    'src/components/features/config/insert-field-outcome.ts',
    'src/components/features/config/insert-field-output-fields.tsx',
    'src/components/features/config/insert-field-screen.tsx',
    'src/components/features/config/insert-field-steps.tsx',
    // STORY-08.08: the wizard's words read the limits of a choice and of a new section (a file of constants, no formula, rate or figure).
    'src/components/features/config/insert-field-texts.ts',
    'src/components/features/config/insert-field-wizard.tsx',
    'src/components/features/config/use-insert-wizard.ts',
    'src/server/services/audit-events.ts',
    'src/server/services/config-structure-service.ts',
    'src/server/views/schemas/config-structure.ts',
    // STORY-08.04: the delete's two routes (the dialog's own files are listed below with the screen), the pure delete and its words and audit. The routes are the Admin's alone (the manifest); the answers name formulas.
    'src/app/api/v1/config/fields/[id]/route.ts',
    'src/app/api/v1/config/fields/[id]/references/route.ts',
    // The dialog's hooks (the dialog and its view import their siblings by relative path, so the scan sees only the two that import the restricted client modules).
    'src/components/features/config/use-delete-field.ts',
    'src/components/features/config/use-fields-delete.ts',
    // STORY-08.06: the checkpoints page, its two routes, the screen and the hooks that import the client module, and the service. The page and the routes are the Admin's alone (the manifest), the service is blocked for
    // every Engineer view, and the answers hold a checkpoint's name and a version number, never a snapshot or a formula.
    'src/app/(portal)/config/checkpoints/page.tsx',
    // STORY-10.07 AC-4: its route-level error page, which imports only the screen's title and its load-error title (words, no data), and is the Admin's alone as the page is.
    'src/app/(portal)/config/checkpoints/error.tsx',
    'src/app/api/v1/config/checkpoints/route.ts',
    'src/app/api/v1/config/checkpoints/[id]/revert/route.ts',
    'src/app/api/v1/config/checkpoints/[id]/revert-preview/route.ts',
    // CR-03 C3-7 (AQP-675): the delete of a checkpoint, the Admin's alone like the two above; it answers 204 with no body.
    'src/app/api/v1/config/checkpoints/[id]/route.ts',
    'src/components/features/config/checkpoints-screen.tsx',
    'src/components/features/config/checkpoints-table.tsx',
    'src/components/features/config/revert-dialog.tsx',
    'src/components/features/config/use-checkpoint-data.ts',
    'src/components/features/config/use-checkpoints-delete.ts',
    'src/components/features/config/use-checkpoints-revert.ts',
    // CR-03 C3-7: the delete dialog's hook imports the delete client module (names and a password in, nothing out).
    'src/components/features/config/use-delete-checkpoint.ts',
    'src/components/features/config/use-revert.ts',
    'src/components/features/config/use-save-checkpoint.ts',
    'src/server/services/config-checkpoint-service.ts',
    // CR-03 C3-8 (AQP-678): the Deleted checkpoints page and its error boundary, its two routes, the table, the Restore dialog and the hooks that import the client module, the repository and the service. The page and the
    // routes are the Admin's alone (the manifest), the repository and the service are on the Engineer import block list (`engineer-import-rule.test.ts`), and the answers hold a checkpoint's name, its numbers, two
    // times and two people's names, never a snapshot, a hash or a formula.
    'src/app/(portal)/config/checkpoints/deleted/error.tsx',
    'src/app/(portal)/config/checkpoints/deleted/page.tsx',
    'src/app/api/v1/config/checkpoints/deleted/[id]/restore/route.ts',
    'src/app/api/v1/config/checkpoints/deleted/[id]/route.ts',
    'src/app/api/v1/config/checkpoints/deleted/route.ts',
    'src/components/features/config/deleted-checkpoints-table.tsx',
    'src/components/features/config/restore-checkpoint-dialog.tsx',
    'src/components/features/config/use-checkpoint-purge.ts',
    'src/components/features/config/use-checkpoint-restore.ts',
    'src/components/features/config/use-deleted-checkpoints.ts',
    'src/components/features/config/use-purge.ts',
    'src/components/features/config/use-restore.ts',
    'src/server/repositories/deleted-checkpoint-repository.ts',
    'src/server/services/deleted-checkpoint-service.ts',
    'src/server/services/revert-row-changes.ts',
    'src/components/features/config/fields-screen.tsx',
    'src/components/features/config/fields-table.tsx',
    'src/components/features/config/formula-editor-screen.tsx',
    'src/components/features/config/formula-editor.tsx',
    'src/components/features/config/formula-preview.tsx',
    'src/components/features/config/suggestions.tsx',
    'src/components/features/config/use-formula-check.ts',
    'src/components/features/config/use-save-formula.ts',
    'src/server/composition.ts',
    // CR-03 (AQP-669, AQP-670, AQP-671): the server files that read the types of a checkpoint's master data and of the revert's plan (`lib/config/master-snapshot*`, `revert-plan*`, `checkpoint.ts`, and the words of a delete in `checkpoint-delete.ts`, AQP-675). The three repositories are blocked
    // for every Engineer view (`engineer-import-rule.test.ts`), and `problem.ts` carries the 422 `refusals` member as a type only: names and counts of what blocks a revert, never a rate, a price or a snapshot.
    'src/server/http/problem.ts',
    'src/server/repositories/config-checkpoint-repository.ts',
    'src/server/repositories/master-revert-repository.ts',
    'src/server/repositories/master-snapshot-repository.ts',
    // CR-03 (AQP-672): the revert preview reads the plan's types and keys (counts, names and IDs only; the answer's schema is a strict object with no value key). Both server files are blocked for every Engineer view.
    'src/server/repositories/revert-preview-repository.ts',
    'src/server/services/config-revert-preview-service.ts',
    'src/server/views/schemas/config-revert-preview.ts',
    // CR-03 (AQP-674): the revert dialog's body, refusals, words, check hook and the notice after a revert read the preview's and the revert's counts and names (types and a reader of the answer: no rate, price, formula or snapshot value has a key).
    'src/components/features/config/revert-body.tsx',
    'src/components/features/config/revert-refusals.tsx',
    'src/components/features/config/revert-result-notice.tsx',
    'src/components/features/config/revert-texts.ts',
    'src/components/features/config/revert-view.tsx',
    'src/components/features/config/use-revert-preview.ts',
    'src/server/services/config-edit-service.ts',
    'src/server/services/config-read-service.ts',
    // The barrel re-exports every schema file for tests and server code; an `engineer-*` view may not import it (`engineer-import-rule.test.ts`).
    'src/server/views/schemas/index.ts',
  ];

  const importers = sourceFilesIn('src').filter((file) => {
    const source = read(file);
    return RESTRICTED_SPECIFIERS.some((specifier) => new RegExp(`from\\s+['"][^'"]*${specifier}`).test(source));
  });

  it('lists exactly the files that are allowed to', () => {
    // Both sides are sorted: the order `readdirSync` gives differs between Windows and Linux (a `[id]` folder comes last on one and first on the other), and the rule is about the set.
    expect([...importers].sort()).toEqual(ALLOWED_IMPORTERS.filter((file) => importers.includes(file)).sort());
    expect(importers.filter((file) => !ALLOWED_IMPORTERS.includes(file))).toEqual([]);
  });

  it('the Engineer pages and the shared layout are not among them', () => {
    for (const file of ['src/app/(portal)/layout.tsx', 'src/app/(portal)/queue/page.tsx', 'src/app/(portal)/estimates/[code]/page.tsx', 'src/app/(portal)/page.tsx']) {
      expect(importers, file).not.toContain(file);
    }
  });
});
