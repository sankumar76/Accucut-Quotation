import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  type CheckpointGuardDatabase,
  DELETED_EVENT,
  HIDDEN_EVENT,
  INSUFFICIENT_PRIVILEGE,
  INTEGRITY_VIOLATION,
  invented,
  openCheckpointGuardDatabase,
  refusalOf,
  UNIQUE_VIOLATION,
  untilQueuedOnSnapshots,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), group B, AC-C31-8 (ADR-022 Addendum 2 point 2; DL-957 C6 and C12; AC-CR3-30, AC-CR3-34, NFR-045): the permanent delete of a hidden checkpoint, through one `SECURITY DEFINER` function and a row guard,
 * and nothing else. Real PostgreSQL in a throwaway database. Every privilege claim is asked over the runtime connection (`accucut_app`), and every guard claim is made again as the owner, which the triggers bind and the
 * grants do not. The service's own order is reproduced by the helpers: the audit entry first, then the call. Every name is invented.
 */

const NO_DATA_FOUND = 'P0002';
const INVALID_TRANSACTION_STATE = '25000';
const LOCK_NOT_AVAILABLE = '55P03';
const FOREIGN_KEY_VIOLATION = '23503';
const PURGE = 'SELECT public.purge_hidden_checkpoint($1::uuid)';

