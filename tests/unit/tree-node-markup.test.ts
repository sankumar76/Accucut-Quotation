import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TreeNode } from '@/components/features/estimate-workspace/tree-node';
import type { PartItem } from '@/lib/estimates/tree-client';

import { TreeNode as MasterTreeNode } from '../fixtures/tree-node-master';

/**
 * DEF-174 slice 3a, ux ruling A (the Engineer's tree is unchanged): the Engineer's row is drawn by the shared face, and what it draws is **exactly what the Engineer's `TreeNode` drew on master**, element for element and
 * class for class (the link, the kind tile, the number, the name, the status icon, the missing triangle and the words). The proof renders `tests/fixtures/tree-node-master.tsx`, a verbatim copy of master's `TreeNode`,
 * beside the real one in the same environment, so it follows the icon library and the other parts as they are (a first version stored the strings and failed in CI, where the icon library names a class differently).
 * A change to the Engineer's row is a change this test shows, made on purpose and shown to the ux-expert. Rendered to markup, no browser. Every name is invented.
 */

const part = (over: Partial<PartItem>): PartItem => ({ id: 'p1', parentId: null, slNo: '1.1', label: 'Top cover', nodeKind: 'PART', completeness: 'PARTIAL', revision: 1, ...over });

const both = (item: PartItem, selected: boolean, missing: boolean): { readonly now: string; readonly master: string } => {
  const props = { part: item, kindLabel: 'Part', selected, missing, onChoose: () => undefined };
  return { now: renderToStaticMarkup(createElement(TreeNode, props)), master: renderToStaticMarkup(createElement(MasterTreeNode, props)) };
};

describe("the Engineer's row is byte for byte master's", () => {
  it('draws a row at all (the two are not both empty)', () => {
    const { master } = both(part({}), false, false);
    expect(master.length).toBeGreaterThan(500);
    expect(master).toContain('data-completeness="PARTIAL"');
  });

  it('a Part with some inputs, closed and open', () => {
    for (const selected of [false, true]) {
      const { now, master } = both(part({}), selected, false);
      expect(now).toBe(master);
    }
  });

  it('a part Calculate named: the triangle and its words follow the status icon', () => {
    const { now, master } = both(part({ completeness: 'EMPTY' }), false, true);
    expect(master).toContain('Missing inputs');
    expect(now).toBe(master);
  });

  it("a row with no name (the kind's own name, muted, with the words for a screen reader), and every status and kind", () => {
    expect(both(part({ label: '', nodeKind: 'SUB_ASSEMBLY', slNo: '2' }), false, false).now).toBe(both(part({ label: '', nodeKind: 'SUB_ASSEMBLY', slNo: '2' }), false, false).master);
    for (const completeness of ['EMPTY', 'PARTIAL', 'COMPLETE'] as const) {
      for (const nodeKind of ['MAIN_ASSEMBLY', 'SUB_ASSEMBLY', 'PART', 'FASTENER'] as const) {
        const { now, master } = both(part({ completeness, nodeKind }), false, false);
        expect(now, `${completeness} ${nodeKind}`).toBe(master);
      }
    }
  });
});
