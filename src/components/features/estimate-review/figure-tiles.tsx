import type { ReactNode } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { ColumnTag } from '@/components/shared/column-tag';
import { COMPACT_TILE_PADDING } from '@/components/shared/compact-padding';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import { priceDifference } from '@/lib/estimate/approve-price';
import { formatRupees } from '@/lib/money';
import type { CostsView } from '@/server/views/schemas/costs';

import {
  APPROVAL_CANCELLED_LABEL,
  APPROVED_EARLIER_LABEL,
  APPROVED_EARLIER_STAYS,
  APPROVED_NOT_SET,
  APPROVED_NOT_SET_CLEARED_HINT,
  APPROVED_NOT_SET_HINT,
  approvedByLine,
  BL_CLEARED_HINT,
  BL_NAME,
  BO_NAME,
  CLEARED,
  fileCell,
  NO_REASON_GIVEN,
  NOT_AVAILABLE,
  NOT_CALCULATED,
  ONLY_ADMIN_CANCELS,
  overrideLine,
  reasonGivenLine,
  TILES_LABEL,
  TOOL_COST_CLEARED_HINT,
  TOOL_COST_NAME,
} from './review-texts';

/**
 * The three tiles of SCR-06 (STORY-06.02 AC-1, AC-6; UX spec SCR-06 "Content"): BL, BN and BO, each with its plain name, its letter tag and "File cell XX2", **once each**. The figure is only
 * ever what the server handed over for a `current` state; in the other states the tile says "Not calculated" or "Cleared" in words, never an empty box (UX spec SCR-06 "Accessibility").
 * BO is "Not set yet" until an approval exists; then it is the approved price from the `approvals` row, with who approved it and when (STORY-06.06 AC-5, AC-9), **whatever the state of the figures**: BO is not a calculated
 * figure, so clearing them cannot change it (BL clears, BO stays). A server component with no script, so it adds nothing to the first load.
 *
 * **The skeleton while a recalculation is under way** (STORY-06.04 AC-9; UX spec SCR-06 "Loading: tile skeletons"): the bar's button is `aria-busy` and `data-recalculating` while it works, the root of the review is a `group/review`, and
 * `:has()` finds the button that says `data-recalculating` (not any `aria-busy`: the row toolbar's stand-ins and a pending press are busy too, and must not hide the totals; QLT-G8-01), so each figure is hidden and a skeleton shows in its place by CSS alone (the class names are written out whole, for the style scanner). No script, no state, nothing sent to the browser.
 */

interface TileProps {
  readonly name: string;
  /** The Excel column of the figure; the Tool Cost tile has none (its sum is in the footer of the file, not a column of row 2). */
  readonly letter?: string;
  readonly children: ReactNode;
  readonly note?: ReactNode;
  /** The last line of the tile, under its file cell: a sentence that belongs to the whole tile (AQP-646, A2.5). */
  readonly tail?: string | undefined;
}

function Tile({ name, letter, children, note, tail }: TileProps) {
  return (
    <Card className="min-w-0">
      <CardContent className={cn('flex flex-col gap-s-2', COMPACT_TILE_PADDING)}>
        <p className="flex flex-wrap items-center gap-s-2 text-label font-semibold text-ink-2">
          <span>{name}</span>
          {letter === undefined ? null : <ColumnTag letter={letter} kind="output" />}
        </p>
        <p className="relative text-heading font-semibold tracking-tight text-ink [overflow-wrap:anywhere] tabular-nums">
          <span className="group-has-[[data-recalculating=true]]/review:invisible">{children}</span>
          <Skeleton className="absolute inset-y-0 left-0 hidden w-2/3 group-has-[[data-recalculating=true]]/review:block" />
        </p>
        {note === undefined ? null : <p className="text-label text-ink-2">{note}</p>}
        {letter === undefined ? null : <p className="text-label text-ink-3">{fileCell(letter)}</p>}
        {tail === undefined ? null : <p className="text-label text-ink-2">{tail}</p>}
      </CardContent>
    </Card>
  );
}

const word = (text: string): ReactNode => <span className="italic">{text}</span>;

/**
 * The approval BO shows (STORY-06.06 AC-5, AC-9): the price as stored, who approved it and when (IST), read from the `approvals` row, never through the figure state. For a price that differs from the
 * calculated total (STORY-06.07 AC-3) it also holds the total the price was set against and the reason given, so BO can say how far it is from it and why, or that no reason was given.
 */
