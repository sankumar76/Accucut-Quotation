import type { CheckpointKind, CheckpointScope } from '../../src/lib/config/checkpoint-delete';
import type { CheckpointForDelete, CheckpointRecord, ConfigCheckpointRepository } from '../../src/server/repositories/config-checkpoint-repository';
import type { ConfigRepository } from '../../src/server/repositories/config-repository';

import { canonicalCheckpointName } from '../../src/lib/config/checkpoint';

/**
 * An in-memory `ConfigCheckpointRepository` for the tests that run the real service or the real routes without a database (STORY-08.06). It behaves as the table does: a checkpoint names the version that is the latest when
 * it is saved, a name is unique ignoring letter case, rows are only added, and the list is newest first. Every member is a plain function, so a security test can spy on each one. Every name is invented.
 */

export interface FakeCheckpointRepository extends ConfigCheckpointRepository {
  /** The rows as stored, oldest first. */
  readonly rows: CheckpointRecord[];
  /**
   * The delete's side of the world (CR-03, AQP-675). A row in `details` is read by the delete with that kind and scope; a row not in it is a manual checkpoint with a stored master state. A row whose `createdByName`
   * is `null` is the original configuration. `hidden` holds the ID of every row the fake hid, with the ID of the person who hid it; `calls` is the order of what the delete asked of the repository.
   */
  readonly details: Map<string, { readonly kind: CheckpointKind; readonly scope: CheckpointScope }>;
  readonly hidden: Map<string, string>;
  readonly calls: string[];
  /** A test sets what the next lock finds: `busy` is a row another transaction holds (55P03), `gone` a row hidden by another transaction meanwhile. It applies to one lock, then clears. */
  nextLock: 'busy' | 'gone' | undefined;
  /** A test sets how many rows the next hide reports it changed (the real statement reports 1). It applies to one hide, then clears. */
  nextHideChanges: number | undefined;
}

const SAVED_AT = new Date('2026-11-06T10:00:00.000Z');

/** `configurations` is the repository of the same fake world: the latest version it holds is the one a new checkpoint names. */
export function createFakeCheckpointRepository(configurations: Pick<ConfigRepository, 'findLatestRef'>, seed: ReadonlyArray<CheckpointRecord> = []): FakeCheckpointRepository {
  const rows: CheckpointRecord[] = [...seed];
  const details = new Map<string, { readonly kind: CheckpointKind; readonly scope: CheckpointScope }>();
  const hidden = new Map<string, string>();
  const calls: string[] = [];
  const forDelete = (row: CheckpointRecord): CheckpointForDelete => ({
    id: row.id,
    name: row.name,
    kind: details.get(row.id)?.kind ?? 'MANUAL',
    scope: details.get(row.id)?.scope ?? 'configuration-and-masters',
    isOriginal: row.createdByName === null,
  });
  const listed = (id: string): CheckpointRecord | undefined => (hidden.has(id) ? undefined : rows.find((row) => row.id === id));
  const fake: FakeCheckpointRepository = {
    rows,
    details,
    hidden,
    calls,
    nextLock: undefined,
    nextHideChanges: undefined,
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
      return row;
    },
    listCheckpoints: () => Promise.resolve([...rows].reverse()),
    findNameOfVersion: (versionId) => Promise.resolve([...rows].reverse().find((row) => row.versionId === versionId)?.name ?? null),
    findListedForDelete(id) {
      calls.push('find');
      const row = listed(id);
      return Promise.resolve(row === undefined ? null : forDelete(row));
    },
    lockListedForHide(id) {
      calls.push('lock');
      const outcome = fake.nextLock;
      fake.nextLock = undefined;
      if (outcome === 'busy') return Promise.resolve({ status: 'busy' });
      const row = listed(id);
      return Promise.resolve(outcome === 'gone' || row === undefined ? { status: 'gone' } : { status: 'locked', checkpoint: forDelete(row) });
    },
    hideCheckpoint({ id, hiddenBy }) {
      calls.push('hide');
      const changes = fake.nextHideChanges ?? (listed(id) === undefined ? 0 : 1);
      fake.nextHideChanges = undefined;
      if (changes === 1) hidden.set(id, hiddenBy);
      return Promise.resolve(changes);
    },
  };
  return fake;
}
