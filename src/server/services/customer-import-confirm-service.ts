import { ConflictError, ForbiddenError } from '../../lib/errors';
import { checkImportRow, type ParsedImportRow } from '../../lib/masters/customer-import-checks';
import { planImport, type ImportPlan } from '../../lib/masters/customer-import-plan';
import { CUSTOMER_IMPORT_PREVIEW_VERSION, type ImportPreviewRow } from '../../lib/masters/customer-import-preview';
import type { WorkbookReading } from '../../lib/masters/customer-import-reading';
import {
  customerImportSummaryAfterSchema,
  storedReason,
  IMPORT_CONFLICT_CODE,
  IMPORT_CONFLICT_MESSAGE,
  IMPORT_FILE_CHANGED_CODE,
  IMPORT_PREVIEW_CHANGED_CODE,
  IMPORT_PREVIEW_CHANGED_MESSAGE,
  IMPORT_PREVIEW_EXPIRED_CODE,
  IMPORT_PREVIEW_EXPIRED_MESSAGE,
  importAcknowledgedSchema,
  importPreviewedSchema,
  safeImportFileName,
  type CustomerImportResult,
  type CustomerImportSummaryAfter,
  type ImportPreviewed,
} from '../../lib/masters/customer-import-result';
import { writesOf, type ChangeWrite } from '../../lib/masters/customer-import-writes';
import { kindsOfIntents, previewedOfClaims, type CustomerImportTokenClaims } from '../../lib/masters/customer-import-token';
import type { Clock } from '../../lib/time';
import type { ExportBuilder } from '../export/thread-runner';
import type { CustomerImportMethods, ImportAdd, ImportDefaultRate } from '../repositories/customer-import-repository';
import { CUSTOMER_IMPORT_CHANGE_MARGIN_MS, IMPORT_TRANSACTION_BUDGET, type Transaction, type TransactionRunner } from '../repositories/transaction';

import type { AnyAuditEntryInput, AuditContext, AuditService } from './audit-service';
import { readImportWorkbook } from './customer-import-service';
import { sha256Hex, verifyImportToken } from './customer-import-token';

/**
 * The customer import's confirm (STORY-14.03; sizing r7 3.6; ADR-023 decisions 3 to 7): **one transaction, all or none**, after the checks that need no database. The password was checked by the route before any of
 * this runs (DL-739); what follows is in this order, and each refusal writes nothing:
 *
 *   1. the token (missing, invalid or past its 30 minutes: 409 `IMPORT_PREVIEW_EXPIRED`; another Admin's: 403), the file's SHA-256 (409 `IMPORT_FILE_CHANGED`) and the acknowledged counts (409 `IMPORT_PREVIEW_CHANGED`);
 *   2. the same bytes read again, in the thread, by the same reader and rules as the preview;
 *   3. the transaction, with the budget of the import (5 s to wait, 30 s to run and per statement):
 *        3.1 the **Process Master table lock first** (the order of every customer writer, PRF-01), and under it the search for the first confirm of this preview (**3.1a**: a repeat writes nothing and answers the first
 *            result, `replayed: true`, so it can never report P11 for rows the first confirm wrote);
 *        3.2 every customer read again **in this transaction**, with the flag of a change after the preview (counted from the preview's time less the margin of 12.2.6), and the file planned against them: each row gets one
 *            outcome in the order of ADR-023 12.2.3 (taken, action changed, changed or deleted, or its natural action), and a **P11** row is skipped, the others are written (BR-096). The rows to write are locked in ID order (`FOR UPDATE`; the table lock already keeps every other customer writer out);
 *        3.2a the counts check, kept as a **tripwire** (12.2.3): the plan may never clear, remove or restore **more** than the token showed (409 `IMPORT_PREVIEW_CHANGED`); it fires only if a writer broke the rule that every customer
 *            change bumps `updated_at`. Fewer is the normal case of a P11 row and shows as `Lower`;
 *        3.3 the set-based writes (`customer-import-repository.ts`), the entry of each customer added, updated or restored and the one summary entry, all in this transaction (ADR-018: `recordMany`).
 *
 * Nothing here logs. A cell value is in the answer (the screen needs it) and in the database; it is in no error and no log line (NFR-041).
 */

