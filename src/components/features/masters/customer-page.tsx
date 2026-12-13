'use client';

import { Pencil, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRef, type RefObject } from 'react';

import { ErrorSummary } from '@/components/shared/error-summary';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { SubmitButton } from '@/components/shared/submit-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { differCount } from '@/lib/masters/customers';

import { CustomerPhoneEditor } from './customer-phone-editor';
import { CustomerRatesTable } from './customer-rates-table';
import { CustomerRecordFields } from './customer-record-fields';
import {
  ALL_DEFAULT_RATES_SENTENCE,
  CUSTOMER_DETAILS_TITLE,
  DETAILS_EDIT_HINT,
  EDIT_CUSTOMER,
  EDITING_BADGE,
  ERROR_SUMMARY_TITLE,
  ORIGIN_ADDED_BODY,
  ORIGIN_RESTORED_BODY,
  phonesTitle,
  PHONES_CARD_ID,
  PHONES_EDIT_HINT,
  SAVE_BAR_CLEAN,
  SAVE_BAR_DIRTY,
} from './customer-record-texts';
import {
  BREADCRUMB_LABEL,
  CANCEL_EDIT,
  CUSTOMERS_TITLE,
  editDescription,
  RATES_HINT,
  RATES_TITLE,
  RESET_ACTION,
  SAVE_CUSTOMER,
  SAVING_CUSTOMER,
} from './customer-texts';
import { CustomerDetailsView, CustomerPhonesView, CustomerRatesView } from './customer-view-cards';
import { MasterDialogsFailed } from './master-dialogs-failed';
import { isOpener } from './master-opener';
import { BREAK_LONG_NAMES, FAILED_DIALOGS_TITLE } from './master-texts';
import { controlIdOf } from './use-customer-record-form';
import { useCustomerPage, type CustomerPageState } from './use-customer-page';
import type { CustomerRow } from '@/lib/masters/customers-client';
import type { PageNotice } from './master-texts';

/**
 * SCR-27 "Customer page" (CR-04 story 14.01; AQP-594, AQP-595): the customer read-only first, with `Edit customer`, and the same page as a form. It lays out the page and hands everything else to `useCustomerPage`. It
 * decides nothing: every rule is the server's, and this page puts the server's reason under the control it names. After a save the page is read-only again with the success notice. The reset dialog is not in the first
 * load (NFR-009): it is fetched the first time the button opens it.
 */

export interface CustomerOriginProp {
  readonly kind: 'added' | 'restored';
  /** The line itself, in IST (`originTitle`), written by the server so the browser's time zone never changes it. */
  readonly title: string;
}

export interface CustomerPageProps {
  readonly initial: CustomerRow;
  readonly origin: CustomerOriginProp | null;
  readonly startInEdit: boolean;
  readonly initialNotice: PageNotice | null;
}

function Breadcrumb({ name, page }: { readonly name: string; readonly page: CustomerPageState }) {
  return (
    <nav aria-label={BREADCRUMB_LABEL} className="flex flex-wrap items-center gap-s-2 text-body">
      <Link
        href="/masters/customers"
        className="text-primary-ink underline-offset-2 hover:underline"
        onClick={(event) => {
          if (page.leave.ask('/masters/customers')) event.preventDefault();
        }}
      >
        {CUSTOMERS_TITLE}
      </Link>
      <span aria-hidden="true" className="text-ink-3">
        /
      </span>
      <span aria-current="page" className={cn('font-semibold text-ink', BREAK_LONG_NAMES)}>
        {name}
      </span>
    </nav>
  );
}

function HeaderActions({ page }: { readonly page: CustomerPageState }) {
  const { reset } = page;
  if (page.mode === 'view') {
    return (
      <Button data-action="edit-customer" onClick={page.startEdit}>
        <Icon icon={Pencil} />
        {EDIT_CUSTOMER}
      </Button>
    );
  }
  const busy = isOpener(reset.pressed, null, 'reset') && reset.loader.pending;
  return (
    <Button variant="secondary" data-action="reset" {...(busy ? { 'aria-busy': true } : {})} onClick={(event) => reset.onReset(event.detail === 0)}>
      <Icon icon={RotateCcw} />
      {RESET_ACTION}
    </Button>
  );
}

