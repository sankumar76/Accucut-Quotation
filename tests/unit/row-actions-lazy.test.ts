import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PartsTreeList } from '@/components/shared/parts-tree-list';
import { RowActions, TOOLBAR_BOX } from '@/components/features/estimate-workspace/row-actions';
import { ROW_ACTION_LOOK, ROW_ACTION_SIZE } from '@/components/features/estimate-workspace/add-node-trigger';
import { NODE_KIND_NAMES } from '@/lib/estimate/node-kinds';
import type { PartItem } from '@/lib/estimates/tree-client';

import { dynamicImportsOf, readSources, staticImportsOf } from '../support/overlay-imports';

/**
 * AQP-540, G8-C-FIRSTLOAD-194 (DL-468 (3), DL-548): the toolbar's buttons are not in the first load of `/estimates/[code]`. `RowActions` is the group of the row (its place, its name and when it is in view) and
 * fetches the buttons (`row-actions-body.tsx`) after the page is up, by `useLazyComponent`. **This file never loads the buttons**, so every render below is the first paint: the group is there and the buttons are on
 * their way. The loaded state is `row-actions-loaded.test.ts` (a module of its own: the loaded code is kept for the rest of the page's life, and a test file is a page). The arrival, the focus, the press-hold and the
 * delete confirmation in a browser are `tests/e2e/estimate-tree.spec.ts` and `tests/e2e/estimate-tree-names.spec.ts` (TS-1 to TS-17), in CI at the three widths.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHELL = 'src/components/features/estimate-workspace/row-actions.tsx';
const BODY = 'src/components/features/estimate-workspace/row-actions-body.tsx';
const noop = (): void => undefined;

const part = (id: string, parentId: string | null, slNo: string, nodeKind: PartItem['nodeKind'], label = ''): PartItem => ({ id, parentId, slNo, label, nodeKind, completeness: 'EMPTY', revision: 1 });
const NODES: ReadonlyArray<PartItem> = [part('m1', null, '1', 'MAIN_ASSEMBLY', 'Hopper'), part('s1', 'm1', '1.1', 'SUB_ASSEMBLY', 'Frame'), part('p1', 's1', '1.1.1', 'PART', 'Plate'), part('f1', 'p1', '1.1.1.1', 'FASTENER', 'Nut')];

const actions = (node: PartItem, showing = false): string =>
  renderToStaticMarkup(createElement(RowActions, { part: node, kindLabel: NODE_KIND_NAMES[node.nodeKind], onAdd: noop, onDelete: noop, upTo: 0, downTo: 1, onMoveTo: noop, showing }));
const classOf = (html: string, marker: string): string => html.match(new RegExp(`<div ${marker}[^>]*class="([^"]*)"`))?.[1] ?? '';

describe('RowActions at first paint: the group is there, the buttons are on their way (AQP-540)', () => {
  it('draws the group of the row, named after the row, with the rule of when it is in view, and the stand-in for the handle as its only button', () => {
    const html = actions(NODES[2] as PartItem);
    expect(html).toContain('data-row-actions=""');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Actions for 1.1.1 Plate"');
    // QLT-02 (DL-551): Tab reaches the row's handle before the buttons have arrived. One button, with the handle's name; the "+", the "-" and the real handle (`data-move-handle`) are not there yet.
    expect(html.split('<button').length - 1).toBe(1);
    expect(html).toContain('aria-label="Move 1.1.1 Plate"');
    expect(html).toContain('data-move-standin="p1"');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toMatch(/data-move-handle|aria-label="(Add|Delete)/);
    // The hold, the hover, the open row of a finger, visible focus and an open menu act on the group as they did (press-hold.ts reads `[data-row-actions]`, and AQP-418, AQP-419, DEF-129 hold).
    const classes = classOf(html, 'data-row-actions=""').split(' ');
    for (const rule of ['sr-only', 'data-hold:not-sr-only', 'mouse:group-hover/row:not-sr-only', 'touch:group-has-[[aria-current=true]]/row:not-sr-only', 'group-has-[:focus-visible]/row:not-sr-only', 'group-has-[[aria-haspopup][aria-expanded=true]]/row:not-sr-only']) {
      expect(classes, rule).toContain(rule);
    }
  });

  it('stays in view while the delete confirmation of its row is open, before and after the buttons arrive', () => {
    expect(classOf(actions(NODES[1] as PartItem, true), 'data-row-actions=""')).toBe('not-sr-only');
  });

  it('holds the toolbar\'s own box, with a button of the handle\'s size in it, so the buttons arriving move no row (no layout shift)', () => {
    const html = actions(NODES[2] as PartItem);
    // The same box as the buttons' (`TOOLBAR_BOX`: 2 px under the name, the border), round a button of the same size: 44 px, 36 px from 1024 px with a fine pointer.
    expect(html).toContain(`<div class="${TOOLBAR_BOX}"><button`);
    const standIn = html.match(/<button[^>]*data-move-standin[^>]*>/)?.[0] ?? '';
    expect(standIn).toContain('h-(--control-h)');
    expect(standIn).toContain(ROW_ACTION_SIZE);
    expect(standIn).toContain(ROW_ACTION_LOOK);
    expect(ROW_ACTION_SIZE).toBe('fine-wide:h-(--control-h-row) fine-wide:w-(--control-h-row)');
  });

  it('does nothing when pressed: it is a plain button with no type of submit, no menu and no link, and the real handle carries the same name', () => {
    const html = actions(NODES[1] as PartItem);
    expect(html).toContain('type="button"');
    expect(html).not.toMatch(/<a |role="menu"|aria-controls/);
  });

  it('gives every kind of row the same group, so each row of the tree has one (a Fastener has no "+", and still has its group)', () => {
    for (const node of NODES) expect(actions(node)).toContain('data-row-actions=""');
  });
});

describe('the toolbar slot is kept (AQP-540, DEF-129 TS-1, TS-11)', () => {
  const list = renderToStaticMarkup(
    createElement(PartsTreeList<PartItem>, {
      id: 'parts-tree',
      label: 'Parts tree',
      nodes: NODES,
      renderRow: (node) => createElement('span', null, node.slNo),
      renderToolbar: (node, kindLabel) => createElement(RowActions, { part: node, kindLabel, onAdd: noop, onDelete: noop, upTo: null, downTo: null, onMoveTo: noop }),
    }),
  );

  it('has a slot under every row with its group in it, at the least height the style sheet reserves for a mouse', () => {
    expect(list.split('data-row-toolbar=""').length - 1).toBe(NODES.length);
    expect(list.split('data-row-actions=""').length - 1).toBe(NODES.length);
    expect(classOf(list, 'data-row-toolbar=""')).toContain('mouse:min-h-(--tree-slot-h)');
    // Each group is inside its own row's slot: between the slot's opening and the group there is no other row.
    for (const slot of list.split('data-row-toolbar=""').slice(1)) {
      const at = slot.indexOf('data-row-actions=""');
      expect(at).toBeGreaterThanOrEqual(0);
      expect(slot.slice(0, at)).not.toContain('<li');
    }
  });
});

describe('the buttons are reached by import() only (AQP-540, NFR-009, ADR-016)', () => {
  const sources = readSources(ROOT);

  it('is fetched by the row after it has mounted, by useLazyComponent, and is a type import for everything else', () => {
    const source = readFileSync(join(ROOT, SHELL), 'utf8');
    expect(dynamicImportsOf(SHELL, source).map((item) => item.specifier)).toEqual(['./row-actions-body']);
    expect(source).toMatch(/useLazyComponent<[A-Za-z]+>\(loadRowActionsBody, true\)/);
    expect(staticImportsOf(SHELL, source).map((item) => item.specifier)).not.toContain('./row-actions-body');
  });

  it('is imported by no module of src with a plain import, so it is in no route\'s first load and no menu or handle of the toolbar is either', () => {
    // A scan of the texts, as `estimate-review-architecture.test.ts` does for its folders (parsing every file of src took 10 s on a runner): a plain `import ... from` or `export ... from` of the body, which `import type` and `import()` are not.
    const plain = /^(?:import|export) (?!type\b)[^;]*from '[^']*row-actions-body'/m;
    const importers = Object.entries(sources)
      .filter(([, text]) => plain.test(text))
      .map(([path]) => path);
    expect(importers).toEqual([]);
    // Control: the scan finds a plain import, and passes over a type import and an import().
    expect(plain.test("import { RowActionsBody } from './row-actions-body';")).toBe(true);
    expect(plain.test("import type { RowActionsBodyProps } from './row-actions-body';")).toBe(false);
    expect(plain.test("const load = () => import('./row-actions-body');")).toBe(false);
    expect(Object.keys(sources)).toContain(BODY);
  });

  it('keeps what a stand-in held (the focus) in the row, never in a variable of the module: the buttons of every row arrive in one commit and each stand-in is removed in turn (QLT-01 of the review of #948)', () => {
    const source = sources[SHELL] ?? '';
    // The one `let` of the module is the buttons' code, which is the same for every row.
    expect(source.match(/^let \w+/gm)).toEqual(['let arrived']);
    expect(source).toMatch(/const standInHeld = useRef\(false\)/);
  });

  it('keeps the menus, the handle and the "-" out of the shell: the shell imports none of them', () => {
    const shell = staticImportsOf(SHELL, sources[SHELL] ?? '').map((item) => item.specifier);
    for (const gone of ['./move-handle', './move-handle-trigger', './add-node-menu', 'lucide-react', '@/components/shared/icon']) expect(shell, gone).not.toContain(gone);
  });
});
