import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { NodeKindIcon } from '@/components/shared/node-kind-icon';
import { RowName } from '@/components/shared/row-name';
import { TREE_ROW_NUMBER } from '@/components/shared/tree-row-number';
import { cn } from '@/lib/cn';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { Completeness } from '@/lib/estimates/tree-client';

import { CompletenessMark } from './completeness-mark';

/**
 * The link of one row of the parts tree, as the Engineer's tree draws it and as the Lead's and the Admin's tree draws it (DEF-174 slice 3a; ux-spec 0.41 LT-2: "identical, and drawn by the same component"): **one look** for
 * the link, here, and **one face** for what is in it (`TreeRowFace`). The link is a grid of four columns (the kind tile, the number, the name, the status icon) with the gap, padding, least height and fonts of SCR-05's row
 * (44 px for a finger and below 1024 px, 36 px with a mouse from 1024 px); the open row is `aria-current="true"` and has the open-row fill (`--surface-2`) and the 4 px bar of the primary colour, and a hover has the same fill.
 * The Engineer's `TreeNode` and the Lead's `TreeRow` take the look from here and neither keeps a copy. Tailwind finds the classes in this file.
 */
export const TREE_ROW_LINK =
  'grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-s-2 min-h-(--control-h) fine-wide:min-h-(--compact-field-h) cursor-pointer rounded-md py-s-1 pr-s-2 pl-s-1 text-body text-ink no-underline hover:bg-surface-2 aria-[current=true]:bg-surface-2 aria-[current=true]:font-semibold aria-[current=true]:shadow-[inset_var(--s-1)_0_0_var(--primary)]';

/**
 * The Lead's and the Admin's row is one grid of the same four columns and its link takes all four as a **subgrid**, so the second line of the row (the figure line) that sits in the grid's third and fourth columns starts
 * exactly where the name starts, whatever the width of the number: the alignment is the grid's own and nothing is measured. The link's look is the Engineer's, with the columns taken from the row.
 */
export const TREE_ROW_LINK_SUBGRID = `${TREE_ROW_LINK
  .split(' ')
  .filter((token) => !token.startsWith('grid-cols-'))
  .join(' ')} col-span-4 grid-cols-subgrid`;

export interface TreeRowFaceProps {
  readonly kind: NodeKind;
  /** The name of the row's kind ("Part" or "Sub-part" by its siblings, `nodeKindLabel`): the tooltip and the spoken name of the kind icon. */
  readonly kindLabel: string;
  readonly slNo: string;
  /** The row's name as typed (Description, else Part No.), or an empty text: `RowName` draws it, or the kind's own name in a muted style. */
  readonly label: string;
  /** How much of the part's inputs is filled, or `undefined` when it is not known: no status icon is drawn then, never a guess. */
  readonly completeness: Completeness | undefined;
  /** Calculate found a missing input in this part: the triangle and its words follow the status icon. */
  readonly missing?: boolean;
}

/** What is in a row's link, in the four columns: the kind tile, the number, the name and the status. No hook, no figure, no state: the same markup for the Engineer's row and the Lead's. */
export function TreeRowFace({ kind, kindLabel, slNo, label, completeness, missing = false }: TreeRowFaceProps) {
  return (
    <>
      <NodeKindIcon kind={kind} label={kindLabel} />
      <span data-sl-no="" className={TREE_ROW_NUMBER}>
        {slNo}
      </span>
      {/* A space in the markup, as the review row had before: the grid ignores it, and a link with a name of its own ("1.1 Top cover") reads the number and the name apart, so what is seen is in the name (WCAG 2.5.3, axe label-content-name-mismatch). */}{' '}
      <span data-row-name="" className={cn('min-w-0', BREAK_LONG_NAMES)}>
        <RowName label={label} kindLabel={kindLabel} />
      </span>
      <span className="flex items-center gap-s-2">
        <CompletenessMark completeness={completeness} missing={missing} />
      </span>
    </>
  );
}
