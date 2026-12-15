import { z } from 'zod';

import { UNREADABLE_WHY } from './customer-import-cells';
import { CUSTOMER_IMPORT_PREVIEW_VERSION, IMPORT_NOW_ACTIONS, IMPORT_PROBLEM_CODES, IMPORT_WAS_ACTIONS, IMPORT_WARNING_CODES, type ImportReason } from './customer-import-preview';

/**
 * The answer of `POST /api/v1/customers/import/confirm` and what the import's summary audit entry keeps (STORY-14.03, AQP-584; sizing r7 3.6, 3.7; ADR-023 decisions 4 to 7; ux-spec 0.45 "Customer entries", SCR-28
 * results). Pure and without server imports, so the result screen may import it (NFR-009).
 *
 * **No cell value** is in either shape: a row is its Excel row and its Code (a name, not contact data); a reason or a warning is the code of the catalogue with the heading and the counts it needs (DR-018, NFR-041).
 * The Customer name and the one e-mail cell that SCR-28 shows beside a skipped row are **not** kept in the audit entry: the answer carries them, taken from the file that was read in this request (and, for a replay,
 * from the same bytes read again, which the token's SHA-256 proves identical), never from the entry.
 */

/** The codes and the words of the confirm's refusals. Each answer shows one existing state of SCR-28 (ux-spec 0.45, "What each answer of the server shows"). */
export const IMPORT_PREVIEW_EXPIRED_CODE = 'IMPORT_PREVIEW_EXPIRED';
export const IMPORT_PREVIEW_EXPIRED_MESSAGE = 'This preview has expired.';
export const IMPORT_PREVIEW_CHANGED_CODE = 'IMPORT_PREVIEW_CHANGED';
export const IMPORT_PREVIEW_CHANGED_MESSAGE = 'The file or the data changed since the preview.';
export const IMPORT_FILE_CHANGED_CODE = 'IMPORT_FILE_CHANGED';
export const IMPORT_CONFLICT_CODE = 'IMPORT_CONFLICT';
export const IMPORT_CONFLICT_MESSAGE = 'Something changed while importing. Preview the file again.';

/** The text of the multipart part `acknowledged`: the two counts the Admin ticked the box for. Compared with the token's, never trusted. */
export const importAcknowledgedSchema = z.strictObject({ clearedFields: z.number().int().min(0), removedNumbers: z.number().int().min(0) });
export type ImportAcknowledged = z.infer<typeof importAcknowledgedSchema>;

const count = z.number().int().min(0);
const excelRow = z.number().int().min(2);

/**
 * The seven previewed totals (ADR-023 12.1, 12.2.5): every one is derived by the server from the verified token (`previewedOfClaims`), the counts of its `intents` letters and its three counts, and nothing comes from
 * the browser. They are the summary entry's before side and the result's `previewed`, which the card "Applied and previewed" shows in all six of its rows.
 */
export const importPreviewedSchema = z.strictObject({ toAdd: count, toUpdate: count, restored: count, noChange: count, problemRows: count, clearedFields: count, removedNumbers: count });
export type ImportPreviewed = z.infer<typeof importPreviewedSchema>;

/** What was written. `skipped` includes the rows that changed after the preview (P11). */
export const importAppliedSchema = z.strictObject({
  added: count,
  updated: count,
  restored: count,
  noChange: count,
  skipped: count,
  clearedFields: count,
  removedNumbers: count,
  rowsWithWarnings: count,
});
export type ImportApplied = z.infer<typeof importAppliedSchema>;

/** A customer the import wrote, by its Excel row and its Code. */
export const importRowRefSchema = z.strictObject({ excelRow, shortName: z.string().min(1) });
export type ImportRowRef = z.infer<typeof importRowRefSchema>;

