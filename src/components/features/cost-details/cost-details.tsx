import Link from 'next/link';
import { Suspense } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { ColumnTag } from '@/components/shared/column-tag';
import { COMPACT_BOX_PADDING } from '@/components/shared/compact-padding';
import { Notice } from '@/components/shared/notice';
import { PageHead } from '@/components/shared/page-head';
import { TREE_COLUMN_LAYOUT } from '@/components/shared/tree-column-panel';
import { RowName } from '@/components/shared/row-name';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TOUCH_LINK } from '@/components/shared/touch-link';
import { cn } from '@/lib/cn';
import { formatCount, formatFigure, formatRupees, NO_FIGURE } from '@/lib/money';
import type { NodeCostsView } from '@/server/views/schemas/node-costs';

import {
  BACK_TO_ESTIMATE,
  BOX_ROUNDING,
  BOX_TAG,
  boxCurrencies,
  boxFigureNote,
  CLEARED_BODY,
  CLEARED_TITLE,
  CONFIGURATION_LINE,
  COST_DETAILS_CRUMB,
  COST_DETAILS_DESCRIPTION,
  COST_DETAILS_TITLE,
  GO_TO_ESTIMATE_TO_CALCULATE,
  GO_TO_ESTIMATE_TO_RECALCULATE,
  NOT_APPLICABLE_NOTE,
  NOT_CALCULATED_BODY,
  NOT_CALCULATED_TITLE,
  ROW_EYEBROW,
  RULES_READ_ONLY,
  RULES_ROUNDING,
  RULES_TITLE,
  RULES_WORKING,
  STAGES_HEADING,
  TASK_QUEUE_LABEL,
  VIEW_INPUTS,
  viewInputsOf,
} from './cost-details-texts';
import { CostTree, type CostTreeNode } from './cost-tree';
import { PhoneStages } from './phone-stages';
import { StagePanel } from './stage-panel';

/**
 * SCR-07 "Cost details" (STORY-06.03; UX spec SCR-07), what a Lead or an Admin sees at `/estimates/<code>/costs/<slNo>`: the row's header, the one box with its own price (BG) and count, and the six
 * stages with each formula next to its value. It is drawn from one `NodeCostsView`, the strict answer of `GET /api/v1/estimates/{id}/nodes/{nodeId}/costs`, so a stage reaches the screen only as
 * `figure-state` allowed it (architecture section 4.8): in the states `none` and `out-of-date` the view holds no stage at all, and this file has nowhere to read one from (FR-100, UX-57).
 *
 * **Restricted** (NFR-002): every file in this folder is for the Lead and the Admin and shows formulas, rates and costs. The folder is loaded by `costs/[slNo]/page.tsx` alone, whose manifest row lists
 * no Engineer, and nothing outside it imports it (`tests/unit/cost-details-architecture.test.ts`). The page is read-only: it has no field, no button that changes anything and no edit control for a
 * formula (AC-6). It is one of the three compact screens: the root sets `is-compact` (`globals.css`, AQP-388). The only script is `PhoneStages`, which closes stages 2 to 6 on a phone and holds no figure.
 */

export interface CostDetailsProps {
  readonly view: NodeCostsView;
  /** The task code of the estimate (the address of the estimate's own page). */
  readonly code: string;
  /** The time of the calculation written in IST (`formatIst`), or `null` while there is no calculation. */
  readonly calculatedAt: string | null;
  /** Every row of the estimate (names and kinds, no figure) for the parts tree column. Left out, no column is drawn (AQP-452). */
  readonly tree?: ReadonlyArray<CostTreeNode> | undefined;
}

function EstimateLink({ code, label, variant }: { readonly code: string; readonly label: string; readonly variant: 'secondary' | 'ghost' }) {
  return (
    <Button asChild variant={variant}>
      <Link href={`/estimates/${encodeURIComponent(code)}`} prefetch={false}>
        {label}
      </Link>
    </Button>
  );
}

