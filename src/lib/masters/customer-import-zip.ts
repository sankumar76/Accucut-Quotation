import { CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES, CUSTOMER_IMPORT_MAX_ZIP_ENTRIES } from './customer-import-preview';

/**
 * The zip-directory pre-check of the customer import (STORY-14.02 AC-2; sizing r7 3.2; DL-645 (5); risk R-C4-3). An `.xlsx` is a zip archive. Before ExcelJS is given the bytes, this reads **only the
 * archive's directory**: the end-of-central-directory record at the end of the file, then the central directory it points at. It adds up the uncompressed sizes the directory declares and counts
 * its entries, and refuses a file that declares more than 20 MB or more than 64 entries. **It extracts nothing and writes nothing**: there is no `Extract`, no temporary file and no path anywhere
 * (DL-645 (5): "It must never extract an uploaded archive to disk"). It needs no new dependency.
 *
 * The directory is the archive's own claim, and a hostile archive can lie about it. This check is the cheap refusal of an honest, oversized file; the backstop against a lying directory is the
 * thread the workbook is read in, which has a ceiling on its heap and on its time and ends alone (`thread-runner.ts`).
 *
 * Entry **names** are not read and no entry is opened here, so a name with `../` in it, or one that only shares a prefix with another, has no effect: nothing is ever resolved against a file system.
 * A zip64 archive (a 4 GB size, or 65,535 entries or more) is refused, because no workbook the import accepts can need it under a 1 MB cap.
 */

export type ZipVerdict =
  | { readonly ok: true; readonly entries: number; readonly declaredBytes: number }
  | { readonly ok: false; readonly reason: 'not-a-zip' | 'damaged' | 'too-many-entries' | 'too-large' };

const END_RECORD_SIGNATURE = 0x06054b50;
const END_RECORD_LENGTH = 22;
/** The comment after the end record is at most 65,535 bytes, so the record is within this many bytes of the end. */
const MAX_COMMENT = 0xffff;
const ENTRY_SIGNATURE = 0x02014b50;
const ENTRY_FIXED_LENGTH = 46;
const ZIP64_16 = 0xffff;
const ZIP64_32 = 0xffffffff;

const notAZip: ZipVerdict = { ok: false, reason: 'not-a-zip' };
const damaged: ZipVerdict = { ok: false, reason: 'damaged' };

/** Finds the end-of-central-directory record, scanning back from the end of the file. `-1` when there is none. */
function findEndRecord(view: DataView): number {
  const last = view.byteLength - END_RECORD_LENGTH;
  const first = Math.max(0, last - MAX_COMMENT);
  for (let at = last; at >= first; at -= 1) {
    if (view.getUint32(at, true) === END_RECORD_SIGNATURE) return at;
  }
  return -1;
}

export function checkZipDirectory(bytes: Uint8Array): ZipVerdict {
  if (bytes.byteLength < END_RECORD_LENGTH) return notAZip;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = findEndRecord(view);
  if (end < 0) return notAZip;

  const entries = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  const directoryOffset = view.getUint32(end + 16, true);
  if (entries === ZIP64_16 || directorySize === ZIP64_32 || directoryOffset === ZIP64_32) return { ok: false, reason: 'too-large' };
  if (entries > CUSTOMER_IMPORT_MAX_ZIP_ENTRIES) return { ok: false, reason: 'too-many-entries' };
  if (directoryOffset + directorySize > end) return damaged;

  let at = directoryOffset;
  let declared = 0;
  for (let index = 0; index < entries; index += 1) {
    if (at + ENTRY_FIXED_LENGTH > end || view.getUint32(at, true) !== ENTRY_SIGNATURE) return damaged;
    const uncompressed = view.getUint32(at + 24, true);
    if (uncompressed === ZIP64_32) return { ok: false, reason: 'too-large' };
    declared += uncompressed;
    if (declared > CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES) return { ok: false, reason: 'too-large' };
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    at += ENTRY_FIXED_LENGTH + nameLength + extraLength + commentLength;
  }
  return { ok: true, entries, declaredBytes: declared };
}

/** One entry of the archive as the central directory describes it, with where its compressed bytes start. Names are never read. */
export interface ZipEntryRecord {
  readonly method: number;
  readonly compressedSize: number;
  /** Where the local header of the entry starts. */
  readonly localOffset: number;
}

export type ZipEntryList = { readonly ok: true; readonly entries: ReadonlyArray<ZipEntryRecord>; readonly directoryOffset: number } | { readonly ok: false };

const LOCAL_SIGNATURE = 0x04034b50;
const LOCAL_FIXED_LENGTH = 30;

/**
 * The entries of the archive, read from the central directory the same way `checkZipDirectory` reads it (the end record, then the directory; no name is read and nothing is opened). It is for the running
 * inflate cap (`inflate-within-budget.ts`), which must find each entry's compressed bytes. The sizes it returns are the directory's claims about the **compressed** bytes, which are bounded by the file
 * (at most 1 MB), so a lie there can only point inside the file: it is checked against the file's length before it is used.
 */
export function listZipEntries(bytes: Uint8Array): ZipEntryList {
  if (bytes.byteLength < END_RECORD_LENGTH) return { ok: false };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = findEndRecord(view);
  if (end < 0) return { ok: false };
  const count = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  const directoryOffset = view.getUint32(end + 16, true);
  if (count === ZIP64_16 || directorySize === ZIP64_32 || directoryOffset === ZIP64_32 || count > CUSTOMER_IMPORT_MAX_ZIP_ENTRIES || directoryOffset + directorySize > end) return { ok: false };

  const entries: ZipEntryRecord[] = [];
  let at = directoryOffset;
  for (let index = 0; index < count; index += 1) {
    if (at + ENTRY_FIXED_LENGTH > end || view.getUint32(at, true) !== ENTRY_SIGNATURE) return { ok: false };
    const compressedSize = view.getUint32(at + 20, true);
    const localOffset = view.getUint32(at + 42, true);
    if (compressedSize === ZIP64_32 || localOffset === ZIP64_32) return { ok: false };
    entries.push({ method: view.getUint16(at + 10, true), compressedSize, localOffset });
    at += ENTRY_FIXED_LENGTH + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return { ok: true, entries, directoryOffset };
}

/** Where the compressed bytes of an entry start, from its local header (whose own name and extra lengths may differ from the directory's), or `-1` when the header is not there. */
export function entryDataStart(bytes: Uint8Array, entry: ZipEntryRecord): number {
  if (entry.localOffset + LOCAL_FIXED_LENGTH > bytes.byteLength) return -1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(entry.localOffset, true) !== LOCAL_SIGNATURE) return -1;
  return entry.localOffset + LOCAL_FIXED_LENGTH + view.getUint16(entry.localOffset + 26, true) + view.getUint16(entry.localOffset + 28, true);
}
