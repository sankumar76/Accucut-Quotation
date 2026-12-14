import { createRequire } from 'node:module';
import { inflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { listZipEntries } from '@/lib/masters/customer-import-zip';

import { buildCustomerWorkbook, recordShapedRows } from '../support/customer-workbook';
import { lyingBomb, minimalWorkbook, traversalWorkbook } from '../support/hostile-archives';
import { buildZip } from '../support/zip-writer';

/**
 * The relation that the strict zip check stands on (security-and-quality review SQR-583-10 (b); ADR-023 11.3 and 11.4, trigger 1). The check (listZipEntries) and the loader (JSZip, inside ExcelJS) must read
 * **the same entries**, or a crafted file passes the cap while the loader inflates what the cap never counted. The portal does not depend on JSZip itself (it is ExcelJS's dependency), so this test takes the one
 * ExcelJS loads, by resolving it from ExcelJS's own location, and for every archive that the check accepts it asserts that JSZip finds no file entry that the check did not list, with the same inflated length
 * (the check also lists directory entries, which have no content). A new ExcelJS or JSZip that reads an archive differently fails here, before it reaches a user. A directory that lies about a size is the one
 * case where JSZip refuses the entry itself: it checks the inflated length against the declared one, after it has inflated it, so the heap ceiling of the read thread still matters. The test only reads; nothing
 * is written and package.json is untouched.
 */

const fromExcelJs = createRequire(createRequire(import.meta.url).resolve('exceljs'));
const JSZip = fromExcelJs('jszip') as typeof import('jszip');

/** The inflated length of every entry the check lists, from the same bytes it points at. */
function listedLengths(bytes: Uint8Array): number[] {
  const listed = listZipEntries(bytes);
  if (!listed.ok) throw new Error(`the check refused the archive: ${listed.reason}`);
  return listed.entries.map((entry) => (entry.method === 0 ? entry.compressedSize : inflateRawSync(bytes.subarray(entry.dataStart, entry.dataEnd)).byteLength)).sort((a, b) => a - b);
}

/** The inflated length of every file entry JSZip finds (directory entries are not read by ExcelJS's loader). */
async function jszipLengths(bytes: Uint8Array): Promise<number[]> {
  const zip = await JSZip.loadAsync(bytes);
  const lengths: number[] = [];
  for (const entry of Object.values(zip.files)) if (!entry.dir) lengths.push((await entry.async('uint8array')).byteLength);
  return lengths.sort((a, b) => a - b);
}

const withoutEmpty = (lengths: ReadonlyArray<number>): number[] => lengths.filter((length) => length > 0);
const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

const archives: ReadonlyArray<readonly [string, () => Promise<Uint8Array> | Uint8Array]> = [
  ['a minimal workbook', () => minimalWorkbook({ rows: 3 })],
  ['a workbook ExcelJS wrote', () => buildCustomerWorkbook(recordShapedRows(5))],
  ['a workbook with ../ and sibling-prefix entry names', () => traversalWorkbook()],
  ['two stored and deflated entries', () => buildZip([{ name: 'xl/a.xml', data: enc('first '.repeat(50)), method: 'store' }, { name: 'xl/b.xml', data: enc('second '.repeat(50)) }])],
  ['an archive with an end-record comment', () => buildZip([{ name: 'xl/a.xml', data: enc('invented') }], { commentBytes: 60 })],
  ['an archive with no entries', () => buildZip([])],
];

describe('the entries the check lists are the entries JSZip loads (SQR-583-10 (b))', () => {
  it.each(archives)('%s', async (_name, make) => {
    const bytes = await make();
    const listed = listedLengths(bytes);
    const loaded = await jszipLengths(bytes);
    // Every file entry JSZip loads is one the check listed, with the same length; the check may list more (directory entries and empty files).
    expect(withoutEmpty(loaded)).toEqual(withoutEmpty(listed));
    expect(loaded.length).toBeLessThanOrEqual(listed.length);
  });

  it('a directory that lies about a size is refused by JSZip itself, so the lie is not read as content (the cap and the read thread still bound the cost)', async () => {
    const bytes = lyingBomb(2_000);
    expect(listedLengths(bytes).length).toBeGreaterThan(0);
    await expect(jszipLengths(bytes)).rejects.toThrow('uncompressed data size mismatch');
  });

  it('refuses to compare an archive the check refuses: a test that fed it one would prove nothing', () => {
    const stub = new Uint8Array([...new Uint8Array(37).fill(0x20), ...minimalWorkbook({ rows: 1 })]);
    expect(() => listedLengths(stub)).toThrow('the check refused the archive');
  });
});
