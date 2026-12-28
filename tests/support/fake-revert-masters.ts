import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot } from '../../src/lib/config/master-snapshot';
import type { MasterSnapshotRepository } from '../../src/server/repositories/master-snapshot-repository';
import type { ConfigCheckpointDependencies } from '../../src/server/services/config-checkpoint-service';

/**
 * The master-data side of the revert for the tests that run the real service without a database (CR-03, AQP-671): a world with no masters at all. Every checkpoint of that world is configuration only, so the revert
 * touches no master. The locks and the apply are spies, so a test can say that a refusal took none of them. The master snapshot builder and writer are `fake-master-snapshots.ts`. What the masters do under a revert
 * is `tests/integration/config/master-revert-repository.test.ts` and `checkpoint-revert-masters.test.ts`, against PostgreSQL.
 */

export const EMPTY_MASTER_SNAPSHOT: MasterSnapshot = { formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION, processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] };

export interface FakeRevertMasters extends Pick<ConfigCheckpointDependencies, 'masterRevert'> {
  readonly calls: { locks: number; applies: number };
  /** Today's master data for the preview: an empty state (a world with no masters). */
  readonly masterSnapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot'>;
}

export function createFakeRevertMasters(): FakeRevertMasters {
  const calls = { locks: 0, applies: 0 };
  return {
    calls,
    masterSnapshots: { readMasterSnapshot: () => Promise.resolve(EMPTY_MASTER_SNAPSHOT) },
    masterRevert: {
      lockMasters: () => {
        calls.locks += 1;
        return Promise.resolve();
      },
      applyMasterSnapshot: () => {
        calls.applies += 1;
        return Promise.resolve();
      },
      lockMaterialsForRemoval: () => Promise.resolve(),
      countOpenEstimatesByMaterial: () => Promise.resolve(new Map()),
      listHeldNames: () => Promise.resolve({ materials: [], treatments: [] }),
      listCustomerIds: () => Promise.resolve([]),
      listCustomerLabels: () => Promise.resolve(new Map()),
    },
  };
}
