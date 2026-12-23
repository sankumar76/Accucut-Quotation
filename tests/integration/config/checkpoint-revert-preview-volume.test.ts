import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createRevertPreviewRepository } from '@/server/repositories/revert-preview-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigRevertPreviewService, type ConfigRevertPreviewService } from '@/server/services/config-revert-preview-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { calculatedEstimateOf, openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher } from '../../support/builders/user';
import { defined } from '../../support/defined';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';
import { plantOpenEstimate } from '../../support/revert-preview-world';

/**
 * AQP-672, AC-C33b-7 and NFR-033 (ADR-022 Addendum 1 point 1, "Budget: p95 2 s or less at the NFR-011 volume"; the planning ceiling of 500 customers x 50 items, which is 25,000 customer rate rows and a snapshot of about
 * 1.2 to 1.6 MB of JSON): the timed test of the revert preview at that volume, against real PostgreSQL as the runtime role. Every customer's cell and every default differs from the checkpoint, so the preview reads
 * today's masters (25,000 cells), the checkpoint's stored copy, plans all of it, and counts the estimates against 25,000 changed cells: 200 open estimates, each over a customer of the volume, are planted so the
 * join of the grouped statement has real work. The clock covers the whole call. The figure is printed whatever it is. Every name and figure is invented (ADR-014).
 *
 * The same data is then reverted, and the counts the revert made are the counts the preview gave (AC-C33b-3 at volume).
 */

const CUSTOMERS = 500;
const ITEMS = 50;
const OPEN_ESTIMATES = 200;
const RUNS = 10;
const P95_LIMIT_MS = 2_000;
const RIGHT = 'Tn4#vLm8@Qz-pvolume';

let world: ApprovedWorld;
let preview: ConfigRevertPreviewService;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let baseline = '';

const db = () => world.db;
const readMasters = () => createMasterSnapshotRepository(db().prisma).readMasterSnapshot();

beforeAll(async () => {
  world = await openApprovedWorld();
  const prisma = db().prisma;
  const cache = createConfigVersionCache();
  preview = createConfigRevertPreviewService({
    configurations: createConfigRepository(prisma),
    checkpoints: createConfigCheckpointRepository(prisma),
    masters: db().masterRepository,
    masterRevert: createMasterRevertRepository(prisma),
    masterSnapshots: createMasterSnapshotRepository(prisma),
    previews: createRevertPreviewRepository(prisma),
    transactions: db().transactions,
    cache,
  });
  const stepUp = createStepUpService({ users: db().users, throttles: db().throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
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
  await db().owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await createTestHasher().hash(RIGHT), world.admin.actorId]);
  admin = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000a0a0' };

  // The planning volume: 500 customers, 50 items in all (the seed has 15), and a cell for each pair.
  const { rows } = await db().owner.query<{ n: number }>('SELECT count(*)::int AS n FROM process_items');
  const seeded = defined(rows[0]).n;
  await db().owner.query(`INSERT INTO process_items (name, unit, default_value) SELECT 'Invented volume item ' || lpad(n::text, 3, '0'), 'unit', '1.0000' FROM generate_series(1, ${String(ITEMS - seeded)}) AS n`);
  await db().owner.query(`INSERT INTO customers (name, short_name) SELECT 'Invented volume customer ' || lpad(n::text, 4, '0'), 'V' || lpad(n::text, 4, '0') FROM generate_series(1, ${String(CUSTOMERS)}) AS n`);
  await db().owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, p.id, p.default_value FROM customers c CROSS JOIN process_items p ON CONFLICT DO NOTHING');

  // Open estimates over customers of the volume: each one's latest calculation names that customer and three of its items, so the changed cells match them.
  const template = await calculatedEstimateOf(world);
  const customers = (await db().owner.query<{ id: string }>(`SELECT id::text AS id FROM customers WHERE name LIKE 'Invented volume customer %' ORDER BY id LIMIT ${String(OPEN_ESTIMATES)}`)).rows;
  const items = (await db().owner.query<{ id: string }>('SELECT id::text AS id FROM process_items ORDER BY id LIMIT 3')).rows.map((row) => row.id);
  for (const [index, customer] of customers.entries()) {
    await plantOpenEstimate(db(), { status: index % 2 === 0 ? 'PREPARED' : 'DRAFT', templateEstimateId: template.estimateId, snapshot: { customerId: customer.id, rateIds: items, materialIds: [], usd: '1.0000', eur: '1.0000' } });
  }
  baseline = await saveMasterCheckpointByHand(db(), admin.user.id, 'Invented Preview Volume Baseline');
  await db().owner.query("UPDATE customer_rates SET value = '9.0000'");
  await db().owner.query("UPDATE process_items SET default_value = '8.0000'");
}, 600_000);

