import { ACCEPT_JSON, isRecord, sendJson, type Fetch, type Outcome } from '../api-client';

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
      return isStrings(value['headings']) ? { code: 'IMPORT_HEADING_TWICE', headings: value['headings'] } : null;
    case 'IMPORT_COLUMN_UNNAMED':
      return isStrings(value['columns']) ? { code: 'IMPORT_COLUMN_UNNAMED', columns: value['columns'] } : null;
    default:
      return null;
  }
}

function isPreview(body: unknown): body is CustomerImportPreview {
  return (
    isRecord(body) &&
    body['version'] === 1 &&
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

/** `POST /api/v1/customers/import/preview`: the one file as a multipart form under the name `file`. The browser sets the content type, its boundary and its own `Origin`. */
export function sendImportPreview(file: File, doFetch: Fetch = fetch): Promise<Outcome<CustomerImportPreview>> {
  const form = new FormData();
  form.append('file', file);
  return sendJson(doFetch, CUSTOMER_IMPORT_PREVIEW_PATH, { method: 'POST', headers: ACCEPT_JSON, body: form }, (body) => (isPreview(body) ? body : null));
}
