import { CALCULATED_LINE_ID } from '@/components/features/estimate-recalculate/recalculate-ids';

import { calculatedLine } from './review-texts';

export interface CalculatedLineProps {
  /** The time of the calculation written in IST, and the configuration version it used; `null` while there is no calculation. */
  readonly calculated: { readonly at: string; readonly configurationNumber: number } | null;
}

/**
 * The line "Calculated <time> · configuration version <n>" (FR-031): a visible line directly under the row of total tiles, at every width (AQP-646, DEF-219, C-06; UX ruling scr06-tree-look-2026-12-16, A2.7). It was the
 * first line of the action bar; the bar holds buttons only, so it is one row high, and this line, which is also the place focus goes after a Recalculate and after an Approve (`tabIndex` -1), has a visible place next to the
 * figures it describes, clear of the bar. A Server Component with no script. Nothing while there is no calculation: the tile and the notice say so.
 */
export function CalculatedLine({ calculated }: CalculatedLineProps) {
  if (calculated === null) return null;
  return (
    <p id={CALCULATED_LINE_ID} tabIndex={-1} className="text-label text-ink-2">
      {calculatedLine(calculated.at, calculated.configurationNumber)}
    </p>
  );
}
