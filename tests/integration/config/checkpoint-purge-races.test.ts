import { Client } from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  type CheckpointGuardDatabase,
  DELETED_EVENT,
  HIDDEN_EVENT,
  invented,
  openCheckpointGuardDatabase,
  refusalOf,
  untilQueuedOnSnapshots,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), QLT-02 of the review of PR #1200 (ADR-022 Addendum 2 point 6 cases (e), (f) and (k); Addendum 3 point 6; DL-957 C6): two permanent deletes at the same time, and a permanent delete that meets a held
 * row lock, at the database level, over two or three runtime connections (`accucut_app`). The order of each pair is fixed by `pg_locks` (the second session is queued behind the first), never by a sleep, so the tests mean the
 * same on any machine. The one-after-the-other cases are `checkpoint-purge.test.ts`. Real PostgreSQL in a throwaway database; every name is invented.
 */

const PURGE = 'SELECT public.purge_hidden_checkpoint($1::uuid)';
const LOCK_NOT_AVAILABLE = '55P03';

describe('permanent delete against another permanent delete and against a held row ((k), (e) and (f), at the database)', { timeout: 240_000 }, () => {
  let db: CheckpointGuardDatabase;
  let admin: string;
  let version: string;
  let counter = 500;
  let first: Client;
  let second: Client;
  let holder: Client;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
    admin = await db.user('Race Admin');
    version = await db.version(1);
    [first, second, holder] = [0, 1, 2].map(() => new Client({ connectionString: db.database.runtimeUrl })) as [Client, Client, Client];
    await Promise.all([first.connect(), second.connect(), holder.connect()]);
  });
  // A failed assertion must not leave a session inside a transaction that holds the snapshot table lock, or every later test would wait for it.
  afterEach(async () => {
    for (const client of [first, second, holder]) await client.query('ROLLBACK');
  });
  afterAll(async () => {
    await Promise.all([first.end(), second.end(), holder.end()]);
    await db.close();
  });

  const exists = async (table: 'config_checkpoints' | 'master_snapshots', id: string): Promise<boolean> => (await db.owner.query(`SELECT 1 FROM ${table} WHERE id = $1::uuid`, [id])).rowCount === 1;

  /** A hidden checkpoint with its deleted entry written, the state in which the service calls the function. */
  async function readyToPurge(snapshotId: string | null): Promise<string> {
    counter += 1;
    const id = await db.checkpoint({ name: `Invented race ${String(counter)}`, versionId: version, createdBy: admin, snapshotId });
    await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
    await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin]);
    await db.audit({ event: DELETED_EVENT, checkpointId: id, actorId: admin });
    return id;
  }

  async function sharedSnapshot(): Promise<{ snapshotId: string; a: string; b: string }> {
    counter += 1;
    const snapshotId = await db.snapshot(admin, invented(counter));
    return { snapshotId, a: await readyToPurge(snapshotId), b: await readyToPurge(snapshotId) };
  }

  /** The lock modes a backend holds on `master_snapshots`, granted, as the owner sees them. */
  async function snapshotLockModes(pid: number): Promise<string[]> {
    const rows = (await db.owner.query<{ mode: string }>("SELECT mode FROM pg_locks WHERE pid = $1 AND granted AND relation = 'public.master_snapshots'::regclass ORDER BY mode", [pid])).rows;
    return rows.map((row) => row.mode);
  }

  const pidOf = async (client: Client): Promise<number> => (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]?.pid ?? 0;

  describe.each([
    ['the first checkpoint, then the second', false],
    ['the second checkpoint, then the first', true],
  ])('two checkpoints that share one snapshot are purged at the same time: %s (k)', (_label, swapped) => {
    it('the second purge waits for the first\'s lock, then both rows and the snapshot are gone: no orphan, in this order', async () => {
      const { snapshotId, a, b } = await sharedSnapshot();
      const [p1, p2] = swapped ? [b, a] : [a, b];

      await first.query('BEGIN');
      await second.query('BEGIN');
      await first.query(PURGE, [p1]);
      // P1 holds the lock. The second purge is started and waits behind it. The queue wait kills a missing lock or a ROW EXCLUSIVE one; the lock-mode assertions kill SHARE (P1's own snapshot delete already holds ROW EXCLUSIVE, which conflicts with SHARE too).
      expect(await snapshotLockModes(await pidOf(first))).toContain('ShareRowExclusiveLock');
      const purge = second.query(PURGE, [p2]);
      await untilQueuedOnSnapshots(db);
      // P1 commits while P2 still holds its own delete of p2 uncommitted: P1's count sees p2 and keeps the snapshot. P2 then counts after the lock is granted, sees p1 gone, and removes it.
      await first.query('COMMIT');
      await purge;
      await second.query('COMMIT');

      expect(await exists('config_checkpoints', a)).toBe(false);
      expect(await exists('config_checkpoints', b)).toBe(false);
      expect(await exists('master_snapshots', snapshotId)).toBe(false);
    });
  });

  it('the purge holds SHARE ROW EXCLUSIVE on master_snapshots, and not SHARE, while it runs (QLT-02: a SHARE mutant fails here and in the queueing test above)', async () => {
    const { a, b, snapshotId } = await sharedSnapshot();
    await first.query('BEGIN');
    try {
      await first.query(PURGE, [a]);
      // The delete of the snapshot row takes ROW EXCLUSIVE too; what must not appear is the weaker SHARE, which does not conflict with itself.
      const modes = await snapshotLockModes(await pidOf(first));
      expect(modes).toContain('ShareRowExclusiveLock');
      expect(modes).not.toContain('ShareLock');
    } finally {
      await first.query('ROLLBACK');
    }
    // Nothing was written by the rolled back purge.
    expect(await exists('config_checkpoints', a)).toBe(true);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
    expect(await exists('config_checkpoints', b)).toBe(true);
  });

  it('a purge whose checkpoint row is held by another session gives up with 55P03 within about 200 ms, and the row and its snapshot are untouched ((e) and (f) at the database)', async () => {
    counter += 1;
    const snapshotId = await db.snapshot(admin, invented(counter));
    const id = await readyToPurge(snapshotId);

    await holder.query('BEGIN');
    await first.query('BEGIN');
    let refusal: Awaited<ReturnType<typeof refusalOf>>;
    let waited: number;
    try {
      await holder.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid FOR UPDATE', [id]);
      const started = Date.now();
      refusal = await refusalOf(() => first.query(PURGE, [id]));
      waited = Date.now() - started;
    } finally {
      await first.query('ROLLBACK');
      await holder.query('ROLLBACK');
    }

    expect(refusal.code).toBe(LOCK_NOT_AVAILABLE);
    expect(waited).toBeGreaterThanOrEqual(150);
    expect(waited).toBeLessThan(5_000);
    expect(await exists('config_checkpoints', id)).toBe(true);
    expect(await exists('master_snapshots', snapshotId)).toBe(true);
  });
});
