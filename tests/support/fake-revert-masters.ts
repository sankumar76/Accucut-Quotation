import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot } from '../../src/lib/config/master-snapshot';
import type { ConfigCheckpointDependencies } from '../../src/server/services/config-checkpoint-service';

/**
 * The master-data side of the revert for the tests that run the real service without a database (CR-03, AQP-671): a world with no masters at all. Every checkpoint of that world is configuration only, so the revert
 * touches no master, and the automatic checkpoint is stored through a stand-in for `upsertMasterSnapshot` that hands out IDs. The locks, the apply and the snapshot writes are spies, so a test can say that a refusal
 * took none of them. What the masters do under a revert is `tests/integration/config/master-revert-repository.test.ts` and `checkpoint-revert-masters.test.ts`, against PostgreSQL.
 */

export const EMPTY_MASTER_SNAPSHOT: MasterSnapshot = { formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION, processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] };

export interface FakeRevertMasters extends Pick<ConfigCheckpointDependencies, 'masterRevert' | 'masterSnapshots' | 'snapshots'> {
  readonly calls: { locks: number; applies: number; upserts: number; reads: number };
}

export function createFakeRevertMasters(): FakeRevertMasters {
  const calls = { locks: 0, applies: 0, upserts: 0, reads: 0 };
  return {
    calls,
    masterRevert: {
      lockMasters: () => {
        calls.locks += 1;
        return Promise.resolve();
      },
      applyMasterSnapshot: () => {
        calls.applies += 1;
        return Promise.resolve();
      },
      countOpenEstimatesByMaterial: () => Promise.resolve(new Map()),
      listHeldNames: () => Promise.resolve({ materials: [], treatments: [] }),
    },
    masterSnapshots: {
      readMasterSnapshot: () => {
        calls.reads += 1;
        return Promise.resolve(EMPTY_MASTER_SNAPSHOT);
      },
    },
    snapshots: {
      upsertMasterSnapshot: () => {
        calls.upserts += 1;
        return Promise.resolve({ id: '00000000-0000-4000-8000-0eee00000001' });
      },
    },
  };
}