afterAll(async () => {
  await db().close();
});

describe('AC-C33b-7: the preview at the NFR-011 ceiling', () => {
  it('holds 500 customers and 50 items, a cell for each pair, and 200 open estimates over customers of the volume', async () => {
    const { rows } = await db().owner.query<{ customers: number; items: number; cells: number; open: number }>(
      "SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells, (SELECT count(*) FROM estimates WHERE status IN ('DRAFT', 'PREPARED') AND current_calculation_id IS NOT NULL)::int AS open",
    );
    expect(defined(rows[0]).customers).toBeGreaterThanOrEqual(CUSTOMERS);
    expect(defined(rows[0]).items).toBe(ITEMS);
    expect(defined(rows[0]).cells).toBeGreaterThanOrEqual(CUSTOMERS * ITEMS);
    expect(defined(rows[0]).open).toBeGreaterThanOrEqual(OPEN_ESTIMATES);
  });

  it(`${String(RUNS)} previews each plan every cell and every default, p95 of ${String(P95_LIMIT_MS / 1000)} s or less, and count the 200 open estimates`, async () => {
    const durations: number[] = [];
    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const answer = await preview.previewRevert(admin, baseline);
      durations.push(performance.now() - started);
      expect(answer.outcome).toBe('ready');
      expect(defined(answer.masters).customerRates.changed).toBeGreaterThanOrEqual(CUSTOMERS);
      expect(defined(answer.masters).processRates.changed).toBe(ITEMS);
      const estimates = defined(answer.estimates);
      expect(estimates.draft + estimates.prepared).toBeGreaterThanOrEqual(OPEN_ESTIMATES);
    }
    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = defined(sorted[Math.ceil(0.95 * sorted.length) - 1]);
    process.stdout.write(`\nAQP-672 NFR-033 revert preview at ${String(CUSTOMERS)} customers x ${String(ITEMS)} items, ${String(OPEN_ESTIMATES)} open estimates: ${durations.map((each) => each.toFixed(0)).join(', ')} ms, p95 ${p95.toFixed(0)} ms (limit ${String(P95_LIMIT_MS)} ms).\n`);
    expect(p95).toBeLessThanOrEqual(P95_LIMIT_MS);
  }, 300_000);

  it('the revert of the same data makes the counts the preview gave, and leaves today\'s masters equal to the checkpoint\'s', async () => {
    const answer = await preview.previewRevert(admin, baseline);
    const reverted = await checkpoints.revertToCheckpoint(admin, baseline, { password: RIGHT, baseVersion: answer.base.version, baseMasterState: answer.base.masterState });
    expect(reverted.masters).toEqual(answer.masters);
    expect(reverted.configuration).toBeNull();
    expect(defined(answer.base.masterState)).toMatch(/^[0-9a-f]{64}$/);
    const after = await preview.previewRevert(admin, baseline);
    expect(after.outcome).toBe('nothing-to-revert');
    expect(after.base.masterState).toBe(hashMasterSnapshot(await readMasters()));
  }, 300_000);
});
