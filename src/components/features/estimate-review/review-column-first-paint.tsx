import type { ReactNode } from 'react';

import { TreeButtonStandIn, type TreeButtonStandInProps } from '../estimate-review-edit/tree-button-stand-in';

/**
 * The room of the "Tree width" button in the card's head, as `MenuBox` of the Engineer's column draws it while that button's code is on its way (`tree-resize-slots.tsx`): empty and hidden from the screen readers, so the head is
 * the same height before and after the column's code arrives (DL-465). From 1024 px only.
 */
export const TREE_WIDTH_RESERVE = <span aria-hidden="true" data-tree-width-slot="" className="hidden h-(--control-h) w-(--control-h) lg:block fine-wide:h-[32px] fine-wide:w-[32px]" />;

/**
 * The first paint of the review's tree, shaped as the Engineer's column will shape it (DEF-174 slice 3b; DL-465: nothing below moves when the column's code arrives): from 1024 px the tree as it was, sticky in a column that is
 * as tall as the row; from 768 to 1023 px the "Parts tree" button above it and the panel open; below 768 px that button alone, because the tree is then a drawer that the button opens. The button is a stand-in
 * (`TreeButtonStandIn`: the same name, place and height, it does nothing yet) so Tab reaches it at once and the order of focus is the same when the column's code takes its place (DEF-176); the page's first paint never
 * holds a tree a phone has no room for. The panel has the id the tablet's button controls. No hook and no `'use client'` here: this is markup for the server page, and the column's code replaces it.
 */
export function ReviewColumnFirstPaint({ button, children }: { readonly button: TreeButtonStandInProps; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-s-3 min-[1024px]:self-stretch">
      <TreeButtonStandIn {...button} />
      <div id="parts-tree-panel" className="min-w-0 max-[767px]:hidden [[data-column-gave-up]_&]:max-[767px]:block min-[1024px]:flex-1">
        {children}
      </div>
    </div>
  );
}
