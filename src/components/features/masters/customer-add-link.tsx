import { Plus } from 'lucide-react';
import Link from 'next/link';

import { Icon } from '@/components/shared/icon';
import { Button } from '@/components/ui/button';

import { ADD_CUSTOMER } from './customer-texts';

/** `Add customer` is a link to the New customer page (CR-04 story 14.01, AQP-593), drawn as the primary button: it replaces the dialog the button used to open. */
export function AddCustomerLink() {
  return (
    <Button data-action="add" asChild>
      <Link href="/masters/customers/new">
        <Icon icon={Plus} />
        {ADD_CUSTOMER}
      </Link>
    </Button>
  );
}
