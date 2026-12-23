import { z } from 'zod';

import { CHECKPOINT_KINDS, CHECKPOINT_SCOPES, type CheckpointKind, type CheckpointScope } from '../../lib/config/checkpoint-delete';

import { isLockNotAvailable, withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';
import { clientFor, type Transaction } from './transaction';

/**
 * Storage of the configuration checkpoints (STORY-08.06 AC-1 to AC-3; SPEC section 8.3, FR-078; architecture section 5.1 `config_checkpoints`). A checkpoint is a name for one configuration version. A row is
 * immutable, like a version: there is no update or delete here, the database refuses them (a trigger for every role, no grant for the runtime role), so a checkpoint is never renamed or removed.
 *
 * It lives beside `config-repository.ts`, not in it, because that file holds the one writer of `config_versions` and its guard test (`version-writer-architecture.test.ts`) reads it as exactly that. This file
 * writes a different table and never writes `config_versions`.
 *
 * No method reads a snapshot: a checkpoint's list and its answers hold a name, a number, a time and a person's name, never a formula (NFR-002).
 */

/** One checkpoint as the screen lists it. */
export interface CheckpointRecord {
  readonly id: string;
  readonly name: string;
  /** The version the checkpoint names. A revert is by this ID (architecture section 16.4 item 8). */
  readonly versionId: string;
  readonly versionNumber: number;
  readonly createdAt: Date;
  /** The name of the person who saved it; `null` for the seed checkpoint, which no person saved. */
  readonly createdByName: string | null;
}

export interface NewCheckpoint {
  /** The name to store: already trimmed and checked by `lib/config/checkpoint.ts`. */
  readonly name: string;
  readonly createdBy: string;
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

const INSERTED_ROW = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  versionId: z.uuid(),
  versionNumber: z.number().int(),
  createdAt: z.coerce.date(),
  createdByName: z.string().nullable(),
});

export interface ConfigCheckpointRepository {
  /**
   * Names the **latest** configuration version, in one statement: the version that is latest when the statement runs is the one named, so a save cannot name a version that was already replaced. Returns the new
   * row, or `null` when the name is taken by another checkpoint in any letter case (the unique index on `lower(name)` settles it, so two requests that race for one name cannot both be stored).
   */
  insertCheckpoint(checkpoint: NewCheckpoint): Promise<CheckpointRecord | null>;
  /** Every checkpoint, newest first, with no snapshot. */
  listCheckpoints(): Promise<ReadonlyArray<CheckpointRecord>>;
  /** The name of the newest checkpoint that names this version, or `null` when it has none (an undo has no checkpoint). Pass `tx` to read inside the caller's transaction. */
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
    insertCheckpoint({ name, createdBy }) {
      return withDatabaseErrors(async () => {
        // Parameterised; the casts give each parameter a type, which `INSERT ... SELECT` cannot infer. `ON CONFLICT DO NOTHING` covers the unique name in any letter case.
        const rows = await db.$queryRaw`
          WITH latest AS (SELECT id, number FROM config_versions ORDER BY number DESC LIMIT 1),
          inserted AS (
            INSERT INTO config_checkpoints (name, config_version_id, created_by)
            SELECT ${name}::text, latest.id, ${createdBy}::uuid FROM latest
            ON CONFLICT DO NOTHING
            RETURNING id, name, config_version_id, created_by, created_at
          )
          SELECT inserted.id::text AS "id", inserted.name AS "name", inserted.config_version_id::text AS "versionId", latest.number AS "versionNumber",
                 inserted.created_at AS "createdAt", people.name AS "createdByName"
          FROM inserted
          CROSS JOIN latest
          LEFT JOIN users people ON people.id = inserted.created_by`;
        const row = z.array(INSERTED_ROW).parse(rows)[0];
        return row ?? null;
      });
    },

    listCheckpoints() {
      return withDatabaseErrors(async () => {
        const rows = await db.configCheckpoint.findMany({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: { id: true, name: true, configVersionId: true, createdAt: true, version: { select: { number: true } }, creator: { select: { name: true } } },
        });
        return rows.map((row) => ({ id: row.id, name: row.name, versionId: row.configVersionId, versionNumber: row.version.number, createdAt: row.createdAt, createdByName: row.creator?.name ?? null }));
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
        const row = await clientFor(db, tx).configCheckpoint.findFirst({ where: { configVersionId: versionId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { name: true } });
        return row?.name ?? null;
      });
    },
  };
}
