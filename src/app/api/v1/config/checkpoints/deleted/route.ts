import { getDeletedCheckpointService } from '@/server/composition';
import { withRoute } from '@/server/http/with-route';
import { deletedCheckpointsSchema } from '@/server/views/schemas/config-checkpoints';

/**
 * `GET /api/v1/config/checkpoints/deleted` (CR-03, AQP-678; FR-142; ADR-022 Addendum 2 point 3): every deleted checkpoint, newest deleted first, with when it was saved and deleted and by whom, what it holds, and whether it
 * matches the state the portal is in now (`matchesCurrent`, decided by the server with the function the main list uses). No body, no password, no lock and no audit entry: reading changes nothing. The Admin alone, so
 * `withRoute` answers a Lead and an Engineer with the fixed 403 and a signed-out caller 401 before anything is read. The answer holds no snapshot, no formula and no rate (NFR-002), and no name-clash state: a name is
 * unique across the list and Deleted checkpoints together (DL-959).
 */
export const GET = withRoute({
  route: '/api/v1/config/checkpoints/deleted',
  method: 'GET',
  output: deletedCheckpointsSchema,
  handler: ({ user, requestId }) => getDeletedCheckpointService().listDeletedCheckpoints({ user, requestId }),
});
