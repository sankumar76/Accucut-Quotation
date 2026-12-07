'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from 'react';

import { PartsTreeList } from '@/components/shared/parts-tree-list';
import { TreeLegend } from '@/components/shared/tree-legend';
import { rowNameOf } from '@/lib/estimates/row-name';
import { nodeKindLabel } from '@/lib/estimate/node-kinds';
import { createClearedRefresh } from '@/lib/estimates/cleared-refresh';
import { followAddress, joinRows, removedElsewhere, seedOpenedBy, writeRowAddress, type OpenRow } from '@/lib/estimates/review-tree-edit';
import { withoutFilled } from '@/lib/estimates/calculate-missing';
import { askToLeave } from '@/lib/estimates/leave-registry';
import type { PartFormSeed } from '@/lib/estimates/part-form-seed';
import { reviewBlocked, reviewCalculating, reviewSaveGate } from '@/lib/estimates/review-save-gate';
import type { PartItem } from '@/lib/estimates/tree-client';
import type { EstimateStatus } from '@/lib/estimate/state-machine';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

import { PartHead } from '../estimate-workspace/part-head';
import { Notice } from '@/components/shared/notice';
import { blockedSummary } from '@/lib/estimate/calculate-words';

import type { CalculateSummaryProps } from '../estimate-workspace/calculate-summary';
import { treeRowsLabel } from '../estimate-workspace/estimate-texts';
import { ReviewForm } from '../estimate-workspace/review-form';
import { StatusLegend } from '../estimate-workspace/status-legend';
import { treeControlsReady } from '../estimate-workspace/tree-controls-ready';
import { TreePanel } from '../estimate-workspace/tree-panel';
import { useLazyComponent } from '../estimate-workspace/use-lazy-component';
import { usePartsTree, type PartsTreeState } from '../estimate-workspace/use-parts-tree';
import { REVIEW_CALCULATE_ID } from '../estimate-review/review-ids';
import { ReviewRowLine } from '../estimate-review/review-row-line';
import { TreeRow } from '../estimate-review/review-tree-row';
import { ReviewInputsGroup } from '../estimate-review/review-inputs-group';
import { ReviewTreeFrame, TreeFootNotes } from '../estimate-review/review-tree';
import { ReviewTreeColumn, useReviewColumnsWidth } from './review-tree-column';
import { inputsNotice, removedElsewhereLine, showingInputs, TREE_CALCULATING, TREE_CLEARED_STATUS, TREE_EMPTY, TREE_TITLE } from '../estimate-review/review-texts';

/**
 * The Lead's and the Admin's parts tree and inputs block of a Draft or a Prepared estimate that is not ignored (DEF-131 stage 2T; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7; FR-116): **one client
 * island that holds the selected row** and draws the review's tree with the Engineer's tree actions (the move handle, the "+", the "-" and "Add main assembly": `TreePanel` with the review's row and legends, no
 * second copy of any of them) and, beside it, the row's inputs block. Approved, Quoted and ignored estimates keep the read-only server tree (`ReviewTree`); the page chooses between the two by `treeActionsOffered`.
 *
 * **The tree is the server's, held by `usePartsTree`**: it starts from the tree the page read and handed over in the seed (the body `GET /tree` answers, built by the same `treeBody`; DEF-141), so there is no read of it when the island comes up, and it is read again only when a change, a conflict or Try again asks; every change is one request and the tree on screen is what the server answered. **The figures are the page's**, handed in as
 * the rows of the costs view and joined to the tree's rows by ID (`joinRows`): the hook never holds a figure, and a row added a moment ago shows a dash until the page is drawn again. **A row chosen by its link is the page's own navigation** (Next's `Link`, `replace`: the leave guard of GitHub issue 845 counts the router's writes of a row, DL-487 to DL-495), and the island opens the row the address ends on (`followAddress`); a row the island opens itself (an add, a move that renumbers, a delete that falls back) is written into the
 * address with `writeRowAddress` and no navigation, so a reload and a shared link still open the same row.
 *
 * **What a change to the parts does to the page.** Every add, move and delete raises the estimate's revision and clears the figures on the server. When the figures were current the island asks the page to be drawn
 * again **once** (\`createClearedRefresh\`, the rule of the inputs block) and says so once, politely. A refusal (the estimate was approved or ignored elsewhere) draws the page again too, which then shows the read-only tree
 * and its notice. If the open row was removed by someone else the block shows the row the tree now offers and says so once.
 */

