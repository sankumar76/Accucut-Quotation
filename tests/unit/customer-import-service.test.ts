import { describe, expect, it, vi } from 'vitest';

import { ImportRefusedError } from '@/lib/errors';
import { customerImportPreviewSchema, type ImportPreviewRow, type ImportPreviewTotals } from '@/lib/masters/customer-import-preview';
import type { WorkbookReading } from '@/lib/masters/customer-import-reading';
import { ExportBusyError } from '@/lib/errors';
import { ExportThreadError, type ExportBuilder, type ExportPlace } from '@/server/export/thread-runner';
import { createCustomerImportService, type PreviewPlanner } from '@/server/services/customer-import-service';
import { verifyImportToken } from '@/server/services/customer-import-token';

import { buildCustomerWorkbook, recordShapedRows } from '../support/customer-workbook';
import { buildZip } from '../support/zip-writer';

/**
 * The customer import's preview service (STORY-14.02 AC-1, AC-2, AC-9; ADR-023 decisions 1 and 2) with a fake place and a fake planner: the order of the steps, what is refused and with which code, that the place is
 * always given back, and what the token holds. The real thread is in `tests/unit/export/read-thread.test.ts`.
 */

const SECRET = 'invented-secret-for-tests-only-0123456789abcdef';
const ACTOR = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-13T10:00:00.000Z');

const READ: Extract<WorkbookReading, { outcome: 'read' }> = { outcome: 'read', howRead: { ignoredColumns: [], shortNameReadAsCode: false }, rows: [] };

/** Two rows, so the token holds one letter for each: a row with no change (n) and a problem row (p). */
const ROWS: ReadonlyArray<ImportPreviewRow> = [
  { kind: 'noChange', excelRow: 2, shortName: 'EXAMPLE1', name: 'Example One', warnings: [] },
  { kind: 'problem', excelRow: 3, shortName: null, name: null, reasons: [{ code: 'P01', column: 'Customer Code' }] },
];

const TOTALS: ImportPreviewTotals = {
  rowsRead: 2,
  toAdd: 0,
  toUpdate: 0,
  toRestore: 0,
  noChange: 1,
  problemRows: 1,
  rowsWithWarnings: 0,
  clearedFields: 2,
  customersWithClearedFields: 1,
  removedNumbers: 1,
  customersWithRemovedNumbers: 1,
  spellingChanges: 0,
};

function fakePlace(read: ExportPlace['read']): { builder: ExportBuilder; released: () => number; admitted: () => number } {
  let released = 0;
  let admitted = 0;
  const place: ExportPlace = { build: () => Promise.reject(new Error('not used')), buildCustomerList: () => Promise.reject(new Error('not used')), read, release: () => void (released += 1) };
  return { builder: { admit: () => (admitted += 1, place) }, released: () => released, admitted: () => admitted };
}

const planner = (): PreviewPlanner & { plan: ReturnType<typeof vi.fn> } => ({
  plan: vi.fn(() => Promise.resolve({ rows: ROWS, totals: TOTALS, previewedAt: NOW })),
});

async function validFile(): Promise<Uint8Array<ArrayBuffer>> {
  return buildCustomerWorkbook(recordShapedRows(2));
}