export interface ConfirmCaller {
  readonly actorId: string;
  /** The Admin's name now, for the entries. */
  readonly actorLabel: string;
  readonly requestId: string;
}

export interface ConfirmInput {
  /** The `Import-Preview-Token` header, or `null` when it was not sent. */
  readonly token: string | null;
  /** The text of the `acknowledged` part. */
  readonly acknowledged: string;
  /** The file's name as the browser gave it: kept only after `safeImportFileName`. */
  readonly fileName: string;
  readonly bytes: Uint8Array<ArrayBuffer>;
}

export interface CustomerImportConfirmDependencies {
  readonly builder: ExportBuilder;
  readonly transactions: TransactionRunner;
  readonly customers: CustomerImportMethods;
  readonly audit: AuditService;
  /** `AUTH_SECRET`: the token's key is derived from it. */
  readonly authSecret: string;
  readonly newId: () => string;
  readonly clock: Clock;
}

export interface CustomerImportConfirmer {
  /**
   * Writes the good rows of the file the Admin previewed, or answers the first result of this preview again. Throws a `ConflictError` (409, `IMPORT_PREVIEW_EXPIRED`, `IMPORT_FILE_CHANGED`, `IMPORT_PREVIEW_CHANGED`,
   * `IMPORT_CONFLICT`), a `ForbiddenError` for another Admin's token, `ImportRefusedError` and `ExportBusyError` from the reading, and `DatabaseBusyError` for a busy database. Anything it throws wrote nothing.
   */
  confirm(caller: ConfirmCaller, input: ConfirmInput): Promise<CustomerImportResult>;
}

const OBJECT_TYPE = 'customer';

const expired = (): ConflictError => new ConflictError(IMPORT_PREVIEW_EXPIRED_MESSAGE, { code: IMPORT_PREVIEW_EXPIRED_CODE });
const changed = (): ConflictError => new ConflictError(IMPORT_PREVIEW_CHANGED_MESSAGE, { code: IMPORT_PREVIEW_CHANGED_CODE });
const fileChanged = (): ConflictError => new ConflictError('The file changed since the preview.', { code: IMPORT_FILE_CHANGED_CODE });
const conflict = (): ConflictError => new ConflictError(IMPORT_CONFLICT_MESSAGE, { code: IMPORT_CONFLICT_CODE });

/** When the preview cleared or removed something, the request must carry exactly what the token showed (DL-743); when it did not, no box was shown and nothing is asked. */
function acknowledgedMatches(claims: CustomerImportTokenClaims, text: string): boolean {
  if (claims.clearedFields === 0 && claims.removedNumbers === 0) return true;
  let given: unknown;
  try {
    given = JSON.parse(text);
  } catch {
    return false;
  }
  const counts = importAcknowledgedSchema.safeParse(given);
  return counts.success && counts.data.clearedFields === claims.clearedFields && counts.data.removedNumbers === claims.removedNumbers;
}

type Read = Extract<WorkbookReading, { outcome: 'read' }>;
type CodedRow = Extract<ImportPreviewRow, { kind: 'add' | 'update' | 'restore' }>;

const isWritten = (row: ImportPreviewRow): row is CodedRow => row.kind === 'add' || row.kind === 'update' || row.kind === 'restore';

/** The rows of the file by Excel row, parsed with the same checks as the preview: where the Name of a row of the answer comes from, for a replay too. */
function parsedByRow(reading: Read): ReadonlyMap<number, ParsedImportRow> {
  return new Map(reading.rows.map((row) => [row.excelRow, checkImportRow(row)] as const));
}

/** The seven previewed totals, derived from the verified token: nothing previewed is taken from the browser (ADR-023 12.1, 12.2.5). */
const previewedOf = (claims: CustomerImportTokenClaims): ImportPreviewed => previewedOfClaims(claims);

