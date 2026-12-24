import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE } from '@/lib/errors';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository, type ConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import { createConfigEditService, type ConfigEditCaller, type ConfigEditService } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher, insertUser } from '../../support/builders/user';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { defined } from '../../support/defined';
import { revertDependenciesOver } from '../../support/revert-dependencies';
import { seedFieldAt } from '../../support/seed-config';

/**
 * AQP-671, AC-C37-2 and AC-C37-7 (a) and (b) of the story that hides a checkpoint (AQP-675; ADR-022 Decision 4, DL-952 C3), against the **real revert** and the real delete, over real PostgreSQL as the runtime role.
 * `checkpoints-delete.test.ts` meets a revert only as a raw `SELECT ... FOR SHARE`; here the lock is the one `revertToCheckpoint` takes as the first statement of its transaction (`lockVisibleTarget`), so a change
 * to that statement, or to the order of the revert's statements, shows here.
 *
 *   - AC-C37-2: a revert that names a checkpoint that was deleted is 404 `CHECKPOINT_NOT_FOUND` before the password, and changes nothing.
 *   - AC-C37-7 (a): a revert holds `FOR SHARE` (it is paused at its password check, which is after the six table locks) and the delete is 409 `CHECKPOINT_BUSY` at once; nothing is hidden and no entry is written.
 *   - AC-C37-7 (b): the delete holds its lock, a revert waits, the delete commits, the revert is 404 and writes nothing, and never answers with an error of the server's.
 *
 * Every name, value and password is invented.
 */

const RIGHT = 'Tn4#vLm8@Qz-right-671';
const AL = seedFieldAt('AL');

let db: CalculationDatabase;
let admin: ConfigEditCaller;
let edit: ConfigEditService;
let counter = 0;
/** How many times the password was checked, whoever asked. */
const asked = { count: 0 };

const configurations = () => createConfigRepository(db.prisma);
const realCheckpoints = (): ConfigCheckpointRepository => createConfigCheckpointRepository(db.prisma);

function stepUp(gate?: () => Promise<void>) {
  const real = createStepUpService({ users: db.users, throttles: db.throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  return {
    verifyStepUp: async (caller: Parameters<typeof real.verifyStepUp>[0], password: string) => {
      asked.count += 1;
      await gate?.();
      return real.verifyStepUp(caller, password);
    },
  };
}

/** The checkpoint service over the real repositories, with a gate in the password check (a revert is past its locks there) and a repository that may be replaced (to hold a delete's transaction open). */
function build(over: { checkpoints?: ConfigCheckpointRepository; gate?: () => Promise<void> } = {}): ConfigCheckpointService {
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: over.checkpoints ?? realCheckpoints(),
    masters: db.masterRepository,
    ...revertDependenciesOver(db.prisma),
    stepUp: stepUp(over.gate),
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
  });
}

/** The real repository with a hook before the hide statement, which holds the delete's transaction open: its row lock and its entry are taken, and it is not committed. */
function holdingBeforeHide(hold: () => Promise<void>): ConfigCheckpointRepository {
  const real = realCheckpoints();
  return {
    ...real,
    async hideCheckpoint(request, tx) {
      await hold();
      return real.hideCheckpoint(request, tx);
    },
  };
}

