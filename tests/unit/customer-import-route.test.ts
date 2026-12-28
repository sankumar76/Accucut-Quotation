import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ExportBusyError, ImportRefusedError } from '@/lib/errors';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { AuthenticatedUser } from '@/server/auth/session';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';
import { STREAM_CHUNK_BYTES, streamedJsonBody } from '@/server/http/streamed-json';

import { buildCustomerWorkbook, inventedRow } from '../support/customer-workbook';
import { uploadForm } from '../support/pictures';

/**
 * STORY-14.02 T3 (AC-1, AC-2, AC-9, AC-10; sizing r7 3.1, 3.2, 3.5), the preview route through the real `withRoute` and the real manifest, with the session and the import service replaced:
 * the Admin alone, a refusal before a byte of the body is read, the 1 MB cap with its own code and words, `MALFORMED_UPLOAD` (ADR-023 decision 8), the problem body with the refusal, the streamed `no-store`
 * answer, and the one timing line that holds a route, a row count and milliseconds and nothing else.
 */

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), preview: vi.fn(), info: vi.fn() }));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn(), info: mocks.info, warn: vi.fn(), error: vi.fn() } }));
vi.mock('@/server/composition', () => ({ getCustomerImportService: () => ({ preview: mocks.preview }) }));

const { POST } = await import('@/app/api/v1/customers/import/preview/route');

const APP_ORIGIN = 'https://portal.example.test';
const ADMIN: AuthenticatedUser = { id: 'u-admin', name: 'Invented Admin', email: 'admin@example.test', role: 'ADMIN', mustChangePassword: false };
const LEAD: AuthenticatedUser = { ...ADMIN, id: 'u-lead', role: 'LEAD' };
const ENGINEER: AuthenticatedUser = { ...ADMIN, id: 'u-eng', role: 'ENGINEER' };
const URL_OF_ROUTE = `${APP_ORIGIN}/api/v1/customers/import/preview`;

const PREVIEW: CustomerImportPreview = {
  version: 2,
  token: 'invented.token',
  previewId: '22222222-2222-4222-8222-222222222222',
  previewedAt: '2026-12-13T10:00:00.000Z',
  expiresAt: '2026-12-13T10:30:00.000Z',
  totals: {
    rowsRead: 3,
    toAdd: 1,
    toUpdate: 1,
    toRestore: 0,
    noChange: 1,
    problemRows: 0,
    rowsWithWarnings: 0,
    clearedFields: 0,
    customersWithClearedFields: 0,
    removedNumbers: 0,
    customersWithRemovedNumbers: 0,
    spellingChanges: 0,
  },
  howRead: { ignoredColumns: [], shortNameReadAsCode: false },
  rows: [],
};

async function send(body: BodyInit | null, headers: Record<string, string> = {}): Promise<Response> {
  return POST(new Request(URL_OF_ROUTE, { method: 'POST', headers: { origin: APP_ORIGIN, ...headers }, ...(body === null ? {} : { body }) }));
}

const workbookForm = (bytes = new Uint8Array([80, 75, 3, 4])): FormData => uploadForm(bytes, 'example-customers.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
const record = z.record(z.string(), z.unknown());

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  mocks.requireUser.mockReset().mockResolvedValue(ADMIN);
  mocks.preview.mockReset().mockResolvedValue(PREVIEW);
  mocks.info.mockClear();
});

