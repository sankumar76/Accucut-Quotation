import { inflateRawSync } from 'node:zlib';

import { listZipEntries } from '../../lib/masters/customer-import-zip';
import { CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES } from '../../lib/masters/customer-import-preview';

/**
 * The running inflate cap of the customer import (STORY-14.02 AC-2; sizing r7 3.2; DL-645 (5); risk R-C4-3). The directory of a zip states each entry's uncompressed size, and a hostile archive lies about
 * it, so the directory check alone does not bound what ExcelJS will inflate. **Before `workbook.xlsx.load`, every entry is inflated here with a ceiling on its output**: `zlib.inflateRawSync` with
 * `maxOutputLength` set to what is left of the budget, so a bomb is stopped at the cap and never built whole. The real total is then compared with `CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES` (20 MB).
 *
 * The output is thrown away: this is a check, and ExcelJS inflates the same entries again when the check has passed (a second pass over at most 20 MB in a thread that is already bounded in heap and time).
 * It uses Node's own `zlib` and no archive library, **extracts nothing and writes nothing**: there is no `Extract`, no path and no temporary file (DL-645 (5)). Entry names are not read.
 * The entries come from the one strict listing (`listZipEntries`), so this cap and the directory check read the same archive. A method other than "stored" and "deflated" and a damaged entry fail the check, as does any
 * layout the listing refuses, and the caller answers "cannot be opened" for each.
 */

export type InflateVerdict = { readonly ok: true; readonly totalBytes: number } | { readonly ok: false };

const STORED = 0;
const DEFLATED = 8;
const refuse: InflateVerdict = { ok: false };

export function inflateWithinBudget(bytes: Uint8Array, budget: number = CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES): InflateVerdict {
  const listed = listZipEntries(bytes);
  if (!listed.ok) return refuse;

  let total = 0;
  for (const entry of listed.entries) {
    // The strict listing has already checked that this entry's bytes lie inside the file, before the directory, and overlap no other entry's.
    const compressed = bytes.subarray(entry.dataStart, entry.dataEnd);

    let produced: number;
    if (entry.method === STORED) {
      produced = compressed.byteLength;
    } else if (entry.method === DEFLATED) {
      try {
        // `maxOutputLength` must be at least 1, and an entry that inflates to nothing at an exhausted budget is still nothing: the total check below decides.
        produced = inflateRawSync(compressed, { maxOutputLength: Math.max(1, budget - total) }).byteLength;
      } catch {
        // Over the cap (ERR_BUFFER_TOO_LARGE) or not valid deflate data: either way the file cannot be opened. No detail is kept (it could hold a name).
        return refuse;
      }
    } else {
      return refuse;
    }
    total += produced;
    if (total > budget) return refuse;
  }
  return { ok: true, totalBytes: total };
}
