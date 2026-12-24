import { createHash } from 'node:crypto';

import { Client } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { STEP_UP_LOCKED_MESSAGE } from '@/lib/auth/step-up';
import { CHECKPOINT_NAME_IN_DELETED_MESSAGE, CHECKPOINT_NAME_TAKEN_MESSAGE } from '@/lib/config/checkpoint';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NAME_TAKEN_CODE, CHECKPOINT_NOT_FOUND_CODE, CHECKPOINT_PROTECTED_CODE, CHECKPOINT_SAME_STATE_CODE, StepUpFailed, StepUpLocked } from '@/lib/errors';
import { systemClock } from '@/lib/time';
import { createPasswordHasher } from '@/server/auth/password-hasher';
import { createConfigCheckpointRepository, type ConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createAuditService, type AuditService } from '@/server/services/audit-service';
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
 * CR-03 C3-7 (AQP-675), AC-C37-1, AC-C37-3, AC-C37-4, AC-C37-5, AC-C37-7 and AC-C37-8 (FR-141; NFR-002, NFR-004, NFR-042, NFR-043, NFR-044; ADR-022 Decision 4 and Addendum 2 point 1; AC-CR3-18, AC-CR3-20 to AC-CR3-24,
 * AC-CR3-26; DL-952 C2 and C3) against real PostgreSQL in a throwaway database, **as the runtime role** `accucut_app` (the role the portal uses, which the column grant and the guards of C3-1 both bind; every lock
 * statement below runs as that role, and the first test says so by asking the database), with the real step-up service and its real throttle: what a Delete changes (the hide columns of one row, and one audit
 * entry) and what it does not; the order of its refusals; the entry written first and the one-row hide, with a fault injected between them and after both; the five fixed interleavings with a revert, with another
 * delete and with a save of the same name; the response scan; and the time at the NFR-011 volume with 100 checkpoints. The pure rules are `tests/unit/config/checkpoint-delete-service.test.ts`. A revert is never run
 * here: it is met only through the lock it takes (ADR-022 Decision 3, `FOR SHARE` on the listed row), which its own story tests with the real method. Every name, password and value is invented.
 */

const logged = vi.hoisted(() => [] as unknown[]);
vi.mock('@/lib/logger', () => {
  const record = (...args: unknown[]): void => void logged.push(args);
  return { logger: { info: record, warn: record, error: record, debug: record } };
});

const RIGHT = 'Tn4#vLm8@Qz-right-675';
const WRONG = 'Not-the-right-675!';
/** Strings that stand for a stored rate or price: they live only in a stored master state, and no answer, entry or log line of a delete may carry them (NFR-002, NFR-042). */
const CANARIES = ['987654.3211', 'Invented-Canary-Rate-Name', '123456.7892'] as const;
const AL = seedFieldAt('AL');
const NO_ONE = '00000000-0000-4000-8000-0eee0000ffff';

let db: CalculationDatabase;
let admin: ConfigEditCaller;
let lead: ConfigEditCaller;
let engineer: ConfigEditCaller;
let edit: ConfigEditService;
let counter = 0;
let snapshotNumber = 0;
/** How many times the password was checked, whoever asked. */
const asked = { count: 0 };

const configurations = () => createConfigRepository(db.prisma);
const realCheckpoints = (): ConfigCheckpointRepository => createConfigCheckpointRepository(db.prisma);

function stepUp(hasher = createTestHasher()) {
  const real = createStepUpService({ users: db.users, throttles: db.throttles, hasher, clock: systemClock, keySecret: KEY_SECRET });
  return {
    verifyStepUp: (caller: Parameters<typeof real.verifyStepUp>[0], password: string) => {
      asked.count += 1;
      return real.verifyStepUp(caller, password);
    },
  };
}

function build(over: { checkpoints?: ConfigCheckpointRepository; audit?: AuditService; hasher?: ReturnType<typeof createTestHasher> } = {}): ConfigCheckpointService {
  return createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: over.checkpoints ?? realCheckpoints(),
    masters: db.masterRepository,
    ...revertDependenciesOver(db.prisma),
    stepUp: stepUp(over.hasher),
    transactions: db.transactions,
    audit: over.audit ?? db.audit,
    cache: createConfigVersionCache(),
  });
}

/** The real repository with a hook before and after the hide statement, which holds the delete's transaction open (its row lock and its entry are taken) or breaks it. */
function hooked(hooks: { readonly beforeHide?: () => Promise<void>; readonly afterHide?: () => Promise<void> }): ConfigCheckpointRepository {
  const real = realCheckpoints();
  return {
    ...real,
    async hideCheckpoint(request, tx) {
      await hooks.beforeHide?.();
      const changed = await real.hideCheckpoint(request, tx);
      await hooks.afterHide?.();
      return changed;
    },
  };
}

/** A promise that a test resolves from outside, and one that says when it was reached. */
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

async function runtimeSession(): Promise<Client> {
  const client = new Client({ connectionString: db.database.runtimeUrl });
  await client.connect();
  return client;
}

