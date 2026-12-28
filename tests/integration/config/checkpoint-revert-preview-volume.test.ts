import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';

import { defined } from '../../support/defined';
import { formatReport, summarise } from '../../support/perf-stats';
import { addRemovedMaterials, restoreRemovedMaterials } from '../../support/removed-materials';
import { openPreviewVolume, VOLUME_CUSTOMERS, VOLUME_ITEMS, VOLUME_PASSWORD, type PreviewVolume } from '../../support/revert-preview-volume';

/**
 * AQP-672, AC-C33b-7 (NFR-033; ADR-022 Addendum 1 point 1; DL-960 C16; test strategy 8.3 (b)): the revert preview at the NFR-011 planning ceiling of 500 customers x 50 items, **a regression catch on the pull-request path, not the
 * verdict**. This path runs beside many other files on a shared machine, so a timing taken here is not a measure of the 2 s target (the same split as `tests/integration/calc/recalculate.test.ts` and
 * `tests/perf/calc-500-nodes.test.ts`). The verdict, p95 2 s or less, is `tests/perf/checkpoint-revert-preview-500x50.test.ts`, run alone with `npm run test:perf`. Here the figure is printed, and the bound of 15 s (three times
 * the revert's NFR, five times the preview's) only catches a preview that has become many times slower (a statement that no longer uses its index, a snapshot parsed per cell). The lighter seed (200 open estimates with no
 * parts) keeps the run short. The same data is then reverted, and the counts the revert made are the counts the preview gave (AC-C33b-3 at volume), in terms of the one plan both run. Every name and figure is invented (ADR-014).
 */

const RUNS = 5;
const REGRESSION_BOUND_MS = 15_000;

let volume: PreviewVolume;

beforeAll(async () => {
  volume = await openPreviewVolume('light');
}, 600_000);

afterAll(async () => {
  await volume.world.db.close();
});

describe('AC-C33b-7: the preview at the NFR-011 ceiling', () => {
  it('holds 500 customers and 50 items, a cell for each pair, and the open estimates over customers of the volume', async () => {
    const { rows } = await volume.world.db.owner.query<{ customers: number; items: number; cells: number; open: number }>(
      "SELECT (SELECT count(*) FROM customers)::int AS customers, (SELECT count(*) FROM process_items)::int AS items, (SELECT count(*) FROM customer_rates)::int AS cells, (SELECT count(*) FROM estimates WHERE status IN ('DRAFT', 'PREPARED') AND current_calculation_id IS NOT NULL)::int AS open",
    );
    expect(defined(rows[0]).customers).toBeGreaterThanOrEqual(VOLUME_CUSTOMERS);
    expect(defined(rows[0]).items).toBe(VOLUME_ITEMS);
    expect(defined(rows[0]).cells).toBeGreaterThanOrEqual(VOLUME_CUSTOMERS * VOLUME_ITEMS);
    expect(defined(rows[0]).open).toBeGreaterThanOrEqual(volume.openEstimates);
  });

  it('plans every cell and every default and counts the open estimates, and fails only above the regression bound (the 2 s verdict is the perf test)', async () => {
    const durations: number[] = [];
    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
      durations.push(performance.now() - started);
      expect(answer.outcome).toBe('ready');
      expect(defined(answer.masters).customerRates.changed).toBeGreaterThanOrEqual(VOLUME_CUSTOMERS);
      expect(defined(answer.masters).processRates.changed).toBe(VOLUME_ITEMS);
      const estimates = defined(answer.estimates);
      expect(estimates.draft + estimates.prepared).toBeGreaterThanOrEqual(volume.openEstimates);
    }
    const summary = summarise(durations);
    process.stdout.write(`\n${formatReport(`AQP-672 NFR-033 revert preview, ${String(VOLUME_CUSTOMERS)} customers x ${String(VOLUME_ITEMS)} items, ${String(volume.openEstimates)} open estimates (pull-request path: a regression catch above ${String(REGRESSION_BOUND_MS)} ms, not the verdict)`, summary)}`);
    expect(summary.p95Ms).toBeLessThanOrEqual(REGRESSION_BOUND_MS);
  }, 300_000);

  it("the revert of the same data makes the counts the preview gave, and leaves today's masters equal to the checkpoint's", async () => {
    const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
    const reverted = await volume.checkpoints.revertToCheckpoint(volume.admin, volume.baseline, { password: VOLUME_PASSWORD, baseVersion: answer.base.version, baseMasterState: answer.base.masterState });
    expect(reverted.masters).toEqual(answer.masters);
    expect(reverted.configuration).toBeNull();
    expect(defined(answer.base.masterState)).toMatch(/^[0-9a-f]{64}$/);
    const after = await volume.preview.previewRevert(volume.admin, volume.baseline);
    expect(after.outcome).toBe('nothing-to-revert');
    expect(after.base.masterState).toBe(hashMasterSnapshot(await createMasterSnapshotRepository(volume.world.db.prisma).readMasterSnapshot()));
  }, 300_000);

  it('with a hundred materials added since, the preview counts them all as removed and the estimate that names them as locked, and the revert removes the same (AQP-689)', async () => {
    const removed = await addRemovedMaterials(volume.world.db, 100);
    const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
    expect(answer.outcome).toBe('ready');
    expect(defined(answer.masters).materials).toEqual({ changed: 0, added: 0, removed: 100 });
    expect(defined(answer.estimates).lockedBlocked).toBe(1);
    const reverted = await volume.checkpoints.revertToCheckpoint(volume.admin, volume.baseline, { password: VOLUME_PASSWORD, baseVersion: answer.base.version, baseMasterState: answer.base.masterState });
    expect(reverted.masters).toEqual(answer.masters);
    expect((await volume.preview.previewRevert(volume.admin, volume.baseline)).outcome).toBe('nothing-to-revert');
    // The speed test does this before each of its runs.
    await restoreRemovedMaterials(volume.world.db, removed);
    expect(defined((await volume.preview.previewRevert(volume.admin, volume.baseline)).masters).materials).toEqual({ changed: 0, added: 0, removed: 100 });
  }, 300_000);
});
