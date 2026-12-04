import type { ReactNode } from 'react';

/**
 * The first paint of the review's tree, shaped as the Engineer's column will shape it (DEF-174 slice 3b; DL-465: nothing below moves when the column's code arrives): from 1024 px the tree as it was, sticky in a column that is
 * as tall as the row; from 768 to 1023 px the room of the "Parts tree" button above it; below 768 px that room alone, because the tree is then a drawer that the button opens. The room is inert and invisible (no name, no
 * control, nothing to take the focus), `TreeColumn` draws the real button in the same place and the same height, and the page's first paint never holds a tree a phone has no room for. No hook and no `'use client'`:
 * this is markup for the server page, and the column's code replaces it.
 */
export function ReviewColumnFirstPaint({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-s-3 min-[1024px]:self-stretch">
      <div inert aria-hidden="true" data-tree-button-reserve="" className="invisible h-(--control-h) min-[1024px]:hidden" />
      <div className="min-w-0 max-[767px]:hidden min-[1024px]:flex-1">{children}</div>
    </div>
  );
}
