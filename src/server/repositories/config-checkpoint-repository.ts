import { z } from 'zod';

import { CHECKPOINT_KINDS, CHECKPOINT_SCOPES } from '../../lib/config/checkpoint-delete';
import type { CheckpointKind, CheckpointScope } from '../../lib/config/checkpoint';
import type { CheckpointNamePlace } from '../../lib/errors';

import { isForeignKeyViolationOf, isLockNotAvailable, isSerializationFailure, withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * Storage of the configuration checkpoints (STORY-08.06 AC-1 to AC-3; CR-03 AQP-670; SPEC section 8.3, FR-078; architecture section 5.1 `config_checkpoints`; ADR-022). A checkpoint is a name for one configuration version
 * and, since CR-03, for the master data as it was (a `master_snapshots` row; `NULL` is "configuration only": every row saved before CR-03 and the original one). A row is immutable apart from the hide and the restore
 * (the database refuses everything else, for every role), so a checkpoint is never renamed or edited.
 *
 * It lives beside `config-repository.ts`, not in it, because that file holds the one writer of `config_versions` and its guard test (`version-writer-architecture.test.ts`) reads it as exactly that. This file
 * writes a different table and never writes `config_versions`.
 *
 * **A hidden checkpoint (`hidden_at IS NOT NULL`, "Deleted checkpoints") is in no read here but one**: every read goes through `VISIBLE`, so the list, "Current", the same-state warning and the lookups of a revert never see one,
 * and `hidden_by` is never read. The exception is `findNameHolder`, which tells only whether a name is held by a listed or a deleted row (one name across both, DL-959) and returns nothing else of the row. **"Current" is one function** (`isCurrentCheckpoint`), used by the list and by the save's same-state check, so the two cannot disagree.
 *
 * No method reads a snapshot's content: a checkpoint's list and its answers hold a name, a number, a time, a person's name and a hash, never a formula or a rate (NFR-002).
 */

/** One checkpoint as the services read it. */
export interface CheckpointRecord {
  readonly id: string;
  readonly name: string;
  /** The version the checkpoint names. A revert is by this ID until C3-3 (AQP-671) makes it by the checkpoint's own. */
  readonly versionId: string;
  readonly versionNumber: number;
  readonly createdAt: Date;
  /** The name of the person who saved it; `null` for the seed checkpoint, which no person saved. */
  readonly createdByName: string | null;
  /** The ID of the person; `null` exactly for the seed checkpoint (the protected row). */
  readonly createdBy: string | null;
  readonly kind: CheckpointKind;
  /** The master data this checkpoint holds; `null` for a configuration only checkpoint. */
  readonly masterSnapshotId: string | null;
  /** The SHA-256 of that master data (64 lower-case hexadecimal characters); `null` with it. */
  readonly contentHash: string | null;
}

export interface NewCheckpoint {
  /** The name to store: already trimmed and checked by `lib/config/checkpoint.ts`. */
  readonly name: string;
  readonly createdBy: string;
  /** The configuration version it names: the latest one the caller's transaction read. */
  readonly versionId: string;
  /** The master data it holds, from `upsertMasterSnapshot` in the same transaction; `null` stores a configuration only checkpoint. */
  readonly masterSnapshotId: string | null;
  /** Defaults to `MANUAL`. */
  readonly kind?: CheckpointKind;
}

/**
 * The one visibility rule of every read in this file: a checkpoint that was not hidden. C3-8 (Deleted checkpoints) and C3-7 (hide) add their own reads next to it and use the opposite on purpose; nothing else
 * may read a hidden row, except `findNameHolder` (the name rule, DL-959), which reads whether one exists.
 */
export const VISIBLE = { hiddenAt: null } as const;

/** What a checkpoint holds, by its snapshot: the master data too, or the configuration alone. */
export function scopeOfCheckpoint(row: Pick<CheckpointRecord, 'masterSnapshotId'>): CheckpointScope {
  return row.masterSnapshotId === null ? 'configuration-only' : 'configuration-and-masters';
}

/**
 * Is this checkpoint the state the portal is in now (BR-CR3 "Current")? It names the latest configuration version AND holds master data whose hash equals today's. **A configuration only checkpoint is never Current**
 * (it cannot be compared with today's master data), whatever its version. The list marks every row for which this is true; the save's same-state check asks it of the newest visible row. One function, so a row that
 * the list shows as Current is a row that save warns about, and the other way round.
 */
export function isCurrentCheckpoint(row: Pick<CheckpointRecord, 'versionId' | 'contentHash'>, latestVersionId: string, todayHash: string): boolean {
  return row.contentHash !== null && row.versionId === latestVersionId && row.contentHash === todayHash;
}

/**
 * A listed checkpoint as the delete reads it (CR-03, AQP-675): the name for the audit label, the kind and what it holds as a word for the entry's before state, and whether it is the original configuration (the row no
 * person saved, `created_by IS NULL`, which is never deleted). No snapshot, no master value: the delete reads none (ADR-022 Decision 4).
 */
export interface CheckpointForDelete {
  readonly id: string;
  readonly name: string;
  readonly kind: CheckpointKind;
  readonly scope: CheckpointScope;
  readonly isOriginal: boolean;
}

/** What the locking read of a delete found: the row, now locked until the transaction ends; no listed row (another transaction hid it meanwhile); or a row another transaction holds (the lock was refused, not waited for). */
export type HideLock =
  | { readonly status: 'locked'; readonly checkpoint: CheckpointForDelete }
  | { readonly status: 'gone' }
  | { readonly status: 'busy' };

const LOCKED_ROW = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(CHECKPOINT_KINDS),
  hasMasters: z.boolean(),
  isOriginal: z.boolean(),
});

