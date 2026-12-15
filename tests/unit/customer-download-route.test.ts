import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ExportBusyError, UnauthorizedError } from '@/lib/errors';
import type { AuthenticatedUser } from '@/server/auth/session';

/**
 * STORY-14.04 T2 and T8 (AQP-585 AC-1, AC-2, AC-3), the download route through the real `withRoute` and the real manifest, with the session and the download service replaced: the Admin alone and refused
 * before anything is read, the attachment with its fixed headers (`no-store`, the dated name, the count of customers for the page's words), no CSV, and a busy pool or a failed audit entry as 503 with a Retry-After
 * and no file.
 */

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), download: vi.fn() }));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('@/server/composition', () => ({ getCustomerDownloadService: () => ({ download: mocks.download }) }));

const { GET } = await import('@/app/api/v1/customers/export/route');

const APP_ORIGIN = 'https://portal.example.test';
const ADMIN: AuthenticatedUser = { id: 'u-admin', name: 'Invented Admin', email: 'admin@example.test', role: 'ADMIN', mustChangePassword: false };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FILE_NAME = 'Customer-Master-2026-12-12-1430.xlsx';
const FILE = { mime: XLSX, bytes: new Uint8Array([80, 75, 3, 4]), fileName: FILE_NAME, count: 7 };

const send = (): Promise<Response> => GET(new Request(`${APP_ORIGIN}/api/v1/customers/export`, { method: 'GET', headers: { origin: APP_ORIGIN } }));
const record = z.record(z.string(), z.unknown());

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  mocks.requireUser.mockReset().mockResolvedValue(ADMIN);
  mocks.download.mockReset().mockResolvedValue(FILE);
});

describe('the Admin gets the file', () => {
  it('answers 200 with an xlsx attachment of the dated name, private and no-store, with the count of customers and a request ID', async () => {
    const response = await send();
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe(XLSX);
    expect(response.headers.get('Content-Disposition')).toMatch(new RegExp(`^attachment; filename="${FILE_NAME}"`, 'u'));
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('X-Customer-Count')).toBe('7');
    expect(response.headers.get('X-Request-Id')).toMatch(/^req-[0-9a-f]{8}$/);
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([80, 75, 3, 4]);
    expect(mocks.download).toHaveBeenCalledWith({ actorId: 'u-admin', actorLabel: 'Invented Admin', requestId: expect.stringMatching(/^req-/u) });
  });

  it('is never a CSV or text, and no other name or type can be given', async () => {
    mocks.download.mockResolvedValue({ ...FILE, mime: 'text/csv' });
    expect((await send()).status).toBe(500);
    mocks.download.mockResolvedValue({ ...FILE, fileName: 'Customer-Master-EXPUMP.xlsx' });
    expect((await send()).status).toBe(500);
    mocks.download.mockResolvedValue({ ...FILE, fileName: FILE_NAME.replace('.xlsx', '.csv') });
    expect((await send()).status).toBe(500);
  });

  it('puts no header of the service in front of the fixed ones: the count is the only addition', async () => {
    const response = await send();
    expect([...response.headers.keys()].filter((name) => name.startsWith('x-')).sort()).toEqual(['x-content-type-options', 'x-customer-count', 'x-request-id']);
  });
});

describe('who may call, before anything is read', () => {
  it.each([
    ['a Lead', 'LEAD'],
    ['an Engineer', 'ENGINEER'],
  ] as const)('refuses %s with 403 and the service is not asked', async (_who, role) => {
    mocks.requireUser.mockResolvedValue({ ...ADMIN, id: 'u-other', role });
    const response = await send();
    expect(response.status).toBe(403);
    expect(mocks.download).not.toHaveBeenCalled();
    expect(response.headers.get('Content-Disposition')).toBeNull();
  });

  it('refuses a caller who is signed out with 401', async () => {
    mocks.requireUser.mockRejectedValue(new UnauthorizedError());
    const response = await send();
    expect(response.status).toBe(401);
    expect(mocks.download).not.toHaveBeenCalled();
  });
});

describe('when the file cannot be given', () => {
  it('a busy pool or an entry that could not be written is 503 EXPORT_BUSY with Retry-After and no file', async () => {
    mocks.download.mockRejectedValue(new ExportBusyError());
    const response = await send();
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('10');
    expect(response.headers.get('Content-Disposition')).toBeNull();
    expect(record.parse(await response.json())).toMatchObject({ code: 'EXPORT_BUSY' });
  });

  it('an unexpected fault is a plain 500 that carries no message of the fault', async () => {
    mocks.download.mockRejectedValue(new Error('customer Example Pumps could not be read'));
    const response = await send();
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('Example Pumps');
  });
});
