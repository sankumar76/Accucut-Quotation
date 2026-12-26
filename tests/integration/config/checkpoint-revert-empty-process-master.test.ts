import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { rateUsesOf } from '@/lib/fields/rate-usage';
import { fieldLetter } from '@/lib/fields/registry';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createRevertPreviewRepository } from '@/server/repositories/revert-preview-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import { createConfigEditService, type ConfigEditCaller, type ConfigEditService } from '@/server/services/config-edit-service';
import { createConfigRevertPreviewService, type ConfigRevertPreviewService, type RevertPreview } from '@/server/services/config-revert-preview-service';
import { createConfigVersionCache, getCurrentVersion } from '@/server/services/config-service';
import type { MastersService } from '@/server/services/masters-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { createTestHasher } from '../../support/builders/user';
import { defined } from '../../support/defined';
import { revertDependenciesOver } from '../../support/revert-dependencies';

/**
 * AQP-682 follow-ups (issue #1217): a revert that brings process items back after **every item was deleted**, by the steps of AC-C310-2 and through the Admin's own services, against real PostgreSQL in a throwaway database
 * as the runtime role. The formulas stop using the rates, each item is deleted, a customer is added (`createCustomer`, so it gets no rate row), and a checkpoint is previewed and reverted to:
 *
 *   - the preview counts every cell the revert then writes, for a customer the checkpoint holds (review of PR 1216, QLT-02) and for one it does not (review of PR 1218, QLT-04);
 *   - a customer added **between** the preview and the confirm, which moves no rate and no item, is still a moved base: 409 `REVERT_BASE_CHANGED`, nothing written and no password asked (review of PR 1218, QLT-02).
 *
 * Every name and password is invented, and every figure is a placeholder (ADR-014).
 */

let world: ApprovedWorld;
let checkpoints: ConfigCheckpointService;
let previews: ConfigRevertPreviewService;
let edit: ConfigEditService;
let masters: MastersService;
let admin: ConfigEditCaller;

const RIGHT = 'Tn4#vLm8@Qz-emptyMaster';
const WRONG = 'Tn4#vLm8@Qz-notThePassword';

const db = () => world.db;
const configurations = () => createConfigRepository(db().prisma);
const currentVersion = () => getCurrentVersion(configurations(), createConfigVersionCache());

beforeAll(async () => {
  world = await openApprovedWorld();
  const stepUp = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  checkpoints = createConfigCheckpointService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db().prisma),
    masters: db().masterRepository,
    ...revertDependenciesOver(db().prisma),
    stepUp,
    transactions: db().transactions,
    audit: db().audit,
    cache: createConfigVersionCache(),
  });
  previews = createConfigRevertPreviewService({
    configurations: configurations(),
    checkpoints: createConfigCheckpointRepository(db().prisma),
    masters: db().masterRepository,
    masterRevert: createMasterRevertRepository(db().prisma),
    masterSnapshots: createMasterSnapshotRepository(db().prisma),
    previews: createRevertPreviewRepository(db().prisma),
    transactions: db().transactions,
    cache: createConfigVersionCache(),
  });
  edit = createConfigEditService({ configurations: configurations(), masters: db().masterRepository, calculations: db().calculations, stepUp, transactions: db().transactions, audit: db().audit, cache: createConfigVersionCache() });
  // The Process Master as the web process wires it: what uses a rate is read from the current configuration, not from the seed.
  masters = db().buildMastersService({ readConfiguration: async () => (await currentVersion()).document });
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000e682' };
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

/** No formula reads a rate any more, then every Process Master item is deleted: the state in which a new customer gets no rate row at all. */
async function emptyProcessMaster(): Promise<void> {
  const { document } = await currentVersion();
  const letters = new Set([...rateUsesOf(document).values()].flatMap((uses) => uses.map((use) => use.letter)));
  for (const field of document.fields.filter((candidate) => letters.has(fieldLetter(candidate)))) {
    await edit.saveFormula(admin, field.id, { text: '1', password: RIGHT, baseVersion: (await currentVersion()).number });
  }
  for (const item of await masters.listProcessItems()) await masters.deleteProcessItem(world.admin, item.id);
  expect(await masters.listProcessItems()).toEqual([]);
}

/** A customer added through the Admin's service. */
async function addCustomer(name: string, shortName: string): Promise<string> {
  return (await masters.createCustomer(world.admin, { name, shortName, phone: null, email: null, address: null })).id;
}