/** The summary of a refused Recalculate: fetched when a refusal names parts (the same component as SCR-05's Calculate-blocked summary), so none of it is in the first load. */
const loadSummary = () => import('../estimate-workspace/calculate-summary').then((module) => module.CalculateSummary);

export interface ReviewTreeEditorProps {
  readonly estimateId: string;
  /** The task code, for the address of each row's inputs and cost details. */
  readonly code: string;
  readonly status: EstimateStatus;
  readonly state: CostsView['state'];
  readonly letters: CostsView['letters'];
  /** The page's rows (the costs view): the figures and counts, joined to the tree's rows by ID. */
  readonly nodes: CostsView['nodes'];
  /** The IDs of the rows of the calculation's quantity warning (STORY-06.10); empty while the figures are not current. */
  readonly warned: ReadonlyArray<string>;
  /** The Sl. No of the row the address names (`?row=`), or the first row: where the island starts. */
  readonly selectedSlNo: string | null;
  /** The selected row's revision as the server read it when the page was drawn: the block's first paint, until the tree is read. */
  readonly selectedRevision: number;
  /** What the page read for the open row (DEF-141): the form's data and the parts tree. The island starts from it and reads none of it again: the form reuses the data the server drew it with, and the tree is not read until a change or a retry asks. */
  readonly seed?: PartFormSeed | undefined;
  /** The form's loading ghost (DEF-145, PF-6), **drawn by the page on the server** and handed in as an element: the form of the first row shows it while its code and values arrive, in the place the form takes. Absent when the seed did not attach. */
  readonly ghost?: ReactNode;
  /** The person's ID, which the stored width of the tree is kept under (AQP-426; DEF-174 slice 3b). */
  readonly userId: string;
}

