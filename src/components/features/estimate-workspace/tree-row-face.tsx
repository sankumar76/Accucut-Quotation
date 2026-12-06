import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { NodeKindIcon } from '@/components/shared/node-kind-icon';
import { RowName } from '@/components/shared/row-name';
import { TREE_ROW_NUMBER } from '@/components/shared/tree-row-number';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { Completeness } from '@/lib/estimates/tree-client';

import { CompletenessMark } from './completeness-mark';

/**
 * The link of one row of the parts tree, as the Engineer's tree draws it and as the Lead's and the Admin's tree draws it (DEF-174 slice 3a; ux-spec 0.41 LT-2: "identical, and drawn by the same component", ruled by the
 * ux-expert as: **the Engineer's row stays exactly as it was on master and the Lead's row adapts**). One look for the link, here, and one face for what is in it (`TreeRowFace`). The Engineer's link is a flex row of the kind
 * tile, the number, the name and the status icon, 44 px high for a finger and below 1024 px, 36 px with a mouse from 1024 px; the open row is `aria-current="true"` and has the open-row fill (`--surface-2`) and the 4 px bar
 * of the primary colour, and a hover has the same fill. `TreeNode` draws it byte for byte as master did (`tests/unit/tree-node-markup.test.ts`). Tailwind finds the classes in this file.
 */
export const TREE_ROW_LINK =
  'flex min-h-(--control-h) fine-wide:min-h-(--compact-field-h) cursor-pointer items-center gap-s-2 rounded-md py-s-1 pr-s-2 pl-s-1 text-body text-ink no-underline hover:bg-surface-2 aria-[current=true]:bg-surface-2 aria-[current=true]:font-semibold aria-[current=true]:shadow-[inset_var(--s-1)_0_0_var(--primary)]';

/**
 * The Lead's and the Admin's link: the Engineer's look with its row laid out as the row's grid instead of a flex row. The Lead's row is one grid of four columns (the kind tile, the number, the name, the status icon) and the link
 * takes all four as a **subgrid**, so the second line of the row (the figure line) that sits in the grid's third and fourth columns starts exactly where the name starts, whatever the width of the number: the alignment is the
 * grid's own and nothing is measured. Every class of the Engineer's link is here but `flex`, which is the grid, and `gap-s-2`, which is the column gap.
 */
export const TREE_ROW_LINK_LEAD = `${TREE_ROW_LINK.split(' ')
  .map((token) => (token === 'flex' ? 'grid' : token === 'gap-s-2' ? 'gap-x-s-2' : token))
  .join(' ')} col-span-4 grid-cols-subgrid ${BREAK_LONG_NAMES}`;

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
  /**
   * The Lead's row only (the Engineer never sets it): the link is the row's grid, so the status is one item (the icon, the triangle and the words in a wrapper, so a row with the triangle is still four columns), the name is
   * marked `data-row-name` and a space separates the number from the name, as the link's own name ("1.1 Top cover") has it, so what is seen is in the name (WCAG 2.5.3, axe label-content-name-mismatch). In a flex row the
   * Engineer's elements are what the grid needs and none of this is added.
   */
  readonly inGrid?: boolean;
}

/** What is in a row's link: the kind tile, the number, the name and the status. No hook, no figure, no state. Drawn with no `inGrid` it is what the Engineer's row drew on master, element for element. */
export function TreeRowFace({ kind, kindLabel, slNo, label, completeness, missing = false, inGrid = false }: TreeRowFaceProps) {
  return (
    <>
      <NodeKindIcon kind={kind} label={kindLabel} />
      <span data-sl-no="" className={TREE_ROW_NUMBER}>
        {slNo}
      </span>
      {inGrid ? ' ' : null}
      <span {...(inGrid ? { 'data-row-name': '' } : {})} className="min-w-0 flex-1">
        <RowName label={label} kindLabel={kindLabel} />
      </span>
      {inGrid ? (
        <span className="flex items-center gap-s-2">
          <CompletenessMark completeness={completeness} missing={missing} />
        </span>
      ) : (
        <CompletenessMark completeness={completeness} missing={missing} />
      )}
    </>
  );
}