/** The name of the foreign key that a checkpoint insert breaks when the snapshot it names was removed (the purge of an unreferenced snapshot, C6) between the upsert and the insert. */
const SNAPSHOT_FOREIGN_KEY = 'fk_config_checkpoints_master_snapshot_id';

/**
 * Should the save run again, once (AQP-670, C7)? Yes for a serialization failure (`40001`: the save's `REPEATABLE READ` transaction met a snapshot or a checkpoint that another request committed after it began) and
 * for the snapshot's foreign key failing (a purge removed the row the save had found). The second run starts with a fresh snapshot of the database and sees what the first could not.
 */
export function isRetryableSaveConflict(error: unknown): boolean {
  return isSerializationFailure(error) || isForeignKeyViolationOf(error, SNAPSHOT_FOREIGN_KEY);
}

const CHECKPOINT_ROW = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  versionId: z.uuid(),
  versionNumber: z.number().int(),
  createdAt: z.coerce.date(),
  createdByName: z.string().nullable(),
  createdBy: z.uuid().nullable(),
  kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']),
  masterSnapshotId: z.uuid().nullable(),
  contentHash: z.string().nullable(),
});

export interface ConfigCheckpointRepository {
  /**
   * Stores a checkpoint that names this version and this master snapshot, in the caller's transaction when `tx` is given. Returns the new row, or `null` when the name is taken by any checkpoint, listed or deleted, in any
   * letter case (the unique index on `lower(name)` settles it, so two requests that race for one name cannot both be stored, and a hide never frees a name).
   */
  insertCheckpoint(checkpoint: NewCheckpoint, tx?: Transaction): Promise<CheckpointRecord | null>;
  /**
   * Who holds this name, in any letter case: `'listed'` (a checkpoint in the list), `'deleted'` (one in Deleted checkpoints) or `null` (nobody). One indexed lookup on `lower(name)`, the unique index's own expression, so the
   * check and the index cannot disagree about what is the same name. It returns the place and nothing of the row. `name` is the stored form (`canonicalCheckpointName`).
   */
  findNameHolder(name: string, tx?: Transaction): Promise<CheckpointNamePlace | null>;
  /** Every visible checkpoint, newest first (`created_at`, then ID), with the hash of its master data and no snapshot. */
  listCheckpoints(tx?: Transaction): Promise<ReadonlyArray<CheckpointRecord>>;
  /** The name of the newest visible checkpoint that names this version, or `null` when it has none (an undo has no checkpoint). Pass `tx` to read inside the caller's transaction. */
  findNameOfVersion(versionId: string, tx?: Transaction): Promise<string | null>;
  /**
   * A **listed** checkpoint by ID, with no lock (CR-03, AQP-675): the pre-check of a delete, which refuses what is known before the password asks for one. `null` for an ID that is none or is deleted already, which are
   * one answer on purpose. The delete's own locking read is `lockListedForHide`.
   */
  findListedForDelete(id: string): Promise<CheckpointForDelete | null>;
  /**
   * The first statement of a delete's transaction (ADR-022 Decision 4 step 5.1): the listed row is read and locked `FOR NO KEY UPDATE NOWAIT`, so a revert to it (which holds `FOR SHARE`) or another delete of it is
   * refused at once as `busy` and never waited for, and a row hidden meanwhile is `gone`. Needs the transaction: a lock lives only as long as one.
   */
  lockListedForHide(id: string, tx: Transaction): Promise<HideLock>;
  /**
   * `UPDATE config_checkpoints SET hidden_at = now(), hidden_by = <person> WHERE id = <id> AND hidden_at IS NULL`, in the caller's transaction. Returns the number of rows it changed, which the service requires to be 1. `now()`
   * is the transaction's own time: the database refuses any other (the guard of C3-1), and refuses a hide whose `config.checkpoint_hidden` entry is not written yet, so the entry comes first.
   */
  hideCheckpoint(request: { readonly id: string; readonly hiddenBy: string }, tx: Transaction): Promise<number>;
}

