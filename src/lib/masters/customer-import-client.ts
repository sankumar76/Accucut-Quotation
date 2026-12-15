import { ACCEPT_JSON, isRecord, sendJson, type Fetch, type Outcome, type Refusal } from '../api-client';

import { CUSTOMER_IMPORT_MAX_ROWS } from './customer-import-limits';
import type { CustomerImportPreview, ImportRefusal } from './customer-import-preview';

/**
 * The browser's side of the customer import's preview (STORY-14.02, SCR-28; `POST /api/v1/customers/import/preview`): send the file and read the answer. Nothing here decides anything: the file's
 * type, size and content are checked by the server, and this file only turns its answer into something the screen can show. It has no zod (the page does not carry it, NFR-009): the answer's shape is
 * checked with a plain guard, and an answer of the wrong shape is a failure, not a crash. The answer is never logged and never stored by the browser: the screen holds it in memory.
 */

export const CUSTOMER_IMPORT_PREVIEW_PATH = '/api/v1/customers/import/preview';

/** What the screen can tell apart in a refused preview. */
export type PreviewRefusal =
  | { readonly kind: 'file'; readonly refusal: ImportRefusal }
  | { readonly kind: 'too-large' }
  | { readonly kind: 'malformed-upload' }
  | { readonly kind: 'busy' }
  | { readonly kind: 'other'; readonly title: string };

const REFUSAL_CODES: ReadonlySet<string> = new Set([
  'IMPORT_FILE_UNREADABLE',
  'IMPORT_TOO_MANY_ROWS',
  'IMPORT_SHEET_MISSING',
  'IMPORT_NO_ROWS',
  'IMPORT_HEADING_MISSING',
  'IMPORT_HEADING_TWICE',
  'IMPORT_COLUMN_UNNAMED',
]);

const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((entry) => typeof entry === 'string');

/** The refusal the server sent in the problem body's `refusal` member, if it has the shape of one. */
export function toImportRefusal(value: unknown): ImportRefusal | null {
  if (!isRecord(value) || typeof value['code'] !== 'string' || !REFUSAL_CODES.has(value['code'])) return null;
  switch (value['code']) {
    case 'IMPORT_FILE_UNREADABLE':
    case 'IMPORT_NO_ROWS':
      return { code: value['code'] };
    case 'IMPORT_TOO_MANY_ROWS':
      return typeof value['rows'] === 'number' && value['limit'] === CUSTOMER_IMPORT_MAX_ROWS ? { code: 'IMPORT_TOO_MANY_ROWS', rows: value['rows'], limit: CUSTOMER_IMPORT_MAX_ROWS } : null;
    case 'IMPORT_SHEET_MISSING':
      return isStrings(value['sheetNames']) ? { code: 'IMPORT_SHEET_MISSING', sheetNames: value['sheetNames'] } : null;
    case 'IMPORT_HEADING_MISSING':
      return isStrings(value['missing']) && isStrings(value['extra']) ? { code: 'IMPORT_HEADING_MISSING', missing: value['missing'], extra: value['extra'] } : null;
    case 'IMPORT_HEADING_TWICE':
      return isStrings(value['headings']) ? { code: 'IMPORT_HEADING_TWICE', headings: value['headings'], ...(value['synonymPair'] === true ? { synonymPair: true as const } : {}) } : null;
    case 'IMPORT_COLUMN_UNNAMED':
      return isStrings(value['columns']) ? { code: 'IMPORT_COLUMN_UNNAMED', columns: value['columns'] } : null;
    default:
      return null;
  }
}

function isPreview(body: unknown): body is CustomerImportPreview {
  return (
    isRecord(body) &&
    // The version of the answer (`CUSTOMER_IMPORT_PREVIEW_VERSION`, in the preview module that builds zod and so is not imported here): `tests/unit/customer-import-client.test.ts` fails if the two differ.
    body['version'] === 2 &&
    typeof body['token'] === 'string' &&
    typeof body['previewId'] === 'string' &&
    typeof body['expiresAt'] === 'string' &&
    isRecord(body['totals']) &&
    isRecord(body['howRead']) &&
    Array.isArray(body['rows'])
  );
}

/** What the screen shows for a refusal of the preview call. */
export function previewRefusalOf(code: string, title: string, body: Readonly<Record<string, unknown>>): PreviewRefusal {
  if (code === 'IMPORT_FILE_TOO_LARGE') return { kind: 'too-large' };
  if (code === 'MALFORMED_UPLOAD') return { kind: 'malformed-upload' };
  if (code === 'EXPORT_BUSY') return { kind: 'busy' };
  const refusal = toImportRefusal(body['refusal']);
  return refusal === null ? { kind: 'other', title } : { kind: 'file', refusal };
}

const SERVICE_UNAVAILABLE = 503;
const BUSY_CODE = 'EXPORT_BUSY';

/**
 * `POST /api/v1/customers/import/preview`: the one file as a multipart form under the name `file`. The browser sets the content type, its boundary and its own `Origin`.
 *
 * The shared `sendJson` reads every 5xx but 502 as a failure, which is right for a fault and wrong for the one 503 that is a refusal: both places of the export pool are in use (`EXPORT_BUSY`, with `Retry-After`,
 * SQR-583-01). So this call watches the answers passing through `fetch`, and when a 503 carries that code it returns it as a refusal; every other answer is `sendJson`'s own, including the end of a session.
 */
export async function sendImportPreview(file: File, doFetch: Fetch = fetch): Promise<Outcome<CustomerImportPreview>> {
  const form = new FormData();
  form.append('file', file);
  const seen: { busy: Refusal | null } = { busy: null };
  const watching: Fetch = async (input, init) => {
    const response = await doFetch(input, init);
    if (response.status === SERVICE_UNAVAILABLE) {
      const body: unknown = await response.clone().json().catch(() => undefined);
      if (isRecord(body) && body['code'] === BUSY_CODE && typeof body['title'] === 'string') {
        seen.busy = { status: 'refused', httpStatus: SERVICE_UNAVAILABLE, code: BUSY_CODE, title: body['title'], fields: {}, body };
      }
    }
    return response;
  };
  const outcome = await sendJson(watching, CUSTOMER_IMPORT_PREVIEW_PATH, { method: 'POST', headers: ACCEPT_JSON, body: form }, (body) => (isPreview(body) ? body : null));
  return outcome.status === 'failed' && seen.busy !== null ? seen.busy : outcome;
}
