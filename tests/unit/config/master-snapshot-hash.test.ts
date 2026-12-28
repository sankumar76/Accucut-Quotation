import { describe, expect, it, vi } from 'vitest';

import { canonicalJson, digestMasterSnapshot, hashMasterSnapshot, hashRevertBase } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';

/**
 * CR-03 C3-1 (AQP-669) AC-C31-5: the canonical JSON and the SHA-256 of a master snapshot (ADR-022 Decision 1; sizing note section 2). Pure. Two equal states give one text and one hash whatever order the keys were built in;
 * a decimal stays the text the database stores; one changed value changes the hash. Every value below is invented (ADR-014: no real rate is ever written into the repository).
 */

const ITEM_ONE = '00000000-0000-4000-8000-000000000001';
const ITEM_TWO = '00000000-0000-4000-8000-000000000002';
const CUSTOMER_ONE = '00000000-0000-4000-8000-0000000000c1';

function snapshot(overrides: Partial<MasterSnapshot> = {}): MasterSnapshot {
  return {
    formatVersion: 1,
    processItems: [
      { id: ITEM_ONE, name: 'Invented item one', unit: 'per piece', defaultValue: '1.5000' },
      { id: ITEM_TWO, name: 'Invented item two', unit: 'percent', defaultValue: '0.0000' },
    ],
    customerRates: [{ customerId: CUSTOMER_ONE, rates: { [ITEM_ONE]: '2.2500', [ITEM_TWO]: '10.0000' } }],
    materials: [
      { id: '00000000-0000-4000-8000-0000000000a1', materialInDrawing: 'Invented material', materialConsidered: 'Invented grade', pricePerKg: '3.0000', specificGravity: '7.8500', scrapRate: '0.5000', deletedAt: null },
    ],
    treatments: [{ id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented treatment' }],
    exchangeRates: [{ currency: 'EUR', inrValue: '4.0000' }],
    ...overrides,
  };
}

describe('AC-C31-5: canonical JSON', () => {
  it('is the same text for the same state whatever order the keys were built in, at every depth', () => {
    const forward = { b: 1, a: { d: 'x', c: [{ z: 1, y: 2 }] } };
    const backward = { a: { c: [{ y: 2, z: 1 }], d: 'x' }, b: 1 };
    expect(canonicalJson(forward)).toBe(canonicalJson(backward));
    expect(canonicalJson(forward)).toBe('{"a":{"c":[{"y":2,"z":1}],"d":"x"},"b":1}');
  });

  it('keeps the order of a list (it is the sort the reader gave it) and writes no white space', () => {
    expect(canonicalJson([3, 1, 2])).toBe('[3,1,2]');
    expect(canonicalJson({ a: [] })).toBe('{"a":[]}');
  });

  it('orders keys by code unit, not by the locale of the machine', () => {
    expect(canonicalJson({ b: 1, B: 2, a: 3, '\u00e4': 4 })).toBe('{"B":2,"a":3,"b":1,"\u00e4":4}');
  });

  it('keeps null, empty text and false (a null is a value, not a missing key)', () => {
    expect(canonicalJson({ a: null, b: '', c: false })).toBe('{"a":null,"b":"","c":false}');
  });

  it('refuses what JSON cannot say the same way twice: undefined, a non-finite number, a function', () => {
    expect(() => canonicalJson({ a: undefined })).toThrow(/undefined/);
    expect(() => canonicalJson({ a: Number.NaN })).toThrow(/number/);
    expect(() => canonicalJson({ a: Number.POSITIVE_INFINITY })).toThrow(/number/);
    expect(() => canonicalJson({ a: () => 1 })).toThrow(/function/);
  });
});

describe('AC-C31-5: the hash of a master snapshot', () => {
  it('is 64 lower-case hexadecimal characters, the SHA-256 of the canonical text', () => {
    expect(hashMasterSnapshot(snapshot())).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is one value for two equal states, however their keys were ordered', () => {
    const original = snapshot();
    // The same values with every object's keys written in another order, typed as a snapshot (no assertion).
    const reordered: MasterSnapshot = {
      treatments: original.treatments,
      materials: original.materials.map((material) => ({
        deletedAt: material.deletedAt,
        scrapRate: material.scrapRate,
        specificGravity: material.specificGravity,
        pricePerKg: material.pricePerKg,
        materialConsidered: material.materialConsidered,
        materialInDrawing: material.materialInDrawing,
        id: material.id,
      })),
      exchangeRates: original.exchangeRates,
      customerRates: original.customerRates.map((entry) => ({ rates: Object.fromEntries(Object.entries(entry.rates).reverse()), customerId: entry.customerId })),
      processItems: original.processItems,
      formatVersion: original.formatVersion,
    };
    expect(Object.keys(reordered)).not.toEqual(Object.keys(original));
    expect(hashMasterSnapshot(reordered)).toBe(hashMasterSnapshot(snapshot()));
  });

  it('changes when one rate changes, by the smallest step the column holds', () => {
    const base = hashMasterSnapshot(snapshot());
    const changed = snapshot({ customerRates: [{ customerId: CUSTOMER_ONE, rates: { [ITEM_ONE]: '2.2501', [ITEM_TWO]: '10.0000' } }] });
    expect(hashMasterSnapshot(changed)).not.toBe(base);
  });

  it('keeps a decimal as text: "2.2500" and "2.25" are two texts, so the reader must give the stored form every time', () => {
    const stored = snapshot({ exchangeRates: [{ currency: 'EUR', inrValue: '4.0000' }] });
    const trimmed = snapshot({ exchangeRates: [{ currency: 'EUR', inrValue: '4.00' }] });
    expect(canonicalJson(stored)).toContain('"inrValue":"4.0000"');
    expect(hashMasterSnapshot(stored)).not.toBe(hashMasterSnapshot(trimmed));
  });

  it('is defined for empty lists (a new install holds no customer, no material and no rate)', () => {
    const empty = snapshot({ processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] });
    expect(canonicalJson(empty)).toBe('{"customerRates":[],"exchangeRates":[],"formatVersion":1,"materials":[],"processItems":[],"treatments":[]}');
    expect(hashMasterSnapshot(empty)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashMasterSnapshot(empty)).not.toBe(hashMasterSnapshot(snapshot()));
  });

  it('tells a deleted material from a live one, and a renamed item from the same one', () => {
    const base = hashMasterSnapshot(snapshot());
    const deleted = snapshot({
      materials: [{ id: '00000000-0000-4000-8000-0000000000a1', materialInDrawing: 'Invented material', materialConsidered: 'Invented grade', pricePerKg: '3.0000', specificGravity: '7.8500', scrapRate: '0.5000', deletedAt: '2026-12-01T10:00:00.000000Z' }],
    });
    expect(hashMasterSnapshot(deleted)).not.toBe(base);
    const renamed = snapshot({ processItems: [{ id: ITEM_ONE, name: 'Invented item uno', unit: 'per piece', defaultValue: '1.5000' }, { id: ITEM_TWO, name: 'Invented item two', unit: 'percent', defaultValue: '0.0000' }] });
    expect(hashMasterSnapshot(renamed)).not.toBe(base);
  });
});

describe('AQP-682 (review of PR 1218, QLT-02): the base of a revert also covers the customers that have no rate row', () => {
  // A snapshot names a customer only if it has a rate row, so its hash does not move when a customer is created while the Process Master is empty.
  const NO_CELLS_ONE = '00000000-0000-4000-8000-00000000c0e1';
  const NO_CELLS_TWO = '00000000-0000-4000-8000-00000000c0e2';
  const empty = (): MasterSnapshot => snapshot({ processItems: [], customerRates: [] });

  it('is the snapshot\'s own hash when every customer has a rate row (the ordinary state), and when there is no customer at all', () => {
    expect(hashRevertBase(snapshot(), [CUSTOMER_ONE])).toBe(hashMasterSnapshot(snapshot()));
    expect(hashRevertBase(snapshot(), [])).toBe(hashMasterSnapshot(snapshot()));
  });

  it('moves when a customer with no rate row appears, and again for the next one', () => {
    const none = hashRevertBase(empty(), []);
    const one = hashRevertBase(empty(), [NO_CELLS_ONE]);
    const two = hashRevertBase(empty(), [NO_CELLS_ONE, NO_CELLS_TWO]);
    expect(one).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set([none, one, two]).size).toBe(3);
    expect(hashRevertBase(empty(), [NO_CELLS_TWO])).not.toBe(one);
  });

  it('does not depend on the order the database returns the customers in', () => {
    expect(hashRevertBase(empty(), [NO_CELLS_TWO, NO_CELLS_ONE])).toBe(hashRevertBase(empty(), [NO_CELLS_ONE, NO_CELLS_TWO]));
  });

  it('still moves with the master data itself', () => {
    const changed = snapshot({ processItems: [], customerRates: [], exchangeRates: [{ currency: 'EUR', inrValue: '4.0001' }] });
    expect(hashRevertBase(changed, [NO_CELLS_ONE])).not.toBe(hashRevertBase(empty(), [NO_CELLS_ONE]));
  });
});

