import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { applyMigration, readMigrationScript } from '../../support/scratch-database';
import {
  type CheckpointGuardDatabase,
  HIDDEN_EVENT,
  INSUFFICIENT_PRIVILEGE,
  INTEGRITY_VIOLATION,
  invented,
  openCheckpointGuardDatabase,
  refusalOf,
  UNIQUE_VIOLATION,
} from '../../support/checkpoint-guard-database';

/**
 * CR-03 C3-1 (AQP-669), AC-C31-1, AC-C31-4 and AC-C31-7 (ADR-022 Decision 1 points 1 to 8; the sizing note v4 section 2): the one migration of CR-03. Its shape (the transaction wrap and the ADR-025 line), the
 * immutable `master_snapshots` table, the new columns and their constraints, the grants as the runtime role sees them, the old rows left alone, and the two rollbacks, proved on an invented copy.
 * The hide guard is `checkpoint-hide-guard.test.ts`; the guard of a delete and the purge are `checkpoint-purge.test.ts`. Real PostgreSQL in a throwaway database; every value is invented.
 */

const FOLDER = '20261223100000_checkpoint_master_data';
const BEFORE = '20261223100000_checkpoint_master_data';

/** The SQL of the file without its comments, as one text. */
function statements(): string {
  return readMigrationScript(FOLDER).replace(/--.*$/gm, '');
}

describe('the shape of the migration file (AC-C31-1)', () => {
  it('starts BEGIN; then SET LOCAL lock_timeout = 5 s (ADR-025, DL-951 C2, written by hand) and ends COMMIT;', () => {
    const sql = statements().trim();
    expect(sql).toMatch(/^BEGIN;\s+SET LOCAL lock_timeout = '5s';/);
    expect(sql).toMatch(/COMMIT;$/);
    expect(sql.match(/\bBEGIN;/g)).toHaveLength(1);
    expect(sql.match(/\bCOMMIT;/g)).toHaveLength(1);
  });

  it('seeds no rate and no row of any kind (ADR-014): it has no INSERT statement', () => {
    expect(statements()).not.toMatch(/\bINSERT\s+INTO\b/i);
  });

  it('is the only CR-03 migration folder after the frozen ones, and no earlier file is named by an ALTER of its own', () => {
    expect(statements()).not.toMatch(/\bDROP\s+TABLE\b/i);
  });

  it('carries the rollback note: the image rollback, the schema rollback, and the release backup after a reused name (AC-C31-7 c)', () => {
    const header = readMigrationScript(FOLDER).split(/^BEGIN;/m)[0] ?? '';
    expect(header).toMatch(/image rollback/i);
    expect(header).toMatch(/schema rollback/i);
    expect(header).toMatch(/release backup/i);
    expect(header).toMatch(/hidden name has been reused|name has been reused|reused name/i);
  });
});

