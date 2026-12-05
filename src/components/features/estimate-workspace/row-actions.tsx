'use client';

import { useLayoutEffect, useRef, useState, type ComponentType, type MutableRefObject } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { NodeKind } from '@/lib/estimate/node-kinds';
import type { PartItem } from '@/lib/estimates/tree-client';
import { rowNameOf } from '@/lib/estimates/row-name';
import { actionsLabel, moveRowLabel } from '@/lib/estimates/tree-actions';

import { ROW_ACTION_LOOK, ROW_ACTION_SIZE } from './add-node-trigger';
import type { OpenOnArrival, RowActionsBodyProps } from './row-actions-body';
import { useLazyComponent } from './use-lazy-component';

export interface RowActionsProps {
  readonly part: PartItem;
  /** The name of the row's kind (`nodeKindLabel`: Part or Sub-part follows the siblings): it names the row in the buttons' spoken names when the row has no name yet (AQP-446). */
  readonly kindLabel: string;
  /** Adds a row of this kind last under the row `parentId`. */
  readonly onAdd: (parentId: string, nodeKind: NodeKind) => void;
  /** Opens the confirmation of the delete of this row (nothing is sent yet). */
  readonly onDelete: (id: string) => void;
  /** The place Move up takes this row to among its siblings, or null on the first (`stepOf`), and the place Move down takes it to, or null on the last (CR-01 item 3D). */
  readonly upTo: number | null;
  readonly downTo: number | null;
  /** Moves the row `id` to this place among the rows with the same parent: from a drop of the handle and from its menu. */
  readonly onMoveTo: (id: string, index: number) => void;
  /** A change to the tree is on its way (AQP-343): the "+" and the "-" are `aria-disabled` and keep the focus, and a press does nothing. Absent when not. */
  readonly busy?: boolean;
  /** The ID of the line that says why they are not offered, when it is on screen (`aria-describedby`). */
  readonly describedBy?: string | undefined;
  /** The delete confirmation of this row is open (AQP-418): the toolbar stays in view until the dialog is gone, although the focus is in the dialog. Never `busy`: a change on its way does not show or hide the toolbar. */
  readonly showing?: boolean;
  /** The row already holds a Part (AQP-449, DEF-092): the Part item of its "+" menu reads "Sub-part". */
  readonly holdsPart?: boolean;
}

/**
 * When the toolbar is in view (AQP-418, DEF-075; AQP-448, DEF-091; UX ruling 2026-11-26 item 3). It is `sr-only`: clipped to 1 px with no hit area, and still in the tab order and in the accessibility tree (never `opacity-0`,
 * `hidden`, `invisible` or `display: none`, which either take presses or take the buttons away). It is in view (`not-sr-only`) for a mouse (`mouse:`, globals.css) on the row the pointer is over, which includes its own toolbar
 * line, so the pointer can go down onto it; for a finger (`touch:`) on the open row (`aria-current`) only; and for either while focus is visible anywhere in the row (Tab onto the link shows it before Tab reaches a
 * button) and while a menu of the row is open (the move handle's or the "+": `aria-haspopup`, so the arrows, which also carry `aria-expanded`, do not count). The open row is **not** a cause for a mouse: an add opens the new row,
 * and its toolbar stayed in view under the last row added. The classes read `group/row`, the row of `PartsTreeList`. It is also in view while a press holds it (`data-hold`, `press-hold.ts`, AQP-419 rule P): the
 * toolbars that were in view when a pointer went down stay as they were until the press is over, so a press that moves the focus does not move the row it is aimed at.
 */
const HIDDEN_UNTIL_NEEDED =
  'sr-only data-hold:not-sr-only mouse:group-hover/row:not-sr-only touch:group-has-[[aria-current=true]]/row:not-sr-only group-has-[:focus-visible]/row:not-sr-only group-has-[[aria-haspopup][aria-expanded=true]]/row:not-sr-only';

/** The toolbar's box: 2 px under the row's name, the border and the surface round the buttons. The stand-in sits in the same box as the buttons do, so its height is theirs (44 px, 36 px from 1024 px with a fine pointer, plus the border). */
export const TOOLBAR_BOX = 'mt-[2px] ml-s-1 flex w-fit items-center rounded-md border border-border bg-surface';

/** The buttons' code, kept from the arrival on: a row that mounts after it (a row added, a row moved) draws its buttons in its first render, so the handle a move gives the focus to is there when the focus goes to it (CR-01 item 3D, AC-8). */
let arrived: ComponentType<RowActionsBodyProps> | null = null;

/** The buttons' code: a bare `import()` behind a type-only import above, so none of it (the move handle, the "+" and its menu, the "-") is in the first load of `/estimates/[code]` (AQP-540, NFR-009, ADR-016). */
export const loadRowActionsBody = (): Promise<ComponentType<RowActionsBodyProps>> => import('./row-actions-body').then((module) => (arrived = module.RowActionsBody));

