import { ImportRefusedError } from '../../lib/errors';
import {
  CUSTOMER_IMPORT_PREVIEW_VERSION,
  customerImportPreviewSchema,
  type CustomerImportPreview,
  type ImportPreviewRow,
  type ImportPreviewTotals,
} from '../../lib/masters/customer-import-preview';
import type { WorkbookReading } from '../../lib/masters/customer-import-reading';
import { intentsOf } from '../../lib/masters/customer-import-token';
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

/** Checks the rows read from the file against the shared rules and the portal's customers (`customer-import-planner.ts`). A read, never a write. */
export interface PreviewPlanner {
  plan(reading: Extract<WorkbookReading, { outcome: 'read' }>): Promise<PreviewPlan>;
}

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

/**
 * Reads and checks a file in the reading thread (steps 1, 3 and 4 above), the same way for the preview and for the confirm (STORY-14.03 AC-3: "the same bytes are re-read at Confirm and the same rules apply, so the rows are the
 * rows previewed"). Throws `ImportRefusedError` for a file that cannot be imported and `ExportBusyError` when the pool is busy.
 */
export async function readImportWorkbook(builder: ExportBuilder, bytes: Uint8Array<ArrayBuffer>): Promise<Extract<WorkbookReading, { outcome: 'read' }>> {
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

export function createCustomerImportService({ builder, planner, authSecret, newId }: CustomerImportDependencies): CustomerImportService {
  return {
    async preview(caller, bytes) {
      const fileSha256 = sha256Hex(bytes);
      const reading = await readImportWorkbook(builder, bytes);
      const plan = await planner.plan(reading);
      const claims = claimsFor({
        previewId: newId(),
        actorId: caller.actorId,
        fileSha256,
        previewedAt: plan.previewedAt,
        clearedFields: plan.totals.clearedFields,
        removedNumbers: plan.totals.removedNumbers,
        restored: plan.totals.toRestore,
        intents: intentsOf(plan.rows),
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
