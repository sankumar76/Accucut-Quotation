'use client';

import { useCallback, useLayoutEffect, type ReactNode } from 'react';

import { TreeButtonLabel } from '../estimate-workspace/tree-button-label';
import { TreeColumn } from '../estimate-workspace/tree-column';
import { useTreeWidth, type TreeWidth } from '../estimate-workspace/use-tree-width';

import { focusColumnButton, takeStandInFocus, takeStandInPress } from './tree-button-stand-in';

/** The grid element that holds the tree and the inputs of the review (`estimate-review.tsx`): the column's width is set on it, as `--tree-w`. */
const REVIEW_COLUMNS_SELECTOR = '[data-review-columns]';

/**
 * The review's tree width (DEF-174 slice 3b, AQP-426): the Engineer's `useTreeWidth`, applied to the page's own grid, which the callback ref finds from where it is put. The element it goes on holds no box of its own
 * (`contents`), so the grid's two columns are still the tree's column and the inputs. Returns the width and the callback ref.
 */
export function useReviewColumnsWidth(userId: string): readonly [TreeWidth, (element: HTMLElement | null) => void] {
  const [resize, attach] = useTreeWidth(userId);
  const mark = useCallback((element: HTMLElement | null): void => attach(element === null ? null : element.closest<HTMLElement>(REVIEW_COLUMNS_SELECTOR)), [attach]);
  return [resize, mark];
}

/** Enter on a row of the review is the link's own: the page follows it and the form's title takes the focus, so the column has no focus to move. */
const NO_FOCUS_MOVE = (): void => undefined;

export interface ReviewTreeColumnProps {
  /** The open row, for the button that shows the tree on a phone and on a tablet. */
  readonly selected: { readonly slNo: string; readonly name: string; readonly kindLabel: string } | null;
  readonly resize: TreeWidth;
  /** The tree's live region. */
  readonly announce: (text: string) => void;
  /** True once the controls of the width may be fetched (the form has shown, or there is none to wait for). */
  readonly controlsReady: boolean;
  /** The tree and its frame. `headAction` is the "Tree width" button's place from 1024 px (the frame's head); `framed` is false in the phone's drawer, which is a surface of its own (the head with no card around it). */
  readonly renderTree: (column: { readonly headAction: ReactNode | undefined; readonly framed: boolean }) => ReactNode;
}

/**
 * The review's parts tree where it belongs at each width (DEF-174 slice 3b; UX spec SCR-06): the Engineer's `TreeColumn` (the persistent panel from 1024 px with the resize handle and the "Tree width" button, the tablet's
 * "Parts tree" button, the phone's left drawer) around the review's tree, which the page's rows keep choosing by their own links. A press on a row in the drawer (with a mouse, a finger or Enter) closes it and the open row's title takes the focus (LT-6). The tree
 * is an element handed in, so what it holds (the figures of a Lead's or an Admin's rows) never passes through the Engineer's code (NFR-002).
 */
/** After the tablet's panel has collapsed: the form block is aligned to the start of the view, under the sticky bars (its scroll margin is their height, `--sticky-top`, measured, so nothing is hard-coded here). `nearest` does nothing for a block taller than the view that already covers it, and the title it begins with would stay under the top bar (QLT-21). */
function bringFormIntoView(): void {
  document.getElementById('row-inputs')?.scrollIntoView({ block: 'start' });
}

export function ReviewTreeColumn({ selected, resize, announce, controlsReady, renderTree }: ReviewTreeColumnProps) {
  // The first paint's stand-in for the "Parts tree" button held the focus as this column took its place: the column's own button takes it (DEF-176).
  useLayoutEffect(() => {
    if (takeStandInFocus()) focusColumnButton();
  }, []);
  return (
    <TreeColumn
      label={<TreeButtonLabel slNo={selected?.slNo ?? null} name={selected?.name ?? ''} kindLabel={selected?.kindLabel ?? ''} />}
      announce={announce}
      onOpenPart={NO_FOCUS_MOVE}
      collapseOnOpen
      rowLinks
      openRowKey={selected?.slNo ?? null}
      takePressBeforeArrival={takeStandInPress}
      afterCollapse={bringFormIntoView}
      resize={resize}
      controlsReady={controlsReady}
      desktopClassName="lg:self-stretch"
      panelClassName="lg:flex-1"
      renderPanel={({ headAction }) => renderTree({ headAction, framed: true })}
      renderDrawerPanel={() => renderTree({ headAction: undefined, framed: false })}
    />
  );
}
