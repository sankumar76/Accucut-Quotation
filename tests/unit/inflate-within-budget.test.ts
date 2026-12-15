import ExcelJS from 'exceljs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES } from '@/lib/masters/customer-import-preview';
import { inflateWithinBudget } from '@/server/export/inflate-within-budget';
import { readCustomerWorkbook } from '@/server/export/read-customer-workbook';

import { buildCustomerWorkbook, recordShapedRows } from '../support/customer-workbook';
import { lyingBomb, minimalWorkbook, traversalWorkbook } from '../support/hostile-archives';
import { buildZip } from '../support/zip-writer';

/**
 * The running inflate cap of the customer import (STORY-14.02 AC-2; sizing r7 3.2; DL-645 (5); risk R-C4-3; security finding on 16969121: "resource-bound placement, zip bomb cap defeat"). The directory
 * of a zip is the archive's own claim and a hostile one lies about it, so before ExcelJS is given the bytes, **every entry is inflated with a ceiling on its output** (`zlib.inflateRawSync` with
 * `maxOutputLength` set to what is left of the budget) and the **real** total is compared with `CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES`. Every archive is generated inside the test from invented bytes; nothing
 * is read from outside and nothing is written to disk.
 */

const MB = 1_048_576;
const zeros = (megabytes: number): Uint8Array => new Uint8Array(Math.round(megabytes * MB));

afterEach(() => vi.restoreAllMocks());

describe('the budget is the 20 MB of the import', () => {
  it('is the constant the directory check uses', () => {
    expect(CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES).toBe(20 * MB);
  });
});

describe('a zip bomb is refused by what inflates, not by what the directory claims', () => {
  it('refuses one small compressed entry that inflates past the cap, whatever the directory says', () => {
    // 21 MB of zeros deflates to about 21 KB: a bomb of about 1,000 to 1.
    const honest = buildZip([{ name: 'xl/worksheets/sheet1.xml', data: zeros(21) }]);
    const lying = buildZip([{ name: 'xl/worksheets/sheet1.xml', data: zeros(21), declaredSize: 100 }]);
    expect(honest.byteLength).toBeLessThan(100 * 1024);
    expect(inflateWithinBudget(honest)).toEqual({ ok: false });
    expect(inflateWithinBudget(lying)).toEqual({ ok: false });
  });

  it('checks the real total across entries: none is over the cap alone, together they are', () => {
    const entries = ['a', 'b', 'c'].map((name) => ({ name: `xl/${name}.xml`, data: zeros(8), declaredSize: 10 }));
    expect(8 * MB).toBeLessThan(CUSTOMER_IMPORT_MAX_UNCOMPRESSED_BYTES);
    expect(inflateWithinBudget(buildZip(entries))).toEqual({ ok: false });
  });

  it('counts a stored entry by its bytes, and the budget is what is left after the entries before it', () => {
    const stored = buildZip([{ name: 'xl/a.bin', data: new Uint8Array(600), method: 'store', declaredSize: 1 }]);
    expect(inflateWithinBudget(stored, 600)).toEqual({ ok: true, totalBytes: 600 });
    expect(inflateWithinBudget(stored, 599)).toEqual({ ok: false });
    const two = buildZip([
      { name: 'xl/a.xml', data: new Uint8Array(400) },
      { name: 'xl/b.xml', data: new Uint8Array(400) },
    ]);
    expect(inflateWithinBudget(two, 800)).toEqual({ ok: true, totalBytes: 800 });
    expect(inflateWithinBudget(two, 799)).toEqual({ ok: false });
  });

  it('stops inflating at the cap and does not build the whole output first', () => {
    // A 400 MB bomb is stopped at the budget: this would take seconds and hundreds of MB if it were inflated whole.
    const bomb = buildZip([{ name: 'xl/worksheets/sheet1.xml', data: zeros(200), declaredSize: 1 }]);
    const started = performance.now();
    expect(inflateWithinBudget(bomb, 1 * MB)).toEqual({ ok: false });
    expect(performance.now() - started).toBeLessThan(2_000);
  });

  it('refuses a damaged entry, an entry method it does not know, and bytes that are not a zip', () => {
    const good = buildZip([{ name: 'xl/a.xml', data: new Uint8Array(100) }]);
    const damaged = good.slice();
    // The deflated body starts after the 30-byte local header and the 8-byte name; 0xff is the reserved block type of deflate, which is never valid.
    damaged.fill(0xff, 38, 41);
    expect(inflateWithinBudget(damaged)).toEqual({ ok: false });
    expect(inflateWithinBudget(new TextEncoder().encode('not a zip at all, only text'))).toEqual({ ok: false });
    const unknownMethod = buildZip([{ name: 'xl/a.xml', data: new Uint8Array(100) }]);
    // The method is at offset 10 of the central directory entry; find the entry by its signature, from the end.
    const view = new DataView(unknownMethod.buffer);
    for (let at = unknownMethod.byteLength - 22; at >= 0; at -= 1) {
      if (view.getUint32(at, true) === 0x02014b50) {
        view.setUint16(at + 10, 12, true);
        break;
      }
    }
    expect(inflateWithinBudget(unknownMethod)).toEqual({ ok: false });
  });
});

describe('a normal workbook is read as before', () => {
  it('passes the cap with its real total, and still loads', async () => {
    const bytes = await buildCustomerWorkbook(recordShapedRows(186));
    const verdict = inflateWithinBudget(bytes);
    expect(verdict.ok).toBe(true);
    expect(verdict.ok ? verdict.totalBytes : 0).toBeGreaterThan(0);
    const reading = await readCustomerWorkbook(bytes);
    expect(reading.outcome === 'read' ? reading.rows : []).toHaveLength(186);
  });

  it('passes a minimal hand-written workbook and an archive with ../ and sibling-prefix names, which is never extracted', () => {
    expect(inflateWithinBudget(minimalWorkbook({ rows: 5 })).ok).toBe(true);
    expect(inflateWithinBudget(traversalWorkbook()).ok).toBe(true);
  });
});

describe('the reader refuses before ExcelJS sees the bytes', () => {
  it('answers "cannot be opened" for a bomb whose directory lies, and never calls load()', async () => {
    const load = vi.spyOn(Object.getPrototypeOf(new ExcelJS.Workbook().xlsx) as { load: (data: Buffer) => Promise<unknown> }, 'load');
    // 600,000 rows is about 78 MB of sheet XML in a file of a few hundred KB, declared as 100 bytes.
    const reading = await readCustomerWorkbook(lyingBomb(600_000));
    expect(reading).toEqual({ outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } });
    expect(load).not.toHaveBeenCalled();
  }, 60_000);

  it('still calls load() for an honest workbook', async () => {
    const load = vi.spyOn(Object.getPrototypeOf(new ExcelJS.Workbook().xlsx) as { load: (data: Buffer) => Promise<unknown> }, 'load');
    await readCustomerWorkbook(minimalWorkbook({ rows: 2 }));
    expect(load).toHaveBeenCalledTimes(1);
  });
});
