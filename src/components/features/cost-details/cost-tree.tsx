import { ChevronDown } from 'lucide-react';
import { Suspense } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { IconSprite, type ResolvedSpriteShape, SpriteIcon, spriteShapes } from '@/components/shared/icon-sprite';
import { NODE_KIND_SHAPES, NodeKindSpriteIcon } from '@/components/shared/node-kind-sprite-icon';
import { PartsTreeList } from '@/components/shared/parts-tree-list';
import { RowName } from '@/components/shared/row-name';
import { TREE_COLUMN_PANEL, TREE_COLUMN_SUMMARY } from '@/components/shared/tree-column-panel';
import { TREE_ROW_NUMBER } from '@/components/shared/tree-row-number';
import { cn } from '@/lib/cn';
import { nodeKindLabel, type NodeKind } from '@/lib/estimate/node-kinds';
import { rowNameOf } from '@/lib/estimates/row-name';

import { COST_TREE_TITLE } from './cost-details-texts';

/**
 * The parts tree column of SCR-07 (AQP-469, DEF-113; UX spec SCR-07 "Layout" and "Responsive"): the estimate's rows in the width of the SCR-05 tree, sticky with a scroll of its own from 1024 px and a foldable panel
 * below it, as SCR-06's (`TREE_COLUMN_PANEL`). It holds names and kinds and **no figure**: each row is the way to that row's own cost details, and the row that is open is `aria-current`. A server component with no
 * hook, so it ships no script. Lead and Admin only, like the screen it is in.
 */

/**
 * What a row of this tree needs, and no more: the tree read of the estimate (`getTree`) has it, and carries no figure (QLT-789-01). Anything else a node holds is not drawn.
 */
export interface CostTreeNode {
  readonly id: string;
  readonly parentId: string | null;
  readonly slNo: string;
  readonly nodeKind: NodeKind;
  /** The name as typed (Description, else Part No.), or an empty text. */
  readonly label: string;
}

/**
 * The row's own look while it is the one that is open: the fill, the weight and the 4 px bar. It is written on that row alone, and not as `aria-[current=page]:` variants on every row of a tree of 500, of which only one
 * can ever be open (AQP-567, DEF-200): the same look on the same row, in about 120 fewer bytes on each of the others.
 */
const OPEN_ROW = 'bg-surface font-semibold shadow-[inset_4px_0_0_var(--primary)]';

/** The arrow of a branch row: one shape of the page's sprite (every branch of this tree is open), at the size of the lucide chevron it replaces. */
const CHEVRON_SHAPE = 'cost-tree-chevron';

/** What the tree's rows point at: the four kinds and the chevron, written once for the page (`IconSprite`). Their lines are read from lucide here, when the module loads, and not on each request (SQR-567-01). */
const COST_TREE_SHAPES: ReadonlyArray<ResolvedSpriteShape> = [...NODE_KIND_SHAPES, ...spriteShapes([{ id: CHEVRON_SHAPE, icon: ChevronDown, strokeWidth: 2 }])];

/** The address of SCR-07 for a row: the task code and the row's Sl. No. */
const costDetailsHref = (code: string, slNo: string): string => `/estimates/${encodeURIComponent(code)}/costs/${encodeURIComponent(slNo)}`;

function TreeRow({
  node,
  kindLabel,
  code,
  openSlNo,
  linked,
}: {
  readonly node: CostTreeNode;
  readonly kindLabel: string;
  readonly code: string;
  readonly openSlNo: string;
  /** False for a row that has no cost details (an assembly recorded under CR-02 item 1): it is in the tree, as its name and kind, and is not a way to a page that does not exist. */
  readonly linked: boolean;
}) {
  const open = node.slNo === openSlNo;
  const className = cn('flex min-h-(--control-h) w-full items-center gap-s-2 rounded-md py-s-1 pr-s-2 pl-s-1 text-body text-ink no-underline fine-wide:min-h-0', linked && 'hover:bg-surface', open && linked && OPEN_ROW);
  const content = (
    <>
      <NodeKindSpriteIcon kind={node.nodeKind} label={kindLabel} />
      <span data-sl-no="" className={TREE_ROW_NUMBER}>
        {node.slNo}
      </span>{' '}
      <span className={cn('min-w-0 flex-1', BREAK_LONG_NAMES)}>
        <RowName label={node.label} kindLabel={kindLabel} />
      </span>
    </>
  );
  if (!linked) return <span className={className}>{content}</span>;
  return (
    <a href={costDetailsHref(code, node.slNo)} {...(open ? { 'aria-current': 'page' as const } : {})} className={className}>
      {content}
    </a>
  );
}

