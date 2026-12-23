import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker, type WorkerOptions } from 'node:worker_threads';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bundleExportWorker } from '../../../scripts/lib/export-worker-bundle';
import { checkZipDirectory } from '@/lib/masters/customer-import-zip';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';
import { READ_CUSTOMER_WORKBOOK_TASK, runExportThread, type ThreadMessage } from '@/server/export/thread-protocol';
import { createThreadBuilder, ExportThreadError, type ExportBuilder, type StartThread } from '@/server/export/thread-runner';
import type { WorkbookReading } from '@/lib/masters/customer-import-reading';

import { buildCustomerWorkbook, recordShapedRows } from '../../support/customer-workbook';
import { lyingBomb, minimalWorkbook, traversalWorkbook } from '../../support/hostile-archives';

/**
 * Reading an uploaded customer workbook in the export thread (STORY-14.02 AC-2; sizing r7 3.2, 3.3.1; DL-645 (5); risk R-C4-3). The logic is `runExportThread`, called here in process with a fake port, and the thread is
 * also run for real, from the bundle `scripts/build-export-worker.ts` makes, so a bundle that cannot read, a heap limit that is not passed and an archive that lies about its directory are found here.
 */

async function readOnce(builder: ExportBuilder, bytes: Uint8Array<ArrayBuffer>): Promise<WorkbookReading> {
  const place = builder.admit(0);
  try {
    return await place.read(bytes);
  } finally {
    place.release();
  }
}

describe('runExportThread given a read task (the thread entry\'s only logic)', () => {
  it('posts the reading once, with no buffer transferred', async () => {
    const posted: Array<{ message: ThreadMessage; transfer: ArrayBuffer[] | undefined }> = [];
    const bytes = await buildCustomerWorkbook(recordShapedRows(3));
    await runExportThread({ postMessage: (message, transfer) => void posted.push({ message, transfer }) }, { task: READ_CUSTOMER_WORKBOOK_TASK, bytes });
    expect(posted).toHaveLength(1);
    expect(posted[0]?.transfer).toBeUndefined();
    const message = posted[0]?.message;
    expect(message !== undefined && message.ok && 'reading' in message ? message.reading.outcome : 'no reading').toBe('read');
  });

  it('answers a refusal of the file as a reading, not as a failure', async () => {
    const posted: ThreadMessage[] = [];
    await runExportThread({ postMessage: (message) => void posted.push(message) }, { task: READ_CUSTOMER_WORKBOOK_TASK, bytes: new Uint8Array([1, 2, 3]) });
    expect(posted).toEqual([{ ok: true, reading: { outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } } }]);
  });

  it('does not take a task whose bytes are not bytes for a read: it is read as an export model, which it is not', async () => {
    const posted: ThreadMessage[] = [];
    await runExportThread({ postMessage: (message) => void posted.push(message) }, { task: READ_CUSTOMER_WORKBOOK_TASK, bytes: 'not bytes' });
    expect(posted).toEqual([{ ok: false, errorName: 'InvalidModel' }]);
  });
});

