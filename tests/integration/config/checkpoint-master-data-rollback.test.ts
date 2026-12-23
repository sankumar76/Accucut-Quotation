import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { readMigrationScript } from '../../support/scratch-database';
import {
  type CheckpointGuardDatabase,
  DELETED_EVENT,
  HIDDEN_EVENT,
  INTEGRITY_VIOLATION,
  openCheckpointGuardDatabase,
  refusalOf,
  UNIQUE_VIOLATION,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), AC-C31-7: the two rollbacks of the one migration, on an invented copy. Split from `checkpoint-master-data-migration.test.ts` (which holds the shape, the tables and the old rows) to keep each file
 * under the 400 lines of the coding standards. The schema rollback is run exactly as the migration header writes it. Real PostgreSQL in a throwaway database; every value is invented.
 */

const FOLDER = '20261223100000_checkpoint_master_data';

/** The SQL of the file without its comments, as one text. */
function statements(): string {
  return readMigrationScript(FOLDER).replace(/--.*$/gm, '');
}

/**
 * AC-C31-7 (R-C3-9, R-C3-10, RISK-064 and RISK-065; ADR-022 Decision 1 point 8; DL-952 C4, the proof part): the two ways back, run on an invented copy.
 */
describe('the rollbacks (AC-C31-7)', { timeout: 240_000 }, () => {
  /** The statements of the schema rollback, from the migration's own header: the lines between the two markers, without their comment dash. */
  function rollbackStatements(): string[] {
    const lines = readMigrationScript(FOLDER).split(/\r?\n/);
    const start = lines.findIndex((line) => line.includes('SCHEMA ROLLBACK SQL BEGIN'));
    const end = lines.findIndex((line) => line.includes('SCHEMA ROLLBACK SQL END'));
    if (start < 0 || end < start) throw new Error('The migration header holds no schema rollback block.');
    return lines
      .slice(start + 1, end)
      .map((line) => line.replace(/^--\s{0,3}/, ''))
      .join('\n')
      .split(/;\s*(?:\n|$)/)
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '' && !/_prisma_migrations/.test(statement));
  }

  /** Runs the block exactly as the header writes it: its own BEGIN, its own lock_timeout, its own COMMIT (QLT-06). */
  async function runRollback(db: CheckpointGuardDatabase): Promise<void> {
    await db.owner.query(rollbackStatements().map((statement) => `${statement};`).join('\n'));
  }

  it('the header holds a schema rollback block that the file itself does not run', () => {
    expect(rollbackStatements().length).toBeGreaterThan(5);
    expect(statements()).not.toContain('SCHEMA ROLLBACK');
  });

  it('the block is one wrapped unit with the ADR-025 line: it starts BEGIN then SET LOCAL lock_timeout = 5 s, ends COMMIT, and restores the table INSERT grant before it drops the columns (QLT-06, QLT-01)', () => {
    const block = rollbackStatements();
    expect(block[0]).toBe('BEGIN');
    expect(block[1]).toBe("SET LOCAL lock_timeout = '5s'");
    expect(block.at(-1)).toBe('COMMIT');
    const grant = block.indexOf('GRANT INSERT ON "config_checkpoints" TO "accucut_app"');
    const drop = block.findIndex((statement) => statement.startsWith('ALTER TABLE "config_checkpoints" DROP COLUMN'));
    expect(grant).toBeGreaterThan(1);
    expect(drop).toBeGreaterThan(grant);
    expect(block.join(';')).not.toContain('uq_config_checkpoints');
  });

  describe('image rollback: the previous release keeps working against the migrated schema, with no schema change (a)', () => {
    let db: CheckpointGuardDatabase;
    let admin: string;
    let version: string;

    beforeAll(async () => {
      db = await openCheckpointGuardDatabase();
      admin = await db.user('Image Admin');
      version = await db.version(1);
    });
    afterAll(() => db.close());

    it('R2 saves a checkpoint with its own statement (ON CONFLICT DO NOTHING, no new column named) and lists it with its own query', async () => {
      const saved = await db.runtime.query(
        `WITH latest AS (SELECT id, number FROM config_versions ORDER BY number DESC LIMIT 1),
         inserted AS (
           INSERT INTO config_checkpoints (name, config_version_id, created_by)
           SELECT $1::text, latest.id, $2::uuid FROM latest
           ON CONFLICT DO NOTHING
           RETURNING id, name, config_version_id, created_by, created_at
         )
         SELECT inserted.id::text AS "id", inserted.name AS "name", latest.number AS "versionNumber" FROM inserted CROSS JOIN latest`,
        ['Invented R2 save', admin],
      );
      expect(saved.rows).toHaveLength(1);
      const listed = await db.runtime.query('SELECT c.id::text AS id, c.name, c.config_version_id::text AS version_id, c.created_at, v.number FROM config_checkpoints c JOIN config_versions v ON v.id = c.config_version_id ORDER BY c.created_at DESC, c.id DESC');
      expect(listed.rows.map((row: { name: string }) => row.name)).toContain('Invented R2 save');
      const name = await db.runtime.query('SELECT name FROM config_checkpoints WHERE config_version_id = $1::uuid ORDER BY created_at DESC, id DESC LIMIT 1', [version]);
      expect(name.rows).toHaveLength(1);
    });

    it('R2 stores its seed (version 1 and its checkpoint) with the statements it already had', async () => {
      const seed = await db.owner.query("INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ('Invented seed', $1::uuid, NULL) RETURNING kind, master_snapshot_id", [version]);
      expect(seed.rows).toEqual([{ kind: 'MANUAL', master_snapshot_id: null }]);
    });

    it('a hidden checkpoint is listed again by R2 (it ignores the column), which the release notes say (ADR-022 Decision 1 point 8)', async () => {
      const id = await db.checkpoint({ name: 'Invented hidden for R2', versionId: version, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin]);
      const listed = await db.runtime.query('SELECT name FROM config_checkpoints c JOIN config_versions v ON v.id = c.config_version_id');
      expect(listed.rows.map((row: { name: string }) => row.name)).toContain('Invented hidden for R2');
    });
  });

  describe('schema rollback with hidden rows works, and puts back the old table (b)', () => {
    let db: CheckpointGuardDatabase;

    beforeAll(async () => {
      db = await openCheckpointGuardDatabase();
      const admin = await db.user('Schema Admin');
      const version = await db.version(1);
      const id = await db.checkpoint({ name: 'Invented kept name', versionId: version, createdBy: admin });
      await db.checkpoint({ name: 'Invented other name', versionId: version, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin]);
      await runRollback(db);
    });
    afterAll(() => db.close());

    it('drops the four columns, the table and the new functions, and keeps every checkpoint row', async () => {
      const columns = (await db.owner.query<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'config_checkpoints'")).rows.map((row) => row.column_name);
      expect(columns.sort()).toEqual(['config_version_id', 'created_at', 'created_by', 'id', 'name']);
      expect((await db.owner.query("SELECT to_regclass('public.master_snapshots') AS present")).rows).toEqual([{ present: null }]);
      const functions = (await db.owner.query<{ proname: string }>("SELECT proname FROM pg_proc WHERE proname IN ('config_checkpoints_guard_delete', 'config_checkpoints_guard_update', 'one_row_per_statement', 'purge_hidden_checkpoint')")).rows;
      expect(functions).toEqual([]);
      expect((await db.owner.query('SELECT count(*)::int AS n FROM config_checkpoints')).rows).toEqual([{ n: 2 }]);
    });

    it('keeps the full unique index on lower(name) under its old name (the rollback never touches it), and puts back the old row trigger, which refuses every UPDATE and DELETE again', async () => {
      const indexes = (await db.owner.query<{ indexname: string; indexdef: string }>("SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'config_checkpoints' AND indexdef LIKE '%lower(%'")).rows;
      expect(indexes).toHaveLength(1);
      expect(indexes[0]?.indexname).toBe('uq_config_checkpoints_name_lower');
      expect(indexes[0]?.indexdef).not.toContain('WHERE');
      const triggers = (await db.owner.query<{ tgname: string }>("SELECT tgname FROM pg_trigger WHERE tgrelid = 'public.config_checkpoints'::regclass AND NOT tgisinternal ORDER BY tgname")).rows.map((row) => row.tgname);
      expect(triggers).toEqual(['trg_config_checkpoints_forbid_change', 'trg_config_checkpoints_forbid_truncate']);
      expect((await refusalOf(() => db.owner.query("UPDATE config_checkpoints SET name = 'x'"))).code).toBe(INTEGRITY_VIOLATION);
      expect((await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints'))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('takes the runtime role back to SELECT and INSERT on the table, as it was (the migration had narrowed INSERT to five columns)', async () => {
      const privileges = (
        await db.runtime.query<Record<string, boolean>>(
          `SELECT has_table_privilege(current_user, 'public.config_checkpoints', 'SELECT') AS "select", has_table_privilege(current_user, 'public.config_checkpoints', 'INSERT') AS "insert",
                  has_table_privilege(current_user, 'public.config_checkpoints', 'UPDATE') AS "update", has_column_privilege(current_user, 'public.config_checkpoints', 'name', 'UPDATE') AS "update_name"`,
        )
      ).rows[0];
      expect(privileges).toEqual({ select: true, insert: true, update: false, update_name: false });
    });
  });

  describe('a hidden checkpoint\'s name cannot be reused, and the schema rollback succeeds with hidden rows and after a purged name is saved again (c)', () => {
    let db: CheckpointGuardDatabase;
    let admin: string;
    let version: string;
    let purgedId: string;
    let hiddenId: string;
    let purgedNameSavedAgain: string;

    beforeAll(async () => {
      db = await openCheckpointGuardDatabase();
      admin = await db.user('Reuse Admin');
      version = await db.version(1);
      hiddenId = await db.checkpoint({ name: 'Invented hidden name', versionId: version, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: hiddenId, actorId: admin });
      await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [hiddenId, admin]);
      purgedId = await db.checkpoint({ name: 'Invented purged name', versionId: version, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: purgedId, actorId: admin });
      await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [purgedId, admin]);
      // The purge and the new save are set-up, not a test, so every test below means the same alone (`-t`) as in order.
      await db.audit({ event: DELETED_EVENT, checkpointId: purgedId, actorId: admin });
      await db.runtime.query('SELECT public.purge_hidden_checkpoint($1::uuid)', [purgedId]);
      purgedNameSavedAgain = await db.checkpoint({ name: 'invented PURGED name', versionId: version, createdBy: admin });
    });
    afterAll(() => db.close());

    it('a hidden name is refused again in any letter case: the rollback never meets two rows with one name', async () => {
      for (const name of ['Invented hidden name', 'INVENTED HIDDEN NAME']) {
        const refusal = await refusalOf(() => db.checkpoint({ name, versionId: version, createdBy: admin }));
        expect(refusal.code, name).toBe(UNIQUE_VIOLATION);
        expect(refusal.constraint, name).toBe('uq_config_checkpoints_name_lower');
      }
    });

    it('a purged checkpoint\'s name was free again: its new row is a different checkpoint, and the purged row is gone', async () => {
      expect(purgedNameSavedAgain).not.toBe(purgedId);
      expect((await db.owner.query('SELECT 1 FROM config_checkpoints WHERE id = $1::uuid', [purgedId])).rowCount).toBe(0);
    });

    it('the schema rollback, run as written, succeeds: the hidden row is listed again, the purged name\'s new row stays, and the full index is still there', async () => {
      await runRollback(db);
      const names = (await db.owner.query<{ name: string }>('SELECT name FROM config_checkpoints ORDER BY name')).rows.map((row) => row.name);
      expect(names).toEqual(['Invented hidden name', 'invented PURGED name']);
      const columns = (await db.owner.query<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'config_checkpoints' AND column_name = 'hidden_at'")).rows;
      expect(columns).toEqual([]);
      const indexes = (await db.owner.query<{ indexname: string }>("SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'config_checkpoints' AND indexdef LIKE '%lower(%'")).rows;
      expect(indexes).toEqual([{ indexname: 'uq_config_checkpoints_name_lower' }]);
    });

    it('the runtime role saves again after the rollback, with the statement of the previous release (the table INSERT grant is back)', async () => {
      const saved = await db.runtime.query('INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ($1, $2::uuid, $3::uuid) RETURNING id', ['Invented after rollback', version, admin]);
      expect(saved.rowCount).toBe(1);
    });
  });
});
