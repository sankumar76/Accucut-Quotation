import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * STORY-06.02 AC-5 and AC-7 (NFR-002; architecture sections 4.8 and 10): what keeps the review's figures where they belong, written as scans of the source tree so a later change that
 * goes around a rule fails here and not in review.
 *   - **Every read of a calculated figure goes through `lib/estimate/figure-state.ts`.** The two methods that read a record's figures are called by one file, and it imports the figure state and
 *     reads through `readFiguresWhenCurrent`; the Prisma accessors of the two tables are used by one file.
 *   - **No review code reaches the Engineer.** The folder of the review has no client component (so none is sent to a browser as code), and nothing outside the review imports it but the review page, which
 *     `page.tsx` loads with a dynamic `import()`; the page file imports no review code, no review service and no costs schema.
 * Every scan has a control that plants a fault in a copy of the text and sees it found.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(ROOT, 'src');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (path.includes(`${join('src', 'generated')}`)) return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const ALL = sourceFiles(SRC).map((path) => ({ path: relative(ROOT, path).replaceAll('\\', '/'), text: readFileSync(path, 'utf8') }));
const pathsMatching = (files: ReadonlyArray<{ path: string; text: string }>, pattern: RegExp): string[] => files.filter((file) => pattern.test(file.text)).map((file) => file.path);

const READ_OF_FIGURES = /\b(findReviewFigures|findCalculation|findRowWorking|findExportFigures)\b/;
const PRISMA_ACCESS = /\.(calculation|calculationRow)\./;
const REPOSITORY = 'src/server/repositories/calculation-repository.ts';
const REVIEW_SERVICE = 'src/server/services/estimate-review-service.ts';
const COST_DETAILS_SERVICE = 'src/server/services/cost-details-service.ts';
const EXPORT_SERVICE = 'src/server/services/export-service.ts';
/** STORY-08.02: the formula editor's sample rows, Admin only (ADR-008). */
const CONFIG_EDIT_SERVICE = 'src/server/services/config-edit-service.ts';

