import type { HttpMethod } from '../../src/server/http/route-manifest';

import { HARNESS_PASSWORD } from './harness-password';
import type { ValidCall } from './route-calls';

/**
 * The valid calls of the checkpoint and revert routes (STORY-08.06 AC-9), kept apart because `route-calls.ts` is at its line limit. Each is the call that **stores nothing and answers the same at every state of the
 * harness and of a real database**, for the one role that may make it:
 *   - `GET /config/checkpoints` is a read, 200;
 *   - `POST /config/checkpoints` with an empty name is refused 422 "Enter a name for this checkpoint." by content before anything is stored, so the call repeats as often as the scan needs;
 *   - `POST /config/checkpoints/{id}/revert` names a checkpoint that does not exist: 404 `CHECKPOINT_NOT_FOUND` before any base is compared, any password is asked for or anything stored (CR-03).
 *   - `DELETE /config/checkpoints/{id}` names a checkpoint that is none: 404 `CHECKPOINT_NOT_FOUND` before any password is asked for, so nothing is hidden and the call repeats at every state of the harness (CR-03 C3-7).
 * A save that really writes, the password step and the other refusals are `config-checkpoint-routes.test.ts`'s and `tests/integration/config/checkpoints-revert.test.ts`'s. The answers name checkpoints and
 * versions: Admin only, and the scan reads the refusals.
 */

/** The ID of the first configuration version of the harness's in-memory world (`fake-config.ts`'s `FAKE_CONFIG_VERSION_ID`, written out because the Playwright process lists these recipes and cannot load the registry). */
const FIRST_VERSION_ID = '00000000-0000-4000-8000-0ccc0000f001';
/** A well formed ID that no checkpoint has, in the harness and in a real database. */
const UNKNOWN_CHECKPOINT_ID = '00000000-0000-4000-8000-0ddd0000dead';

export function checkpointCall(method: HttpMethod, path: string): ValidCall | undefined {
  switch (`${method} ${path}`) {
    case 'GET /api/v1/config/checkpoints':
      return { id: FIRST_VERSION_ID, status: 200 };
    case 'POST /api/v1/config/checkpoints':
      return { id: FIRST_VERSION_ID, body: { name: '' }, status: 422 };
    // CR-03 C3-8: the list of the deleted checkpoints is a read, 200; a restore of an ID that is no deleted checkpoint is refused 404 before the password is asked for, so it repeats as often as the scan needs.
    case 'GET /api/v1/config/checkpoints/deleted':
      return { id: FIRST_VERSION_ID, status: 200 };
    case 'POST /api/v1/config/checkpoints/deleted/[id]/restore':
      return { id: FIRST_VERSION_ID, body: { password: HARNESS_PASSWORD }, status: 404 };
    // CR-03 C3-9: a permanent delete of an ID that is no deleted checkpoint is refused 404 before the password is asked for, like a restore.
    case 'DELETE /api/v1/config/checkpoints/deleted/[id]':
      return { id: FIRST_VERSION_ID, body: { password: HARNESS_PASSWORD }, status: 404 };
    case 'POST /api/v1/config/checkpoints/[id]/revert':
      return { id: UNKNOWN_CHECKPOINT_ID, body: { password: HARNESS_PASSWORD, baseVersion: 1, baseMasterState: null }, status: 404 };
    case 'GET /api/v1/config/checkpoints/[id]/revert-preview':
      return { id: UNKNOWN_CHECKPOINT_ID, status: 404 };
    case 'DELETE /api/v1/config/checkpoints/[id]':
      return { id: UNKNOWN_CHECKPOINT_ID, body: { password: HARNESS_PASSWORD }, status: 404 };
    default:
      return undefined;
  }
}