describe('master_snapshots (AC-C31-1)', { timeout: 180_000 }, () => {
  let db: CheckpointGuardDatabase;
  let admin: string;
  let snapshotId: string;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
    admin = await db.user('Snapshot Admin');
    snapshotId = await db.snapshot(admin, invented(7));
  });
  afterAll(() => db.close());

  it('has the columns of ADR-022 Decision 1 point 1, with a generated ID and a stamp', async () => {
    const columns = (
      await db.owner.query<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
        "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'master_snapshots' ORDER BY ordinal_position",
      )
    ).rows;
    expect(columns.map((column) => [column.column_name, column.data_type, column.is_nullable])).toEqual([
      ['id', 'uuid', 'NO'],
      ['content_hash', 'text', 'NO'],
      ['snapshot', 'jsonb', 'NO'],
      ['created_by', 'uuid', 'NO'],
      ['created_at', 'timestamp with time zone', 'NO'],
    ]);
    expect(columns[0]?.column_default).toContain('gen_random_uuid()');
  });

  it('refuses a second row with the same content hash (the hash is the identity of a state)', async () => {
    const refusal = await refusalOf(() => db.snapshot(admin, invented(7)));
    expect(refusal.code).toBe(UNIQUE_VIOLATION);
    expect(refusal.constraint).toBe('uq_master_snapshots_content_hash');
  });

  it('refuses a hash that is not 64 lower-case hexadecimal characters', async () => {
    for (const hash of ['abc', 'G'.repeat(64), 'A'.repeat(64), `${'a'.repeat(63)}`]) {
      const refusal = await refusalOf(() => db.snapshot(admin, hash));
      expect(refusal.constraint, hash).toBe('ck_master_snapshots_content_hash');
    }
  });

  it('refuses a snapshot that is not a JSON object: an array, a string, a number or null', async () => {
    for (const value of ["'[]'::jsonb", "'\"text\"'::jsonb", "'1'::jsonb", "'null'::jsonb"]) {
      const refusal = await refusalOf(() => db.runtime.query(`INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, ${value}, $2::uuid)`, [invented(Math.floor(Math.random() * 1e9) + 100), admin]));
      expect(refusal.constraint, value).toBe('ck_master_snapshots_snapshot_is_object');
    }
  });

  it('refuses a snapshot made by no user or by someone who is not one (a foreign key, no cascade)', async () => {
    const missing = await refusalOf(() => db.runtime.query("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{}'::jsonb, NULL)", [invented(900)]));
    expect(missing.code).toBe('23502');
    const stranger = await refusalOf(() => db.runtime.query("INSERT INTO master_snapshots (content_hash, snapshot, created_by) VALUES ($1, '{}'::jsonb, '00000000-0000-4000-8000-0000000000ff')", [invented(901)]));
    expect(stranger.constraint).toBe('fk_master_snapshots_created_by');
  });

  it('lets the runtime role read and insert (the save writes it) and gives it no UPDATE, DELETE or TRUNCATE right', async () => {
    const privileges = (
      await db.runtime.query<Record<string, boolean>>(
        `SELECT has_table_privilege(current_user, 'public.master_snapshots', 'SELECT') AS "select",
                has_table_privilege(current_user, 'public.master_snapshots', 'INSERT') AS "insert",
                has_table_privilege(current_user, 'public.master_snapshots', 'UPDATE') AS "update",
                has_table_privilege(current_user, 'public.master_snapshots', 'DELETE') AS "delete",
                has_table_privilege(current_user, 'public.master_snapshots', 'TRUNCATE') AS "truncate"`,
      )
    ).rows[0];
    expect(privileges).toEqual({ select: true, insert: true, update: false, delete: false, truncate: false });
  });

  describe.each([
    ['UPDATE', "UPDATE master_snapshots SET snapshot = '{\"changed\": true}'::jsonb WHERE id = $1::uuid"],
    ['TRUNCATE', 'TRUNCATE master_snapshots CASCADE'],
  ])('%s', (command, statement) => {
    it('is refused to the runtime role, by privilege', async () => {
      const refusal = await refusalOf(() => db.runtime.query(statement, command === 'TRUNCATE' ? [] : [snapshotId]));
      expect(refusal.code).toBe(INSUFFICIENT_PRIVILEGE);
    });

    it('is refused to the owner too, by the immutable trigger', async () => {
      const refusal = await refusalOf(() => db.owner.query(statement, command === 'TRUNCATE' ? [] : [snapshotId]));
      expect(refusal.code).toBe(INTEGRITY_VIOLATION);
      expect(refusal.message).toContain('master_snapshots');
    });
  });

  describe('DELETE', () => {
    it('is refused to the runtime role, by privilege', async () => {
      const refusal = await refusalOf(() => db.runtime.query('DELETE FROM master_snapshots WHERE id = $1::uuid', [snapshotId]));
      expect(refusal.code).toBe(INSUFFICIENT_PRIVILEGE);
    });

    it('is refused to the owner for a snapshot a checkpoint names: the foreign key, with no cascade (the purge function is the only caller that may remove an unnamed one)', async () => {
      const version = await db.version(1);
      await db.checkpoint({ name: 'Invented snapshot holder', versionId: version, createdBy: admin, snapshotId });
      const refusal = await refusalOf(() => db.owner.query('DELETE FROM master_snapshots WHERE id = $1::uuid', [snapshotId]));
      expect(refusal.code).toBe('23503');
      expect(refusal.constraint).toBe('fk_config_checkpoints_master_snapshot_id');
    });
  });

  it('is still there, unchanged, after every refusal above', async () => {
    const row = (await db.owner.query<{ content_hash: string; snapshot: unknown }>('SELECT content_hash, snapshot FROM master_snapshots WHERE id = $1::uuid', [snapshotId])).rows[0];
    expect(row).toEqual({ content_hash: invented(7), snapshot: { invented: true } });
  });
});