describe('AC-7: every read of a figure goes through figure-state', () => {
  it('only the calculation repository names the Prisma accessors of calculations and calculation_rows', () => {
    expect(pathsMatching(ALL, PRISMA_ACCESS)).toEqual([REPOSITORY]);
  });

  it('only the repository (which defines them), the review service, the cost details service, the export service and the formula editor service name a method that reads a record\'s figures', () => {
    expect(pathsMatching(ALL, READ_OF_FIGURES).sort()).toEqual([REPOSITORY, REVIEW_SERVICE, COST_DETAILS_SERVICE, EXPORT_SERVICE, CONFIG_EDIT_SERVICE].sort());
  });

  it('STORY-07.02: nothing under src/server/export reads a calculation or its rows, and the export service reads them only through readFiguresWhenCurrent, in one place', () => {
    // The file is built from the plain model: no file of the export folder names the tables, their repository or a method that reads figures or their state.
    const exportFolder = ALL.filter((file) => file.path.startsWith('src/server/export/'));
    expect(exportFolder.length).toBeGreaterThanOrEqual(7);
    expect(pathsMatching(exportFolder, /calculation-repository|calculationRow|calculation_rows|\bfindExportFigures\b|\bfindFigureBasis\b/)).toEqual([]);
    const service = ALL.find((file) => file.path === EXPORT_SERVICE)?.text ?? '';
    expect(service).toMatch(/from '\.\.\/\.\.\/lib\/estimate\/figure-state'/);
    expect(service).toMatch(/readFiguresWhenCurrent\(\s*state,\s*\(\) => calculations\.findExportFigures\(/);
    expect(service.match(/findExportFigures\(/g)).toHaveLength(1);
  });

  it('the formula editor (STORY-08.02) reads the record of a sample estimate in one place, only through readFiguresWhenCurrent, after the figure state said `current`', () => {
    const service = ALL.find((file) => file.path === CONFIG_EDIT_SERVICE)?.text ?? '';
    expect(service).toMatch(/from '\.\.\/\.\.\/lib\/estimate\/figure-state'/);
    expect(service).toMatch(/readFiguresWhenCurrent\(\s*state,\s*\(\) => calculations\.findCalculation\(/);
    expect(service.match(/findCalculation\(/g)).toHaveLength(1);
  });

  it('the cost details service (STORY-06.03) imports the figure state and reads the working of a row only through readFiguresWhenCurrent, in one place', () => {
    const service = ALL.find((file) => file.path === COST_DETAILS_SERVICE)?.text ?? '';
    expect(service).toMatch(/from '\.\.\/\.\.\/lib\/estimate\/figure-state'/);
    expect(service).toMatch(/readFiguresWhenCurrent\(\s*state,\s*\(\) => calculations\.findRowWorking\(/);
    expect(service.match(/findRowWorking\(/g)).toHaveLength(1);
  });

  it('the review service imports the figure state and reads the record only through readFiguresWhenCurrent', () => {
    const service = ALL.find((file) => file.path === REVIEW_SERVICE)?.text ?? '';
    expect(service).toMatch(/from '\.\.\/\.\.\/lib\/estimate\/figure-state'/);
    expect(service).toMatch(/readFiguresWhenCurrent\(\s*state,\s*\(\) => calculations\.findReviewFigures\(/);
    // The one call of the read is the one inside the wrapper.
    expect(service.match(/findReviewFigures\(/g)).toHaveLength(1);
  });

  it('STORY-06.10 AC-6, STORY-07.06 AC-4 (NFR-002): the stored warnings of a calculation leave the repository by the reads of the figures, so only the review service and the export service (both for the Lead and the Admin) hold them; the name of who went ahead is named by no one else', () => {
    // `warnings` and `madeByName` are members of what `findReviewFigures` returns: the repository defines them and the review service passes them into the costs view, behind the Lead's and the Admin's roles.
    // STORY-07.06 AC-4 adds the export service, which passes them into SCR-10's summary behind the same two roles (the file never holds them: `export-service.test.ts` A-24).
    expect(pathsMatching(ALL, /\bmadeByName\b/).sort()).toEqual([REPOSITORY, REVIEW_SERVICE, EXPORT_SERVICE].sort());
    expect(pathsMatching(ALL, /\bfigures\.warnings\b/).sort()).toEqual([REVIEW_SERVICE, EXPORT_SERVICE].sort());
    // No Engineer route, page or component imports the review service or the costs view that carries the list.
    const engineerReachable = ALL.filter((file) => /^src\/app\/api\/v1\/estimates\/\[id\]\/(calculate|nodes)|^src\/components\/features\/estimate-workspace\//.test(file.path));
    expect(engineerReachable.length).toBeGreaterThan(10);
    expect(pathsMatching(engineerReachable, /estimate-review-service|getEstimateReviewService|schemas\/costs/)).toEqual([]);
  });

  it('control: a file that reads the figures with no figure-state is found by the scan', () => {
    const planted = [...ALL, { path: 'src/app/planted.tsx', text: 'const x = await calculations.findReviewFigures(id);' }];
    expect(pathsMatching(planted, READ_OF_FIGURES)).toContain('src/app/planted.tsx');
    expect(pathsMatching([{ path: 'src/server/planted.ts', text: 'db.calculationRow.findMany()' }], PRISMA_ACCESS)).toEqual(['src/server/planted.ts']);
  });
});

describe('AC-5: no review code reaches the Engineer', () => {
  const REVIEW_FOLDER = 'src/components/features/estimate-review/';
  const REVIEW_PAGE = 'src/app/(portal)/estimates/[code]/review-page.tsx';
  const RECALCULATE_BUTTON = 'src/components/features/estimate-recalculate/recalculate-button.tsx';
  const RECALCULATE_DIALOG = 'src/components/features/estimate-recalculate/recalculate-warning-dialog.tsx';
  const APPROVE_FOLDER = 'src/components/features/estimate-approve/';
  const APPROVE_BUTTON = `${APPROVE_FOLDER}approve-button.tsx`;
  const UNLOCK_FOLDER = 'src/components/features/estimate-unlock/';
  const UNLOCK_BUTTON = `${UNLOCK_FOLDER}unlock-button.tsx`;
  const QUOTE_FOLDER = 'src/components/features/estimate-quote/';
  const QUOTE_BUTTON = `${QUOTE_FOLDER}mark-quoted-button.tsx`;
  const IGNORE_FOLDER = 'src/components/features/estimate-ignore/';
  const IGNORE_BUTTON = `${IGNORE_FOLDER}ignore-button.tsx`;
  const RESTORE_BUTTON = `${IGNORE_FOLDER}restore-button.tsx`;
  const CANCEL_FOLDER = 'src/components/features/estimate-cancel/';
  const CANCEL_BUTTON = `${CANCEL_FOLDER}cancel-button.tsx`;
  const REMOVE_FOLDER = 'src/components/features/estimate-remove-price/';
  const REMOVE_BUTTON = `${REMOVE_FOLDER}remove-button.tsx`;
  const CUSTOMER_FOLDER = 'src/components/features/estimate-customer/';
  const CUSTOMER_BUTTON = `${CUSTOMER_FOLDER}change-customer-button.tsx`;
  // The Lead's view of one row's inputs (AQP-488, DEF-131 Stage 1) is the Engineer's own `PartForm`, drawn by the review: only what a server can send goes in: ids and texts, no function and no figure (its rows are mapped
  // down to where each sits, its number, its kind and its name; the row's title and figure line are server markup above it).
  const INPUTS_FORM = 'src/components/features/estimate-workspace/part-form.tsx';
  // A Lead or an Admin corrects the inputs of a Draft or a Prepared estimate (DEF-131 stage 2): the review draws `ReviewForm`, the same `PartForm` with the autosave, the leave guard and the one page read; the page hands it
  // the same plain props, and the functions it adds are its own.
  const REVIEW_FORM = 'src/components/features/estimate-workspace/review-form.tsx';
  // The Lead's and the Admin's parts tree and inputs block of a Draft or a Prepared estimate (DEF-131 stage 2T, UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7 (c)) is one client island in a folder of its own, drawn by
  // the review alone: the page chooses it only where `treeActionsOffered` says so, and it takes the rows of the costs view as props (its tree, its buttons and its form are the Engineer's own code).
  const TREE_EDITOR_FOLDER = 'src/components/features/estimate-review-edit/';
  const TREE_EDITOR = `${TREE_EDITOR_FOLDER}review-tree-editor.tsx`;
  // ... and it is fetched after the page is up by a thin client shell, the one file of the folder the review imports: a bare import() behind a type-only import, so none of the island is in the scripts the page names.
  const TREE_SHELL = `${TREE_EDITOR_FOLDER}review-edit-shell.tsx`;
  // DEF-174 slice 3b: the tree of an estimate that cannot be edited is a second chunk the same shell fetches, and both draw in the Engineer's column (width, tablet button, phone drawer) through one small client wrapper.
  const TREE_LOCKED = `${TREE_EDITOR_FOLDER}review-tree-locked.tsx`;
  const TREE_COLUMN = `${TREE_EDITOR_FOLDER}review-tree-column.tsx`;
  const TREE_BUTTON_STAND_IN = `${TREE_EDITOR_FOLDER}tree-button-stand-in.tsx`;
  // SCR-06's head draws Copy path with `FolderPath` (`copyOnly`, AQP-452), the shared client button the queue and SCR-05 already carry: it is in the route's chunks already and holds no figure.
  const FOLDER_PATH_BUTTON = 'src/components/shared/folder-path.tsx';
  const PAGE = 'src/app/(portal)/estimates/[code]/page.tsx';
  const reviewFiles = ALL.filter((file) => file.path.startsWith(REVIEW_FOLDER));

  it('the review folder exists and none of its files is a client component, so none is ever sent to a browser as code', () => {
    expect(reviewFiles.length).toBeGreaterThanOrEqual(6);
    expect(reviewFiles.filter((file) => /^\s*['"]use client['"]/m.test(file.text)).map((file) => file.path)).toEqual([]);
    expect(reviewFiles.filter((file) => /\buse(State|Effect|Ref|Memo|Callback|Reducer|Transition)\b|\bnext\/dynamic\b|React\.lazy/.test(file.text)).map((file) => file.path)).toEqual([]);
  });

  it('the review folder imports no shared client component but the Recalculate button, the Approve button, the Unlock button and the Cancel approval button (a `use client` file would carry its chunk to the page, so each is accounted for: STORY-06.04, STORY-06.06, STORY-06.08, STORY-06.12, ADR-016)', () => {
    const clientFiles = new Set(ALL.filter((file) => /^\s*['"]use client['"]/m.test(file.text)).map((file) => file.path));
    // The three exceptions, named: the Calculate / Recalculate button, the Approve and lock button and the Unlock button. Each is imported by the action bar alone and loads its request code (or its dialog) only when first pressed (the next tests).
    clientFiles.delete(RECALCULATE_BUTTON);
    clientFiles.delete(APPROVE_BUTTON);
    clientFiles.delete(UNLOCK_BUTTON);
    clientFiles.delete(CANCEL_BUTTON);
    clientFiles.delete(QUOTE_BUTTON);
    clientFiles.delete(IGNORE_BUTTON);
    clientFiles.delete(RESTORE_BUTTON);
    clientFiles.delete(REMOVE_BUTTON);
    clientFiles.delete(CUSTOMER_BUTTON);
    clientFiles.delete(INPUTS_FORM);
    clientFiles.delete(REVIEW_FORM);
    clientFiles.delete(TREE_EDITOR);
    clientFiles.delete(TREE_SHELL);
    // The first paint's stand-in for the "Parts tree" button (DEF-174 slice 3b, DEF-176): a few lines, in the first load, so the order of focus is the same before and after the column's code arrives.
    clientFiles.delete(TREE_BUTTON_STAND_IN);
    clientFiles.delete(FOLDER_PATH_BUTTON);
    const importsOf = (text: string): string[] => [...text.matchAll(/from '(@\/[^']+|\.{1,2}\/[^']+)'/g)].map((match) => match[1] ?? '');
    const resolve = (from: string, specifier: string): string[] => {
      const base = specifier.startsWith('@/') ? `src/${specifier.slice(2)}` : join(from, '..', specifier).replaceAll('\\', '/');
      return [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
    };
    const reached = reviewFiles.flatMap((file) => importsOf(file.text).flatMap((specifier) => resolve(file.path, specifier)).filter((path) => clientFiles.has(path)));
    expect(reached).toEqual([]);
  });

  it('STORY-06.04 AC-7, ADR-016: the Recalculate button is the only client file of its folder, is a client component imported by the action bar alone, imports no figure, schema or service, and fetches its request code on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith('src/components/features/estimate-recalculate/'));
    // The button, the Lead's quantity-warning dialog it fetches (STORY-06.10), and the one id the button shares with the action bar, in a file of its own (a server file cannot read a value out of a client file).
    expect(folder.map((file) => file.path).sort()).toEqual([RECALCULATE_BUTTON, 'src/components/features/estimate-recalculate/recalculate-ids.ts', RECALCULATE_DIALOG]);
    expect(folder.find((file) => file.path.endsWith('recalculate-ids.ts'))?.text ?? '').not.toMatch(/use client/);
    const button = folder.find((file) => file.path === RECALCULATE_BUTTON)?.text ?? '';
    expect(button).toMatch(/^\s*['"]use client['"]/m);
    const code = button.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    // No restricted module: not the costs schema, not the review, not a service or a repository, not the calculation's own code.
    expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation|row-outputs|product-totals|figure-state/);
    // The request code is a bare dynamic `import()`, not a static import: the page's first load does not carry it.
    expect(code).toMatch(/import\('@\/lib\/estimates\/recalculate-client'\)/);
    expect(code).not.toMatch(/^import .*recalculate-client/m);
    // STORY-06.10, ADR-016: the dialog is an overlay, so it is a bare dynamic import() behind a type-only import, like the request code and the Approve dialog; the button never imports it, nor the shared view it wraps.
    expect(code).toMatch(/import\('\.\/recalculate-warning-dialog'\)/);
    expect(code).toMatch(/^import type \{ RecalculateWarningDialogProps \} from '\.\/recalculate-warning-dialog';/m);
    expect(code).not.toMatch(/^import (?!type).*(recalculate-warning-dialog|quantity-warning-dialog)/m);
    // The dialog is a client component and holds no restricted module either: its words and rows are the server's sentences about a 0 that was typed, and no figure (NFR-002).
    const dialogFile = folder.find((file) => file.path === RECALCULATE_DIALOG)?.text ?? '';
    expect(dialogFile).toMatch(/^\s*['"]use client['"]/m);
    expect(dialogFile.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The action bar imports the button; the Approve button and the "Calculated ..." line itself (`calculated-line.tsx`, under the tiles since AQP-646) import the one id of the line (`recalculate-ids.ts`, constants only) so that focus can go there after "Show the new figures".
    const importers = ALL.filter((file) => file.path !== RECALCULATE_BUTTON && /estimate-recalculate\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual([APPROVE_BUTTON, 'src/components/features/estimate-review/calculated-line.tsx', 'src/components/features/estimate-review/review-actions.tsx']);
    expect(ALL.filter((file) => file.path === APPROVE_BUTTON).every((file) => !/estimate-recalculate\/recalculate-button/.test(file.text))).toBe(true);
  });

  it('STORY-06.06 ADR-016: the Approve button and its dialog are the only client files of their folder, are imported by the review alone, import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(APPROVE_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([APPROVE_BUTTON, `${APPROVE_FOLDER}approve-dialog.tsx`, `${APPROVE_FOLDER}approve-ids.ts`, `${APPROVE_FOLDER}approve-summary.tsx`, `${APPROVE_FOLDER}approve-texts.ts`]);
    for (const name of ['approve-ids.ts', 'approve-summary.tsx', 'approve-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === APPROVE_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('approve-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === APPROVE_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('approve-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; the words and the request code belong to the dialog.
    expect(button).toMatch(/import\('\.\/approve-dialog'\)/);
    expect(button).toMatch(/^import type \{ ApproveDialogProps \} from '\.\/approve-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*approve-(dialog|texts|summary)/m);
    expect(button).not.toMatch(/approve-client/);
    expect(dialog).toMatch(/@\/lib\/estimates\/approve-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(APPROVE_FOLDER) && /estimate-approve\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual(['src/components/features/estimate-review/estimate-review.tsx', 'src/components/features/estimate-review/review-actions.tsx']);
  });

  it('STORY-06.08 ADR-016: the Unlock button and its dialog are the only client files of their folder, are imported by the review alone, import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(UNLOCK_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([UNLOCK_BUTTON, `${UNLOCK_FOLDER}unlock-dialog.tsx`, `${UNLOCK_FOLDER}unlock-ids.ts`, `${UNLOCK_FOLDER}unlock-texts.ts`]);
    for (const name of ['unlock-ids.ts', 'unlock-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === UNLOCK_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('unlock-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === UNLOCK_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('unlock-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; the words and the request code belong to the dialog.
    expect(button).toMatch(/import\('\.\/unlock-dialog'\)/);
    expect(button).toMatch(/^import type \{ UnlockDialogProps \} from '\.\/unlock-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*unlock-(dialog|texts)/m);
    expect(button).not.toMatch(/unlock-client/);
    expect(dialog).toMatch(/@\/lib\/estimates\/unlock-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(UNLOCK_FOLDER) && /estimate-unlock\//.test(file.text)).map((file) => file.path);
    // The review imports the one id of the cleared notice (unlock-ids.ts, constants only), which the focus after a send-back goes to (DEF-168).
    expect(importers).toEqual(['src/components/features/estimate-review/estimate-review.tsx', 'src/components/features/estimate-review/review-actions.tsx', 'src/components/features/estimate-review/unlocked-notice.tsx']);
  });

  it('CR-01 item 7C ADR-016: the Mark as quoted button and its dialog are the only client files of their folder, are imported by the review alone, import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(QUOTE_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([QUOTE_BUTTON, `${QUOTE_FOLDER}mark-quoted-dialog.tsx`, `${QUOTE_FOLDER}mark-quoted-ids.ts`, `${QUOTE_FOLDER}mark-quoted-texts.ts`]);
    for (const name of ['mark-quoted-ids.ts', 'mark-quoted-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === QUOTE_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('mark-quoted-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === QUOTE_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('mark-quoted-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; the words and the request code belong to the dialog.
    expect(button).toMatch(/import\('\.\/mark-quoted-dialog'\)/);
    expect(button).toMatch(/^import type \{ MarkQuotedDialogProps \} from '\.\/mark-quoted-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*mark-quoted-(dialog|texts)/m);
    expect(button).not.toMatch(/mark-quoted-client/);
    expect(dialog).toMatch(/@\/lib\/estimates\/mark-quoted-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(QUOTE_FOLDER) && /estimate-quote\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual(['src/components/features/estimate-review/estimate-review.tsx', 'src/components/features/estimate-review/review-actions.tsx']);
  });

  it('CR-01 item 7D ADR-016: the Ignore and Restore buttons, their dialogs and the Engineer\'s alert are the only client files of their folder, import no figure, schema, service or repository, the dialogs and the alert are fetched on demand, and the Engineer\'s notice is a server component with no script', () => {
    const folder = ALL.filter((file) => file.path.startsWith(IGNORE_FOLDER));
    const names = folder.map((file) => file.path.slice(IGNORE_FOLDER.length)).sort();
    expect(names).toEqual([
      'announce.ts',
      'engineer-ignored-alert.tsx',
      'engineer-ignored-notice.tsx',
      'ignore-button.tsx',
      'ignore-codes.ts',
      'ignore-dialog.tsx',
      'ignore-ids.ts',
      'ignore-texts.ts',
      'ignored-notice.tsx',
      'restore-button.tsx',
      'restore-dialog.tsx',
    ]);
    const text = (name: string): string => folder.find((file) => file.path === `${IGNORE_FOLDER}${name}`)?.text ?? '';
    const strip = (source: string): string => source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const CLIENT = ['engineer-ignored-alert.tsx', 'ignore-button.tsx', 'ignore-dialog.tsx', 'restore-button.tsx', 'restore-dialog.tsx'];
    // The client files are exactly these five (the `announce.ts` helper uses the document but is a plain module reached by the dialogs alone); the server components and the constants carry no script.
    expect(folder.filter((file) => /^\s*['"]use client['"]/m.test(file.text)).map((file) => file.path.slice(IGNORE_FOLDER.length)).sort()).toEqual(CLIENT);
    for (const name of ['engineer-ignored-notice.tsx', 'ignored-notice.tsx']) expect(text(name), name).not.toMatch(/\buse(State|Effect|Ref|Memo|Callback|Reducer|Transition)\b/);
    // No restricted module in any file: not the costs schema, not the review, not a service, a repository or a calculation's own code. A figure has no way into a file of this folder (NFR-002).
    for (const file of folder) expect(strip(file.text), file.path).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The two buttons hold no request and no words but their props: each dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it.
    for (const [button, dialog, props] of [
      ['ignore-button.tsx', 'ignore-dialog', 'IgnoreDialogProps'],
      ['restore-button.tsx', 'restore-dialog', 'RestoreDialogProps'],
    ] as const) {
      const code = strip(text(button));
      expect(code).toMatch(new RegExp(`import\\('\\./${dialog}'\\)`));
      expect(code).toMatch(new RegExp(`^import type \\{ ${props} \\} from '\\./${dialog}';`, 'm'));
      expect(code).not.toMatch(new RegExp(`^import (?!type).*${dialog}`, 'm'));
      expect(code).not.toMatch(/ignore-client|ignore-texts|announce/);
    }
    // The dialogs call the one client of the two routes and say the polite status; the words are theirs.
    for (const name of ['ignore-dialog.tsx', 'restore-dialog.tsx']) {
      expect(strip(text(name)), name).toMatch(/@\/lib\/estimates\/ignore-client/);
      expect(strip(text(name)), name).toMatch(/\.\/announce/);
      expect(strip(text(name)), name).toMatch(/\.\/ignore-texts/);
    }
    // The Engineer's alert is fetched only when the server says "ignored" (a bare dynamic `import()`), and the workspace holds no static import of its words.
    const workspace = strip(ALL.find((file) => file.path === 'src/components/features/estimate-workspace/estimate-workspace.tsx')?.text ?? '');
    expect(workspace).toMatch(/import\('\.\.\/estimate-ignore\/engineer-ignored-alert'\)/);
    expect(workspace).not.toMatch(/^import (?!type).*estimate-ignore/m);
    // The static imports of the Engineer's workspace folder from this folder are the codes alone (a few constants, no table, no sentence): nothing of the words, the dialogs or the notices.
    const reached = ALL.filter((file) => file.path.startsWith('src/components/features/estimate-workspace/')).flatMap((file) => [...file.text.matchAll(/^import (?!type).* from '([^']*estimate-ignore\/[^']+)'/gm)].map((match) => match[1] ?? ''));
    expect([...new Set(reached)].sort()).toEqual(['../estimate-ignore/ignore-codes']);
    // The one other importer of the codes is the reassign form. The folder's other files are imported by the review (the two buttons and the Lead's notice) and the Engineer's page (the Engineer's notice) alone.
    const importers = ALL.filter((file) => !file.path.startsWith(IGNORE_FOLDER) && /estimate-ignore\//.test(file.text)).map((file) => file.path);
    expect(importers.sort()).toEqual(
      [
        'src/app/(portal)/estimates/[code]/page.tsx',
        'src/components/features/estimate-review/estimate-review.tsx',
        'src/components/features/estimate-review/review-actions.tsx',
        'src/components/features/estimate-workspace/estimate-workspace.tsx',
        'src/components/features/estimate-workspace/use-calculate.ts',
        'src/components/features/estimate-workspace/picture-refusal.ts',
        'src/components/features/estimate-workspace/use-part-form.ts',
        'src/components/features/estimate-workspace/use-parts-tree.ts',
        'src/components/features/tasks/use-reassign-form.ts',
      ].sort(),
    );
    // The queue (the first load of `/queue`) imports nothing of this folder: no dialog, no button, no word.
    expect(ALL.filter((file) => file.path.startsWith('src/components/features/queues/')).filter((file) => /estimate-ignore|ignore-dialog|restore-dialog/.test(file.text)).map((file) => file.path)).toEqual([]);
  });

  it('STORY-06.12 ADR-016: the Cancel approval button and its dialog are the only client files of their folder, are imported by the review alone, import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(CANCEL_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([CANCEL_BUTTON, `${CANCEL_FOLDER}cancel-dialog.tsx`, `${CANCEL_FOLDER}cancel-ids.ts`, `${CANCEL_FOLDER}cancel-texts.ts`]);
    for (const name of ['cancel-ids.ts', 'cancel-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === CANCEL_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('cancel-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === CANCEL_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('cancel-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; the words and the request code belong to the dialog.
    expect(button).toMatch(/import\('\.\/cancel-dialog'\)/);
    expect(button).toMatch(/^import type \{ CancelDialogProps \} from '\.\/cancel-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*cancel-(dialog|texts)/m);
    expect(button).not.toMatch(/cancel-approval-client/);
    expect(dialog).toMatch(/@\/lib\/estimates\/cancel-approval-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(CANCEL_FOLDER) && /estimate-cancel\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual(['src/components/features/estimate-review/cancelled-notice.tsx', 'src/components/features/estimate-review/review-actions.tsx']);
  });

  it('STORY-06.13 ADR-016: the Remove price button and its dialog are the only client files of their folder, are imported by the review alone, import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(REMOVE_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([REMOVE_BUTTON, `${REMOVE_FOLDER}remove-dialog.tsx`, `${REMOVE_FOLDER}remove-ids.ts`, `${REMOVE_FOLDER}remove-texts.ts`]);
    for (const name of ['remove-ids.ts', 'remove-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === REMOVE_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('remove-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === REMOVE_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('remove-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; the words and the request code belong to the dialog.
    expect(button).toMatch(/import\('\.\/remove-dialog'\)/);
    expect(button).toMatch(/^import type \{ RemoveDialogProps \} from '\.\/remove-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*remove-(dialog|texts)/m);
    expect(button).not.toMatch(/remove-price-client/);
    expect(dialog).toMatch(/@\/lib\/estimates\/remove-price-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(REMOVE_FOLDER) && /estimate-remove-price\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual(['src/components/features/estimate-review/price-removed-notice.tsx', 'src/components/features/estimate-review/review-actions.tsx']);
  });

  it('CR-01 item 6, ADR-016: the Change customer button and its dialog are the only client files of their folder, are imported by the review alone (never the Engineer\'s page), import no figure, schema, service or repository, and the dialog is fetched on the first press', () => {
    const folder = ALL.filter((file) => file.path.startsWith(CUSTOMER_FOLDER));
    expect(folder.map((file) => file.path).sort()).toEqual([CUSTOMER_BUTTON, `${CUSTOMER_FOLDER}change-customer-dialog.tsx`, `${CUSTOMER_FOLDER}customer-ids.ts`, `${CUSTOMER_FOLDER}customer-texts.ts`]);
    for (const name of ['customer-ids.ts', 'customer-texts.ts']) expect(folder.find((file) => file.path.endsWith(name))?.text ?? '').not.toMatch(/use client/);
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const button = strip(folder.find((file) => file.path === CUSTOMER_BUTTON)?.text ?? '');
    const dialog = strip(folder.find((file) => file.path.endsWith('change-customer-dialog.tsx'))?.text ?? '');
    expect(folder.find((file) => file.path === CUSTOMER_BUTTON)?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    expect(folder.find((file) => file.path.endsWith('change-customer-dialog.tsx'))?.text ?? '').toMatch(/^\s*['"]use client['"]/m);
    // No restricted module in either: not the costs schema, not the review, not a service, a repository or a calculation's own code.
    for (const code of [button, dialog]) expect(code).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state/);
    // The dialog is a bare dynamic `import()` behind a type-only import, so the page's first load does not carry it; its words and its requests belong to the dialog.
    expect(button).toMatch(/import\('\.\/change-customer-dialog'\)/);
    expect(button).toMatch(/^import type \{ ChangeCustomerDialogProps \} from '\.\/change-customer-dialog';/m);
    expect(button).not.toMatch(/^import (?!type).*change-customer-dialog/m);
    // The button holds no request: the client of the routes is imported by the dialog alone (the button takes its type only).
    expect(button).not.toMatch(/^import (?!type).*estimates-client/m);
    expect(dialog).toMatch(/@\/lib\/estimates\/estimates-client/);
    const importers = ALL.filter((file) => !file.path.startsWith(CUSTOMER_FOLDER) && /estimate-customer\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual(['src/components/features/estimate-review/estimate-review.tsx']);
  });

  it('AQP-488 ADR-016 (QLT-800-01): the part form the review draws, and the files it reads its look from, import no figure, schema, service, repository or review code', () => {
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const folder = 'src/components/features/estimate-workspace/';
    for (const path of [INPUTS_FORM, REVIEW_FORM, `${folder}part-fields.tsx`, `${folder}review-look.ts`, `${folder}review-look-texts.ts`]) {
      const code = strip(ALL.find((file) => file.path === path)?.text ?? '');
      expect(code.length, path).toBeGreaterThan(20);
      expect(code, path).not.toMatch(/schemas\/|estimate-review\/|@\/server\/|calculation-|row-outputs|product-totals|figure-state|costs/);
    }
  });

  it('DEF-131 stage 2T: the tree island, the locked tree, the column both draw in, the first-paint button stand-in and the shell are the five client files of their folder; the island imports no service, repository, calculation or figure-state module and sends no request of its own', () => {
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const folder = ALL.filter((file) => file.path.startsWith(TREE_EDITOR_FOLDER));
    expect(folder.map((file) => file.path)).toEqual([TREE_SHELL, TREE_COLUMN, TREE_EDITOR, TREE_LOCKED, TREE_BUTTON_STAND_IN]);
    for (const file of folder) {
      const code = strip(file.text);
      expect(code, file.path).toMatch(/^\s*['"]use client['"]/m);
      // The rows of the costs view arrive as props and are read for their type only: the one import of the schema is a type import, and no server module is named.
      expect(code, file.path).not.toMatch(/@\/server\/(?!views\/schemas\/costs')/);
      expect(code, file.path).not.toMatch(/^import (?!type).*schemas\/costs/m);
      expect(code, file.path).not.toMatch(/calculation-|row-outputs|product-totals|figure-state|estimate-review-service|\bfetch\(/);
    }
    const island = strip(ALL.find((file) => file.path === TREE_EDITOR)?.text ?? '');
    // The editable form (autosave, leave guard and its dialog) is a plain import of the island, which is itself fetched after the page is up: none of it is in a script the page names (`overlay-imports.test.ts`) and no
    // second fetch waits behind the island's. Nothing but the island imports it.
    expect(island).toMatch(/^import \{ ReviewForm \} from '\.\.\/estimate-workspace\/review-form';/m);
    expect(ALL.filter((file) => file.path !== TREE_EDITOR && /from '[^']*\/review-form'/.test(file.text)).map((file) => file.path)).toEqual([]);
  });

  it('DEF-131 stage 2T: the shell fetches the island by a bare dynamic import(), imports it for its type only, and is imported by the review alone (the island is in no script the page names)', () => {
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const shell = strip(ALL.find((file) => file.path === TREE_SHELL)?.text ?? '');
    expect(shell.length).toBeGreaterThan(200);
    expect(shell).toMatch(/import\('\.\/review-tree-editor'\)/);
    expect(shell).toMatch(/^import type \{ ReviewTreeEditorProps \} from '\.\/review-tree-editor';/m);
    expect(shell).not.toMatch(/^import (?!type).*from '\.\/review-tree-editor'/m);
    // ... and the locked tree the same way (DEF-174 slice 3b).
    expect(shell).toMatch(/import\('\.\/review-tree-locked'\)/);
    expect(shell).toMatch(/^import type \{ ReviewTreeLockedProps \} from '\.\/review-tree-locked';/m);
    expect(shell).not.toMatch(/^import (?!type).*from '\.\/review-tree-locked'/m);
    expect(ALL.filter((file) => file.path !== TREE_LOCKED && /from '[^']*review-tree-locked'/.test(file.text)).map((file) => file.path)).toEqual([TREE_SHELL]);
    expect(ALL.filter((file) => file.path !== TREE_SHELL && /from '[^']*review-edit-shell'/.test(file.text)).map((file) => file.path)).toEqual(['src/components/features/estimate-review/estimate-review.tsx']);
    expect(ALL.filter((file) => file.path !== TREE_EDITOR && /from '[^']*review-tree-editor'/.test(file.text)).map((file) => file.path)).toEqual([TREE_SHELL]);
  });

  it('AQP-452 ADR-016: the Copy path button SCR-06 shares with the queue and SCR-05 imports no figure, schema, service or repository, and fetches nothing', () => {
    const strip = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const path of ['src/components/shared/folder-path.tsx', 'src/components/shared/folder-path-texts.ts']) {
      const code = strip(ALL.find((file) => file.path === path)?.text ?? '');
      expect(code.length, path).toBeGreaterThan(50);
      expect(code, path).not.toMatch(/schemas\/|estimate-review|@\/server\/|calculation-|row-outputs|product-totals|figure-state|estimates-client|fetch\(/);
    }
    expect(ALL.find((file) => file.path === 'src/components/shared/folder-path-texts.ts')?.text ?? '').not.toMatch(/use client/);
  });

  it('nothing outside the review imports a file of its folder except the review page and the two tree chunks (the island and the locked tree), which draw the review\'s own row, frame and words', () => {
    const importers = ALL.filter((file) => !file.path.startsWith(REVIEW_FOLDER) && /estimate-review\//.test(file.text)).map((file) => file.path);
    expect(importers).toEqual([REVIEW_PAGE, TREE_EDITOR, TREE_LOCKED]);
  });

  it('the Engineer\'s page file imports no review code, no review service and no costs schema: it loads the review page with a dynamic import() on the Lead\'s and the Admin\'s branch', () => {
    const page = (ALL.find((file) => file.path === PAGE)?.text ?? '').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(page.length).toBeGreaterThan(100);
    expect(page).not.toMatch(/estimate-review|schemas\/costs|getEstimateReviewService/);
    const staticImports = [...page.matchAll(/^import .* from '([^']+)'/gm)].map((match) => match[1]);
    expect(staticImports.filter((specifier) => /review/i.test(specifier ?? ''))).toEqual([]);
    expect(page).toMatch(/await import\('\.\/review-page'\)/);
    // The dynamic import is after the Engineer's case has returned, and the roles are an allow-list closed by assertNever (review SQR-01): no role but the Lead and the Admin reaches it.
    expect(page.indexOf("await import('./review-page')")).toBeGreaterThan(page.indexOf("case 'ENGINEER':"));
    expect(page).toMatch(/case 'LEAD':\s*case 'ADMIN': \{[\s\S]*await import\('\.\/review-page'\)[\s\S]*\}\s*default:\s*return assertNever\(user\.role, 'role'\)/);
    expect(page).not.toMatch(/role !== 'ENGINEER'|role === 'ENGINEER'\)/);
  });

  it('control: a static import of the review in a page is found by the same scan', () => {
    const planted = "import { EstimateReview } from '@/components/features/estimate-review/estimate-review';";
    expect(planted).toMatch(/estimate-review/);
    expect([...planted.matchAll(/^import .* from '([^']+)'/gm)].map((match) => match[1]).filter((specifier) => /review/i.test(specifier ?? ''))).toHaveLength(1);
  });

  it('the Engineer\'s own feature folder imports nothing from the review and nothing of the calculation', () => {
    const workspace = ALL.filter((file) => file.path.startsWith('src/components/features/estimate-workspace/'));
    expect(workspace.length).toBeGreaterThan(5);
    expect(workspace.filter((file) => /estimate-review|schemas\/costs|calculation-repository|estimate-review-service|product-totals|row-outputs/.test(file.text)).map((file) => file.path)).toEqual([]);
  });
});
