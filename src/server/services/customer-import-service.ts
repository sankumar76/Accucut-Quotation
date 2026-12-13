import { AppError, ImportRefusedError } from '../../lib/errors';
import {
  CUSTOMER_IMPORT_PREVIEW_VERSION,
  customerImportPreviewSchema,
  type CustomerImportPreview,
  type ImportPreviewRow,
  type ImportPreviewTotals,
} from '../../lib/masters/customer-import-preview';
import type { WorkbookReading } from '../../lib/masters/customer-import-reading';
import { checkZipDirectory } from '../../lib/masters/customer-import-zip';
import { ExportThreadError, type ExportBuilder } from '../export/thread-runner';

import { claimsFor, sha256Hex, signImportToken } from './customer-import-token';

/**
 * The customer import's preview (STORY-14.02; sizing r7 3.3 to 3.5; ADR-023 decisions 1 and 2): **reads and checks the file, writes nothing, and keeps nothing.** The preview is stateless: the server stores neither the
 * file nor the answer, and what the Admin keeps between the preview and the confirm is the `File` in the browser and the signed token this service returns.
 *
 * In this order, and a failure at any step refuses the whole file with its own cause and nothing more is read (`ImportRefusedError`):
 *   1. the zip directory, read from the end of the file and extracting nothing (`checkZipDirectory`): more than 20 MB declared or more than 64 entries, or not a zip at all;
 *   2. the file's SHA-256, for the token;
 *   3. **the reading, in a thread** (`ExportPlace.read`): a place in the export pool is taken (a busy pool is 503 `EXPORT_BUSY` with `Retry-After`) and given back in a `finally`. The thread has a ceiling on its heap
 *      (256 MB) and on its time (30 s), so a hostile archive whose directory lies ends only that thread and the portal goes on: that is the same answer as a file that cannot be opened;
 *   4. the header rule and the cells, inside the thread (`read-customer-workbook.ts`);
 *   5. **the plan** (`PreviewPlanner`): the rows checked against the rules and the portal's customers, and the totals. It reads and never writes.
 * Then the totals are signed into the token with the actor, the hash and the time (30 minutes from the preview).
 *
 * Nothing here logs, and nothing here puts a cell value into an error: a refusal is a code and the headings or sheet names it concerns.
 */

export interface PreviewPlan {
  readonly rows: ReadonlyArray<ImportPreviewRow>;
  readonly totals: ImportPreviewTotals;
  /** The database's `now()` at the preview, so the comparison with `customers.updated_at` at the confirm uses one clock. */
  readonly previewedAt: Date;
}

/** Checks the rows read from the file against the shared rules and the portal's customers (14.02 T5 to T7). A read, never a write. */
export interface PreviewPlanner {
  plan(reading: Extract<WorkbookReading, { outcome: 'read' }>): Promise<PreviewPlan>;
}

/**
 * The planner until the checks and the matching are wired in (STORY-14.02 tasks T5 to T7, which need the shared rules of 14.01 and the one read of all customers). It refuses with a fixed 501 and **reads
 * nothing**, so a file that passes the reader is never previewed from a half-built plan. It is replaced in the commit that builds the planner, and no release carries it.
 */
export const unplannedImport: PreviewPlanner = {
  plan: () => Promise.reject(new AppError('IMPORT_PLAN_NOT_BUILT', 501, 'The import check is not built yet.')),
};

export interface CustomerImportDependencies {
  readonly builder: ExportBuilder;
  readonly planner: PreviewPlanner;
  /** `AUTH_SECRET`: the token's key is derived from it, so no new secret exists. */
  readonly authSecret: string;
  readonly newId: () => string;
}

export interface ImportCaller {
  readonly actorId: string;
}

export interface CustomerImportService {
  /** Reads, checks and plans a file. Throws `ImportRefusedError` (422) for a file that cannot be imported, `ExportBusyError` (503) when the pool is busy. Writes nothing. */
  preview(caller: ImportCaller, bytes: Uint8Array<ArrayBuffer>): Promise<CustomerImportPreview>;
}

const unreadable = (): ImportRefusedError => new ImportRefusedError({ code: 'IMPORT_FILE_UNREADABLE' });

export function createCustomerImportService({ builder, planner, authSecret, newId }: CustomerImportDependencies): CustomerImportService {
  async function read(bytes: Uint8Array<ArrayBuffer>): Promise<Extract<WorkbookReading, { outcome: 'read' }>> {
    if (!checkZipDirectory(bytes).ok) throw unreadable();
    const place = builder.admit(0);
    try {
      const reading = await place.read(bytes);
      if (reading.outcome === 'refused') throw new ImportRefusedError(reading.refusal);
      return reading;
    } catch (error) {
      // A thread that was ended (the heap or the time ran out: a hostile archive) or failed is a file that cannot be opened. A bundle that is not installed is a mistake in the install, and stays a 500.
      if (error instanceof ExportThreadError && error.reason !== 'missing') throw unreadable();
      throw error;
    } finally {
      place.release();
    }
  }

  return {
    async preview(caller, bytes) {
      const fileSha256 = sha256Hex(bytes);
      const reading = await read(bytes);
      const plan = await planner.plan(reading);
      const claims = claimsFor({
        previewId: newId(),
        actorId: caller.actorId,
        fileSha256,
        previewedAt: plan.previewedAt,
        clearedFields: plan.totals.clearedFields,
        removedNumbers: plan.totals.removedNumbers,
        restored: plan.totals.toRestore,
      });
      return customerImportPreviewSchema.parse({
        version: CUSTOMER_IMPORT_PREVIEW_VERSION,
        token: signImportToken(claims, authSecret),
        previewId: claims.previewId,
        previewedAt: claims.previewedAt,
        expiresAt: claims.expiresAt,
        totals: plan.totals,
        howRead: reading.howRead,
        rows: plan.rows,
      });
    },
  };
}
