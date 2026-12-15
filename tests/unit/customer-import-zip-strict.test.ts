import ExcelJS from 'exceljs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { checkZipDirectory, listZipEntries } from '@/lib/masters/customer-import-zip';
import { inflateWithinBudget } from '@/server/export/inflate-within-budget';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';

import { buildCustomerWorkbook, recordShapedRows } from '../support/customer-workbook';
import { minimalWorkbook } from '../support/hostile-archives';
import { buildZip } from '../support/zip-writer';

/**
 * The parser differential of the customer import's zip check (STORY-14.02 AC-2; DL-645 (5); security finding on 2dfdc91a, "a parser differential defeats the cap"). The check and the loader (JSZip, inside
 * ExcelJS) must read **the same entries**, or a crafted file passes the cap while the loader inflates entries the cap never counted. The check is therefore strict, and refuses anything ambiguous: bytes before the
 * first local header, a central directory that is not exactly where the end record says and exactly as long as it says, an entry past the count, entries whose local data overlaps or shares an offset, an end
 * record whose comment length does not reach the end of the file. A legitimate comment after the end record is still accepted. Every archive is built in the test from invented bytes.
 */

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

const two = (): Uint8Array<ArrayBuffer> =>
  buildZip([
    { name: 'xl/a.xml', data: enc('first part of an invented workbook '.repeat(20)) },
    { name: 'xl/b.xml', data: enc('second part of an invented workbook '.repeat(20)) },
  ]);

function endAt(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = bytes.byteLength - 22; at >= 0; at -= 1) if (view.getUint32(at, true) === END_SIGNATURE) return at;
  throw new Error('no end record');
}

/** The offsets of the central-directory entries, from the end record's own pointer. */
function centralEntries(bytes: Uint8Array): number[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found: number[] = [];
  for (let at = view.getUint32(endAt(bytes) + 16, true); at + 4 <= bytes.byteLength && view.getUint32(at, true) === CENTRAL_SIGNATURE; at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)) found.push(at);
  return found;
}

function patched(bytes: Uint8Array<ArrayBuffer>, change: (view: DataView, bytes: Uint8Array) => void): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes);
  change(new DataView(copy.buffer), copy);
  return copy;
}

const concat = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.byteLength;
  }
  return all;
};

/** The three answers a crafted archive must give together: the directory check says damaged, the inflate cap refuses it, and the reader says "cannot be opened" without ExcelJS seeing it. */
async function expectRefusedEverywhere(bytes: Uint8Array): Promise<void> {
  expect(listZipEntries(bytes)).toEqual({ ok: false, reason: expect.any(String) });
  expect(checkZipDirectory(bytes)).toEqual({ ok: false, reason: 'damaged' });
  expect(inflateWithinBudget(bytes)).toEqual({ ok: false });
}

afterEach(() => vi.restoreAllMocks());

describe('the baseline: honest archives still pass', () => {
  it('two entries, the way the writer lays them out', () => {
    const bytes = two();
    expect(checkZipDirectory(bytes).ok).toBe(true);
    expect(inflateWithinBudget(bytes).ok).toBe(true);
    expect(centralEntries(bytes)).toHaveLength(2);
  });
});

describe('(1) bytes before the first local header', () => {
  it('are refused: the check and the loader would place every offset differently', async () => {
    const bytes = concat(new Uint8Array(37).fill(0x20), two());
    await expectRefusedEverywhere(bytes);
  });

  it('a workbook with a stub in front is refused as a file that cannot be opened, and ExcelJS never sees it', async () => {
    const load = vi.spyOn(Object.getPrototypeOf(new ExcelJS.Workbook().xlsx) as { load: (data: Buffer) => Promise<unknown> }, 'load');
    const workbook = await buildCustomerWorkbook(recordShapedRows(3));
    const reading = await readCustomerWorkbook(concat(enc('MZ invented stub that is not part of the archive'), workbook));
    expect(reading).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } });
    expect(load).not.toHaveBeenCalled();
  });
});

