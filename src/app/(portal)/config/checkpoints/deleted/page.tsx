import { DeletedCheckpointsScreen } from '@/components/features/config/deleted-checkpoints-screen';
import { DELETED_META_DESCRIPTION, DELETED_TITLE } from '@/components/features/config/deleted-checkpoints-texts';
import { authorizePage } from '@/server/http/page-access';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata = pageMetadata(DELETED_TITLE, DELETED_META_DESCRIPTION);

/**
 * SCR-21 "Deleted checkpoints" (CR-03, AQP-678; FR-142): the Admin sees the checkpoints they deleted and restores one with their password. The page checks the role from its own address, before it reads anything: a Lead and
 * an Engineer get SCR-26 "no access" with HTTP 403 and no page data (`authorizePage`, CR-33), a signed-out visitor is sent to the sign-in page. A checkpoint is a name, a number, a time and a person's name, and the
 * page reads none of it: the screen asks `GET /api/v1/config/checkpoints/deleted` after it has opened.
 *
 * There is deliberately no `loading.tsx` beside this page, for the reason given on the Users page: it would turn the 403 of a refused role into a streamed 200 (QLT-72, `tests/security/loading-boundaries.test.ts`). The
 * Loading state is the screen's own skeleton while it asks the route.
 */
export default async function DeletedCheckpointsPage() {
  await authorizePage('/config/checkpoints/deleted');
  return <DeletedCheckpointsScreen />;
}
