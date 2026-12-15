import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker, type WorkerOptions } from 'node:worker_threads';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bundleExportWorker } from '../../../scripts/lib/export-worker-bundle';
import type { CustomerListRow } from '@/lib/masters/customer-sheet-format';
import { BUILD_CUSTOMER_LIST_TASK } from '@/server/export/customer-list-model';
import { runExportThread, type ThreadMessage } from '@/server/export/thread-protocol';
import { createThreadBuilder, type StartThread } from '@/server/export/thread-runner';

import { assertCustomerListFormat } from '../../support/customer-list-readback';

/**
 * Building the customer list in the export thread (STORY-14.04, AQP-585 AC-1; sizing r7 3.9; ADR-017): the request thread never runs ExcelJS. The logic is `runExportThread`, called here in process with a fake port,
 * and the thread is also run for real from the bundle `scripts/build-export-worker.ts` makes, so a bundle that cannot write the list is found here. The list shares the two places of the export pool. Invented data.
 */

const customers: CustomerListRow[] = [
  { shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd', customerType: 'Direct', address: '1 Example Road', state: 'Exampleland', pincode: '012345', country: 'India', phones: ['00000 00001', '00000 00002'], email: 'sales@example.invalid', gstin: '22EXPMP0001A1Z5' },
  { shortName: 'EXVALVE', name: 'Example Valves Ltd', customerType: null, address: null, state: null, pincode: null, country: null, phones: [], email: null, gstin: null },
];

describe('runExportThread given a build-customer-list task (the thread entry\'s only logic)', () => {
  it('posts the file once, with its buffer transferred, and the file is the format of record', async () => {
    const posted: Array<{ message: ThreadMessage; transfer: ArrayBuffer[] | undefined }> = [];
    await runExportThread({ postMessage: (message, transfer) => void posted.push({ message, transfer }) }, { task: BUILD_CUSTOMER_LIST_TASK, customers });
    expect(posted).toHaveLength(1);
    const message = posted[0]?.message;
    if (message === undefined || !message.ok || !('bytes' in message)) throw new Error('The thread did not post a file.');
    expect(posted[0]?.transfer).toHaveLength(1);
    await assertCustomerListFormat(message.bytes, customers);
  });

  it('refuses a customer with a key the file does not hold (a rate, an ID): the kind of failure only, nothing is built', async () => {
    const posted: ThreadMessage[] = [];
    await runExportThread({ postMessage: (message) => void posted.push(message) }, { task: BUILD_CUSTOMER_LIST_TASK, customers: [{ ...customers[0], rates: ['1.00'] }] });
    expect(posted).toEqual([{ ok: false, errorName: 'InvalidModel' }]);
  });

  it('refuses a task whose customers are not a list', async () => {
    const posted: ThreadMessage[] = [];
    await runExportThread({ postMessage: (message) => void posted.push(message) }, { task: BUILD_CUSTOMER_LIST_TASK, customers: 'x' });
    expect(posted).toEqual([{ ok: false, errorName: 'InvalidModel' }]);
  });
});

describe('the build, run for real from the thread\'s bundle', () => {
  let scratch = '';
  let bundle = '';

  beforeAll(() => {
    scratch = mkdtempSync(join(tmpdir(), 'customer-list-thread-'));
    bundle = bundleExportWorker(process.cwd(), join(scratch, 'export-worker.mjs'));
  }, 120_000);

  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  it('builds the list in its own thread, and the file is the format of record', async () => {
    const place = createThreadBuilder({ entry: bundle }).admit(0);
    try {
      await assertCustomerListFormat(await place.buildCustomerList({ customers }), customers);
    } finally {
      place.release();
    }
  }, 60_000);

  it('starts the thread with the build\'s heap (512 MB), and hands it the customers and no path', async () => {
    const seen: WorkerOptions[] = [];
    const startThread: StartThread = (entry, given) => {
      seen.push(given);
      return new Worker(entry, given);
    };
    const place = createThreadBuilder({ entry: bundle, startThread }).admit(0);
    await place.buildCustomerList({ customers });
    place.release();
    expect(seen[0]?.resourceLimits).toEqual({ maxOldGenerationSizeMb: 512 });
    expect(seen[0]?.workerData).toMatchObject({ task: BUILD_CUSTOMER_LIST_TASK, customers });
  }, 60_000);

  it('shares its two places with the exports and the import: a busy pool is the same 503 EXPORT_BUSY, and the place is given back', () => {
    const builder = createThreadBuilder({ entry: bundle, maxThreads: 1 });
    const first = builder.admit(0);
    expect(() => builder.admit(0)).toThrow(expect.objectContaining({ code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 }));
    first.release();
    expect(() => builder.admit(0).release()).not.toThrow();
  });

  it('a place is for one task: building the list twice, or after a release, is refused', async () => {
    const place = createThreadBuilder({ entry: bundle }).admit(0);
    await place.buildCustomerList({ customers });
    await expect(place.buildCustomerList({ customers })).rejects.toThrow('already used');
    place.release();
    await expect(place.buildCustomerList({ customers })).rejects.toThrow('released or already used');
  }, 60_000);

  it('a thread that cannot start is a 500 EXPORT_THREAD_MISSING, never a file built on the main thread', async () => {
    const place = createThreadBuilder({ entry: join(scratch, 'not-there.mjs') }).admit(0);
    await expect(place.buildCustomerList({ customers })).rejects.toMatchObject({ code: 'EXPORT_THREAD_MISSING', httpStatus: 500 });
    place.release();
  });
});