describe('AQP-671 A3 (architect analysis): the canonical text and the hash are worked out once for one snapshot object', () => {
  it('gives the canonical text and the hash together, the same as the two functions on their own', () => {
    const state = snapshot();
    const digest = digestMasterSnapshot(state);
    expect(digest.canonical).toBe(canonicalJson(state));
    expect(digest.hash).toBe(hashMasterSnapshot(state));
    expect(digest.hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('returns the one digest for the one object, and works the text out once (the hash of 25,000 cells is 0.2 s a time)', () => {
    const state = snapshot();
    const stringify = vi.spyOn(JSON, 'stringify');
    try {
      const first = digestMasterSnapshot(state);
      const second = digestMasterSnapshot(state);
      const third = digestMasterSnapshot(state);
      expect(second).toBe(first);
      expect(third).toBe(first);
      expect(hashMasterSnapshot(state)).toBe(first.hash);
      expect(stringify).toHaveBeenCalledTimes(1);
    } finally {
      stringify.mockRestore();
    }
  });

  it('keys on the object and not on what it holds: an equal copy has its own digest with the same text and hash, and a changed copy has another hash', () => {
    const state = snapshot();
    const copy = structuredClone(state);
    const changed = snapshot({ treatments: [{ id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented treatment two' }] });
    expect(digestMasterSnapshot(copy)).not.toBe(digestMasterSnapshot(state));
    expect(digestMasterSnapshot(copy)).toEqual(digestMasterSnapshot(state));
    expect(digestMasterSnapshot(changed).hash).not.toBe(digestMasterSnapshot(state).hash);
  });

  it('does not keep a digest for a snapshot that fails: an undefined member throws every time', () => {
    const bad = { ...snapshot(), exchangeRates: [{ currency: 'EUR', inrValue: undefined }] } as unknown as MasterSnapshot;
    expect(() => digestMasterSnapshot(bad)).toThrow(/undefined/);
    expect(() => digestMasterSnapshot(bad)).toThrow(/undefined/);
  });
});
