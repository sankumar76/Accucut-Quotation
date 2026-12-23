import { crc32, deflateRawSync } from 'node:zlib';

/**
 * A small zip writer for hostile archives (STORY-14.02 AC-2; test strategy section 13.1: "a zip bomb whose directory lies; an archive with a `../` entry name and a sibling-prefix entry name"). Everything is
 * built in memory at run time from invented content: no file is written and no `.xlsx` is committed.
 *
 * It writes the three parts of a zip by hand so a test can say exactly what the **directory** claims, which a real zip library will not let it lie about: `declaredSize` is the uncompressed size the central
 * directory states, and it need not be the truth. `extractedNames` is nothing here: this file never extracts.
 */

export interface ZipEntry {
  readonly name: string;
  readonly data: Uint8Array;
  /** `deflate` (the default) or `store`. */
  readonly method?: 'deflate' | 'store';
  /** What the central directory says the uncompressed size is. Default: the truth. */
  readonly declaredSize?: number;
}

const LOCAL_SIGNATURE = 0x04034b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
/** 1980-01-01, the earliest date a zip can hold, so no archive carries a time of the machine that built it. */
const DOS_DATE = 0x0021;

export interface ZipOptions {
  /** A comment after the end record, to move the record away from the end of the file. */
  readonly commentBytes?: number;
}

export function buildZip(entries: ReadonlyArray<ZipEntry>, options: ZipOptions = {}): Uint8Array<ArrayBuffer> {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const method = entry.method === 'store' ? 0 : 8;
    const body = method === 0 ? Buffer.from(entry.data) : deflateRawSync(entry.data);
    const crc = crc32(entry.data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(LOCAL_SIGNATURE, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(CENTRAL_SIGNATURE, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(entry.declaredSize ?? entry.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + body.length;
  }
  const directory = Buffer.concat(centrals);
  const comment = Buffer.alloc(options.commentBytes ?? 0, 0x20);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(END_SIGNATURE, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(comment.length, 20);
  const all = Buffer.concat([...locals, directory, end, comment]);
  const bytes = new Uint8Array(all.length);
  bytes.set(all);
  return bytes;
}

/** The end-of-central-directory record of an archive with its entry count and directory fields replaced, for the zip64 and damaged-directory cases. */
export function withEndFields(bytes: Uint8Array<ArrayBuffer>, fields: { readonly entries?: number; readonly size?: number; readonly offset?: number }): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes);
  const view = new DataView(copy.buffer);
  for (let at = copy.length - 22; at >= 0; at -= 1) {
    if (view.getUint32(at, true) !== END_SIGNATURE) continue;
    if (fields.entries !== undefined) view.setUint16(at + 10, fields.entries, true);
    if (fields.size !== undefined) view.setUint32(at + 12, fields.size, true);
    if (fields.offset !== undefined) view.setUint32(at + 16, fields.offset, true);
    return copy;
  }
  throw new Error('No end record in the archive.');
}
