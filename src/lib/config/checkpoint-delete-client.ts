import { JSON_HEADERS, sendJson, type Fetch, type Outcome } from '../api-client';

/**
 * The browser's side of the delete of a checkpoint (SCR-21; CR-03 C3-7, AQP-675): `DELETE /api/v1/config/checkpoints/{id}` with the Admin's password in the body. Nothing here decides anything: who may call, whether the
 * checkpoint is there or is the original configuration, whether another change holds it and whether the password is right are the server's, and this file only turns its answer into a value the screen can show. It keeps
 * no password: it takes it as an argument, puts it in the body of the one request, and the caller drops it after the answer. The answer is 204 with no body, so success carries no value.
 */

const CHECKPOINTS_PATH = '/api/v1/config/checkpoints';

/**
 * A wrong password (422 `STEP_UP_FAILED`), a block (429 `STEP_UP_LOCKED`), a checkpoint that another change holds (409 `CHECKPOINT_BUSY`), the original configuration (409 `CHECKPOINT_PROTECTED`) and a checkpoint that is
 * not in the list (404 `CHECKPOINT_NOT_FOUND`) arrive as refusals with the server's sentence.
 */
export function deleteCheckpoint(checkpointId: string, password: string, doFetch: Fetch = fetch): Promise<Outcome<true>> {
  return sendJson(doFetch, `${CHECKPOINTS_PATH}/${encodeURIComponent(checkpointId)}`, { method: 'DELETE', headers: JSON_HEADERS, body: JSON.stringify({ password }) }, () => true as const);
}
