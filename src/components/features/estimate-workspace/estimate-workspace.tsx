'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';

import { Notice } from '@/components/shared/notice';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { blockedSummary, CALCULATE_MESSAGE } from '@/lib/estimate/calculate-words';
import { canEditInputs } from '@/lib/estimate/can-edit-inputs';
import { isLocked, type EstimateStatus } from '@/lib/estimate/state-machine';
import { installFirstLoadLeave } from '@/lib/estimates/first-load-leave';
import { askToLeave } from '@/lib/estimates/leave-registry';
import { createSaveGate } from '@/lib/estimates/save-gate';

import type { AutosaveProps } from './autosave';
import type { CalculateBarProps } from './calculate-bar';
import type { CalculateSummaryProps } from './calculate-summary';
import { APPROVED_LOCKED_BODY, AUTOSAVE_FAILED_TITLE, CALCULATE_BAR_FAILED_TITLE, CALCULATE_FAILED_TITLE, CALCULATE_PREPARED_TITLE, CALCULATE_UNSAVED_TITLE, FAILED_BODY, FORM_AREA_TITLE, FORM_AREA_TITLE_ID, LEAVE_FIRST_LOAD_MESSAGE, LEAVE_GUARD_FAILED_TITLE, lockedNoticeTitle } from './estimate-texts';
import { focusFirstField } from './focus-field';
import type { LeaveGuardProps } from './leave-guard';
import { PartForm } from './part-form';
import { PartsTreeArea } from './parts-tree-area';
import { useCalculate } from './use-calculate';
import { useLazyComponent } from './use-lazy-component';
import type { SavedPart } from './use-part-form';
import { treeControlsReady } from './tree-controls-ready';
import { usePartsTree, type PartsTreeState } from './use-parts-tree';
import { useTreeWidth } from './use-tree-width';
import { WorkspaceHeader, type WorkspaceHeaderView } from './workspace-header';

/**
 * SCR-05 "Estimate workspace", the Engineer's page (STORY-05.01 AC-1 to AC-4; CR-01 item 6, AQP-390): the task's header, which shows the customer, its short name and the subject read-only, and the area where the
 * parts tree (STORY-05.02) and the form open. The customer is set when the task is assigned and changed only by a Lead or an Admin on SCR-06, so there is no "choose the customer first" step here: the area is open
 * whether or not a customer is set (an estimate made before CR-01 may have none; Calculate then refuses, in the server's words). It decides nothing: the estimate's state is the server's.
 *
 * **Calculate (STORY-05.09).** The action bar at the bottom presses it. A blocked answer is a summary at the top with each part and field as a link, a triangle on each part in the tree, the words
 * under each blank field and a triangle on each card and in the section strip; a good one turns the page to "Prepared": the badge, the sentence, inputs read-only, part actions hidden and
 * the button "Prepared" (`canEditInputs`, the same rule the server asks again). The page holds the status from the answer, not a guess: the server decided it.
 */

/** The code of the three parts that nobody needs before the page is up, each fetched after it is (`use-lazy-component.ts`; NFR-009: this page's first load has no room left in 200 KB). */
const loadBar = () => import('./calculate-bar').then((module) => module.CalculateBar);
const loadSummary = () => import('./calculate-summary').then((module) => module.CalculateSummary);
/** The warning on leaving (STORY-05.08): typing is possible only once the form's code is here, and this is asked for on mount beside it. Its dialog is an overlay, so it is never imported with a plain import. */
const loadGuard = () => import('./leave-guard').then((module) => module.LeaveGuard);
/** The 30-second save (STORY-05.10): the one timer of the page, in the form's lazy part, asked for on mount beside the form's own code. */
const loadAutosave = () => import('./autosave').then((module) => module.Autosave);
const stay = (): void => undefined;

/**
 * Is the danger notice of an autosave that could not be fetched due (DEF-179, DL-555 (B))? Only once the second try has failed too (`gaveUp`, never `failed`, which is true while the second try is still on its way),
 * and only while the inputs are editable: the autosave runs only for an editable page. A read-only page (Approved, Quoted, Ignored) has none. The words name no control (DL-581 note (6), the ux-expert's QLT-23 ruling), because Save draft may not be on screen.
 */
export const autosaveFailedNoticeDue = (gaveUp: boolean, editable: boolean): boolean => gaveUp && editable;