describe('previewing a file', () => {
  it('reads in a place, plans, and answers with a token that holds the totals and the intents the confirm will check', async () => {
    const { builder, released } = fakePlace(() => Promise.resolve(READ));
    const plans = planner();
    const service = createCustomerImportService({ builder, planner: plans, authSecret: SECRET, newId: () => '22222222-2222-4222-8222-222222222222' });
    const answer = await service.preview({ actorId: ACTOR }, await validFile());

    expect(customerImportPreviewSchema.safeParse(answer).success).toBe(true);
    expect(plans.plan).toHaveBeenCalledWith(READ);
    expect(released()).toBe(1);
    expect(answer.previewId).toBe('22222222-2222-4222-8222-222222222222');
    const checked = verifyImportToken(answer.token, SECRET, ACTOR, new Date(NOW.getTime() + 60_000));
    expect(checked).toMatchObject({ ok: true, claims: { clearedFields: 2, removedNumbers: 1, restored: 0, actorId: ACTOR, intents: 'np', v: 2 } });
    expect(answer.expiresAt).toBe(new Date(NOW.getTime() + 30 * 60_000).toISOString());
  });

  it('the token is for the Admin who asked: another Admin cannot use it', async () => {
    const { builder } = fakePlace(() => Promise.resolve(READ));
    const answer = await createCustomerImportService({ builder, planner: planner(), authSecret: SECRET, newId: () => '22222222-2222-4222-8222-222222222222' }).preview({ actorId: ACTOR }, await validFile());
    expect(verifyImportToken(answer.token, SECRET, '33333333-3333-4333-8333-333333333333', NOW)).toEqual({ ok: false, reason: 'other-actor' });
  });

  it('a file that is not a zip is refused before a place is taken and before anything is read', async () => {
    const { builder, admitted } = fakePlace(() => Promise.reject(new Error('must not be read')));
    const plans = planner();
    const service = createCustomerImportService({ builder, planner: plans, authSecret: SECRET, newId: () => 'x' });
    await expect(service.preview({ actorId: ACTOR }, new TextEncoder().encode('Customer Code,Customer Name\n'))).rejects.toMatchObject({ code: 'IMPORT_FILE_UNREADABLE', httpStatus: 422 });
    expect(admitted()).toBe(0);
    expect(plans.plan).not.toHaveBeenCalled();
  });

  it('an archive that declares more than 64 entries or more than 20 MB is refused at the directory, before a place is taken', async () => {
    const { builder, admitted } = fakePlace(() => Promise.reject(new Error('must not be read')));
    const service = createCustomerImportService({ builder, planner: planner(), authSecret: SECRET, newId: () => 'x' });
    const many = buildZip(Array.from({ length: 65 }, (_, index) => ({ name: `p${index}.xml`, data: new Uint8Array([1]) })));
    const big = buildZip([{ name: 'xl/worksheets/sheet1.xml', data: new Uint8Array([1]), declaredSize: 21 * 1024 * 1024 }]);
    for (const archive of [many, big]) {
      await expect(service.preview({ actorId: ACTOR }, archive)).rejects.toMatchObject({ code: 'IMPORT_FILE_UNREADABLE' });
    }
    expect(admitted()).toBe(0);
  });

  it('a refusal from the reader keeps its own code and its details', async () => {
    const refusal: { code: 'IMPORT_HEADING_MISSING'; missing: string[]; extra: string[] } = { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] };
    const { builder, released } = fakePlace(() => Promise.resolve({ outcome: 'refused', refusal }));
    const plans = planner();
    const service = createCustomerImportService({ builder, planner: plans, authSecret: SECRET, newId: () => 'x' });
    const error = await service.preview({ actorId: ACTOR }, await validFile()).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ImportRefusedError);
    expect((error as ImportRefusedError).refusal).toEqual(refusal);
    expect(released()).toBe(1);
    expect(plans.plan).not.toHaveBeenCalled();
  });

  it.each(['failed', 'timeout'] as const)('a thread ended by its heap or its time (%s) is a file that cannot be opened, and the place is given back', async (reason) => {
    const { builder, released } = fakePlace(() => Promise.reject(new ExportThreadError(reason)));
    const service = createCustomerImportService({ builder, planner: planner(), authSecret: SECRET, newId: () => 'x' });
    await expect(service.preview({ actorId: ACTOR }, await validFile())).rejects.toMatchObject({ code: 'IMPORT_FILE_UNREADABLE', httpStatus: 422 });
    expect(released()).toBe(1);
  });

  it('a missing thread bundle is a fault of the install and stays a server error, not "your file is bad"', async () => {
    const { builder } = fakePlace(() => Promise.reject(new ExportThreadError('missing')));
    const service = createCustomerImportService({ builder, planner: planner(), authSecret: SECRET, newId: () => 'x' });
    await expect(service.preview({ actorId: ACTOR }, await validFile())).rejects.toBeInstanceOf(ExportThreadError);
  });

  it('a busy pool is 503 EXPORT_BUSY with Retry-After, and nothing is read', async () => {
    const plans = planner();
    const builder: ExportBuilder = {
      admit: () => {
        throw new ExportBusyError();
      },
    };
    const service = createCustomerImportService({ builder, planner: plans, authSecret: SECRET, newId: () => 'x' });
    await expect(service.preview({ actorId: ACTOR }, await validFile())).rejects.toMatchObject({ code: 'EXPORT_BUSY', httpStatus: 503 });
    expect(plans.plan).not.toHaveBeenCalled();
  });

  it('a planner that fails gives the place back already, and the failure is not turned into a refusal of the file', async () => {
    const { builder, released } = fakePlace(() => Promise.resolve(READ));
    const failing: PreviewPlanner = { plan: () => Promise.reject(new Error('database is down')) };
    const service = createCustomerImportService({ builder, planner: failing, authSecret: SECRET, newId: () => 'x' });
    await expect(service.preview({ actorId: ACTOR }, await validFile())).rejects.toThrow('database is down');
    expect(released()).toBe(1);
  });
});
