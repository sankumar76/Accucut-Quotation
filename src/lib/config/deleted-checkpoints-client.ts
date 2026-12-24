import { ACCEPT_JSON, isRecord, JSON_HEADERS, sendJson, type Fetch, type Outcome } from '../api-client';

/**
 * The browser's side of the Deleted checkpoints routes (SCR-21 "Deleted checkpoints"; CR-03, AQP-678): the list and the restore. Nothing here decides anything: who may call, whether the checkpoint is still there,
 * whether the password is right and whether another change holds the checkpoint are the server's, and this file only turns its answers into values the screen can show. It has no zod (NFR-009), and it keeps no
 * password: the restore takes it as an argument, puts it in the body of the one request, and the caller drops it after the answer.
 */

/** A deleted checkpoint as the screen lists it. `matchesCurrent` is the server's: the screen compares nothing. */
export interface DeletedCheckpointRow {
  readonly id: string;
  readonly name: string;
  readonly versionNumber: number;
  /** An ISO 8601 instant in UTC; the screen shows IST. */
  readonly savedAt: string;
  /** `null` for a checkpoint no person saved. */
  readonly savedBy: string | null;
  readonly deletedAt: string;
  readonly deletedBy: string;
  readonly kind: 'MANUAL' | 'AUTO_BEFORE_REVERT';
  readonly scope: 'configuration-and-masters' | 'configuration-only';
  /** The server's own answer: this checkpoint holds the configuration and the master data as they are now. */
  readonly matchesCurrent: boolean;
}

/** What a restore answered: the checkpoint as the main list shows it, of which the screen keeps the name for its notice. */
export interface RestoredCheckpoint {
  readonly id: string;
  readonly name: string;
}

const DELETED_PATH = '/api/v1/config/checkpoints/deleted';

/** What a permanent delete answers: nothing (204). The value only says it worked. */
export type Purged = true;

const isText = (value: unknown): value is string => typeof value === 'string';
const isWholeNumber = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

function readRow(value: unknown): DeletedCheckpointRow | null {
  if (!isRecord(value)) return null;
  const { id, name, versionNumber, savedAt, savedBy, deletedAt, deletedBy, kind, scope, matchesCurrent } = value;
  if (!isText(id) || !isText(name) || !isWholeNumber(versionNumber) || !isText(savedAt) || !(savedBy === null || isText(savedBy)) || !isText(deletedAt) || !isText(deletedBy)) return null;
  if (kind !== 'MANUAL' && kind !== 'AUTO_BEFORE_REVERT') return null;
  if (scope !== 'configuration-and-masters' && scope !== 'configuration-only') return null;
  if (typeof matchesCurrent !== 'boolean') return null;
  return { id, name, versionNumber, savedAt, savedBy, deletedAt, deletedBy, kind, scope, matchesCurrent };
}

function readRows(body: unknown): ReadonlyArray<DeletedCheckpointRow> | null {
  if (!isRecord(body) || !Array.isArray(body['checkpoints'])) return null;
  const rows = body['checkpoints'].map(readRow);
  return rows.every((row): row is DeletedCheckpointRow => row !== null) ? rows : null;
}

function readRestored(body: unknown): RestoredCheckpoint | null {
  const checkpoint = isRecord(body) ? body['checkpoint'] : undefined;
  return isRecord(checkpoint) && isText(checkpoint['id']) && isText(checkpoint['name']) ? { id: checkpoint['id'], name: checkpoint['name'] } : null;
}

/** `GET /api/v1/config/checkpoints/deleted`: every deleted checkpoint, newest deleted first. */
export function listDeletedCheckpoints(doFetch: Fetch = fetch): Promise<Outcome<ReadonlyArray<DeletedCheckpointRow>>> {
  return sendJson(doFetch, DELETED_PATH, { method: 'GET', headers: ACCEPT_JSON }, readRows);
}

/**
 * `POST /api/v1/config/checkpoints/deleted/{id}/restore` with the Admin's password. A wrong password (422 `STEP_UP_FAILED`), a block (429 `STEP_UP_LOCKED`), a checkpoint another change holds (409
 * `CHECKPOINT_BUSY`) and a checkpoint that is no longer deleted (404 `CHECKPOINT_NOT_FOUND`) arrive as refusals with the server's sentence.
 */
export function restoreDeletedCheckpoint(id: string, password: string, doFetch: Fetch = fetch): Promise<Outcome<RestoredCheckpoint>> {
  return sendJson(doFetch, `${DELETED_PATH}/${encodeURIComponent(id)}/restore`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ password }) }, readRestored);
}

/**
 * `DELETE /api/v1/config/checkpoints/deleted/{id}` with the Admin's password in the body (CR-03, AQP-679): the permanent delete. The answers are the restore's, with the same codes: a wrong password (422 `STEP_UP_FAILED`), a
 * block (429 `STEP_UP_LOCKED`), a checkpoint another change holds (409 `CHECKPOINT_BUSY`) and a checkpoint that is no longer deleted (404 `CHECKPOINT_NOT_FOUND`). A success has no body (204).
 */
export function purgeDeletedCheckpoint(id: string, password: string, doFetch: Fetch = fetch): Promise<Outcome<Purged>> {
  return sendJson(doFetch, `${DELETED_PATH}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: JSON_HEADERS, body: JSON.stringify({ password }) }, (body) => (body === undefined ? true : null));
}