/** The snapshot of a master state, stored as the runtime role stores it (the save and the revert are its only writers), with a canary in it. */
async function snapshot(): Promise<string> {
  snapshotNumber += 1;
  const hash = createHash('sha256').update(`invented-state-${String(snapshotNumber)}`).digest('hex');
  const { rows } = await db.runtime.query<{ id: string }>('INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, $2::jsonb, $3::uuid) RETURNING id::text AS id', [
    hash,
    JSON.stringify({ processItems: [{ name: CANARIES[1], defaultValue: CANARIES[0] }], customerRates: [{ value: CANARIES[2] }] }),
    admin.user.id,
  ]);
  return defined(rows[0]).id;
}

interface MadeCheckpoint {
  readonly id: string;
  readonly name: string;
}

/** A checkpoint of the first configuration version, as a save, a revert or the seed step stores one. The seed (`createdBy` null) is stored by the owner, as it is in production. */
async function checkpoint(options: { name?: string; kind?: 'MANUAL' | 'AUTO_BEFORE_REVERT'; seed?: boolean; withMasters?: boolean } = {}): Promise<MadeCheckpoint> {
  counter += 1;
  const name = options.name ?? `Invented checkpoint ${String(counter)}`;
  const version = defined((await db.owner.query<{ id: string }>('SELECT id::text AS id FROM config_versions WHERE number = 1')).rows[0]).id;
  const snapshotId = options.withMasters === false || options.seed === true ? null : await snapshot();
  const client = options.seed === true ? db.owner : db.runtime;
  const { rows } = await client.query<{ id: string }>('INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind) VALUES ($1, $2::uuid, $3::uuid, $4::uuid, $5) RETURNING id::text AS id', [
    name,
    version,
    options.seed === true ? null : admin.user.id,
    snapshotId,
    options.kind ?? 'MANUAL',
  ]);
  return { id: defined(rows[0]).id, name };
}

const hiddenState = async (id: string) => defined((await db.owner.query<{ hidden: boolean; by: string | null }>('SELECT hidden_at IS NOT NULL AS hidden, hidden_by::text AS by FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]);
const isHidden = async (id: string): Promise<boolean> => (await hiddenState(id)).hidden;

/** Every entry of the checkpoint's kind, whoever it is about. */
const hideEntries = async (id?: string) =>
  (
    await db.owner.query<{ event: string; actor_id: string; actor_label: string; object_type: string; object_id: string; object_label: string; request_id: string; before: unknown; after: unknown; text: string }>(
      `SELECT event, actor_id::text, actor_label, object_type, object_id::text, object_label, request_id, before, after, (event || object_label || coalesce(before::text, '') || coalesce(after::text, '')) AS text
       FROM audit_log WHERE event = 'config.checkpoint_hidden' AND ($1::uuid IS NULL OR object_id = $1::uuid) ORDER BY created_at, id`,
      [id ?? null],
    )
  ).rows;

const FINGERPRINTED = [
  'config_versions',
  'master_snapshots',
  'process_items',
  'materials',
  'treatments',
  'exchange_rates',
  'customers',
  'customer_rates',
  'estimates',
  'estimate_nodes',
  'calculations',
  'calculation_rows',
  'approvals',
  'tasks',
  'part_images',
  'settings',
] as const;

/** The number of rows and a checksum of every column of every row, for each table a Delete must leave alone; the checkpoint rows without their two hide columns; and every audit row that is not a Delete's. */
async function fingerprint(): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const table of FINGERPRINTED) {
    const { rows } = await db.owner.query<{ n: string; h: string }>(`SELECT count(*) AS n, md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) AS h FROM ${table} t`);
    result[table] = `${defined(rows[0]).n} ${defined(rows[0]).h}`;
  }
  const checkpoints = await db.owner.query<{ n: string; h: string }>(
    `SELECT count(*) AS n, md5(coalesce(string_agg((id, name, config_version_id, created_by, created_at, master_snapshot_id, kind)::text, '|' ORDER BY id), '')) AS h FROM config_checkpoints`,
  );
  result['config_checkpoints (without the hide columns)'] = `${defined(checkpoints.rows[0]).n} ${defined(checkpoints.rows[0]).h}`;
  const audit = await db.owner.query<{ n: string; h: string }>("SELECT count(*) AS n, md5(coalesce(string_agg(a::text, '|' ORDER BY a::text), '')) AS h FROM audit_log a WHERE event <> 'config.checkpoint_hidden'");
  result['audit_log (earlier entries)'] = `${defined(audit.rows[0]).n} ${defined(audit.rows[0]).h}`;
  return result;
}

const clearThrottle = () => db.owner.query('DELETE FROM login_throttles');
const failuresOnRecord = async (): Promise<number> => Number((await db.owner.query<{ n: string | null }>('SELECT coalesce(max(failures), 0) AS n FROM login_throttles')).rows[0]?.n ?? 0);

async function refusal(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('The call was expected to be refused, and it was not.');
}

/** What the whole run said where a person or a log could read it: the canaries and both passwords must be in none of it. */
function expectNothingSecret(...parts: ReadonlyArray<unknown>): void {
  const text = JSON.stringify(parts, (_key, value: unknown) => (value instanceof Error ? { ...value, name: value.name, message: value.message } : value));
  for (const canary of [...CANARIES, RIGHT, WRONG]) expect(text, `the text carries ${canary}`).not.toContain(canary);
}

beforeAll(async () => {
  db = await openCalculationDatabase();
  const { id } = await insertUser(db.users, createTestHasher(), { email: 'checkpoint-delete@example.test', name: 'Invented Delete Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Delete Admin', role: 'ADMIN' }, requestId: 'req-0000d001' };
  lead = { user: { id: db.personId, name: 'Invented Calculation Lead', role: 'LEAD' }, requestId: 'req-0000d002' };
  engineer = { user: { id: db.engineerId, name: 'Invented Engineer', role: 'ENGINEER' }, requestId: 'req-0000d003' };
  edit = createConfigEditService({ configurations: configurations(), masters: db.masterRepository, calculations: db.calculations, stepUp: stepUp(), transactions: db.transactions, audit: db.audit, cache: createConfigVersionCache() });
  // Something for a Delete to leave alone: an approved estimate with its task, part and calculation rows.
  await db.addEstimate({ status: 'APPROVED' });
}, 180_000);

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  logged.length = 0;
  asked.count = 0;
  await clearThrottle();
});

