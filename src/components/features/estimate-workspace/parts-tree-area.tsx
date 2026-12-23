'use client';

import { nodeKindLabel } from '@/lib/estimate/node-kinds';

import { TreeButtonLabel } from './tree-button-label';
import { TreeColumn } from './tree-column';
import { TreePanel } from './tree-panel';
import type { TreeWidth } from './use-tree-width';
import type { PartsTreeState } from './use-parts-tree';

export interface PartsTreeAreaProps {
  /** The tree and what its buttons do: it lives in the workspace, because the part form beside it follows the part chosen here. */
  readonly tree: PartsTreeState;
  readonly editable: boolean;
  /** Enter on a part: its form takes the focus (STORY-05.03, review SQR-11). On a phone the drawer closes first, and the focus goes to the form when it has. */
  readonly onOpenPart: () => void;
  /** The parts Calculate found a missing input in (STORY-05.09). */
  readonly missingIds?: ReadonlySet<string>;
  /** The width of the column and what changes it (AQP-426): from 1024 px, in the browser, the column has its resize handle and the head its "Tree width" button. */
  readonly resize: TreeWidth;
  /** True once the part form has shown (or there is no part to show it for): only then are the handle's and the menu's code fetched, so it never competes with the form's. Their places are kept meanwhile. */
  readonly controlsReady: boolean;
}

/**
 * The Engineer's parts tree where it belongs at each width (STORY-05.02 AC-9; UX spec SCR-05 "Responsive"): `TreeColumn` is the panel, the tablet's button and the phone's drawer (the Lead's and the Admin's review uses the
 * same one, DEF-174 slice 3b), and this draws the tree in them: the card with the "Tree width" button in its head beside the form, and the head with no card around it in the drawer (DEF-081 item 10). The button names the
 * current part (the branch icon, "Parts tree" and, muted, "1.1 Base frame": `TreeButtonLabel`, AQP-458).
 */
export function PartsTreeArea({ tree, editable, onOpenPart, missingIds, resize, controlsReady }: PartsTreeAreaProps) {
  const { selected } = tree;
  const label = <TreeButtonLabel slNo={selected?.slNo ?? null} name={selected?.label ?? ''} kindLabel={selected === null ? '' : nodeKindLabel(selected, tree.nodes ?? [])} />;
  const missing = missingIds === undefined ? {} : { missingIds };
  return (
    <TreeColumn
      label={label}
      announce={tree.announce}
      select={tree.select}
      onOpenPart={onOpenPart}
      resize={resize}
      controlsReady={controlsReady}
      // The panel is a card of its own beside the form and above it on a tablet; in the phone drawer, which is a surface of its own, it keeps its head and has no card around it (DEF-081 item 10).
      renderPanel={({ headAction, open }) => <TreePanel tree={tree} editable={editable} onOpen={open} {...missing} {...(headAction === undefined ? {} : { headAction })} />}
      renderDrawerPanel={({ open }) => <TreePanel tree={tree} editable={editable} onOpen={open} opensOnPress framed={false} {...missing} />}
    />
  );
}
