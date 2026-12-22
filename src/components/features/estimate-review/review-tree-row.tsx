import Link from 'next/link';
import type { ReactNode } from 'react';

import { QuantityTag } from '@/components/shared/quantity-tag';
import { TOUCH_LINK } from '@/components/shared/touch-link';
import { cn } from '@/lib/cn';
import { isAssemblyKind } from '@/lib/estimate/assembly-kind';
import { hasRowName, NO_DESCRIPTION_YET, rowNameOf } from '@/lib/estimates/row-name';
import { formatCount, formatFigure } from '@/lib/money';
import type { Completeness } from '@/lib/estimates/tree-client';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

import { COMPLETENESS_TEXT } from '../estimate-workspace/completeness-look';
import { TREE_MISSING_INPUTS } from '../estimate-workspace/estimate-texts';
import { TREE_ROW_LINK_LEAD, TreeRowFace } from '../estimate-workspace/tree-row-face';

import { CLEARED, COST_DETAILS_LINK, COUNT_HIDDEN_LABEL, COUNT_UNIT, NOT_AVAILABLE, NO_FIGURE_YET } from './review-texts';

/**
 * One row of the review's parts tree (AQP-488, DEF-131; DEF-174 slice 3a, ux-spec 0.41 LT-2 and "Even rows"). **The first line is the Engineer's, drawn by the same component** (`TreeRowFace` in the link, the link's look from
 * `TREE_ROW_LINK_LEAD`: the Engineer's look over the row's own columns): the kind tile, the number, the name and the status icon. **The second line is the Lead's own and is two sub-lines, each drawn only when it has something to hold**
 * (UX ruling of 16 Dec 2026, DEF-216 / AQP-643, `scr06-tree-look-2026-12-16.md`). **Sub-line 1**, 24 px on one line and 42 px when the figure drops to its own line (the drawer gives a row 256 px, so it wraps once when its boxes do not fit: ruling Amendment 1): the count for the whole order at the left (only when it was typed: a count that was not typed draws nothing, no dash and no words), the
 * "Quantity 0" mark, and the row's own figure at the right under the status icon, in tabular numerals, on a figured row only: the figure while the figures are current (or the italic "Not available" where it cannot be worked out: UX ruling of 20 Dec 2026, section 14), the italic "Cleared" while they are cleared, and **nothing at all while
 * nothing is calculated** (no dash: UX ruling of 20 Dec 2026, N-1; the words "No figure yet" are in the link's name, N-4). A Main Assembly or a Sub-Assembly recorded without figures has the count alone, and none at all when it has no count: its row is then the Engineer's row. **Sub-line 2**: the way to
 * the row's cost details, alone on its own line, only while the figures are current (the page it opens has nothing to show otherwise): 24 px with a mouse from 1024 px and 44 px otherwise (NFR-017, WCAG 2.5.8). The row is **one grid of four
 * columns** and the link is a subgrid over it, so both sub-lines (columns three and four) start exactly where the name starts. There is no margin above them: the link's own 4 px of padding is the only gap. US dollars and euros are not in
 * the row: the open row's "This row" line and SCR-07 say them.
 * **No hook and no `'use client'`**: the server tree of an estimate that cannot be edited (Approved, Quoted, ignored) and the editing island of one that can both draw their rows with this one component, so the two cannot drift.
 * **A press on the link is the page's own navigation in both** (Next's `Link`, `replace` where the page has the leave guard): the guard counts the router's writes of a row (GitHub issue 845, DL-487 to DL-495) and the island
 * follows the address the guard ends on, so a modified click (a new tab) is the browser's. The island hands it `takesFocus` (the row that was just added takes the focus).
 */

/** What the figure cell holds when there is a figure cell: the figure while the figures are current (the italic "Not available" where it is `null`: never a dash, never a falsy test, since a real zero is a figure), the italic "Cleared" while they are cleared. While nothing is calculated the cell is not drawn at all (N-1). */
function figureOf(state: Exclude<CostsView['state'], 'none'>, node: CostNode): ReactNode {
  if (state !== 'current') return <span className="italic">{CLEARED}</span>;
  const price = node.figures?.unitPrice ?? null;
  return price === null ? <span className="italic">{NOT_AVAILABLE}</span> : formatFigure(price);
}

/** The figure cell at the right of sub-line 1: the figure in the figure's own weight and colour, in tabular numerals. */
const FIGURE_CELL = 'ml-auto text-body font-semibold text-ink fine-wide:leading-[24px] tabular-nums';

/** The address of SCR-07 for a row: the task code and the row's Sl. No (STORY-06.03). A Lead and an Admin only: this folder is loaded for no one else. */
export const costDetailsHref = (code: string, slNo: string): string => `/estimates/${encodeURIComponent(code)}/costs/${encodeURIComponent(slNo)}`;

/** The address of a row's inputs on this page (AQP-488, DEF-131 Stage 1): the row is in the address, so the choice survives a reload and can be sent on; `#row-inputs` is where the block begins. */
export const inputsHref = (code: string, slNo: string): string => `/estimates/${encodeURIComponent(code)}?row=${encodeURIComponent(slNo)}#row-inputs`;

