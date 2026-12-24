import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { defined } from '../support/defined';
import { HARNESS_PASSWORD } from '../support/harness-password';
import { harness, holdSessionClock, releaseSessionClock } from '../support/session-harness';

/**
 * CR-03 C3-8 (AQP-678), AC-C38-1 to AC-C38-5 through the real `withRoute`, the real session, the real Deleted-checkpoints service over the in-memory checkpoints, and the real step-up check with its real throttle: what the
 * Admin is sent for the list and the restore; what a Lead, an Engineer and a signed-out caller are sent instead; the status and code of each refusal; that the answers and the body are strict objects; and that the
 * password is in no answer, no audit entry and no log line. Which roles are allowed on every route is `tests/security/role-matrix.test.ts`, and the table, the guard, the transaction and the races against PostgreSQL are
 * `tests/integration/config/checkpoints-restore.test.ts`. Every name and password is invented.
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
    getDeletedCheckpointService: () => shared.deletedCheckpointService,
  };
});

const ORIGIN = 'https://portal.example.test';
const listRoute = await import('@/app/api/v1/config/checkpoints/deleted/route');
const restoreRoute = await import('@/app/api/v1/config/checkpoints/deleted/[id]/restore/route');
const purgeRoute = await import('@/app/api/v1/config/checkpoints/deleted/[id]/route');
const checkpointsRoute = await import('@/app/api/v1/config/checkpoints/route');

const WRONG = 'Not-the-right-1!';
const NO_SUCH_ID = '00000000-0000-4000-8000-00000000dead';
const record = z.record(z.string(), z.unknown());
const asJson = async (response: Response) => record.parse(await response.json());
const headers = { origin: ORIGIN, 'content-type': 'application/json' };

const list = (): Promise<Response> => listRoute.GET(new Request(`${ORIGIN}/api/v1/config/checkpoints/deleted`, { method: 'GET', headers: { origin: ORIGIN } }));
const restore = (id: string, body: unknown, over: Record<string, string> = {}): Promise<Response> =>
  restoreRoute.POST(new Request(`${ORIGIN}/api/v1/config/checkpoints/deleted/${id}/restore`, { method: 'POST', headers: { ...headers, ...over }, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const purge = (id: string, body: unknown, over: Record<string, string> = {}): Promise<Response> =>
  purgeRoute.DELETE(new Request(`${ORIGIN}/api/v1/config/checkpoints/deleted/${id}`, { method: 'DELETE', headers: { ...headers, ...over }, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const save = (name: string): Promise<Response> => checkpointsRoute.POST(new Request(`${ORIGIN}/api/v1/config/checkpoints`, { method: 'POST', headers, body: JSON.stringify({ name, confirmSameState: true }) }));
const idsOf = (rows: unknown): ReadonlyArray<string> => z.array(record).parse(rows).map((row) => z.string().parse(row['id']));
/** The IDs in the main list, and in Deleted checkpoints. The harness keeps its checkpoints from one test to the next, so a test looks for its own ID and counts nothing. */
const listedIds = async (): Promise<ReadonlyArray<string>> => idsOf((await asJson(await checkpointsRoute.GET(new Request(`${ORIGIN}/api/v1/config/checkpoints`, { method: 'GET', headers: { origin: ORIGIN } }))))['checkpoints']);
const deletedIds = async (): Promise<ReadonlyArray<string>> => idsOf((await asJson(await list()))['checkpoints']);

/** The wrong tries the throttle holds, over every key: a refusal that costs no try leaves it as it was. */
const triesSpent = (): number => [...harness.throttles.rows.values()].reduce((sum, row) => sum + row.failures, 0);

/** Saves a checkpoint by the real route and deletes it as the delete would (the fake hides the row). Returns its ID. */
async function deletedCheckpoint(name: string): Promise<string> {
  const id = z.string().parse((await asJson(await save(name)))['id']);
  harness.deletedCheckpointRepository.deleteForTest(id, 'Invented Deleter', new Date('2026-11-10T09:00:00.000Z'));
  return id;
}

beforeAll(holdSessionClock);
afterAll(releaseSessionClock);
beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ORIGIN);
  harness.signInAs('ADMIN');
  for (const fn of Object.values(logged)) fn.mockClear();
});

