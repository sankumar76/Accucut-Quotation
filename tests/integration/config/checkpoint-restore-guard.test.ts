import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  type CheckpointGuardDatabase,
  HIDDEN_EVENT,
  INTEGRITY_VIOLATION,
  invented,
  openCheckpointGuardDatabase,
  refusalOf,
  RESTORED_EVENT,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), AC-C31-9 (ADR-022 Addendum 2 point 3; AC-CR3-28, AC-CR3-34; DL-957 C11): the restore, the reverse branch of the update guard. Split from `checkpoint-hide-guard.test.ts` to keep each file under the 400
 * lines of the coding standards (QLT-12). Real PostgreSQL in a throwaway database; every claim is made over the runtime role `accucut_app` and again over the owner, which the triggers bind and the grants do not. Every name
 * and value is invented.
 */

const HIDE = 'UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid';

describe('a hidden checkpoint is restored, and only as one paired row (AC-C31-9)', { timeout: 180_000 }, () => {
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
});
