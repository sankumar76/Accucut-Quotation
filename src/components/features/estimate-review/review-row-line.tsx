import { QuantityTag } from '@/components/shared/quantity-tag';
import { TOUCH_LINK } from '@/components/shared/touch-link';
import { cn } from '@/lib/cn';
import { isAssemblyKind } from '@/lib/estimate/assembly-kind';
import { formatCount, formatFigure, formatRupees } from '@/lib/money';
import type { CostNode, CostsView } from '@/server/views/schemas/costs';

import { CLEARED, COST_DETAILS_LINK, NOT_AVAILABLE, ROW_LINE_PREFIX, rowLineCount, rowLineFigures } from './review-texts';

export interface ReviewRowLineProps {
  readonly code: string;
  readonly node: CostNode;
  readonly state: CostsView['state'];
  readonly letters: CostsView['letters'];
  /** The row carries the mark of the calculation's quantity warning (STORY-06.10). */
  readonly warned: boolean;
}

/** A figure as the line shows it: the word where there is none (`null`), else the figure as `show` writes it. */
const orWord = (value: string | null, show: (value: string) => string): string => (value === null ? NOT_AVAILABLE : show(value));

/**
 * The row's own line under the title of its inputs (AQP-488, DEF-131 Stage 1; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 3.3; amended by `scr06-no-dash-2026-12-20.md` section 11.1): up to two parts, the figure part and the
 * count part, joined by " · " only when both are present. `This row: ₹ 618.37 (BG) · $ 7.61 · € 6.97 · count 2 nos` and the way to its cost details while the figures are current; `This row: Cleared · count 2 nos` while they are
 * cleared; `count 2 nos` while nothing is calculated. A count that was not typed draws nothing, no dash and no words, and a line with nothing to draw is not drawn at all (R-5). The link is drawn only for a figured row while the
 * figures are current: the page it opens has nothing to show otherwise. The count is an input and always shows. It is drawn on the server from the one `CostNode` the page has, so no figure is ever in the form or its code, and it
 * is the only Lead-only output beside the inputs. A figure of the line that cannot be worked out (a `null`: a rate never saved, a division by zero) says "Not available" in plain text, the sign and the letter staying (UX ruling of
 * 20 Dec 2026, 12.2 item 4); a real 0 stays a figure. No `'use client'` and no hook, but the editing island (`review-tree-editor.tsx`) imports it, so it is client code too: keep it small.
 */
export function ReviewRowLine({ code, node, state, letters, warned }: ReviewRowLineProps) {
  // A Main Assembly and a Sub-Assembly recorded without figures have a count and no figure, and no cost details (CR-02 item 1); an older record keeps its figures (A1b).
  const figured = !(isAssemblyKind(node.nodeKind) && node.figures === null);
  const figures = figured && state === 'current' && node.figures !== null ? rowLineFigures(orWord(node.figures.unitPrice, formatRupees), letters.unitPrice, orWord(node.figures.unitPriceUsd, formatFigure), orWord(node.figures.unitPriceEur, formatFigure)) : figured && state === 'out-of-date' ? CLEARED : null;
  // The two parts, each only when present; "This row:" belongs to the figure part (R-1, R-2, R-3).
  const words = [figures === null ? null : `${ROW_LINE_PREFIX} ${figures}`, node.count === null ? null : rowLineCount(formatCount(node.count))].filter((part) => part !== null).join(' · ');
  const link = figured && state === 'current';
  // Nothing to say: no paragraph, no empty box, no gap (R-5).
  if (words === '' && !warned && !link) return null;
  return (
    <p data-row-line="" className="flex flex-wrap items-baseline gap-x-s-2 gap-y-s-1 text-label text-ink-2 tabular-nums">
      {words === '' ? null : <span>{words}</span>}
      {warned ? <QuantityTag /> : null}
      {link ? (
        <a href={`/estimates/${encodeURIComponent(code)}/costs/${encodeURIComponent(node.slNo)}`} className={cn(TOUCH_LINK, 'fine-wide:inline-flex fine-wide:items-center fine-wide:min-h-[24px] font-semibold text-primary-ink underline underline-offset-2')}>
          {COST_DETAILS_LINK}
        </a>
      ) : null}
    </p>
  );
}
