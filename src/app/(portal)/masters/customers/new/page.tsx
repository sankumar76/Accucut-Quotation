import { CustomerNewScreen } from '@/components/features/masters/customer-new-screen';
import { CUSTOMERS_META_DESCRIPTION } from '@/components/features/masters/customer-texts';
import { pageMetadata } from '@/lib/page-metadata';
import { getMastersService } from '@/server/composition';
import { authorizePage } from '@/server/http/page-access';

export const metadata = pageMetadata('New customer', CUSTOMERS_META_DESCRIPTION);

/**
 * SCR-27 "New customer" (CR-04 story 14.01, AQP-593): the page that replaces the Add customer dialog of SCR-12. Admin only, checked before anything else is read (CR-33). It reads nothing: a new customer is the
 * empty form, and the rates card at the current defaults (SCR-27 draws it, editable; DL-754): the defaults are the one thing it reads. The server copies the defaults again when the customer is added.
 */
export default async function NewCustomerPage() {
  await authorizePage('/masters/customers/new');
  return <CustomerNewScreen defaultRates={await getMastersService().listDefaultRates()} />;
}