export function ReviewTreeEditor({ estimateId, code, status, state, letters, nodes, warned, selectedSlNo, selectedRevision, seed, ghost, userId }: ReviewTreeEditorProps) {
  const router = useRouter();
  const [refreshingOwn, startRefresh] = useTransition();
  const refresh = useCallback((): void => startRefresh(() => router.refresh()), [router]);
  const figuresCurrent = state === 'current';
  const cleared = useRef(createClearedRefresh());
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => cleared.current.sync(figuresCurrent), [figuresCurrent]);

  // A change to the parts clears the figures on the server: the page is drawn again once, when they were current, and the change is said once.
  const wrote = (): void => {
    if (!cleared.current.wrote(figuresCurrent)) return;
    setAnnouncement(TREE_CLEARED_STATUS);
    refresh();
  };

  const first = nodes.find((node) => node.slNo === selectedSlNo) ?? nodes[0] ?? null;
  // The seed of the page as it was first drawn: a page drawn again (a row chosen in the address, a refresh) hands a new one, which is never used (the open row is the island's, from here on).
  const [firstSeed] = useState(seed);
  const tree = usePartsTree(estimateId, refresh, { initialSelectedId: first?.id ?? null, onWrote: wrote, seed: firstSeed });
  // The server said no to a change (the estimate is approved, quoted or ignored now): the page is drawn again, and it then draws the read-only tree and the words that say why.
  const refused = tree.problem?.kind === 'refused';
  useEffect(() => {
    if (refused) refresh();
  }, [refused, refresh]);
  const calculating = useSyncExternalStore(reviewCalculating.subscribe, reviewCalculating.get, () => false);
  // What a refused Recalculate found missing (ED-25): the summary, a triangle on each row named and, in the open row, a message under each blank field. A field that now holds a value comes off the list.
  // The list of a refusal is the page's: the store outlives it, so it is shown only on the estimate that was refused and is cleared when the island goes (a soft navigation to another estimate shows none, QLT-811-09).
  const refusedList = useSyncExternalStore(reviewBlocked.subscribe, reviewBlocked.get, () => null);
  const refusedFor = useSyncExternalStore(reviewBlocked.subscribe, reviewBlocked.owner, () => null);
  const blocked = refusedFor === estimateId ? refusedList : null;
  useEffect(() => () => reviewBlocked.clear(), []);
  const blockedRequest = useSyncExternalStore(reviewBlocked.subscribe, reviewBlocked.request, () => 0);
  const summary = useLazyComponent<CalculateSummaryProps>(loadSummary, blocked !== null);
  const Summary = summary.Component;
  const missingIds = useMemo(() => new Set((blocked ?? []).map((part) => part.nodeId)), [blocked]);

  // What the page knew when it was drawn, as rows the first paint can use before the tree is read.
  const pageItems = useMemo<ReadonlyArray<PartItem>>(
    () => nodes.map(({ id, parentId, slNo, nodeKind, name }) => ({ id, parentId, slNo, nodeKind, label: name, completeness: 'EMPTY' as const, revision: id === first?.id ? selectedRevision : 0 })),
    [nodes, first?.id, selectedRevision],
  );
  const items = tree.nodes ?? pageItems;
  const pageById = useMemo(() => joinRows(items, nodes), [items, nodes]);
  const warnedIds = useMemo(() => new Set(warned), [warned]);
  const costOf = (item: PartItem): CostNode => ({ id: item.id, parentId: item.parentId, slNo: item.slNo, nodeKind: item.nodeKind, name: item.label, count: pageById.get(item.id)?.count ?? null, figures: pageById.get(item.id)?.figures ?? null });

  // The open row: the tree's once it is read, and until then the one that was chosen among the page's rows (the first paint draws those).
  const shown = tree.selected ?? items.find((item) => item.id === tree.selectedId) ?? items.find((item) => item.id === first?.id) ?? items[0] ?? null;
  const selectedId = shown?.id ?? null;
  // The page's seed is the first row's data **as it was drawn**. Once another row is shown it is dropped for good: that row opened again is read from the server (what was saved, with its revision), never from the snapshot, which
  // would show the values from before the edit and send the next save with a stale revision (DL-470 (3)). Worked out during the render, as the open row is below.
  const [seedKept, setSeedKept] = useState(true);
  if (seedKept && firstSeed !== undefined && shown !== null && shown.id !== firstSeed.partId) setSeedKept(false);
  // ... and only when the tree itself came from the seed (ARC-811-01): a tree the browser refused is read from the server later, and that read moves the revision a save carries under the seed's older values.
  // A row opened by the router's own navigation (a row link, Back, Forward) takes the seed that navigation drew the page with, which is the row's data as the server has it now: the form reads nothing (DL-496 (4)). A row the
  // island opens itself (an add, a move that renumbers) is read. The seed is held in state when the row is opened, so a page drawn again later (a refresh) never feeds a form that is already mounted.
  const [navigationSeed, setNavigationSeed] = useState<PartFormSeed | undefined>(undefined);
  const formSeed = seedKept && tree.fromSeed ? firstSeed : seedOpenedBy(navigationSeed, shown?.id ?? '');
  // The row last chosen by a press on the tree: only then does the form take the focus and the tree fold under 1024 px (a row just added or the neighbour after a delete is not a choice, `PartReview.byPress`).
  const [pressedId, setPressedId] = useState<string | null>(null);
  const choose = (id: string): void => {
    // Pressing the row that is already open changes nothing (it must not turn a row that was added into one that was pressed, which would fold the tree under it).
    if (id !== selectedId) setPressedId(id);
    tree.select(id);
  };
  // The address names another row than the island's own write did (a row link, taken by the router or through the leave guard, Back, Forward): the island opens that row, as a press on it would. Its own write is the same row, so it changes nothing.
  // Not while something is typed and not saved (QLT-811-01): opening another row would unmount the form that holds it, so the open row stays and the effect below puts its number back in the address.
  const rowParam = useSearchParams().get('row');
  // While the leave guard holds the form's fields (a row's write is owed, or it is stepping off its history entry) the address passes through the page's own older entry, which is not a row the person chose: it is not
  // followed (it would open the row that was there, then the row that was asked for, and unmount the form between). The address the guard ends on is followed when the hold is released (`seenRow` is not moved meanwhile).
  const held = useSyncExternalStore(reviewSaveGate.subscribeInputHeld, reviewSaveGate.isInputHeld, () => false);
  const [seenRow, setSeenRow] = useState(rowParam);
  // `hasUnsaved`, not `isDirty`: a save in flight is not text that would be lost with the form (the person who gave up what was typed has nothing unsaved, and the row they chose must open).
  // A page that is being read again (the review's refresh after a save, the island's own) commits the address it was started with, which is not a row the person chose either (DEF-150, QLT-811-01): that commit is drawn
  // while the refresh still says it is in flight (the flag is cleared by an effect after the draw), so the address it brings is seen and followed by no row.
  const refreshing = refreshingOwn || reviewSaveGate.isRefreshing();
  const follow = followAddress({ rowParam, seenRow, held, refreshing, items, selectedId, hasUnsaved: reviewSaveGate.hasUnsaved() });
  if (follow.seen !== seenRow) {
    setSeenRow(follow.seen);
    if (follow.open !== null) {
      choose(follow.open);
      setNavigationSeed(seedOpenedBy(seed, follow.open));
    }
  }
  // Another row, or a new one, takes the form that shows the open row away, with what was typed into it and is not saved (STORY-05.08 AC-4, AC-5): the person is asked first, as on the Engineer's page. A press on a row's
  // link is taken by the leave guard itself while something is unsaved (its click listener, before this one); this covers what is not a link: the "+" of a row, "Add main assembly" and the summary of a refused Recalculate.
  const guarded = (go: () => void): void => (reviewSaveGate.isDirty() ? askToLeave({ proceed: go, cancel: () => undefined, samePage: true }) : go());
  const guardedTree: PartsTreeState = { ...tree, select: (next) => guarded(() => tree.select(next)), addUnder: (parentId, nodeKind) => guarded(() => tree.addUnder(parentId, nodeKind)) };
  const missingFields = new Set(blocked?.find((part) => part.nodeId === selectedId)?.fields.map((field) => field.fieldId));
  // Until the tree has been read the rows are the page's, as the server drew them (the figures are the first thing the Lead looks for); the buttons come with the tree.
  const reading = tree.nodes === null && !tree.loadFailed;
  // The row's status is the tree's own (a save updates it, `applySaved`); while the tree has not been read the page's rows carry a stand-in, which is never drawn as a status (DEF-174).
  const renderRow = (part: PartItem, kindLabel: string) => (
    <TreeRow
      node={costOf(part)}
      kindLabel={kindLabel}
      state={state}
      code={code}
      warned={warnedIds.has(part.id)}
      selected={part.id === selectedId}
      guarded
      missing={missingIds.has(part.id)}
      completeness={reading ? undefined : part.completeness}
      takesFocus={tree.wantsFocus}
    />
  );

  // The row that was open, so that a row removed by someone else is told (ED-27). Worked out as the row changes, during the render, as the inputs block does for a row that was chosen.
  const [open, setOpen] = useState<OpenRow | null>(null);
  const now = tree.selected;
  if ((now?.id ?? null) !== (open?.id ?? null) || (now?.slNo ?? null) !== (open?.slNo ?? null)) {
    if (now !== null && open !== null && removedElsewhere(open, tree.nodes ?? [], tree.deleting?.removedIds ?? [])) setAnnouncement(removedElsewhereLine(open.slNo, now.slNo));
    setOpen(now === null ? null : { id: now.id, slNo: now.slNo });
  }

  // The chosen row is in the address (`?row=`), with no navigation: written when it changes, never on the first draw.
  const written = useRef(selectedSlNo);
  const shownSlNo = tree.selected?.slNo ?? null;
  useEffect(() => {
    if (shownSlNo === null || shownSlNo === written.current) return;
    written.current = shownSlNo;
    writeRowAddress(window, shownSlNo);
  }, [shownSlNo]);

  // Back from the leave guard's extra entry restores the older `?row=` of the page's own entry while text is typed and not saved: the open row's number goes back into the address, so the dialog the guard asks with has the row and the
  // text on the screen (QLT-811-01). A row opened by the island itself (an add, a move that renumbers, a delete fallback) is written by the effect above; this one only mends what a traversal changed.
  useEffect(() => {
    if (rowParam === null || shownSlNo === null || rowParam === shownSlNo || !reviewSaveGate.hasUnsaved()) return;
    writeRowAddress(window, shownSlNo);
  }, [rowParam, shownSlNo]);

  // The width of the tree's column and when its controls may be fetched: once the form has shown, or there is none to wait for (AQP-426, DEF-085).
  const [resize, markColumns] = useReviewColumnsWidth(userId);
  const [formReported, setFormReported] = useState(false);
  const reportFormShown = useCallback((): void => setFormReported(true), []);
  const controlsReady = treeControlsReady({ formShown: formReported, treeLoadFailed: tree.loadFailed, treeRows: tree.nodes === null ? null : tree.nodes.length });
  const rowLine = shown === null ? null : <ReviewRowLine code={code} node={costOf(shown)} state={state} letters={letters} warned={warnedIds.has(shown.id)} />;
  // The foot of the card, as on the Engineer's screen and then the figure sentence (DEF-174, ux-spec 0.41): the row kinds, the row status, the notes. One element for the first paint of the tree and for the panel.
  // The list is named with the number of rows, as the server tree names it (LT-1).
  const treeLabel = `${TREE_TITLE}, ${treeRowsLabel(items.length)}`;
  const legends = (
    <>
      <TreeLegend />
      <StatusLegend />
      <TreeFootNotes letters={letters} state={state} />
    </>
  );

  const frame = ({ headAction, framed }: { readonly headAction: ReactNode | undefined; readonly framed: boolean }) => (
    <ReviewTreeFrame edit rows={items.length} framed={framed} {...(headAction === undefined ? {} : { headAction })}>
      {reading ? (
        pageItems.length === 0 ? (
          <p className="text-body text-ink-2">{TREE_EMPTY}</p>
        ) : (
          <>
            <PartsTreeList label={treeLabel} nodes={pageItems} renderRow={renderRow} />
            {legends}
          </>
        )
      ) : (
        <TreePanel tree={guardedTree} editable calculating={calculating ? TREE_CALCULATING : null} review={{ renderRow, legends, label: treeLabel }} />
      )}
    </ReviewTreeFrame>
  );
  return (
    <div ref={markColumns} className="contents">
      <ReviewTreeColumn
        selected={shown === null ? null : { slNo: shown.slNo, name: shown.label, kindLabel: nodeKindLabel(shown, items) }}
        resize={resize}
        announce={setAnnouncement}
        controlsReady={controlsReady}
        renderTree={frame}
      />
      {/* Outside the column, so the line is said whatever the width shows of the tree: the phone's drawer is not in the page while it is closed (LT-6). */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {shown === null ? null : (
        <ReviewInputsGroup className="min-w-0 scroll-mt-[var(--sticky-top,var(--topbar-h))]">
          {/* The row's eyebrow, title and figure line, then the form, which the title labels (UX ruling 3.6, 3.7): the same order as the read-only page. */}
          {blocked === null ? null : Summary === null ? (
            // The list's code is on its way (or could not be fetched): the sentence is the server's, and it is never missing.
            <Notice tone="danger" title={blockedSummary(blocked.length)} />
          ) : (
            <Summary parts={blocked} onChoosePart={guardedTree.select} focusRequest={blockedRequest} />
          )}
          <PartHead partId={shown.id} slNo={shown.slNo} nodes={items} titleId="part-form-title" titleRef={null} />
          {rowLine}
          <ReviewForm
            estimateId={estimateId}
            part={{ id: shown.id, slNo: shown.slNo, revision: shown.revision }}
            editable
            seed={formSeed}
            ghost={ghost}
            nodes={items}
            missing={missingFields}
            onSaved={(saved) => {
              tree.applySaved(saved);
              if (blocked !== null) reviewBlocked.update(withoutFilled(blocked, saved.id, saved.inputs));
            }}
            onNamed={tree.applyLabel}
            onChanged={tree.readAgain}
            ownMove={tree.ownMove}
            onShown={reportFormShown}
            review={{
              notice: inputsNotice(status, false, state),
              showing: showingInputs(shown.slNo, rowNameOf(shown.label, nodeKindLabel(shown, items)), true),
              figuresCurrent,
              calculateId: REVIEW_CALCULATE_ID,
              byPress: shown.id === pressedId,
            }}
          />
        </ReviewInputsGroup>
      )}
    </div>
  );
}