/** A customer's cells as `item=value`, in a fixed order; with no customer, every cell of the table. */
async function cellsOf(customerId: string | null = null): Promise<ReadonlyArray<string>> {
  const { rows } = await db().owner.query<{ cell: string }>(
    "SELECT process_item_id::text || '=' || value::text AS cell FROM customer_rates WHERE $1::uuid IS NULL OR customer_id = $1::uuid ORDER BY cell",
    [customerId],
  );
  return rows.map((row) => row.cell);
}

/** Every item as `item=default`, in the order of `cellsOf`: the cells of a customer that has every default. */
async function defaults(): Promise<ReadonlyArray<string>> {
  const { rows } = await db().owner.query<{ cell: string }>("SELECT id::text || '=' || default_value::text AS cell FROM process_items ORDER BY cell");
  return rows.map((row) => row.cell);
}

const count = async (sql: string): Promise<number> => Number(defined((await db().owner.query<{ n: string }>(sql)).rows[0]).n);
const written = async () => ({
  versions: await count('SELECT count(*) AS n FROM config_versions'),
  checkpoints: await count('SELECT count(*) AS n FROM config_checkpoints'),
  items: await count('SELECT count(*) AS n FROM process_items'),
  cells: await count('SELECT count(*) AS n FROM customer_rates'),
  reverted: await count("SELECT count(*) AS n FROM audit_log WHERE event = 'config.reverted'"),
  // The record of password tries: a try that was checked, right or wrong, changes it.
  passwordTries: (await db().owner.query('SELECT * FROM login_throttles ORDER BY key_hash')).rows,
});

const revertTo = (target: string, preview: RevertPreview, password = RIGHT) =>
  checkpoints.revertToCheckpoint(admin, target, { password, baseVersion: preview.base.version, baseMasterState: preview.base.masterState });

describe('AC-C310-2 by its steps, and QLT-02 of the review of PR 1216: with every item deleted, the preview counts every cell the revert writes', () => {
  it('for a customer the checkpoint holds and for one added since through createCustomer, which has no rate row until the revert gives it the defaults', async () => {
    const held = db().customerId;
    const heldAtCheckpoint = await cellsOf(held);
    const items = (await masters.listProcessItems()).length;
    expect(heldAtCheckpoint).toHaveLength(items);
    const target = (await checkpoints.saveCheckpoint(admin, { name: 'Invented Empty Master Baseline', confirmSameState: true })).id;

    await emptyProcessMaster();
    const added = await addCustomer('Invented Empty Master Customer', 'EMPTYONE');
    expect(await cellsOf()).toEqual([]);

    const preview = await previews.previewRevert(admin, target);
    expect(preview.outcome).toBe('ready');
    expect(defined(preview.masters).customerRates).toEqual({ changed: 0, added: items * 2, removed: 0 });

    const answer = await revertTo(target, preview);
    expect(answer.masters).toEqual(preview.masters);
    // As many cells written as the notice said: the held customer's as they were at the checkpoint, the new one's at the restored defaults.
    expect(await cellsOf()).toHaveLength(items * 2);
    expect(await cellsOf(held)).toEqual(heldAtCheckpoint);
    expect(await cellsOf(added)).toEqual(await defaults());
  });
});

describe('QLT-02 of the review of PR 1218: a customer added between the preview and the confirm, while the Process Master is empty, moves the base', () => {
  it('is 409 REVERT_BASE_CHANGED with no password asked and nothing written; the next preview counts the customer and its revert matches', async () => {
    const target = (await checkpoints.saveCheckpoint(admin, { name: 'Invented Empty Master Race', confirmSameState: true })).id;
    const items = (await masters.listProcessItems()).length;
    const customersBefore = await count('SELECT count(*) AS n FROM customers');
    await emptyProcessMaster();
    const stale = await previews.previewRevert(admin, target);
    expect(defined(stale.masters).customerRates.added).toBe(items * customersBefore);

    const late = await addCustomer('Invented Late Customer', 'LATEONE');
    const before = await written();
    // A wrong password on purpose: a 409, not a 422 STEP_UP_FAILED, shows that the base is refused before the password is looked at.
    await expect(revertTo(target, stale, WRONG)).rejects.toMatchObject({ httpStatus: 409, code: 'REVERT_BASE_CHANGED' });
    expect(await written()).toEqual(before);

    const fresh = await previews.previewRevert(admin, target);
    expect(fresh.base.version).toBe(stale.base.version);
    expect(fresh.base.masterState).not.toBe(stale.base.masterState);
    expect(defined(fresh.masters).customerRates.added).toBe(items * (customersBefore + 1));
    const answer = await revertTo(target, fresh);
    expect(answer.masters).toEqual(fresh.masters);
    expect(await cellsOf(late)).toEqual(await defaults());
  });
});