describe('the Admin gets the preview', () => {
  it('answers 200 with the preview as JSON, private and no-store, with a request ID', async () => {
    const response = await send(workbookForm());
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Request-Id')).toMatch(/^req-[0-9a-f]{8}$/);
    expect(await response.json()).toEqual(PREVIEW);
    expect(mocks.preview).toHaveBeenCalledWith({ actorId: 'u-admin' }, expect.any(Uint8Array));
  });

  it('logs one timing line with the route, the row count and the milliseconds, and nothing else (NFR-037, NFR-041)', async () => {
    await (await send(workbookForm())).text();
    const timing = mocks.info.mock.calls.filter(([, message]) => message === 'customer import preview timing');
    expect(timing).toHaveLength(1);
    const [fields, message] = timing[0] ?? [];
    expect(Object.keys(fields).sort()).toEqual(['ms', 'route', 'rows']);
    expect(fields).toMatchObject({ route: '/api/v1/customers/import/preview', rows: 3 });
    expect(fields.ms).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify([fields, message])).not.toMatch(/example-customers|invented\.token|u-admin/);
  });

  it('logs one summary line with the route, the request ID, the actor, the counts and the reason codes with their counts, and no value (AC-9, NFR-041)', async () => {
    mocks.preview.mockResolvedValue({
      ...PREVIEW,
      rows: [
        { kind: 'problem', excelRow: 5, shortName: 'CANARY-CODE-5', name: 'CANARY NAME 5', reasons: [{ code: 'P03', column: 'Customer Code', limit: 10 }, { code: 'P08', column: 'Address', limit: 100 }] },
        { kind: 'problem', excelRow: 6, shortName: 'CANARY-CODE-6', name: 'CANARY NAME 6', reasons: [{ code: 'P03', column: 'Customer Code', limit: 10 }] },
        { kind: 'add', excelRow: 7, shortName: 'EXOK', name: 'Example Ok', warnings: [{ code: 'W02', column: 'Pincode' }], fields: { customerType: null, address: null, state: null, pincode: 'CANARY-PIN-7', country: null, email: null, gstin: null }, phones: [] },
      ],
    });
    const response = await send(workbookForm());
    await response.text();
    const summary = mocks.info.mock.calls.filter(([, message]) => message === 'customer import preview summary');
    expect(summary).toHaveLength(1);
    const [fields, message] = summary[0] ?? [];
    expect(fields).toEqual({
      route: '/api/v1/customers/import/preview',
      requestId: response.headers.get('X-Request-Id'),
      actorId: 'u-admin',
      totals: PREVIEW.totals,
      reasonCodes: { P03: 2, P08: 1, W02: 1 },
    });
    expect(JSON.stringify([fields, message])).not.toMatch(/CANARY|example-customers|invented\.token/);
  });
});

describe('a workbook with merged cells (AQP-693)', () => {
  it('answers 422 with the merged ranges and no value of a cell, in the body or in a log line (NFR-041)', async () => {
    const bytes = await buildCustomerWorkbook([inventedRow({ address: 'CANARY-ADDRESS-693' })], { merges: ['E2:F2'] });
    mocks.preview.mockImplementation(async (_actor: unknown, sent: Uint8Array) => {
      const reading = await readCustomerWorkbook(sent);
      if (reading.outcome !== 'refused') throw new Error('The invented workbook was read.');
      throw new ImportRefusedError(reading.refusal);
    });
    const response = await send(workbookForm(bytes));
    const body = await response.text();
    expect(response.status).toBe(422);
    expect(JSON.parse(body)).toMatchObject({ code: 'IMPORT_MERGED_CELLS', refusal: { code: 'IMPORT_MERGED_CELLS', ranges: ['E2:F2'], count: 1 } });
    expect(body).not.toContain('CANARY');
    expect(JSON.stringify(mocks.info.mock.calls)).not.toContain('CANARY');
  });
});

describe('who may call, before a byte of the body is read', () => {
  it.each([
    ['a Lead', LEAD],
    ['an Engineer', ENGINEER],
  ])('refuses %s with 403 and reads nothing', async (_who, user) => {
    mocks.requireUser.mockResolvedValue(user);
    let pulled = 0;
    // A high-water mark of 0: nothing is pulled until something reads, so `pulled` is what the route read.
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          pulled += 1;
          controller.enqueue(new Uint8Array(1024));
        },
      },
      { highWaterMark: 0 },
    );
    const response = await POST(
      new Request(URL_OF_ROUTE, { method: 'POST', headers: { origin: APP_ORIGIN, 'content-type': 'multipart/form-data; boundary=x' }, body, duplex: 'half' } as RequestInit),
    );
    expect(response.status).toBe(403);
    expect(mocks.preview).not.toHaveBeenCalled();
    expect(pulled).toBe(0);
  });
});