function forDelete(row: { id: string; name: string; kind: string; hasMasters: boolean; isOriginal: boolean }): CheckpointForDelete {
  const kind = z.enum(CHECKPOINT_KINDS).parse(row.kind);
  const scope: CheckpointScope = row.hasMasters ? CHECKPOINT_SCOPES[0] : CHECKPOINT_SCOPES[1];
  return { id: row.id, name: row.name, kind, scope, isOriginal: row.isOriginal };
}

/** Builds the repository over a Prisma client (the runtime role's). Every method turns a pool or statement timeout into `DatabaseBusyError` (architecture ruling R4). */
export function createConfigCheckpointRepository(db: PrismaClient): ConfigCheckpointRepository {
  return {
    insertCheckpoint({ name, createdBy, versionId, masterSnapshotId, kind = 'MANUAL' }, tx) {
      return withDatabaseErrors(async () => {
        // Parameterised; the casts give each parameter a type. `ON CONFLICT DO NOTHING` covers the unique name in any letter case, whether the holder is listed or deleted.
        const rows = await clientFor(db, tx).$queryRaw`
          WITH inserted AS (
            INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind)
            VALUES (${name}::text, ${versionId}::uuid, ${createdBy}::uuid, ${masterSnapshotId}::uuid, ${kind}::text)
            ON CONFLICT DO NOTHING
            RETURNING id, name, config_version_id, created_by, created_at, master_snapshot_id, kind
          )
          SELECT inserted.id::text AS "id", inserted.name AS "name", inserted.config_version_id::text AS "versionId", versions.number AS "versionNumber",
                 inserted.created_at AS "createdAt", people.name AS "createdByName", inserted.created_by::text AS "createdBy", inserted.kind AS "kind",
                 inserted.master_snapshot_id::text AS "masterSnapshotId", snapshots.content_hash AS "contentHash"
          FROM inserted
          JOIN config_versions versions ON versions.id = inserted.config_version_id
          LEFT JOIN users people ON people.id = inserted.created_by
          LEFT JOIN master_snapshots snapshots ON snapshots.id = inserted.master_snapshot_id`;
        const row = z.array(CHECKPOINT_ROW).parse(rows)[0];
        return row ?? null;
      });
    },

    findNameHolder(name, tx) {
      return withDatabaseErrors(async () => {
        // A listed holder first: the full index allows one row per name, and only the unmerged partial index of the first CR-03 migration could ever hold a listed and a deleted one.
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT (hidden_at IS NOT NULL) AS "deleted" FROM config_checkpoints WHERE lower(name) = lower(${name}::text) ORDER BY (hidden_at IS NOT NULL) LIMIT 1`;
        const row = z.array(z.strictObject({ deleted: z.boolean() })).parse(rows)[0];
        if (row === undefined) return null;
        return row.deleted ? 'deleted' : 'listed';
      });
    },

    listCheckpoints(tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).configCheckpoint.findMany({
          where: VISIBLE,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            name: true,
            configVersionId: true,
            createdAt: true,
            createdBy: true,
            kind: true,
            masterSnapshotId: true,
            version: { select: { number: true } },
            creator: { select: { name: true } },
            masterSnapshot: { select: { contentHash: true } },
          },
        });
        return rows.map((row) =>
          CHECKPOINT_ROW.parse({
            id: row.id,
            name: row.name,
            versionId: row.configVersionId,
            versionNumber: row.version.number,
            createdAt: row.createdAt,
            createdByName: row.creator?.name ?? null,
            createdBy: row.createdBy,
            kind: row.kind,
            masterSnapshotId: row.masterSnapshotId,
            contentHash: row.masterSnapshot?.contentHash ?? null,
          }),
        );
      });
    },

    findListedForDelete(id) {
      return withDatabaseErrors(async () => {
        const row = await db.configCheckpoint.findFirst({ where: { id, hiddenAt: null }, select: { id: true, name: true, kind: true, masterSnapshotId: true, createdBy: true } });
        if (row === null) return null;
        return forDelete({ id: row.id, name: row.name, kind: row.kind, hasMasters: row.masterSnapshotId !== null, isOriginal: row.createdBy === null });
      });
    },

    lockListedForHide(id, tx) {
      return withDatabaseErrors(async () => {
        try {
          // The one statement that decides who wins (AC-CR3-26): `NOWAIT` raises 55P03 when a revert's `FOR SHARE` or another delete holds the row, and a row hidden and committed meanwhile no longer matches, so it is not found.
          const rows = await clientFor(db, tx).$queryRaw`
            SELECT id::text AS "id", name AS "name", kind AS "kind", (master_snapshot_id IS NOT NULL) AS "hasMasters", (created_by IS NULL) AS "isOriginal"
            FROM config_checkpoints
            WHERE id = ${id}::uuid AND hidden_at IS NULL
            FOR NO KEY UPDATE NOWAIT`;
          const row = z.array(LOCKED_ROW).parse(rows)[0];
          return row === undefined ? { status: 'gone' } : { status: 'locked', checkpoint: forDelete(row) };
        } catch (error) {
          if (isLockNotAvailable(error)) return { status: 'busy' };
          throw error;
        }
      });
    },

    hideCheckpoint({ id, hiddenBy }, tx) {
      return withDatabaseErrors(() =>
        // Parameterised. The column grant of the runtime role allows exactly these two columns; the guard in the database allows only this statement's shape (C3-1).
        clientFor(db, tx).$executeRaw`UPDATE config_checkpoints SET hidden_at = now(), hidden_by = ${hiddenBy}::uuid WHERE id = ${id}::uuid AND hidden_at IS NULL`,
      );
    },

    findNameOfVersion(versionId, tx) {
      return withDatabaseErrors(async () => {
        const row = await clientFor(db, tx).configCheckpoint.findFirst({ where: { configVersionId: versionId, ...VISIBLE }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { name: true } });
        return row?.name ?? null;
      });
    },
  };
}
