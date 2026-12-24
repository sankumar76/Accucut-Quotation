import { z } from 'zod';

import { getConfigCheckpointService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { checkpointIdParamsSchema, deleteCheckpointBodySchema } from '@/server/views/schemas/config-checkpoints';

const NO_CONTENT = 204;

/**
 * `DELETE /api/v1/config/checkpoints/{id}` (CR-03, AQP-675; FR-141, FR-080; NFR-004, NFR-043; ADR-022 Decision 4; the pattern of `DELETE /api/v1/config/fields/{id}`): the Admin deletes a checkpoint, which **hides** it: it moves
 * to Deleted checkpoints and its record is kept. The Admin alone, so `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before the checkpoint or the body is looked at. Then, in the
 * service's order, so that a refusal costs nothing: 404 `CHECKPOINT_NOT_FOUND` (unknown, or deleted already), 409 `CHECKPOINT_PROTECTED` (the original configuration, which never asks for a password), 422
 * `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED` (the password, on the one key every password action shares), and then one transaction: 409 `CHECKPOINT_BUSY` when a revert to it or another delete of it is running, the one
 * `config.checkpoint_hidden` entry, and the one-row hide. The answer is 204 with no body; the screen reads the list again.
 *
 * The body is the password alone, in a strict object: it reaches `verifyStepUp` and is in no answer, log line or audit entry.
 */
export const DELETE = withRoute({
  route: '/api/v1/config/checkpoints/[id]',
  method: 'DELETE',
  status: NO_CONTENT,
  params: checkpointIdParamsSchema,
  body: deleteCheckpointBodySchema,
  output: z.undefined(),
  handler: async ({ user, params, body, requestId }) => {
    await getConfigCheckpointService().deleteCheckpoint({ user, requestId }, params.id, body);
    return undefined;
  },
});
