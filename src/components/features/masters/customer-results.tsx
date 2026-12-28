'use client';

import { SearchX, Users } from 'lucide-react';

import { Icon } from '@/components/shared/icon';
import { EmptyState, SkeletonBlock } from '@/components/shared/states';
import type { CustomerSummaryRow } from '@/lib/masters/customers-client';

import { AddCustomerLink } from './customer-add-link';
import { CustomerList } from './customer-list';
import { EMPTY_LIST_NOTE, EMPTY_NOTE_ID } from './customer-list-download-texts';
import { ImportCustomersLink } from './customer-import-link';
import {
  CUSTOMERS_EMPTY_DESCRIPTION,
  CUSTOMERS_EMPTY_TITLE,
  CUSTOMERS_ERROR_TITLE,
  CUSTOMERS_LOADING_LABEL,
  CUSTOMERS_NO_MATCH_DESCRIPTION,
  noCustomerMatchTitle,
} from './customer-texts';
import { MasterLoadError } from './master-load-error';
import { SAVED_NOT_SHOWN_BODY } from './master-texts';
import type { CustomersState } from './use-customers';

/**
 * What the card of SCR-12 shows below the search (STORY-02.02 AC-8): the error with "Try again", the skeleton once 300 ms have passed, the empty state
 * ("No customers yet"), "No customer matches" with the way to add one, or the customers. The skeleton rows are `aria-busy`, with a polite "Loading" beside
 * them (`SkeletonBlock`). The Add customer button of the empty and no-match states is a second way to the same dialog, so it carries the same
 * `data-action` as the one in the page header and focus returns to whichever is on screen (`findOpenerElement`).
 */

const SKELETON_ROWS = 6;

export interface CustomerResultsProps {
  readonly customers: CustomersState;
  /** True once a change has been saved on this page: the load error then says the change was saved. */
  readonly changeSaved: boolean;
}

export function CustomerResults({ customers, changeSaved }: CustomerResultsProps) {
  const { list } = customers;
  if (list.status === 'error') {
    return (
      <MasterLoadError
        title={CUSTOMERS_ERROR_TITLE}
        description={changeSaved ? SAVED_NOT_SHOWN_BODY : undefined}
        onRetry={() => void customers.readAgain(false)}
      />
    );
  }
  if (list.showSkeleton) return <SkeletonBlock rows={SKELETON_ROWS} delayMs={0} label={CUSTOMERS_LOADING_LABEL} />;
  if (list.items.length === 0) {
    return (
      <div role="status">
        <EmptyState
          icon={<Icon icon={Users} size="state" />}
          title={CUSTOMERS_EMPTY_TITLE}
          description={CUSTOMERS_EMPTY_DESCRIPTION}
          action={
            <>
              <div className="flex flex-wrap justify-center gap-s-3">
                <ImportCustomersLink />
                <AddCustomerLink />
              </div>
              {/* The download stays in the header and gives the headings only: it is the template. The note describes the header button while the list is empty (ux-spec 0.11.18 part 2 (d)). */}
              <p id={EMPTY_NOTE_ID} className="max-w-prose text-label text-ink-2">
                {EMPTY_LIST_NOTE}
              </p>
            </>
          }
        />
      </div>
    );
  }
  if (list.shown.length === 0) {
    return (
      <div role="status">
        <EmptyState
          icon={<Icon icon={SearchX} size="state" />}
          title={noCustomerMatchTitle(list.query)}
          description={CUSTOMERS_NO_MATCH_DESCRIPTION}
          action={<AddCustomerLink />}
        />
      </div>
    );
  }
  const onDelete = (item: CustomerSummaryRow, button: HTMLButtonElement, byKeyboard: boolean): void =>
    customers.remove.onDelete({ id: item.id, name: item.name }, button, byKeyboard);
  // Keyed by what is searched for, so paging starts again at the first 50 when the search changes (as the import preview does when its filter changes).
  return <CustomerList key={list.query.trim().toLowerCase()} items={list.shown} onEdit={customers.onEdit} onOpen={customers.onOpen} pendingOpener={customers.remove.loader.pending ? customers.remove.pressed : null} onDelete={onDelete} />;
}