describe('the read task, run for real from the thread\'s bundle', () => {
  let scratch = '';
  let bundle = '';

  beforeAll(() => {
    scratch = mkdtempSync(join(tmpdir(), 'read-thread-'));
    bundle = bundleExportWorker(process.cwd(), join(scratch, 'export-worker.mjs'));
  }, 120_000);

  afterAll(() => rmSync(scratch, { recursive: true, force: true }));

  it('reads an invented workbook in its own thread, and gives the same reading as the reader does in process', async () => {
    const bytes = await buildCustomerWorkbook(recordShapedRows(25));
    const inThread = await readOnce(createThreadBuilder({ entry: bundle }), bytes);
    expect(inThread).toEqual(await readCustomerWorkbook(bytes));
    expect(inThread.outcome === 'read' ? inThread.rows : []).toHaveLength(25);
  }, 60_000);

  it('starts the thread with a heap of 256 MB by default, the heap it is given when it is given one, and a young generation and a stack that are bounded as well (sizing 3.2)', async () => {
    const seen: WorkerOptions[] = [];
    const startThread: StartThread = (entry, given) => {
      seen.push(given);
      return new Worker(entry, given);
    };
    const bytes = await buildCustomerWorkbook(recordShapedRows(2));
    await readOnce(createThreadBuilder({ entry: bundle, startThread }), bytes);
    await readOnce(createThreadBuilder({ entry: bundle, startThread, readHeapLimitMb: 128 }), bytes);
    expect(seen.map((given) => given.resourceLimits)).toEqual([
      { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32, stackSizeMb: 4 },
      { maxOldGenerationSizeMb: 128, maxYoungGenerationSizeMb: 32, stackSizeMb: 4 },
    ]);
    // The thread is given the bytes and never a path, and nothing is transferred away from the caller.
    expect(seen[0]?.workerData).toMatchObject({ task: READ_CUSTOMER_WORKBOOK_TASK });
    expect(seen[0]?.transferList).toEqual([]);
    expect(bytes.byteLength).toBeGreaterThan(0);
  }, 60_000);

  it('shares its places with the exports: a third at once is the same 503 EXPORT_BUSY, and the place is given back (ADR-017)', async () => {
    const builder = createThreadBuilder({ entry: bundle, maxThreads: 1 });
    const first = builder.admit(0);
    expect(() => builder.admit(0)).toThrow(expect.objectContaining({ code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 }));
    first.release();
    expect(() => builder.admit(0).release()).not.toThrow();
  });

  it('a place is for one task: reading twice in one place is refused', async () => {
    const place = createThreadBuilder({ entry: bundle }).admit(0);
    const bytes = await buildCustomerWorkbook(recordShapedRows(1));
    await place.read(bytes);
    await expect(place.read(bytes)).rejects.toThrow('already used');
    place.release();
  }, 60_000);

  it('reads an archive with a ../ entry name and a sibling-prefix entry name as an ordinary workbook, and writes nothing outside memory (DL-645 (5))', async () => {
    const archive = traversalWorkbook();
    expect(checkZipDirectory(archive).ok).toBe(true);
    const cwdBefore = readdirSync(process.cwd()).sort();
    const parentBefore = readdirSync(join(process.cwd(), '..')).sort();

    const reading = await readOnce(createThreadBuilder({ entry: bundle }), archive);
    expect(reading.outcome).toBe('read');

    expect(readdirSync(process.cwd()).sort()).toEqual(cwdBefore);
    expect(readdirSync(join(process.cwd(), '..')).sort()).toEqual(parentBefore);
    for (const marker of ['invented-escape-marker.txt', 'invented-escape-marker-2.txt', 'invented-absolute-marker.txt']) {
      expect(existsSync(join(process.cwd(), '..', marker))).toBe(false);
      expect(existsSync(join(process.cwd(), marker))).toBe(false);
      expect(existsSync(join(scratch, marker))).toBe(false);
      expect(existsSync(join(tmpdir(), marker))).toBe(false);
    }
  }, 60_000);

  it('ends a thread that outgrows its heap on an archive that lies about its directory, as that thread\'s failure alone, and the process goes on (R-C4-3)', async () => {
    // About 17 MB of sheet XML: under the 20 MB cap of the inflate check, so only the thread's own heap ceiling can stop it.
    const bomb = lyingBomb(88_000);
    // It passes the cheap check, because the directory lies.
    expect(checkZipDirectory(bomb).ok).toBe(true);
    const builder = createThreadBuilder({ entry: bundle, readHeapLimitMb: 16, readTimeoutMs: 25_000 });
    const outcome = await readOnce(builder, bomb).catch((error: unknown) => error);
    expect(outcome).toBeInstanceOf(ExportThreadError);
    expect(['failed', 'timeout']).toContain((outcome as ExportThreadError).reason);
    // The process is alive, and the next honest file is read. It is read with the default ceiling, not the 16 MB one: a three-row workbook needs most of 16 MB for the reader's own modules (a probe read it down to 12 MB here and
    // failed at 8), so on a machine whose runtime starts a little larger the honest read ran out of heap, and CI failed on that and not on the bomb. The ceiling is the bomb's alone.
    const honest = await readOnce(createThreadBuilder({ entry: bundle }), minimalWorkbook({ rows: 3 }));
    expect(honest.outcome).toBe('read');
  }, 90_000);

  it('a bomb past the 20 MB cap is refused by the inflate check inside the thread: the same answer as a file that cannot be opened, and no thread failure', async () => {
    const builder = createThreadBuilder({ entry: bundle });
    const reading = await readOnce(builder, lyingBomb(600_000));
    expect(reading).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } });
    expect((await readOnce(builder, minimalWorkbook({ rows: 2 }))).outcome).toBe('read');
  }, 60_000);

  it('stops a read that takes longer than its time, and gives the place back', async () => {
    const builder = createThreadBuilder({ entry: bundle, readTimeoutMs: 1, maxThreads: 1 });
    const outcome = await readOnce(builder, await buildCustomerWorkbook(recordShapedRows(50))).catch((error: unknown) => error);
    expect(outcome).toBeInstanceOf(ExportThreadError);
    expect(builder.admit(0).release).toBeTypeOf('function');
  }, 60_000);
});
