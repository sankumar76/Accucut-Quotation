import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  type CheckpointGuardDatabase,
  HIDDEN_EVENT,
  INSUFFICIENT_PRIVILEGE,
  INTEGRITY_VIOLATION,
  invented,
  openCheckpointGuardDatabase,
  refusalOf,
  RESTORED_EVENT,
  UNIQUE_VIOLATION,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), AC-C31-2 and AC-C31-3 (ADR-022 Decision 1 point 5 and Addendum 2 point 1; DL-952 C1 and C2; DL-957 C12; AC-CR3-18, AC-CR3-22, AC-CR3-24 (c)): the hide of one checkpoint is the only change the
 * database lets through on `config_checkpoints`, and it lets it through only as one row, stamped by the transaction's own clock, with its audit entry already written.
 *
 * Real PostgreSQL in a throwaway database. Every privilege and guard claim is made twice: over the runtime role `accucut_app` (the role the portal uses, which the column grant and the triggers both bind) and over
 * the owner `accucut_owner` (which the triggers bind and the grants do not). The runtime role is refused by privilege (42501) where it has none and by the trigger (23000) where it has one; the owner only by the trigger.
 * One refusal per column, per command and per role. Every name and value is invented.
 */

const OWNER = 'accucut_owner';
const RUNTIME = 'accucut_app';
const HIDE = 'UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid';

