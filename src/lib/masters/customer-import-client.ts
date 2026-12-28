import { ACCEPT_JSON, isRecord, sendJson, type Fetch, type Outcome, type Refusal } from '../api-client';

import { CUSTOMER_IMPORT_MAX_ROWS, CUSTOMER_IMPORT_PREVIEW_VERSION } from './customer-import-limits';
import type { CustomerImportPreview, ImportRefusal } from './customer-import-preview';
import type { CustomerImportResult } from './customer-import-result';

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
  'IMPORT_MERGED_CELLS',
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
    case 'IMPORT_MERGED_CELLS':
      return isStrings(value['ranges']) && typeof value['count'] === 'number' ? { code: 'IMPORT_MERGED_CELLS', ranges: value['ranges'], count: value['count'] } : null;
    default:
      return null;
  }
}

function isPreview(body: unknown): body is CustomerImportPreview {
  return (
    isRecord(body) &&
    body['version'] === CUSTOMER_IMPORT_PREVIEW_VERSION &&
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

export const CUSTOMER_IMPORT_CONFIRM_PATH = '/api/v1/customers/import/confirm';

/** The header that carries the preview's token. Its own spelling here, because the module that names it holds zod, which the page does not carry (NFR-009); a test holds the two equal. */
export const CONFIRM_TOKEN_HEADER = 'Import-Preview-Token';

/** What the screen can tell apart in an answer of the confirm (ux-spec 0.45, "What each answer of the server shows"). */
export type ConfirmRefusal =
  | { readonly kind: 'wrong-password' }
  | { readonly kind: 'locked' }
  /** 409 IMPORT_PREVIEW_EXPIRED: the screen is "Preview expired". */
  | { readonly kind: 'expired' }
  /** 409 IMPORT_PREVIEW_CHANGED, IMPORT_FILE_CHANGED or IMPORT_CONFLICT: the screen is "Preview out of date". */
  | { readonly kind: 'out-of-date' }
  /** 403: the person is no longer an Admin; the page is drawn again by the server as SCR-26. */
  | { readonly kind: 'forbidden' }
  /** 503, MALFORMED_UPLOAD and anything the screen has no words for: "Import failed". */
  | { readonly kind: 'failed' };

const FORBIDDEN_STATUS = 403;
const CONFLICT_STATUS = 409;
const OUT_OF_DATE_CODES: ReadonlySet<string> = new Set(['IMPORT_PREVIEW_CHANGED', 'IMPORT_FILE_CHANGED', 'IMPORT_CONFLICT']);

/** Which state of SCR-28 a refused confirm shows. The server's own words are not used: the screen has the sentences of the spec. */
export function confirmRefusalOf(httpStatus: number, code: string): ConfirmRefusal {
  if (code === 'STEP_UP_FAILED') return { kind: 'wrong-password' };
  if (code === 'STEP_UP_LOCKED') return { kind: 'locked' };
  if (httpStatus === CONFLICT_STATUS && code === 'IMPORT_PREVIEW_EXPIRED') return { kind: 'expired' };
  if (httpStatus === CONFLICT_STATUS && OUT_OF_DATE_CODES.has(code)) return { kind: 'out-of-date' };
  if (httpStatus === FORBIDDEN_STATUS) return { kind: 'forbidden' };
  return { kind: 'failed' };
}

function isResult(body: unknown): body is CustomerImportResult {
  return (
    isRecord(body) &&
    body['version'] === CUSTOMER_IMPORT_PREVIEW_VERSION &&
    typeof body['replayed'] === 'boolean' &&
    typeof body['previewId'] === 'string' &&
    typeof body['fileName'] === 'string' &&
    isRecord(body['previewed']) &&
    isRecord(body['applied']) &&
    Array.isArray(body['added']) &&
    Array.isArray(body['restored']) &&
    Array.isArray(body['skipped']) &&
    Array.isArray(body['warnings'])
  );
}

/**
 * `POST /api/v1/customers/import/confirm` (STORY-14.03): the multipart form `password`, `acknowledged`, `file` **in that order** (the server reads the password first and checks it before it takes the rest of the body), with
 * the preview's token in the header. The password goes in this one request and is kept nowhere. Nothing here decides anything: the server judges the password, the token, the file and the rows.
 */
export async function sendImportConfirm(input: { readonly file: File; readonly password: string; readonly acknowledged: string; readonly token: string }, doFetch: Fetch = fetch): Promise<Outcome<CustomerImportResult>> {
  const form = new FormData();
  form.append('password', input.password);
  form.append('acknowledged', input.acknowledged);
  form.append('file', input.file);
  return sendJson(doFetch, CUSTOMER_IMPORT_CONFIRM_PATH, { method: 'POST', headers: { ...ACCEPT_JSON, [CONFIRM_TOKEN_HEADER]: input.token }, body: form }, (body) => (isResult(body) ? body : null));
}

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
