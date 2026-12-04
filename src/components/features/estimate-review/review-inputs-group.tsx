import type { ReactNode } from 'react';

import { FORM_AREA_TITLE, FORM_AREA_TITLE_ID } from '../estimate-workspace/estimate-texts';

/**
 * The block of the open row's inputs on SCR-06 as a group named "Parts and inputs" (DEF-174, ux-spec 0.41 LT-7), as SCR-05 names its form area: a visually hidden title, and the same words for a screen reader on both
 * screens. It keeps the address `#row-inputs` that the rows' links and the cost details' "View inputs" point to. No hook and no figure: the server page draws it for the first paint and the editing island draws it
 * for the row it holds, so the two are the same block.
 */
export function ReviewInputsGroup({ className, children }: { readonly className?: string | undefined; readonly children?: ReactNode }) {
  return (
    <div id="row-inputs" role="group" aria-labelledby={FORM_AREA_TITLE_ID} className={className}>
      <h2 id={FORM_AREA_TITLE_ID} className="sr-only">
        {FORM_AREA_TITLE}
      </h2>
      {children}
    </div>
  );
}