describe('AC-C38-5: the Admin alone', () => {
  const calls: ReadonlyArray<readonly [string, () => Promise<Response>, number]> = [
    ['GET /api/v1/config/checkpoints/deleted', () => list(), 200],
    ['POST /api/v1/config/checkpoints/deleted/{id}/restore', () => restore(NO_SUCH_ID, { password: HARNESS_PASSWORD }), 404],
    ['DELETE /api/v1/config/checkpoints/deleted/{id}', () => purge(NO_SUCH_ID, { password: HARNESS_PASSWORD }), 404],
  ];

  it.each(calls)('%s answers the Admin %s', async (_name, call, status) => {
    expect((await call()).status).toBe(status);
  });

  it.each(calls)('%s answers a Lead and an Engineer the fixed 403, with no name', async (_name, call) => {
    for (const role of ['LEAD', 'ENGINEER'] as const) {
      harness.signInAs(role);
      const response = await call();
      expect(response.status).toBe(403);
      expect(record.parse(await response.json())['code']).toBe('FORBIDDEN');
    }
  });

  it.each(calls)('%s answers a signed-out caller 401', async (_name, call) => {
    harness.signInAs(null);
    expect((await call()).status).toBe(401);
  });

  it('has only the method the story names on each route', () => {
    expect(Object.keys(listRoute).sort()).toEqual(['GET']);
    expect(Object.keys(restoreRoute).sort()).toEqual(['POST']);
    expect(Object.keys(purgeRoute).sort()).toEqual(['DELETE']);
  });
});

