import { z } from 'zod';

import { stepUpPasswordSchema } from './step-up';

/**
 * The contract of the checkpoint and revert routes (STORY-08.06; architecture section 6 rows "Checkpoints" and "Revert"; SCR-21). Every body, parameter and answer is a strict object, so a key that is not named is an
 * error and never reaches a client. **Restricted, for the Admin alone** (NFR-001, NFR-002): the manifest rows are for the Admin only, and nothing an Engineer may call has a schema like these. There is no key in any
 * answer that could hold a snapshot, a formula or a rate: a checkpoint is a name, a version number, a time and a person's name.
 *
 * The body of a save bounds only the size of what is read. The rule for the name (trimmed, 1 to 100 characters, no control character) and its words are `lib/config/checkpoint.ts`, which runs again on the server
 * whatever the browser did.
 */

/** A name longer than this is refused by the schema before the rule is read; the rule's own limit is 100 characters. */
const MAX_TYPED_NAME_LENGTH = 1_000;

/** `POST /api/v1/config/checkpoints`. */
/** `confirmSameState` is true only when the Admin was shown the 409 `CHECKPOINT_SAME_STATE` and chose to save anyway (CR-03 AC-C32-4); it is false when it is left out. */
export const checkpointBodySchema = z.strictObject({ name: z.string().max(MAX_TYPED_NAME_LENGTH), confirmSameState: z.boolean().default(false) });

/** The path parameter of `POST /api/v1/config/checkpoints/{id}/revert`, of its preview and of `DELETE /api/v1/config/checkpoints/{id}` (CR-03, AQP-671, AQP-672, AQP-675): a checkpoint's ID, which is a UUID. */
export const checkpointIdParamsSchema = z.strictObject({ id: z.uuid() });

/** `DELETE /api/v1/config/checkpoints/{id}`: the person's own password and nothing else. It reaches `verifyStepUp` and is in no answer, log line or audit entry. The answer is 204 with no body. */
export const deleteCheckpointBodySchema = z.strictObject({ password: stepUpPasswordSchema });

/**
 * `POST /api/v1/config/checkpoints/{id}/revert` (CR-03; ADR-022 Addendum 1 point 1): the person's own password (the step-up), the number of the version the screen showed as current, and the opaque identity of the master
 * data it showed (`null` for a configuration only checkpoint). The identity is the preview's `base.masterState`: 64 lower-case hexadecimal digits, never shown or parsed by the screen and never logged.
 */
export const revertBodySchema = z.strictObject({
  password: stepUpPasswordSchema,
  baseVersion: z.number().int().min(1),
  baseMasterState: z.string().regex(/^[0-9a-f]{64}$/).nullable(),
});

/**
 * One checkpoint: the name, the version number it names, when it was saved (an ISO 8601 instant in UTC) and by whom (`null` for the seed checkpoint), how it came about (`kind`), what it holds (`scope`), whether it is the
 * state the portal is in now (`current`, decided by the server) and whether it is the original checkpoint, which cannot be deleted (`protected`; true exactly when no person saved it). No snapshot and no hash (NFR-002).
 * The revert is by the checkpoint's own ID (AQP-671), so no version ID is listed.
 */
export const checkpointSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1),
  versionNumber: z.number().int().min(1),
  savedAt: z.iso.datetime(),
  savedBy: z.string().min(1).nullable(),
  kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']),
  scope: z.enum(['configuration-and-masters', 'configuration-only']),
  current: z.boolean(),
  protected: z.boolean(),
});

/** `GET /api/v1/config/checkpoints`: every checkpoint that has not been deleted, newest first. */
export const checkpointsSchema = z.strictObject({ checkpoints: z.array(checkpointSchema).readonly() });

/**
 * `GET /api/v1/config/checkpoints/deleted` (CR-03, AQP-678): one deleted checkpoint. The same facts as a listed one, when it was deleted (an ISO 8601 instant in UTC) and by whom, and `matchesCurrent`, the server's
 * answer to "does it hold the state the portal is in now". There is no key for a name clash (a name is unique across the list and Deleted checkpoints together, DL-959), none for a snapshot, a hash or a rate (NFR-002),
 * and no `protected` (the original configuration is never deleted).
 */
export const deletedCheckpointSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1),
  versionNumber: z.number().int().min(1),
  savedAt: z.iso.datetime(),
  savedBy: z.string().min(1).nullable(),
  deletedAt: z.iso.datetime(),
  deletedBy: z.string().min(1),
  kind: z.enum(['MANUAL', 'AUTO_BEFORE_REVERT']),
  scope: z.enum(['configuration-and-masters', 'configuration-only']),
  matchesCurrent: z.boolean(),
});

/** `GET /api/v1/config/checkpoints/deleted`: every deleted checkpoint, newest deleted first. */
export const deletedCheckpointsSchema = z.strictObject({ checkpoints: z.array(deletedCheckpointSchema).readonly() });

/** The path parameter of `POST /api/v1/config/checkpoints/deleted/{id}/restore`: a checkpoint's ID, which is a UUID. */
export const deletedCheckpointIdParamsSchema = z.strictObject({ id: z.uuid() });

/** `POST /api/v1/config/checkpoints/deleted/{id}/restore`: the person's own password (the step-up) and nothing else. */
export const restoreCheckpointBodySchema = z.strictObject({ password: stepUpPasswordSchema });

/** `DELETE /api/v1/config/checkpoints/deleted/{id}` (CR-03, AQP-679): the person's own password (the step-up) and nothing else. The answer is 204 with no body. */
export const purgeCheckpointBodySchema = z.strictObject({ password: stepUpPasswordSchema });

/** `POST /api/v1/config/checkpoints/deleted/{id}/restore`: the checkpoint as the main list shows it, listed again. */
export const restoreCheckpointAnswerSchema = z.strictObject({ checkpoint: checkpointSchema });

const listCounts = z.strictObject({ changed: z.number().int().min(0), added: z.number().int().min(0), removed: z.number().int().min(0) });

/**
 * `POST /api/v1/config/checkpoints/{id}/revert`: what the revert did, with the shapes of the preview. Counts and IDs only: no rate, price, formula or snapshot value has a key here (NFR-002). `configuration` is null when
 * the set-up was the same (a master-data-only revert); `masters` and `estimates` are null for a configuration only checkpoint (`estimates` is also null until the estimate counts are wired, C3-3b); `undoCheckpointId` is the
 * automatic checkpoint that undoes this revert.
 */
export const revertAnswerSchema = z.strictObject({
  scope: z.enum(['configuration-and-masters', 'configuration-only']),
  configuration: z.strictObject({ copiedFrom: z.number().int().min(1), version: z.number().int().min(1) }).nullable(),
  masters: z.strictObject({ processRates: listCounts, customerRates: listCounts, materials: listCounts, treatments: listCounts, exchangeRates: listCounts }).nullable(),
  estimates: z.strictObject({ draft: z.number().int().min(0), prepared: z.number().int().min(0), lockedBlocked: z.number().int().min(0) }).nullable(),
  undoCheckpointId: z.uuid(),
});
