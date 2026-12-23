import type { ConfigCheckpointRepository } from '../../src/server/repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../../src/server/repositories/config-repository';
import type { MasterRepository } from '../../src/server/repositories/master-repository';
import type { RevertPreviewRepository } from '../../src/server/repositories/revert-preview-repository';
import { createTransactionHandle, type TransactionOptions, type TransactionRunner } from '../../src/server/repositories/transaction';
import { createConfigRevertPreviewService, type ConfigRevertPreviewService } from '../../src/server/services/config-revert-preview-service';

import { createFakeRevertMasters } from './fake-revert-masters';

/**
 * The revert preview over the in-memory world of the session harness (CR-03, AQP-672), for the tests that run the real route and the real service without a database: the real checkpoints and configurations of the
 * harness, no master data (so every checkpoint is configuration only), a transaction runner and a preview repository whose members are plain counters. A test can say that a refused role opened no transaction, that a
 * preview opened exactly one, as `REPEATABLE READ`, and made the transaction read only. What the preview does to a real database is `tests/integration/config/checkpoint-revert-preview.test.ts`.
 */

export interface FakeRevertPreviewWorld {
  readonly service: ConfigRevertPreviewService;
  readonly calls: { transactions: Array<TransactionOptions | undefined>; readOnly: number; openCounts: number; lockedCounts: number };
}

export function createFakeRevertPreviewWorld(world: {
  readonly configRepository: ConfigRepository;
  readonly checkpointRepository: ConfigCheckpointRepository;
  readonly masters: Pick<MasterRepository, 'listProcessItemNames'>;
}): FakeRevertPreviewWorld {
  const calls: FakeRevertPreviewWorld['calls'] = { transactions: [], readOnly: 0, openCounts: 0, lockedCounts: 0 };
  const fakes = createFakeRevertMasters();
  const transactions: TransactionRunner = {
    run: (work, options) => {
      calls.transactions.push(options);
      return work(createTransactionHandle());
    },
  };
  const previews: RevertPreviewRepository = {
    holdReadOnly: () => {
      calls.readOnly += 1;
      return Promise.resolve();
    },
    countOpenEstimates: () => {
      calls.openCounts += 1;
      return Promise.resolve({ draft: 0, prepared: 0 });
    },
    countEstimatesUsingMaterials: () => {
      calls.lockedCounts += 1;
      return Promise.resolve({ openByMaterial: new Map(), locked: 0 });
    },
  };
  return {
    calls,
    service: createConfigRevertPreviewService({
      configurations: world.configRepository,
      checkpoints: world.checkpointRepository,
      masters: world.masters,
      masterRevert: fakes.masterRevert,
      masterSnapshots: fakes.masterSnapshots,
      previews,
      transactions,
    }),
  };
}

const worlds = new WeakMap<object, FakeRevertPreviewWorld>();

/**
 * The preview world of one session harness, built when first asked for and kept: the composition mock of a security test answers `getConfigRevertPreviewService` with its `service`, so the harness itself is not
 * touched by this story (its checkpoint service is C3-3a's and C3-2's to change).
 */
export function revertPreviewWorldOf(shared: Parameters<typeof createFakeRevertPreviewWorld>[0]): FakeRevertPreviewWorld {
  const existing = worlds.get(shared);
  if (existing !== undefined) return existing;
  const created = createFakeRevertPreviewWorld(shared);
  worlds.set(shared, created);
  return created;
}