describe('permanent delete: the function, the guard, the snapshot count (AC-C31-8)', { timeout: 240_000 }, () => {
  let db: CheckpointGuardDatabase;
  let admin: string;
  let version: string;
  let counter = 100;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
    admin = await db.user('Purge Admin');
    version = await db.version(1);
  });
  afterAll(() => db.close());

  const exists = async (table: 'config_checkpoints' | 'master_snapshots', id: string): Promise<boolean> => (await db.owner.query(`SELECT 1 FROM ${table} WHERE id = $1::uuid`, [id])).rowCount === 1;

  async function snapshot(): Promise<string> {
    counter += 1;
    return db.snapshot(admin, invented(counter));
  }

  async function visible(snapshotId: string | null = null): Promise<string> {
    counter += 1;
    return db.checkpoint({ name: `Invented purge ${String(counter)}`, versionId: version, createdBy: admin, snapshotId });
  }

  /** A checkpoint hidden by the service's order (entry, then UPDATE), as the runtime role does. */
  async function hidden(snapshotId: string | null = null): Promise<string> {
    const id = await visible(snapshotId);
    await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
    await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin]);
    return id;
  }

  /** A hidden checkpoint whose permanent-delete entry is written: the state in which the service calls the function. */
  async function readyToPurge(snapshotId: string | null = null): Promise<string> {
    const id = await hidden(snapshotId);
    await db.audit({ event: DELETED_EVENT, checkpointId: id, actorId: admin });
    return id;
  }

  describe('the function itself (least privilege, proven over the runtime role)', () => {
    it('is SECURITY DEFINER and VOLATILE, owned by accucut_owner, with a pinned search_path, a 200 ms lock_timeout and no result', async () => {
      const row = (
        await db.owner.query<{ prosecdef: boolean; provolatile: string; owner: string; proconfig: string[]; rettype: string; language: string }>(
          `SELECT p.prosecdef, p.provolatile::text, pg_get_userbyid(p.proowner) AS owner, p.proconfig, p.prorettype::regtype::text AS rettype, l.lanname AS language
           FROM pg_proc p JOIN pg_language l ON l.oid = p.prolang WHERE p.oid = 'public.purge_hidden_checkpoint(uuid)'::regprocedure`,
        )
      ).rows[0];
      expect(row).toMatchObject({ prosecdef: true, provolatile: 'v', owner: 'accucut_owner', rettype: 'void', language: 'plpgsql' });
      expect([...(row?.proconfig ?? [])].sort()).toEqual(['lock_timeout=200ms', 'search_path=pg_catalog, pg_temp']);
    });

    it('may be executed by the runtime role and by no one else through PUBLIC', async () => {
      const asRuntime = (await db.runtime.query<{ allowed: boolean }>("SELECT has_function_privilege(current_user, 'public.purge_hidden_checkpoint(uuid)', 'EXECUTE') AS allowed")).rows[0];
      expect(asRuntime?.allowed).toBe(true);
      const grantees = (
        await db.owner.query<{ grantee: string }>(
          "SELECT CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS grantee FROM pg_proc p, aclexplode(p.proacl) a WHERE p.oid = 'public.purge_hidden_checkpoint(uuid)'::regprocedure ORDER BY 1",
        )
      ).rows.map((row) => row.grantee);
      expect(grantees).toEqual(['accucut_app', 'accucut_owner']);
    });

    it('the runtime role has no DELETE on either table, as it sees it itself', async () => {
      const privileges = (
        await db.runtime.query<Record<string, boolean>>(
          `SELECT has_table_privilege(current_user, 'public.config_checkpoints', 'DELETE') AS checkpoints_delete,
                  has_table_privilege(current_user, 'public.master_snapshots', 'DELETE') AS snapshots_delete,
                  has_table_privilege(current_user, 'public.master_snapshots', 'UPDATE') AS snapshots_update`,
        )
      ).rows[0];
      expect(privileges).toEqual({ checkpoints_delete: false, snapshots_delete: false, snapshots_update: false });
    });

    it('a shadow of a table name in the caller schemas cannot stand in for a name the function uses (search_path is pg_catalog, pg_temp, tables in full)', async () => {
      const id = await readyToPurge(await snapshot());
      await db.runtime.query('BEGIN');
      try {
        // A decoy with the same ID in the caller's own schema: a function that named the table without its schema would delete this one and leave the real row.
        await db.runtime.query('CREATE TEMP TABLE config_checkpoints (id uuid, hidden_at timestamptz, created_by uuid, master_snapshot_id uuid)');
        await db.runtime.query('INSERT INTO pg_temp.config_checkpoints VALUES ($1::uuid, now(), $2::uuid, NULL)', [id, admin]);
        await db.runtime.query(PURGE, [id]);
        // Asked inside the transaction, before the ROLLBACK undoes it: the real row is the one that went, and the decoy is untouched (QLT-05).
        expect((await db.runtime.query('SELECT 1 FROM public.config_checkpoints WHERE id = $1::uuid', [id])).rowCount).toBe(0);
        expect((await db.runtime.query('SELECT 1 FROM pg_temp.config_checkpoints WHERE id = $1::uuid', [id])).rowCount).toBe(1);
      } finally {
        await db.runtime.query('ROLLBACK');
      }
      expect(await exists('config_checkpoints', id)).toBe(true);
    });
  });

  describe('a direct DELETE is refused, whoever asks', () => {
    it('to the runtime role, by privilege, on both tables', async () => {
      const id = await readyToPurge(await snapshot());
      expect((await refusalOf(() => db.runtime.query('DELETE FROM config_checkpoints WHERE id = $1::uuid', [id]))).code).toBe(INSUFFICIENT_PRIVILEGE);
      expect((await refusalOf(() => db.runtime.query('DELETE FROM master_snapshots'))).code).toBe(INSUFFICIENT_PRIVILEGE);
      expect(await exists('config_checkpoints', id)).toBe(true);
    });

    it('to the owner, by the guard, for a visible row, for the seed, and for a hidden row with no config.checkpoint_deleted entry', async () => {
      const listed = await visible();
      const seed = await db.checkpoint({ name: 'Invented purge seed', versionId: version, createdBy: null });
      await db.audit({ event: DELETED_EVENT, checkpointId: listed, actorId: admin });
      await db.audit({ event: DELETED_EVENT, checkpointId: seed, actorId: admin });
      const noEntry = await hidden();
      for (const id of [listed, seed, noEntry]) {
        const refusal = await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints WHERE id = $1::uuid', [id]));
        expect(refusal.code, id).toBe(INTEGRITY_VIOLATION);
        expect(await exists('config_checkpoints', id)).toBe(true);
      }
    });

    it('to the owner, a DELETE of two hidden rows in one statement, even when each alone would be let through (one row per statement)', async () => {
      const first = await readyToPurge();
      const second = await readyToPurge();
      const refusal = await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints WHERE id IN ($1::uuid, $2::uuid)', [first, second]));
      expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      expect(refusal.message).toContain('one row');
      expect(await exists('config_checkpoints', first)).toBe(true);
      expect(await exists('config_checkpoints', second)).toBe(true);
    });

    it('to the owner, a snapshot a checkpoint names cannot be deleted (the foreign key, no cascade), and two snapshots cannot go in one statement', async () => {
      const held = await snapshot();
      await visible(held);
      expect((await refusalOf(() => db.owner.query('DELETE FROM master_snapshots WHERE id = $1::uuid', [held]))).code).toBe(FOREIGN_KEY_VIOLATION);
      await snapshot();
      await snapshot();
      const refusal = await refusalOf(() => db.owner.query('DELETE FROM master_snapshots WHERE id NOT IN (SELECT master_snapshot_id FROM config_checkpoints WHERE master_snapshot_id IS NOT NULL)'));
      expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      expect(refusal.message).toContain('one row');
      expect(await exists('master_snapshots', held)).toBe(true);
    });

    it('TRUNCATE stays refused on both tables, to the owner by the trigger', async () => {
      expect((await refusalOf(() => db.owner.query('TRUNCATE config_checkpoints'))).code).toBe(INTEGRITY_VIOLATION);
      expect((await refusalOf(() => db.owner.query('TRUNCATE master_snapshots CASCADE'))).code).toBe(INTEGRITY_VIOLATION);
    });
  });

  describe('what the function deletes', () => {
    it('one hidden checkpoint and, when nothing else names it, its snapshot', async () => {
      const snapshotId = await snapshot();
      const id = await readyToPurge(snapshotId);
      await db.runtime.query(PURGE, [id]);
      expect(await exists('config_checkpoints', id)).toBe(false);
      expect(await exists('master_snapshots', snapshotId)).toBe(false);
    });

    it('a configuration only checkpoint (no snapshot): the row goes and no snapshot is looked at', async () => {
      const id = await readyToPurge(null);
      const before = (await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM master_snapshots')).rows[0]?.n;
      await db.runtime.query(PURGE, [id]);
      expect(await exists('config_checkpoints', id)).toBe(false);
      expect((await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM master_snapshots')).rows[0]?.n).toBe(before);
    });

    it('keeps the snapshot while a listed checkpoint still names it', async () => {
      const snapshotId = await snapshot();
      const listed = await visible(snapshotId);
      const id = await readyToPurge(snapshotId);
      await db.runtime.query(PURGE, [id]);
      expect(await exists('config_checkpoints', id)).toBe(false);
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
      expect(await exists('config_checkpoints', listed)).toBe(true);
    });

    it('keeps the snapshot while a hidden checkpoint still names it, and removes it with the last one (no orphan, either order)', async () => {
      const snapshotId = await snapshot();
      const first = await readyToPurge(snapshotId);
      const second = await readyToPurge(snapshotId);
      await db.runtime.query(PURGE, [first]);
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
      await db.runtime.query(PURGE, [second]);
      expect(await exists('master_snapshots', snapshotId)).toBe(false);
    });

    it('never touches another checkpoint, the audit entries, or a version', async () => {
      const neighbour = await visible();
      const id = await readyToPurge();
      const entries = async () => (await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM audit_log')).rows[0]?.n;
      const versions = async () => (await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM config_versions')).rows[0]?.n;
      const [entriesBefore, versionsBefore] = [await entries(), await versions()];
      await db.runtime.query(PURGE, [id]);
      expect(await entries()).toBe(entriesBefore);
      expect(await versions()).toBe(versionsBefore);
      expect(await exists('config_checkpoints', neighbour)).toBe(true);
    });
  });

  describe('the name of a purged checkpoint (A-CR3-19, ADR-022 Addendum 3 point 7)', () => {
    it('is taken while its row exists, listed or hidden, in any letter case, and free again the moment the purge commits', async () => {
      const id = await readyToPurge();
      const name = (await db.owner.query<{ name: string }>('SELECT name FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]?.name ?? '';
      const refusal = await refusalOf(() => db.checkpoint({ name: name.toUpperCase(), versionId: version, createdBy: admin }));
      expect(refusal.code).toBe(UNIQUE_VIOLATION);
      expect(refusal.constraint).toBe('uq_config_checkpoints_name_lower');

      await db.runtime.query(PURGE, [id]);
      const again = await db.checkpoint({ name: name.toUpperCase(), versionId: version, createdBy: admin });
      expect(again).not.toBe(id);
      expect(await exists('config_checkpoints', again)).toBe(true);
    });
  });

  describe('what the function refuses, as the runtime role, and leaves untouched', () => {
    it('a listed checkpoint, even with a deleted entry written', async () => {
      const snapshotId = await snapshot();
      const id = await visible(snapshotId);
      await db.audit({ event: DELETED_EVENT, checkpointId: id, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(PURGE, [id]))).code).toBe(NO_DATA_FOUND);
      expect(await exists('config_checkpoints', id)).toBe(true);
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
    });

    it('the seed (it cannot be hidden, so it is never a hidden row)', async () => {
      const seed = await db.checkpoint({ name: 'Invented purge seed two', versionId: version, createdBy: null });
      await db.audit({ event: DELETED_EVENT, checkpointId: seed, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(PURGE, [seed]))).code).toBe(NO_DATA_FOUND);
      expect(await exists('config_checkpoints', seed)).toBe(true);
    });

    it('a hidden checkpoint with no config.checkpoint_deleted entry (the row guard), and its snapshot stays', async () => {
      const snapshotId = await snapshot();
      const id = await hidden(snapshotId);
      expect((await refusalOf(() => db.runtime.query(PURGE, [id]))).code).toBe(INTEGRITY_VIOLATION);
      expect(await exists('config_checkpoints', id)).toBe(true);
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
    });

    it('a hidden seed with its deleted entry written (stored hidden by the owner): the owner\'s DELETE is refused by the row guard (23000) and the purge finds no row (P0002), whatever its entries say (QLT-03 b)', async () => {
      const stored = await db.owner.query<{ id: string }>(
        "INSERT INTO config_checkpoints (name, config_version_id, created_by, hidden_at, hidden_by) VALUES ('Invented purge hidden seed', $1::uuid, NULL, now(), $2::uuid) RETURNING id::text AS id",
        [version, admin],
      );
      const seed = stored.rows[0]?.id ?? '';
      await db.audit({ event: HIDDEN_EVENT, checkpointId: seed, actorId: admin });
      await db.audit({ event: DELETED_EVENT, checkpointId: seed, actorId: admin });
      expect((await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints WHERE id = $1::uuid', [seed]))).code).toBe(INTEGRITY_VIOLATION);
      expect((await refusalOf(() => db.runtime.query(PURGE, [seed]))).code).toBe(NO_DATA_FOUND);
      expect(await exists('config_checkpoints', seed)).toBe(true);
    });

    it('an ID that names no checkpoint', async () => {
      expect((await refusalOf(() => db.runtime.query(PURGE, ['00000000-0000-4000-8000-0000000000ee']))).code).toBe(NO_DATA_FOUND);
    });
  });

  describe('READ COMMITTED (DL-957 C12): the orphan check takes a fresh snapshot after the lock is granted', () => {
    it('the runtime connection runs in READ COMMITTED by default, which is the isolation the purge must run in', async () => {
      const level = (await db.runtime.query<{ level: string }>("SELECT current_setting('transaction_isolation') AS level")).rows[0]?.level;
      expect(level).toBe('read committed');
    });

    it('the purge works in a READ COMMITTED transaction and is refused in REPEATABLE READ and in SERIALIZABLE, whose snapshot would predate a writer that committed while it waited', async () => {
      const ok = await readyToPurge(await snapshot());
      await db.runtime.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await db.runtime.query(PURGE, [ok]);
      await db.runtime.query('COMMIT');
      expect(await exists('config_checkpoints', ok)).toBe(false);

      for (const level of ['REPEATABLE READ', 'SERIALIZABLE']) {
        const id = await readyToPurge(await snapshot());
        await db.runtime.query(`BEGIN ISOLATION LEVEL ${level}`);
        const refusal = await refusalOf(() => db.runtime.query(PURGE, [id]));
        await db.runtime.query('ROLLBACK');
        expect(refusal.code, level).toBe(INVALID_TRANSACTION_STATE);
        expect(await exists('config_checkpoints', id), level).toBe(true);
      }
    });
  });

  /**
   * ADR-022 Addendum 2 point 6, case (j) and C6, at the database level: the purge against a writer that reuses the snapshot (the save's or the revert's upsert, which holds ROW EXCLUSIVE on `master_snapshots` to its commit).
   * Each pair is started together by waiting until the second is queued behind the first, so the order is fixed on any machine (`pg_locks`, not a sleep).
   */
  describe('against a writer that reuses the snapshot ((j) and C6, at the database)', () => {
    let writer: Client;
    let purger: Client;

    beforeAll(async () => {
      writer = new Client({ connectionString: db.database.runtimeUrl });
      purger = new Client({ connectionString: db.database.runtimeUrl });
      await Promise.all([writer.connect(), purger.connect()]);
    });
    afterAll(async () => {
      await Promise.all([writer.end(), purger.end()]);
    });

    /** The writer's rule (Addendum 2 point 2): upsert by hash, then name the row in a new checkpoint, in one transaction. It holds ROW EXCLUSIVE until it commits. */
    async function writerUpsertsAndNames(hash: string): Promise<string> {
      await writer.query('BEGIN');
      await writer.query("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{\"invented\": true}'::jsonb, $2::uuid) ON CONFLICT (content_hash) DO NOTHING", [hash, admin]);
      const found = (await writer.query<{ id: string }>('SELECT id::text AS id FROM master_snapshots WHERE content_hash = $1', [hash])).rows[0]?.id ?? '';
      counter += 1;
      await writer.query('INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id) VALUES ($1, $2::uuid, $3::uuid, $4::uuid)', [`Invented writer ${String(counter)}`, version, admin, found]);
      return found;
    }

    it('writer first: the purge waits for it, then counts and sees the new checkpoint, so the snapshot stays', async () => {
      counter += 1;
      const hash = invented(counter);
      const snapshotId = await db.snapshot(admin, hash);
      const id = await readyToPurge(snapshotId);

      const named = await writerUpsertsAndNames(hash);
      expect(named).toBe(snapshotId);
      await purger.query('BEGIN');
      const purge = purger.query(PURGE, [id]);
      await untilQueuedOnSnapshots(db);
      await writer.query('COMMIT');
      await purge;
      await purger.query('COMMIT');

      expect(await exists('config_checkpoints', id)).toBe(false);
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
    });

    it('writer first and still open after 200 ms: the purge gives up with 55P03, nothing is written, the checkpoint stays deleted-but-present, and the writer then commits (C6, variant a)', async () => {
      counter += 1;
      const hash = invented(counter);
      const snapshotId = await db.snapshot(admin, hash);
      const id = await readyToPurge(snapshotId);

      await writerUpsertsAndNames(hash);
      await purger.query('BEGIN');
      const started = Date.now();
      const refusal = await refusalOf(() => purger.query(PURGE, [id]));
      const waited = Date.now() - started;
      await purger.query('ROLLBACK');
      expect(refusal.code).toBe(LOCK_NOT_AVAILABLE);
      expect(waited).toBeGreaterThanOrEqual(150);
      expect(waited).toBeLessThan(5_000);
      expect(await exists('config_checkpoints', id)).toBe(true);

      await writer.query('COMMIT');
      expect(await exists('master_snapshots', snapshotId)).toBe(true);
    });

    it('purge first: the writer waits until it commits, finds no live row and stores the state again under a new ID', async () => {
      counter += 1;
      const hash = invented(counter);
      const snapshotId = await db.snapshot(admin, hash);
      const id = await readyToPurge(snapshotId);

      await purger.query('BEGIN');
      await purger.query(PURGE, [id]);
      await writer.query('BEGIN');
      const upsert = writer.query<{ id: string }>("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{\"invented\": true}'::jsonb, $2::uuid) ON CONFLICT (content_hash) DO NOTHING RETURNING id::text AS id", [hash, admin]);
      await untilQueuedOnSnapshots(db);
      await purger.query('COMMIT');
      const stored = (await upsert).rows[0]?.id;
      await writer.query('COMMIT');

      expect(stored).toBeDefined();
      expect(stored).not.toBe(snapshotId);
      expect(await exists('master_snapshots', snapshotId)).toBe(false);
      expect(await exists('master_snapshots', stored ?? '')).toBe(true);
    });
  });
});
