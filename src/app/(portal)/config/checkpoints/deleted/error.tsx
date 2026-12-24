'use client';

import { DELETED_TITLE, ERROR_TITLE } from '@/components/features/config/deleted-checkpoints-texts';
import { RouteLoadError } from '@/components/shared/route-load-error';

/**
 * SCR-21 "Deleted checkpoints" error for a page that failed while it rendered (STORY-10.07 AC-4). The screen's own read of the list has its own error state in the card (`deleted-checkpoints-screen.tsx`); this is the
 * route-level boundary under it. Nothing was changed; "Try again" asks the server again.
 */
export default function DeletedCheckpointsError({ reset }: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return <RouteLoadError pageTitle={DELETED_TITLE} title={ERROR_TITLE} reset={reset} />;
}
