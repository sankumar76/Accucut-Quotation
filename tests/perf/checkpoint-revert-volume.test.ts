import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { systemClock } from '@/lib/time';
import { createPasswordHasher } from '@/server/auth/password-hasher';
import { createConfigCheckpointRepository } from '@/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { KEY_SECRET } from '../support/audit-database';
import { buildTree500, TREE500_NODE_COUNT } from '../support/builders/tree500';
import { insertUser } from '../support/builders/user';
import { type CalculationDatabase, idOf, openCalculationDatabase } from '../support/calculation-database';
import { completePartInputs } from '../support/complete-part';
import { defined } from '../support/defined';
import { formatReport, summarise } from '../support/perf-stats';
import { addRemovedMaterials, restoreRemovedMaterials } from '../support/removed-materials';
import { revertDependenciesOver, saveMasterCheckpointByHand } from '../support/revert-dependencies';
import { INVENTED_EXCHANGE_RATES, INVENTED_MATERIAL, INVENTED_RATE, customerName, customerShortName, materialName, processItemName, treatmentName } from './load/plan';

/**
 * NFR-033 (PRD NFR-011; ADR-022 Addendum 3 points 7d and 7e; test strategy 8.3; DL-960 C15 and C16): **the verdict**. A revert to a checkpoint that holds master data, at the NFR-011 volume, has a p95 of 5 s or less.
 * It runs alone, through `npm run test:perf` (`vitest.perf.config.ts`: this folder only, `fileParallelism: false`), never in the pull-request path, where 14 database files run at once and a timing measures the runner
 * (`tests/integration/config/checkpoint-revert-volume.test.ts` keeps the correctness at the volume and a 15 s regression bound that is **not** NFR-033).
 *
 * **The seed** (point 7e), inserted set-based as the owner, with the figures of the load check (`tests/perf/load/plan.ts`, ADR-014: every figure invented):
 *   - 500 customers, 50 Process Master items (the migration's 15 and 35 more), 25,000 customer rate rows, 200 materials and 50 treatments besides the system rows, and the 2 exchange rates;
 *   - 25 open estimates (13 Draft, 12 Prepared: 25 is NFR-010's concurrent users, one each, an architect's planning assumption) and 5 Approved and 5 Quoted, each with the `tree500` fixture of 500 nodes, every part naming
 *     one of the 200 materials, spread over all of them: 17,500 `estimate_nodes` rows, so the scan for open estimates that use a removed material has the whole table to read.
 *
 * **What each run disturbs after the baseline checkpoint**, so the revert does the whole of its work: every customer's cell and every default; one material added after the checkpoint and named by no estimate (the
 * scan runs over every node, finds nothing, and the soft-delete runs); one material deleted since (it is undeleted); a two-name swap in the materials, in the treatments and in the Process Master (the two-phase
 * rename); one treatment added after (it is deleted); both exchange rates changed.
 *
 * **The measure.** The clock covers the whole call: the target and table locks, the one read and plan under them, the material row locks and the count, the password at the **production hash cost** (argon2id, `createPasswordHasher()`),
 * today's snapshot stored by its hash, the automatic checkpoint, the set-based apply and the audit entry. `RUNS` is 20 (from the head after the fixes of #1203, DL-962 (5) (iii): set before that head's first sample, never used to re-read readings 1 and 2); the p95 is the nearest rank, `ceil(0.95 x n)`, the 19th of 20, and the median is reported.
 *
 * **The reading rule (C16), set before the first sample.** The first complete run on the head is the reading of record. A re-run counts only for a cause that is not the timing (a set-up error, the wrong-database
 * guard), written in the record before the re-run. The record gives the commit, the machine, every duration and the p95. A miss is a finding against NFR-033 and is fixed in the apply, never in the bound, the volume
 * or the number of runs.
 *
 * **Run hygiene** (DL-962 (5) (iv), test strategy 8.3): `VACUUM (ANALYZE)` of every table the disturbance and the revert write runs before every run, outside the timer, so run n does not carry the dead rows of runs 1 to n-1 (production
 * has autovacuum between reverts). **Load** (DL-962 (5) (ii)): this file never samples, reads or judges the machine's load (DL-057). A sampler outside it writes to the run log beside this output, and the person taking the
 * reading applies the load ceiling from that log. So that its samples can be matched to the runs, each run prints its start and end instants (UTC, ISO 8601) and the seed counts are printed once, by the first test.
 *
 * **Many removed materials** (AQP-689, PRF-01): a last case has each revert also remove 100 materials, and holds the same p95. Its lines are written so that the sampler's helper does not read them as runs of the
 * verdict above: a miss here ends the file with a failing exit, and the load of its runs is not judged.
 */

