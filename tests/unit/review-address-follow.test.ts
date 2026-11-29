import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { followAddress, rowNamedByAddress, seedOpenedBy, writeRowAddress } from '@/lib/estimates/review-tree-edit';

/**
 * QLT-811-01 (STORY-05.08 AC-4): the island opens the row the address names (a link the leave guard took, Back, Forward), except **while something is typed and not saved**: opening another row unmounts the form that holds
 * the text, so Back from the guard's extra entry (which restores the page's own, older row in the address) must not move a dirty island. The rule is a table; the browser cases are in
 * estimate-review-row-return.spec.ts. Invented rows only.
 */

const ITEMS = [
  { id: 'a', slNo: '1' },
  { id: 'b', slNo: '1.1' },
  { id: 'c', slNo: '1.2' },
];

describe('rowNamedByAddress', () => {
  it('opens the row the address names when nothing is typed and not saved', () => {
    expect(rowNamedByAddress('1.1', ITEMS, 'a', false)).toBe('b');
    expect(rowNamedByAddress('1', ITEMS, 'c', false)).toBe('a');
  });

  it('stays where it is while something is typed and not saved: the open row keeps its form and its text', () => {
    expect(rowNamedByAddress('1.1', ITEMS, 'c', true)).toBeNull();
    expect(rowNamedByAddress('1', ITEMS, 'b', true)).toBeNull();
  });

  it('stays where it is when the address names the open row, no row, or a row the tree does not hold', () => {
    expect(rowNamedByAddress('1.1', ITEMS, 'b', false)).toBeNull();
    expect(rowNamedByAddress(null, ITEMS, 'b', false)).toBeNull();
    expect(rowNamedByAddress('9.9', ITEMS, 'b', false)).toBeNull();
    expect(rowNamedByAddress('1.1', [], null, false)).toBeNull();
  });
});

/**
 * QLT-811-01 (the leave warning on the island): the island writes the open row into the address with `history.replaceState` and **no state of its own**. A call that carries Next's own `history.state` (`__NA`) goes straight
 * to the browser and the router never hears of it (`app-router.js`), so the leave guard, which pushes its entry only when the address is the row the router committed last, never armed on the new row and a Back lost
 * what was typed without asking. The model of the guard (`leave-guard-writers.test.ts`) walks this writer against the guard; these cases hold the call itself, and that the island has no other way of writing the address.
 */
describe('writeRowAddress', () => {
  it('replaces the entry with the open row in the address, keeps the rest of it, and carries no state', () => {
    const calls: Array<{ state: unknown; title: string; url: string }> = [];
    const env = { location: { href: 'http://portal.test/estimates/Q-2026-0001?row=1&tab=x#row-inputs' }, history: { state: { __NA: true }, replaceState: (state: unknown, title: string, url: string) => void calls.push({ state, title, url }) } };
    writeRowAddress(env, '1.3');
    expect(calls).toEqual([{ state: null, title: '', url: '/estimates/Q-2026-0001?row=1.3&tab=x#row-inputs' }]);
  });

  it('writes nothing when the address already names the row (a row link took the page there): a write the router takes for the address the page is at would end a navigation it has in flight', () => {
    const calls: unknown[] = [];
    const env = { location: { href: 'http://portal.test/estimates/Q-2026-0001?row=1.3#row-inputs' }, history: { replaceState: (...args: unknown[]) => void calls.push(args) } };
    writeRowAddress(env, '1.3');
    expect(calls).toEqual([]);
  });

  it('is the only way the island writes the address: no direct replaceState in the editor', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const editor = readFileSync(`${root}src/components/features/estimate-review-edit/review-tree-editor.tsx`, 'utf8');
    expect(editor).not.toMatch(/replaceState\(/);
    expect(editor).toContain('writeRowAddress(window, ');
  });
});

/**
 * QLT-811-01, the repair of the guard (DL-487) and DEF-150 on the island: the island follows the address (Back, Forward, a row link the router wrote) **except** while the guard holds the form's fields (the address passes
 * through the page's own older entry), while something is typed and not saved, and while the page is being read again (a late `router.refresh()` commits the address it was started with over the island's own row).
 */
describe('followAddress', () => {
  const base = { rowParam: '1.1', seenRow: '1.2', held: false, refreshing: false, items: ITEMS, selectedId: 'c', hasUnsaved: false } as const;

  it('opens the row the address names when the fields are free, nothing is unsaved and no refresh is in flight', () => {
    expect(followAddress(base)).toEqual({ seen: '1.1', open: 'b' });
  });

  it('does not move the row for an address that comes with a refresh of the page (a late commit), and has seen it', () => {
    expect(followAddress({ ...base, refreshing: true })).toEqual({ seen: '1.1', open: null });
  });

  it('does not look at the address while the guard holds the fields, and does not move what it has seen', () => {
    expect(followAddress({ ...base, held: true })).toEqual({ seen: '1.2', open: null });
  });

  it('follows the address the guard ends on when the hold is released (the transient one was never seen)', () => {
    // 1.2 was seen; during the hold the address went to 1.1 (the older entry) and then to 1.3; at the release it is 1.3.
    const later = { ...base, rowParam: '1.3', items: [...ITEMS, { id: 'd', slNo: '1.3' }] };
    expect(followAddress({ ...later, held: true })).toEqual({ seen: '1.2', open: null });
    expect(followAddress(later)).toEqual({ seen: '1.3', open: 'd' });
  });

  it('opens nothing when the address returns to the row that was seen, or names the open row', () => {
    expect(followAddress({ ...base, rowParam: '1.2' })).toEqual({ seen: '1.2', open: null });
    expect(followAddress({ ...base, rowParam: '1.2', seenRow: '1.1' })).toEqual({ seen: '1.2', open: null });
  });

  it('keeps the open row while something is typed and not saved, and has seen the address', () => {
    expect(followAddress({ ...base, hasUnsaved: true })).toEqual({ seen: '1.1', open: null });
  });
});

/**
 * DL-496 (4): a row opened by the router's own navigation starts its form from the seed that navigation drew the page with (the row's data as the server has it now), so no part is read after a press; the form's own
 * revision rule (`part-form-seeded-reads.test.ts`) still decides whether the seed is the start. A seed for another row is none, and a row the island opens itself has none and is read.
 */
describe('seedOpenedBy', () => {
  const seed = { partId: 'b', estimateId: 'e' };

  it('is the seed of the page that navigation drew, for the row it names', () => {
    expect(seedOpenedBy(seed, 'b')).toBe(seed);
  });

  it('is none for another row: the row is read', () => {
    expect(seedOpenedBy(seed, 'c')).toBeUndefined();
  });

  it('is none when the page carried no seed (a read failed): the row is read', () => {
    expect(seedOpenedBy(undefined, 'b')).toBeUndefined();
  });
});
