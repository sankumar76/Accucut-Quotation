import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createRevertPreviewRepository } from '@/server/repositories/revert-preview-repository';
import { clientFor, type TransactionRunner } from '@/server/repositories/transaction';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigRevertPreviewService, type ConfigRevertPreviewService, type RevertPreview } from '@/server/services/config-revert-preview-service';
import { createConfigStructureService } from '@/server/services/config-structure-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { approvedEstimateOf, calculatedEstimateOf, openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher } from '../../support/builders/user';
import { defined } from '../../support/defined';
import { inputAfterAx } from '../../support/insert-specs';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';

/**
 * AQP-672 (CR-03 C3-3b; ADR-022 Addendum 1 points 1, 2 and 5; AC-C33b-1, 2, 3, 5 and 8) at the service, against real PostgreSQL in a throwaway database, as the runtime role, with the real step-up, the real audit service and
 * the real master services: **the revert preview**. It must write nothing, take no lock and use no step-up try (every table, the step-up throttle and the audit log are digested before and after, and a wrong password is the
 * control that shows the digest sees a try), run in one `REPEATABLE READ READ ONLY` transaction, answer 404 for a hidden checkpoint as for an unknown one, and run the plan the revert runs: the counts of each list, the
 * configuration copy and the refusals it names are the revert's own. The two estimate statements on their own are `revert-preview-estimate-counts.test.ts`; the timing at the NFR-011 ceiling is
 * `checkpoint-revert-preview-volume.test.ts`. Every name and password is invented, and no figure is asserted (ADR-014; NFR-002).
 */

const RIGHT = 'Tn4#vLm8@Qz-preview';
const WRONG = 'Not-the-right-1!';

let world: ApprovedWorld;
let preview: ConfigRevertPreviewService;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let structure: ReturnType<typeof createConfigStructureService>;

