import { z } from 'zod';

import type { MasterSnapshot } from '../../lib/config/master-snapshot';
import { parseStoredMasterSnapshot } from '../../lib/config/master-snapshot-schema';

import { isConcurrencyFailure, withDatabaseErrors } from './database-errors';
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

/** The checkpoint a revert goes to, as the revert reads it: which version and which stored master snapshot it names, and its kind. No name of a person, no value. */
export interface CheckpointTarget {
  readonly id: string;
  readonly name: string;
  readonly versionId: string;
  readonly versionNumber: number;
  /** `null` for a configuration only checkpoint (made before CR-03, or the seed). */
  readonly masterSnapshotId: string | null;
  readonly kind: 'MANUAL' | 'AUTO_BEFORE_REVERT';
}

export interface NewAutomaticCheckpoint {
  /** The name to store (the name function's, 1 to 100 code points). */
  readonly name: string;
  readonly createdBy: string;
  /** The configuration version that is current when the revert starts. */
  readonly versionId: string;
  /** The stored snapshot of today's master data: the ID `upsertMasterSnapshot` returned in the same transaction (the only runtime writer of `master_snapshots`, DL-957 C7). */
  readonly masterSnapshotId: string;
}

const TARGET_ROW = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  versionId: z.uuid(),
  versionNumber: z.number().int(),
  masterSnapshotId: z.uuid().nullable(),
  kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']),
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
  /** The listed (not hidden) checkpoint with this ID, or `null` for an unknown or a hidden one: the same answer for both (AC-CR3-19). Takes no lock; the preview and the revert's early checks use it. */
  findVisibleTarget(id: string, tx?: Transaction): Promise<CheckpointTarget | null>;
  /**
   * The same read, as the **first statement of the revert's transaction**, with `FOR SHARE` on the row (DL-952 C2, C3): a permanent delete or a hide of this checkpoint waits for the revert (or the revert for it), and a
   * checkpoint hidden meanwhile gives `null` (404) and writes nothing. A serialization failure or a deadlock here is the same `null`, never a 500.
   */
  lockVisibleTarget(id: string, tx: Transaction): Promise<CheckpointTarget | null>;
  /** The master snapshot a checkpoint holds, validated (`parseStoredMasterSnapshot`): a stored value that is not a valid snapshot throws. */
  readStoredSnapshot(masterSnapshotId: string, tx?: Transaction): Promise<MasterSnapshot>;
  /**
   * The automatic "Before revert" checkpoint (kind `AUTO_BEFORE_REVERT`) in the revert's transaction: the row that names an already stored snapshot. It does not write `master_snapshots` (`upsertMasterSnapshot` does, DL-957 C7).
   * Returns the new checkpoint's ID, or `null` when the name is held by any checkpoint, listed or deleted, in any letter case (the caller tries the next name).
   */
  insertAutomaticCheckpoint(checkpoint: NewAutomaticCheckpoint, tx: Transaction): Promise<string | null>;
  /** The transaction's own time (`now()`, the same instant `created_at` takes), read once: the time in the automatic checkpoint's name and in the delete warning's "the revert of dd/mm/yyyy hh:mm" agree. */
  readTransactionTime(tx: Transaction): Promise<Date>;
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

    findVisibleTarget(id, tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`
          SELECT c.id::text AS "id", c.name AS "name", c.config_version_id::text AS "versionId", v.number AS "versionNumber", c.master_snapshot_id::text AS "masterSnapshotId", c.kind AS "kind"
          FROM config_checkpoints c JOIN config_versions v ON v.id = c.config_version_id
          WHERE c.id = ${id}::uuid AND c.hidden_at IS NULL`;
        return z.array(TARGET_ROW).parse(rows)[0] ?? null;
      });
    },

    lockVisibleTarget(id, tx) {
      return withDatabaseErrors(async () => {
        try {
          const rows = await clientFor(db, tx).$queryRaw`
            SELECT c.id::text AS "id", c.name AS "name", c.config_version_id::text AS "versionId", v.number AS "versionNumber", c.master_snapshot_id::text AS "masterSnapshotId", c.kind AS "kind"
            FROM config_checkpoints c JOIN config_versions v ON v.id = c.config_version_id
            WHERE c.id = ${id}::uuid AND c.hidden_at IS NULL
            FOR SHARE OF c`;
          return z.array(TARGET_ROW).parse(rows)[0] ?? null;
        } catch (error) {
          if (isConcurrencyFailure(error)) return null;
          throw error;
        }
      });
    },

    readStoredSnapshot(masterSnapshotId, tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`SELECT snapshot FROM master_snapshots WHERE id = ${masterSnapshotId}::uuid`;
        const row = z.array(z.object({ snapshot: z.unknown() })).parse(rows)[0];
        if (row === undefined) throw new Error('The stored master snapshot of a checkpoint is missing.');
        return parseStoredMasterSnapshot(row.snapshot);
      });
    },

    insertAutomaticCheckpoint({ name, createdBy, versionId, masterSnapshotId }, tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`
          INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind)
          VALUES (${name}::text, ${versionId}::uuid, ${createdBy}::uuid, ${masterSnapshotId}::uuid, 'AUTO_BEFORE_REVERT')
          ON CONFLICT DO NOTHING
          RETURNING id::text AS "id"`;
        return z.array(z.strictObject({ id: z.uuid() })).parse(rows)[0]?.id ?? null;
      });
    },

    readTransactionTime(tx) {
      return withDatabaseErrors(async () => {
        const rows = await clientFor(db, tx).$queryRaw`SELECT now() AS "at"`;
        return z.array(z.strictObject({ at: z.coerce.date() })).parse(rows)[0]?.at ?? new Date();
      });
    },

    findNameOfVersion(versionId, tx) {
      return withDatabaseErrors(async () => {
        const row = await clientFor(db, tx).configCheckpoint.findFirst({ where: { configVersionId: versionId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { name: true } });
        return row?.name ?? null;
      });
    },
  };
}
