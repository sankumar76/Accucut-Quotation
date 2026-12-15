import { ExportBusyError } from '../../lib/errors';
import { customerListFileName } from '../../lib/export/customer-list-file-name';
import { logger } from '../../lib/logger';
import type { CustomerListRow } from '../../lib/masters/customer-sheet-format';
import type { Clock } from '../../lib/time';
import { XLSX_MIME } from '../export/export-model';
import type { ExportBuilder } from '../export/thread-runner';
import type { CustomerDownloadMethods } from '../repositories/customer-download-repository';
import type { Transaction, TransactionRunner } from '../repositories/transaction';

import type { AuditService } from './audit-service';

/**
 * The customer list's download (STORY-14.04, AQP-585 AC-1, AC-3; sizing r7 3.9; ADR-023 decision 7): the active customers as an Excel file in the import's own columns, which is also the template for an import. In this order:
 *   1. **a place of the export pool** (`ExportBuilder.admit`): a busy pool is 503 `EXPORT_BUSY` with `Retry-After`, **before anything is read**, and the place is given back in a `finally`;
 *   2. **one read** of the active customers (`customer-download-repository.ts`), never a rate;
 *   3. **the file, built in the export thread** (`ExportPlace.buildCustomerList`): the request thread never runs ExcelJS for it;
 *   4. **one audit entry, `customer.list.downloaded`, in the transaction of the read it describes, before the file is given back** (AC-3; architecture section 6: an entry commits with its change, or not at all, and
 *      the read, the build and the entry are the one unit). It holds who, when (the entry's own time), how many customers and the file's name, and **no Code, name or value**. An entry that cannot be written is 503
 *      `EXPORT_BUSY` with `Retry-After` and **no file leaves**: nothing was downloaded, so nothing is said to have been. A build that failed writes no entry, because the transaction is rolled back with it.
 * The transaction is open while the thread builds (a second or so at 2,000 customers, against the runner's limit of 10 s), and the pool admits two builds at a time, so at most two connections are held this way.
 * Who may ask is the route's: Admin only, from the manifest, refused before this service is reached (AC-2).
 *
 * Nothing here logs a value: the one log line is the failure's name and the request ID.
 */

export interface DownloadCaller {
  readonly actorId: string;
  readonly actorLabel: string;
  readonly requestId: string;
}

/** The file, the name it is served under and the number of customers in it (the page's words: "It holds your 7 active customers"). */
export interface CustomerListFile {
  readonly mime: typeof XLSX_MIME;
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly fileName: string;
  readonly count: number;
}

export interface CustomerDownloadDependencies {
  readonly customers: CustomerDownloadMethods;
  readonly builder: ExportBuilder;
  readonly audit: AuditService;
  readonly transactions: TransactionRunner;
  readonly clock: Clock;
  /** A fresh UUID for each entry's object ID (the list has no ID of its own). */
  readonly newId: () => string;
}

export interface CustomerDownloadService {
  download(caller: DownloadCaller): Promise<CustomerListFile>;
}

/** The audit entry's object, shown on SCR-16 as "Customer list". */
const OBJECT_LABEL = 'Customer list';

export function createCustomerDownloadService({ customers, builder, audit, transactions, clock, newId }: CustomerDownloadDependencies): CustomerDownloadService {
  async function record(tx: Transaction, caller: DownloadCaller, count: number, fileName: string): Promise<void> {
    try {
      await audit.record(tx, {
        event: 'customer.list.downloaded',
        actorId: caller.actorId,
        actorLabel: caller.actorLabel,
        requestId: caller.requestId,
        object: { id: newId(), label: OBJECT_LABEL },
        before: null,
        after: { customers: count, fileName },
      });
    } catch (error) {
      // No entry, no file (AC-3): the person is told to try again, and nothing was changed. The name of the failure and the request are logged, never a value.
      logger.error({ requestId: caller.requestId, failure: error instanceof Error ? error.name : 'NonError' }, 'customer list download: the audit entry could not be written');
      throw new ExportBusyError();
    }
  }

  return {
    async download(caller) {
      const place = builder.admit(0);
      // Set only when the read, the build and the entry all finished inside the transaction, so a failure after that point can only be the commit's.
      let workDone = false;
      try {
        return await transactions.run(async (tx) => {
          const rows: ReadonlyArray<CustomerListRow> = await customers.readActiveForDownload(tx);
          const bytes = await place.buildCustomerList({ customers: [...rows] });
          const fileName = customerListFileName(clock.now());
          await record(tx, caller, rows.length, fileName);
          workDone = true;
          return { mime: XLSX_MIME, bytes, fileName, count: rows.length };
        });
      } catch (error) {
        // A failure at the commit (a lost connection, the 10 s limit of the transaction): the entry did not commit, so no file leaves, and the person is told the portal is busy, as for an entry that cannot be written (AC-3).
        // A failure of the read or the build keeps its own answer.
        if (!workDone) throw error;
        logger.error({ requestId: caller.requestId, failure: error instanceof Error ? error.name : 'NonError' }, 'customer list download: the transaction could not be committed');
        throw new ExportBusyError();
      } finally {
        place.release();
      }
    },
  };
}
