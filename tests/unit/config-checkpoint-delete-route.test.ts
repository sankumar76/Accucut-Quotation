import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { defined } from '../support/defined';
import { HARNESS_PASSWORD } from '../support/harness-password';
import { harness, holdSessionClock, releaseSessionClock } from '../support/session-harness';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-3, AC-C37-4, AC-C37-5 and AC-C37-8 through the real `withRoute`, the real session, the real checkpoint service over the in-memory registry and checkpoints, and the real step-up check with
 * its real throttle: `DELETE /api/v1/config/checkpoints/{id}` answers the Admin 204 with no body and the one entry; a Lead, an Engineer and a signed-out caller get the fixed refusals before the checkpoint is looked at;
 * each refusal has its status and code and costs no entry; the body is a strict object; the password is in no answer, entry or log line. Which roles are allowed on every route is `tests/security/role-matrix.test.ts`.
 * The table, the guards, the locks and the faults against PostgreSQL are `tests/integration/config/checkpoints-delete.test.ts`. Every name and password is invented.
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
    getConfigCheckpointService: () => shared.configCheckpointService,
  };
});

const ORIGIN = 'https://portal.example.test';
const route = await import('@/app/api/v1/config/checkpoints/[id]/route');

const WRONG = 'Not-the-right-1!';
const NO_ONE = '00000000-0000-4000-8000-0ddd0000ffff';
const record = z.record(z.string(), z.unknown());
const asJson = async (response: Response) => record.parse(await response.json());
const headers = { origin: ORIGIN, 'content-type': 'application/json' };

const remove = (id: string, body: unknown, over: Record<string, string> = {}): Promise<Response> =>
  route.DELETE(new Request(`${ORIGIN}/api/v1/config/checkpoints/${id}`, { method: 'DELETE', headers: { ...headers, ...over }, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });

const adminCaller = () => ({ user: { id: harness.idOf.ADMIN, name: 'Invented Admin', role: 'ADMIN' as const }, requestId: 'req-0000a0a0' });
const saved = async (name: string): Promise<string> => (await harness.configCheckpointService.saveCheckpoint(adminCaller(), { name, confirmSameState: true })).id;
const entries = () => harness.auditWorld.audit.committed.filter((entry) => entry.event === 'config.checkpoint_hidden');

beforeAll(holdSessionClock);
afterAll(releaseSessionClock);
beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ORIGIN);
  harness.signInAs('ADMIN');
  for (const fn of Object.values(logged)) fn.mockClear();
});

describe('AC-C37-8: the Admin alone', () => {
  it('has the one method the story names', () => {
    expect(Object.keys(route)).toEqual(['DELETE']);
  });

  it('answers a Lead and an Engineer the fixed 403 before the checkpoint is looked at, a signed-out caller 401, and hides nothing', async () => {
    const id = await saved('Invented Role Checkpoint');
    for (const role of ['LEAD', 'ENGINEER'] as const) {
      harness.signInAs(role);
      for (const target of [id, NO_ONE]) {
        const response = await remove(target, { password: HARNESS_PASSWORD });
        expect(response.status).toBe(403);
        const text = await response.text();
        expect(text).not.toContain('Invented Role Checkpoint');
        expect(record.parse(JSON.parse(text))['code']).toBe('FORBIDDEN');
      }
    }
    harness.signInAs(null);
    expect((await remove(id, { password: HARNESS_PASSWORD })).status).toBe(401);
    expect(harness.checkpointRepository.hidden.size).toBe(0);
    expect(entries()).toEqual([]);
  });

  it('refuses a delete from another origin before anything else', async () => {
    const id = await saved('Invented Origin Checkpoint');
    const response = await remove(id, { password: HARNESS_PASSWORD }, { origin: 'https://elsewhere.example.test' });
    expect(response.status).toBe(403);
    expect(await asJson(response)).toMatchObject({ code: 'ORIGIN_REFUSED' });
    expect(harness.checkpointRepository.hidden.has(id)).toBe(false);
  });
});

