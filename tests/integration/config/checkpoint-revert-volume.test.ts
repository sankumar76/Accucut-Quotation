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
 * AQP-671, NFR-011 (the planning ceiling of 500 customers x 50 items, which is 25,000 customer rate rows and a snapshot of about 1.2 to 1.6 MB of JSON): **the correctness of the revert at that volume, and a regression
 * bound. This file does not judge NFR-033** (ADR-022 Addendum 3 point 7d, test strategy 8.3 line (c), DL-960 C16): the verdict, p95 5 s or less with the full NFR-011 seed and the production hash cost, is
 * `tests/perf/checkpoint-revert-volume.test.ts`, run alone through `npm run test:perf`, because in the pull-request path 14 database files run at once and a timing measures the runner. Here every run puts back every
 * cell and every default, a material added after the checkpoint is removed (so the scan for open estimates that use it runs, over the nodes of one small estimate), and the table, the checks and the injected-failure
 * paths are as at the volume. The figure is printed against the NFR, and the bound is **15 s, three times the NFR**: it catches a real regression (a row-by-row apply would be many times slower) and does not fail under
 * 14 files at once. It is not widened without a master ruling. Against real PostgreSQL as the runtime role, with the real step-up and the real audit service. Every name and figure is invented (ADR-014).
 */

const CUSTOMERS = 500;
const ITEMS = 50;
const RUNS = 3;
/** A regression bound, not NFR-033 (which is 5 s, judged in `tests/perf/`): three times the NFR. */
const REGRESSION_LIMIT_MS = 15_000;
const NFR_033_MS = 5_000;
const RIGHT = 'Tn4#vLm8@Qz-volume';

let db: CalculationDatabase;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let baseline = '';
let baselineHash = '';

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
  // One small open estimate, so the scan for estimates that use a removed material has a row to read.
  await db.addCompleteEstimate({ parts: 2 });
  baseline = await saveMasterCheckpointByHand(db, admin.user.id, 'Invented Volume Baseline');
  baselineHash = hashMasterSnapshot(await readMasters());
}, 300_000);

afterAll(async () => {
  await db.close();
});

describe('NFR-011: the revert at the planning volume, its correctness and a regression bound (not the NFR-033 verdict)', () => {
  it('holds 500 customers and 50 items, and a cell for each pair', async () => {
    const { rows } = await db.owner.query<{ customers: number; items: number; cells: number }>(
      'SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells',
    );
    expect(defined(rows[0]).customers).toBeGreaterThanOrEqual(CUSTOMERS);
    expect(defined(rows[0]).items).toBe(ITEMS);
    expect(defined(rows[0]).cells).toBeGreaterThanOrEqual(CUSTOMERS * ITEMS);
  });

  it(`${String(RUNS)} reverts each put back every cell and every default and remove a material added after (regression bound ${String(REGRESSION_LIMIT_MS / 1000)} s; the NFR-033 verdict is in tests/perf), and each leaves today's masters equal to the checkpoint's`, async () => {
    const known = new Set((await readMasters()).materials.map((row) => row.id));
    const durations: number[] = [];
    for (let run = 1; run <= RUNS; run += 1) {
      await db.owner.query("UPDATE customer_rates SET value = '9.0000'");
      await db.owner.query("UPDATE process_items SET default_value = '8.0000'");
      await db.owner.query(
        `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ('Invented volume late material ${String(run)}', 'Invented late considered', '1.0000', '1.0000', '1.0000')`,
      );
      const base = await db.owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions');
      const request = { password: RIGHT, baseVersion: defined(base.rows[0]).number, baseMasterState: hashMasterSnapshot(await readMasters()) };
      const started = performance.now();
      const answer = await checkpoints.revertToCheckpoint(admin, baseline, request);
      durations.push(performance.now() - started);
      expect(defined(answer.masters).customerRates.changed).toBeGreaterThanOrEqual(CUSTOMERS);
      expect(defined(answer.masters).materials.removed).toBe(1);
      // The material added after the checkpoint stays listed as deleted, by design; every other list is the checkpoint's.
      const now = await readMasters();
      expect(hashMasterSnapshot({ ...now, materials: now.materials.filter((row) => known.has(row.id)) })).toBe(baselineHash);
    }
    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = defined(sorted[Math.ceil(0.95 * sorted.length) - 1]);
    process.stdout.write(
      `\nAQP-671 revert at ${String(CUSTOMERS)} customers x ${String(ITEMS)} items (pull-request path, regression bound only): ${durations.map((each) => each.toFixed(0)).join(', ')} ms, p95 ${p95.toFixed(0)} ms (NFR-033 is ${String(NFR_033_MS)} ms and is judged in tests/perf; this bound is ${String(REGRESSION_LIMIT_MS)} ms).\n`,
    );
    expect(p95).toBeLessThanOrEqual(REGRESSION_LIMIT_MS);
  }, 300_000);
});
