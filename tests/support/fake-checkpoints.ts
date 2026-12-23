import type { CheckpointRecord, CheckpointTarget, ConfigCheckpointRepository } from '../../src/server/repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../../src/server/repositories/config-repository';

import { canonicalCheckpointName } from '../../src/lib/config/checkpoint';

/**
 * An in-memory `ConfigCheckpointRepository` for the tests that run the real service or the real routes without a database (STORY-08.06). It behaves as the table does: a checkpoint names the version that is the latest when
 * it is saved, a name is unique ignoring letter case, rows are only added, and the list is newest first. Every member is a plain function, so a security test can spy on each one. Every name is invented.
 */

export interface FakeCheckpointRepository extends ConfigCheckpointRepository {
  /** The rows as stored, oldest first. */
  readonly rows: CheckpointRecord[];
}

const SAVED_AT = new Date('2026-11-06T10:00:00.000Z');

/** `configurations` is the repository of the same fake world: the latest version it holds is the one a new checkpoint names. */
export function createFakeCheckpointRepository(configurations: Pick<ConfigRepository, 'findLatestRef'>, seed: ReadonlyArray<CheckpointRecord> = []): FakeCheckpointRepository {
  const rows: CheckpointRecord[] = [...seed];
  const automatic = new Set<string>();
  const versionNumbers = new Map<string, number>(rows.map((row) => [row.versionId, row.versionNumber]));
  const targetOf = (id: string): CheckpointTarget | null => {
    const row = rows.find((each) => each.id === id);
    if (row === undefined) return null;
    return { id: row.id, name: row.name, versionId: row.versionId, versionNumber: row.versionNumber, masterSnapshotId: null, kind: automatic.has(row.id) ? 'AUTO_BEFORE_REVERT' : 'MANUAL' };
  };
  return {
    rows,
    async insertCheckpoint({ name, createdBy }) {
      const latest = await configurations.findLatestRef();
      if (latest === null) return null;
      if (rows.some((row) => canonicalCheckpointName(row.name).toLowerCase() === name.toLowerCase())) return null;
      const row: CheckpointRecord = {
        id: `00000000-0000-4000-8000-0ddd${String(rows.length + 1).padStart(8, '0')}`,
        name,
        versionId: latest.id,
        versionNumber: latest.number,
        createdAt: new Date(SAVED_AT.getTime() + rows.length * 60_000),
        createdByName: createdBy === '' ? null : 'Invented Admin',
      };
      rows.push(row);
      versionNumbers.set(latest.id, latest.number);
      return row;
    },
    listCheckpoints: () => Promise.resolve([...rows].reverse()),
    // Every fake row is a configuration only checkpoint (the in-memory world holds no master data); the revert's own automatic checkpoint is the one row that names a snapshot.
    findVisibleTarget: (id) => Promise.resolve(targetOf(id)),
    lockVisibleTarget: (id) => Promise.resolve(targetOf(id)),
    readStoredSnapshot: () => Promise.reject(new Error('The fake checkpoint repository holds no master snapshot.')),
    async insertAutomaticCheckpoint({ name, createdBy, versionId }) {
      if (rows.some((row) => canonicalCheckpointName(row.name).toLowerCase() === name.toLowerCase())) return null;
      const latest = await configurations.findLatestRef();
      const id = `00000000-0000-4000-8000-0ddd${String(rows.length + 1).padStart(8, '0')}`;
      const version = latest?.id === versionId ? latest.number : (versionNumbers.get(versionId) ?? 1);
      rows.push({ id, name, versionId, versionNumber: version, createdAt: new Date(SAVED_AT.getTime() + rows.length * 60_000), createdByName: createdBy === '' ? null : 'Invented Admin' });
      automatic.add(id);
      return id;
    },
    readTransactionTime: () => Promise.resolve(SAVED_AT),
    findNameOfVersion: (versionId) => Promise.resolve([...rows].reverse().find((row) => row.versionId === versionId)?.name ?? null),
  };
}
