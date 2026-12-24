import { getConfigCheckpointService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { checkpointIdParamsSchema, revertAnswerSchema, revertBodySchema } from '@/server/views/schemas/config-checkpoints';

/**
 * `POST /api/v1/config/checkpoints/{id}/revert` (CR-03, AQP-671; ADR-022 Decision 3 and Addendum 1 points 1 and 5; FR-078, FR-079, FR-080; NFR-004, NFR-033): the Admin reverts to a checkpoint, with their own password,
 * and gets back the set-up and, for a checkpoint with master data, the five masters, in one all-or-nothing step. It replaces `POST /config/versions/{id}/revert`: the revert is by the checkpoint's ID.
 *
 * The Admin alone, so `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before the checkpoint or the body is looked at. Then, in the service's order, so that a refusal costs nothing:
 * 404 `CHECKPOINT_NOT_FOUND` (unknown, or hidden: the same answer), 409 `REVERT_BASE_CHANGED` (the version or the master data is not what the window showed, or a concurrent change was met), 409 `NOTHING_TO_REVERT`,
 * 422 `REVERT_REFUSED` (names and counts, in three groups), 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED` (the password, on its own throttle key), and then the write: the automatic "Before revert" checkpoint first,
 * then the set-up and the masters, and the audit entry, in one transaction.
 *
 * The body is strict: the password reaches `verifyStepUp` and is in no answer, log line or audit entry; the master state is an opaque hash and is never logged.
 */
export const POST = withRoute({
  route: '/api/v1/config/checkpoints/[id]/revert',
  method: 'POST',
  params: checkpointIdParamsSchema,
  body: revertBodySchema,
  output: revertAnswerSchema,
  handler: ({ user, params, body, requestId }) => getConfigCheckpointService().revertToCheckpoint({ user, requestId }, params.id, body),
});