/** The row's heading (the mock-up, AQP-452): the eyebrow "Cost details for one row" over "<Sl. No> · <name>", in every state. */
function RowHeader({ view, code }: { readonly view: NodeCostsView; readonly code: string }) {
  const { row } = view;
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-s-4 gap-y-s-1">
      <div className="flex min-w-0 flex-col gap-s-1">
        <span className="text-label font-semibold tracking-wide text-ink-2 uppercase">{ROW_EYEBROW}</span>
        <h2 className={cn('text-sub font-semibold text-ink', BREAK_LONG_NAMES)}>
          <span className="font-mono">{row.slNo}</span>
          {' · '}
          <RowName label={row.name} kindLabel={row.kindLabel} />
        </h2>
      </div>
      {/* RO-18: to the Lead's view of this row's inputs on the estimate page (`?row=<Sl. No>#row-inputs`, the same address the parts tree rows use). */}
      <Link
        href={`/estimates/${encodeURIComponent(code)}?row=${encodeURIComponent(row.slNo)}#row-inputs`}
        prefetch={false}
        scroll={false}
        aria-label={viewInputsOf(row.slNo)}
        className={cn(TOUCH_LINK, 'text-body font-semibold text-primary-ink underline underline-offset-2')}
      >
        {VIEW_INPUTS}
      </Link>
    </div>
  );
}

/** The one box of the row (SCR-06): its own price and the count that is already in it. */
function RowBox({ view }: { readonly view: NodeCostsView }) {
  const { details } = view;
  if (details === null) return null;
  const lines = details.stages.flatMap((stage) => stage.lines);
  const price = lines.find((line) => line.letter === details.letters.unitPrice);
  // The row's own dollar and euro figures (BJ and BK): the lines whose unit is "$" and "€".
  const usd = lines.find((line) => line.unit === '$');
  const eur = lines.find((line) => line.unit === '€');
  return (
    <Card className="min-w-0">
      <CardContent className={cn('flex flex-col gap-s-2', COMPACT_BOX_PADDING)}>
        <p className="flex flex-wrap items-center gap-s-2 text-label font-semibold text-ink-2">
          <span>{BOX_TAG}</span>
          <ColumnTag letter={details.letters.unitPrice} kind="output" />
        </p>
        <p className="text-heading font-semibold tracking-tight text-ink [overflow-wrap:anywhere] tabular-nums">{formatRupees(price?.value ?? null)}</p>
        <p className="text-label text-ink-2">{boxFigureNote(details.letters.unitPrice, details.count === null ? NO_FIGURE : formatCount(details.count))}</p>
        {usd === undefined || eur === undefined ? null : (
          <p className="text-label text-ink-2 tabular-nums">{boxCurrencies(formatFigure(usd.value), formatFigure(eur.value), usd.letter, eur.letter)}</p>
        )}
        <p className="text-label text-ink-2">{BOX_ROUNDING}</p>
      </CardContent>
    </Card>
  );
}

function Stages({ view, calculatedAt }: { readonly view: NodeCostsView; readonly calculatedAt: string | null }) {
  const { details } = view;
  if (details === null) return null;
  return (
    <section aria-labelledby="cost-stages-heading" className="flex min-w-0 flex-col gap-s-3">
      <h2 id="cost-stages-heading" className="sr-only">
        {STAGES_HEADING}
      </h2>
      {details.notApplicable ? (
        <Notice tone="info" role="status">
          {NOT_APPLICABLE_NOTE}
        </Notice>
      ) : null}
      {details.stages.map((stage) => (
        <StagePanel key={stage.number} stage={stage} unitPriceLetter={details.letters.unitPrice} />
      ))}
      <section aria-label={RULES_TITLE} className="flex flex-col gap-s-2 text-label text-ink-2">
        <p>{RULES_WORKING}</p>
        <p>{RULES_ROUNDING}</p>
        <p>{RULES_READ_ONLY}</p>
        {calculatedAt === null ? null : <p>{CONFIGURATION_LINE(calculatedAt, details.configurationNumber)}</p>}
      </section>
    </section>
  );
}

