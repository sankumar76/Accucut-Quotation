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