function latch(): { readonly promise: Promise<void>; readonly open: () => void } {
  let open: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

async function until(condition: () => Promise<boolean>, what: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Gave up waiting for ${what}.`);
}

/** True while some session waits for a lock another transaction holds. Nothing else runs on this server, so a waiter is the one the test started. */
const someoneIsWaiting = async (): Promise<boolean> => Number(defined((await db.owner.query<{ n: string }>("SELECT count(*) AS n FROM pg_locks WHERE NOT granted AND locktype IN ('transactionid', 'tuple')")).rows[0]).n) > 0;

async function refusal(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('The call was expected to be refused, and it was not.');
}

const latestVersion = async (): Promise<number> => Number(defined((await db.owner.query<{ n: number }>('SELECT max(number) AS n FROM config_versions')).rows[0]).n);
const masterStateNow = async (): Promise<string> => hashMasterSnapshot(await createMasterSnapshotRepository(db.prisma).readMasterSnapshot());
const isHidden = async (id: string): Promise<boolean> => defined((await db.owner.query<{ hidden: boolean }>('SELECT hidden_at IS NOT NULL AS hidden FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]).hidden;
const entries = async (event: string): Promise<number> => Number(defined((await db.owner.query<{ n: string }>('SELECT count(*) AS n FROM audit_log WHERE event = $1', [event])).rows[0]).n);

/** What a revert would change if it ran: the versions, the checkpoints (the automatic one included), the stored master states and the revert's and the hide's audit entries. */
async function counts(): Promise<{ readonly versions: number; readonly checkpoints: number; readonly snapshots: number; readonly reverted: number }> {
  const one = async (sql: string): Promise<number> => Number(defined((await db.owner.query<{ n: string }>(sql)).rows[0]).n);
  return {
    versions: await one('SELECT count(*) AS n FROM config_versions'),
    checkpoints: await one('SELECT count(*) AS n FROM config_checkpoints'),
    snapshots: await one('SELECT count(*) AS n FROM master_snapshots'),
    reverted: await entries('config.reverted'),
  };
}

/**
 * A checkpoint that holds the masters, then a different configuration, so that a revert to it has something to do (and so reaches its password check). Returns the checkpoint's ID and the request that is
 * right for today: the latest version and the identity of today's master data.
 */
async function target(): Promise<{ readonly id: string; readonly request: { readonly password: string; readonly baseVersion: number; readonly baseMasterState: string } }> {
  counter += 1;
  const saved = await build().saveCheckpoint(admin, { name: `Invented Lock Target ${String(counter)}`, confirmSameState: true });
  await edit.saveFormula(admin, AL.id, { text: `P * Cutting-Rate-per-Sec * ${String(counter + 1)}`, password: RIGHT, baseVersion: await latestVersion() });
  return { id: saved.id, request: { password: RIGHT, baseVersion: await latestVersion(), baseMasterState: await masterStateNow() } };
}

beforeAll(async () => {
  db = await openCalculationDatabase();
  const { id } = await insertUser(db.users, createTestHasher(), { email: 'checkpoint-lock@example.test', name: 'Invented Lock Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Lock Admin', role: 'ADMIN' }, requestId: 'req-0000e001' };
  edit = createConfigEditService({ configurations: configurations(), masters: db.masterRepository, calculations: db.calculations, stepUp: stepUp(), transactions: db.transactions, audit: db.audit, cache: createConfigVersionCache() });
}, 180_000);

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  asked.count = 0;
  await db.owner.query('DELETE FROM login_throttles');
});

describe('AC-C37-2: a revert that names a deleted checkpoint', () => {
  it('is 404 CHECKPOINT_NOT_FOUND before the password is asked, and changes nothing', async () => {
    const made = await target();
    await build().deleteCheckpoint(admin, made.id, { password: RIGHT });
    asked.count = 0;
    const before = await counts();
    const hiddenEntries = await entries('config.checkpoint_hidden');
    expect(await refusal(build().revertToCheckpoint(admin, made.id, made.request))).toMatchObject({ httpStatus: 404, code: CHECKPOINT_NOT_FOUND_CODE });
    expect(asked.count).toBe(0);
    expect(await counts()).toEqual(before);
    expect(await entries('config.checkpoint_hidden')).toBe(hiddenEntries);
    expect(await isHidden(made.id)).toBe(true);
  });
});

describe('AC-C37-7 (a) and (b) with the real revert (DL-952 C3)', () => {
  it('(a) a revert holds FOR SHARE on the row: the delete is 409 CHECKPOINT_BUSY at once, hides nothing and writes no entry, and the revert then finishes', async () => {
    const made = await target();
    const paused = latch();
    const resume = latch();
    const before = await counts();
    // The password check is the revert's statement 7: the target's FOR SHARE and the six table locks are held, and nothing is written yet.
    const reverting = build({
      gate: async () => {
        paused.open();
        await resume.promise;
      },
    }).revertToCheckpoint(admin, made.id, made.request);
    await paused.promise;
    const hidden = await entries('config.checkpoint_hidden');
    try {
      // The delete answers while the revert is still paused: it did not wait for the lock.
      expect(await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }))).toMatchObject({ httpStatus: 409, code: CHECKPOINT_BUSY_CODE });
      expect(await isHidden(made.id)).toBe(false);
      expect(await entries('config.checkpoint_hidden')).toBe(hidden);
    } finally {
      resume.open();
    }
    const done = await reverting;
    expect(done.configuration).toMatchObject({ copiedFrom: expect.any(Number) as number });
    const after = await counts();
    expect(after.versions).toBe(before.versions + 1);
    expect(after.reverted).toBe(before.reverted + 1);
    // The checkpoint is still listed, and the delete works once the revert has let go.
    expect(await isHidden(made.id)).toBe(false);
    await expect(build().deleteCheckpoint(admin, made.id, { password: RIGHT })).resolves.toBeUndefined();
    expect(await isHidden(made.id)).toBe(true);
  });

  it('(b) the delete holds its lock: a revert waits at its FOR SHARE, the delete commits, and the revert is 404, writes nothing, never asks for the password and gets no server error', async () => {
    const made = await target();
    const reached = latch();
    const holding = latch();
    const deleting = build({
      checkpoints: holdingBeforeHide(async () => {
        reached.open();
        await holding.promise;
      }),
    }).deleteCheckpoint(admin, made.id, { password: RIGHT });
    await reached.promise;
    const before = await counts();
    asked.count = 0;
    const reverting = refusal(build().revertToCheckpoint(admin, made.id, made.request));
    await until(someoneIsWaiting, 'the revert to wait for the delete');
    // The revert is parked at its first statement: nothing of it is written, and it has not asked for the password.
    expect(await counts()).toEqual(before);
    expect(asked.count).toBe(0);
    holding.open();
    await deleting;
    // READ COMMITTED: the waiting statement is judged again once the delete has committed, and the row is not listed any more.
    expect(await reverting).toMatchObject({ httpStatus: 404, code: CHECKPOINT_NOT_FOUND_CODE });
    expect(asked.count).toBe(0);
    expect(await counts()).toEqual(before);
    expect(await isHidden(made.id)).toBe(true);
  });
});
