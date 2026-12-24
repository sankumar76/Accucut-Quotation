import { z } from 'zod';

import type { CheckpointKind } from '../../lib/config/checkpoint';

import type { CheckpointRecord } from './config-checkpoint-repository';
import { isLockNotAvailable, isNoDataFound, withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * Storage reads of the **deleted** checkpoints, and the one write that puts one back (CR-03, AQP-678; FR-142; ADR-022 Decisions 1 and 4 and Addendum 2). A deleted checkpoint is a `config_checkpoints` row with
 * `hidden_at` set; it is in no read of `config-checkpoint-repository.ts` (every one of those goes through `VISIBLE`), so this file holds the opposite reads on purpose, and the two files never read the same rows.
 *
 * **Delete permanently (CR-03, AQP-679)** is the one other write: the row is locked `FOR UPDATE NOWAIT`, and the removal is `public.purge_hidden_checkpoint(uuid)`, the one `SECURITY DEFINER` function that deletes a
 * hidden, non-seed checkpoint and then its snapshot when no checkpoint, listed or deleted, still uses it (ADR-022 Addendum 2 point 2). The runtime role has no `DELETE` on either table, so this file has no `DELETE` statement.
 *
 * Nothing here reads a snapshot's content: a deleted checkpoint is a name, a number, two times, two people's names, a kind and a hash (NFR-002). **Nothing here looks at a name**: a name is unique across the list and
 * Deleted checkpoints together (DL-959), so a Restore can never meet a clash, and it has no name step of any kind (Addendum 3 point 3). It writes only `hidden_at` and `hidden_by`, back to `NULL`, which is the one
 * change the guard of C3-1 allows on a deleted row, and only when the `config.checkpoint_restored` entry is written first.
 */

/** A deleted checkpoint as the service reads it: the checkpoint, and when and by whom it was deleted. */
export interface DeletedCheckpointRecord extends CheckpointRecord {
  /** The instant it was deleted (the transaction time of the delete). */
  readonly deletedAt: Date;
  /** The name of the person who deleted it. */
  readonly deletedBy: string;
}

/** What a Restore needs of the row it has locked: the name for the entry's label, and the kind and the time it was deleted for the entry's before state. */
export interface LockedDeletedCheckpoint {
  readonly id: string;
  readonly name: string;
  readonly kind: CheckpointKind;
  readonly deletedAt: Date;
}

/** What a permanent delete needs of the row it has locked: the name for the entry's label, and the kind, when it was saved and when it was deleted for the entry's before state. */
export interface LockedPurgeTarget extends LockedDeletedCheckpoint {
  readonly savedAt: Date;
}

/** The answer of the lock a permanent delete takes first: the row is held, it is not deleted any more (restored or removed meanwhile), or another change holds it. */
export type PurgeLock = { readonly status: 'locked'; readonly checkpoint: LockedPurgeTarget } | { readonly status: 'gone' } | { readonly status: 'busy' };

/** What the purge function answered: it removed the checkpoint, it waited too long for its table lock (`55P03`: busy, nothing changed), or no hidden checkpoint had the ID (`P0002`: gone). */
export type PurgeOutcome = 'purged' | 'busy' | 'gone';

/** The answer of the lock a Restore takes first: the row is held, it is not deleted any more (restored or removed meanwhile), or another change holds it. */
export type RestoreLock = { readonly status: 'locked'; readonly checkpoint: LockedDeletedCheckpoint } | { readonly status: 'gone' } | { readonly status: 'busy' };

export interface DeletedCheckpointRepository {
  /** Every deleted checkpoint, newest deleted first (`hidden_at`, then ID), with the hash of its master data and no snapshot. */
  listDeleted(tx?: Transaction): Promise<ReadonlyArray<DeletedCheckpointRecord>>;
  /** A **deleted** checkpoint by ID, with no lock: the pre-check of a Restore, which refuses what is known before the password is asked for. `null` for an ID that is none, is listed, or is gone (one answer on purpose). */
  findDeleted(id: string, tx?: Transaction): Promise<DeletedCheckpointRecord | null>;
  /**
   * The first statement of a Restore's transaction (ADR-022 Decision 4 step 5.1): the deleted row is read and locked `FOR NO KEY UPDATE NOWAIT`, so another restore of it, a permanent delete of it or a hide
   * that holds the row is refused at once as `busy` and never waited for, and a row that is not deleted any more is `gone`. Needs the transaction: a lock lives only as long as one.
   */
  lockDeletedForRestore(id: string, tx: Transaction): Promise<RestoreLock>;
  /**
   * `UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = <id> AND hidden_at IS NOT NULL`, in the caller's transaction. Returns the number of rows it changed, which the service requires to be 1.
   * The database refuses it unless the `config.checkpoint_restored` entry for this checkpoint is written already in the same transaction, so the entry comes first.
   */
  restoreCheckpoint(id: string, tx: Transaction): Promise<number>;
  /**
   * The first statement of a permanent delete's transaction (ADR-022 Addendum 2 point 4.3 step 4.1): the deleted row is read and locked `FOR UPDATE NOWAIT`, so a restore of it, another permanent delete of it or
   * a hide that holds the row is refused at once as `busy` and never waited for, and a row that is not deleted any more is `gone`. Needs the transaction: a lock lives only as long as one.
   *
   * **`busy` leaves the transaction unusable.** PostgreSQL raised `55P03` inside it, so every later statement is refused and a COMMIT is a silent ROLLBACK. The caller must throw (the service does), so the
   * transaction ends as a refusal and not as a success that wrote nothing (QLT-05 of the review of PR 1205). `gone` raises nothing, but no row means there is nothing to purge, and the caller throws too.
   */
  lockDeletedForPurge(id: string, tx: Transaction): Promise<PurgeLock>;
  /**
   * `SELECT public.purge_hidden_checkpoint(<id>)` in the caller's transaction, which must be `READ COMMITTED` (the function refuses any other isolation). The database refuses it unless the
   * `config.checkpoint_deleted` entry for this checkpoint is written already in the same transaction, so the entry comes first. The function returns nothing, and so does this: a `55P03` from its table lock
   * (its own `lock_timeout` is 200 ms) is `busy`, `no_data_found` is `gone`, and every other error passes through (an integrity error the service rolls back as a fault of ours).
   *
   * **`busy` and `gone` leave the transaction unusable** (QLT-05 of the review of PR 1205): the error was raised inside it, so a later statement is refused and a COMMIT is a silent ROLLBACK, with the audit entry gone
   * too. The caller must throw on either (the service does, and a unit test pins it), never return normally after one of them.
   */
  purgeCheckpoint(id: string, tx: Transaction): Promise<PurgeOutcome>;
}

const DELETED_ROW = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  configVersionId: z.uuid(),
  versionNumber: z.number().int(),
  createdAt: z.coerce.date(),
  createdByName: z.string().nullable(),
  createdBy: z.uuid().nullable(),
  kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']),
  masterSnapshotId: z.uuid().nullable(),
  contentHash: z.string().nullable(),
  deletedAt: z.coerce.date(),
  deletedByName: z.string(),
});