/** The badge beside the title: the Short name always, and `Editing` in edit mode. */
function TitleBadges({ page }: { readonly page: CustomerPageState }) {
  return (
    <div className="flex flex-wrap items-center gap-s-2">
      <Badge className="font-mono">{page.customer.shortName}</Badge>
      {page.mode === 'edit' ? <Badge tone="info">{EDITING_BADGE}</Badge> : null}
    </div>
  );
}

function Notices({ page, noticeRef, failureRef }: { readonly page: CustomerPageState; readonly noticeRef: RefObject<HTMLDivElement | null>; readonly failureRef: RefObject<HTMLDivElement | null> }) {
  const { notice, failure, reset } = page;
  return (
    <>
      {reset.loader.failed ? <MasterDialogsFailed title={FAILED_DIALOGS_TITLE} /> : null}
      {failure === null ? null : (
        <div ref={failureRef} tabIndex={-1} className="outline-none">
          <Notice tone="danger" title={failure.title}>
            {failure.body}
          </Notice>
        </div>
      )}
      {notice === null ? null : (
        <div ref={noticeRef} tabIndex={-1} className="outline-none">
          <Notice tone={notice.tone} role="status" className={BREAK_LONG_NAMES} {...(notice.title === undefined ? {} : { title: notice.title })}>
            {notice.text}
          </Notice>
        </div>
      )}
    </>
  );
}

/** The origin line (read from the customer's latest audit entry; the page hides it once the customer is changed) and, while no rate is the customer's own, the sentence about the rates. */
function OriginNotices({ origin, customer }: { readonly origin: CustomerOriginProp | null; readonly customer: CustomerRow }) {
  const noOwnRate = differCount(customer.rates) === 0;
  return (
    <>
      {origin === null ? null : (
        <Notice tone="info" title={origin.title}>
          {origin.kind === 'added' ? ORIGIN_ADDED_BODY : ORIGIN_RESTORED_BODY}
        </Notice>
      )}
      {noOwnRate && origin?.kind !== 'added' ? <Notice tone="info">{ALL_DEFAULT_RATES_SENTENCE}</Notice> : null}
    </>
  );
}

function ViewMode({ page, origin }: { readonly page: CustomerPageState; readonly origin: CustomerOriginProp | null }) {
  return (
    <div className="flex flex-col gap-s-5">
      <OriginNotices origin={origin} customer={page.customer} />
      <CustomerDetailsView customer={page.customer} />
      <CustomerPhonesView phones={page.customer.phones} />
      <CustomerRatesView customer={page.customer} />
    </div>
  );
}

function EditSummary({ page }: { readonly page: CustomerPageState }) {
  const keys = Object.keys(page.record.messages);
  if (!page.attempted || keys.length === 0) return null;
  const items = keys.flatMap((key) => {
    const message = page.record.messages[key];
    return message === undefined ? [] : [{ fieldId: key.startsWith('rate:') ? `rate-${key.slice('rate:'.length)}` : controlIdOf(key), message }];
  });
  return <ErrorSummary title={ERROR_SUMMARY_TITLE(items.length)} items={items} />;
}

