import { describe, expect, it } from 'vitest';

import { checkZipDirectory } from '@/lib/masters/customer-import-zip';

import { buildCustomerWorkbook, inventedRow } from '../support/customer-workbook';
import { buildZip, withEndFields } from '../support/zip-writer';

/**
 * The zip-directory pre-check (STORY-14.02 AC-2; sizing r7 3.2): it reads only the directory, refuses more than 20 MB declared or more than 64 entries, and extracts nothing. Archives are built at run time.
 */

const small = (name: string, size = 10) => ({ name, data: new Uint8Array(size).fill(65) });

describe('an honest workbook', () => {
  it('passes, with the entries and the size its directory declares', async () => {
    const bytes = await buildCustomerWorkbook([inventedRow()]);
    const verdict = checkZipDirectory(bytes);
    expect(verdict.ok).toBe(true);
    if (verdict.ok) {
      expect(verdict.entries).toBeGreaterThan(3);
      expect(verdict.entries).toBeLessThanOrEqual(64);
      expect(verdict.declaredBytes).toBeGreaterThan(0);
    }
  });

  it('passes when the end record is moved away from the end by a comment', () => {
    expect(checkZipDirectory(buildZip([small('a')], { commentBytes: 5_000 })).ok).toBe(true);
  });
});

describe('a file that is not a zip', () => {
  it.each([
    ['empty', new Uint8Array(0)],
    ['shorter than an end record', new Uint8Array(10)],
    ['text', new TextEncoder().encode('Customer Code,Customer Name\nEXPUMP,Example Pumps\n'.repeat(5))],
    ['an older Excel file (a compound file, not a zip)', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, ...new Array<number>(600).fill(0)])],
  ])('%s is refused as not a zip', (_name, bytes) => {
    expect(checkZipDirectory(bytes)).toEqual({ ok: false, reason: 'not-a-zip' });
  });
});

describe('the limits of the directory (AC-2)', () => {
  it('refuses a directory that declares more than 20 MB uncompressed, whatever the entries really hold', () => {
    const lying = buildZip([{ ...small('xl/worksheets/sheet1.xml'), declaredSize: 20 * 1_048_576 + 1 }]);
    expect(checkZipDirectory(lying)).toEqual({ ok: false, reason: 'too-large' });
  });

  it('accepts exactly 20 MB declared, and adds up the entries', () => {
    expect(checkZipDirectory(buildZip([{ ...small('a'), declaredSize: 20 * 1_048_576 }])).ok).toBe(true);
    const two = buildZip([
      { ...small('a'), declaredSize: 15 * 1_048_576 },
      { ...small('b'), declaredSize: 6 * 1_048_576 },
    ]);
    expect(checkZipDirectory(two)).toEqual({ ok: false, reason: 'too-large' });
  });

  it('refuses more than 64 entries, and accepts 64', () => {
    const entries = (count: number) => Array.from({ length: count }, (_, index) => small(`part-${index}.xml`, 1));
    expect(checkZipDirectory(buildZip(entries(64))).ok).toBe(true);
    expect(checkZipDirectory(buildZip(entries(65)))).toEqual({ ok: false, reason: 'too-many-entries' });
  });

  it('refuses a zip64 archive: a 4 GB size, or 65,535 entries or more', () => {
    expect(checkZipDirectory(withEndFields(buildZip([small('a')]), { entries: 0xffff }))).toEqual({ ok: false, reason: 'too-large' });
    expect(checkZipDirectory(withEndFields(buildZip([small('a')]), { offset: 0xffffffff }))).toEqual({ ok: false, reason: 'too-large' });
    expect(checkZipDirectory(withEndFields(buildZip([small('a')]), { size: 0xffffffff }))).toEqual({ ok: false, reason: 'too-large' });
    expect(checkZipDirectory(buildZip([{ ...small('a'), declaredSize: 0xffffffff }]))).toEqual({ ok: false, reason: 'too-large' });
  });
});

describe('a damaged directory', () => {
  it('is refused: a directory that points past the end record, an entry that is not an entry, a count that is more than there is', () => {
    const base = buildZip([small('a'), small('b')]);
    expect(checkZipDirectory(withEndFields(base, { offset: base.length }))).toEqual({ ok: false, reason: 'damaged' });
    expect(checkZipDirectory(withEndFields(base, { offset: 0 }))).toEqual({ ok: false, reason: 'damaged' });
    expect(checkZipDirectory(withEndFields(base, { entries: 40 }))).toEqual({ ok: false, reason: 'damaged' });
  });
});

describe('entry names are never read (DL-645 (5))', () => {
  it('an archive with a ../ entry name and a sibling-prefix entry name passes the check as any other: nothing is resolved against a file system', () => {
    const hostile = buildZip([small('../outside.txt'), small('xl/worksheets/../../../escape.txt'), small('xl-evil/sheet1.xml'), small('xl/sheet1.xml')]);
    expect(checkZipDirectory(hostile).ok).toBe(true);
  });
});