const CUSTOMERS = 500;
const ITEMS = 50;
const MATERIALS = 200;
const TREATMENTS = 50;
const DRAFT_ESTIMATES = 13;
const PREPARED_ESTIMATES = 12;
const APPROVED_ESTIMATES = 5;
const QUOTED_ESTIMATES = 5;
const RUNS = 20;
const REMOVED_MATERIALS = 100;
const P95_LIMIT_MS = 5_000;
const RIGHT = 'Tn4#vLm8@Qz-perf';

let db: CalculationDatabase;
let checkpoints: ConfigCheckpointService;
let admin: ConfigEditCaller;
let baseline = '';
let baselineMasters: MasterSnapshot;
const materialIds: string[] = [];

const readMasters = () => createMasterSnapshotRepository(db.prisma).readMasterSnapshot();

/** One estimate of `tree500`, inserted in one statement: every part names one of the materials, chosen from `offset` on so the 35 estimates together name all 200. */
async function insertTree500Estimate(status: 'DRAFT' | 'PREPARED' | 'APPROVED', offset: number): Promise<string> {
  const tree = buildTree500();
  const estimateId = await db.addEstimate({ engineer: true, status });
  const base = completePartInputs();
  const ids = tree.nodes.map(() => randomUUID());
  const nextPlace = new Map<number | null, number>();
  const rows = tree.nodes.map((node) => {
    const sortIndex = nextPlace.get(node.parentIndex) ?? 0;
    nextPlace.set(node.parentIndex, sortIndex + 1);
    const typed = Object.fromEntries([...node.inputs].map(([fieldId, value]) => [fieldId, value.toFixed(2)]));
    return {
      id: defined(ids[node.index]),
      parentId: node.parentIndex === null ? null : defined(ids[node.parentIndex]),
      sortIndex,
      inputs: { ...base, ...typed, [idOf('E')]: defined(materialIds[(offset + node.index) % MATERIALS]) },
    };
  });
  await db.owner.query(
    `INSERT INTO estimate_nodes (id, estimate_id, parent_id, sort_index, node_kind, inputs)
     SELECT t.id, $1::uuid, t."parentId", t."sortIndex", 'PART', t.inputs
     FROM jsonb_to_recordset($2::jsonb) AS t(id uuid, "parentId" uuid, "sortIndex" int, inputs jsonb)`,
    [estimateId, JSON.stringify(rows)],
  );
  return estimateId;
}

