import { Client } from 'pg';

import { CHECKPOINT_DELETED_EVENT, CHECKPOINT_HIDDEN_EVENT, CHECKPOINT_RESTORED_EVENT } from '../../src/lib/config/checkpoint-audit-events';

import { createMigratedScratchDatabase, type MigratedScratchOptions, type ScratchDatabase } from './scratch-database';

/**
 * A throwaway migrated database with two plain `pg` connections, one as the owner (`accucut_owner`) and one as the runtime role (`accucut_app`), for the checkpoint tests of CR-03 (AQP-669; DL-952 C2, DL-957 C12).
 * Every privilege claim about the runtime role is made over the runtime connection, because the scratch harness itself runs as the owner and a guard that only the owner is tested against proves nothing about the role
 * the portal really uses. Everything inserted is invented (ADR-014); e-mail addresses use the reserved `.test` domain.
 */

/** The three events the guards count: the constants of `src/lib/config/checkpoint-audit-events.ts`, which `tests/unit/config/checkpoint-audit-events.test.ts` pins to the migration's literals. */
export const HIDDEN_EVENT = CHECKPOINT_HIDDEN_EVENT;
export const RESTORED_EVENT = CHECKPOINT_RESTORED_EVENT;
export const DELETED_EVENT = CHECKPOINT_DELETED_EVENT;

export interface CheckpointGuardDatabase {
  readonly database: ScratchDatabase;
  readonly owner: Client;
  readonly runtime: Client;
  /** Who the runtime connection is, read from the database, so a test can say "as `accucut_app`" and prove it. */
  readonly runtimeUser: string;
  /** Invents a user and returns its ID. */
  user(label: string): Promise<string>;
  /** Stores a configuration version (as the owner) and returns its ID. The first one is number 1. */
  version(number: number): Promise<string>;
  /** Stores a master snapshot (as the runtime role, the way the save will) and returns its ID. */
  snapshot(createdBy: string, hash: string): Promise<string>;
  /** Stores one checkpoint as the runtime role (the way a save does) and returns its ID. `createdBy` null makes a seed-like row, which the owner stores. */
  checkpoint(input: { name: string; versionId: string; createdBy: string | null; snapshotId?: string | null; kind?: 'MANUAL' | 'AUTO_BEFORE_REVERT' }): Promise<string>;
  /** Writes one audit entry about a checkpoint, as the runtime role does. */
  audit(input: { event: string; checkpointId: string; actorId: string; objectType?: string }): Promise<void>;
  /** The state of one checkpoint's hide columns, read as the owner. */
  hideState(id: string): Promise<{ hidden: boolean; hiddenBy: string | null }>;
  close(): Promise<void>;
}

/** An invented 64-character lower-case hexadecimal hash, from a number. */
export function invented(hashNumber: number): string {
  return hashNumber.toString(16).padStart(64, '0');
}

export async function openCheckpointGuardDatabase(options: MigratedScratchOptions = {}): Promise<CheckpointGuardDatabase> {
  const database = await createMigratedScratchDatabase(options);
  const owner = new Client({ connectionString: database.ownerUrl });
  const runtime = new Client({ connectionString: database.runtimeUrl });
  await Promise.all([owner.connect(), runtime.connect()]);
  const runtimeUser = (await runtime.query<{ current_user: string }>('SELECT current_user')).rows[0]?.current_user ?? '';
  let counter = 0;
  const first = <T>(rows: T[]): T => {
    const row = rows[0];
    if (row === undefined) throw new Error('The statement returned no row.');
    return row;
  };

  return {
    database,
    owner,
    runtime,
    runtimeUser,
    async user(label) {
      counter += 1;
      const result = await owner.query<{ id: string }>(
        "INSERT INTO users (name, email, password_hash, role, is_active) VALUES ($1, $2, 'invented-hash', 'ENGINEER', true) RETURNING id::text AS id",
        [`Invented ${label}`, `${label.toLowerCase().replace(/[^a-z0-9]/g, '')}.${String(counter)}@example.test`],
      );
      return first(result.rows).id;
    },
    async version(number) {
      const result = await owner.query<{ id: string }>(
        "INSERT INTO config_versions (number, snapshot, created_by, reason) VALUES ($1, '{\"invented\": true}'::jsonb, NULL, 'Invented version') RETURNING id::text AS id",
        [number],
      );
      return first(result.rows).id;
    },
    async snapshot(createdBy, hash) {
      const result = await runtime.query<{ id: string }>("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{\"invented\": true}'::jsonb, $2) RETURNING id::text AS id", [hash, createdBy]);
      return first(result.rows).id;
    },
    async checkpoint({ name, versionId, createdBy, snapshotId = null, kind = 'MANUAL' }) {
      const client = createdBy === null ? owner : runtime;
      const result = await client.query<{ id: string }>(
        'INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id, kind) VALUES ($1, $2::uuid, $3::uuid, $4::uuid, $5) RETURNING id::text AS id',
        [name, versionId, createdBy, snapshotId, kind],
      );
      return first(result.rows).id;
    },
    async audit({ event, checkpointId, actorId, objectType = 'config_checkpoint' }) {
      await runtime.query(
        `INSERT INTO audit_log (actor_id, actor_label, event, object_type, object_id, object_label, request_id)
         VALUES ($1::uuid, 'Invented Admin', $2, $3, $4::uuid, 'Checkpoint "Invented"', 'req-0a0b0c0d')`,
        [actorId, event, objectType, checkpointId],
      );
    },
    async hideState(id) {
      const result = await owner.query<{ hidden: boolean; hiddenBy: string | null }>('SELECT hidden_at IS NOT NULL AS hidden, hidden_by::text AS "hiddenBy" FROM config_checkpoints WHERE id = $1::uuid', [id]);
      return first(result.rows);
    },
    async close() {
      await Promise.all([owner.end(), runtime.end()]);
      await database.drop();
    },
  };
}

/**
 * Waits until some session is queued (not granted) for a lock on `master_snapshots`, so a test fixes the order of two sessions with `pg_locks` and not with a sleep. Looks as the owner, who sees every session's locks, and only in this test's own database (`pg_locks` is cluster-wide).
 */
export async function untilQueuedOnSnapshots(db: Pick<CheckpointGuardDatabase, 'owner'>): Promise<void> {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const queued = await db.owner.query(
      "SELECT 1 FROM pg_locks WHERE NOT granted AND relation = 'public.master_snapshots'::regclass AND database = (SELECT oid FROM pg_database WHERE datname = current_database())",
    );
    if (queued.rowCount !== null && queued.rowCount > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('No session queued for the snapshot table lock.');
}

/** What a rejected statement said, so a test can assert its SQLSTATE, constraint or text. Throws when the statement did not fail. */
export async function refusalOf(statement: () => Promise<unknown>): Promise<{ code: string | undefined; message: string; constraint: string | undefined }> {
  try {
    await statement();
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      const { code, constraint, message } = error as { code?: string; constraint?: string; message: string };
      return { code, constraint, message };
    }
    throw error;
  }
  throw new Error('The statement was expected to be refused, and it was not.');
}

/** PostgreSQL's SQLSTATEs the guard answers with. */
export const INTEGRITY_VIOLATION = '23000';
export const INSUFFICIENT_PRIVILEGE = '42501';
export const UNIQUE_VIOLATION = '23505';
