import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTransactionHandle } from '@/server/repositories/transaction';

import { defined } from '../support/defined';
import { revertPreviewWorldOf } from '../support/fake-revert-preview';
import { HARNESS_PASSWORD } from '../support/harness-password';
import { inputAfterAx } from '../support/insert-specs';
import { SEED_PROCESS_ITEMS } from '../support/seed-config';
import { harness, holdSessionClock, releaseSessionClock } from '../support/session-harness';

/**
 * AQP-672 (CR-03 C3-3b; ADR-022 Addendum 1 point 1) through the real `withRoute`, the real session, the real preview service over the in-memory registry and checkpoints: **`GET /api/v1/config/checkpoints/{id}/revert-preview`**.
 * AC-C33b-1 (it asks and writes nothing), AC-C33b-2 (the order and the only errors), AC-C33b-3 (the answer is a strict object that the revert's own answer agrees with), AC-C33b-5 (a configuration only target) and AC-C33b-8
 * (the Admin alone; no log line). The in-memory world holds no master data, so every checkpoint here is configuration only; what the preview does with master data, the estimate counts, the read-only transaction and the
 * timing are `tests/integration/config/checkpoint-revert-preview.test.ts`, against PostgreSQL. Every name and password is invented.
 */

const logged = vi.hoisted(() => ({ info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() }));

vi.mock('next-auth', async () => ({ getServerSession: (await import('../support/session-harness')).harness.getServerSession }));
vi.mock('next/headers', async () => ({ headers: (await import('../support/session-harness')).harness.headers }));
vi.mock('next/navigation', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return { redirect: shared.redirect, forbidden: shared.forbidden, notFound: shared.notFound };
});
vi.mock('next/server', () => ({ connection: () => Promise.resolve() }));
vi.mock('@/lib/logger', () => ({ logger: logged }));
vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), cache: <T>(fn: T): T => fn }));
vi.mock('@/server/composition', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return {
    getAuthOptions: () => ({}),
    getUserRepository: () => shared.users,
    getUserService: () => shared.userService,
    getConfigReadService: () => shared.configReadService,
    getConfigCheckpointService: () => shared.configCheckpointService,
    getConfigRevertPreviewService: () => revertPreviewWorldOf(shared).service,
  };
});

const ORIGIN = 'https://portal.example.test';
const checkpointsRoute = await import('@/app/api/v1/config/checkpoints/route');
const revertRoute = await import('@/app/api/v1/config/checkpoints/[id]/revert/route');
const previewRoute = await import('@/app/api/v1/config/checkpoints/[id]/revert-preview/route');

const UNKNOWN_CHECKPOINT_ID = '00000000-0000-4000-8000-0ddd0000dead';
const CUTTING_RATE_ID = defined(SEED_PROCESS_ITEMS.find((item) => item.name === 'Cutting-Rate-per-Sec')).id;
const record = z.record(z.string(), z.unknown());
const asJson = async (response: Response) => record.parse(await response.json());
const headers = { origin: ORIGIN, 'content-type': 'application/json' };

const preview = (id: string, query = ''): Promise<Response> =>
  previewRoute.GET(new Request(`${ORIGIN}/api/v1/config/checkpoints/${id}/revert-preview${query}`, { method: 'GET', headers: { origin: ORIGIN } }), { params: Promise.resolve({ id }) });
const revert = (id: string, body: unknown): Promise<Response> =>
  revertRoute.POST(new Request(`${ORIGIN}/api/v1/config/checkpoints/${id}/revert`, { method: 'POST', headers, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const save = (name: string): Promise<Response> => checkpointsRoute.POST(new Request(`${ORIGIN}/api/v1/config/checkpoints`, { method: 'POST', headers, body: JSON.stringify({ name }) }));

const adminCaller = () => ({ user: { id: harness.idOf.ADMIN, name: 'Invented Admin', role: 'ADMIN' as const }, requestId: 'req-0000a0a0' });
const world = () => revertPreviewWorldOf(harness);
const logLines = () => Object.values(logged).flatMap((fn) => fn.mock.calls);

/** What a preview must leave as it was: the audit log, the checkpoints, the step-up throttle, the configuration versions. */
async function written() {
  return {
    audit: harness.auditWorld.audit.committed.length,
    checkpoints: harness.checkpointRepository.rows.length,
    versions: (await harness.configRepository.findLatestRef())?.number,
    throttles: JSON.stringify([...harness.throttles.rows]),
  };
}

beforeAll(holdSessionClock);
afterAll(releaseSessionClock);
beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ORIGIN);
  harness.signInAs('ADMIN');
  for (const fn of Object.values(logged)) fn.mockClear();
});