/**
 * A reason as the audit entry keeps it: the members of `importReasonSchema`, but with a member that is not there **absent** (never `undefined`), because a stored state is JSON. No member is a cell value (see the
 * file's header); `column` is the heading and `holderCode`, `otherCode` are Codes of customers.
 */
export const storedReasonSchema = z.strictObject({
  code: z.enum(IMPORT_PROBLEM_CODES),
  column: z.string().nullable(),
  limit: count.exactOptional(),
  several: z.literal(true).exactOptional(),
  otherRow: excelRow.exactOptional(),
  otherCode: z.string().exactOptional(),
  holderCode: z.string().exactOptional(),
  holderDeleted: z.literal(true).exactOptional(),
  numbers: count.exactOptional(),
  why: z.enum(UNREADABLE_WHY).exactOptional(),
  restoring: z.literal(true).exactOptional(),
  taken: z.literal(true).exactOptional(),
  was: z.enum(IMPORT_WAS_ACTIONS).exactOptional(),
  now: z.enum(IMPORT_NOW_ACTIONS).exactOptional(),
});
export type StoredReason = z.infer<typeof storedReasonSchema>;

/** The reason of a row without its absent members, parsed through the stored shape so what is kept is exactly what the schema names. */
export function storedReason(reason: ImportReason): StoredReason {
  return storedReasonSchema.parse(Object.fromEntries(Object.entries(reason).filter(([, value]) => value !== undefined)));
}

export const importSkippedSchema = z.strictObject({
  excelRow,
  shortName: z.string().nullable(),
  reasons: z.array(storedReasonSchema).min(1),
});

export const importWarnedSchema = z.strictObject({
  excelRow,
  shortName: z.string().min(1),
  code: z.enum(IMPORT_WARNING_CODES),
  column: z.string(),
});

/** The longest file name an entry or an answer keeps. */
export const IMPORT_FILE_NAME_MAX = 100;

/**
 * What the summary entry keeps on its **after** side (event `customer.import.confirmed`). The previewed totals are the entry's before side. A replay is rebuilt from these two and the file's own bytes.
 */
export const customerImportSummaryAfterSchema = z.strictObject({
  fileName: z.string().min(1).max(IMPORT_FILE_NAME_MAX),
  applied: importAppliedSchema,
  added: z.array(importRowRefSchema),
  restored: z.array(importRowRefSchema),
  skipped: z.array(importSkippedSchema),
  warnings: z.array(importWarnedSchema),
});
export type CustomerImportSummaryAfter = z.infer<typeof customerImportSummaryAfterSchema>;

const namedRef = importRowRefSchema.extend({ name: z.string() });

/** One skipped row as the screen draws it: the Name and the e-mail cell come from the file read in this request. */
const skippedAnswerSchema = importSkippedSchema.extend({ name: z.string().nullable(), emailCell: z.string().optional() });


export const customerImportResultSchema = z.strictObject({
  version: z.literal(CUSTOMER_IMPORT_PREVIEW_VERSION),
  /** True when this is the result of a first confirm of the same preview, given again (a double press, or a retry after a lost answer). Nothing was written by this request. */
  replayed: z.boolean(),
  previewId: z.uuid(),
  fileName: z.string().min(1).max(IMPORT_FILE_NAME_MAX),
  previewed: importPreviewedSchema,
  applied: importAppliedSchema,
  added: z.array(namedRef.strict()),
  restored: z.array(namedRef.strict()),
  skipped: z.array(skippedAnswerSchema),
  warnings: z.array(importWarnedSchema),
});
export type CustomerImportResult = z.infer<typeof customerImportResultSchema>;

/**
 * The file name an entry and an answer keep: the path taken off (both kinds of slash), control, format and invisible characters removed, trimmed, and at most 100 characters (counted as characters, not UTF-16
 * units). A name with nothing left is `file`.
 */
export function safeImportFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? '';
  const cleaned = base.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').trim();
  const name = Array.from(cleaned).slice(0, IMPORT_FILE_NAME_MAX).join('').trim();
  return name === '' ? 'file' : name;
}

