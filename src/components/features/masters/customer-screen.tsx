'use client';

import { useRef } from 'react';

import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { SkeletonBlock } from '@/components/shared/states';
import { Card } from '@/components/ui/card';
import type { CustomerSummaryRow } from '@/lib/masters/customers-client';

import { AddCustomerLink } from './customer-add-link';
import { ImportCustomersLink } from './customer-import-link';
import { DOWNLOAD_NOTE_ID, downloadNoteId, LIST_NOTE, SELECT_NOTE } from './customer-list-download-texts';
import { CustomerListDownloadButton, CustomerListDownloadNotice, LIST_WORDS } from './customer-list-download-view';
import { LOADING_CUSTOMER } from './customer-record-texts';
import { CustomerResults } from './customer-results';
import {
  CUSTOMER_SEARCH_LABEL,
  CUSTOMER_SEARCH_PLACEHOLDER,
  CUSTOMERS_DESCRIPTION,
  CUSTOMERS_TITLE,
} from './customer-texts';
import { MasterDialogsFailed } from './master-dialogs-failed';
import { MasterSearchBox } from './master-search-box';
import { BREAK_LONG_NAMES, FAILED_CONFIRMATION_TITLE } from './master-texts';
import { useCustomerListDownload } from './use-customer-list-download';
import { useCustomers } from './use-customers';

/**
 * SCR-12 "Customer master", the list (STORY-02.02 AC-1, AC-8). It lays out the page and hands everything else to `useCustomers`: the list the server
 * rendered, the search by name, the Add customer dialog and the notice under the header. It decides nothing: every rule (a name that is free, an
 * e-mail address that looks like one, the rates a new customer starts with, the audit entry) is the server's, and this screen puts the server's reason
 * where the person can read it. After an add it asks the server for the list again, so the order and the counts on screen are the server's.
 *
 * The dialog is not in the first load of the page (NFR-009): it is fetched the first time the button opens it, through the shared first-open loader
 * (architecture section 10, AQP-188). Focus returns to the button that opened it, or to the heading when that button is gone. There is deliberately no
 * `loading.tsx` beside the page (it would turn the 403 of a refused role into a streamed 200, TD-06): the first paint already holds the list, and the
 * loading state is the list being read again.
 */

const OPENING_ROWS = 4;

export interface CustomerScreenProps {
  readonly initialItems: ReadonlyArray<CustomerSummaryRow>;
}

export function CustomerScreen({ initialItems }: CustomerScreenProps) {
  const customers = useCustomers(initialItems);
  const download = useCustomerListDownload();
  const { list, remove, notice } = customers;
  // The two muted lines are about the customers there are: with none, the empty state says what the download is for.
  const hasCustomers = list.items.length > 0;
  // The button names a note as its description only while that note is in the page (the error, the skeleton and the opening skeleton draw neither).
  const describedBy = downloadNoteId({ hasCustomers, opening: customers.opening, failed: list.status === 'error', skeleton: list.showSkeleton });
  const search = useRef<HTMLInputElement>(null);
  const DeleteDialogs = remove.loader.shown ? remove.loader.Overlay : null;

  return (
    <>
      <PageHeader title={CUSTOMERS_TITLE} description={CUSTOMERS_DESCRIPTION} actions={
          <div className="flex flex-wrap gap-s-3">
            <CustomerListDownloadButton download={download} {...(describedBy === undefined ? {} : { describedBy })} />
            <ImportCustomersLink />
            <AddCustomerLink />
          </div>
        }
      />
      <CustomerListDownloadNotice state={download.state} words={LIST_WORDS} />
      {remove.loader.failed ? <MasterDialogsFailed title={FAILED_CONFIRMATION_TITLE} /> : null}
      {notice === null ? null : (
        <Notice tone={notice.tone} role="status" className={BREAK_LONG_NAMES} {...(notice.title === undefined ? {} : { title: notice.title })}>
          {notice.text}
        </Notice>
      )}
      {customers.opening ? (
        // The customer page's Loading state (SCR-27), in place of the list's card until the page arrives: four skeleton rows, `aria-busy`, a hidden "Loading customer" in a polite live region, no spinner (SQR-08).
        <Card>
          <SkeletonBlock rows={OPENING_ROWS} delayMs={0} label={LOADING_CUSTOMER} />
        </Card>
      ) : (
        <Card aria-busy={list.status === 'loading' || undefined}>
          <MasterSearchBox
            id="customer-search"
            label={CUSTOMER_SEARCH_LABEL}
            placeholder={CUSTOMER_SEARCH_PLACEHOLDER}
            query={list.query}
            onChange={list.setQuery}
            inputRef={search}
          />
          {hasCustomers ? (
            <div className="flex flex-col gap-s-1 px-s-4 pt-s-3 text-label text-ink-2 md:px-s-5">
              <p>{SELECT_NOTE}</p>
              <p id={DOWNLOAD_NOTE_ID}>{LIST_NOTE}</p>
            </div>
          ) : null}
          <CustomerResults customers={customers} changeSaved={notice !== null} />
        </Card>
      )}
      {DeleteDialogs === null ? null : (
        <DeleteDialogs
          open={remove.open}
          target={remove.target}
          uses={remove.uses}
          onClose={() => remove.setOpen(null)}
          onDeleted={remove.onDeleted}
          onBlocked={remove.onBlocked}
          onGone={remove.onGone}
          onCloseAutoFocus={customers.onCloseAutoFocus}
        />
      )}
    </>
  );
}
