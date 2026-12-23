import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { systemClock } from '@/lib/time';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../../support/audit-database';
import { createTestHasher, insertUser } from '../../support/builders/user';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { defined } from '../../support/defined';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../../support/revert-dependencies';

/**
 * AQP-671, NFR-033 and NFR-011 (ADR-022, performance: "Revert p95 5 s or less"; the planning ceiling of 500 customers x 50 items, which is 25,000 customer rate rows and a snapshot of about 1.2 to 1.6 MB of JSON):
 * the timed test of the revert at that volume, against real PostgreSQL as the runtime role, with the real step-up and the real audit service. Each run first changes every customer's cell and every default, so the
 * revert has the whole of the table to put back; the clock covers the whole call (the two reads and plans, the table locks, today's snapshot stored by its hash, the automatic checkpoint, the set-based apply and
 * the audit entry). The figure is printed whatever it is. Every name and figure is invented (ADR-014).
 */

const CUSTOMERS = 500;
const ITEMS = 50;
const RUNS = 5;
const P95_LIMIT_MS = 5_000;
const RIGHT = 'Tn4#vLm8@Qz-volume';

let db: CalculationDatabase;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let baseline = '';

const readMasters = () => createMasterSnapshotRepository(db.prisma).readMasterSnapshot();

beforeAll(async () => {
  db = await openCalculationDatabase();
  const stepUp = createStepUpService({ users: db.users, throttles: db.throttles, hasher: createTestHasher(), clock: systemClock, keySecret: KEY_SECRET });
  checkpoints = createConfigCheckpointService({
    configurations: createConfigRepository(db.prisma),
    checkpoints: createConfigCheckpointRepository(db.prisma),
    masters: db.masterRepository,
    ...revertDependenciesOver(db.prisma),
    stepUp,
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
  });
  const { id } = await insertUser(db.users, createTestHasher(), { email: 'volume@example.test', name: 'Invented Volume Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Volume Admin', role: 'ADMIN' }, requestId: 'req-0000a0a0' };

  // The planning volume: 500 customers, 50 items in all (the seed has 15), and a cell for each pair.
  const { rows } = await db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM process_items');
  const seeded = defined(rows[0]).n;
  await db.owner.query(`INSERT INTO process_items (name, unit, default_value) SELECT 'Invented volume item ' || lpad(n::text, 3, '0'), 'unit', '1.0000' FROM generate_series(1, ${String(ITEMS - seeded)}) AS n`);
  await db.owner.query(`INSERT INTO customers (name, short_name) SELECT 'Invented volume customer ' || lpad(n::text, 4, '0'), 'V' || lpad(n::text, 4, '0') FROM generate_series(1, ${String(CUSTOMERS)}) AS n`);
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, p.id, p.default_value FROM customers c CROSS JOIN process_items p ON CONFLICT DO NOTHING');
  baseline = await saveMasterCheckpointByHand(db, admin.user.id, 'Invented Volume Baseline');
}, 300_000);

afterAll(async () => {
  await db.close();
});

describe('NFR-033: the revert at the planning volume', () => {
  it('holds 500 customers and 50 items, and a cell for each pair', async () => {
    const { rows } = await db.owner.query<{ customers: number; items: number; cells: number }>(
      'SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells',
    );
    expect(defined(rows[0]).customers).toBeGreaterThanOrEqual(CUSTOMERS);
    expect(defined(rows[0]).items).toBe(ITEMS);
    expect(defined(rows[0]).cells).toBeGreaterThanOrEqual(CUSTOMERS * ITEMS);
  });

  it(`${String(RUNS)} reverts each put back every cell and every default, p95 of ${String(P95_LIMIT_MS / 1000)} s or less, and each leaves today's masters equal to the checkpoint's`, async () => {
    const wanted = hashMasterSnapshot(await readMasters());
    const durations: number[] = [];
    for (let run = 0; run < RUNS; run += 1) {
      await db.owner.query("UPDATE customer_rates SET value = '9.0000'");
      await db.owner.query("UPDATE process_items SET default_value = '8.0000'");
      const base = await db.owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions');
      const request = { password: RIGHT, baseVersion: defined(base.rows[0]).number, baseMasterState: hashMasterSnapshot(await readMasters()) };
      const started = performance.now();
      const answer = await checkpoints.revertToCheckpoint(admin, baseline, request);
      durations.push(performance.now() - started);
      expect(defined(answer.masters).customerRates.changed).toBeGreaterThanOrEqual(CUSTOMERS);
      expect(hashMasterSnapshot(await readMasters())).toBe(wanted);
    }
    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = defined(sorted[Math.ceil(0.95 * sorted.length) - 1]);
    process.stdout.write(`\nAQP-671 NFR-033 revert at ${String(CUSTOMERS)} customers x ${String(ITEMS)} items: ${durations.map((each) => each.toFixed(0)).join(', ')} ms, p95 ${p95.toFixed(0)} ms (limit ${String(P95_LIMIT_MS)} ms).\n`);
    expect(p95).toBeLessThanOrEqual(P95_LIMIT_MS);
  }, 300_000);
});
