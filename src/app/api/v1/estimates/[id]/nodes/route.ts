import { getEstimateService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { addedNodeSchema, addNodeBodySchema, estimateIdParamsSchema } from '@/server/views/schemas';

/**
 * `POST /api/v1/estimates/{id}/nodes` (STORY-05.02 AC-1, AC-5, AC-7; architecture section 6 "Node"): add a part with empty inputs: the body is `{ parentId, nodeKind }` (CR-01 item 3A, AQP-403), a row of that kind added **last** under the parent (null: the top level, where only a MAIN_ASSEMBLY may go). A kind the parent's kind does not allow (`ALLOWED_CHILDREN`) is 422 under `nodeKind` with code `NODE_KIND_NOT_ALLOWED`, and the tree is unchanged. It replaces the old `item`, `sub-part` and `beside` union. An Admin and a Lead may add to any estimate, an Engineer only to their own, while this person may change its inputs (`assertEditable`: a draft for an Engineer, their own only; a draft or a prepared estimate for a Lead or an Admin; never an approved one). An estimate that already holds `MAX_PARTS_PER_ESTIMATE` parts refuses with 422 `TREE_FULL`, and an add that would put a row deeper than `MAX_TREE_DEPTH` (10) levels with 422 `TREE_TOO_DEEP`. The Sl. No is not stored: the
 * answer carries the new part's ID and the tree, from which it is read. Adding is an input change, so `inputs_revision` rises in the same transaction.
 */
export const POST = withRoute({
  route: '/api/v1/estimates/[id]/nodes',
  method: 'POST',
  status: 201,
  params: estimateIdParamsSchema,
  body: addNodeBodySchema,
  output: addedNodeSchema,
  handler: async ({ user, requestId, params, body }) => {
    const added = await getEstimateService().addPart({ id: user.id, role: user.role }, params.id, body, { actorId: user.id, actorLabel: user.name, requestId });
    return { nodeId: added.nodeId, nodes: [...added.nodes] };
  },
});