describe('AC-C38-1: the list', () => {
  it('holds each deleted checkpoint as a strict object with no snapshot, hash, nameInUse or takenBy', async () => {
    const before = (await deletedIds()).length;
    const id = await deletedCheckpoint('Invented bin one');
    const body = await asJson(await list());
    const rows = z.array(record).parse(body['checkpoints']);
    expect(rows).toHaveLength(before + 1);
    const mine = rows.find((row) => row['id'] === id);
    expect(Object.keys(defined(mine)).sort()).toEqual(['deletedAt', 'deletedBy', 'id', 'kind', 'matchesCurrent', 'name', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
    expect(mine).toMatchObject({ name: 'Invented bin one', deletedBy: 'Invented Deleter', deletedAt: '2026-11-10T09:00:00.000Z', kind: 'MANUAL', scope: 'configuration-and-masters', savedBy: 'Invented Admin' });
    expect(JSON.stringify(body)).not.toMatch(/snapshot|contentHash|nameInUse|takenBy/i);
  });

  it('writes no audit entry, takes no password and asks for no body', async () => {
    const entries = harness.auditWorld.audit.committed.length;
    const attempts = triesSpent();
    expect((await list()).status).toBe(200);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(triesSpent()).toBe(attempts);
  });
});

describe('AC-C38-2 and AC-C38-3: the restore', () => {
  it('answers 200 with the main list\'s row, writes one entry, and the checkpoint is listed again and no longer deleted', async () => {
    const id = await deletedCheckpoint('Invented Restore ME');
    expect(await listedIds()).not.toContain(id);
    const entries = harness.auditWorld.audit.committed.length;
    const response = await restore(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(200);
    const body = await asJson(response);
    expect(Object.keys(body)).toEqual(['checkpoint']);
    const row = record.parse(body['checkpoint']);
    expect(Object.keys(row).sort()).toEqual(['current', 'id', 'kind', 'name', 'protected', 'savedAt', 'savedBy', 'scope', 'versionId', 'versionNumber']);
    expect(row).toMatchObject({ id, name: 'Invented Restore ME', protected: false });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries + 1);
    expect(defined(harness.auditWorld.audit.committed.at(-1))).toMatchObject({ event: 'config.checkpoint_restored', objectType: 'config_checkpoint', objectId: id, objectLabel: 'Checkpoint "Invented Restore ME"' });
    expect(await listedIds()).toContain(id);
    expect(await deletedIds()).not.toContain(id);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for an unknown ID and for one that is listed, with no password try spent', async () => {
    const listed = z.string().parse((await asJson(await save('Invented still listed')))['id']);
    const tries = triesSpent();
    for (const id of [NO_SUCH_ID, listed]) {
      const response = await restore(id, { password: WRONG });
      expect(response.status).toBe(404);
      expect(await asJson(response)).toMatchObject({ code: 'CHECKPOINT_NOT_FOUND' });
    }
    expect(triesSpent()).toBe(tries);
  });

  it('refuses a body that is not exactly { password } 422 before anything is looked up, and an ID that is not a UUID', async () => {
    const id = await deletedCheckpoint('Invented strict body');
    for (const body of [{}, { password: HARNESS_PASSWORD, extra: 1 }, { password: '' }, { passwrd: HARNESS_PASSWORD }]) expect((await restore(id, body)).status).toBe(422);
    expect((await restore('not-an-id', { password: HARNESS_PASSWORD })).status).toBe(422);
    expect(await deletedIds()).toContain(id);
  });

  it('answers a wrong password 422 STEP_UP_FAILED with the fixed sentence, writes nothing, and holds no password anywhere', async () => {
    const id = await deletedCheckpoint('Invented wrong password');
    const entries = harness.auditWorld.audit.committed.length;
    const response = await restore(id, { password: WRONG });
    expect(response.status).toBe(422);
    const text = await response.text();
    expect(JSON.parse(text)).toMatchObject({ code: 'STEP_UP_FAILED', title: 'That password is not correct.' });
    expect(text).not.toContain(WRONG);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain(WRONG);
    expect(await listedIds()).not.toContain(id);
  });

  it('answers 409 CHECKPOINT_BUSY with the fixed sentence when another change holds the row, after the password, and writes nothing', async () => {
    const id = await deletedCheckpoint('Invented busy');
    harness.deletedCheckpointRepository.hold(id);
    const entries = harness.auditWorld.audit.committed.length;
    const response = await restore(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(409);
    expect(await asJson(response)).toMatchObject({ code: 'CHECKPOINT_BUSY', title: 'This checkpoint is in use by another change. Try again.' });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    harness.deletedCheckpointRepository.release(id);
    expect((await restore(id, { password: HARNESS_PASSWORD })).status).toBe(200);
  });

  it('keeps the password out of the answer, the audit entry and every log line', async () => {
    const id = await deletedCheckpoint('Invented no password');
    const response = await restore(id, { password: HARNESS_PASSWORD });
    expect(await response.text()).not.toContain(HARNESS_PASSWORD);
    expect(JSON.stringify(harness.auditWorld.audit.committed)).not.toContain(HARNESS_PASSWORD);
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain(HARNESS_PASSWORD);
  });

});

describe('AC-C38-3: five wrong passwords in a row lock the step-up, and nothing is restored', () => {
  // The wrong tries of the tests above must not count here: each test of this block starts from a clean throttle.
  beforeEach(() => harness.throttles.rows.clear());

  it('answers 429 STEP_UP_LOCKED with the fixed sentence from the sixth try, even with the right password, and restores nothing', async () => {
    const id = await deletedCheckpoint('Invented locked out');
    for (let attempt = 0; attempt < 5; attempt += 1) expect((await restore(id, { password: WRONG })).status).toBe(422);
    const locked = await restore(id, { password: HARNESS_PASSWORD });
    expect(locked.status).toBe(429);
    expect(await asJson(locked)).toMatchObject({ code: 'STEP_UP_LOCKED', title: 'Too many wrong passwords. Try again in 15 minutes.' });
    expect(await deletedIds()).toContain(id);
  });

  it('shares its lock with every other action that asks for the password (NFR-004): wrong tries made elsewhere count here', async () => {
    const id = await deletedCheckpoint('Invented shared lock');
    const caller = { user: { id: harness.idOf.ADMIN, name: 'Invented Admin', role: 'ADMIN' as const }, requestId: 'req-0000a0a0' };
    // Two wrong tries at the step-up that every other password action calls, then three at the restore: the sixth try is locked.
    for (let attempt = 0; attempt < 2; attempt += 1) await expect(harness.stepUpService.verifyStepUp(caller, WRONG)).rejects.toMatchObject({ code: 'STEP_UP_FAILED' });
    for (let attempt = 0; attempt < 3; attempt += 1) expect((await restore(id, { password: WRONG })).status).toBe(422);
    expect((await restore(id, { password: HARNESS_PASSWORD })).status).toBe(429);
    expect(await deletedIds()).toContain(id);
  });
});

describe('AC-C39-1 to AC-C39-3 and AC-C39-7: the permanent delete', () => {
  // The lock of the block above must not carry over: each test of this block starts from a clean throttle.
  beforeEach(() => harness.throttles.rows.clear());

  it('answers 204 with no body, writes one entry that names the checkpoint, and the checkpoint is in no list afterwards', async () => {
    const id = await deletedCheckpoint('Invented Purge ME');
    const entries = harness.auditWorld.audit.committed.length;
    const response = await purge(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(harness.auditWorld.audit.committed).toHaveLength(entries + 1);
    expect(defined(harness.auditWorld.audit.committed.at(-1))).toMatchObject({
      event: 'config.checkpoint_deleted',
      objectType: 'config_checkpoint',
      objectId: id,
      objectLabel: 'Checkpoint "Invented Purge ME"',
      after: { erased: true },
    });
    expect(await listedIds()).not.toContain(id);
    expect(await deletedIds()).not.toContain(id);
  });

  it('frees the name: the same name, in other capitals, can be saved again once the checkpoint is purged', async () => {
    const id = await deletedCheckpoint('Before AUDIT');
    expect((await save('before audit')).status).toBe(409);
    expect((await purge(id, { password: HARNESS_PASSWORD })).status).toBe(204);
    const again = await save('before audit');
    expect(again.status).toBe(201);
    expect(z.string().parse((await asJson(again))['id'])).not.toBe(id);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for an unknown ID, a listed checkpoint and one already purged, with no password try spent', async () => {
    const listed = z.string().parse((await asJson(await save('Invented still listed here')))['id']);
    const purged = await deletedCheckpoint('Invented purged once');
    expect((await purge(purged, { password: HARNESS_PASSWORD })).status).toBe(204);
    const tries = triesSpent();
    const entries = harness.auditWorld.audit.committed.length;
    for (const id of [NO_SUCH_ID, listed, purged]) {
      const response = await purge(id, { password: WRONG });
      expect(response.status).toBe(404);
      expect(await asJson(response)).toMatchObject({ code: 'CHECKPOINT_NOT_FOUND' });
    }
    expect(triesSpent()).toBe(tries);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
  });

  it('refuses a body that is not exactly { password } 422 before anything is looked up, and an ID that is not a UUID', async () => {
    const id = await deletedCheckpoint('Invented strict purge body');
    for (const body of [{}, { password: HARNESS_PASSWORD, extra: 1 }, { password: '' }, { passwrd: HARNESS_PASSWORD }]) expect((await purge(id, body)).status).toBe(422);
    expect((await purge('not-an-id', { password: HARNESS_PASSWORD })).status).toBe(422);
    expect(await deletedIds()).toContain(id);
  });

  it('answers a wrong password 422 STEP_UP_FAILED, writes nothing, leaves the checkpoint deleted and holds no password anywhere', async () => {
    const id = await deletedCheckpoint('Invented wrong purge password');
    const entries = harness.auditWorld.audit.committed.length;
    const response = await purge(id, { password: WRONG });
    expect(response.status).toBe(422);
    const text = await response.text();
    expect(JSON.parse(text)).toMatchObject({ code: 'STEP_UP_FAILED', title: 'That password is not correct.' });
    expect(text).not.toContain(WRONG);
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain(WRONG);
    expect(await deletedIds()).toContain(id);
  });

  it('answers 409 CHECKPOINT_BUSY with the fixed sentence when another change holds the row, after the password, and writes nothing', async () => {
    const id = await deletedCheckpoint('Invented purge busy');
    harness.deletedCheckpointRepository.hold(id);
    const entries = harness.auditWorld.audit.committed.length;
    const response = await purge(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(409);
    expect(await asJson(response)).toMatchObject({ code: 'CHECKPOINT_BUSY', title: 'This checkpoint is in use by another change. Try again.' });
    expect(harness.auditWorld.audit.committed).toHaveLength(entries);
    harness.deletedCheckpointRepository.release(id);
    expect((await purge(id, { password: HARNESS_PASSWORD })).status).toBe(204);
  });

  it('keeps the password out of the answer, the audit entry and every log line', async () => {
    const id = await deletedCheckpoint('Invented purge no password');
    const response = await purge(id, { password: HARNESS_PASSWORD });
    expect(await response.text()).not.toContain(HARNESS_PASSWORD);
    expect(JSON.stringify(harness.auditWorld.audit.committed)).not.toMatch(new RegExp(`${HARNESS_PASSWORD}|snapshot|rate|formula`, 'i'));
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain(HARNESS_PASSWORD);
  });
});

describe('AC-C39-4: five wrong passwords in a row lock the step-up, and nothing is deleted permanently', () => {
  beforeEach(() => harness.throttles.rows.clear());

  it('answers 429 STEP_UP_LOCKED from the sixth try, even with the right password, and deletes nothing; a restore is locked too (one shared lock)', async () => {
    const id = await deletedCheckpoint('Invented purge locked out');
    for (let attempt = 0; attempt < 5; attempt += 1) expect((await purge(id, { password: WRONG })).status).toBe(422);
    const locked = await purge(id, { password: HARNESS_PASSWORD });
    expect(locked.status).toBe(429);
    expect(await asJson(locked)).toMatchObject({ code: 'STEP_UP_LOCKED', title: 'Too many wrong passwords. Try again in 15 minutes.' });
    expect((await restore(id, { password: HARNESS_PASSWORD })).status).toBe(429);
    expect(await deletedIds()).toContain(id);
  });
});
