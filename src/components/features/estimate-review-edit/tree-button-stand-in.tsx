'use client';

import { GitBranch } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

import { Icon } from '@/components/shared/icon';
import { Button } from '@/components/ui/button';
import { EARLY_INTENT_ATTRIBUTE } from '@/lib/ui/early-intent';

import { TREE_HIDE } from '../estimate-workspace/estimate-texts';
import { TreeButtonLabel } from '../estimate-workspace/tree-button-label';

/** The tree column's button, as the column draws it once its code is here: the phone's carries the early-intent mark, the tablet's controls the panel. The stand-in hands the focus to whichever of them is in the page. */
const COLUMN_BUTTON = `[data-review-columns] button[aria-controls="parts-tree-panel"], [data-review-columns] button[${EARLY_INTENT_ATTRIBUTE}="parts-tree"]`;

/** Whether the stand-in held the focus as the column's code took its place: read once by the column when it has mounted (`takeStandInFocus`). */
let heldFocus = false;

/** Whether the phone's stand-in was pressed before the column's code arrived: the column opens its drawer when it has mounted, as SCR-05's button does for a press made before the page was interactive (QLT-05). */
let pressedBeforeArrival = false;

const notePress = (): void => {
  pressedBeforeArrival = true;
};

/** True once if the phone's stand-in was pressed before the column arrived, and then forgets it. */
export function takeStandInPress(): boolean {
  const pressed = pressedBeforeArrival;
  pressedBeforeArrival = false;
  return pressed;
}

/** True once if the stand-in held the focus as it left the page, and then forgets it. */
export function takeStandInFocus(): boolean {
  const held = heldFocus;
  heldFocus = false;
  return held;
}

/** The place the column's own button goes to, so the focus can be handed on after the swap. */
export function focusColumnButton(): void {
  document.querySelector<HTMLElement>(COLUMN_BUTTON)?.focus();
}

export interface TreeButtonStandInProps {
  readonly slNo: string | null;
  readonly name: string;
  readonly kindLabel: string;
}

/**
 * The "Parts tree" button of the review before the column's code has arrived (DEF-174 slice 3b; DEF-176: the order of focus is the same before and after a lazy part arrives; ux-spec 0.41 LT-6): the same button, in the same place and
 * with the same name and height as the one `TreeColumn` draws, one for a phone and one for a tablet (CSS shows the one that fits; from 1024 px there is none). It does nothing when pressed: the tree it would show is not here yet,
 * and a press is harmless. When the column's code takes its place and this button held the focus, the focus goes to the column's button (this is a component of its own so that its layout-effect cleanup runs before React takes
 * the button out of the page, the one moment `document.activeElement` still says whether it held the focus).
 */
export function TreeButtonStandIn({ slNo, name, kindLabel }: TreeButtonStandInProps) {
  const phone = useRef<HTMLButtonElement>(null);
  const tablet = useRef<HTMLButtonElement>(null);
  useLayoutEffect(
    () => () => {
      heldFocus = document.activeElement !== null && (document.activeElement === phone.current || document.activeElement === tablet.current);
    },
    [],
  );
  return (
    <>
      <Button ref={phone} variant="secondary" aria-haspopup="dialog" aria-expanded={false} onClick={notePress} data-tree-stand-in="" className="w-full justify-start min-[768px]:hidden [[data-column-gave-up]_&]:hidden">
        <TreeButtonLabel slNo={slNo} name={name} kindLabel={kindLabel} />
      </Button>
      <Button ref={tablet} variant="secondary" className="justify-start max-[767px]:hidden min-[1024px]:hidden [[data-column-gave-up]_&]:hidden" aria-expanded aria-controls="parts-tree-panel" data-tree-stand-in="">
        <Icon icon={GitBranch} />
        {TREE_HIDE}
      </Button>
    </>
  );
}