describe('the connection the claims are made over (DL-952 C2)', () => {
  it('is the runtime role, which holds no table-wide UPDATE and no DELETE on the checkpoints and the one column grant of the hide', async () => {
    expect(defined((await db.prisma.$queryRaw<Array<{ user: string }>>`SELECT current_user AS "user"`)[0]).user).toBe('accucut_app');
    expect(defined((await db.runtime.query<{ user: string }>('SELECT current_user AS "user"')).rows[0]).user).toBe('accucut_app');
    const { rows } = await db.owner.query<{ table_update: boolean; table_delete: boolean; hidden_at: boolean; hidden_by: boolean; name: boolean }>(
      `SELECT has_table_privilege('accucut_app', 'config_checkpoints', 'UPDATE') AS table_update, has_table_privilege('accucut_app', 'config_checkpoints', 'DELETE') AS table_delete,
              has_column_privilege('accucut_app', 'config_checkpoints', 'hidden_at', 'UPDATE') AS hidden_at, has_column_privilege('accucut_app', 'config_checkpoints', 'hidden_by', 'UPDATE') AS hidden_by,
              has_column_privilege('accucut_app', 'config_checkpoints', 'name', 'UPDATE') AS name`,
    );
    expect(rows[0]).toEqual({ table_update: false, table_delete: false, hidden_at: true, hidden_by: true, name: false });
  });
});

describe('AC-C37-8: who may call', () => {
  it.each([
    ['a Lead', () => lead],
    ['an Engineer', () => engineer],
  ])('refuses %s with the fixed 403, before the checkpoint is looked at, and changes nothing', async (_who, caller) => {
    const made = await checkpoint();
    const before = await fingerprint();
    expect(await refusal(build().deleteCheckpoint(caller(), made.id, { password: RIGHT }))).toMatchObject({ httpStatus: 403, code: 'FORBIDDEN' });
    expect(await refusal(build().deleteCheckpoint(caller(), NO_ONE, { password: RIGHT }))).toMatchObject({ httpStatus: 403, code: 'FORBIDDEN' });
    expect(asked.count).toBe(0);
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
    expect(await fingerprint()).toEqual(before);
  });
});

