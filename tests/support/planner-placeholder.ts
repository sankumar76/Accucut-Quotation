import { readdirSync, readFileSync } from 'node:fs';

/**
 * The detection behind the deliberate red guard of security-and-quality review SQR-583-06 and delta-1 SQR-583-19 (DL-734, DL-735: the import, its confirm and its download are one release unit).
 *
 * The production composition wires a placeholder planner that answers every file the reader accepts with 501 `IMPORT_PLAN_NOT_BUILT`, while the "Import from Excel" button is live. Nothing reads a
 * draft state or a label, so a test is the mechanical guard: it fails for as long as the placeholder is in `src/`. It is pure, so that it is proved both ways in a unit test (a source with the placeholder
 * is found, a source with a stub planner is not) and applied to the real sources in a Playwright spec (`tests/e2e/customer-import-planner-guard.spec.ts`), which is red until the planner story lands.
 *
 * Two traces are looked for, because the first alone can be walked round by a re-export under another name (delta 1 did exactly that):
 *   - the placeholder's name `unplannedImport`, in code (a comment that names it is not a use of it);
 *   - the string `IMPORT_PLAN_NOT_BUILT`, anywhere in a source file, comments included: it is the one thing the placeholder cannot answer without.
 */

export const PLACEHOLDER_NAME = 'unplannedImport';
export const PLACEHOLDER_CODE = 'IMPORT_PLAN_NOT_BUILT';

export interface SourceFile {
  /** The path as the failure message prints it (forward slashes). */
  readonly path: string;
  readonly text: string;
}

/** The text with block comments and whole-line comments taken out, so that a comment that names the placeholder is not read as a use of it. */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** One line for each trace of the placeholder, as `path: why`. Empty when no file has a trace. */
export function placeholderTraces(files: ReadonlyArray<SourceFile>): string[] {
  const found: string[] = [];
  for (const file of files) {
    if (new RegExp(`\\b${PLACEHOLDER_NAME}\\b`).test(withoutComments(file.text))) found.push(`${file.path}: uses the placeholder planner \`${PLACEHOLDER_NAME}\``);
    if (file.text.includes(PLACEHOLDER_CODE)) found.push(`${file.path}: holds the string ${PLACEHOLDER_CODE}`);
  }
  return found.sort();
}

/** Every `.ts` and `.tsx` file under `directory`, read, with forward-slash paths that start with the directory's name. */
export function readSourceFiles(directory: string): SourceFile[] {
  return readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => /\.tsx?$/.test(path))
    .sort()
    .map((path) => ({ path: `${directory}/${path}`, text: readFileSync(`${directory}/${path}`, 'utf8') }));
}

/** The message of the guard when it fails: names SQR-583-06, the traces, and when to remove the guard. */
export function guardMessage(traces: ReadonlyArray<string>): string {
  return [
    'SQR-583-06: the 501 placeholder planner is still in src/, so the live "Import from Excel" button answers every readable file with IMPORT_PLAN_NOT_BUILT.',
    ...traces.map((trace) => `  - ${trace}`),
    'This guard is red on purpose. Remove when the planner story lands: it goes green by itself once the placeholder and the string are gone from src/, and then this spec and tests/support/planner-placeholder.ts are removed with it.',
  ].join('\n');
}