const LOCKED_ROW = z.strictObject({ id: z.uuid(), name: z.string(), kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']), deletedAt: z.coerce.date() });
const PURGE_ROW = LOCKED_ROW.extend({ savedAt: z.coerce.date() });

/** The Prisma `select` of a deleted row: the same columns the main list reads, and the two that only a deleted row has. */
const DELETED_SELECT = {
  id: true,
  name: true,
  configVersionId: true,
  createdAt: true,
  createdBy: true,
  kind: true,
  masterSnapshotId: true,
  hiddenAt: true,
  version: { select: { number: true } },
  creator: { select: { name: true } },
  hider: { select: { name: true } },
  masterSnapshot: { select: { contentHash: true } },
} as const;

function recordOf(row: {
  id: string;
  name: string;
  configVersionId: string;
  createdAt: Date;
  createdBy: string | null;
  kind: string;
  masterSnapshotId: string | null;
  hiddenAt: Date | null;
  version: { number: number };
  creator: { name: string } | null;
  hider: { name: string } | null;
  masterSnapshot: { contentHash: string } | null;
}): DeletedCheckpointRecord {
  const parsed = DELETED_ROW.parse({
    id: row.id,
    name: row.name,
    configVersionId: row.configVersionId,
    versionNumber: row.version.number,
    createdAt: row.createdAt,
    createdByName: row.creator?.name ?? null,
    createdBy: row.createdBy,
    kind: row.kind,
    masterSnapshotId: row.masterSnapshotId,
    contentHash: row.masterSnapshot?.contentHash ?? null,
    deletedAt: row.hiddenAt,
    // The pair constraint makes `hidden_by` set whenever `hidden_at` is; a row whose person is gone reads as an unknown person rather than failing the whole list.
    deletedByName: row.hider?.name ?? 'Unknown user',
  });
  const { configVersionId, deletedByName, ...rest } = parsed;
  return { ...rest, versionId: configVersionId, deletedBy: deletedByName };
}

/** Builds the repository over a Prisma client (the runtime role's). Every method turns a pool or statement timeout into `DatabaseBusyError` (architecture ruling R4). */
export function createDeletedCheckpointRepository(db: PrismaClient): DeletedCheckpointRepository {
  return {
    listDeleted(tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).configCheckpoint.findMany({ where: { hiddenAt: { not: null } }, orderBy: [{ hiddenAt: 'desc' }, { id: 'desc' }], select: DELETED_SELECT });
        return rows.map(recordOf);
      });
    },

    findDeleted(id, tx) {
      return withDatabaseErrors(async () => {
        const row = await clientFor(db, tx).configCheckpoint.findFirst({ where: { id, hiddenAt: { not: null } }, select: DELETED_SELECT });
        return row === null ? null : recordOf(row);
      });
    },

    lockDeletedForRestore(id, tx) {
      return withDatabaseErrors(async () => {
        try {
          // The one statement that decides who wins (AC-CR3-33): `NOWAIT` raises 55P03 when another restore, a permanent delete or a hide holds the row, and a row restored and committed meanwhile no longer matches,
          // so it is not found.
          const rows = await clientFor(db, tx).$queryRaw`
            SELECT id::text AS "id", name AS "name", kind AS "kind", hidden_at AS "deletedAt"
            FROM config_checkpoints
            WHERE id = ${id}::uuid AND hidden_at IS NOT NULL
            FOR NO KEY UPDATE NOWAIT`;
          const row = z.array(LOCKED_ROW).parse(rows)[0];
          return row === undefined ? { status: 'gone' } : { status: 'locked', checkpoint: row };
        } catch (error) {
          if (isLockNotAvailable(error)) return { status: 'busy' };
          throw error;
        }
      });
    },

    restoreCheckpoint(id, tx) {
      return withDatabaseErrors(() =>
        // Parameterised. The column grant of the runtime role allows exactly these two columns; the guard in the database allows only this statement's shape (C3-1).
        clientFor(db, tx).$executeRaw`UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = ${id}::uuid AND hidden_at IS NOT NULL`,
      );
    },

    lockDeletedForPurge(id, tx) {
      return withDatabaseErrors(async () => {
        try {
          // `FOR UPDATE` (the column `UPDATE` grant the runtime role has is what it needs): it conflicts with the restore's `FOR NO KEY UPDATE` and with another permanent delete, and `NOWAIT` refuses at once.
          const rows = await clientFor(db, tx).$queryRaw`
            SELECT id::text AS "id", name AS "name", kind AS "kind", created_at AS "savedAt", hidden_at AS "deletedAt"
            FROM config_checkpoints
            WHERE id = ${id}::uuid AND hidden_at IS NOT NULL
            FOR UPDATE NOWAIT`;
          const row = z.array(PURGE_ROW).parse(rows)[0];
          return row === undefined ? { status: 'gone' } : { status: 'locked', checkpoint: row };
        } catch (error) {
          if (isLockNotAvailable(error)) return { status: 'busy' };
          throw error;
        }
      });
    },

    purgeCheckpoint(id, tx) {
      return withDatabaseErrors(async () => {
        try {
          // Parameterised, and the function's argument is a `uuid`, so no text reaches SQL. It returns `void`, which Prisma reads as one row holding no value; nothing is read from the answer.
          await clientFor(db, tx).$executeRaw`SELECT public.purge_hidden_checkpoint(${id}::uuid)`;
          return 'purged';
        } catch (error) {
          if (isLockNotAvailable(error)) return 'busy';
          if (isNoDataFound(error)) return 'gone';
          throw error;
        }
      });
    },
  };
}
