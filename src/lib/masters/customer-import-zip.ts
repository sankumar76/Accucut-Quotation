import { CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES, CUSTOMER_IMPORT_MAX_ZIP_ENTRIES } from './customer-import-preview';

/**
 * The zip-directory check of the customer import (STORY-14.02 AC-2; sizing r7 3.2; DL-645 (5); risk R-C4-3). An `.xlsx` is a zip archive. Before ExcelJS is given the bytes, this reads **only the archive's
 * structure**: the end-of-central-directory record at the end of the file, the central directory it points at, and the local header of each entry (to find where its compressed bytes start). It adds up the
 * uncompressed sizes the directory declares and counts the entries, and refuses a file that declares more than 20 MB or more than 64 entries. **It extracts nothing and writes nothing**: there is no `Extract`,
 * no temporary file and no path anywhere (DL-645 (5): "It must never extract an uploaded archive to disk"). It needs no new dependency.
 *
 * **This check is strict, on purpose (security finding on 2dfdc91a, "a parser differential defeats the cap").** The loader is JSZip, inside ExcelJS, and a crafted archive could be laid out so that this check and
 * JSZip see different entries: the cap would count some, and the loader would inflate others. Option (b), enforcing the cap through JSZip itself, would need `jszip` as a direct dependency of the portal, which
 * is not one (it is a dependency of ExcelJS), and a new dependency needs an architect's decision. So the check refuses **every layout that is ambiguous**, and an honest file, which no tool lays out
 * ambiguously, is untouched:
 *   - the end record must be the last one, and its comment length must reach exactly to the end of the file (no bytes after the archive, no second end record hidden in a comment);
 *   - one disk only (a split archive is refused);
 *   - the central directory must start where the end record says and end exactly where the end record starts: no gap before the end record and no entry the count does not cover;
 *   - the first entry's local header must be at offset 0 (no stub or other bytes before the archive), and the entries' local data must not overlap or share an offset;
 *   - every compressed size and local header must lie inside the file.
 * A legitimate comment after the end record is accepted.
 *
 * The directory is still the archive's own claim about **uncompressed** sizes, and a hostile archive can lie about that. The check of the **real** sizes is the running inflate cap (`inflate-within-budget.ts`), which
 * reads the entries this function lists, and behind it the thread the workbook is read in, which has a ceiling on its heap and on its time (`thread-runner.ts`).
 *
 * Entry **names** are not read and no entry is opened here, so a name with `../` in it, or one that only shares a prefix with another, has no effect: nothing is ever resolved against a file system.
 * A zip64 archive (a 4 GB size, or 65,535 entries or more) is refused, because no workbook the import accepts can need it under a 1 MB cap.
 */

export type ZipFailure = 'not-a-zip' | 'damaged' | 'too-many-entries' | 'too-large';

export type ZipVerdict = { readonly ok: true; readonly entries: number; readonly declaredBytes: number } | { readonly ok: false; readonly reason: ZipFailure };

/** One entry of the archive as the central directory describes it, with where its compressed bytes are in the file. Names are never read. */
export interface ZipEntryRecord {
  readonly method: number;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
  /** Where the local header of the entry starts. */
  readonly localOffset: number;
  /** The compressed bytes are `bytes.subarray(dataStart, dataEnd)`. */
  readonly dataStart: number;
  readonly dataEnd: number;
}

export type ZipEntryList = { readonly ok: true; readonly entries: ReadonlyArray<ZipEntryRecord>; readonly declaredBytes: number } | { readonly ok: false; readonly reason: ZipFailure };

const END_RECORD_SIGNATURE = 0x06054b50;
const END_RECORD_LENGTH = 22;
/** The comment after the end record is at most 65,535 bytes, so the record is within this many bytes of the end. */
const MAX_COMMENT = 0xffff;
const ENTRY_SIGNATURE = 0x02014b50;
const ENTRY_FIXED_LENGTH = 46;
const LOCAL_SIGNATURE = 0x04034b50;
const LOCAL_FIXED_LENGTH = 30;
const ZIP64_16 = 0xffff;
const ZIP64_32 = 0xffffffff;

const fail = (reason: ZipFailure): { readonly ok: false; readonly reason: ZipFailure } => ({ ok: false, reason });