export interface TreeRowProps {
  readonly node: CostNode;
  readonly kindLabel: string;
  readonly state: CostsView['state'];
  readonly code: string;
  readonly warned: boolean;
  readonly selected: boolean;
  /** The page has the leave guard (the review while it is editable): a row link then replaces the page's entry, since the guard counts on its own entry being the only one above the page's (DEF-149, PF-23). Pages without the guard keep their own behaviour. */
  readonly guarded?: boolean;
  /** The island only: a refused Recalculate named this row (ED-25): the triangle and its words follow the name, as on SCR-05. */
  readonly missing?: boolean;
  /**
   * How much of the part's inputs is filled (DEF-174; STORY-05.11 AC-4): the Engineer's status icon follows the name and the link's own name ends with the words. An input fact joined by ID, never a figure (NFR-002). `undefined`
   * when the page does not know it (its read failed, or the island has not read the tree yet): no icon is drawn, never a guess.
   */
  readonly completeness?: Completeness | undefined;
  /** The island only: true once for the row that was just added, whose link then takes the focus when it is mounted (CR-01 item 3C AC-3). A ref callback, so nothing is read while rendering. */
  readonly takesFocus?: ((id: string) => boolean) | undefined;
}

export function TreeRow({ node, kindLabel, state, code, warned, selected, guarded = false, missing = false, completeness, takesFocus }: TreeRowProps) {
  // The row's name by the one rule (AQP-446): typed, else the kind's own name, muted, with the words for a screen reader. The "Cost details" link says it in plain words.
  const name = rowNameOf(node.name, kindLabel);
  // A Main Assembly and a Sub-Assembly recorded without figures have a count and no figure (CR-02 item 1): no price and no cost details. An older record keeps its figures (A1b).
  const figured = !(isAssemblyKind(node.nodeKind) && node.figures === null);
  // The figure cell is drawn only when there is something to show in it: nothing at all while nothing is calculated, not even a dash (UX ruling of 20 Dec 2026, `scr06-no-dash-2026-12-20.md`, N-1, N-2). The words "No figure yet" are said by the link's name.
  const showsFigure = figured && state !== 'none';
  // Sub-line 1 is drawn when the row has a count, a warning mark or a figure cell, and not otherwise: a row with none of them is the Engineer's row, with no second line (DEF-216, N-2).
  const hasSubLine1 = node.count !== null || warned || showsFigure;
  // The link has a name of its own (below), which hides the words inside it from a screen reader, so the status and the "missing" mark are said at its end, in the Engineer's words.
  // A figured row with nothing calculated says so last (N-4): the dash that said it is gone from the row, so the words live here and take no room.
  const statusWords = `${completeness === undefined ? '' : `, ${COMPLETENESS_TEXT[completeness]}`}${missing ? `, ${TREE_MISSING_INPUTS}` : ''}${figured && state === 'none' ? `, ${NO_FIGURE_YET}` : ''}`;
  return (
    <div data-review-row="" className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] gap-x-s-2 pb-s-1">
      {/* The first line is the link to this row's inputs (AQP-488): a soft navigation, so the tiles and the tree do not jump and no code is read again. Its name is the number and the name, "1.4 Top cover". */}
      <Link
        href={inputsHref(code, node.slNo)}
        data-row-link=""
        replace={guarded}
        scroll={false}
        prefetch={false}
        // The name starts with the kind (the icon's own label) and then says what the text says, word for word, so what is seen is in the name (WCAG 2.5.3, axe label-content-name-mismatch): "Sub-Assembly 1.4 Top cover".
        aria-label={`${kindLabel} ${node.slNo} ${hasRowName(node.name) ? node.name : `${kindLabel}${NO_DESCRIPTION_YET}`}${statusWords}`}
        {...(selected ? { 'aria-current': 'true' as const } : {})}
        {...(takesFocus === undefined
          ? {}
          : {
              ref: (link: HTMLAnchorElement | null) => {
                if (link !== null && takesFocus(node.id)) link.focus();
              },
            })}
        className={TREE_ROW_LINK_LEAD}
      >
        <TreeRowFace kind={node.nodeKind} kindLabel={kindLabel} slNo={node.slNo} label={node.name} completeness={completeness} missing={missing} inGrid />
      </Link>
      {/* Sub-line 1, in the grid's third and fourth columns: the count at the left (only when it was typed), the mark of a warned row, and the row's own figure at the right. Not drawn when the row has nothing to put on it. */}
      {hasSubLine1 ? (
        <div data-tree-fig="" className="col-start-3 col-span-2 flex min-h-[24px] flex-wrap items-center gap-x-s-3 gap-y-s-1 pr-s-2 text-label text-ink-2">
          {node.count === null ? null : (
            <span className="tabular-nums">
              <span className="sr-only">{`${COUNT_HIDDEN_LABEL}: `}</span>
              {`${formatCount(node.count)} ${COUNT_UNIT}`}
            </span>
          )}
          {warned ? <QuantityTag /> : null}
          {showsFigure ? (
            <span data-tree-figure="" className={FIGURE_CELL}>
              {figureOf(state, node)}
            </span>
          ) : null}
        </div>
      ) : null}
      {/* Sub-line 2: the way to the cost details, alone on its own line, only while the figures are current (SCR-07 has nothing to show before the first Calculate and after the figures are cleared). */}
      {figured && state === 'current' ? (
        <div data-tree-cost-link="" className="col-start-3 col-span-2 flex text-label">
          <a href={costDetailsHref(code, node.slNo)} className={cn(TOUCH_LINK, 'fine-wide:leading-[24px] font-semibold text-primary-ink underline underline-offset-2')}>
            {COST_DETAILS_LINK}
            <span className="sr-only">{` for ${node.slNo} ${name}`}</span>
          </a>
        </div>
      ) : null}
    </div>
  );
}