describe('AC-C37-1 and AC-C37-4: a Delete hides one checkpoint, writes one entry, and changes nothing else', () => {
  it('hides the checkpoint for the person who asked, writes one entry with no value, and leaves every other table, row and earlier entry as it was', async () => {
    const made = await checkpoint({ name: 'Invented Before audit' });
    const other = await checkpoint();
    const before = await fingerprint();

    await expect(build().deleteCheckpoint(admin, made.id, { password: RIGHT })).resolves.toBeUndefined();

    expect(await hiddenState(made.id)).toEqual({ hidden: true, by: admin.user.id });
    expect(await isHidden(other.id)).toBe(false);
    const entries = await hideEntries(made.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      event: 'config.checkpoint_hidden',
      actor_id: admin.user.id,
      actor_label: 'Invented Delete Admin',
      object_type: 'config_checkpoint',
      object_id: made.id,
      object_label: 'Checkpoint "Invented Before audit"',
      request_id: admin.requestId,
      before: { kind: 'MANUAL', scope: 'configuration-and-masters', listed: true },
      after: { listed: false },
    });
    // The row counts of the checkpoints and of the stored master states are the same: a Delete removes nothing (AC-CR3-18).
    expect(await fingerprint()).toEqual(before);
  });

  it('writes the entry first: the same transaction holds both, and the database refuses the hide without it', async () => {
    const made = await checkpoint();
    const repository = realCheckpoints();
    // The guard of C3-1 counts the entries of the checkpoint: a hide with no `config.checkpoint_hidden` entry written before it is refused for the runtime role.
    const bare = await refusal(db.transactions.run((tx) => repository.hideCheckpoint({ id: made.id, hiddenBy: admin.user.id }, tx)));
    expect(String((bare as Error).message)).toContain('is not the hide or the restore of one checkpoint with its audit entry');
    expect(await isHidden(made.id)).toBe(false);
    // The same call after the service's entry is the hide the guard allows.
    await build().deleteCheckpoint(admin, made.id, { password: RIGHT });
    expect(await isHidden(made.id)).toBe(true);
    expect(await hideEntries(made.id)).toHaveLength(1);
  });

  it('a name that was deleted stays taken, in any letter case, and a listed name that differs only in capitals is refused too (AC-CR3-24 (c), AC-CR3-29, DL-959)', async () => {
    const made = await checkpoint({ name: 'Invented Name Held' });
    const service = build();
    // While the checkpoint is listed, the refusal says so: the name is in the list.
    expect(await refusal(service.saveCheckpoint(admin, { name: 'invented name held' }))).toMatchObject({ httpStatus: 409, code: CHECKPOINT_NAME_TAKEN_CODE, where: 'listed', message: CHECKPOINT_NAME_TAKEN_MESSAGE });
    await service.deleteCheckpoint(admin, made.id, { password: RIGHT });
    // After the delete the name is still taken, now by a checkpoint in Deleted checkpoints: the sentence says where (the delivery lead's words), and no row is written.
    for (const name of ['invented name held', 'INVENTED NAME HELD', 'Invented Name Held']) {
      expect(await refusal(service.saveCheckpoint(admin, { name })), name).toMatchObject({ httpStatus: 409, code: CHECKPOINT_NAME_TAKEN_CODE, where: 'deleted', message: CHECKPOINT_NAME_IN_DELETED_MESSAGE });
    }
    const rows = await db.owner.query("SELECT id, hidden_at IS NOT NULL AS hidden FROM config_checkpoints WHERE lower(name) = 'invented name held'");
    expect(rows.rows).toEqual([{ id: made.id, hidden: true }]);
  });
});