/** Finds the end-of-central-directory record, scanning back from the end of the file. `-1` when there is none. */
function findEndRecord(view: DataView): number {
  const last = view.byteLength - END_RECORD_LENGTH;
  const first = Math.max(0, last - MAX_COMMENT);
  for (let at = last; at >= first; at -= 1) {
    if (view.getUint32(at, true) === END_RECORD_SIGNATURE) return at;
  }
  return -1;
}

/** Where the compressed bytes of an entry start, from its local header (whose own name and extra lengths may differ from the directory's), or `-1` when the header is not there. */
function dataStartOf(view: DataView, localOffset: number): number {
  if (localOffset + LOCAL_FIXED_LENGTH > view.byteLength || view.getUint32(localOffset, true) !== LOCAL_SIGNATURE) return -1;
  return localOffset + LOCAL_FIXED_LENGTH + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
}

/** The entries of the archive, or why the archive is refused. Strict: see the file's comment. Both `checkZipDirectory` and the running inflate cap read the archive through this one function. */
export function listZipEntries(bytes: Uint8Array): ZipEntryList {
  if (bytes.byteLength < END_RECORD_LENGTH) return fail('not-a-zip');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = findEndRecord(view);
  if (end < 0) return fail('not-a-zip');

  const count = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  const directoryOffset = view.getUint32(end + 16, true);
  if (count === ZIP64_16 || directorySize === ZIP64_32 || directoryOffset === ZIP64_32) return fail('too-large');
  if (count > CUSTOMER_IMPORT_MAX_ZIP_ENTRIES) return fail('too-many-entries');
  // One disk; the comment reaches exactly to the end of the file; the directory fills exactly the space before the end record.
  if (view.getUint16(end + 4, true) !== 0 || view.getUint16(end + 6, true) !== 0 || view.getUint16(end + 8, true) !== count) return fail('damaged');
  if (end + END_RECORD_LENGTH + view.getUint16(end + 20, true) !== view.byteLength) return fail('damaged');
  if (directoryOffset + directorySize !== end) return fail('damaged');

  const entries: ZipEntryRecord[] = [];
  let at = directoryOffset;
  let declared = 0;
  for (let index = 0; index < count; index += 1) {
    if (at + ENTRY_FIXED_LENGTH > end || view.getUint32(at, true) !== ENTRY_SIGNATURE) return fail('damaged');
    const compressedSize = view.getUint32(at + 20, true);
    const uncompressedSize = view.getUint32(at + 24, true);
    const localOffset = view.getUint32(at + 42, true);
    if (compressedSize === ZIP64_32 || uncompressedSize === ZIP64_32 || localOffset === ZIP64_32) return fail('too-large');
    const dataStart = dataStartOf(view, localOffset);
    if (dataStart < 0 || dataStart + compressedSize > directoryOffset) return fail('damaged');
    declared += uncompressedSize;
    entries.push({ method: view.getUint16(at + 10, true), compressedSize, uncompressedSize, localOffset, dataStart, dataEnd: dataStart + compressedSize });
    at += ENTRY_FIXED_LENGTH + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  // No entry the count does not cover: the directory ends exactly where the end record starts.
  if (at !== end) return fail('damaged');

  // The first local header is at offset 0 (nothing before the archive), and no entry's local header or data overlaps another's or shares its offset.
  const byOffset = [...entries].sort((a, b) => a.localOffset - b.localOffset);
  if (byOffset[0] !== undefined && byOffset[0].localOffset !== 0) return fail('damaged');
  for (let index = 1; index < byOffset.length; index += 1) {
    const previous = byOffset[index - 1];
    const current = byOffset[index];
    if (previous === undefined || current === undefined || current.localOffset < previous.dataEnd) return fail('damaged');
  }
  return { ok: true, entries, declaredBytes: declared };
}

export function checkZipDirectory(bytes: Uint8Array): ZipVerdict {
  const listed = listZipEntries(bytes);
  if (!listed.ok) return listed;
  if (listed.declaredBytes > CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES) return fail('too-large');
  return { ok: true, entries: listed.entries.length, declaredBytes: listed.declaredBytes };
}
