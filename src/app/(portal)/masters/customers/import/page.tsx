import { CustomerImportScreen } from '@/components/features/masters/customer-import-screen';
import { IMPORT_META_DESCRIPTION } from '@/components/features/masters/customer-import-texts';
import { pageMetadata } from '@/lib/page-metadata';
import { authorizePage } from '@/server/http/page-access';

export const metadata = pageMetadata('Import customers', IMPORT_META_DESCRIPTION);

/**
 * SCR-28 "Customer import" (STORY-14.02 AC-1; CR-04): the Admin's page to choose an Excel file and read its preview. The page checks the role first, with its own address, before anything is built: a Lead or an
 * Engineer gets SCR-26 "no access" with HTTP 403, a signed-out visitor is sent to the sign-in page. It reads no customer on the server: the preview is made by `POST /api/v1/customers/import/preview` when the Admin
 * presses the button. There is deliberately no `loading.tsx` beside the page (it would turn the 403 into a streamed 200, TD-06).
 */
export default async function CustomerImportPage() {
  await authorizePage('/masters/customers/import');
  return <CustomerImportScreen />;
}
