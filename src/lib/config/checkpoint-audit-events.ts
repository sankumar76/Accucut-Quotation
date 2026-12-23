/**
 * The audit event names that the checkpoint guards of the database count (CR-03, AQP-669; ADR-022 Addendum 2 point 1). `config_checkpoints_guard_update()` and `config_checkpoints_guard_delete()` (migration
 * `20261223100000_checkpoint_master_data`) hold these three texts as SQL literals, and the audit registry (`audit-events.ts`, C3-7, C3-8 and C3-9) must use the same texts as its event keys. One source here:
 * `tests/unit/config/checkpoint-audit-events.test.ts` pins the migration's literals to these constants, so a rename that touches one side fails CI.
 *
 * Pure text; it holds no value of any master.
 */

/** Written before the `UPDATE` that hides a checkpoint (it moves to Deleted checkpoints). */
export const CHECKPOINT_HIDDEN_EVENT = 'config.checkpoint_hidden';
/** Written before the `UPDATE` that restores a hidden checkpoint to the list. */
export const CHECKPOINT_RESTORED_EVENT = 'config.checkpoint_restored';
/** Written before the permanent delete of a hidden checkpoint; the delete guard looks for it. */
export const CHECKPOINT_DELETED_EVENT = 'config.checkpoint_deleted';

/** The audit `object_type` of a checkpoint's entries. The guards count entries by it and by the checkpoint's ID. */
export const CHECKPOINT_AUDIT_OBJECT_TYPE = 'config_checkpoint';