/**
 * The reserved drawing region (STORY-10.06, FR-087, NFR-023, UD-4): the third track of the form area, after the tree and the form, for a drawing viewer that a later release docks here (FR-093 is
 * "Won't" now, so it is empty, hidden from assistive technology, not a landmark and not focusable). Its width is the one token `--drawing-region-width` (0px now, 340px when a viewer exists); the
 * browser test sets it and no component or setting does. Below 1024 px it is `hidden`: no box, no accessibility tree.
 * Two traps are handled here and nowhere else, so the form and the tree stay as they were:
 * 1. A zero-width flex item still takes the row's gap, so the margin `min(0, width - gap)` gives the gap back while the region is narrower than one gap and is 0 from one gap of width.
 * 2. The token never squeezes the form below one section card (14.5rem, the minimum of the card grid in `part-fields.tsx`): the region is held to what is left after the tree, one card and the
 *    two gaps. At 1024 px a 340px region therefore shows as less, and the cards stay 232 px wide; from 1280 px it has its whole width.
 * The Tailwind spacing scale is replaced (`globals.css`), so the sums are written with the tokens as arbitrary values (`_` is a space).
 */
const DRAWING_REGION = 'hidden lg:block lg:shrink-0 lg:w-(--drawing-region-width) lg:ml-[min(0px,calc(var(--drawing-region-width)_-_var(--s-4)))] lg:max-w-[calc(100%_-_var(--tree-w)_-_14.5rem_-_2*var(--s-4))]';

/**
 * The form's card from 1024 px, where the tree has a card of its own beside it (DEF-081 ruling item 10): it keeps its title, "Parts and inputs", which the rows' links point to, and its group role, but draws no border, fill or padding, as the
 * SCR-05 mock-up draws the form on the page itself. The tree is 320 px now, and a form card with 24 px of padding and a border would cost the form 50 px: at 1280 px the section cards would fall from two columns to one, and a 340 px
 * drawing region would no longer have its whole width (STORY-10.06 AC-2). Below 1024 px the form is a card, as it was.
 */
// The form's card is a card from 768 to 1023 px only. On a phone (AQP-458, DEF-101) it has no border, fill or padding either: the section cards are the form's own cards, as the mock-up draws them, and the width
// they keep is what lets their fields flow two to a row at 360 px (a card inside a card left 268 px, less than the 292 px that two 140 px columns and a 12 px gap need). From 1024 px it is the same, beside the tree.
const FORM_CARD = 'max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none lg:flex-1 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none';
const FORM_CARD_BODY = 'flex max-md:p-0 lg:p-0';

/** The alert of an estimate that was ignored while the Engineer worked (CR-01 item 7D): fetched only when the server says so, by a bare `import()`, so it is in no first load (NFR-009). */
const loadIgnoredAlert = () => import('../estimate-ignore/engineer-ignored-alert').then((module) => module.EngineerIgnoredAlert);

export interface EstimateWorkspaceProps {
  readonly header: WorkspaceHeaderView;
  readonly estimateId: string;
  /** The signed-in user: the key under which this browser keeps the width of the parts tree (AQP-426, FR-112). The ID is the page's own (the server read it for the page); no call is made for it. */
  readonly userId: string;
  /** The Ignored layer is set over the estimate (CR-01 item 7D, AQP-401 AC-8): the page is read-only, with no action bar, and the badge says so. */
  readonly ignored?: boolean;
  /**
   * The Engineer's notice of an ignored task, **server-rendered** and handed in as an element, so it is drawn at first paint outside this client form and adds no client code (NFR-009). Absent while the estimate is not ignored.
   */
  readonly notice?: ReactNode;
  /** SCR-05's customer and folder cards, **server-rendered** (`TaskCards`) and handed in as an element for the same reason: their code is not in the client bundle (NFR-009; the ceiling of PRD 0.58). */
  readonly cards?: ReactNode;
  /** The form's loading ghost, **server-rendered** like `cards` and handed in as an element, so none of its code is in the client bundle (DEF-145, PF-6, NFR-009): the form area shows it from the first paint until the form replaces it, while the tree is read and while the form's code and values arrive. Absent when the server could not draw one. */
  readonly ghost?: ReactNode;
}

