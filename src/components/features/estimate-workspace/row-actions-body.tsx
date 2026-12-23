'use client';

import { Minus } from 'lucide-react';

import { Icon } from '@/components/shared/icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { rowNameOf } from '@/lib/estimates/row-name';
import { addActionOf, addFastenerLabel, addUnderLabel, deleteRowLabel, moveRowLabel } from '@/lib/estimates/tree-actions';

import { AddNodeMenu } from './add-node-menu';
import { AddNodeTrigger, ROW_ACTION_LOOK, ROW_ACTION_SIZE, UNAVAILABLE_LOOK } from './add-node-trigger';
import { MoveHandle } from './move-handle';
import { TOOLBAR_BOX, type RowActionsProps } from './row-actions';

/** What the buttons are given: the row's own props, less `showing`, which is the group's (`row-actions.tsx`). */
/** How a press made on the stand-in is to be replayed on the real handle: the menu opens as a key (focus to its first item) or as a pointer press opens it. */
export type OpenOnArrival = 'keyboard' | 'pointer';

export type RowActionsBodyProps = Omit<RowActionsProps, 'showing'> & { readonly openOnArrival?: OpenOnArrival };

/**
 * The buttons of one row's toolbar (CR-01 item 3C, UX spec section 0.9 row 3), in the group that `RowActions` draws: the **move handle** (3D: a drag among the rows with the same parent, or a click for Move up / Move
 * down), the **"+"** and the **"-"**. This is the part of the toolbar that is not in the first load of `/estimates/[code]` (AQP-540, G8-C-FIRSTLOAD-194, DL-468 (3)): `RowActions` fetches it by `import()` once the
 * page is up, and nothing else imports it. The "+" offers exactly the kinds that `ALLOWED_CHILDREN` allows under this row (`addActionOf`): a menu for a Main Assembly or a Sub-Assembly (its code loads on the first open,
 * `AddNodeMenu`), the Fastener at once for a Part or a Sub-part, and no "+" at all on a Fastener. The "-" opens the existing confirmation, which names the row and every row under it; nothing is deleted by it. Each
 * button's name is its tooltip and its spoken name, and says which row it is for. Tab moves from a row to these buttons. It is drawn only where the person may change the inputs (`treeActionsOffered`); the server asks again.
 */
export function RowActionsBody({ part, kindLabel, onAdd, onDelete, upTo, downTo, onMoveTo, busy = false, describedBy, holdsPart = false, openOnArrival }: RowActionsBodyProps) {
  const add = addActionOf(part.nodeKind, part.slNo.split('.').length);
  const name = rowNameOf(part.label, kindLabel);
  const remove = deleteRowLabel(part.slNo, name);
  const why = busy && describedBy !== undefined ? { 'aria-describedby': describedBy } : {};
  return (
    <div className={TOOLBAR_BOX}>
      <MoveHandle id={`move-${part.id}`} label={moveRowLabel(part.slNo, name)} upTo={upTo} downTo={downTo} onMoveTo={(index) => onMoveTo(part.id, index)} {...(openOnArrival === undefined ? {} : { openOnArrival })} {...(busy ? { unavailable: true, ...(describedBy === undefined ? {} : { describedBy }) } : {})} />
      {add.kind === 'direct' ? <AddNodeTrigger label={addFastenerLabel(part.slNo, name)} unavailable={busy} {...why} onClick={busy ? undefined : () => onAdd(part.id, add.nodeKind)} /> : null}
      {add.kind === 'menu' ? <AddNodeMenu id={`add-node-${part.id}`} label={addUnderLabel(part.slNo, name)} nodeKinds={add.nodeKinds} holdsPart={holdsPart} onChoose={(nodeKind) => onAdd(part.id, nodeKind)} {...(busy ? { unavailable: true, ...(describedBy === undefined ? {} : { describedBy }) } : {})} /> : null}
      <Button
        variant="ghost"
        size="icon"
        aria-label={remove}
        title={remove}
        className={cn(ROW_ACTION_SIZE, ROW_ACTION_LOOK, 'hover:bg-danger-soft hover:text-danger', busy && UNAVAILABLE_LOOK)}
        {...(busy ? { 'aria-disabled': true } : {})}
        {...why}
        onClick={busy ? undefined : () => onDelete(part.id)}
      >
        <Icon icon={Minus} size="large" />
      </Button>
    </div>
  );
}