/**
 * The toolbar of one row of the parts tree (CR-01 item 3C, UX spec section 0.9 row 3): a group named after the row, on a line of its own under the row's name (AQP-418, DEF-075: it never floats over a row, so a press on a name is
 * always a press on the row), with the **move handle**, the **"+"** and the **"-"** in it (`RowActionsBody`). It is in view on the hovered row (a mouse), on the open row (touch), on keyboard focus within the row and while one of
 * its menus or its delete confirmation is open, and clipped otherwise (`HIDDEN_UNTIL_NEEDED`).
 *
 * **The group is in the first load and the buttons are not** (AQP-540, G8-C-FIRSTLOAD-194, DL-468 (3)): the buttons are fetched as soon as the row has mounted and are normally here long before a press. Until they arrive the group holds the
 * toolbar's own box with a **stand-in for the handle** in it (DL-551, QLT-02): a button with the handle's name that does nothing, so Tab and Shift+Tab reach the row's handle whether or not the buttons have come, the box has the toolbar's
 * height (the arrival moves no row), and the focus, if it is on the stand-in when they arrive, is handed to the real handle. The group's place, name, reveal rule and `data-row-actions` mark are the same from the first paint, which is
 * what `press-hold.ts` and the toolbar slot of `PartsTreeList` read. It is drawn only where the person may change the inputs (`treeActionsOffered`); the server asks again.
 */
export function RowActions({ showing = false, ...row }: RowActionsProps) {
  const { Component } = useLazyComponent<RowActionsBodyProps>(loadRowActionsBody, true);
  const Body = Component ?? arrived;
  const group = useRef<HTMLDivElement>(null);
  // This row's own: whether its stand-in held the focus as it left the page. Not shared between rows: the buttons of every row arrive in one commit, and each row's stand-in is removed in turn (QLT-01 of the review of PR 948).
  const standInHeld = useRef(false);
  // A press on the stand-in that would open the Move menu (DL-559), kept until the buttons arrive: they open it then, once, if the focus is still on the stand-in (a blur drops it) and the row is not busy.
  const [pressed, setPressed] = useState<OpenOnArrival | null>(null);
  const id = row.part.id;
  const name = rowNameOf(row.part.label, row.kindLabel);
  // The buttons have arrived and the stand-in held the focus as it went (`HandleStandIn`): the real handle takes it. After the commit that put it in the box.
  useLayoutEffect(() => {
    if (Body === null || !standInHeld.current) return;
    standInHeld.current = false;
    group.current?.querySelector<HTMLElement>('[data-move-handle]')?.focus();
  }, [Body]);
  return (
    <div ref={group} data-row-actions="" role="group" aria-label={actionsLabel(row.part.slNo, name)} className={showing ? 'not-sr-only' : HIDDEN_UNTIL_NEEDED}>
      {Body === null ? (
        <div className={TOOLBAR_BOX}>
          <HandleStandIn id={id} label={moveRowLabel(row.part.slNo, name)} held={standInHeld} busy={row.busy === true} onPress={setPressed} />
        </div>
      ) : (
        <Body {...row} {...(pressed === null ? {} : { openOnArrival: pressed })} />
      )}
    </div>
  );
}

/**
 * The stand-in for the move handle until the buttons arrive (DL-551, QLT-02): the same name, size and look as the handle, `aria-busy`, and it does nothing when pressed. It is a component of its own so that its layout-effect cleanup runs
 * before React takes its button out of the page: that is the one moment `document.activeElement` still says whether it held the focus.
 */
function HandleStandIn({ id, label, held, busy, onPress }: { readonly id: string; readonly label: string; readonly held: MutableRefObject<boolean>; readonly busy: boolean; readonly onPress: (press: OpenOnArrival | null) => void }) {
  // Where a press went down and whether it has gone 4 px or more since, as the handle itself reckons a drag (`DRAG_START_PX`, which this file cannot import): a drag is not a press.
  const drag = useRef({ y: 0, moved: false });
  useLayoutEffect(
    () => () => {
      held.current = document.activeElement?.getAttribute('data-move-standin') === id;
    },
    [id, held],
  );
  return <Button variant="ghost" size="icon" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={false} aria-busy="true" data-move-standin={id} className={cn(ROW_ACTION_SIZE, ROW_ACTION_LOOK)} onPointerDown={(event) => { drag.current = { y: event.clientY, moved: false }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { if (event.buttons !== 0 && Math.abs(event.clientY - drag.current.y) >= 4) drag.current.moved = true; }} onClick={(event) => { if (!busy && (event.detail === 0 || !drag.current.moved)) onPress(event.detail === 0 ? 'keyboard' : 'pointer'); }} onKeyDown={(event) => { if (event.key === 'ArrowDown' && !busy) { event.preventDefault(); onPress('keyboard'); } }} onBlur={() => onPress(null)} />;
}
