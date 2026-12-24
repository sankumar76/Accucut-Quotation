import { z } from 'zod';

import { getDeletedCheckpointService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { deletedCheckpointIdParamsSchema, purgeCheckpointBodySchema } from '@/server/views/schemas/config-checkpoints';

const NO_CONTENT = 204;

/**
 * `DELETE /api/v1/config/checkpoints/deleted/{id}` (CR-03, AQP-679; FR-142, FR-080; NFR-004, NFR-045; ADR-022 Decision 4 and Addendum 2 points 2 and 4.3): the Admin deletes a deleted checkpoint permanently, with their
 * own password. The Admin alone, so `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before the checkpoint or the body is looked at. Then, in the service's order, so that a
 * refusal costs nothing: 404 `CHECKPOINT_NOT_FOUND` (unknown, listed, the original configuration, or already removed), 422 `STEP_UP_FAILED` or 429 `STEP_UP_LOCKED` (the password, on the one key every password
 * action shares), and then one `READ COMMITTED` transaction: 409 `CHECKPOINT_BUSY` when another change holds the row or the function could not take its table lock in time, the one `config.checkpoint_deleted` entry,
 * and `purge_hidden_checkpoint`. The answer is 204 with no body.
 *
 * The body is the password alone, in a strict object: it reaches `verifyStepUp` and is in no answer, log line or audit entry.
 */
export const DELETE = withRoute({
  route: '/api/v1/config/checkpoints/deleted/[id]',
  method: 'DELETE',
  status: NO_CONTENT,
  params: deletedCheckpointIdParamsSchema,
  body: purgeCheckpointBodySchema,
  output: z.undefined(),
  handler: async ({ user, params, body, requestId }) => {
    await getDeletedCheckpointService().purgeCheckpoint({ user, requestId }, params.id, body);
    return undefined;
  },
});
