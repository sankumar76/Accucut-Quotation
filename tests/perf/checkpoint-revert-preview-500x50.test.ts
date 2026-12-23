import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defined } from '../support/defined';
import { formatReport, nearestRank, summarise } from '../support/perf-stats';
import { openPreviewVolume, VOLUME_CUSTOMERS, VOLUME_ITEMS, type PreviewVolume } from '../support/revert-preview-volume';

/**
 * AQP-672 AC-C33b-7, the verdict of NFR-033 for the read-only revert preview (ADR-022 Addendum 1 point 1 and Addendum 3 point 7e; test strategy 8.3 (b); DL-960 C16): 500 customers x 50 items (25,000 customer rates, every
 * cell and every default changed from the checkpoint), 200 materials, 50 treatments, 25 open estimates and 5 Approved and 5 Quoted ones with `tree500` parts (17,500 `estimate_nodes` rows), one material added and none named
 * by an estimate, one deleted, the three two-name swaps, a treatment added and both exchange rates changed, as the runtime role against real PostgreSQL, the production password-hash cost. 5 runs, p95 by the index `ceil(0.95 n) - 1` (the maximum at 5 runs), 2 seconds or less. Run alone: `vitest.perf.config.ts` runs `tests/perf/` one file at a time, and `npm run test:perf` is the command. The first complete run
 * on the head is the reading of record (C16): it is not re-run for a slow figure, only for a set-up error, which is written down first. The report names the machine, and every duration is printed. Every value is invented.
 */

const RUNS = 5;
const P95_LIMIT_MS = 2000;

let volume: PreviewVolume;

beforeAll(async () => {
  volume = await openPreviewVolume('verdict');
}, 900_000);

afterAll(async () => {
  await volume.world.db.close();
});

describe('AC-C33b-7 (NFR-033): the revert preview at the planning ceiling', () => {
  it('has a p95 of 2 seconds or less over 5 runs, each planning every cell and counting the open and locked estimates', async () => {
    const durations: number[] = [];
    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const answer = await volume.preview.previewRevert(volume.admin, volume.baseline);
      durations.push(performance.now() - started);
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
});