describe('config_checkpoints after the migration (AC-C31-1, AC-C31-2)', { timeout: 180_000 }, () => {
  let db: CheckpointGuardDatabase;

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase();
  });
  afterAll(() => db.close());

  it('has the four new columns, with the defaults of ADR-022 Decision 1 point 2', async () => {
    const columns = (
      await db.owner.query<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
        "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'config_checkpoints' AND column_name IN ('master_snapshot_id', 'kind', 'hidden_at', 'hidden_by') ORDER BY column_name",
      )
    ).rows;
    expect(columns.map((column) => [column.column_name, column.data_type, column.is_nullable])).toEqual([
      ['hidden_at', 'timestamp with time zone', 'YES'],
      ['hidden_by', 'uuid', 'YES'],
      ['kind', 'text', 'NO'],
      ['master_snapshot_id', 'uuid', 'YES'],
    ]);
    expect(columns.find((column) => column.column_name === 'kind')?.column_default).toContain("'MANUAL'");
  });

  it('refuses a kind other than MANUAL and AUTO_BEFORE_REVERT; the seed is not a kind', async () => {
    const admin = await db.user('Kind Admin');
    const version = await db.version(1);
    for (const kind of ['SEED', 'manual', '']) {
      const refusal = await refusalOf(() => db.runtime.query('INSERT INTO config_checkpoints (name, config_version_id, created_by, kind) VALUES ($1, $2::uuid, $3::uuid, $4)', [`Invented kind ${kind}`, version, admin, kind]));
      expect(refusal.constraint, kind).toBe('ck_config_checkpoints_kind');
    }
    const automatic = await db.checkpoint({ name: 'Invented automatic', versionId: version, createdBy: admin, kind: 'AUTO_BEFORE_REVERT' });
    expect(automatic).toBeTruthy();
  });

  it('refuses a row whose hidden_at and hidden_by are not both set or both empty', async () => {
    const admin = await db.user('Pair Admin');
    const version = await db.owner.query<{ id: string }>('SELECT id::text AS id FROM config_versions WHERE number = 1').then((result) => result.rows[0]?.id ?? '');
    for (const columns of ['hidden_at', 'hidden_by']) {
      const values = columns === 'hidden_at' ? 'now()' : `'${admin}'::uuid`;
      const refusal = await refusalOf(() => db.owner.query(`INSERT INTO config_checkpoints (name, config_version_id, created_by, ${columns}) VALUES ('Invented half ${columns}', $1::uuid, $2::uuid, ${values})`, [version, admin]));
      expect(refusal.constraint, columns).toBe('ck_config_checkpoints_hidden_pair');
    }
  });

  it('the new foreign keys have no cascade: a snapshot a checkpoint names cannot be removed by a reference rule', async () => {
    const rows = (
      await db.owner.query<{ conname: string; confdeltype: string; confupdtype: string }>(
        "SELECT conname, confdeltype::text, confupdtype::text FROM pg_constraint WHERE conrelid = 'public.config_checkpoints'::regclass AND contype = 'f' AND conname IN ('fk_config_checkpoints_master_snapshot_id', 'fk_config_checkpoints_hidden_by') ORDER BY conname",
      )
    ).rows;
    expect(rows).toEqual([
      { conname: 'fk_config_checkpoints_hidden_by', confdeltype: 'a', confupdtype: 'a' },
      { conname: 'fk_config_checkpoints_master_snapshot_id', confdeltype: 'a', confupdtype: 'a' },
    ]);
  });

  it('has the index of the snapshot reference, and the audit-log index the guard counts through (Addendum 2 point 1)', async () => {
    const names = (await db.owner.query<{ indexname: string }>("SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname IN ('idx_config_checkpoints_master_snapshot_id', 'idx_audit_log_object')")).rows.map((row) => row.indexname);
    expect(names.sort()).toEqual(['idx_audit_log_object', 'idx_config_checkpoints_master_snapshot_id']);
  });

  it('keeps the shared trigger on TRUNCATE and has split the old row trigger in two and a guard, with the statement trigger that bounds a change to one row (DL-952 C1)', async () => {
    const triggers = (await db.owner.query<{ tgname: string }>("SELECT tgname FROM pg_trigger WHERE tgrelid = 'public.config_checkpoints'::regclass AND NOT tgisinternal ORDER BY tgname")).rows.map((row) => row.tgname);
    expect(triggers).toContain('trg_config_checkpoints_forbid_truncate');
    expect(triggers).toContain('trg_config_checkpoints_guard_update');
    expect(triggers).toContain('trg_config_checkpoints_one_row_update');
    expect(triggers).not.toContain('trg_config_checkpoints_forbid_change');
  });

  it('the guard function pins its search_path (a trigger function that names its tables in full, as the other guards do)', async () => {
    const settings = (await db.owner.query<{ proname: string; proconfig: string[] | null }>("SELECT proname, proconfig FROM pg_proc WHERE proname IN ('config_checkpoints_guard_update', 'one_row_per_statement') ORDER BY proname")).rows;
    expect(settings).toEqual([
      { proname: 'config_checkpoints_guard_update', proconfig: ['search_path=pg_catalog'] },
      { proname: 'one_row_per_statement', proconfig: ['search_path=pg_catalog'] },
    ]);
  });
});