export interface CostTreeProps {
  readonly code: string;
  /** Every row of the estimate, in reading order. */
  readonly nodes: ReadonlyArray<CostTreeNode>;
  /** The Sl. No of the row whose cost details are open. */
  readonly openSlNo: string;
  /** The Sl. No of the rows that have no cost details (the answer's `rowsWithoutDetails`): drawn without a link. */
  readonly withoutDetails?: ReadonlyArray<string>;
}

export function CostTree({ code, nodes, openSlNo, withoutDetails = [] }: CostTreeProps) {
  const open = nodes.find((node) => node.slNo === openSlNo);
  const openName = open === undefined ? '' : `${open.slNo} ${rowNameOf(open.label, nodeKindLabel(open, nodes))}`;
  // Below 1024 px the panel is before the row heading and closed: the Lead came to read one row, whose name is in the summary (AQP-494, DEF-137; UX ruling `scr07-layout-2026-11-28.md`, which withdraws the
  // "stages first" of QLT-789-04). From 1024 px it is the column and shows its content whatever the attribute says (`::details-content`, `TREE_COLUMN_PANEL`). The sprite is before the panel and out of the way
  // (it takes no room and is not read out), and not in it: the shapes must be there when the panel is closed too.
  // The list alone is a Suspense boundary (AQP-567, DEF-200; NFR-009). It holds up to 500 rows and React hydrates them all in one task, which took the page's total blocking time over 200 ms. The page has already
  // read the tree, so the boundary never suspends on the server: the list is written between boundary markers, and while hydrating, React leaves a complete boundary's markup alone, finishes the rest of the page
  // (the row's heading and stages, which are what a person came for), and then hydrates the list afterwards in slices of a few milliseconds that the browser can interrupt. The list has no script of its own, so
  // nothing is lost by this: it has no handler to wait for. A boundary of 500 rows is larger than React's chunk size, so React sets it aside: the shell is sent first, with the sprite, the panel and its summary
  // (closed below 1024 px, the column from 1024 px) in their places and the boundary's place in the panel empty, and the list follows with its own script. The panel is not in the boundary (PRF-567-01, SQR-567-09):
  // it is the layout's first child, so from 1024 px it holds the first column and the body stays in the second, and below 1024 px the summary, with its wrapped name, is in the first paint at its own height, so
  // nothing but the list is late and nothing has a height copied from the panel.
  return (
    <>
      <IconSprite shapes={COST_TREE_SHAPES} />
      <details data-cost-tree="" className={TREE_COLUMN_PANEL}>
        <summary className={TREE_COLUMN_SUMMARY}>
          {COST_TREE_TITLE}{' '}
          {openName === '' ? null : <span className="ml-s-2 min-w-0 font-normal text-ink-2 min-[1024px]:hidden">{`· ${openName}`}</span>}
        </summary>
        <div className="px-s-4 pb-s-4">
          <Suspense fallback={null}>
            <PartsTreeList
              label={COST_TREE_TITLE}
              nodes={nodes}
              readOnlyArrow={<SpriteIcon shape={CHEVRON_SHAPE} size="small" />}
              renderRow={(node, kindLabel) => <TreeRow node={node} kindLabel={kindLabel} code={code} openSlNo={openSlNo} linked={!withoutDetails.includes(node.slNo)} />}
            />
          </Suspense>
        </div>
      </details>
    </>
  );
}