const db = () => world.db;
const readMasters = (): Promise<MasterSnapshot> => createMasterSnapshotRepository(db().prisma).readMasterSnapshot();
const latestNumber = async (): Promise<number> => defined((await db().owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions')).rows[0]).number;
const masterCheckpoint = (name: string): Promise<string> => saveMasterCheckpointByHand(db(), admin.user.id, name);

/** The preview service over the real repositories, with the runner it is given (the real one unless a test probes the transaction). */
function buildPreview(transactions: TransactionRunner = db().transactions): ConfigRevertPreviewService {
  const prisma = db().prisma;
  return createConfigRevertPreviewService({
    configurations: createConfigRepository(prisma),
    checkpoints: createConfigCheckpointRepository(prisma),
    masters: db().masterRepository,
    masterRevert: createMasterRevertRepository(prisma),
    masterSnapshots: createMasterSnapshotRepository(prisma),
    previews: createRevertPreviewRepository(prisma),
    transactions,
    cache: createConfigVersionCache(),
  });
}

/** Every table a revert or a step-up could write, as one digest each. A preview leaves each of them as it was. */
async function fingerprint(): Promise<Record<string, string>> {
  const tables = [
    'process_items', 'materials', 'treatments', 'exchange_rates', 'customers', 'customer_rates', 'config_versions', 'config_checkpoints', 'master_snapshots', 'audit_log', 'login_throttles',
    'estimates', 'estimate_nodes', 'calculations', 'approvals', 'users',
  ];
  const result: Record<string, string> = {};
  for (const table of tables) {
    const { rows } = await db().owner.query<{ digest: string }>(`SELECT coalesce(md5(string_agg(t::text, '|' ORDER BY t::text)), 'empty') AS digest FROM ${table} t`);
    result[table] = defined(rows[0]).digest;
  }
  return result;
}

/** The transaction runner that reads, after the callback, what the preview's connection was holding: the mode, the isolation level and every table lock mode. The commit that follows is the preview's own. */
function probingRunner(): { readonly runner: TransactionRunner; readonly seen: { readOnly: string; isolation: string; lockModes: string[]; opened: number } } {
  const seen = { readOnly: '', isolation: '', lockModes: [] as string[], opened: 0 };
  return {
    seen,
    runner: {
      run: (work, options) =>
        db().transactions.run(async (tx) => {
          seen.opened += 1;
          const result = await work(tx);
          const client = clientFor(db().prisma, tx);
          seen.readOnly = defined(((await client.$queryRaw`SHOW transaction_read_only`) as Array<{ transaction_read_only: string }>)[0]).transaction_read_only;
          seen.isolation = defined(((await client.$queryRaw`SHOW transaction_isolation`) as Array<{ transaction_isolation: string }>)[0]).transaction_isolation;
          const locks = (await client.$queryRaw`SELECT DISTINCT mode FROM pg_locks WHERE pid = pg_backend_pid() AND locktype = 'relation' ORDER BY mode`) as Array<{ mode: string }>;
          seen.lockModes = locks.map((row) => row.mode);
          return result;
        }, options),
    },
  };
}

const state = {
  baseline: '',
  baselineMasters: undefined as unknown as MasterSnapshot,
  draft: undefined as unknown as Awaited<ReturnType<typeof calculatedEstimateOf>>,
  prepared: undefined as unknown as Awaited<ReturnType<typeof calculatedEstimateOf>>,
  late: [] as Array<Awaited<ReturnType<typeof calculatedEstimateOf>>>,
  undoCheckpointId: '',
};

beforeAll(async () => {
  world = await openApprovedWorld();
  const cache = createConfigVersionCache();
  const prisma = db().prisma;
  const stepUp = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  structure = createConfigStructureService({ configurations: createConfigRepository(prisma), masters: db().masterRepository, stepUp, transactions: db().transactions, audit: db().audit, cache });
  checkpoints = createConfigCheckpointService({
    configurations: createConfigRepository(prisma),
    checkpoints: createConfigCheckpointRepository(prisma),
    masters: db().masterRepository,
    ...revertDependenciesOver(prisma),
    stepUp,
    transactions: db().transactions,
    audit: db().audit,
    cache,
  });
  preview = buildPreview();
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000beef' };

  // Before the baseline: a Prepared estimate, a Draft that was sent back (its calculation stays linked) and a Draft with no calculation, each over material of its own.
  state.prepared = await calculatedEstimateOf(world);
  state.draft = await calculatedEstimateOf(world);
  await db().owner.query("UPDATE estimates SET status = 'DRAFT' WHERE id = $1::uuid", [state.draft.estimateId]);
  await db().addEstimate({ engineer: true });
  state.baseline = await masterCheckpoint('Invented Preview Baseline');
  state.baselineMasters = await readMasters();
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

describe('AC-C33b-2: the order, and the only errors', () => {
  it('refuses a Lead and an Engineer with 403 before it opens a transaction or reads anything', async () => {
    const probe = probingRunner();
    const guarded = buildPreview(probe.runner);
    for (const role of ['LEAD', 'ENGINEER'] as const) {
      await expect(guarded.previewRevert({ user: { ...admin.user, role }, requestId: 'req-0000beef' }, state.baseline)).rejects.toMatchObject({ httpStatus: 403 });
    }
    expect(probe.seen.opened).toBe(0);
  });

  it('answers 404 CHECKPOINT_NOT_FOUND for an unknown checkpoint and for a hidden one, in the same words as the revert', async () => {
    const unknown = await preview.previewRevert(admin, '00000000-0000-4000-8000-0ddd0000dead').catch((error: unknown) => error);
    expect(unknown).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });

    const hidden = await masterCheckpoint('Invented Preview Hidden');
    await db().owner.query(
      "INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id) VALUES ($1::uuid, 'Invented Admin', 'config.checkpoint_hidden', 'config_checkpoint', $2::uuid, 'Checkpoint \"Invented\"', 'req-0a0b0c0d')",
      [admin.user.id, hidden],
    );
    await db().owner.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [hidden, admin.user.id]);
    const before = await fingerprint();
    const refused = await preview.previewRevert(admin, hidden).catch((error: unknown) => error);
    expect(refused).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND', message: (unknown as Error).message });
    const reverted = await checkpoints.revertToCheckpoint(admin, hidden, { password: RIGHT, baseVersion: await latestNumber(), baseMasterState: null }).catch((error: unknown) => error);
    expect(reverted).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND', message: (unknown as Error).message });
    expect(await fingerprint()).toEqual(before);
  });

  it('answers 200 with outcome nothing-to-revert when the masters and the configuration are the checkpoint\'s, with the master state of today and no counts', async () => {
    const answer = await preview.previewRevert(admin, state.baseline);
    expect(answer).toEqual({
      checkpoint: { id: state.baseline, name: 'Invented Preview Baseline', scope: 'configuration-and-masters' },
      outcome: 'nothing-to-revert',
      base: { version: await latestNumber(), masterState: hashMasterSnapshot(await readMasters()) },
      configuration: null,
      masters: null,
      estimates: null,
      refusals: null,
    });
  });
});

describe('AC-C33b-1: the preview writes nothing, locks nothing and uses no step-up try', () => {
  let answer: RevertPreview;

  it('with a Draft and a Prepared estimate over a changed material and changed exchange rates: ready, with the counts', async () => {
    await db().mastersService.updateMaterial(world.admin, state.draft.materialId, { pricePerKg: '777' });
    await db().mastersService.saveExchangeRates(world.admin, { usd: '131', eur: '141' });
    answer = await preview.previewRevert(admin, state.baseline);
    expect(answer).toMatchObject({ outcome: 'ready', configuration: null, refusals: null });
    expect(defined(answer.masters).materials).toEqual({ changed: 1, added: 0, removed: 0 });
    expect(defined(answer.masters).exchangeRates).toEqual({ changed: 2, added: 0, removed: 0 });
    // The Draft used the changed material and both exchange rates, the Prepared one the exchange rates only: each counted once. The Draft with no calculation is none of them.
    expect(answer.estimates).toEqual({ draft: 1, prepared: 1, lockedBlocked: 0 });
  });

  it('changed no row of any table (the step-up throttle and the audit log included) and the answer is the same the second time', async () => {
    const before = await fingerprint();
    expect(await preview.previewRevert(admin, state.baseline)).toEqual(answer);
    expect(await fingerprint()).toEqual(before);
  });

  it('is `REPEATABLE READ` and `READ ONLY`, and holds no lock but the table share lock every reader takes', async () => {
    const probe = probingRunner();
    expect(await buildPreview(probe.runner).previewRevert(admin, state.baseline)).toEqual(answer);
    expect(probe.seen).toMatchObject({ opened: 1, readOnly: 'on', isolation: 'repeatable read', lockModes: ['AccessShareLock'] });
  });

  it('cannot write: the database refuses an UPDATE in the preview\'s own transaction mode, with no row changed', async () => {
    const previews = createRevertPreviewRepository(db().prisma);
    const refused: { error: unknown } = { error: undefined };
    await db()
      .transactions.run(
        async (tx) => {
          await previews.holdReadOnly(tx);
          await clientFor(db().prisma, tx).$executeRaw`UPDATE process_items SET name = name`.catch((error: unknown) => {
            refused.error = error;
          });
          throw new Error('roll back');
        },
        { isolation: 'repeatable-read' },
      )
      .catch(() => undefined);
    expect(JSON.stringify(refused.error, Object.getOwnPropertyNames(refused.error ?? {}))).toMatch(/read-only transaction|25006/);
  });

  it('is not held up by a master save or a revert, and does not hold one up: it completes while the six master tables are locked by another connection', async () => {
    await db().owner.query('BEGIN');
    try {
      await db().owner.query('LOCK TABLE process_items, materials, treatments, exchange_rates, customers, customer_rates IN SHARE ROW EXCLUSIVE MODE');
      const started = performance.now();
      const answered = await Promise.race([preview.previewRevert(admin, state.baseline), new Promise<'held'>((resolve) => setTimeout(() => resolve('held'), 4_000))]);
      expect(answered).not.toBe('held');
      expect(performance.now() - started).toBeLessThan(4_000);
    } finally {
      await db().owner.query('ROLLBACK');
    }
  });

  it('the digest sees a step-up try: a wrong password for a revert changes the throttle, so the unchanged digest above proves the preview used none', async () => {
    const before = await fingerprint();
    await expect(checkpoints.revertToCheckpoint(admin, state.baseline, { password: WRONG, baseVersion: await latestNumber(), baseMasterState: await masterStateOf() })).rejects.toMatchObject({ code: 'STEP_UP_FAILED' });
    const after = await fingerprint();
    expect(after['login_throttles']).not.toBe(before['login_throttles']);
    expect({ ...after, login_throttles: '' }).toEqual({ ...before, login_throttles: '' });
  });
});

const masterStateOf = async (): Promise<string> => hashMasterSnapshot(await readMasters());

describe('AC-C33b-3 and AC-C33b-4: the list counts are the revert\'s, and the estimate counts follow the data', () => {
  it('counts Approved and Quoted estimates that use a material the revert removes, and the new materials and treatments as removed', async () => {
    for (let index = 0; index < 2; index += 1) state.late.push(await approvedEstimateOf(world));
    const quoted = defined(state.late[1]);
    await db().estimateService.transition({ id: db().personId, role: 'LEAD' }, quoted.estimateId, 'MARK_QUOTED');
    const before = await fingerprint();
    const answer = await preview.previewRevert(admin, state.baseline);
    expect(answer.outcome).toBe('ready');
    expect(defined(answer.masters).materials).toEqual({ changed: 1, added: 0, removed: 2 });
    expect(defined(answer.masters).treatments.removed).toBe(2);
    // The Approved and the Quoted estimate each use one of the two removed materials; neither is open, so neither refuses the revert and neither is in draft or prepared.
    expect(answer.estimates).toEqual({ draft: 1, prepared: 1, lockedBlocked: 2 });
    expect(await fingerprint()).toEqual(before);
    // It sets up two estimates through the services and a master change, which the default 5 s does not cover when the machine is shared.
  }, 60_000);

  it('the preview\'s list counts, copy of the configuration and base are the revert\'s own, on the same data', async () => {
    await structure.insertFields(admin, { spec: inputAfterAx({ label: 'Invented Preview Input' }), baseVersion: await latestNumber() });
    const answer = await preview.previewRevert(admin, state.baseline);
    expect(answer.configuration).toEqual({ copiedFrom: 1, newVersion: (await latestNumber()) + 1 });

    const reverted = await checkpoints.revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: answer.base.version, baseMasterState: answer.base.masterState });
    expect(reverted.masters).toEqual(answer.masters);
    expect(reverted.configuration).toEqual({ copiedFrom: defined(answer.configuration).copiedFrom, version: defined(answer.configuration).newVersion });
    state.undoCheckpointId = reverted.undoCheckpointId;
  });

  it('is the same for the undo: the preview of the automatic checkpoint and the revert to it give the same counts and the same copy', async () => {
    const answer = await preview.previewRevert(admin, state.undoCheckpointId);
    expect(answer.outcome).toBe('ready');
    const reverted = await checkpoints.revertToCheckpoint(admin, state.undoCheckpointId, { password: RIGHT, baseVersion: answer.base.version, baseMasterState: answer.base.masterState });
    expect(reverted.masters).toEqual(answer.masters);
    expect(reverted.configuration).toEqual({ copiedFrom: defined(answer.configuration).copiedFrom, version: defined(answer.configuration).newVersion });
  });

  it('reverting to the baseline again says nothing-to-revert in both: the soft-deleted materials stay deleted, and the revert refuses it 409 too', async () => {
    const again = await preview.previewRevert(admin, state.baseline);
    expect(again.outcome).toBe('ready');
    const reverted = await checkpoints.revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: again.base.version, baseMasterState: again.base.masterState });
    expect(reverted.masters).toEqual(again.masters);
    const settled = await preview.previewRevert(admin, state.baseline);
    expect(settled.outcome).toBe('nothing-to-revert');
    await expect(checkpoints.revertToCheckpoint(admin, state.baseline, { password: RIGHT, baseVersion: settled.base.version, baseMasterState: settled.base.masterState })).rejects.toMatchObject({ code: 'NOTHING_TO_REVERT' });
  });
});