/** The summary entry's after side, from the plan: counts, the Codes written, and each skipped row with its reasons and no value. */
function summaryOf(plan: ImportPlan, fileName: string): CustomerImportSummaryAfter {
  const { totals, rows } = plan;
  return {
    fileName,
    applied: {
      added: totals.toAdd,
      updated: totals.toUpdate,
      restored: totals.toRestore,
      noChange: totals.noChange,
      skipped: totals.problemRows,
      clearedFields: totals.clearedFields,
      removedNumbers: totals.removedNumbers,
      rowsWithWarnings: totals.rowsWithWarnings,
    },
    added: rows.filter((row) => row.kind === 'add').map((row) => ({ excelRow: row.excelRow, shortName: row.shortName })),
    restored: rows.filter((row) => row.kind === 'restore').map((row) => ({ excelRow: row.excelRow, shortName: row.shortName })),
    skipped: rows.flatMap((row) => (row.kind === 'problem' ? [{ excelRow: row.excelRow, shortName: row.shortName, reasons: row.reasons.map(storedReason) }] : [])),
    warnings: rows.filter(isWritten).flatMap((row) => row.warnings.map((warning) => ({ excelRow: row.excelRow, shortName: row.shortName, code: warning.code, column: warning.column }))),
  };
}

/**
 * The answer: the summary with the Name of each row and, beside a skipped row, the one e-mail cell the screen quotes. Both come from the file read in this request, never from the entry, so the first result and a
 * replay of it read alike (the file's SHA-256 proves the bytes identical).
 */
function resultOf(previewId: string, previewed: ImportPreviewed, summary: CustomerImportSummaryAfter, file: ReadonlyMap<number, ParsedImportRow>, replayed: boolean): CustomerImportResult {
  const nameOf = (excelRow: number): string => file.get(excelRow)?.name ?? '';
  return {
    version: CUSTOMER_IMPORT_PREVIEW_VERSION,
    replayed,
    previewId,
    fileName: summary.fileName,
    previewed,
    applied: summary.applied,
    added: summary.added.map((row) => ({ ...row, name: nameOf(row.excelRow) })),
    restored: summary.restored.map((row) => ({ ...row, name: nameOf(row.excelRow) })),
    skipped: summary.skipped.map((row) => {
      const parsed = file.get(row.excelRow);
      return { ...row, name: parsed?.name ?? null, ...(parsed?.emailCell == null ? {} : { emailCell: parsed.emailCell }) };
    }),
    warnings: summary.warnings,
  };
}

/** What every entry of the import shares: who, which request, and `customer` as the kind of object. */
const entryBase = (caller: ConfirmCaller): AuditContext => ({ actorId: caller.actorId, actorLabel: caller.actorLabel, requestId: caller.requestId });

/**
 * The entry of each customer written (ux-spec 0.45; sizing 3.7). The state is the Code and the Name, the **names** of the fields given or changed, and `via: 'import'`: no phone number, e-mail address, address or any other
 * value (DL-742). An add lists the rates it starts at, as a hand add does; an update or a restore lists none, because the import writes no rate.
 */
function customerEntries(caller: ConfirmCaller, adds: ReadonlyArray<ImportAdd>, changes: ReadonlyArray<ChangeWrite>, defaults: ReadonlyArray<ImportDefaultRate>): ReadonlyArray<AnyAuditEntryInput> {
  const base = entryBase(caller);
  const created = adds.map(
    (add): AnyAuditEntryInput => ({
      ...base,
      event: 'master.created',
      objectType: OBJECT_TYPE,
      object: { id: add.customerId, label: add.name },
      before: null,
      after: { name: add.name, shortName: add.shortName, details: [...add.details], via: 'import', rates: defaults.map((rate) => ({ ...rate })) },
    }),
  );
  const changed = changes.map(
    (write): AnyAuditEntryInput => ({
      ...base,
      event: write.kind === 'restore' ? 'master.restored' : 'master.edited',
      objectType: OBJECT_TYPE,
      object: { id: write.customerId, label: write.name },
      before: { name: write.previousName, shortName: write.previousShortName, details: [], rates: [] },
      after: { name: write.name, shortName: write.shortName, details: [...write.details], via: 'import', rates: [] },
    }),
  );
  return [...created, ...changed];
}