describe('what is refused about the upload', () => {
  it('a file over 1 MB is 413 IMPORT_FILE_TOO_LARGE with the limit in the words, and the service is not asked', async () => {
    // Sent as a stream of 64 KB pieces with no length declared, as a browser may: the cap is on the bytes that arrive, and the reader stops when it is passed.
    const encoded = new Response(workbookForm(new Uint8Array(3 * 1024 * 1024)));
    const bytes = new Uint8Array(await encoded.arrayBuffer());
    let at = 0;
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (at >= bytes.byteLength) return controller.close();
          controller.enqueue(bytes.subarray(at, at + 65_536));
          at += 65_536;
        },
      },
      { highWaterMark: 0 },
    );
    const response = await POST(
      new Request(URL_OF_ROUTE, { method: 'POST', headers: { origin: APP_ORIGIN, 'content-type': encoded.headers.get('content-type') ?? '' }, body, duplex: 'half' } as RequestInit),
    );
    expect(at).toBeLessThan(bytes.byteLength);
    expect(response.status).toBe(413);
    expect(record.parse(await response.json())).toMatchObject({ code: 'IMPORT_FILE_TOO_LARGE', status: 413, title: 'The file is too large. The limit is 1 MB. Split the file and import each part.' });
    expect(mocks.preview).not.toHaveBeenCalled();
  });

  it('a body that is not one upload is 400 MALFORMED_UPLOAD (ADR-023 item 8), not MALFORMED_REQUEST', async () => {
    const none = await send(null);
    expect(none.status).toBe(400);
    expect(record.parse(await none.json())).toMatchObject({ code: 'MALFORMED_UPLOAD', status: 400 });
    const wrongField = await send(uploadForm(new Uint8Array([1]), 'a.xlsx', 'application/octet-stream', 'picture'));
    expect(record.parse(await wrongField.json())).toMatchObject({ code: 'MALFORMED_UPLOAD' });
    expect(mocks.preview).not.toHaveBeenCalled();
  });
});

describe('what the service refuses', () => {
  it('a file that cannot be imported is 422 with its code and the refusal in the problem body', async () => {
    mocks.preview.mockRejectedValue(new ImportRefusedError({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] }));
    const response = await send(workbookForm());
    expect(response.status).toBe(422);
    expect(response.headers.get('Content-Type')).toBe('application/problem+json');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(record.parse(await response.json())).toMatchObject({ code: 'IMPORT_HEADING_MISSING', status: 422, refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] } });
  });

  it('a busy pool is 503 EXPORT_BUSY with Retry-After', async () => {
    mocks.preview.mockRejectedValue(new ExportBusyError());
    const response = await send(workbookForm());
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('10');
    expect(record.parse(await response.json())).toMatchObject({ code: 'EXPORT_BUSY' });
  });

  it('an unexpected fault is a plain 500 that carries no message of the fault', async () => {
    mocks.preview.mockRejectedValue(new Error('customer Example Pumps could not be read'));
    const response = await send(workbookForm());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('Example Pumps');
  });
});

describe('the streamed answer', () => {
  async function chunksOf(stream: ReadableStream<Uint8Array>): Promise<Uint8Array[]> {
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    for (;;) {
      const next = await reader.read();
      if (next.done) return chunks;
      chunks.push(next.value);
    }
  }

  it('is cut into pieces of 1 MiB at most, joins back to the JSON, and tells its last byte once', async () => {
    const data = { rows: Array.from({ length: 30_000 }, (_, index) => ({ index, text: 'x'.repeat(100) })) };
    const done = vi.fn();
    const chunks = await chunksOf(streamedJsonBody(data, done));
    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) expect(chunk.byteLength).toBeLessThanOrEqual(STREAM_CHUNK_BYTES);
    const joined = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0));
    let at = 0;
    for (const chunk of chunks) {
      joined.set(chunk, at);
      at += chunk.byteLength;
    }
    expect(JSON.parse(new TextDecoder().decode(joined))).toEqual(data);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a small answer is one piece', async () => {
    expect(await chunksOf(streamedJsonBody({ ok: true }))).toHaveLength(1);
  });
});
