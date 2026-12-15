import { isRecord, type Fetch } from '../api-client';
import { handleSessionEnded } from '../auth/session-ended';
import { fileNameFrom, saveInBrowser, type SaveFile } from '../export/download-client';
import { customerListFileName } from '../export/customer-list-file-name';

import { CUSTOMER_COUNT_HEADER, CUSTOMER_LIST_DOWNLOAD_PATH } from './customer-list-download';

/**
 * The browser's side of the customer list's download (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6 and 0.11.8): one request, then the file is offered to the browser under the name the server gave. Nothing here decides
 * anything: who may download is the server's (the manifest row), and the file is built there. It ends in one of three ways the page draws: **ok** (the file was offered, with its name and the number of customers it
 * holds), **busy** (503 `EXPORT_BUSY`, which the server also answers when its audit entry could not be written or its transaction could not be committed, and 503 `DATABASE_BUSY`, when the database did not answer in time; no file was sent: "The portal is busy with other files"), or **failed** (anything else: "We could
 * not prepare the list"). It is fetched by a bare `import()` when a button is first pressed, so the page does not carry it (NFR-009).
 */

export type CustomerListOutcome =
  | { readonly status: 'ok'; readonly fileName: string; readonly count: number | null }
  | { readonly status: 'busy' }
  | { readonly status: 'failed' };

const BUSY_STATUS = 503;
/** The two 503 answers that mean "busy": the export pool is full or the entry could not be written (`EXPORT_BUSY`), and the database did not answer in time (`DATABASE_BUSY`). No file was sent in either. */
const BUSY_CODES: ReadonlySet<string> = new Set(['EXPORT_BUSY', 'DATABASE_BUSY']);
const DIGITS = /^\d{1,7}$/u;

/** The code of a problem answer, or an empty text; the session-ended rule is applied to it on the way. */
async function codeOf(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (!isRecord(body) || typeof body['code'] !== 'string') return '';
    handleSessionEnded(response.status, body['code']);
    return body['code'];
  } catch {
    return '';
  }
}

/** `GET /api/v1/customers/export`, then the file is offered under the server's name (or, if the header holds none we can trust, the name the server would give now, from the browser's clock). */
export async function downloadCustomerList(doFetch: Fetch = fetch, save: SaveFile = saveInBrowser, now: () => Date = () => new Date()): Promise<CustomerListOutcome> {
  let response: Response;
  try {
    response = await doFetch(CUSTOMER_LIST_DOWNLOAD_PATH, { credentials: 'same-origin', headers: { Accept: '*/*' } });
  } catch {
    return { status: 'failed' };
  }
  if (!response.ok) {
    const code = await codeOf(response);
    return response.status === BUSY_STATUS && BUSY_CODES.has(code) ? { status: 'busy' } : { status: 'failed' };
  }
  const fileName = fileNameFrom(response.headers.get('Content-Disposition')) ?? customerListFileName(now());
  const header = response.headers.get(CUSTOMER_COUNT_HEADER) ?? '';
  try {
    save(await response.blob(), fileName);
  } catch {
    return { status: 'failed' };
  }
  return { status: 'ok', fileName, count: DIGITS.test(header) ? Number(header) : null };
}
