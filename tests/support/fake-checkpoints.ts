import type { CheckpointRecord, CheckpointTarget, ConfigCheckpointRepository } from '../../src/server/repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../../src/server/repositories/config-repository';

import { canonicalCheckpointName } from '../../src/lib/config/checkpoint';

/**
 * An in-memory `ConfigCheckpointRepository` for the tests that run the real service or the real routes without a database (STORY-08.06, CR-03 AQP-670). It behaves as the table does: a checkpoint names the version it is
 * given, a name is unique ignoring letter case **across every row, the hidden ones included** (DL-959: the full unique index), rows are only added (a hide is `hide`, the one change a row takes), and the list is newest first and leaves a hidden row out.
 * `hashOf` stands for the join to `master_snapshots`. Every member is a plain function, so a security test can spy on each one. Every name is invented.
 */

export interface FakeCheckpointRepository extends ConfigCheckpointRepository {
  /** The rows as stored, oldest first, hidden ones included. */
  readonly rows: CheckpointRecord[];
  /** Hides the row with this ID (it moves to "Deleted checkpoints"); `restore` brings it back. */
  hide(id: string): void;
  restore(id: string): void;
  /** Removes the row with this ID, as a permanent delete does: the name is free again, and a later row never takes the removed row's ID. */
  remove(id: string): void;
}

const SAVED_AT = new Date('2026-11-06T10:00:00.000Z');

/**
 * `configurations` is the repository of the same fake world: it tells the number of the latest version, which a save names. `hashOf` turns a snapshot ID into its hash, as the join does; without it every
 * row reads as configuration only.
 */
export function createFakeCheckpointRepository(
  configurations: Pick<ConfigRepository, 'findLatestRef'>,
  seed: ReadonlyArray<CheckpointRecord> = [],
  hashOf: (snapshotId: string) => string | null = () => null,
): FakeCheckpointRepository {
  const rows: CheckpointRecord[] = [...seed];
  // A counter, not the length of the list: a removed row's ID and saved time are never given to a later row (a checkpoint ID is a random UUID that never returns).
  let stored = rows.length;
  const hidden = new Set<string>();
  const visible = (): CheckpointRecord[] => rows.filter((row) => !hidden.has(row.id));
  // Every fake row is a configuration only checkpoint (the in-memory world holds no master data), the revert's own automatic one included: the revert's target is read from the visible rows only.
  const targetOf = (id: string): CheckpointTarget | null => {
    const row = visible().find((each) => each.id === id);
    return row === undefined ? null : { id: row.id, name: row.name, versionId: row.versionId, versionNumber: row.versionNumber, masterSnapshotId: null, kind: row.kind };
  };
  const sameName = (left: string, right: string): boolean => canonicalCheckpointName(left).toLowerCase() === canonicalCheckpointName(right).toLowerCase();
  return {
    rows,
    hide: (id) => void hidden.add(id),
    restore: (id) => void hidden.delete(id),
    remove(id) {
      const at = rows.findIndex((row) => row.id === id);
      if (at >= 0) rows.splice(at, 1);
      hidden.delete(id);
    },
    async insertCheckpoint({ name, createdBy, versionId, masterSnapshotId, kind = 'MANUAL' }) {
      if (rows.some((row) => sameName(row.name, name))) return null;
      const latest = await configurations.findLatestRef();
      stored += 1;
      const row: CheckpointRecord = {
        id: `00000000-0000-4000-8000-0ddd${String(stored).padStart(8, '0')}`,
        name,
        versionId,
        versionNumber: latest?.id === versionId ? latest.number : 1,
        createdAt: new Date(SAVED_AT.getTime() + (stored - 1) * 60_000),
        createdByName: createdBy === '' ? null : 'Invented Admin',
        createdBy: createdBy === '' ? null : createdBy,
        kind,
        masterSnapshotId,
        contentHash: masterSnapshotId === null ? null : hashOf(masterSnapshotId),
      };
      rows.push(row);
      return row;
    },
    listCheckpoints: () => Promise.resolve([...visible()].reverse()),
    findVisibleTarget: (id) => Promise.resolve(targetOf(id)),
    lockVisibleTarget: (id) => Promise.resolve(targetOf(id)),
    readStoredSnapshot: () => Promise.reject(new Error('The fake checkpoint repository holds no master snapshot.')),
    async insertAutomaticCheckpoint({ name, createdBy, versionId }) {
      // Every row holds its name, the hidden ones too (the full unique index).
      if (rows.some((row) => sameName(row.name, name))) return null;
      const latest = await configurations.findLatestRef();
      const known = rows.find((row) => row.versionId === versionId);
      const id = `00000000-0000-4000-8000-0ddd${String(rows.length + 1).padStart(8, '0')}`;
      rows.push({
        id,
        name,
        versionId,
        versionNumber: latest?.id === versionId ? latest.number : (known?.versionNumber ?? 1),
        createdAt: new Date(SAVED_AT.getTime() + rows.length * 60_000),
        createdByName: 'Invented Admin',
        createdBy,
        kind: 'AUTO_BEFORE_REVERT',
        masterSnapshotId: null,
        contentHash: null,
      });
      return id;
    },
    findHeldNamePositions: (names) => {
      // One set for the whole call, as the database does one lookup: the list is up to 999 names and the table up to as many rows.
      const held = new Set(rows.map((row) => canonicalCheckpointName(row.name).toLowerCase()));
      return Promise.resolve(names.flatMap((name, position) => (held.has(canonicalCheckpointName(name).toLowerCase()) ? [position] : [])));
    },
    readTransactionTime: () => Promise.resolve(SAVED_AT),
    findNameHolder: (name) => {
      const holders = rows.filter((row) => sameName(row.name, name));
      // A listed row first, as the real lookup orders them (only the transitional partial index can hold two).
      if (holders.some((row) => !hidden.has(row.id))) return Promise.resolve('listed');
      return Promise.resolve(holders.length > 0 ? 'deleted' : null);
    },
    findNameOfVersion: (versionId) => Promise.resolve([...visible()].reverse().find((row) => row.versionId === versionId)?.name ?? null),
  };
}
