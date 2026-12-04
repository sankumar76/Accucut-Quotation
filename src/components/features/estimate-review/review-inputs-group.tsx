import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { FORM_AREA_TITLE, FORM_AREA_TITLE_ID } from '../estimate-workspace/estimate-texts';

/**
 * The card of SCR-05's form area, from 768 to 1023 px only (ux-spec 0.41 LT-7): the `Card` look (radius, border, surface, shadow) and the card's padding (`CardContent`, 24 px). On a phone and from 1024 px, beside the tree, the form is on the
 * page itself with no border, fill or padding. With the card the Lead's form is laid out as the Engineer's form is, so its picture box is the Engineer's too (146, 130, 114 px). Tailwind finds the classes in this file.
 */
const FORM_GROUP_CARD = 'md:max-lg:rounded-lg md:max-lg:border md:max-lg:border-border md:max-lg:bg-surface md:max-lg:shadow-card md:max-lg:p-s-5';

/**
 * The block of the open row's inputs on SCR-06 as a group named "Parts and inputs" (DEF-174, ux-spec 0.41 LT-7), as SCR-05 names its form area: a visually hidden title, and the same words for a screen reader on both
 * screens. It keeps the address `#row-inputs` that the rows' links and the cost details' "View inputs" point to. No hook and no figure: the server page draws it for the first paint and the editing island draws it
 * for the row it holds, so the two are the same block.
 */
export function ReviewInputsGroup({ className, children }: { readonly className?: string | undefined; readonly children?: ReactNode }) {
  return (
    <div id="row-inputs" role="group" aria-labelledby={FORM_AREA_TITLE_ID} className={cn(FORM_GROUP_CARD, className)}>
      <h2 id={FORM_AREA_TITLE_ID} className="sr-only">
        {FORM_AREA_TITLE}
      </h2>
      {children}
    </div>
  );
}
