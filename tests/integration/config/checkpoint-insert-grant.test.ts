import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  type CheckpointGuardDatabase,
  HIDDEN_EVENT,
  INSUFFICIENT_PRIVILEGE,
  openCheckpointGuardDatabase,
  refusalOf,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), QLT-01 of the review of PR #1200 (ADR-022 Addendum 3 point 6; Addendum 2 point 1): the runtime role may INSERT a checkpoint through five named columns and no others, so it cannot store a row that
 * is already hidden (with any `hidden_at`, and no `config.checkpoint_hidden` entry), cannot choose a checkpoint's ID, and cannot choose its saved time. Every claim is asked over the runtime connection (`accucut_app`);
 * the owner keeps the table-wide right. The previous release's own save and seed statements name three of the five columns and must keep working (the image rollback). Every name is invented.
 */

const GRANTED = ['name', 'config_version_id', 'created_by', 'master_snapshot_id', 'kind'];
const NOT_GRANTED = ['id', 'created_at', 'hidden_at', 'hidden_by'];

describe('the runtime role inserts a checkpoint through five columns only (QLT-01)', { timeout: 180_000 }, () => {
  let db: CheckpointGuardDatabase;
  let admin: string;
  let version: string;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
    admin = await db.user('Insert Admin');
    version = await db.version(1);
  });
  afterAll(() => db.close());

  const privilege = async (column: string): Promise<boolean> =>
    (await db.runtime.query<{ allowed: boolean }>("SELECT has_column_privilege(current_user, 'public.config_checkpoints', $1, 'INSERT') AS allowed", [column])).rows[0]?.allowed ?? false;

  it('holds INSERT on the five columns a save names and on no other, and no table-wide INSERT, as the runtime role sees it itself', async () => {
    expect(db.runtimeUser).toBe('accucut_app');
    for (const column of GRANTED) expect(await privilege(column), column).toBe(true);
    for (const column of NOT_GRANTED) expect(await privilege(column), column).toBe(false);
    const table = (await db.runtime.query<{ allowed: boolean }>("SELECT has_table_privilege(current_user, 'public.config_checkpoints', 'INSERT') AS allowed")).rows[0];
    expect(table?.allowed).toBe(false);
  });

  it('refuses, by privilege, an INSERT that names hidden_at or hidden_by, alone or together: no row is stored already hidden', async () => {
    const before = (await db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM config_checkpoints')).rows[0]?.n;
    for (const columns of [['hidden_at'], ['hidden_by'], ['hidden_at', 'hidden_by']]) {
      const values = columns.map((column) => (column === 'hidden_at' ? "'2020-01-01T00:00:00Z'::timestamptz" : `'${admin}'::uuid`));
      const refusal = await refusalOf(() =>
        db.runtime.query(`INSERT INTO config_checkpoints (name, config_version_id, created_by, ${columns.join(', ')}) VALUES ('Invented back-dated ${columns.join('-')}', $1::uuid, $2::uuid, ${values.join(', ')})`, [version, admin]),
      );
      expect(refusal.code, columns.join(',')).toBe(INSUFFICIENT_PRIVILEGE);
    }
    expect((await db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM config_checkpoints')).rows[0]?.n).toBe(before);
  });

  it('refuses, by privilege, an INSERT that names the ID or the saved time: the runtime role cannot choose either', async () => {
    for (const [column, value] of [
      ['id', "'00000000-0000-4000-8000-00000000abcd'::uuid"],
      ['created_at', "'2020-01-01T00:00:00Z'::timestamptz"],
    ] as const) {
      const refusal = await refusalOf(() => db.runtime.query(`INSERT INTO config_checkpoints (name, config_version_id, created_by, ${column}) VALUES ('Invented chosen ${column}', $1::uuid, $2::uuid, ${value})`, [version, admin]));
      expect(refusal.code, column).toBe(INSUFFICIENT_PRIVILEGE);
    }
  });

  it('still stores a checkpoint through the five named columns, a hidden one only by the guarded path (an entry, then the UPDATE), and the owner keeps the table-wide INSERT', async () => {
    const id = await db.checkpoint({ name: 'Invented five columns', versionId: version, createdBy: admin, kind: 'AUTO_BEFORE_REVERT' });
    expect(await db.hideState(id)).toEqual({ hidden: false, hiddenBy: null });
    await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
    expect((await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin])).rowCount).toBe(1);
    const stored = await db.owner.query("INSERT INTO config_checkpoints (name, config_version_id, created_by, hidden_at, hidden_by) VALUES ('Invented owner pre-hidden', $1::uuid, $2::uuid, now(), $2::uuid) RETURNING id", [version, admin]);
    expect(stored.rowCount).toBe(1);
  });

  it('keeps the previous release working: its save (ON CONFLICT DO NOTHING, RETURNING the row) and its seed, both as the runtime role, name only name, config_version_id and created_by', async () => {
    const saved = await db.runtime.query(
      `WITH latest AS (SELECT id, number FROM config_versions ORDER BY number DESC LIMIT 1),
       inserted AS (
         INSERT INTO config_checkpoints (name, config_version_id, created_by)
         SELECT $1::text, latest.id, $2::uuid FROM latest
         ON CONFLICT DO NOTHING
         RETURNING id, name, config_version_id, created_by, created_at
       )
       SELECT inserted.id::text AS "id", inserted.name AS "name", inserted.created_at AS "createdAt", latest.number AS "versionNumber" FROM inserted CROSS JOIN latest`,
      ['Invented R2 save', admin],
    );
    expect(saved.rows).toHaveLength(1);
    const seed = await db.runtime.query('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1::text, $2::uuid, NULL) RETURNING kind, master_snapshot_id', ['Invented R2 seed', version]);
    expect(seed.rows).toEqual([{ kind: 'MANUAL', master_snapshot_id: null }]);
  });
});
