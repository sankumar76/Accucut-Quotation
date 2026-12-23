import { FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';

import { Icon } from '@/components/shared/icon';
import { Button } from '@/components/ui/button';

import { IMPORT_BUTTON } from './customer-import-link-text';

/** `Import from Excel` is a link to SCR-28 "Customer import" (CR-04 story 14.02), drawn as the secondary button beside `Add customer` in the header of the customer list. The list is the Admin's alone. */
export function ImportCustomersLink() {
  return (
    <Button variant="secondary" asChild>
      <Link href="/masters/customers/import">
        <Icon icon={FileSpreadsheet} />
        {IMPORT_BUTTON}
      </Link>
    </Button>
  );
}