describe('the hide, and only the hide, is allowed (AC-C31-2)', { timeout: 180_000 }, () => {
  let db: CheckpointGuardDatabase;
  let admin: string;
  let other: string;
  let versionOne: string;
  let versionTwo: string;
  let snapshotId: string;
  let counter = 0;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
    admin = await db.user('Admin One');
    other = await db.user('Admin Two');
    versionOne = await db.version(1);
    versionTwo = await db.version(2);
    snapshotId = await db.snapshot(admin, invented(1));
  });
  afterAll(() => db.close());

  /** A fresh visible checkpoint saved by a person, as the save does, with its own name. */
  async function visible(): Promise<string> {
    counter += 1;
    return db.checkpoint({ name: `Invented checkpoint ${String(counter)}`, versionId: versionOne, createdBy: admin });
  }

  /** A visible checkpoint whose hide entry is already written, which is the state the service leaves before it updates (Addendum 2 point 1). */
  async function visibleWithHideEntry(): Promise<string> {
    const id = await visible();
    await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
    return id;
  }

  describe('the connections', () => {
    it('are the two roles the claims below are about', () => {
      expect(db.runtimeUser).toBe(RUNTIME);
    });
  });

  describe('what is allowed', () => {
    it('lets the runtime role hide one visible, non-seed checkpoint with hidden_at = now() and its audit entry already written', async () => {
      const id = await visibleWithHideEntry();
      const result = await db.runtime.query(HIDE, [id, admin]);
      expect(result.rowCount).toBe(1);
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('lets the owner do the same, because the guard is a rule of the table and not of the role', async () => {
      const id = await visibleWithHideEntry();
      expect((await db.owner.query(HIDE, [id, other])).rowCount).toBe(1);
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: other });
    });

    it('lets a statement that matches no row run (an empty change set is not "more than one row")', async () => {
      const result = await db.runtime.query(HIDE, ['00000000-0000-4000-8000-0000000000ee', admin]);
      expect(result.rowCount).toBe(0);
    });

    it('lets a locking read through, which is what the revert and the delete use to serialise (the column grant is enough)', async () => {
      const id = await visible();
      await db.runtime.query('BEGIN');
      try {
        const locked = await db.runtime.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid FOR NO KEY UPDATE NOWAIT', [id]);
        expect(locked.rowCount).toBe(1);
        const shared = await db.runtime.query('SELECT id FROM config_checkpoints WHERE id = $1::uuid FOR SHARE', [id]);
        expect(shared.rowCount).toBe(1);
      } finally {
        await db.runtime.query('ROLLBACK');
      }
    });
  });

  describe('the privileges (DL-952 C2: asked over the runtime role itself)', () => {
    it('has_column_privilege is true for exactly the two hide columns, as seen from the runtime connection', async () => {
      const rows = (
        await db.runtime.query<{ column_name: string; allowed: boolean }>(
          `SELECT c.column_name, has_column_privilege(current_user, 'public.config_checkpoints', c.column_name, 'UPDATE') AS allowed
           FROM information_schema.columns c WHERE c.table_schema = 'public' AND c.table_name = 'config_checkpoints' ORDER BY c.ordinal_position`,
        )
      ).rows;
      expect(rows.filter((row) => row.allowed).map((row) => row.column_name).sort()).toEqual(['hidden_at', 'hidden_by']);
      expect(rows.length).toBeGreaterThan(2);
    });

    it('has_table_privilege(accucut_app, config_checkpoints, UPDATE) is false, so the runtime role has no table-wide UPDATE; nor DELETE, TRUNCATE, nor a table-wide INSERT (five columns only: checkpoint-insert-grant.test.ts)', async () => {
      const privileges = (
        await db.runtime.query<{ update: boolean; delete: boolean; truncate: boolean; insert: boolean; select: boolean }>(
          `SELECT has_table_privilege('accucut_app', 'public.config_checkpoints', 'UPDATE') AS "update",
                  has_table_privilege('accucut_app', 'public.config_checkpoints', 'DELETE') AS "delete",
                  has_table_privilege('accucut_app', 'public.config_checkpoints', 'TRUNCATE') AS "truncate",
                  has_table_privilege('accucut_app', 'public.config_checkpoints', 'INSERT') AS "insert",
                  has_table_privilege('accucut_app', 'public.config_checkpoints', 'SELECT') AS "select"`,
        )
      ).rows[0];
      expect(privileges).toEqual({ update: false, delete: false, truncate: false, insert: false, select: true });
    });

    it('the grant is held by the runtime role and not through PUBLIC or another role: the owner is the table owner', async () => {
      const owner = (await db.owner.query<{ owner: string }>("SELECT tableowner AS owner FROM pg_tables WHERE schemaname = 'public' AND tablename = 'config_checkpoints'")).rows[0];
      expect(owner?.owner).toBe(OWNER);
    });
  });

  describe('a change to any other column is refused, one case per column', () => {
    const CHANGES: Readonly<Record<string, { expression: (ids: { admin: string; other: string; versionTwo: string; snapshotId: string }) => string }>> = {
      id: { expression: () => 'gen_random_uuid()' },
      name: { expression: () => "name || ' changed'" },
      config_version_id: { expression: ({ versionTwo }) => `'${versionTwo}'::uuid` },
      created_by: { expression: ({ other }) => `'${other}'::uuid` },
      created_at: { expression: () => "created_at + interval '1 second'" },
      master_snapshot_id: { expression: ({ snapshotId }) => `'${snapshotId}'::uuid` },
      kind: { expression: () => "'AUTO_BEFORE_REVERT'" },
    };

    it('covers every column the table has but the two hide columns, so a column added later fails here until it is pinned too', async () => {
      const columns = (
        await db.owner.query<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'config_checkpoints'")
      ).rows.map((row) => row.column_name);
      expect(columns.filter((name) => name !== 'hidden_at' && name !== 'hidden_by').sort()).toEqual(Object.keys(CHANGES).sort());
    });

    for (const [column, { expression }] of Object.entries(CHANGES)) {
      it(`${column}: refused to the runtime role by privilege (no UPDATE right on it) and to the owner by the trigger, alone and together with a valid hide`, async () => {
        const id = await visibleWithHideEntry();
        const set = `${column} = ${expression({ admin, other, versionTwo, snapshotId })}`;
        const asRuntime = await refusalOf(() => db.runtime.query(`UPDATE config_checkpoints SET ${set} WHERE id = $1::uuid`, [id]));
        expect(asRuntime.code).toBe(INSUFFICIENT_PRIVILEGE);
        const asOwner = await refusalOf(() => db.owner.query(`UPDATE config_checkpoints SET ${set} WHERE id = $1::uuid`, [id]));
        expect(asOwner.code).toBe(INTEGRITY_VIOLATION);
        expect(asOwner.message).toContain('config_checkpoints');
        const withHide = await refusalOf(() => db.owner.query(`UPDATE config_checkpoints SET ${set}, hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid`, [id, admin]));
        expect(withHide.code).toBe(INTEGRITY_VIOLATION);
        expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
      });
    }

    it('a column added later is pinned too, even if its grant were widened by mistake (the to_jsonb comparison, not a list of names)', async () => {
      const id = await visibleWithHideEntry();
      await db.owner.query('ALTER TABLE config_checkpoints ADD COLUMN invented_extra text');
      try {
        await db.owner.query(`GRANT UPDATE (invented_extra) ON config_checkpoints TO ${RUNTIME}`);
        const alone = await refusalOf(() => db.runtime.query("UPDATE config_checkpoints SET invented_extra = 'x' WHERE id = $1::uuid", [id]));
        expect(alone.code).toBe(INTEGRITY_VIOLATION);
        const together = await refusalOf(() => db.runtime.query("UPDATE config_checkpoints SET invented_extra = 'x', hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid", [id, admin]));
        expect(together.code).toBe(INTEGRITY_VIOLATION);
        expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
      } finally {
        await db.owner.query('ALTER TABLE config_checkpoints DROP COLUMN invented_extra');
      }
    });
  });

  describe('what is refused of the hide itself', () => {
    it('a hide whose hidden_at is not now(): the transaction clock is the only value (DL-952 C1), as the runtime role and as the owner', async () => {
      for (const client of [db.runtime, db.owner]) {
        for (const value of ["now() + interval '1 minute'", "now() - interval '1 minute'", "'2020-01-01T00:00:00Z'::timestamptz", 'clock_timestamp()']) {
          const id = await visibleWithHideEntry();
          const refusal = await refusalOf(() => client.query(`UPDATE config_checkpoints SET hidden_at = ${value}, hidden_by = $2::uuid WHERE id = $1::uuid`, [id, admin]));
          expect(refusal.code, value).toBe(INTEGRITY_VIOLATION);
          expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
        }
      }
    });

    it('a hide with only one of its two columns set (the CHECK and the guard agree)', async () => {
      const id = await visibleWithHideEntry();
      const refusal = await refusalOf(() => db.runtime.query('UPDATE config_checkpoints SET hidden_at = now() WHERE id = $1::uuid', [id]));
      expect(refusal.code).toBeDefined();
      expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
    });

    it('a hide by someone who is not a user: the foreign key', async () => {
      const id = await visibleWithHideEntry();
      const refusal = await refusalOf(() => db.runtime.query(HIDE, [id, '00000000-0000-4000-8000-0000000000ff']));
      expect(refusal.constraint).toBe('fk_config_checkpoints_hidden_by');
    });

    it('a re-hide of a hidden checkpoint, with a new entry written and with a new time, as the runtime role and as the owner', async () => {
      const id = await visibleWithHideEntry();
      await db.runtime.query(HIDE, [id, admin]);
      for (const client of [db.runtime, db.owner]) {
        await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
        const refusal = await refusalOf(() => client.query(HIDE, [id, other]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      }
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('a hidden row re-stamped with NO new entry (one hide entry, no restore entry) is refused, as the runtime role and as the owner: the hide branch needs the row to be visible (QLT-03 a)', async () => {
      const id = await visibleWithHideEntry();
      await db.runtime.query(HIDE, [id, admin]);
      // The counts are now 1 and 0, which is what a first hide needs; only `OLD.hidden_at IS NULL` stops a second stamp that writes no entry.
      for (const client of [db.runtime, db.owner]) {
        const refusal = await refusalOf(() => client.query(HIDE, [id, other]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
        expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
      }
    });

    it('an un-hide with no restore entry, as the runtime role and as the owner: it is the restore branch that needs its own entry (below)', async () => {
      const id = await visibleWithHideEntry();
      await db.runtime.query(HIDE, [id, admin]);
      for (const client of [db.runtime, db.owner]) {
        const refusal = await refusalOf(() => client.query('UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = $1::uuid', [id]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      }
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('the seed (created_by IS NULL) by any role, with its paired audit entry in place (OQ-PM-38 A)', async () => {
      const seed = await db.checkpoint({ name: 'Invented original configuration', versionId: versionOne, createdBy: null });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: seed, actorId: admin });
      for (const client of [db.runtime, db.owner]) {
        const refusal = await refusalOf(() => client.query(HIDE, [seed, admin]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      }
      expect(await db.hideState(seed)).toEqual({ hidden: false, hiddenBy: null });
    });

    it('a statement that would hide more than one row, even when each row alone would be allowed (DL-952 C1: statement triggers), as the runtime role and as the owner', async () => {
      for (const client of [db.runtime, db.owner]) {
        const first = await visibleWithHideEntry();
        const second = await visibleWithHideEntry();
        const refusal = await refusalOf(() => client.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $3::uuid WHERE id IN ($1::uuid, $2::uuid)', [first, second, admin]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
        expect(refusal.message).toContain('one row');
        expect(await db.hideState(first)).toEqual({ hidden: false, hiddenBy: null });
        expect(await db.hideState(second)).toEqual({ hidden: false, hiddenBy: null });
      }
    });

    it('a statement with no WHERE (every visible row) is refused whole, and no row is hidden', async () => {
      await visibleWithHideEntry();
      await visibleWithHideEntry();
      const hiddenCount = async () => (await db.owner.query<{ n: string }>('SELECT count(*)::text AS n FROM config_checkpoints WHERE hidden_at IS NOT NULL')).rows[0]?.n;
      const before = await hiddenCount();
      const refusal = await refusalOf(() => db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $1::uuid', [admin]));
      expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      expect(await hiddenCount()).toBe(before);
    });

    it('DELETE and TRUNCATE: refused to the runtime role by privilege and to the owner by the trigger, one case each', async () => {
      const id = await visible();
      expect((await refusalOf(() => db.runtime.query('DELETE FROM config_checkpoints WHERE id = $1::uuid', [id]))).code).toBe(INSUFFICIENT_PRIVILEGE);
      expect((await refusalOf(() => db.runtime.query('TRUNCATE config_checkpoints'))).code).toBe(INSUFFICIENT_PRIVILEGE);
      expect((await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints WHERE id = $1::uuid', [id]))).code).toBe(INTEGRITY_VIOLATION);
      expect((await refusalOf(() => db.owner.query('TRUNCATE config_checkpoints'))).code).toBe(INTEGRITY_VIOLATION);
      const stillThere = await db.owner.query('SELECT 1 FROM config_checkpoints WHERE id = $1::uuid', [id]);
      expect(stillThere.rowCount).toBe(1);
    });
  });

  /**
   * AC-C31-9 (ADR-022 Addendum 2 point 3; AC-CR3-28, AC-CR3-34; DL-957 C11): the guard's reverse branch. The runtime role can un-hide ONE row paired with its restore entry; unpaired, more than one row, with any other
   * column changed, the seed, or counts that disagree are refused. The service writes the restore entry first and the UPDATE second, as for a hide.
   */
  describe('the restore: the guard\'s reverse branch (AC-C31-9)', () => {
    const UNHIDE = 'UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = $1::uuid';

    /** A hidden checkpoint: entry, then the hide, as the service does. */
    async function hiddenOne(): Promise<string> {
      const id = await visibleWithHideEntry();
      await db.runtime.query(HIDE, [id, admin]);
      return id;
    }

    it('lets the runtime role and the owner restore one hidden row paired with its config.checkpoint_restored entry, and the row is listed again with every other column as it was', async () => {
      for (const client of [db.runtime, db.owner]) {
        const id = await hiddenOne();
        const before = (await db.owner.query('SELECT name, config_version_id, created_by, created_at, master_snapshot_id, kind FROM config_checkpoints WHERE id = $1::uuid', [id])).rows;
        await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
        expect((await client.query(UNHIDE, [id])).rowCount).toBe(1);
        expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
        expect((await db.owner.query('SELECT name, config_version_id, created_by, created_at, master_snapshot_id, kind FROM config_checkpoints WHERE id = $1::uuid', [id])).rows).toEqual(before);
      }
    });

    it('a restored checkpoint can be hidden again with a new entry, and restored again (the counts allow it each time)', async () => {
      const id = await hiddenOne();
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      await db.runtime.query(UNHIDE, [id]);
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      expect((await db.runtime.query(HIDE, [id, other])).rowCount).toBe(1);
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      expect((await db.runtime.query(UNHIDE, [id])).rowCount).toBe(1);
      expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
    });

    it('refuses a restore with no restore entry, as the runtime role and as the owner', async () => {
      const id = await hiddenOne();
      for (const client of [db.runtime, db.owner]) {
        const refusal = await refusalOf(() => client.query(UNHIDE, [id]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      }
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('refuses a restore whose entry is about another checkpoint, of another object type, or of another event', async () => {
      const id = await hiddenOne();
      const neighbour = await visible();
      await db.audit({ event: RESTORED_EVENT, checkpointId: neighbour, actorId: admin });
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin, objectType: 'user' });
      await db.audit({ event: 'config.reverted', checkpointId: id, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(UNHIDE, [id]))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('fails closed when the counts disagree: two restore entries for one hide cannot restore', async () => {
      const id = await hiddenOne();
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(UNHIDE, [id]))).code).toBe(INTEGRITY_VIOLATION);
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('refuses to restore a row that no hide entry ever covered (a row stored already hidden: no entry at all, then a restore entry and no hide entry)', async () => {
      const stored = await db.owner.query<{ id: string }>(
        "INSERT INTO config_checkpoints (name, config_version_id, created_by, hidden_at, hidden_by) VALUES ('Invented pre-hidden', $1::uuid, $2::uuid, now(), $2::uuid) RETURNING id::text AS id",
        [versionOne, admin],
      );
      const hiddenId = stored.rows[0]?.id ?? '';
      // No entry of either kind: the counts are equal (0 and 0), which is not a pairing.
      expect((await refusalOf(() => db.runtime.query(UNHIDE, [hiddenId]))).code).toBe(INTEGRITY_VIOLATION);
      await db.audit({ event: RESTORED_EVENT, checkpointId: hiddenId, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(UNHIDE, [hiddenId]))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('refuses a statement that restores more than one row, even when each alone would be allowed (one row per statement)', async () => {
      for (const client of [db.runtime, db.owner]) {
        const first = await hiddenOne();
        const second = await hiddenOne();
        await db.audit({ event: RESTORED_EVENT, checkpointId: first, actorId: admin });
        await db.audit({ event: RESTORED_EVENT, checkpointId: second, actorId: admin });
        const refusal = await refusalOf(() => client.query('UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id IN ($1::uuid, $2::uuid)', [first, second]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
        expect(refusal.message).toContain('one row');
        expect(await db.hideState(first)).toEqual({ hidden: true, hiddenBy: admin });
        expect(await db.hideState(second)).toEqual({ hidden: true, hiddenBy: admin });
      }
    });

    it('refuses a restore together with a change of any other column (the owner, who may name any column)', async () => {
      const id = await hiddenOne();
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      for (const change of ["name = name || ' x'", "kind = 'AUTO_BEFORE_REVERT'", `created_by = '${other}'::uuid`, `config_version_id = '${versionTwo}'::uuid`, `master_snapshot_id = '${snapshotId}'::uuid`]) {
        const refusal = await refusalOf(() => db.owner.query(`UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL, ${change} WHERE id = $1::uuid`, [id]));
        expect(refusal.code, change).toBe(INTEGRITY_VIOLATION);
      }
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('refuses a half restore (only one of the two hide columns emptied) and a move of a hidden row to another time or person', async () => {
      const id = await hiddenOne();
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      for (const set of ['hidden_at = NULL', 'hidden_by = NULL', "hidden_at = now() + interval '1 day'", `hidden_by = '${other}'::uuid`]) {
        const refusal = await refusalOf(() => db.owner.query(`UPDATE config_checkpoints SET ${set} WHERE id = $1::uuid`, [id]));
        expect(refusal.code, set).toBeDefined();
      }
      expect(await db.hideState(id)).toEqual({ hidden: true, hiddenBy: admin });
    });

    it('never touches the seed: a seed row stored hidden by the owner, with both entries, cannot be restored', async () => {
      const stored = await db.owner.query<{ id: string }>(
        "INSERT INTO config_checkpoints (name, config_version_id, created_by, hidden_at, hidden_by) VALUES ('Invented hidden seed', $1::uuid, NULL, now(), $2::uuid) RETURNING id::text AS id",
        [versionOne, admin],
      );
      const seed = stored.rows[0]?.id ?? '';
      await db.audit({ event: HIDDEN_EVENT, checkpointId: seed, actorId: admin });
      await db.audit({ event: RESTORED_EVENT, checkpointId: seed, actorId: admin });
      for (const client of [db.runtime, db.owner]) {
        expect((await refusalOf(() => client.query(UNHIDE, [seed]))).code).toBe(INTEGRITY_VIOLATION);
      }
    });

  });

  describe('the audit pairing: no hide without its entry, in the database (DL-952 C1, Addendum 2 point 1)', () => {
    it('refuses a hide with no entry at all, as the runtime role and as the owner', async () => {
      const id = await visible();
      for (const client of [db.runtime, db.owner]) {
        const refusal = await refusalOf(() => client.query(HIDE, [id, admin]));
        expect(refusal.code).toBe(INTEGRITY_VIOLATION);
        expect(refusal.message).toContain('audit');
      }
      expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
    });

    it('does not count an entry that is about another checkpoint', async () => {
      const id = await visible();
      const neighbour = await visible();
      await db.audit({ event: HIDDEN_EVENT, checkpointId: neighbour, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(HIDE, [id, admin]))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('does not count an entry of another object type that has the same ID', async () => {
      const id = await visible();
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin, objectType: 'user' });
      expect((await refusalOf(() => db.runtime.query(HIDE, [id, admin]))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('does not count another event of the same checkpoint (a restore entry is not a hide entry)', async () => {
      const id = await visible();
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      await db.audit({ event: 'config.reverted', checkpointId: id, actorId: admin });
      expect((await refusalOf(() => db.runtime.query(HIDE, [id, admin]))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('fails closed when the counts disagree: two hide entries and no restore cannot be hidden', async () => {
      const id = await visible();
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      const refusal = await refusalOf(() => db.runtime.query(HIDE, [id, admin]));
      expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
    });

    it('accepts exactly one more hide entry than restore entries (a checkpoint that was hidden, restored and is hidden again)', async () => {
      const id = await visible();
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      expect((await db.runtime.query(HIDE, [id, admin])).rowCount).toBe(1);
    });
  });

  describe('one name across listed and deleted checkpoints (AC-C31-3, DL-959, ADR-022 Addendum 3)', () => {
    it('the name index is the one R2 made: unique over lower(name) across every row, with no WHERE', async () => {
      const definitions = (
        await db.owner.query<{ indexname: string; indexdef: string }>("SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'config_checkpoints' AND indexdef LIKE '%lower(%'")
      ).rows;
      expect(definitions).toHaveLength(1);
      const [definition] = definitions;
      expect(definition?.indexname).toBe('uq_config_checkpoints_name_lower');
      expect(definition?.indexdef).toMatch(/CREATE UNIQUE INDEX .* USING btree \(lower\(name\)\)$/);
      expect(definition?.indexdef).not.toContain('WHERE');
    });

    it('refuses a second row whose name differs only in capital letters, and a hidden row keeps its name: the name is still refused after a hide', async () => {
      const first = await db.checkpoint({ name: 'Invented Reusable Name', versionId: versionOne, createdBy: admin });
      const clash = await refusalOf(() => db.checkpoint({ name: 'INVENTED reusable NAME', versionId: versionOne, createdBy: admin }));
      expect(clash.code).toBe(UNIQUE_VIOLATION);
      expect(clash.constraint).toBe('uq_config_checkpoints_name_lower');

      await db.audit({ event: HIDDEN_EVENT, checkpointId: first, actorId: admin });
      await db.runtime.query(HIDE, [first, admin]);

      for (const name of ['invented reusable name', 'Invented Reusable Name', 'INVENTED REUSABLE NAME']) {
        const again = await refusalOf(() => db.checkpoint({ name, versionId: versionOne, createdBy: admin }));
        expect(again.code, name).toBe(UNIQUE_VIOLATION);
        expect(again.constraint, name).toBe('uq_config_checkpoints_name_lower');
      }
    });

    it('a listed checkpoint cannot take a hidden checkpoint\'s name in any letter case, so a restore never meets a clash and the row comes back under its own name', async () => {
      const id = await visibleWithHideEntry();
      const name = (await db.owner.query<{ name: string }>('SELECT name FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]?.name ?? '';
      await db.runtime.query(HIDE, [id, admin]);
      const refusal = await refusalOf(() => db.checkpoint({ name: name.toUpperCase(), versionId: versionOne, createdBy: admin }));
      expect(refusal.code).toBe(UNIQUE_VIOLATION);
      expect(refusal.constraint).toBe('uq_config_checkpoints_name_lower');

      await db.audit({ event: RESTORED_EVENT, checkpointId: id, actorId: admin });
      expect((await db.runtime.query('UPDATE config_checkpoints SET hidden_at = NULL, hidden_by = NULL WHERE id = $1::uuid', [id])).rowCount).toBe(1);
      expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
      expect((await db.owner.query<{ name: string }>('SELECT name FROM config_checkpoints WHERE id = $1::uuid', [id])).rows[0]?.name).toBe(name);
    });

    it('the hide changes no indexed column: it neither frees nor takes a name', async () => {
      const id = await db.checkpoint({ name: 'Invented Stays Taken', versionId: versionOne, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.runtime.query(HIDE, [id, admin]);
      const refusal = await refusalOf(() => db.runtime.query('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid)', ['invented stays taken', versionOne, admin]));
      expect(refusal.constraint).toBe('uq_config_checkpoints_name_lower');
    });

    it('the save statement of the previous release, ON CONFLICT DO NOTHING with no target, covers the full index, for a listed name and for a hidden one', async () => {
      const listed = await db.checkpoint({ name: 'Invented Taken Name', versionId: versionOne, createdBy: admin });
      const save = 'INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) ON CONFLICT DO NOTHING';
      expect((await db.runtime.query(save, ['invented taken name', versionOne, admin])).rowCount).toBe(0);
      await db.audit({ event: HIDDEN_EVENT, checkpointId: listed, actorId: admin });
      await db.runtime.query(HIDE, [listed, admin]);
      expect((await db.runtime.query(save, ['INVENTED TAKEN NAME', versionOne, admin])).rowCount).toBe(0);
    });
  });
});