describe('(2) a central-directory entry the count does not cover', () => {
  it('an end record that counts 1 while the directory holds 2 is refused, whether or not its size still covers both', async () => {
    const bytes = two();
    const end = endAt(bytes);
    await expectRefusedEverywhere(patched(bytes, (view) => view.setUint16(end + 10, 1, true)));
    await expectRefusedEverywhere(
      patched(bytes, (view) => {
        view.setUint16(end + 8, 1, true);
        view.setUint16(end + 10, 1, true);
      }),
    );
  });

  it('a directory size that stops short of the entries it holds is refused', async () => {
    const bytes = two();
    const [, second] = centralEntries(bytes);
    const end = endAt(bytes);
    const firstSize = (second ?? 0) - new DataView(bytes.buffer).getUint32(end + 16, true);
    await expectRefusedEverywhere(
      patched(bytes, (view) => {
        view.setUint16(end + 8, 1, true);
        view.setUint16(end + 10, 1, true);
        view.setUint32(end + 12, firstSize, true);
      }),
    );
  });

  it('an entry count on this disk that differs from the total is refused', async () => {
    const bytes = two();
    const end = endAt(bytes);
    await expectRefusedEverywhere(patched(bytes, (view) => view.setUint16(end + 8, 1, true)));
  });
});

describe('(3) local headers that share an offset or overlap', () => {
  it('two entries at one offset are refused', async () => {
    const bytes = two();
    const [first, second] = centralEntries(bytes);
    await expectRefusedEverywhere(patched(bytes, (view) => view.setUint32((second ?? 0) + 42, view.getUint32((first ?? 0) + 42, true), true)));
  });

  it('an entry that starts inside another entry is refused', async () => {
    const bytes = two();
    const [first, second] = centralEntries(bytes);
    await expectRefusedEverywhere(patched(bytes, (view) => view.setUint32((second ?? 0) + 42, view.getUint32((first ?? 0) + 42, true) + 10, true)));
  });

  it('an entry whose compressed size runs into the next one is refused', async () => {
    const bytes = two();
    const [first] = centralEntries(bytes);
    await expectRefusedEverywhere(patched(bytes, (view) => view.setUint32((first ?? 0) + 20, view.getUint32((first ?? 0) + 20, true) + 40, true)));
  });

  it('the same bomb entry named twice at one offset does not count once: it is refused before it is inflated twice', () => {
    const bomb = buildZip([
      { name: 'xl/a.xml', data: new Uint8Array(6 * 1_048_576) },
      { name: 'xl/b.xml', data: new Uint8Array(6 * 1_048_576) },
    ]);
    const [first, second] = centralEntries(bomb);
    const doubled = patched(bomb, (view) => view.setUint32((second ?? 0) + 42, view.getUint32((first ?? 0) + 42, true), true));
    expect(inflateWithinBudget(doubled)).toEqual({ ok: false });
  });
});

describe('(4) a comment after the end record', () => {
  it('a legitimate comment is accepted, by the check, the cap and the reader', async () => {
    const withComment = buildZip([{ name: 'xl/a.xml', data: enc('invented') }], { commentBytes: 40 });
    expect(checkZipDirectory(withComment).ok).toBe(true);
    expect(inflateWithinBudget(withComment).ok).toBe(true);

    const base = minimalWorkbook({ rows: 3 });
    const comment = enc('Saved by an invented tool, version 1.0');
    const workbook = concat(base, comment);
    const end = endAt(workbook);
    new DataView(workbook.buffer).setUint16(end + 20, comment.byteLength, true);
    expect(checkZipDirectory(workbook).ok).toBe(true);
    const reading = await readCustomerWorkbook(workbook);
    expect(reading.outcome === 'read' ? reading.rows : []).toHaveLength(3);
  });

  it('a comment length that does not reach the end of the file is refused: bytes after the end record are not part of the archive', async () => {
    const base = minimalWorkbook({ rows: 2 });
    const trailing = concat(base, enc('trailing bytes the end record does not own'));
    await expectRefusedEverywhere(trailing);
    const shortClaim = concat(base, enc('0123456789'));
    new DataView(shortClaim.buffer).setUint16(endAt(shortClaim) + 20, 4, true);
    await expectRefusedEverywhere(shortClaim);
  });

  it('a second end record hidden in the comment is refused: the loader and the check might pick different ones', async () => {
    const base = minimalWorkbook({ rows: 2 });
    const fake = new Uint8Array(22);
    new DataView(fake.buffer).setUint32(0, END_SIGNATURE, true);
    const comment = concat(enc('padding '), fake);
    const bytes = concat(base, comment);
    new DataView(bytes.buffer).setUint16(endAt(base) + 20, comment.byteLength, true);
    await expectRefusedEverywhere(bytes);
  });
});
