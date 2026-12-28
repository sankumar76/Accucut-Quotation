import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defined } from '../support/defined';
import { formatReport, nearestRank, summarise } from '../support/perf-stats';
import { addRemovedMaterials } from '../support/removed-materials';
import { openPreviewVolume, VOLUME_CUSTOMERS, VOLUME_ITEMS, type PreviewVolume } from '../support/revert-preview-volume';

/**
 * AQP-672 AC-C33b-7, the verdict of NFR-033 for the read-only revert preview (ADR-022 Addendum 1 point 1 and Addendum 3 point 7e; test strategy 8.3 (b); DL-960 C16): 500 customers x 50 items (25,000 customer rates, every
 * cell and every default changed from the checkpoint), 200 materials, 50 treatments, 25 open estimates and 5 Approved and 5 Quoted ones with `tree500` parts (17,500 `estimate_nodes` rows), one material added and none named
 * by an estimate, one deleted, the three two-name swaps, a treatment added and both exchange rates changed, as the runtime role against real PostgreSQL, the production password-hash cost. `RUNS` is 20 (test strategy 8.3, line (b) takes the same changes as the revert's line (a); DL-962 (5)): the p95 is the nearest rank, `ceil(0.95 n) - 1`, the 19th of 20, 2 seconds or less, and the median is reported. Run alone: `vitest.perf.config.ts` runs `tests/perf/` one file at a time, and `npm run test:perf` is the command. The first complete run
 * on the head is the reading of record (C16): it is not re-run for a slow figure, only for a set-up error, which is written down first. The report names the machine, and every duration is printed. Every value is invented.
 *
 * **Run hygiene** (test strategy 8.3): `VACUUM (ANALYZE)` of the master tables, the checkpoint and snapshot tables and the audit log runs before every run, outside the timer, so the set-up's dead rows are not read by run 1 (the preview writes nothing, so nothing changes between runs). **Load**: this file never samples, reads or judges
 * the machine's load (DL-057). A sampler outside it writes to the run log beside this output, and the person taking the reading applies the load ceiling from that log. So that its samples can be matched to the runs, each run prints its start and end instants (UTC, ISO 8601) and the seed counts are printed once.
 *
 * **Many removed materials** (AQP-689, PRF-01): a second case adds 100 materials after the checkpoint and holds the same p95. Its lines are written so that the sampler's helper does not read them as runs of the
 * verdict above: a miss here ends the file with a failing exit, and the load of its runs is not judged.
 */

const RUNS = 20;
const P95_LIMIT_MS = 2000;
const REMOVED_MATERIALS = 100;

let volume: PreviewVolume;

beforeAll(async () => {
  volume = await openPreviewVolume('verdict');
}, 900_000);

afterAll(async () => {
  await volume.world.db.close();
});

describe('AC-C33b-7 (NFR-033): the revert preview at the planning ceiling', () => {
  it('has a p95 of 2 seconds or less over 20 runs, each planning every cell and counting the open and locked estimates', async () => {
    const seed = defined((await volume.world.db.owner.query<{ customers: number; items: number; cells: number; materials: number; treatments: number; open: number; approved: number; quoted: number; nodes: number }>(
      `SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells, (SELECT count(*) FROM materials)::int AS materials,
              (SELECT count(*) FROM treatments)::int AS treatments, (SELECT count(*) FROM estimates WHERE status IN ('DRAFT', 'PREPARED'))::int AS open, (SELECT count(*) FROM estimates WHERE status = 'APPROVED')::int AS approved,
              (SELECT count(*) FROM estimates WHERE status = 'QUOTED')::int AS quoted, (SELECT count(*) FROM estimate_nodes)::int AS nodes`,
    )).rows[0]);
    // The seed counts of the reading (C27), printed once so the record can state them beside the durations.
    process.stdout.write(`\nSeed: ${String(seed.customers)} customers, ${String(seed.items)} process items, ${String(seed.cells)} customer rate rows, ${String(seed.materials)} materials, ${String(seed.treatments)} treatments, ${String(seed.open)} open estimates, ${String(seed.approved)} Approved, ${String(seed.quoted)} Quoted, ${String(seed.nodes)} estimate_nodes rows\n`);
    const durations: number[] = [];
    for (let run = 1; run <= RUNS; run += 1) {
      // Outside the timer and any transaction (test strategy 8.3).
      await volume.world.db.owner.query('VACUUM (ANALYZE) process_items, customer_rates, materials, treatments, exchange_rates, config_versions, config_checkpoints, master_snapshots, audit_log');
      const startedAt = new Date().toISOString();
      const started = performance.now();
      const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
      durations.push(performance.now() - started);
      process.stdout.write(`  run ${String(run)}: start ${startedAt}, end ${new Date().toISOString()}, ${defined(durations.at(-1)).toFixed(0)} ms\n`);
      expect(answer.outcome).toBe('ready');
      expect(defined(answer.masters).customerRates.changed).toBeGreaterThanOrEqual(VOLUME_CUSTOMERS);
      expect(defined(answer.masters).processRates.changed).toBe(VOLUME_ITEMS);
      expect(defined(answer.masters).materials).toMatchObject({ added: 1 });
      const estimates = defined(answer.estimates);
      expect(estimates.draft + estimates.prepared).toBeGreaterThanOrEqual(volume.openEstimates);
    }
    const summary = summarise(durations);
    process.stdout.write(`\n${formatReport(`NFR-033 revert preview, ${String(VOLUME_CUSTOMERS)} customers x ${String(VOLUME_ITEMS)} items, ${String(volume.openEstimates)} open estimates with tree500 parts, 10 locked`, summary)}  every run (ms): ${durations.map((each) => each.toFixed(0)).join(', ')}\n`);
    expect(nearestRank(durations, 95)).toBeLessThanOrEqual(P95_LIMIT_MS);
  }, 600_000);

  // Last: it changes the volume.
  it(`has a p95 of 2 seconds or less with ${String(REMOVED_MATERIALS)} more materials removed (AQP-689)`, async () => {
    await addRemovedMaterials(volume.world.db, REMOVED_MATERIALS);
    await volume.world.db.owner.query('VACUUM (ANALYZE) materials, estimates, estimate_nodes');
    const durations: number[] = [];
    for (let run = 1; run <= RUNS; run += 1) {
      const started = performance.now();
      const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
      durations.push(performance.now() - started);
      process.stdout.write(`  many removed materials, run ${String(run)}: ${defined(durations.at(-1)).toFixed(0)} ms\n`);
      expect(answer.outcome).toBe('ready');
      expect(defined(answer.masters).materials.removed).toBe(REMOVED_MATERIALS + 1);
      expect(defined(answer.estimates).lockedBlocked).toBe(1);
    }
    process.stdout.write(`\n${formatReport(`NFR-033 revert preview with ${String(REMOVED_MATERIALS + 1)} materials removed`, summarise(durations))}`);
    expect(nearestRank(durations, 95)).toBeLessThanOrEqual(P95_LIMIT_MS);
  }, 600_000);
});