/** The NFR-011 volume of the masters and the estimates (see the header), as the owner, set-based. */
async function seedVolume(): Promise<void> {
  const { rows } = await db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM process_items');
  const seeded = defined(rows[0]).n;
  await db.owner.query(`INSERT INTO process_items (name, unit, default_value) SELECT 'Volume process item ' || lpad(n::text, 2, '0'), 'unit', '${INVENTED_RATE}' FROM generate_series(1, ${String(ITEMS - seeded)}) AS n`);
  await db.owner.query(
    `INSERT INTO customers (name, short_name) SELECT 'Volume customer ' || lpad(n::text, 3, '0'), 'VOL' || lpad(n::text, 3, '0') FROM generate_series(1, ${String(CUSTOMERS)}) AS n`,
  );
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, p.id, p.default_value FROM customers c CROSS JOIN process_items p ON CONFLICT DO NOTHING');
  const inserted = await db.owner.query<{ id: string }>(
    `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate)
     SELECT 'Volume material ' || lpad(n::text, 3, '0'), 'Volume considered ' || lpad(n::text, 3, '0'), $1, $2, $3 FROM generate_series(1, ${String(MATERIALS)}) AS n RETURNING id::text AS id`,
    [INVENTED_MATERIAL.pricePerKg, INVENTED_MATERIAL.specificGravity, INVENTED_MATERIAL.scrapRate],
  );
  materialIds.push(...inserted.rows.map((row) => row.id));
  await db.owner.query(`INSERT INTO treatments (name) SELECT 'Volume treatment ' || lpad(n::text, 2, '0') FROM generate_series(1, ${String(TREATMENTS)}) AS n`);
  await db.owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'USD'", [INVENTED_EXCHANGE_RATES.usd]);
  await db.owner.query("UPDATE exchange_rates SET inr_value = $1 WHERE currency = 'EUR'", [INVENTED_EXCHANGE_RATES.eur]);

  let offset = 0;
  for (const [status, count] of [['DRAFT', DRAFT_ESTIMATES], ['PREPARED', PREPARED_ESTIMATES], ['APPROVED', APPROVED_ESTIMATES + QUOTED_ESTIMATES]] as const) {
    const created: string[] = [];
    for (let index = 0; index < count; index += 1) {
      created.push(await insertTree500Estimate(status, offset));
      offset += 13;
    }
    if (status === 'APPROVED') {
      // The last five are Quoted: the quote columns are set with the status (`ck_estimates_quoted`).
      await db.owner.query("UPDATE estimates SET status = 'QUOTED', quoted_at = now(), quoted_by = $2::uuid WHERE id = ANY($1::uuid[])", [created.slice(APPROVED_ESTIMATES), db.personId]);
    }
  }
}

/** A two-name swap in one table: the first row takes a placeholder, the second the first's name, the first the second's. */
async function swapNames(table: 'materials' | 'treatments' | 'process_items', column: string, firstId: string, secondId: string): Promise<void> {
  const { rows } = await db.owner.query<{ a: string; b: string }>(
    `SELECT (SELECT ${column} FROM ${table} WHERE id = $1::uuid) AS a, (SELECT ${column} FROM ${table} WHERE id = $2::uuid) AS b`,
    [firstId, secondId],
  );
  const { a, b } = defined(rows[0]);
  await db.owner.query(`UPDATE ${table} SET ${column} = '~swap' WHERE id = $1::uuid`, [firstId]);
  await db.owner.query(`UPDATE ${table} SET ${column} = $2 WHERE id = $1::uuid`, [secondId, a]);
  await db.owner.query(`UPDATE ${table} SET ${column} = $2 WHERE id = $1::uuid`, [firstId, b]);
}

const idOfName = async (table: string, column: string, name: string): Promise<string> =>
  defined((await db.owner.query<{ id: string }>(`SELECT id::text AS id FROM ${table} WHERE ${column} = $1`, [name])).rows[0]).id;

/** Everything the revert has to put back, changed again after the baseline (see the header). `run` makes the names of what is added new. */
async function disturb(run: number): Promise<void> {
  await db.owner.query("UPDATE customer_rates SET value = '9.0000'");
  await db.owner.query("UPDATE process_items SET default_value = '8.0000'");
  await db.owner.query(
    `INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ('Volume late material ${String(run)}', 'Volume late considered ${String(run)}', $1, $2, $3)`,
    [INVENTED_MATERIAL.pricePerKg, INVENTED_MATERIAL.specificGravity, INVENTED_MATERIAL.scrapRate],
  );
  await db.owner.query('UPDATE materials SET deleted_at = now() WHERE id = $1::uuid', [defined(materialIds.at(-1))]);
  await swapNames('materials', 'material_in_drawing', defined(materialIds[0]), defined(materialIds[1]));
  await swapNames('treatments', 'name', await idOfName('treatments', 'name', treatmentName(1)), await idOfName('treatments', 'name', treatmentName(2)));
  await swapNames('process_items', 'name', await idOfName('process_items', 'name', processItemName(1)), await idOfName('process_items', 'name', processItemName(2)));
  await db.owner.query('INSERT INTO treatments (name) VALUES ($1)', [`Volume late treatment ${String(run)}`]);
  await db.owner.query("UPDATE exchange_rates SET inr_value = '81.0000' WHERE currency = 'USD'");
  await db.owner.query("UPDATE exchange_rates SET inr_value = '91.0000' WHERE currency = 'EUR'");
}