describe('AC-C33b-2 and AC-C33b-8: the Admin alone, and the order of the answers', () => {
  it('answers a Lead and an Engineer the fixed 403 and a signed-out caller 401, before the checkpoint is looked at: no transaction is opened', async () => {
    const opened = world().calls.transactions.length;
    for (const role of ['LEAD', 'ENGINEER'] as const) {
      harness.signInAs(role);
      const response = await preview(UNKNOWN_CHECKPOINT_ID);
      expect(response.status).toBe(403);
      expect(await asJson(response)).toMatchObject({ code: 'FORBIDDEN' });
    }
    harness.signInAs(null);
    expect((await preview(UNKNOWN_CHECKPOINT_ID)).status).toBe(401);
    expect(world().calls.transactions).toHaveLength(opened);
  });

  it('has the GET method only, and refuses an ID that is no UUID with 422', async () => {
    expect(Object.keys(previewRoute)).toEqual(['GET']);
    expect((await preview('not-a-uuid')).status).toBe(422);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for a checkpoint that is none, in the sentence of the revert\'s own 404', async () => {
    const response = await preview(UNKNOWN_CHECKPOINT_ID);
    expect(response.status).toBe(404);
    const body = await asJson(response);
    expect(body).toMatchObject({ code: 'CHECKPOINT_NOT_FOUND' });
    const reverted = await revert(UNKNOWN_CHECKPOINT_ID, { password: HARNESS_PASSWORD, baseVersion: 1, baseMasterState: null });
    expect(reverted.status).toBe(404);
    expect({ ...(await asJson(reverted)), requestId: undefined }).toEqual({ ...body, requestId: undefined });
  });
});

describe('AC-C33b-3 and AC-C33b-5: the answer for a configuration only checkpoint', () => {
  let checkpointId = '';

  it('answers nothing-to-revert for the current content: a strict object, masters, estimates and refusals null, the base with a null master state', async () => {
    expect((await save('Invented Preview First')).status).toBe(201);
    checkpointId = defined(harness.checkpointRepository.rows[0]).id;
    const before = await written();
    const response = await preview(checkpointId);
    expect(response.status).toBe(200);
    const body = await asJson(response);
    expect(Object.keys(body).sort()).toEqual(['base', 'checkpoint', 'configuration', 'estimates', 'masters', 'outcome', 'refusals']);
    expect(body).toEqual({
      checkpoint: { id: checkpointId, name: 'Invented Preview First', scope: 'configuration-only' },
      outcome: 'nothing-to-revert',
      base: { version: 1, masterState: null },
      configuration: null,
      masters: null,
      estimates: null,
      refusals: null,
    });
    expect(await written()).toEqual(before);
  });

  it('answers ready for a changed configuration with the copy the revert will make, and the revert then makes exactly that copy', async () => {
    await harness.configStructureService.insertFields(adminCaller(), { spec: inputAfterAx({ label: 'Invented Preview Input' }), baseVersion: 1 });
    const before = await written();
    const answered = await asJson(await preview(checkpointId));
    expect(answered).toMatchObject({ outcome: 'ready', base: { version: 2, masterState: null }, configuration: { copiedFrom: 1, newVersion: 3 }, masters: null, estimates: null, refusals: null });
    expect(await written()).toEqual(before);

    // The same call twice is the same answer, and it still writes nothing (a preview repeats as often as the window is opened).
    expect(await asJson(await preview(checkpointId))).toEqual(answered);
    expect(await written()).toEqual(before);

    const reverted = await asJson(await revert(checkpointId, { password: HARNESS_PASSWORD, baseVersion: 2, baseMasterState: null }));
    expect(reverted).toMatchObject({ scope: 'configuration-only', configuration: { copiedFrom: 1, version: 3 } });
  });

  it('opens one REPEATABLE READ transaction per preview, makes it read only first, asks no password and writes no audit entry', async () => {
    const opened = world().calls.transactions.length;
    const readOnly = world().calls.readOnly;
    const entries = harness.auditWorld.audit.committed.length;
    const attempts = JSON.stringify([...harness.throttles.rows]);
    expect((await preview(checkpointId)).status).toBe(200);
    expect(world().calls.transactions.slice(opened)).toEqual([{ isolation: 'repeatable-read' }]);
    expect(world().calls.readOnly).toBe(readOnly + 1);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(JSON.stringify([...harness.throttles.rows])).toBe(attempts);
    expect(logLines()).toEqual([]);
  });

  it('answers a refusal as a 200 with the field letters and labels of the target that reads a rate the Process Master lost, and no rate name; the revert then answers it 422', async () => {
    // The revert above made version 3 a copy of version 1, so a new field makes the content differ again (version 4); then the Process Master loses a rate that version 1 reads.
    await harness.configStructureService.insertFields(adminCaller(), { spec: inputAfterAx({ label: 'Invented Second Input' }), baseVersion: 3 });
    expect(await harness.masters.deleteProcessItem(CUTTING_RATE_ID, createTransactionHandle())).toBe(true);
    const response = await preview(checkpointId);
    expect(response.status).toBe(200);
    const text = await response.text();
    const body = record.parse(JSON.parse(text));
    expect(body).toMatchObject({ outcome: 'refused', configuration: null, masters: null, estimates: null });
    const refusals = z
      .strictObject({
        materialsInUse: z.strictObject({ total: z.number(), rows: z.array(z.unknown()) }),
        nameCollisions: z.strictObject({ total: z.number(), rows: z.array(z.unknown()) }),
        fieldsWithoutRate: z.strictObject({ total: z.number().min(1), rows: z.array(z.strictObject({ letter: z.string(), label: z.string() })).min(1).max(10) }),
      })
      .parse(body['refusals']);
    expect(refusals.materialsInUse.total).toBe(0);
    expect(text).not.toContain('Cutting-Rate-per-Sec');
    const reverted = await revert(checkpointId, { password: 'Not-the-right-1!', baseVersion: 4, baseMasterState: null });
    expect(reverted.status).toBe(422);
    expect(await asJson(reverted)).toMatchObject({ code: 'REVERT_REFUSED' });
  });
});

describe('AC-C33b-8: nothing is logged and the source holds no logger', () => {
  it('the preview\'s three source files name no logger and no console, so no master state, count or name can reach a log line from them', () => {
    const root = process.cwd();
    for (const file of ['src/server/services/config-revert-preview-service.ts', 'src/server/repositories/revert-preview-repository.ts', 'src/app/api/v1/config/checkpoints/[id]/revert-preview/route.ts']) {
      const source = readFileSync(join(root, file), 'utf8');
      expect(source, file).not.toMatch(/\blogger\b|\bconsole\./);
    }
  });

  it('the service names no step-up or audit service and the repository holds no write statement and no row lock: a preview has nothing to ask and nothing to record, and its reads are three SELECTs (the customers the open estimates name, the open count, the uses of the removed materials)', () => {
    const root = process.cwd();
    const service = readFileSync(join(root, 'src/server/services/config-revert-preview-service.ts'), 'utf8');
    expect(service).not.toMatch(/step-up-service|verifyStepUp|audit-service|audit\.record/);
    // The code without its comments: the header names the statements it does not make.
    const repository = readFileSync(join(root, 'src/server/repositories/revert-preview-repository.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(repository).not.toMatch(/INSERT INTO|UPDATE \w+ SET|DELETE FROM|TRUNCATE|FOR SHARE|FOR UPDATE|\$executeRaw`/);
    expect(repository.match(/\$queryRaw`/g)).toHaveLength(3);
    expect(repository.match(/\$executeRawUnsafe\(/g)).toHaveLength(1);
    expect(repository.match(/GROUP BY o\.status/g)).toHaveLength(1);
  });
});