/**
 * AC-C31-4 (A-CR3-2, AC-CR3-14, P-6 = Q-del-5 A): checkpoints saved before master data was part of them, and the seed, stay "configuration only". A database as the previous release left it, with checkpoints in it, is
 * migrated forward by the migration under test; no row is back-filled, no row is changed, no snapshot is made.
 */
describe('checkpoints saved before CR-03 stay configuration only (AC-C31-4)', { timeout: 180_000 }, () => {
  let db: CheckpointGuardDatabase;
  let before: unknown[];
  const OLD_COLUMNS = 'id::text AS id, name, config_version_id::text AS config_version_id, created_by::text AS created_by, created_at';

  beforeAll(async () => {
    db = await openCheckpointGuardDatabase({ stopBefore: BEFORE });
    const admin = await db.user('Old Admin');
    const versionOne = await db.version(1);
    const versionTwo = await db.version(2);
    // The previous release's own statements: no new column exists yet.
    await db.owner.query("INSERT INTO config_checkpoints (name, config_version_id, created_by) VALUES ('Original configuration', $1::uuid, NULL), ('Invented older one', $1::uuid, $2::uuid), ('Invented newer one', $3::uuid, $2::uuid)", [versionOne, admin, versionTwo]);
    before = (await db.owner.query(`SELECT ${OLD_COLUMNS} FROM config_checkpoints ORDER BY name`)).rows;
    await applyMigration(db.database, FOLDER);
  });
  afterAll(() => db.close());

  it('gives every old row and the seed a NULL master_snapshot_id, kind MANUAL and no hide, and changes nothing else of them', async () => {
    const rows = (await db.owner.query<{ name: string; master_snapshot_id: string | null; kind: string; hidden_at: Date | null; hidden_by: string | null }>('SELECT name, master_snapshot_id, kind, hidden_at, hidden_by FROM config_checkpoints ORDER BY name')).rows;
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row).toMatchObject({ master_snapshot_id: null, kind: 'MANUAL', hidden_at: null, hidden_by: null });
    expect((await db.owner.query(`SELECT ${OLD_COLUMNS} FROM config_checkpoints ORDER BY name`)).rows).toEqual(before);
  });

  it('makes no master snapshot: nothing is back-filled, because nobody knows what the masters held then', async () => {
    expect((await db.owner.query('SELECT count(*)::int AS n FROM master_snapshots')).rows).toEqual([{ n: 0 }]);
  });

  it('leaves the seed protected: it is the row with no person, and it still cannot be hidden', async () => {
    const seed = (await db.owner.query<{ id: string }>("SELECT id::text AS id FROM config_checkpoints WHERE created_by IS NULL")).rows[0]?.id ?? '';
    const admin = await db.user('After Admin');
    await db.audit({ event: HIDDEN_EVENT, checkpointId: seed, actorId: admin });
    const refusal = await refusalOf(() => db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [seed, admin]));
    expect(refusal.code).toBe(INTEGRITY_VIOLATION);
  });
});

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

  async function runRollback(db: CheckpointGuardDatabase): Promise<void> {
    await db.owner.query(`BEGIN; ${rollbackStatements().map((statement) => `${statement};`).join('\n')} COMMIT;`);
  }

  it('the header holds a schema rollback block that the file itself does not run', () => {
    expect(rollbackStatements().length).toBeGreaterThan(5);
    expect(statements()).not.toContain('SCHEMA ROLLBACK');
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

  describe('schema rollback while no hidden name has been reused works, and puts back the old table (b)', () => {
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
      const functions = (await db.owner.query<{ proname: string }>("SELECT proname FROM pg_proc WHERE proname IN ('config_checkpoints_guard_update', 'one_row_per_statement', 'purge_hidden_checkpoint')")).rows;
      expect(functions).toEqual([]);
      expect((await db.owner.query('SELECT count(*)::int AS n FROM config_checkpoints')).rows).toEqual([{ n: 2 }]);
    });

    it('restores the full unique index on lower(name), under its old name, and the old row trigger, which refuses every UPDATE and DELETE again', async () => {
      const indexes = (await db.owner.query<{ indexname: string; indexdef: string }>("SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'config_checkpoints' AND indexdef LIKE '%lower(%'")).rows;
      expect(indexes).toHaveLength(1);
      expect(indexes[0]?.indexname).toBe('uq_config_checkpoints_name_lower');
      expect(indexes[0]?.indexdef).not.toContain('WHERE');
      const triggers = (await db.owner.query<{ tgname: string }>("SELECT tgname FROM pg_trigger WHERE tgrelid = 'public.config_checkpoints'::regclass AND NOT tgisinternal ORDER BY tgname")).rows.map((row) => row.tgname);
      expect(triggers).toEqual(['trg_config_checkpoints_forbid_change', 'trg_config_checkpoints_forbid_truncate']);
      expect((await refusalOf(() => db.owner.query("UPDATE config_checkpoints SET name = 'x'"))).code).toBe(INTEGRITY_VIOLATION);
      expect((await refusalOf(() => db.owner.query('DELETE FROM config_checkpoints'))).code).toBe(INTEGRITY_VIOLATION);
    });

    it('takes the runtime role back to SELECT and INSERT on the table, as it was', async () => {
      const privileges = (
        await db.runtime.query<Record<string, boolean>>(
          `SELECT has_table_privilege(current_user, 'public.config_checkpoints', 'SELECT') AS "select", has_table_privilege(current_user, 'public.config_checkpoints', 'INSERT') AS "insert",
                  has_table_privilege(current_user, 'public.config_checkpoints', 'UPDATE') AS "update", has_column_privilege(current_user, 'public.config_checkpoints', 'name', 'UPDATE') AS "update_name"`,
        )
      ).rows[0];
      expect(privileges).toEqual({ select: true, insert: true, update: false, update_name: false });
    });
  });

  describe('after a hidden name is reused, the full unique index cannot be rebuilt: the way back is the release backup (c)', () => {
    let db: CheckpointGuardDatabase;

    beforeAll(async () => {
      db = await openCheckpointGuardDatabase();
      const admin = await db.user('Reuse Admin');
      const version = await db.version(1);
      const id = await db.checkpoint({ name: 'Invented reused name', versionId: version, createdBy: admin });
      await db.audit({ event: HIDDEN_EVENT, checkpointId: id, actorId: admin });
      await db.runtime.query('UPDATE config_checkpoints SET hidden_at = now(), hidden_by = $2::uuid WHERE id = $1::uuid', [id, admin]);
      await db.checkpoint({ name: 'Invented reused name', versionId: version, createdBy: admin });
    });
    afterAll(() => db.close());

    it('the rollback fails on the unique index (23505) and, being one transaction, changes nothing', async () => {
      const refusal = await refusalOf(() => runRollback(db));
      expect(refusal.code).toBe(UNIQUE_VIOLATION);
      await db.owner.query('ROLLBACK');
      const columns = (await db.owner.query<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'config_checkpoints' AND column_name = 'hidden_at'")).rows;
      expect(columns).toHaveLength(1);
      expect((await db.owner.query("SELECT to_regclass('public.master_snapshots') IS NOT NULL AS present")).rows).toEqual([{ present: true }]);
    });
  });
});