function EditMode({ page }: { readonly page: CustomerPageState }) {
  const { record, customer } = page;
  return (
    <GuardedForm noValidate onSubmit={(event) => void page.save(event)} className="flex flex-col gap-s-5">
      <EditSummary page={page} />
      <Card aria-labelledby="customer-details-title">
        <CardHeader>
          <CardTitle id="customer-details-title">{CUSTOMER_DETAILS_TITLE}</CardTitle>
          <span className="ml-auto text-label text-ink-2">{DETAILS_EDIT_HINT}</span>
        </CardHeader>
        <CardContent className="grid gap-s-4 md:grid-cols-2 xl:grid-cols-3">
          <CustomerRecordFields
            values={record.values}
            messages={record.messages}
            warnings={record.warnings}
            disabled={page.submitting}
            onChange={record.setField}
            onBlur={record.blurField}
          />
        </CardContent>
      </Card>
      <Card aria-labelledby={PHONES_CARD_ID}>
        <CardHeader>
          <CardTitle id={PHONES_CARD_ID}>{phonesTitle(record.entries.filter((entry) => !entry.removed).length)}</CardTitle>
          <span className="ml-auto text-label text-ink-2">{PHONES_EDIT_HINT}</span>
        </CardHeader>
        <CardContent>
          <CustomerPhoneEditor
            entries={record.entries}
            messages={record.messages}
            warnings={record.warnings}
            disabled={page.submitting}
            onChange={record.setPhone}
            onBlur={record.blurPhone}
            onAdd={record.addPhone}
            onRemove={record.removePhone}
            onUndo={record.undoRemove}
          />
        </CardContent>
      </Card>
      <Card aria-labelledby="customer-rates-title">
        <CardHeader>
          <CardTitle id="customer-rates-title">{RATES_TITLE}</CardTitle>
          <span className="ml-auto text-label text-ink-2">{RATES_HINT}</span>
        </CardHeader>
        <CustomerRatesTable customerName={customer.name} rates={customer.rates} inputs={page.inputs} errors={record.messages} onChange={page.setRate} />
      </Card>
      <div className="sticky bottom-0 z-(--z-bar) flex flex-wrap items-center justify-between gap-s-3 border-t border-border bg-surface p-s-3">
        <p className="text-ink-2" aria-live="off">
          {page.dirty ? SAVE_BAR_DIRTY : SAVE_BAR_CLEAN}
        </p>
        <div className="flex flex-wrap gap-s-2 max-sm:w-full max-sm:[&>*]:flex-1">
          <Button type="button" variant="secondary" onClick={page.cancel} disabled={page.submitting}>
            {CANCEL_EDIT}
          </Button>
          <SubmitButton loading={page.submitting}>{page.submitting ? SAVING_CUSTOMER : SAVE_CUSTOMER}</SubmitButton>
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {record.announcement}
      </p>
    </GuardedForm>
  );
}

export function CustomerPage({ initial, origin, startInEdit, initialNotice }: CustomerPageProps) {
  const noticeRef = useRef<HTMLDivElement>(null);
  const failureRef = useRef<HTMLDivElement>(null);
  const page = useCustomerPage(initial, startInEdit, initialNotice, { notice: noticeRef, failure: failureRef });
  const { customer, reset, shortName, leave } = page;
  const ResetDialog = reset.loader.shown ? reset.loader.Overlay : null;
  const ConfirmDialogs = page.confirm.loader.shown ? page.confirm.loader.Overlay : null;
  // The origin line is read from the latest audit entry; once this page has changed the customer it is no longer the latest, so the page hides it until the next load.
  const shownOrigin = page.changedHere ? null : origin;

  return (
    <>
      <Breadcrumb name={customer.name} page={page} />
      <PageHeader title={customer.name} description={editDescription(differCount(customer.rates))} actions={<HeaderActions page={page} />} />
      <TitleBadges page={page} />
      <Notices page={page} noticeRef={noticeRef} failureRef={failureRef} />
      {page.mode === 'view' ? <ViewMode page={page} origin={shownOrigin} /> : <EditMode page={page} />}
      {ConfirmDialogs === null ? null : (
        <ConfirmDialogs
          shortName={{ open: shortName.open, from: shortName.from, to: shortName.to, onKeep: () => shortName.setOpen(false), onChange: () => void shortName.confirm() }}
          leave={{ open: leave.open, name: customer.name, onKeep: () => leave.setOpen(false), onLeave: leave.confirm }}
        />
      )}
      {ResetDialog === null ? null : (
        <ResetDialog open={reset.open} customer={customer} onClose={() => reset.setOpen(false)} onReset={reset.onDone} onCloseAutoFocus={reset.onCloseAutoFocus} />
      )}
    </>
  );
}
