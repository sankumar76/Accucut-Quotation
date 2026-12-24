import type { DeletedCheckpointRecord, DeletedCheckpointRepository, PurgeOutcome } from '../../src/server/repositories/deleted-checkpoint-repository';

import type { FakeCheckpointRepository } from './fake-checkpoints';

/**
 * An in-memory `DeletedCheckpointRepository` for the tests that run the real service or the real routes without a database (CR-03, AQP-678). It reads the rows of a `FakeCheckpointRepository` and adds what only a
 * deleted row has: when it was deleted and by whom. A test deletes a checkpoint through `deleteForTest` (which hides the row in the checkpoint fake too), makes another transaction "hold" a row so that the lock
 * answers busy, and can make the un-hide fail or change a number of rows other than one. Every member is a plain function, so a security test can spy on each one. Every name is invented.
 */

export interface FakeDeletedCheckpointRepository extends DeletedCheckpointRepository {
  /** Deletes (hides) a row of the checkpoint fake, as the delete does: `by` is the name of the person, `at` the instant. Returns the instant. */
  deleteForTest(id: string, by?: string, at?: Date): Date;
  /** Another transaction holds this row's lock until `release`: the lock of a Restore answers `busy`. */
  hold(id: string): void;
  release(id: string): void;
  /** How many times each method was called. */
  readonly calls: { lists: number; finds: number; locks: number; restores: number; purgeLocks: number; purges: number };
  /** The next un-hide fails with this error (a fault between the audit entry and the un-hide). */
  failRestoreWith: Error | null;
  /** The next un-hide reports this many changed rows instead of doing its work (a fault the service must not accept). `null` is the true count. */
  restoreChanges: number | null;
  /** The next permanent delete fails with this error (a fault inside the function, after the audit entry). */
  failPurgeWith: Error | null;
  /** The next permanent delete answers this instead of doing its work (`busy`: the function's table lock was not granted in 200 ms; `gone`: no hidden checkpoint had the ID). `null` is the true work. */
  purgeAnswers: PurgeOutcome | null;
}

const FIRST_DELETED_AT = new Date('2026-11-10T08:00:00.000Z');

export function createFakeDeletedCheckpointRepository(checkpoints: FakeCheckpointRepository): FakeDeletedCheckpointRepository {
  const meta = new Map<string, { deletedAt: Date; deletedBy: string }>();
  const held = new Set<string>();
  let counter = 0;

  const recordOf = (id: string): DeletedCheckpointRecord | null => {
    const row = checkpoints.rows.find((each) => each.id === id);
    const deleted = meta.get(id);
    return row === undefined || deleted === undefined ? null : { ...row, ...deleted };
  };

  const fake: FakeDeletedCheckpointRepository = {
    calls: { lists: 0, finds: 0, locks: 0, restores: 0, purgeLocks: 0, purges: 0 },
    failRestoreWith: null,
    restoreChanges: null,
    failPurgeWith: null,
    purgeAnswers: null,
    deleteForTest(id, by = 'Invented Admin', at) {
      counter += 1;
      const deletedAt = at ?? new Date(FIRST_DELETED_AT.getTime() + counter * 60_000);
      checkpoints.hide(id);
      meta.set(id, { deletedAt, deletedBy: by });
      return deletedAt;
    },
    hold: (id) => void held.add(id),
    release: (id) => void held.delete(id),
    listDeleted() {
      fake.calls.lists += 1;
      const found = [...meta.keys()].flatMap((id) => recordOf(id) ?? []);
      return Promise.resolve(found.sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime() || b.id.localeCompare(a.id)));
    },
    findDeleted(id) {
      fake.calls.finds += 1;
      return Promise.resolve(recordOf(id));
    },
    lockDeletedForRestore(id) {
      fake.calls.locks += 1;
      if (held.has(id)) return Promise.resolve({ status: 'busy' });
      const record = recordOf(id);
      return Promise.resolve(record === null ? { status: 'gone' } : { status: 'locked', checkpoint: { id: record.id, name: record.name, kind: record.kind, deletedAt: record.deletedAt } });
    },
    restoreCheckpoint(id) {
      fake.calls.restores += 1;
      const failure = fake.failRestoreWith;
      if (failure !== null) {
        fake.failRestoreWith = null;
        return Promise.reject(failure);
      }
      if (fake.restoreChanges !== null) return Promise.resolve(fake.restoreChanges);
      if (!meta.has(id)) return Promise.resolve(0);
      checkpoints.restore(id);
      meta.delete(id);
      return Promise.resolve(1);
    },
    lockDeletedForPurge(id) {
      fake.calls.purgeLocks += 1;
      if (held.has(id)) return Promise.resolve({ status: 'busy' });
      const record = recordOf(id);
      return Promise.resolve(
        record === null ? { status: 'gone' } : { status: 'locked', checkpoint: { id: record.id, name: record.name, kind: record.kind, savedAt: record.createdAt, deletedAt: record.deletedAt } },
      );
    },
    purgeCheckpoint(id) {
      fake.calls.purges += 1;
      const failure = fake.failPurgeWith;
      if (failure !== null) {
        fake.failPurgeWith = null;
        return Promise.reject(failure);
      }
      if (fake.purgeAnswers !== null) return Promise.resolve(fake.purgeAnswers);
      if (!meta.has(id)) return Promise.resolve('gone');
      checkpoints.remove(id);
      meta.delete(id);
      return Promise.resolve('purged');
    },
  };
  return fake;
}
