'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';

import { APPROVED_NOTICE_ID } from '@/components/features/estimate-approve/approve-ids';
import { IGNORED_NOTICE_ID } from '@/components/features/estimate-ignore/ignore-ids';
import { QUOTED_NOTICE_ID } from '@/components/features/estimate-quote/mark-quoted-ids';
import { FirstOpenFailure } from '@/components/shared/first-open-failure';
import { useFirstOpen } from '@/components/shared/use-first-open';
import { Button } from '@/components/ui/button';
import { EARLY_INTENT_ATTRIBUTE } from '@/lib/ui/early-intent';

import type { UnlockDialogProps } from './unlock-dialog';
import { CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID } from './unlock-ids';

/**
 * The Unlock button of an approved estimate on SCR-06 (STORY-06.08 AC-1; UX spec SCR-06 "Approved" and SCR-09): a script as small as it can be (NFR-009, ADR-016: `/estimates/[code]` has a budget, and this page is
 * measured by CI stage 11b). **The dialog is not in the first load**: its code is fetched by a bare `import()` on the first press, through the loader every overlay uses (`useFirstOpen`, architecture section 10), and
 * the type of its props is imported as a type only. A press before the page was interactive is kept (`data-early-intent`).
 *
 * Nothing is decided here. After a good unlock, and after an answer that left the page out of date or was lost, the page is drawn again by the server (`router.refresh()`), so the Draft state reaches the screen
 * the way it always does. When the button leaves the page with the unlock, focus goes to the notice of the unlocked estimate, so it is not lost. After a send-back, or a refusal of one, it goes to the notice that says what
 * is true now (`sendBackFocusTarget`, DEF-168).
 */

/** Fetched on the first press only (NFR-009). A fetch that fails is shown as the first-open failure line, and the next press tries again. */
const loadDialog = () => import('./unlock-dialog').then((module) => module.UnlockDialog);

const FAILURE_ID = 'review-unlock-first-open-failure';

/** The notices a send-back can leave on the redrawn page, in the order the ux-expert gave (DEF-168): what is true now comes first. */
const SEND_BACK_NOTICE_IDS = [IGNORED_NOTICE_ID, QUOTED_NOTICE_ID, APPROVED_NOTICE_ID, CLEARED_NOTICE_ID, UNLOCKED_NOTICE_ID];

/** Where focus goes when the Send back button leaves the page (WCAG 2.4.3): the first of the notices that is drawn, else the page heading. Never the button, which the redraw takes away. */
export function sendBackFocusTarget(): HTMLElement | null {
  for (const id of SEND_BACK_NOTICE_IDS) {
    const notice = document.getElementById(id);
    if (notice !== null) return notice;
  }
  return document.querySelector<HTMLElement>('h1');
}

/** The place focus goes to when the button leaves: after an unlock, its notice; after a send-back, `sendBackFocusTarget`. */
const focusTargetOf = (sendBack: boolean | undefined): HTMLElement | null => (sendBack === true ? sendBackFocusTarget() : document.getElementById(UNLOCKED_NOTICE_ID));

export interface UnlockButtonProps {
  readonly id: string;
  readonly label: string;
  /** What the failure line says when the dialog's code did not come. */
  readonly failedLine: string;
  readonly estimateId: string;
  /** The task's code, for the dialog's title. */
  readonly code: string;
  /** CR-02 AQP-521: this is the "Send back to Engineer" button of a Prepared estimate; the dialog (fetched on the first press, as the unlock's) is told so. */
  readonly sendBack?: boolean;
}

export function UnlockButton({ id, label, failedLine, estimateId, code, sendBack }: UnlockButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, startRefresh] = useTransition();
  const first = useFirstOpen<UnlockDialogProps>({ id, load: loadDialog, onOpen: () => setOpen(true) });
  // The press is over: the page is being drawn again, so focus goes to the place the person is going to (`leaving`), once the button is gone or the press worked (`done`). Otherwise it goes back to the button.
  const leaving = useRef(false);
  const done = useRef(false);

  // The button leaves the page with the page being drawn again, taking the dialog and focus with it: hand focus to the place the person is going to.
  useEffect(
    () => () => {
      if (leaving.current) focusTargetOf(sendBack)?.focus();
    },
    [sendBack],
  );

  const refresh = (): void => startRefresh(() => router.refresh());
  const Dialog = first.Overlay;
  return (
    <div className="relative flex flex-col gap-s-1">
      <Button
        id={id}
        variant="secondary"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-busy={first.pending || undefined}
        aria-describedby={first.failed ? FAILURE_ID : undefined}
        {...{ [EARLY_INTENT_ATTRIBUTE]: id }}
        onClick={(event) => first.activate(event.detail === 0)}
        className="w-full md:w-auto"
      >
        {label}
      </Button>
      {first.failed ? <FirstOpenFailure id={FAILURE_ID} message={failedLine} align="left" /> : null}
      {Dialog === null ? null : (
        <Dialog
          open={open}
          onOpenChange={setOpen}
          estimateId={estimateId}
          code={code}
          sendBack={sendBack}
          onUnlocked={() => {
            leaving.current = true;
            done.current = true;
            setOpen(false);
            refresh();
          }}
          onStale={() => {
            // The page is out of date, or no answer came and the unlock may have gone through: it is drawn again, and if it did the button goes and focus goes to the notice. The dialog stays open with its sentence until then.
            leaving.current = true;
            refresh();
          }}
          onCloseAutoFocus={(event) => {
            // Radix has no trigger to return focus to, so it is placed here: where the person is going, or back on the button. A send-back that is still Prepared (the answer was lost) keeps its button, and Keep it prepared and Escape go back to it.
            event.preventDefault();
            const button = document.getElementById(id);
            (((sendBack !== true || done.current || button === null) && leaving.current ? focusTargetOf(sendBack) : null) ?? button)?.focus();
          }}
        />
      )}
    </div>
  );
}
