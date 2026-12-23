import { getConfigRevertPreviewService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { checkpointIdParamsSchema } from '@/server/views/schemas/config-checkpoints';
import { revertPreviewAnswerSchema } from '@/server/views/schemas/config-revert-preview';

/**
 * `GET /api/v1/config/checkpoints/{id}/revert-preview` (CR-03, AQP-672 C3-3b; ADR-022 Addendum 1 points 1, 2 and 5; AC-CR3-8, AC-CR3-12, AC-CR3-13, AC-CR3-15; NFR-002, NFR-033): what a revert to this checkpoint would
 * change, for the dialog of SCR-21, before the Admin types a password. The Admin alone, so `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before the checkpoint is looked at.
 *
 * **It writes nothing and asks for nothing**: no password, no step-up try, no lock, no audit entry, in one `REPEATABLE READ READ ONLY` transaction. It runs the plan the revert runs, so its list counts are the revert's.
 * A refusal and a revert with nothing to change are facts about the state: a 200 with `outcome` `refused` or `nothing-to-revert`. The only errors are 401, 403, 404 `CHECKPOINT_NOT_FOUND` (unknown or hidden: the
 * same answer) and the 503 `DATABASE_BUSY`. The answer holds names, version numbers and counts, and `base.masterState`, an opaque hash that is never shown, parsed or logged; no rate, price, formula or value.
 */
export const GET = withRoute({
  route: '/api/v1/config/checkpoints/[id]/revert-preview',
  method: 'GET',
  params: checkpointIdParamsSchema,
  output: revertPreviewAnswerSchema,
  handler: ({ user, params, requestId }) => getConfigRevertPreviewService().previewRevert({ user, requestId }, params.id),
});