describe('AC-C37-5: which checkpoints can be deleted (DL-950)', () => {
  it.each([
    ['a manual checkpoint with a stored master state', { kind: 'MANUAL' as const, withMasters: true }, { kind: 'MANUAL', scope: 'configuration-and-masters' }],
    ['an automatic "Before revert" checkpoint, which the newest included may be', { kind: 'AUTO_BEFORE_REVERT' as const, withMasters: true }, { kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters' }],
    ['an old checkpoint that holds the configuration only', { kind: 'MANUAL' as const, withMasters: false }, { kind: 'MANUAL', scope: 'configuration-only' }],
  ])('deletes %s, and says what it was in a word and not in a value', async (_what, options, expected) => {
    const made = await checkpoint(options);
    await build().deleteCheckpoint(admin, made.id, { password: RIGHT });
    expect(await isHidden(made.id)).toBe(true);
    expect((await hideEntries(made.id))[0]).toMatchObject({ before: { ...expected, listed: true }, after: { listed: false } });
  });

  it('deletes a checkpoint that is equal to the current state, even the only one (the service judges neither)', async () => {
    // Every checkpoint of this file names the first version, which is the latest until a test saves a formula: such a checkpoint matches the current configuration. The service never compares: it deletes it.
    const made = await checkpoint({ name: 'Invented current-state checkpoint' });
    await expect(build().deleteCheckpoint(admin, made.id, { password: RIGHT })).resolves.toBeUndefined();
    expect(await isHidden(made.id)).toBe(true);
  });

  it('refuses the original configuration with 409 CHECKPOINT_PROTECTED before the password, and changes nothing and writes no entry, even by a direct request that matches the current state', async () => {
    const seed = await checkpoint({ name: 'Invented Original configuration', seed: true });
    const before = await fingerprint();
    const error = await refusal(build().deleteCheckpoint(admin, seed.id, { password: RIGHT }));
    expect(error).toMatchObject({ httpStatus: 409, code: CHECKPOINT_PROTECTED_CODE, message: 'The original configuration cannot be deleted.' });
    expect(asked.count).toBe(0);
    expect(await failuresOnRecord()).toBe(0);
    expect(await isHidden(seed.id)).toBe(false);
    expect(await hideEntries(seed.id)).toEqual([]);
    expect(await fingerprint()).toEqual(before);
  });

  it('refuses an unknown checkpoint, and one that is deleted already, with the same 404 before the password', async () => {
    const made = await checkpoint();
    await build().deleteCheckpoint(admin, made.id, { password: RIGHT });
    asked.count = 0;
    for (const id of [NO_ONE, made.id]) {
      expect(await refusal(build().deleteCheckpoint(admin, id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: CHECKPOINT_NOT_FOUND_CODE });
    }
    expect(asked.count).toBe(0);
    expect(await hideEntries(made.id)).toHaveLength(1);
  });
});

describe('AC-C37-3 and AC-C37-9: the password, on the one lock every password action shares', () => {
  it('refuses no password and a wrong password with 422 STEP_UP_FAILED, hides nothing, writes no entry, and counts a try', async () => {
    const made = await checkpoint();
    const before = await fingerprint();
    for (const password of ['', WRONG]) {
      expect(await refusal(build().deleteCheckpoint(admin, made.id, { password }))).toBeInstanceOf(StepUpFailed);
    }
    expect(await failuresOnRecord()).toBe(2);
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
    expect(await fingerprint()).toEqual(before);
  });

  it('costs no try for a refusal that is known before the password (404, and the original configuration)', async () => {
    const made = await checkpoint();
    const seed = await checkpoint({ name: 'Invented Original configuration, again', seed: true });
    await refusal(build().deleteCheckpoint(admin, made.id, { password: WRONG }));
    for (const id of [NO_ONE, seed.id, NO_ONE, seed.id]) await refusal(build().deleteCheckpoint(admin, id, { password: RIGHT }));
    expect(await failuresOnRecord()).toBe(1);
  });

  it('locks after five wrong passwords: 429 STEP_UP_LOCKED even with the right one, nothing hidden, no entry', async () => {
    const made = await checkpoint();
    for (let attempt = 0; attempt < 5; attempt += 1) expect(await refusal(build().deleteCheckpoint(admin, made.id, { password: WRONG }))).toBeInstanceOf(StepUpFailed);
    const locked = await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(locked).toBeInstanceOf(StepUpLocked);
    expect(locked).toMatchObject({ httpStatus: 429, message: STEP_UP_LOCKED_MESSAGE });
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
  });

  it('is one lock for every action: wrong passwords on a Delete refuse the right password on a formula save with the same message, and the other way round (AC-CR3-37)', async () => {
    const made = await checkpoint();
    for (let attempt = 0; attempt < 5; attempt += 1) await refusal(build().deleteCheckpoint(admin, made.id, { password: WRONG }));
    const onDelete = await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
    const version = Number(defined((await db.owner.query<{ n: number }>('SELECT max(number) AS n FROM config_versions')).rows[0]).n);
    const onFormula = await refusal(edit.saveFormula(admin, AL.id, { text: 'P * Cutting-Rate-per-Sec * 2', password: RIGHT, baseVersion: version }));
    expect(onFormula).toBeInstanceOf(StepUpLocked);
    expect((onFormula as Error).message).toBe((onDelete as Error).message);
    expect(await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }))).toBeInstanceOf(StepUpLocked);

    await clearThrottle();
    for (let attempt = 0; attempt < 5; attempt += 1) await refusal(edit.saveFormula(admin, AL.id, { text: 'P * Cutting-Rate-per-Sec * 2', password: WRONG, baseVersion: version }));
    const reverse = await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(reverse).toBeInstanceOf(StepUpLocked);
    expect((reverse as Error).message).toBe(STEP_UP_LOCKED_MESSAGE);
    expect(await isHidden(made.id)).toBe(false);
  });
});

