/**
 * What the import page's client code reads from the preview module: the limits of one file and the sentence for a file over the size limit. They live here, with no import, because the preview module builds the
 * answer's zod schemas and a client file that imports it for these values ships zod in the page's first load (NFR-009: 200,000 bytes gzip; the page was 207.6 KB when it did). The preview module re-exports
 * them, so the server code and the tests read the same names, and `tests/unit/customer-import-client-graph.test.ts` fails if a client file reaches zod again.
 */

/**
 * Bumped when the shape of the answer or of the token changes, so a screen and a server of two releases never read each other's shape as their own. **2** since ADR-023 decision 12.2 (2026-12-15): the token
 * gained `intents`. Here, with no import, because the page's client code checks the answer's `version` with it (a literal in the client would drift from the server's number).
 */
export const CUSTOMER_IMPORT_PREVIEW_VERSION = 2;

/** The limits of one import file (ASSUMPTION-87, DL-624 (5), NFR-038). The same numbers on both set-ups. */
export const CUSTOMER_IMPORT_MAX_FILE_BYTES = 1_048_576;
export const CUSTOMER_IMPORT_MAX_ROWS = 2_000;

/** The sentence for a file over the size limit: the 413's title and the line under the drop zone (ADR-023 decision 11.3, ux-spec 0.48). */
export const IMPORT_FILE_TOO_LARGE_MESSAGE = 'The file is too large. The limit is 1 MB. Split the file and import each part.';
