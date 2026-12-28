/**
 * What the import page's client code reads from the preview module: the limits of one file and the sentence for a file over the size limit. They live here, with no import, because the preview module builds the
 * answer's zod schemas and a client file that imports it for these values ships zod in the page's first load (NFR-009: 200,000 bytes gzip; the page was 207.6 KB when it did). The preview module re-exports
 * them, so the server code and the tests read the same names, and `tests/unit/customer-import-client-graph.test.ts` fails if a client file reaches zod again.
 */

/**
 * The version of the preview's answer, of the confirm's answer and of the token (ADR-023 12.2.2): bumped when the shape of any of them, or a rule of the reader or the planner that can change a row's action or diff,
 * changes. It lives here because the page's client code checks it on every answer, and a client file may not import the preview module (zod). The preview module re-exports it.
 */
export const CUSTOMER_IMPORT_PREVIEW_VERSION = 2;

/** The limits of one import file (ASSUMPTION-87, DL-624 (5), NFR-038). The same numbers on both set-ups. */
export const CUSTOMER_IMPORT_MAX_FILE_BYTES = 1_048_576;
export const CUSTOMER_IMPORT_MAX_ROWS = 2_000;

/** How many merged ranges a refusal names; the rest are only counted (ADR-023 11.3 step 6b). */
export const CUSTOMER_IMPORT_MERGED_RANGES_NAMED = 5;

/** The sentence for a file over the size limit: the 413's title and the line under the drop zone (ADR-023 decision 11.3, ux-spec 0.48). */
export const IMPORT_FILE_TOO_LARGE_MESSAGE = 'The file is too large. The limit is 1 MB. Split the file and import each part.';