export function createCustomerImportConfirmer({ builder, transactions, customers, audit, authSecret, newId, clock }: CustomerImportConfirmDependencies): CustomerImportConfirmer {
  /** 3.2 and 3.3: everything that needs the database, in the open transaction. */
  async function write(tx: Transaction, caller: ConfirmCaller, claims: CustomerImportTokenClaims, reading: Read, fileName: string, file: ReadonlyMap<number, ParsedImportRow>): Promise<CustomerImportResult> {
    const previewedAt = new Date(claims.previewedAt);
    const first = await customers.findImportSummary(tx, { previewId: claims.previewId, actorId: caller.actorId, since: previewedAt });
    if (first !== null) {
      // The first confirm already applied this preview: nothing is written and nobody is told "changed since the preview" for rows that first confirm wrote.
      const before = importPreviewedSchema.safeParse(first.before);
      const after = customerImportSummaryAfterSchema.safeParse(first.after);
      if (!before.success || !after.success) throw conflict();
      return resultOf(claims.previewId, before.data, after.data, file, true);
    }

    // A customer written in the margin before the preview may have been invisible to it (ADR-023 12.2.6), so "changed" is counted from `previewedAt` less the margin; the search for the first confirm above keeps `previewedAt` itself.
    const since = new Date(previewedAt.getTime() - CUSTOMER_IMPORT_CHANGE_MARGIN_MS);
    const { customers: stored } = await customers.readAllForImport({ tx, since });
    const plan = planImport(reading.rows, stored, kindsOfIntents(claims.intents));
    const { totals } = plan;
    // The tripwire: the plan may clear, remove or restore no more than the token showed. The `toRestore` leg cannot be reached while rule 2 holds (ADR-023 12.2.3): a restore needs the preview's `r` letter, and `restored`
    // is the count of those letters, so the plan never restores more than the token says. It stays as defence in depth and no test pins it (SQR-584-16); the two legs before it are pinned.
    if (totals.clearedFields > claims.clearedFields || totals.removedNumbers > claims.removedNumbers || totals.toRestore > claims.restored) throw changed();

    const planned = writesOf(plan.rows, (excelRow) => plan.matches.get(excelRow));
    const adds = planned.flatMap((one): ImportAdd[] => (one.kind === 'add' ? [{ ...one, customerId: newId() }] : []));
    const changes = planned.flatMap((one): ChangeWrite[] => (one.kind === 'add' ? [] : [one]));
    await customers.lockCustomers(tx, changes.map((one) => one.customerId));
    await customers.writeImport(tx, { adds, updates: changes.filter((one) => one.kind === 'update'), restores: changes.filter((one) => one.kind === 'restore') });

    const summary = summaryOf(plan, fileName);
    const defaults = adds.length === 0 ? [] : await customers.defaultRates(tx);
    await audit.recordMany(tx, [
      ...customerEntries(caller, adds, changes, defaults),
      {
        ...entryBase(caller),
        event: 'customer.import.confirmed',
        object: { id: claims.previewId, label: `Customer import, ${fileName}` },
        before: previewedOf(claims),
        after: summary,
      },
    ]);
    return resultOf(claims.previewId, previewedOf(claims), summary, file, false);
  }

  return {
    async confirm(caller, input) {
      const verdict = verifyImportToken(input.token ?? '', authSecret, caller.actorId, clock.now());
      if (!verdict.ok) throw verdict.reason === 'other-actor' ? new ForbiddenError() : expired();
      const { claims } = verdict;
      if (sha256Hex(input.bytes) !== claims.fileSha256) throw fileChanged();
      if (!acknowledgedMatches(claims, input.acknowledged)) throw changed();

      const reading = await readImportWorkbook(builder, input.bytes);
      // One letter per data row (ADR-023 12.2.3 step 1). Only a change to the reader's rules could make the counts differ, and `v` should already have refused the token.
      if (claims.intents.length !== reading.rows.length) throw changed();
      const file = parsedByRow(reading);
      const fileName = safeImportFileName(input.fileName);
      return transactions.run(
        async (tx) => {
          await customers.lockProcessMaster(tx);
          return write(tx, caller, claims, reading, fileName, file);
        },
        { budget: IMPORT_TRANSACTION_BUDGET },
      );
    },
  };
}