export function EstimateWorkspace({ header, estimateId, userId, ignored = false, notice, cards, ghost }: EstimateWorkspaceProps) {
  // The status is the server's: it starts as the page was rendered and becomes PREPARED when Calculate says it did.
  const [status, setStatus] = useState<EstimateStatus>(header.status);
  // A save, an auto-save or a Calculate was refused 409 because the estimate was ignored while the Engineer worked (CR-01 item 7D): the page turns read-only on the spot, stops its timer and says so in one alert.
  const [refusedAsIgnored, setRefusedAsIgnored] = useState(false);
  const serverIgnored = useCallback((): void => setRefusedAsIgnored(true), []);
  const frozen = ignored || refusedAsIgnored;
  // This page is the Engineer's (a Lead or an Admin sees the short header until SCR-06), so the Engineer's rule is the one asked. The Ignored layer is the page's, as the server rendered it, and the server's 409 above.
  const editable = canEditInputs({ status, ignored: frozen }, 'ENGINEER');
  // The tree lives here: the form beside it is for the part chosen in it, and a save of the form gives the tree the part's new revision.
  const tree = usePartsTree(estimateId, serverIgnored);
  // The width of the tree's column (FR-112): set as `--tree-w` on the form area below, which the column, the drawing region and this file's own clamp read.
  const [treeWidth, attachWorkspace] = useTreeWidth(userId);
  // The tree-width controls (handle, Tree width menu) are fetched only once the form has shown, or there is nothing to show it for: the form comes first on a slow network and on a cold development server (DEF-085).
  const [formReported, setFormReported] = useState(false);
  const formShown = treeControlsReady({ formShown: formReported, treeLoadFailed: tree.loadFailed, treeRows: tree.nodes === null ? null : tree.nodes.length });
  const reportFormShown = useCallback((): void => setFormReported(true), []);
  const selected = tree.selected === null ? null : { id: tree.selected.id, slNo: tree.selected.slNo, revision: tree.selected.revision };
  // What Calculate waits for: the part form's saves in flight, and the fields that show a value that is not saved (review SQR-01 of AQP-317).
  const [saves] = useState(createSaveGate);
  const calculation = useCalculate({ estimateId, onPrepared: () => setStatus('PREPARED'), onServerIgnored: serverIgnored, settle: saves.settle });
  const [IgnoredAlert, setIgnoredAlert] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!refusedAsIgnored) return;
    void loadIgnoredAlert().then(
      (loaded) => setIgnoredAlert(() => loaded),
      () => undefined,
    );
  }, [refusedAsIgnored]);
  const bar = useLazyComponent<CalculateBarProps>(loadBar, true);
  const summary = useLazyComponent<CalculateSummaryProps>(loadSummary, calculation.blocked !== null);
  const Bar = bar.Component;
  const Summary = summary.Component;
  const guard = useLazyComponent<LeaveGuardProps>(loadGuard, true);
  const Guard = guard.Component;
  // Asked for again once if the first fetch fails (`needed` true), and the page says so when the second fails too (DEF-179): a silent timer is typing that is lost on a phone or a discarded tab.
  const autosave = useLazyComponent<AutosaveProps>(loadAutosave, true);
  const Autosave = autosave.Component;
  // Until the guard's code is here, or if it never comes, a first-load fallback is the page's guard for the ways out that need no dialog of its own: another part, Sign out, a reload and a closing tab (DEF-178). The
  // effects of one commit run their clean-ups first, so the fallback is withdrawn before the guard registers itself, and never the other way round.
  const guardHere = Guard !== null;
  useEffect(() => (guardHere ? undefined : installFirstLoadLeave({ gate: saves, win: window, doc: document, message: LEAVE_FIRST_LOAD_MESSAGE })), [guardHere, saves]);
  /**
   * Another part, or a new one, takes the form that shows the part now away, with whatever was typed into it and is not saved (STORY-05.08 AC-4, AC-5). So while anything is unsaved the person is asked
   * first, once the saves in flight have finished; with nothing unsaved the choice goes through at once, as before.
   */
  const guarded = (go: () => void): void => (saves.isDirty() ? askToLeave({ proceed: go, cancel: stay }) : go());
  const guardedTree: PartsTreeState = { ...tree, select: (next) => guarded(() => tree.select(next)), addUnder: (parentId, nodeKind) => guarded(() => tree.addUnder(parentId, nodeKind)) };
  const preparedNotice = useRef<HTMLDivElement>(null);
  // The press that prepared the estimate: the button has become "Prepared" and is off, so focus goes to the notice. A reload of a prepared estimate steals nothing (`done` is null).
  useEffect(() => {
    if (calculation.done !== null) preparedNotice.current?.focus();
  }, [calculation.done]);
  const missingFields = useMemo(() => new Map((calculation.blocked ?? []).map((part) => [part.nodeId, new Set(part.fields.map((field) => field.fieldId))])), [calculation.blocked]);
  const missingParts = useMemo(() => new Set(missingFields.keys()), [missingFields]);
  const noFields: ReadonlySet<string> = useMemo(() => new Set<string>(), []);

  /** A save went through: the tree takes the part's revision and icon, and the summary drops the fields that now have a value. */
  const saved = (part: SavedPart): void => {
    tree.applySaved(part);
    calculation.filled(part.id, part.inputs);
  };

  return (
    <>
      <WorkspaceHeader view={{ ...header, status, ignored: frozen }} notice={notice} cards={cards} />
      {refusedAsIgnored && !ignored && IgnoredAlert !== null ? <IgnoredAlert /> : null}
      {Autosave === null ? null : <Autosave gate={saves} enabled={editable} calculating={calculation.busy} />}
      {Guard !== null ? (
        <Guard gate={saves} />
      ) : guard.failed ? (
        // The warning on leaving could not be fetched: the page then has no protection for what is typed, and says so instead of looking as if it had (review SQR-05).
        <Notice tone="danger" title={LEAVE_GUARD_FAILED_TITLE} />
      ) : null}
      {autosaveFailedNoticeDue(autosave.gaveUp, editable) ? <Notice tone="danger" title={AUTOSAVE_FAILED_TITLE} /> : null}
      {calculation.blocked === null ? null : Summary === null ? (
        // The list's code is on its way (or could not be fetched): the sentence is the server's, and it is never missing.
        <Notice tone="danger" title={blockedSummary(calculation.blocked.length)} />
      ) : (
        <Summary parts={calculation.blocked} onChoosePart={guardedTree.select} focusRequest={calculation.focusRequest} />
      )}
      {calculation.problem === null ? null : (
        <Notice tone="danger" title={calculation.problem.kind === 'refused' ? calculation.problem.message : calculation.problem.kind === 'unsaved' ? CALCULATE_UNSAVED_TITLE : CALCULATE_FAILED_TITLE}>
          {calculation.problem.kind === 'failed' ? FAILED_BODY : null}
        </Notice>
      )}
      {status === 'PREPARED' && !frozen ? (
        // The state "Prepared": the one sentence the server answers with and nothing else. No number from the calculation is anywhere (NFR-002). Focus comes here after the press that prepared it.
        <div ref={preparedNotice} tabIndex={-1} data-calculate-prepared="" className="rounded-md">
          <Notice tone="success" title={CALCULATE_PREPARED_TITLE}>
            {calculation.done ?? CALCULATE_MESSAGE}
          </Notice>
        </div>
      ) : null}
      {isLocked(status) && !frozen ? (
        // Neither banner is drawn while the estimate is ignored: the Engineer's notice says so and does not name the status underneath (DEF-078, UX 12944 section 4), and "the task has moved to Closed" would be false.
        // The state "Approved" or "Quoted": the words of the G3 screen and nothing else, so no price and no figure is anywhere (NFR-002). The title is the status's own word (QLT-C-02). Inputs are read-only because `canEditInputs` says so, and the server refuses a write.
        <Notice tone="success" title={lockedNoticeTitle(status)}>
          {APPROVED_LOCKED_BODY}
        </Notice>
      ) : null}
      {/* The form area: the parts tree is a card of its own (its head, "Parts tree", is its own) beside the form's card, "Parts and inputs", which the rows' links point to (DEF-081 ruling item 10, SCR-05). */}
      <div ref={attachWorkspace} className="flex flex-col gap-s-4 lg:flex-row lg:items-start">
        <PartsTreeArea tree={guardedTree} editable={editable} onOpenPart={focusFirstField} missingIds={missingParts} resize={treeWidth} controlsReady={formShown} />
        <Card role="group" aria-labelledby={FORM_AREA_TITLE_ID} data-form-area="" className={FORM_CARD}>
          {/* Not drawn: the form's own head (eyebrow, number and name, progress) is the head of the card in the SCR-05 mock-up (DEF-097). The title stays for the rows' links and the group's name. */}
          <CardHeader className="sr-only">
            <CardTitle id={FORM_AREA_TITLE_ID}>{FORM_AREA_TITLE}</CardTitle>
          </CardHeader>
          <CardContent className={FORM_CARD_BODY}>
            <PartForm estimateId={estimateId} part={selected} editable={editable} nodes={tree.nodes} ghost={ghost} treeUnread={tree.nodes === null && !tree.loadFailed} onSaved={saved} onChanged={tree.readAgain} ownMove={tree.ownMove} onNamed={tree.applyLabel} onServerIgnored={serverIgnored} missing={selected === null ? noFields : (missingFields.get(selected.id) ?? noFields)} gate={saves} onShown={reportFormShown} />
          </CardContent>
        </Card>
        <div data-drawing-region="" aria-hidden="true" className={DRAWING_REGION} />
      </div>
      {isLocked(status) || frozen ? null : Bar !== null ? (
        <Bar prepared={status === 'PREPARED'} calculation={calculation} gate={saves} onChoosePart={guardedTree.select} />
      ) : bar.failed ? (
        // The button's code could not be fetched: the person is told so and what to do, never left with no button and no word (review SQR-06 of AQP-317).
        <Notice tone="danger" title={CALCULATE_BAR_FAILED_TITLE} />
      ) : null}
    </>
  );
}