describe('AC-C37-4: all or nothing, with a fault injected', () => {
  it('leaves neither the entry nor the hide when the fault comes between them (the entry is written, the hide is not)', async () => {
    const made = await checkpoint();
    const before = await fingerprint();
    const error = await refusal(build({ checkpoints: hooked({ beforeHide: () => Promise.reject(new Error('Injected fault between the entry and the hide.')) }) }).deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(error).toMatchObject({ message: 'Injected fault between the entry and the hide.' });
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
    expect(await fingerprint()).toEqual(before);
  });

  it('leaves neither when the fault comes after both writes, before the commit (both go back together)', async () => {
    const made = await checkpoint();
    const error = await refusal(build({ checkpoints: hooked({ afterHide: () => Promise.reject(new Error('Injected fault after both writes.')) }) }).deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(error).toMatchObject({ message: 'Injected fault after both writes.' });
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
  });

  it('leaves neither when the entry itself cannot be written, and does not try the hide', async () => {
    const made = await checkpoint();
    let hides = 0;
    const counting: ConfigCheckpointRepository = {
      ...realCheckpoints(),
      hideCheckpoint: (request, tx) => {
        hides += 1;
        return realCheckpoints().hideCheckpoint(request, tx);
      },
    };
    const failing: AuditService = { ...createAuditService({ audit: db.auditRepository }), record: () => Promise.reject(new Error('Injected audit fault.')) };
    const error = await refusal(build({ checkpoints: counting, audit: failing }).deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(error).toMatchObject({ message: 'Injected audit fault.' });
    expect(hides).toBe(0);
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
  });

  it('is 500-class, not a refusal, and rolls the entry back when the hide would change a row other than one', async () => {
    const made = await checkpoint();
    const zero: ConfigCheckpointRepository = { ...realCheckpoints(), hideCheckpoint: () => Promise.resolve(0) };
    const error = await refusal(build({ checkpoints: zero }).deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toHaveProperty('httpStatus');
    expect(await isHidden(made.id)).toBe(false);
    expect(await hideEntries(made.id)).toEqual([]);
  });
});

describe('AC-C37-7: two at once, in fixed interleavings (DL-952 C3)', () => {
  it('(a) a revert holds FOR SHARE on the row: the delete is 409 CHECKPOINT_BUSY at once, does not wait, writes nothing, and works after the revert lets go', async () => {
    const made = await checkpoint();
    const reverting = await runtimeSession();
    try {
      await reverting.query('BEGIN');
      // The first statement of a revert's transaction (ADR-022 Decision 3), as the runtime role.
      expect((await reverting.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid AND hidden_at IS NULL FOR SHARE', [made.id])).rowCount).toBe(1);
      const error = await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
      expect(error).toMatchObject({ httpStatus: 409, code: CHECKPOINT_BUSY_CODE, message: 'This checkpoint is in use by another change. Try again.' });
      expect(await isHidden(made.id)).toBe(false);
      expect(await hideEntries(made.id)).toEqual([]);
      await reverting.query('ROLLBACK');
    } finally {
      await reverting.end();
    }
    await expect(build().deleteCheckpoint(admin, made.id, { password: RIGHT })).resolves.toBeUndefined();
    expect(await hideEntries(made.id)).toHaveLength(1);
  });

  it('(b) the delete holds its lock: a revert waits at its FOR SHARE, the delete commits, and the revert finds no listed row (404), writes nothing, and gets no error', async () => {
    const made = await checkpoint();
    const holding = latch();
    const reached = latch();
    const deleting = build({
      checkpoints: hooked({
        beforeHide: async () => {
          reached.open();
          await holding.promise;
        },
      }),
    }).deleteCheckpoint(admin, made.id, { password: RIGHT });
    await reached.promise;
    const reverting = await runtimeSession();
    try {
      await reverting.query('BEGIN');
      const sharing = reverting.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid AND hidden_at IS NULL FOR SHARE', [made.id]);
      await until(someoneIsWaiting, 'the revert to wait for the delete');
      holding.open();
      await deleting;
      // READ COMMITTED: the waiting statement is judged again once the delete has committed, and the row is not listed any more.
      expect((await sharing).rowCount).toBe(0);
      await reverting.query('ROLLBACK');
    } finally {
      await reverting.end();
    }
    expect(await isHidden(made.id)).toBe(true);
    expect(await hideEntries(made.id)).toHaveLength(1);
  });

  it('(c) two deletes: the second is refused 409 CHECKPOINT_BUSY while the first is open, then one wins, one entry exists, and a third is 404', async () => {
    const made = await checkpoint();
    const holding = latch();
    const reached = latch();
    const first = build({
      checkpoints: hooked({
        beforeHide: async () => {
          reached.open();
          await holding.promise;
        },
      }),
    }).deleteCheckpoint(admin, made.id, { password: RIGHT });
    await reached.promise;
    const second = await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
    expect(second).toMatchObject({ httpStatus: 409, code: CHECKPOINT_BUSY_CODE });
    holding.open();
    await expect(first).resolves.toBeUndefined();
    expect(await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT }))).toMatchObject({ httpStatus: 404, code: CHECKPOINT_NOT_FOUND_CODE });
    expect(await hideEntries(made.id)).toHaveLength(1);
  });

  it.each([
    { label: '(d1) the delete commits', short: 'd1', rollsBack: false },
    { label: '(d2) the delete rolls back', short: 'd2', rollsBack: true },
  ])('$label: a save of the same name is refused either way, never waits, and no two rows ever share the name (AC-CR3-29, DL-959, Addendum 3 point 4)', async ({ short, rollsBack }) => {
    const name = `${short} Invented race name`;
    const made = await checkpoint({ name });
    const holding = latch();
    const reached = latch();
    const deleting = build({
      checkpoints: hooked({
        afterHide: async () => {
          reached.open();
          await holding.promise;
          if (rollsBack) throw new Error('Injected fault: the delete rolls back.');
        },
      }),
    })
      .deleteCheckpoint(admin, made.id, { password: RIGHT })
      .catch((error: unknown) => error);
    await reached.promise;
    // The hide is written and not committed: the save's snapshot still sees a listed checkpoint, a hide changes no indexed column, and the save is refused at once, without waiting for the delete (the name is held either way).
    expect(await refusal(build().saveCheckpoint(admin, { name: name.toUpperCase() }))).toMatchObject({ httpStatus: 409, code: CHECKPOINT_NAME_TAKEN_CODE, where: 'listed' });
    holding.open();
    const deleted = await deleting;
    // After the delete has ended, the same save is refused again, and the place it names is the true one: Deleted checkpoints after a commit, the list after a rollback.
    expect(await refusal(build().saveCheckpoint(admin, { name: name.toUpperCase() }))).toMatchObject({ httpStatus: 409, code: CHECKPOINT_NAME_TAKEN_CODE, where: rollsBack ? 'listed' : 'deleted' });
    const rows = await db.owner.query<{ id: string }>('SELECT id FROM config_checkpoints WHERE lower(name) = lower($1)', [name]);
    expect(rows.rows.map((row) => row.id)).toEqual([made.id]);
    if (rollsBack) {
      expect(deleted).toMatchObject({ message: 'Injected fault: the delete rolls back.' });
      expect(await isHidden(made.id)).toBe(false);
      expect(await hideEntries(made.id)).toEqual([]);
    } else {
      expect(deleted).toBeUndefined();
      expect(await isHidden(made.id)).toBe(true);
      expect(await hideEntries(made.id)).toHaveLength(1);
    }
  });
});

describe('AC-C37-2 and AC-CR3-19: a deleted checkpoint leaves every list', () => {
  it('is out of the list, never Current, never the checkpoint of the same-state warning, and not found by the revert lookup, once deleted by the service', async () => {
    const service = build();
    const name = 'Invented Leaves Every List';
    const saved = await service.saveCheckpoint(admin, { name, confirmSameState: true });
    const rowOf = async () => (await service.listCheckpoints(admin)).checkpoints.find((row) => row.id === saved.id);
    // Before the delete it is Current, the second save of the same state is warned about it, and the revert lookup names it (the newest checkpoint of its version).
    expect(await rowOf()).toMatchObject({ current: true });
    expect(await refusal(service.saveCheckpoint(admin, { name: 'Invented Second Of Same State' }))).toMatchObject({ httpStatus: 409, code: CHECKPOINT_SAME_STATE_CODE, sameAs: { id: saved.id, name } });
    const versionId = defined((await db.owner.query<{ id: string }>('SELECT id::text AS id FROM config_versions WHERE number = $1', [saved.versionNumber])).rows[0]).id;
    expect(await realCheckpoints().findNameOfVersion(versionId)).toBe(name);

    await service.deleteCheckpoint(admin, saved.id, { password: RIGHT });

    expect(await rowOf()).toBeUndefined();
    const after = (await service.listCheckpoints(admin)).checkpoints;
    expect(after.map((row) => row.name)).not.toContain(name);
    // The same state is no longer held by a listed checkpoint, so a save of it is not warned about the deleted one: it is stored, and is Current.
    const again = await service.saveCheckpoint(admin, { name: 'Invented Saved After The Delete' });
    expect(again).toMatchObject({ current: true });
    expect(await realCheckpoints().findNameOfVersion(versionId)).toBe('Invented Saved After The Delete');
    // The deleted row is still in the table, with its name taken (rule xi), and no listed row holds it.
    expect((await db.owner.query('SELECT 1 FROM config_checkpoints WHERE id = $1::uuid AND hidden_at IS NOT NULL', [saved.id])).rowCount).toBe(1);
  });

});

describe('the locking read of the repository', () => {
  it('is busy only for a lock that is refused: any other fault passes through as the fault it is, and is not turned into a 409', async () => {
    const made = await checkpoint();
    let finished: Parameters<ConfigCheckpointRepository['lockListedForHide']>[1] | undefined;
    await db.transactions.run((tx) => {
      finished = tx;
      return Promise.resolve();
    });
    // A transaction that has ended has no client behind it: the read fails, which is not "another change holds the row".
    await expect(realCheckpoints().lockListedForHide(made.id, defined(finished))).rejects.toThrow(/transaction/i);
    expect(await isHidden(made.id)).toBe(false);
  });
});

describe('AC-C37-8: nothing a Delete says carries a rate, a formula, a price, a stored state or a password', () => {
  it('holds none of them in the answer, in any refusal, in the entry or in a log line, on a checkpoint whose stored state is full of them', async () => {
    const made = await checkpoint({ name: 'Invented Scanned checkpoint' });
    const seed = await checkpoint({ name: 'Invented Original configuration, scanned', seed: true });
    const said: unknown[] = [];
    said.push(await refusal(build().deleteCheckpoint(lead, made.id, { password: WRONG })));
    said.push(await refusal(build().deleteCheckpoint(admin, NO_ONE, { password: WRONG })));
    said.push(await refusal(build().deleteCheckpoint(admin, seed.id, { password: WRONG })));
    said.push(await refusal(build().deleteCheckpoint(admin, made.id, { password: WRONG })));
    const holder = await runtimeSession();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid FOR SHARE', [made.id]);
      said.push(await refusal(build().deleteCheckpoint(admin, made.id, { password: RIGHT })));
      await holder.query('ROLLBACK');
    } finally {
      await holder.end();
    }
    said.push(await build().deleteCheckpoint(admin, made.id, { password: RIGHT }));
    const entries = await hideEntries(made.id);
    expect(entries).toHaveLength(1);
    expect(logged.length).toBeGreaterThan(0);
    expectNothingSecret(said, entries.map((entry) => entry.text), entries, logged);
    // The state is stored, and it does hold the canaries: the scan above could fail.
    const stored = await db.owner.query<{ text: string }>('SELECT snapshot::text AS text FROM master_snapshots WHERE id = (SELECT master_snapshot_id FROM config_checkpoints WHERE id = $1::uuid)', [made.id]);
    expect(defined(stored.rows[0]).text).toContain(CANARIES[0]);
  });
});

describe('NFR-044: a delete, with the password check and the entry, at the NFR-011 volume with 100 checkpoints', () => {
  const RUNS = 21;
  const LOOSE_BOUND_MS = 5_000;
  const p95 = (milliseconds: ReadonlyArray<number>): number => [...milliseconds].sort((a, b) => a - b)[Math.ceil(0.95 * milliseconds.length) - 1] ?? Number.NaN;

  beforeAll(async () => {
    // 50 Process master items, 500 customers with a rate for each item (25,000 rows), 200 materials, 50 treatments (NFR-011).
    await db.owner.query(`INSERT INTO process_items (name, unit, default_value) SELECT 'Invented volume rate ' || lpad(n::text, 3, '0'), 'unit', n FROM generate_series(1, 35) AS n ON CONFLICT DO NOTHING`);
    await db.owner.query(`INSERT INTO customers (name, short_name) SELECT 'Invented volume customer ' || lpad(n::text, 4, '0'), 'V' || lpad(n::text, 4, '0') FROM generate_series(1, 500) AS n`);
    await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, pi.id, pi.default_value FROM customers c CROSS JOIN process_items pi ON CONFLICT DO NOTHING');
    await db.owner.query(`INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) SELECT 'Invented volume material ' || n, 'Invented', n, 1, 1 FROM generate_series(1, 200) AS n`);
    await db.owner.query(`INSERT INTO treatments (name) SELECT 'Invented volume treatment ' || n FROM generate_series(1, 50) AS n`);
    // Five distinct stored master states of about 1.6 MB each (the ceiling of ADR-022 Addendum 1 point 8), shared by 100 checkpoints.
    const states: string[] = [];
    for (let state = 0; state < 5; state += 1) {
      const hash = createHash('sha256').update(`invented-volume-state-${String(state)}`).digest('hex');
      const { rows } = await db.runtime.query<{ id: string }>(
        `INSERT INTO master_snapshots (content_hash, snapshot, created_by)
         SELECT $1, jsonb_build_object('invented', $2::int, 'rates', (SELECT jsonb_agg(jsonb_build_object('name', 'Invented volume rate ' || i, 'value', (i * 1.0001)::text, 'note', repeat('x', 12))) FROM generate_series(1, 25000) AS i)), $3::uuid RETURNING id::text AS id`,
        [hash, state, admin.user.id],
      );
      states.push(defined(rows[0]).id);
    }
    const version = defined((await db.owner.query<{ id: string }>('SELECT id::text AS id FROM config_versions WHERE number = 1')).rows[0]).id;
    await db.runtime.query(
      `INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind)
       SELECT 'Invented volume checkpoint ' || lpad(n::text, 3, '0'), $1::uuid, $2::uuid, (string_to_array($3, ','))[1 + n % 5]::uuid, CASE WHEN n % 10 = 0 THEN 'AUTO_BEFORE_REVERT' ELSE 'MANUAL' END FROM generate_series(1, 100) AS n`,
      [version, admin.user.id, states.join(',')],
    );
    // The person's password is checked at the production cost of argon2id, which is the dominant cost of a Delete (ADR-022 Decision 4).
    const real = createPasswordHasher();
    await db.owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await real.hash(RIGHT), admin.user.id]);
  }, 300_000);

  it(`takes p95 ${String(LOOSE_BOUND_MS)} ms or less (the measure is printed against the NFR's 1 s: the loose bound is a regression catcher on a shared runner)`, { timeout: 120_000 }, async () => {
    const checkpoints = await db.owner.query<{ n: string }>('SELECT count(*) AS n FROM config_checkpoints WHERE hidden_at IS NULL');
    expect(Number(defined(checkpoints.rows[0]).n)).toBeGreaterThanOrEqual(100);
    const ids = (await db.owner.query<{ id: string }>("SELECT id::text AS id FROM config_checkpoints WHERE name LIKE 'Invented volume checkpoint %' ORDER BY name LIMIT $1", [RUNS])).rows.map((row) => row.id);
    const service = build({ hasher: createPasswordHasher() });
    const times: number[] = [];
    for (const id of ids) {
      const started = performance.now();
      await service.deleteCheckpoint(admin, id, { password: RIGHT });
      times.push(performance.now() - started);
    }
    const figure = p95(times);
    process.stdout.write(`\nNFR-044 Delete at the NFR-011 volume with 100 checkpoints (argon2id at production cost): p95 ${figure.toFixed(0)} ms, median ${(([...times].sort((a, b) => a - b)[Math.floor(RUNS / 2)]) ?? 0).toFixed(0)} ms, max ${Math.max(...times).toFixed(0)} ms over ${String(RUNS)} deletes (NFR: p95 1000 ms or less).\n`);
    expect(times).toHaveLength(RUNS);
    expect(figure).toBeLessThan(LOOSE_BOUND_MS);
    expect((await hideEntries()).length).toBeGreaterThanOrEqual(RUNS);
  });
});