describe('AC-C37-3: the body, and the order of the refusals', () => {
  it.each([
    ['no body keys', {}],
    ['no password', { passwrd: 'x' }],
    ['an empty password', { password: '' }],
    ['a password that is no string', { password: 12 }],
    ['an unknown key beside the password', { password: HARNESS_PASSWORD, extra: true }],
  ])('refuses %s as a form error, asks for no password and hides nothing', async (_what, body) => {
    const id = await saved(`Invented Strict ${_what}`);
    expect((await remove(id, body)).status).toBe(422);
    expect(harness.checkpointRepository.hidden.has(id)).toBe(false);
  });

  it('refuses an ID that is no UUID as a form error', async () => {
    expect((await remove('not-a-uuid', { password: HARNESS_PASSWORD })).status).toBe(422);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for a checkpoint that is none, and 409 CHECKPOINT_PROTECTED for the original configuration, each with the password not asked for and no entry', async () => {
    harness.checkpointRepository.rows.push({
      id: '00000000-0000-4000-8000-0ddd0000a000',
      name: 'Original configuration',
      versionId: '00000000-0000-4000-8000-0ccc0000f001',
      versionNumber: 1,
      createdAt: new Date('2026-11-06T10:00:00.000Z'),
      createdByName: null,
      createdBy: null,
      kind: 'MANUAL',
      masterSnapshotId: null,
      contentHash: null,
    });
    const before = entries().length;
    const missing = await remove(NO_ONE, { password: WRONG });
    expect(missing.status).toBe(404);
    expect(await asJson(missing)).toMatchObject({ code: 'CHECKPOINT_NOT_FOUND' });
    const protectedAnswer = await remove('00000000-0000-4000-8000-0ddd0000a000', { password: WRONG });
    expect(protectedAnswer.status).toBe(409);
    expect(await asJson(protectedAnswer)).toMatchObject({ code: 'CHECKPOINT_PROTECTED', title: 'The original configuration cannot be deleted.' });
    expect(entries()).toHaveLength(before);
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain('step-up failed');
  });
});

describe('AC-C37-1, AC-C37-4 and AC-C37-8: a delete', () => {
  it('answers 204 with no body, hides the checkpoint for the Admin, writes one entry, and holds no password anywhere', async () => {
    const id = await saved('Invented Deleted Checkpoint');
    const before = entries().length;
    const response = await remove(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(harness.checkpointRepository.hidden.get(id)).toBe(harness.idOf.ADMIN);
    const written = entries().slice(before);
    expect(written).toHaveLength(1);
    expect(defined(written[0])).toMatchObject({
      event: 'config.checkpoint_hidden',
      actorId: harness.idOf.ADMIN,
      objectType: 'config_checkpoint',
      objectId: id,
      objectLabel: 'Checkpoint "Invented Deleted Checkpoint"',
      before: { kind: 'MANUAL', scope: 'configuration-and-masters', listed: true },
      after: { listed: false },
    });
    expect(JSON.stringify(written)).not.toContain(HARNESS_PASSWORD);
    expect(JSON.stringify(Object.values(logged).map((fn) => fn.mock.calls))).not.toContain(HARNESS_PASSWORD);
  });

  it('answers the same delete a second time 404, with no second entry (a deleted checkpoint is not found)', async () => {
    const id = await saved('Invented Twice Checkpoint');
    expect((await remove(id, { password: HARNESS_PASSWORD })).status).toBe(204);
    const before = entries().length;
    const again = await remove(id, { password: HARNESS_PASSWORD });
    expect(again.status).toBe(404);
    expect(await asJson(again)).toMatchObject({ code: 'CHECKPOINT_NOT_FOUND' });
    expect(entries()).toHaveLength(before);
  });

  it('answers a wrong password 422 STEP_UP_FAILED with the fixed sentence, hides nothing, writes no entry and holds no password', async () => {
    const id = await saved('Invented Wrong Checkpoint');
    const before = entries().length;
    const response = await remove(id, { password: WRONG });
    expect(response.status).toBe(422);
    const text = await response.text();
    expect(JSON.parse(text)).toMatchObject({ code: 'STEP_UP_FAILED', title: 'That password is not correct.' });
    expect(text).not.toContain(WRONG);
    expect(harness.checkpointRepository.hidden.has(id)).toBe(false);
    expect(entries()).toHaveLength(before);
  });

  it('answers 409 CHECKPOINT_BUSY, with the sentence of the design, when another change holds the checkpoint, and hides nothing', async () => {
    const id = await saved('Invented Busy Checkpoint');
    harness.checkpointRepository.nextLock = 'busy';
    const response = await remove(id, { password: HARNESS_PASSWORD });
    expect(response.status).toBe(409);
    expect(await asJson(response)).toMatchObject({ code: 'CHECKPOINT_BUSY', title: 'This checkpoint is in use by another change. Try again.' });
    expect(harness.checkpointRepository.hidden.has(id)).toBe(false);
  });
});

describe('AC-C37-3: five wrong passwords lock the step-up, for a delete and for every other action', () => {
  it('answers 429 STEP_UP_LOCKED with the fixed sentence from the sixth try, even with the right password, and hides nothing', async () => {
    const id = await saved('Invented Locked Checkpoint');
    for (let attempt = 0; attempt < 5; attempt += 1) expect((await remove(id, { password: WRONG })).status).toBe(422);
    const locked = await remove(id, { password: HARNESS_PASSWORD });
    expect(locked.status).toBe(429);
    expect(await asJson(locked)).toMatchObject({ code: 'STEP_UP_LOCKED', title: 'Too many wrong passwords. Try again in 15 minutes.' });
    expect(harness.checkpointRepository.hidden.has(id)).toBe(false);
  });
});