export interface ApprovedTileView {
  readonly price: string;
  readonly approverName: string;
  readonly approvedAtLabel: string;
  /** The calculated total (BL) the price was set against, rupees and paise. */
  readonly calculatedTotal: string;
  readonly isOverride: boolean;
  /** The reason given with the override, or `null` when none was given. */
  readonly reason: string | null;
  /** The approval was unlocked (STORY-06.08 AC-3, AC-12): the price is the one "approved earlier", and the figures it was set against are no longer the estimate's (SQR-05 of the AQP-324 review). */
  readonly unlocked: boolean;
  /** The approval was cancelled (STORY-06.12 AC-6): the price stays on screen marked "Approval cancelled", and it is no longer set against the figures on screen either. */
  readonly cancelled: boolean;
}

/** What BO adds under the approver line for an override: the difference from the calculated total, and the reason or "No reason given." Nothing for an approval at the calculated total. */
function OverrideLines({ approval }: { readonly approval: ApprovedTileView }) {
  // After an unlock the old price is no longer set against the figures on screen: they may be the same ones, or cleared, or new after a Recalculate. Comparing the old price with the old total under them would say
  // something the screen cannot show, so the tile keeps only who approved and when, and the label (AQP-324 review SQR-05; ux-spec SCR-08 "After an unlock").
  if (approval.unlocked || approval.cancelled || !approval.isOverride) return null;
  const difference = priceDifference(approval.price, approval.calculatedTotal);
  // An override is a price that differs at rupees and paise, so there is a difference; if the record ever said otherwise, nothing is claimed.
  if (difference === null) return null;
  return (
    <>
      <span className="mt-s-1 block">{overrideLine(difference.direction, formatRupees(difference.amount), formatRupees(approval.calculatedTotal))}</span>
      {/* Typed text, drawn as text: the line breaks the Lead typed are kept, and a long word wraps. */}
      <span className={cn('block whitespace-pre-line', BREAK_LONG_NAMES)}>{approval.reason === null ? NO_REASON_GIVEN : reasonGivenLine(approval.reason)}</span>
    </>
  );
}

export interface FigureTilesProps {
  readonly state: CostsView['state'];
  readonly letters: CostsView['letters'];
  readonly totals: CostsView['totals'];
  /** `null` before any approval: BO is then "Not set yet". Present in every state, cleared figures included (AC-9). */
  readonly approval?: ApprovedTileView | null;
  /** A Lead is told who can cancel an approval kept through an unlock (STORY-06.12 AC-10): the sentence is the last line of the Approved Quote Price tile (AQP-646, UX ruling scr06-tree-look-2026-12-16, A2.5). */
  readonly onlyAdminCancels?: boolean;
}

export function FigureTiles({ state, letters, totals, approval = null, onlyAdminCancels = false }: FigureTilesProps) {
  const current = state === 'current' && totals !== null;
  const withheld = state === 'none' ? NOT_CALCULATED : CLEARED;
  return (
    <section aria-label={TILES_LABEL} className="grid grid-cols-1 gap-s-3 md:grid-cols-3">
      <Tile name={BL_NAME} letter={letters.totalPrice} note={state === 'out-of-date' ? BL_CLEARED_HINT : undefined}>
        {current ? (totals.totalPrice === null ? word(NOT_AVAILABLE) : formatRupees(totals.totalPrice)) : word(withheld)}
      </Tile>
      <Tile name={TOOL_COST_NAME} note={state === 'out-of-date' ? TOOL_COST_CLEARED_HINT : undefined}>
        {current ? (totals.toolCostTotal === null ? word(NOT_AVAILABLE) : formatRupees(totals.toolCostTotal)) : word(withheld)}
      </Tile>
      {approval === null ? (
        <Tile name={BO_NAME} letter={letters.approvedPrice} note={state === 'out-of-date' ? APPROVED_NOT_SET_CLEARED_HINT : APPROVED_NOT_SET_HINT}>
          {APPROVED_NOT_SET}
        </Tile>
      ) : (
        <Tile
          name={BO_NAME}
          letter={letters.approvedPrice}
          tail={onlyAdminCancels ? ONLY_ADMIN_CANCELS : undefined}
          note={
            <>
              {approval.cancelled ? <strong className="block text-ink">{APPROVAL_CANCELLED_LABEL}</strong> : null}
              {approval.unlocked && !approval.cancelled ? <strong className="block text-ink">{APPROVED_EARLIER_LABEL}</strong> : null}
              {approvedByLine(approval.approverName, approval.approvedAtLabel)}
              {approval.unlocked && !approval.cancelled ? <span className="block">{APPROVED_EARLIER_STAYS}</span> : null}
              <OverrideLines approval={approval} />
            </>
          }
        >
          {formatRupees(approval.price)}
        </Tile>
      )}
    </section>
  );
}
