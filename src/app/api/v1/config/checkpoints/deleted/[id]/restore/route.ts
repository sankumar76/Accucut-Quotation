import { getDeletedCheckpointService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { deletedCheckpointIdParamsSchema, restoreCheckpointAnswerSchema, restoreCheckpointBodySchema } from '@/server/views/schemas/config-checkpoints';

/**
 * `POST /api/v1/config/checkpoints/deleted/{id}/restore` (CR-03, AQP-678; FR-142, FR-080; NFR-004; ADR-022 Decision 4 and Addendum 2 point 4): the Admin puts a deleted checkpoint back in the list as it was saved. The Admin
 * alone, so `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before the checkpoint or the body is looked at. Then, in the service's order, so that a refusal costs nothing:
 * 404 `CHECKPOINT_NOT_FOUND` (unknown, listed, or gone), 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED` (the password, on the one key every password action shares), and then one transaction: 409 `CHECKPOINT_BUSY` when
 * another change holds the row, the one `config.checkpoint_restored` entry, and the one-row un-hide. The answer is 200 with the checkpoint as the main list shows it. There is no name check: a name cannot clash.
 *
 * The body is the password alone, in a strict object: it reaches `verifyStepUp` and is in no answer, log line or audit entry.
 */
export const POST = withRoute({
  route: '/api/v1/config/checkpoints/deleted/[id]/restore',
  method: 'POST',
  status: 200,
  params: deletedCheckpointIdParamsSchema,
  body: restoreCheckpointBodySchema,
  output: restoreCheckpointAnswerSchema,
  handler: ({ user, params, body, requestId }) => getDeletedCheckpointService().restoreCheckpoint({ user, requestId }, params.id, body),
});
