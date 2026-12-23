-- CR-03 story C3-1 (AQP-669; ADR-022 Decision 1 and Addendum 2 points 1 to 3, DL-952 C1 and C2, DL-957 C11 and C12, DL-951 C2): the ONE migration of CR-03. A checkpoint can name an immutable, hash-identified copy of the
-- master data, and a checkpoint can be hidden (it leaves the list) without its saved content ever being opened to change.
--
-- WHAT IT DOES
--   1. `master_snapshots` (new, class Restricted): id, content_hash (SHA-256, UNIQUE), snapshot (JSONB object), created_by, created_at. Immutable: UPDATE, DELETE and TRUNCATE are revoked from the runtime role and refused
--      to every role, the owner included, by the shared trigger function. The hide never touches it. It is written by the save (C3-2) and by the revert's automatic checkpoint (C3-3) only, through one repository function.
--   2. `config_checkpoints` gets `master_snapshot_id` (nullable FK, no cascade: NULL is "configuration only", every row saved before CR-03 and the seed, never back-filled), `kind` (MANUAL by default, or AUTO_BEFORE_REVERT),
--      `hidden_at` and `hidden_by` (both set or both empty; the FK of the second names a user). The seed is not a kind: it stays "created_by IS NULL".
--   3. The name rule (OQ-PM-37 A): `uq_config_checkpoints_name_lower` (every row) is replaced by `uq_config_checkpoints_visible_name_lower`, unique over lower(name) among the rows that are not hidden, so a hidden checkpoint's
--      name is free at once. Existing rows are all visible and already unique, so the build cannot fail. `ON CONFLICT DO NOTHING` with no target, which the save uses, covers the partial index unchanged.
--   4. The one grant: `GRANT UPDATE ("hidden_at", "hidden_by")` to the runtime role. The table-wide UPDATE, DELETE and TRUNCATE stay revoked. (A locking read, FOR SHARE and FOR NO KEY UPDATE, needs UPDATE on at least one
--      column in PostgreSQL 17, which the two columns give; the revert and the delete serialise on it.)
--   5. The narrow trigger exception. The old row trigger is replaced by `trg_config_checkpoints_forbid_delete` (the shared function, unchanged behaviour) and `trg_config_checkpoints_guard_update`
--      (`config_checkpoints_guard_update()`), which lets one change through: the hide of one non-seed checkpoint, with `hidden_at` equal to the transaction's own `now()`, every other column (any column added later too, by the
--      `to_jsonb` comparison) unchanged, and the checkpoint's `config.checkpoint_hidden` audit entry already written (one more of them than `config.checkpoint_restored` entries). A statement trigger
--      (`trg_config_checkpoints_one_row_update`, transition table) refuses a statement that changes more than one row (DL-952 C1). All of it binds the owner too.
--   6. `idx_config_checkpoints_master_snapshot_id`, the referencing side of the new FK.
--   7. The restore: the guard also lets one hidden checkpoint be shown again (hidden_at and hidden_by back to NULL), every other column unchanged, the seed never, and only when its
--      `config.checkpoint_restored` entries equal its `config.checkpoint_hidden` entries (the restore's entry is written first). Same statement trigger, same roles (Addendum 2 point 3).
--   8. The permanent delete (Addendum 2 point 2), the narrowest exception to "never deleted": ONE `SECURITY DEFINER` function, `purge_hidden_checkpoint(uuid)`, owned by accucut_owner, EXECUTE to the runtime role alone
--      (the pattern of `prune_heartbeat_runs`, 20261119120000). The runtime role keeps NO DELETE on either table. A row guard (`config_checkpoints_guard_delete`) lets a DELETE through only for a hidden, non-seed
--      checkpoint whose `config.checkpoint_deleted` entry already exists, and a statement trigger bounds a DELETE to one row on each table. The function deletes that one checkpoint and then its snapshot, but only when
--      no checkpoint, listed or hidden, still names it, under SHARE ROW EXCLUSIVE on `master_snapshots` (a writer's ROW EXCLUSIVE conflicts, so a save or a revert that reuses the snapshot is never orphaned). It must run
--      in READ COMMITTED (it refuses any other isolation), so the orphan check takes a fresh snapshot after the lock is granted. Its own `lock_timeout` is 200 ms (DL-957 C6): the purge yields to a save and a revert, and a
--      timeout is SQLSTATE 55P03. `master_snapshots` keeps its UPDATE and TRUNCATE refusals; its DELETE is bound by the foreign key (a referenced snapshot cannot go for any role) and the one-row trigger.
--
-- THE FUNCTION'S OWNER AND GRANT are guarded by the existence of their roles, as in 20261119120000: a cluster that never ran deploy/db/create-roles.psql must not stop every migration.
--
-- `idx_audit_log_object` (20261222120000) serves the guard's count of a checkpoint's audit entries. A test asserts it exists.
--
-- ORDER AGAINST AQP-667 (ADR-025, DL-951 C2): the `SET LOCAL lock_timeout` line below is written by hand; the guard of AQP-667 will enforce it on this folder once it is merged. A wait for any lock this file needs
-- (the ACCESS EXCLUSIVE lock of ALTER TABLE on config_checkpoints is the one that can wait) stops after 5 s and the whole file rolls back. It takes no lock on audit_log.
--
-- REPLACEMENT OF A TRIGGER: DROP TRIGGER and CREATE TRIGGER on `config_checkpoints` are in this one transaction, so no statement can run between them.
--
-- ROLLBACK
--   Image rollback (the normal case): NO schema change. The previous release (R2) never names the new columns or the new table: it saves with `ON CONFLICT DO NOTHING`, lists and reverts by version ID, and keeps working
--   on the migrated schema (proved by tests/integration/config/checkpoint-master-data-migration.test.ts). While it runs it lists hidden checkpoints again and can revert to them (configuration only), and two rows may
--   show one name. That lasts until the roll-forward; the release notes say so (DL-952 C4, architecture 9.7.2).
--   Schema rollback (drop the columns and the table, restore the full unique index and the old trigger): possible ONLY while no hidden name has been reused. After a hidden checkpoint's name is saved again, two rows
--   hold one name in any letter case and the full unique index can no longer be built: the statement below fails, the transaction rolls back and nothing changes. The way back after a reuse is the release backup
--   (`update.ps1` takes it before migrating). Run the block in this order, as the owner, in one transaction; the last statement forgets the migration (the folder name is the final one).
--   Lost on a schema rollback: every snapshot (the checkpoints keep their name, version and creator) and every hide (a hidden checkpoint is listed again). A checkpoint that was deleted permanently stays gone; the way back
--   to it is the release backup too (a backup made before the delete still holds it, DL-957 (7)).
-- SCHEMA ROLLBACK SQL BEGIN
--   DROP TRIGGER "trg_config_checkpoints_one_row_delete" ON "config_checkpoints";
--   DROP TRIGGER "trg_config_checkpoints_one_row_update" ON "config_checkpoints";
--   DROP TRIGGER "trg_config_checkpoints_guard_update" ON "config_checkpoints";
--   DROP TRIGGER "trg_config_checkpoints_guard_delete" ON "config_checkpoints";
--   CREATE TRIGGER "trg_config_checkpoints_forbid_change" BEFORE UPDATE OR DELETE ON "config_checkpoints" FOR EACH ROW EXECUTE FUNCTION "forbid_immutable_change"();
--   DROP INDEX "uq_config_checkpoints_visible_name_lower";
--   CREATE UNIQUE INDEX "uq_config_checkpoints_name_lower" ON "config_checkpoints"(lower("name"));
--   ALTER TABLE "config_checkpoints" DROP COLUMN "master_snapshot_id", DROP COLUMN "kind", DROP COLUMN "hidden_at", DROP COLUMN "hidden_by";
--   DROP TABLE "master_snapshots";
--   DROP FUNCTION "purge_hidden_checkpoint"(uuid);
--   DROP FUNCTION "config_checkpoints_guard_delete"();
--   DROP FUNCTION "config_checkpoints_guard_update"();
--   DROP FUNCTION "one_row_per_statement"();
--   DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261223100000_checkpoint_master_data';
-- SCHEMA ROLLBACK SQL END
--   (Dropping the columns drops the column grant, the two checks, the two foreign keys and the new index with them.)
BEGIN;
SET LOCAL lock_timeout = '5s';

-- 1. The snapshot table. `created_by` is a person: the only writers are the save and the revert, and the seed has no snapshot (Q-del-5 A). A person is deactivated and never deleted, so there is no cascade.
CREATE TABLE "master_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "content_hash" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_snapshots_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "master_snapshots" ADD CONSTRAINT "uq_master_snapshots_content_hash" UNIQUE ("content_hash");
ALTER TABLE "master_snapshots" ADD CONSTRAINT "ck_master_snapshots_content_hash" CHECK ("content_hash" ~ '^[0-9a-f]{64}$');
ALTER TABLE "master_snapshots" ADD CONSTRAINT "ck_master_snapshots_snapshot_is_object" CHECK (jsonb_typeof("snapshot") = 'object');
ALTER TABLE "master_snapshots" ADD CONSTRAINT "fk_master_snapshots_created_by" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Immutable like `config_versions`: the runtime role keeps SELECT and INSERT (the default privileges) and loses the rest, and the shared trigger function refuses every change for every role.
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE "master_snapshots" FROM "accucut_app";

-- UPDATE is refused to every role by the shared function. DELETE is NOT refused by a trigger: the one function below removes a snapshot that no checkpoint names (point 8 of the header), and two things guard it for every
-- other caller: the foreign key from `config_checkpoints` (no cascade, so a referenced snapshot cannot go) and the one-row statement trigger. The runtime role has no DELETE privilege at all.
CREATE TRIGGER "trg_master_snapshots_forbid_update"
    BEFORE UPDATE ON "master_snapshots"
    FOR EACH ROW EXECUTE FUNCTION "forbid_immutable_change"();

CREATE TRIGGER "trg_master_snapshots_forbid_truncate"
    BEFORE TRUNCATE ON "master_snapshots"
    FOR EACH STATEMENT EXECUTE FUNCTION "forbid_immutable_change"();

-- 2. The new columns of `config_checkpoints`. ADD COLUMN is DDL, so the row triggers do not fire, and a constant default is metadata only. Every old row keeps NULL snapshot, kind MANUAL, and no hide.
ALTER TABLE "config_checkpoints"
    ADD COLUMN "master_snapshot_id" UUID,
    ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN "hidden_at" TIMESTAMPTZ(6),
    ADD COLUMN "hidden_by" UUID;

ALTER TABLE "config_checkpoints" ADD CONSTRAINT "ck_config_checkpoints_kind" CHECK ("kind" IN ('MANUAL', 'AUTO_BEFORE_REVERT'));
ALTER TABLE "config_checkpoints" ADD CONSTRAINT "ck_config_checkpoints_hidden_pair" CHECK (("hidden_at" IS NULL) = ("hidden_by" IS NULL));

-- No cascade: a snapshot a checkpoint names cannot go by a reference rule, and a person is never deleted.
ALTER TABLE "config_checkpoints" ADD CONSTRAINT "fk_config_checkpoints_master_snapshot_id" FOREIGN KEY ("master_snapshot_id") REFERENCES "master_snapshots"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "config_checkpoints" ADD CONSTRAINT "fk_config_checkpoints_hidden_by" FOREIGN KEY ("hidden_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

CREATE INDEX "idx_config_checkpoints_master_snapshot_id" ON "config_checkpoints"("master_snapshot_id");

-- 3. The name rule: unique ignoring letter case among the checkpoints that are not hidden. Hand-written: Prisma cannot declare an expression index with a predicate.
DROP INDEX "uq_config_checkpoints_name_lower";
CREATE UNIQUE INDEX "uq_config_checkpoints_visible_name_lower" ON "config_checkpoints"(lower("name")) WHERE "hidden_at" IS NULL;

-- 4. The one grant. Column privileges only: the table-wide UPDATE, DELETE and TRUNCATE stay revoked (20261120120000).
GRANT UPDATE ("hidden_at", "hidden_by") ON "config_checkpoints" TO "accucut_app";

-- 5a. One row per statement (DL-952 C1): a transition table holds what the statement changed, and the function refuses more than one row, for every role. The trigger names the table "changed".
CREATE FUNCTION "one_row_per_statement"() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
BEGIN
    IF (SELECT count(*) FROM (SELECT 1 FROM changed LIMIT 2) AS rows_seen) > 1 THEN
        RAISE EXCEPTION 'Table "%": a % may change one row per statement.', TG_TABLE_NAME, TG_OP
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NULL;
END;
$$;

-- 5b. The guard of an UPDATE. It lets the hide and the restore through and nothing else, and it answers every other change with the same SQLSTATE as `forbid_immutable_change` and a text that holds no value.
-- A hide needs all of: the row is not hidden yet; both hide columns are set; `hidden_at` is the transaction's own now() (the caller cannot back-date it); the row is not the seed (created_by IS NOT NULL, OQ-PM-38 A);
-- every other column is unchanged (the to_jsonb comparison pins a column added later too); and the audit pairing (DL-952 C1): the checkpoint's `config.checkpoint_hidden` entries are exactly one more than its
-- `config.checkpoint_restored` entries. The audit log is append-only, so a count never goes back down, and the service writes the entry first and the UPDATE second, in one transaction. Counts that disagree by
-- any other amount fail closed. The table is named in full because the search_path is pinned.
-- A restore (Addendum 2 point 3) is the reverse: the row is hidden, both hide columns become NULL, every other column is unchanged, the row is not the seed, and the entries are equal in number and at least one
-- (the service writes the `config.checkpoint_restored` entry first). It needs no time check: it stamps nothing.
CREATE FUNCTION "config_checkpoints_guard_update"() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
DECLARE
    hidden_entries bigint;
    restored_entries bigint;
BEGIN
    IF OLD.created_by IS NOT NULL
       AND (to_jsonb(NEW) - 'hidden_at' - 'hidden_by') = (to_jsonb(OLD) - 'hidden_at' - 'hidden_by')
    THEN
        SELECT count(*) FILTER (WHERE event = 'config.checkpoint_hidden'), count(*) FILTER (WHERE event = 'config.checkpoint_restored')
        INTO hidden_entries, restored_entries
        FROM public.audit_log
        WHERE object_type = 'config_checkpoint' AND object_id = OLD.id;

        IF OLD.hidden_at IS NULL AND NEW.hidden_at IS NOT NULL AND NEW.hidden_by IS NOT NULL AND NEW.hidden_at = now() AND hidden_entries = restored_entries + 1 THEN
            RETURN NEW;
        END IF;
        IF OLD.hidden_at IS NOT NULL AND NEW.hidden_at IS NULL AND NEW.hidden_by IS NULL AND hidden_entries > 0 AND hidden_entries = restored_entries THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Table "%" is immutable: this % is not the hide or the restore of one checkpoint with its audit entry.', TG_TABLE_NAME, TG_OP
            USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RAISE EXCEPTION 'Table "%" is immutable: % is not allowed.', TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'integrity_constraint_violation';
END;
$$;

-- 5c. The guard of a DELETE (Addendum 2 point 2): a row goes only when it is hidden (never a listed checkpoint), it is not the seed, and its `config.checkpoint_deleted` entry already exists. A checkpoint ID is a random
-- UUID that never returns, so that entry can only record this deletion. Every other DELETE is refused, for every role.
CREATE FUNCTION "config_checkpoints_guard_delete"() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
BEGIN
    IF OLD.hidden_at IS NOT NULL AND OLD.created_by IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.audit_log WHERE object_type = 'config_checkpoint' AND object_id = OLD.id AND event = 'config.checkpoint_deleted'
    ) THEN
        RETURN OLD;
    END IF;
    RAISE EXCEPTION 'Table "%" is immutable: this % is not the permanent delete of one hidden checkpoint with its audit entry.', TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'integrity_constraint_violation';
END;
$$;

-- The old row trigger (UPDATE and DELETE, for every row) is replaced by the delete guard, the update guard, and the statement triggers. The TRUNCATE trigger stays as it was.
DROP TRIGGER "trg_config_checkpoints_forbid_change" ON "config_checkpoints";

CREATE TRIGGER "trg_config_checkpoints_guard_delete"
    BEFORE DELETE ON "config_checkpoints"
    FOR EACH ROW EXECUTE FUNCTION "config_checkpoints_guard_delete"();

CREATE TRIGGER "trg_config_checkpoints_guard_update"
    BEFORE UPDATE ON "config_checkpoints"
    FOR EACH ROW EXECUTE FUNCTION "config_checkpoints_guard_update"();

CREATE TRIGGER "trg_config_checkpoints_one_row_update"
    AFTER UPDATE ON "config_checkpoints"
    REFERENCING OLD TABLE AS changed
    FOR EACH STATEMENT EXECUTE FUNCTION "one_row_per_statement"();

CREATE TRIGGER "trg_config_checkpoints_one_row_delete"
    AFTER DELETE ON "config_checkpoints"
    REFERENCING OLD TABLE AS changed
    FOR EACH STATEMENT EXECUTE FUNCTION "one_row_per_statement"();

CREATE TRIGGER "trg_master_snapshots_one_row_delete"
    AFTER DELETE ON "master_snapshots"
    REFERENCING OLD TABLE AS changed
    FOR EACH STATEMENT EXECUTE FUNCTION "one_row_per_statement"();

-- 6. The permanent delete. The one argument is a checkpoint ID, which names at most one row (the primary key), so no caller value widens it. Every table is named in full and the search_path is pinned, the usual
-- defence of a SECURITY DEFINER function. The function writes no audit entry (the registry owns the shapes; the delete guard above requires the service to have written it first).
--   1. Deletes the one hidden, non-seed checkpoint (the row guard checks its entry). No such row: no_data_found, which the service maps to 404 (it cannot normally happen: the service locked the row first).
--   2. When the checkpoint named a snapshot: takes SHARE ROW EXCLUSIVE on master_snapshots, which conflicts with a writer's ROW EXCLUSIVE and with itself, then deletes that snapshot only if no checkpoint names it.
--      The count is read by a statement that starts AFTER the lock is granted, which is why the function needs READ COMMITTED (a REPEATABLE READ snapshot would predate a writer that committed while this waited).
-- The wait for that lock is bounded by the function's own lock_timeout of 200 ms (DL-957 C6): a purge that meets a revert (which holds ROW EXCLUSIVE for seconds) stops with 55P03, which the service answers as
-- 409 CHECKPOINT_BUSY with nothing written. The SET clause applies only while the function runs.
CREATE FUNCTION public.purge_hidden_checkpoint(p_id uuid)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
SET lock_timeout = '200ms'
AS $$
DECLARE
    snapshot_id uuid;
BEGIN
    IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
        RAISE EXCEPTION 'purge_hidden_checkpoint runs in READ COMMITTED only.'
            USING ERRCODE = 'invalid_transaction_state';
    END IF;

    DELETE FROM public.config_checkpoints
    WHERE id = p_id AND hidden_at IS NOT NULL AND created_by IS NOT NULL
    RETURNING master_snapshot_id INTO snapshot_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No hidden checkpoint to delete.' USING ERRCODE = 'no_data_found';
    END IF;

    IF snapshot_id IS NOT NULL THEN
        LOCK TABLE public.master_snapshots IN SHARE ROW EXCLUSIVE MODE;
        DELETE FROM public.master_snapshots
        WHERE id = snapshot_id AND NOT EXISTS (SELECT 1 FROM public.config_checkpoints WHERE master_snapshot_id = snapshot_id);
    END IF;
END;
$$;

COMMENT ON FUNCTION public.purge_hidden_checkpoint(uuid) IS
  'Permanently deletes one hidden, non-seed checkpoint whose config.checkpoint_deleted entry exists, and its snapshot when no checkpoint names it. SECURITY DEFINER, READ COMMITTED only, lock_timeout 200 ms. The one removal the runtime role may make from config_checkpoints and master_snapshots (CR-03, AQP-669).';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'accucut_owner') THEN
    ALTER FUNCTION public.purge_hidden_checkpoint(uuid) OWNER TO accucut_owner;
  ELSE
    RAISE NOTICE 'The role accucut_owner does not exist in this cluster, so purge_hidden_checkpoint(uuid) stays with the role that ran the migration. Run deploy/db/create-roles.psql and set the owner again.';
  END IF;
END
$$;

REVOKE ALL ON FUNCTION public.purge_hidden_checkpoint(uuid) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'accucut_app') THEN
    GRANT EXECUTE ON FUNCTION public.purge_hidden_checkpoint(uuid) TO accucut_app;
  ELSE
    RAISE NOTICE 'The role accucut_app does not exist in this cluster, so it was not granted EXECUTE on purge_hidden_checkpoint(uuid). Run deploy/db/create-roles.psql and grant it again.';
  END IF;
END
$$;

COMMIT;