/** How a number of things is said in the entry's words: `1 to add`, `5 to add`. */
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * "Previewed 5 to add, 5 to update, 2 to restore, 4 fields to clear, 4 numbers to remove", in the order and words of SCR-16 (ADR-023 12.2.5). The token holds each row's action, so the entry can say all of it.
 */
export function previewedWords(previewed: ImportPreviewed): string {
  return `Previewed ${previewed.toAdd} to add, ${previewed.toUpdate} to update, ${previewed.restored} to restore, ${plural(previewed.clearedFields, 'field to clear', 'fields to clear')}, ${plural(previewed.removedNumbers, 'number to remove', 'numbers to remove')}`;
}

/** The reason in the short words of the audit log: the code stands for a sentence of the preview, and no value is in it. */
export function reasonWords(reason: ImportReason | StoredReason): string {
  switch (reason.code) {
    case 'P01':
      return 'Customer Code empty';
    case 'P02':
      return 'Customer name empty';
    case 'P03':
      return 'Customer Code too long';
    case 'P04':
      return 'a character that cannot be printed';
    case 'P05':
      return 'the same Code in different capitals';
    case 'P06':
      return 'name already used';
    case 'P08':
      return 'a value that is too long';
    case 'P09':
      return reason.several === true ? 'more than one e-mail address' : 'not an e-mail address';
    case 'P10':
      return 'a cell that cannot be read as text or a number';
    default:
      return 'changed after the preview';
  }
}

/** "row 9 EXBOLT, changed after the preview"; "row 16, Customer Code empty"; two rows of one P05 pair read as one line "rows 19 and 20, the same Code in different capitals". */
function skippedLines(skipped: CustomerImportSummaryAfter['skipped']): ReadonlyArray<string> {
  const lines: string[] = [];
  const paired = new Set<number>();
  for (const row of skipped) {
    if (paired.has(row.excelRow)) continue;
    const words = [...new Set(row.reasons.map(reasonWords))].join(', ');
    const pair = row.reasons.find((reason) => reason.code === 'P05' && reason.otherRow !== undefined);
    const other = pair?.otherRow === undefined ? undefined : skipped.find((candidate) => candidate.excelRow === pair.otherRow);
    // A pair of rows that the Code is twice on, both skipped for that and nothing else, is one line.
    if (pair?.otherRow !== undefined && other !== undefined && row.reasons.length === 1 && other.reasons.length === 1) {
      paired.add(pair.otherRow);
      const [first, second] = row.excelRow < pair.otherRow ? [row.excelRow, pair.otherRow] : [pair.otherRow, row.excelRow];
      lines.push(`rows ${first} and ${second}, ${words}`);
    } else {
      lines.push(`row ${row.excelRow}${row.shortName === null ? '' : ` ${row.shortName}`}, ${words}`);
    }
  }
  return lines;
}

/** "Applied 5 added, 4 updated, 2 restored, 2 fields cleared, 3 numbers removed. Restored: EXSPRING, ExLathe. Skipped 7: row 9 EXBOLT, changed after the preview; …" (SCR-16, ux-spec 0.45). */
export function appliedWords(after: CustomerImportSummaryAfter): string {
  const { applied } = after;
  const head = `Applied ${applied.added} added, ${applied.updated} updated, ${applied.restored} restored, ${plural(applied.clearedFields, 'field cleared', 'fields cleared')}, ${plural(applied.removedNumbers, 'number removed', 'numbers removed')}.`;
  const restored = after.restored.length === 0 ? '' : ` Restored: ${after.restored.map((row) => row.shortName).join(', ')}.`;
  const skipped = after.skipped.length === 0 ? '' : ` Skipped ${after.skipped.length}: ${skippedLines(after.skipped).join('; ')}`;
  return `${head}${restored}${skipped}`;
}