beforeAll(async () => {
  db = await openCalculationDatabase();
  const hasher = createPasswordHasher();
  checkpoints = createConfigCheckpointService({
    configurations: createConfigRepository(db.prisma),
    checkpoints: createConfigCheckpointRepository(db.prisma),
    masters: db.masterRepository,
    ...revertDependenciesOver(db.prisma),
    stepUp: createStepUpService({ users: db.users, throttles: db.throttles, hasher, clock: systemClock, keySecret: KEY_SECRET }),
    transactions: db.transactions,
    audit: db.audit,
    cache: createConfigVersionCache(),
  });
  const { id } = await insertUser(db.users, hasher, { email: 'perf-volume@example.test', name: 'Invented Perf Admin', role: 'ADMIN', password: RIGHT });
  admin = { user: { id, name: 'Invented Perf Admin', role: 'ADMIN' }, requestId: 'req-0000a0a0' };
  await seedVolume();
  baseline = await saveMasterCheckpointByHand(db, admin.user.id, 'Invented Volume Baseline');
  baselineMasters = await readMasters();
}, 900_000);

afterAll(async () => {
  await db.close();
});

describe('NFR-033: a revert to a checkpoint with master data at the NFR-011 volume has a p95 of 5 s or less (20 runs, production hash cost)', { timeout: 900_000 }, () => {
  it('holds the volume of NFR-011: 500 customers, 50 items, a cell for each pair, 200 materials, 50 treatments, 35 estimates of 500 parts', async () => {
    const { rows } = await db.owner.query<{ customers: number; items: number; cells: number; materials: number; treatments: number; estimates: number; nodes: number; open: number }>(
      `SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells,
              (SELECT count(*) FROM materials WHERE NOT is_system AND NOT is_hidden)::int AS materials, (SELECT count(*) FROM treatments WHERE NOT is_system)::int AS treatments,
              (SELECT count(*) FROM estimates)::int AS estimates, (SELECT count(*) FROM estimate_nodes)::int AS nodes, (SELECT count(*) FROM estimates WHERE status IN ('DRAFT', 'PREPARED'))::int AS open`,
    );
    const volume = defined(rows[0]);
    const approvedAndQuoted = defined((await db.owner.query<{ approved: number; quoted: number }>("SELECT count(*) FILTER (WHERE status = 'APPROVED')::int AS approved, count(*) FILTER (WHERE status = 'QUOTED')::int AS quoted FROM estimates")).rows[0]);
    // The seed counts of the reading (C27), printed once so the record can state them beside the durations.
    process.stdout.write(`\nSeed: ${String(volume.customers)} customers, ${String(volume.items)} process items, ${String(volume.cells)} customer rate rows, ${String(volume.materials)} materials, ${String(volume.treatments)} treatments, ${String(volume.open)} open estimates, ${String(approvedAndQuoted.approved)} Approved, ${String(approvedAndQuoted.quoted)} Quoted, ${String(volume.nodes)} estimate_nodes rows\n`);
    expect(volume.customers).toBeGreaterThanOrEqual(CUSTOMERS);
    expect(volume.items).toBe(ITEMS);
    expect(volume.cells).toBeGreaterThanOrEqual(CUSTOMERS * ITEMS);
    expect(volume.materials).toBeGreaterThanOrEqual(MATERIALS);
    expect(volume.treatments).toBeGreaterThanOrEqual(TREATMENTS);
    expect(volume.open).toBe(DRAFT_ESTIMATES + PREPARED_ESTIMATES);
    expect(volume.nodes).toBeGreaterThanOrEqual((DRAFT_ESTIMATES + PREPARED_ESTIMATES + APPROVED_ESTIMATES + QUOTED_ESTIMATES) * TREE500_NODE_COUNT);
    expect(customerName(1)).toBe('Volume customer 001');
    expect(customerShortName(1)).toBe('VOL001');
    expect(materialName(1)).toBe('Volume material 001');
  });

  it(`${String(RUNS)} reverts, each putting back every cell, default, name and material, p95 of ${String(P95_LIMIT_MS / 1000)} s or less, and each leaves today's masters equal to the checkpoint's`, async () => {
    const wanted = hashMasterSnapshot(baselineMasters);
    const durations: number[] = [];
    for (let run = 1; run <= RUNS; run += 1) {
      await disturb(run);
      // Outside the timer and any transaction, before the base read (test strategy 8.3): the tables the disturbance and the revert write.
      await db.owner.query('VACUUM (ANALYZE) process_items, customer_rates, materials, treatments, exchange_rates, config_versions, config_checkpoints, master_snapshots, audit_log');
      const base = await db.owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions');
      const request = { password: RIGHT, baseVersion: defined(base.rows[0]).number, baseMasterState: hashMasterSnapshot(await readMasters()) };
      const startedAt = new Date().toISOString();
      const started = performance.now();
      const answer = await checkpoints.revertToCheckpoint(admin, baseline, request);
      durations.push(performance.now() - started);
      process.stdout.write(`  run ${String(run)}: start ${startedAt}, end ${new Date().toISOString()}, ${defined(durations.at(-1)).toFixed(0)} ms\n`);
      const masters = defined(answer.masters);
      expect(masters.customerRates.changed).toBeGreaterThanOrEqual(CUSTOMERS);
      expect(masters.materials.removed).toBe(1);
      expect(masters.materials.added).toBe(1);
      expect(masters.treatments.removed).toBe(1);
      expect(hashMasterSnapshot(await readMasters())).toBe(wanted);
    }
    const summary = summarise(durations);
    process.stdout.write(`\n${formatReport(`NFR-033 revert at ${String(CUSTOMERS)} customers x ${String(ITEMS)} items, ${String(MATERIALS)} materials, ${String(TREATMENTS)} treatments, 35 estimates of ${String(TREE500_NODE_COUNT)} parts, production hash cost`, summary)}  durations (ms): ${durations.map((each) => each.toFixed(0)).join(', ')}\n  limit: p95 ${String(P95_LIMIT_MS)} ms\n`);
    expect(summary.p95Ms).toBeLessThanOrEqual(P95_LIMIT_MS);
  });

  // Last: it changes the volume.
  it(`${String(RUNS)} reverts that also remove ${String(REMOVED_MATERIALS)} materials, p95 of ${String(P95_LIMIT_MS / 1000)} s or less (AQP-689)`, async () => {
    const wanted = hashMasterSnapshot(baselineMasters);
    const removed = await addRemovedMaterials(db, REMOVED_MATERIALS);
    const durations: number[] = [];
    for (let run = 1; run <= RUNS; run += 1) {
      await restoreRemovedMaterials(db, removed);
      await disturb(RUNS + run);
      await db.owner.query('VACUUM (ANALYZE) process_items, customer_rates, materials, treatments, exchange_rates, config_versions, config_checkpoints, master_snapshots, audit_log, estimates, estimate_nodes');
      const base = await db.owner.query<{ number: number }>('SELECT max(number)::int AS number FROM config_versions');
      const request = { password: RIGHT, baseVersion: defined(base.rows[0]).number, baseMasterState: hashMasterSnapshot(await readMasters()) };
      const started = performance.now();
      const answer = await checkpoints.revertToCheckpoint(admin, baseline, request);
      durations.push(performance.now() - started);
      process.stdout.write(`  many removed materials, run ${String(run)}: ${defined(durations.at(-1)).toFixed(0)} ms\n`);
      expect(defined(answer.masters).materials.removed).toBe(REMOVED_MATERIALS + 1);
      expect(hashMasterSnapshot(await readMasters())).toBe(wanted);
    }
    const summary = summarise(durations);
    process.stdout.write(`\n${formatReport(`NFR-033 revert with ${String(REMOVED_MATERIALS + 1)} materials removed`, summary)}`);
    expect(summary.p95Ms).toBeLessThanOrEqual(P95_LIMIT_MS);
  });
});