describe('AC-C33b-3: a refusal is a 200 with the names, and the revert refuses the same rows', () => {
  it('names the material an open estimate uses that the revert would remove, with no figure, and no counts of masters or estimates', async () => {
    const second = await masterCheckpoint('Invented Preview Second');
    const open = await calculatedEstimateOf(world);
    const before = await fingerprint();
    const answer = await preview.previewRevert(admin, second);
    expect(answer).toMatchObject({ outcome: 'refused', configuration: null, masters: null, estimates: null });
    // `open`'s material was made after `second`, so `second` does not hold it: the revert would remove it, and an open estimate uses it. The group names the material and counts the estimates.
    expect(defined(answer.refusals).materialsInUse).toEqual({ total: 1, rows: [{ name: open.materialName, openEstimates: 1 }] });
    expect(answer.refusals).toMatchObject({ nameCollisions: { total: 0, rows: [] }, fieldsWithoutRate: { total: 0, rows: [] } });
    expect(JSON.stringify(answer.refusals)).not.toMatch(/price|scrap|gravity/i);
    const refusal = (await checkpoints.revertToCheckpoint(admin, second, { password: RIGHT, baseVersion: answer.base.version, baseMasterState: answer.base.masterState }).catch((error: unknown) => error)) as Error & { refusals?: unknown };
    expect(refusal).toMatchObject({ httpStatus: 422, code: 'REVERT_REFUSED' });
    expect(refusal.refusals).toEqual(answer.refusals);
    expect(await fingerprint()).toEqual(before);
  });
});