export function CostDetails({ view, code, calculatedAt, tree }: CostDetailsProps) {
  const { state } = view;
  const body = (
    <div data-cost-body="" className="flex min-w-0 flex-col gap-s-4">
      <RowHeader view={view} code={code} />
      {state === 'none' ? (
        <Notice tone="info" role="status" title={NOT_CALCULATED_TITLE}>
          <span className="flex flex-col items-start gap-s-2">
            {NOT_CALCULATED_BODY}
            <EstimateLink code={code} label={GO_TO_ESTIMATE_TO_CALCULATE} variant="ghost" />
          </span>
        </Notice>
      ) : null}
      {state === 'out-of-date' ? (
        <Notice tone="info" role="status" title={CLEARED_TITLE}>
          <span className="flex flex-col items-start gap-s-2">
            {CLEARED_BODY}
            <EstimateLink code={code} label={GO_TO_ESTIMATE_TO_RECALCULATE} variant="ghost" />
          </span>
        </Notice>
      ) : null}
      {state === 'current' && view.details !== null ? (
        // One column at every width, the box above the six stages (AQP-491, DEF-136; UX ruling `scr07-layout-2026-11-28.md`, L7-3): beside the tree they were squeezed to about 360 px.
        <div className="flex flex-col gap-s-3">
          <RowBox view={view} />
          <Stages view={view} calculatedAt={calculatedAt} />
          <PhoneStages />
        </div>
      ) : null}
    </div>
  );
  return (
    <div className="is-compact contents">
      <PageHead
        crumbs={[{ label: TASK_QUEUE_LABEL, href: '/queue' }, { label: code, href: `/estimates/${encodeURIComponent(code)}` }, { label: COST_DETAILS_CRUMB(view.row.slNo) }]}
        title={COST_DETAILS_TITLE}
        description={COST_DETAILS_DESCRIPTION}
        actions={<EstimateLink code={code} label={BACK_TO_ESTIMATE} variant="secondary" />}
      />
      {tree === undefined ? (
        body
      ) : (
        <div className={TREE_COLUMN_LAYOUT}>
          {/*
            The tree is its own Suspense boundary (AQP-567, DEF-200; NFR-009). It holds up to 500 rows and React hydrates them all in one task, which took the page's total blocking time over 200 ms. The page has
            already read the tree, so the boundary never suspends on the server: the tree is written between boundary markers, and while hydrating, React leaves a complete boundary's markup alone, finishes the
            rest of the page (the row's heading and stages, which are what a person came for), and then hydrates the tree afterwards in slices of a few milliseconds that the browser can interrupt. The tree has no
            script of its own, so nothing is lost by this: it has no handler to wait for.
            A boundary of 500 rows is larger than React's chunk size, so React sets it aside: the shell, with the fallback in the boundary's place, is sent first and the tree follows with its own script. The fallback
            therefore is drawn, and it must hold the tree's place (AQP-567, PRF-567-01): an empty hidden element, a direct child of the layout and first, as the tree is, so that from 1024 px it is the grid's first
            column and the body stays in the second, and below 1024 px it is as high as the closed panel's summary line (the panel's border and the summary's minimum height). With `null` there, the body took the
            first column and moved when the tree arrived.
          */}
          <Suspense fallback={<div aria-hidden="true" className="min-h-[calc(var(--control-h)+2px)]" />}>
            <CostTree code={code} nodes={tree} openSlNo={view.row.slNo} {...(view.rowsWithoutDetails === undefined ? {} : { withoutDetails: view.rowsWithoutDetails })} />
          </Suspense>
          {body}
        </div>
      )}
    </div>
  );
}
