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
 * The two rollbacks are `checkpoint-master-data-rollback.test.ts`. The hide guard is `checkpoint-hide-guard.test.ts`; the guard of a delete and the purge are `checkpoint-purge.test.ts`. Real PostgreSQL in a throwaway database; every value is invented.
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

  it('drops no table, and builds or drops no name index (the name rule is the index R2 made, ADR-022 Addendum 3)', () => {
    expect(statements()).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(statements()).not.toMatch(/\b(CREATE|DROP)\s+(UNIQUE\s+)?INDEX\b\s+"uq_config_checkpoints/i);
    expect(statements()).not.toContain('uq_config_checkpoints_visible_name_lower');
  });

  it('carries the rollback note: the image rollback, the schema rollback, and the release backup for a purged checkpoint (AC-C31-7 c); it names no reused name, because no name can be reused (DL-959)', () => {
    const header = readMigrationScript(FOLDER).split(/^BEGIN;/m)[0] ?? '';
    expect(header).toMatch(/image rollback/i);
    expect(header).toMatch(/schema rollback/i);
    expect(header).toMatch(/release backup/i);
    expect(header).not.toMatch(/has been reused|reused name|two rows may show one name|only while no hidden name/i);
    expect(header).toContain('uq_config_checkpoints_name_lower');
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
    expect(triggers).toEqual([
      'trg_config_checkpoints_forbid_truncate',
      'trg_config_checkpoints_guard_delete',
      'trg_config_checkpoints_guard_update',
      'trg_config_checkpoints_one_row_delete',
      'trg_config_checkpoints_one_row_update',
    ]);
  });

  it('master_snapshots has its three triggers: UPDATE and TRUNCATE are refused, and a DELETE is bound to one row', async () => {
    const triggers = (await db.owner.query<{ tgname: string }>("SELECT tgname FROM pg_trigger WHERE tgrelid = 'public.master_snapshots'::regclass AND NOT tgisinternal ORDER BY tgname")).rows.map((row) => row.tgname);
    expect(triggers).toEqual(['trg_master_snapshots_forbid_truncate', 'trg_master_snapshots_forbid_update', 'trg_master_snapshots_one_row_delete']);
  });

  it('keeps the full name index of R2 and builds no other index on lower(name): one name across listed and deleted checkpoints (DL-959)', async () => {
    const indexes = (await db.owner.query<{ indexname: string }>("SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'config_checkpoints' AND indexdef LIKE '%lower(%'")).rows;
    expect(indexes).toEqual([{ indexname: 'uq_config_checkpoints_name_lower' }]);
  });

  it('the guard function pins its search_path (a trigger function that names its tables in full, as the other guards do)', async () => {
    const settings = (await db.owner.query<{ proname: string; proconfig: string[] | null }>("SELECT proname, proconfig FROM pg_proc WHERE proname IN ('config_checkpoints_guard_delete', 'config_checkpoints_guard_update', 'one_row_per_statement') ORDER BY proname")).rows;
    expect(settings).toEqual([
      { proname: 'config_checkpoints_guard_delete', proconfig: ['search_path=pg_catalog'] },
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
