import { getEstimateStatusService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { estimateIdParamsSchema } from '@/server/views/schemas/estimates';
import { sendBackAnswerSchema, unlockBodySchema } from '@/server/views/schemas/unlock';

/**
 * `POST /api/v1/estimates/{id}/send-back` (CR-02 AQP-521, DL-523; architecture section 4.12 a: A L, no step-up): a Lead or an Admin sends a PREPARED estimate back to the Engineer with a reason. It becomes a Draft, the task is
 * in the Engineer's Open queue again (a Draft is open: the queue follows the status), and its figures are cleared (the inputs revision rises in the same transaction, so no figure is read until it is calculated again). Lead and
 * Admin only, so `withRoute` refuses an Engineer with the fixed 403 **before the ID is looked at** (CR-33, NFR-002), and a signed-out caller is a 401 before that; the service checks the role again.
 *
 * The body is `{ reason }`, the reason of an unlock by the same rule (`checkUnlockReason`: 1 to 500 code points once trimmed, no hidden character), otherwise 422 under `reason`. Then, under the estimate's row lock in **one
 * transaction**: 404 (no such estimate), 409 `ESTIMATE_IGNORED` (an ignored estimate), 409 with the state machine's code (`ESTIMATE_NOT_PREPARED` from a Draft, `ESTIMATE_APPROVED_IS_LOCKED` from an Approved or a Quoted
 * estimate; a send-back racing an approval queues on the lock and the second is this 409, so only one wins). A refusal writes nothing, not even an audit entry. A request that passes every check moves the estimate to DRAFT,
 * clears its figures and records the audit entry `estimate.returned`, together or not at all.
 *
 * **The answer** is `{status}` and nothing else (NFR-002): no figure, no master value, rate or formula, and no ID.
 */
export const POST = withRoute({
  route: '/api/v1/estimates/[id]/send-back',
  method: 'POST',
  params: estimateIdParamsSchema,
  body: unlockBodySchema,
  output: sendBackAnswerSchema,
  handler: ({ user, params, body, requestId }) =>
    getEstimateStatusService().sendBack({ id: user.id, role: user.role }, params.id, { reason: body.reason, audit: { actorId: user.id, actorLabel: user.name, requestId } }),
});
