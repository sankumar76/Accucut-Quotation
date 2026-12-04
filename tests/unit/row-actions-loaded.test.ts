import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { loadRowActionsBody, RowActions, type RowActionsProps } from '@/components/features/estimate-workspace/row-actions';
import { RowActionsBody } from '@/components/features/estimate-workspace/row-actions-body';
import { NODE_KIND_NAMES } from '@/lib/estimate/node-kinds';
import type { PartItem } from '@/lib/estimates/tree-client';

/**
 * AQP-540, G8-C-FIRSTLOAD-194: what the toolbar is once its buttons have arrived (`row-actions-lazy.test.ts` is the first paint, before they do). The code is kept for the life of the page, so a row that mounts after
 * the arrival (a row added, a row moved to a new place) draws its buttons in its first render and the focus that a move gives to the handle finds it (CR-01 item 3D, AC-8). The delete confirmation still stands between the
 * "-" and the delete (a data-loss action, DL-548, §9 (2)). The arrival and the keyboard in a browser: `tests/e2e/estimate-tree.spec.ts` and `estimate-tree-names.spec.ts` (TS-1 to TS-17), in CI at three widths.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const noop = (): void => undefined;
const frame: PartItem = { id: 'p1', parentId: 'm1', slNo: '1.1', label: 'Frame', nodeKind: 'SUB_ASSEMBLY', completeness: 'EMPTY', revision: 1 };

const rowProps = (overrides: Partial<RowActionsProps> = {}) => ({ part: frame, kindLabel: NODE_KIND_NAMES[frame.nodeKind], onAdd: noop, onDelete: noop, upTo: 0, downTo: 1, onMoveTo: noop, ...overrides });

type Props = Record<string, unknown>;
function elementsIn(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (Array.isArray(node)) {
    for (const child of node) elementsIn(child as ReactNode, found);
  } else if (typeof node === 'object' && node !== null && 'props' in node) {
    const element = node as ReactElement<Props>;
    found.push(element);
    elementsIn(element.props['children'] as ReactNode, found);
  }
  return found;
}

// Before any case is collected: the cases below render at the top of their describe blocks.
await loadRowActionsBody();

describe('RowActions once the buttons have arrived (AQP-540)', () => {
  const html = renderToStaticMarkup(createElement(RowActions, rowProps()));

  it('puts the toolbar, as it was, inside the same group: the group is the same and the buttons are in the order Tab walks them (move handle, "+", "-")', () => {
    const body = renderToStaticMarkup(createElement(RowActionsBody, rowProps()));
    expect(html).toMatch(/^<div data-row-actions="" role="group" aria-label="Actions for 1\.1 Frame" class="[^"]*">/);
    expect(html.endsWith(`${body}</div>`)).toBe(true);
    const names = [...html.matchAll(/aria-label="([^"]*)"/g)].map((found) => found[1]);
    expect(names).toEqual(['Actions for 1.1 Frame', 'Move 1.1 Frame', 'Add under 1.1 Frame', 'Delete 1.1 Frame']);
    expect(html.indexOf('data-move-handle')).toBeLessThan(html.indexOf('Add under'));
    expect(html.indexOf('Add under')).toBeLessThan(html.indexOf('Delete 1.1'));
  });

  it('has no box held for the buttons any more: they are the box', () => {
    expect(html).not.toContain('aria-hidden="true" class="mt-[2px]');
    expect(html.match(/mt-\[2px\]/g)).toHaveLength(1);
  });

  it('draws the buttons in the first render of a row that mounts after the arrival (no empty first paint for a row that was added or moved)', () => {
    expect(html).toContain('data-move-handle');
    expect(html).toContain('aria-label="Add under 1.1 Frame"');
  });

  it('keeps the group in view while the delete confirmation of its row is open', () => {
    expect(renderToStaticMarkup(createElement(RowActions, rowProps({ showing: true })))).toMatch(/^<div data-row-actions="" role="group" aria-label="[^"]*" class="not-sr-only">/);
  });
});

describe('the delete confirmation still stands between the "-" and the delete (AQP-540, a data-loss action)', () => {
  const del = (props: Partial<Parameters<typeof RowActionsBody>[0]> = {}) => {
    const onAdd = vi.fn();
    const onDelete = vi.fn();
    const onMoveTo = vi.fn();
    const found = elementsIn(RowActionsBody(rowProps({ onAdd, onDelete, onMoveTo, ...props }))).find((element) => String(element.props['aria-label']).startsWith('Delete '));
    return { button: found, onAdd, onDelete, onMoveTo };
  };

  it('a press on the "-" opens the confirmation of that row and sends, adds and moves nothing', () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    try {
      const { button, onAdd, onDelete, onMoveTo } = del();
      (button?.props['onClick'] as () => void)();
      expect(onDelete).toHaveBeenCalledExactlyOnceWith('p1');
      expect(onAdd).not.toHaveBeenCalled();
      expect(onMoveTo).not.toHaveBeenCalled();
      expect(fetched).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('while a change is on its way the "-" is aria-disabled and a press does nothing', () => {
    const { button, onDelete } = del({ busy: true });
    expect(button?.props['aria-disabled']).toBe(true);
    expect(button?.props['onClick']).toBeUndefined();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('is wired as it was: the toolbar only asks (`tree.askDelete`), and only the dialog\'s own "Delete" confirms (`tree.confirmDelete`)', () => {
    const panel = readFileSync(join(ROOT, 'src/components/features/estimate-workspace/tree-panel.tsx'), 'utf8');
    expect(panel).toMatch(/onDelete=\{tree\.askDelete\}/);
    expect(panel.match(/confirmDelete/g)).toHaveLength(1);
    expect(panel).toMatch(/onConfirm=\{\(\) => void tree\.confirmDelete\(\)\}/);
    const body = readFileSync(join(ROOT, 'src/components/features/estimate-workspace/row-actions-body.tsx'), 'utf8');
    expect(body).not.toMatch(/confirmDelete|fetch\(|method:/);
  });
});
