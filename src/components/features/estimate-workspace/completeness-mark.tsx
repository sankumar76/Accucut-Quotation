import { Icon } from '@/components/shared/icon';
import { cn } from '@/lib/cn';
import type { Completeness } from '@/lib/estimates/tree-client';

import { COMPLETENESS_ICON, COMPLETENESS_INK, COMPLETENESS_TEXT, MISSING_ICON, MISSING_INK } from './completeness-look';
import { TREE_MISSING_INPUTS } from './estimate-texts';

export interface CompletenessMarkProps {
  /** How much of the part's inputs is filled, or `undefined` when the page does not know yet (the review's tree before it has been read): then no status icon and no status words are drawn, never a guess. */
  readonly completeness: Completeness | undefined;
  /** Calculate found a missing input in this part (STORY-05.09; architecture A-16: client state from the blocked answer, never stored): a triangle and words follow the status icon. */
  readonly missing?: boolean;
}

/**
 * The status of one row of the parts tree (STORY-05.11 AC-4; DEF-081 ruling 6; DEF-174): the status icon (a different shape for each status, never colour alone), the "missing" triangle of a part Calculate
 * named, and the words a screen reader reads. **One component for the Engineer's row (`TreeNode`) and the Lead's and the Admin's (`TreeRow`)**, so the two cannot drift. It holds no hook and no figure: the status is an
 * input fact (how much of the part is filled), the same one `GET .../tree` gives the Engineer.
 */
export function CompletenessMark({ completeness, missing = false }: CompletenessMarkProps) {
  return (
    <>
      {completeness === undefined ? null : <Icon icon={COMPLETENESS_ICON[completeness]} size="default" data-completeness={completeness} className={cn('shrink-0', COMPLETENESS_INK[completeness])} />}
      {missing ? (
        <>
          <Icon icon={MISSING_ICON} size="small" className={cn('shrink-0', MISSING_INK)} />
          <span className="sr-only">{TREE_MISSING_INPUTS}</span>
        </>
      ) : null}
      {completeness === undefined ? null : <span className="sr-only">{COMPLETENESS_TEXT[completeness]}</span>}
    </>
  );
}
