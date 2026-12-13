'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { ErrorSummary } from '@/components/shared/error-summary';
import { GuardedForm } from '@/components/shared/guarded-form';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { SubmitButton } from '@/components/shared/submit-button';
import { useFocusOnRefusal } from '@/components/shared/use-focus-on-refusal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { newCustomerBody, recordFieldOrder, recordProblems, serverRecordErrors } from '@/lib/masters/customer-record-form';
import { createCustomer } from '@/lib/masters/customers-client';

import { CustomerActionBar } from './customer-action-bar';
import { CustomerPhoneEditor } from './customer-phone-editor';
import { CustomerRecordFields } from './customer-record-fields';
import { CUSTOMER_DETAILS_TITLE, DETAILS_EDIT_HINT, ERROR_SUMMARY_TITLE, NEW_CUSTOMER_DESCRIPTION, NEW_CUSTOMER_TITLE, PHONES_CARD_ID, PHONES_EDIT_HINT, phonesTitle, SAVE_BAR_NEW } from './customer-record-texts';
import { ADD_CUSTOMER, ADDING_CUSTOMER, BREADCRUMB_LABEL, CANCEL_EDIT, CUSTOMERS_TITLE, FAILED_ADD_CUSTOMER_MESSAGE, FAILED_WRITE_KEEPS_FORM_BODY } from './customer-texts';
import { controlIdOf, useCustomerRecordForm } from './use-customer-record-form';

/**
 * SCR-27 "New customer" (CR-04 story 14.01, AQP-593): the page that replaces the Add customer dialog. The same nine details and phone list as the edit form, two required (Short name and Customer name), every rate
 * starting at the current default, which the server copies (SPEC section 4.2 rule 1). It only collects and shows; the server decides, and a refusal comes back with its reason under the field it names, with
 * what was typed kept. After an add the page goes to the customer's own page, read-only, with the success notice (`?added=1`).
 */

export function CustomerNewScreen() {
  const router = useRouter();
  const record = useCustomerRecordForm(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [failed, setFailed] = useState(false);
  const failureRef = useRef<HTMLDivElement>(null);
  const showErrors = useFocusOnRefusal<string>(recordFieldOrder(record.entries), (key) => document.getElementById(controlIdOf(key))?.focus(), record.setMessages);

  useEffect(() => {
    if (failed) failureRef.current?.focus();
  }, [failed]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submitting) return;
    setFailed(false);
    const found = recordProblems(record.values, record.entries);
    setAttempted(Object.keys(found).length > 0);
    showErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    const outcome = await createCustomer(newCustomerBody(record.values, record.entries));
    if (outcome.status === 'ok') return router.push(`/masters/customers/${encodeURIComponent(outcome.value.id)}?added=1`);
    setSubmitting(false);
    const fromServer = outcome.status === 'refused' ? serverRecordErrors(outcome.fields, record.entries) : {};
    if (Object.keys(fromServer).length === 0) return setFailed(true);
    setAttempted(true);
    showErrors(fromServer);
  }

  const items = Object.entries(record.messages).flatMap(([key, message]) => (message === undefined ? [] : [{ fieldId: controlIdOf(key), message }]));

  return (
    <>
      <nav aria-label={BREADCRUMB_LABEL} className="flex flex-wrap items-center gap-s-2 text-body">
        <Link href="/masters/customers" className="text-primary-ink underline-offset-2 hover:underline">
          {CUSTOMERS_TITLE}
        </Link>
        <span aria-hidden="true" className="text-ink-3">
          /
        </span>
        <span aria-current="page" className="font-semibold text-ink">
          {NEW_CUSTOMER_TITLE}
        </span>
      </nav>
      <PageHeader title={NEW_CUSTOMER_TITLE} description={NEW_CUSTOMER_DESCRIPTION} />
      {failed ? (
        <div ref={failureRef} tabIndex={-1} className="outline-none">
          <Notice tone="danger" title={FAILED_ADD_CUSTOMER_MESSAGE}>
            {FAILED_WRITE_KEEPS_FORM_BODY}
          </Notice>
        </div>
      ) : null}
      <GuardedForm noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-s-5">
        {attempted ? <ErrorSummary title={ERROR_SUMMARY_TITLE(items.length)} items={items} /> : null}
        <Card aria-labelledby="customer-details-title">
          <CardHeader>
            <CardTitle id="customer-details-title">{CUSTOMER_DETAILS_TITLE}</CardTitle>
            <span className="ml-auto text-label text-ink-2">{DETAILS_EDIT_HINT}</span>
          </CardHeader>
          <CardContent className="grid gap-s-4 md:grid-cols-2 xl:grid-cols-3">
            <CustomerRecordFields values={record.values} messages={record.messages} warnings={record.warnings} disabled={submitting} onChange={record.setField} onBlur={record.blurField} />
          </CardContent>
        </Card>
        <Card aria-labelledby={PHONES_CARD_ID}>
          <CardHeader>
            <CardTitle id={PHONES_CARD_ID}>{phonesTitle(record.entries.length)}</CardTitle>
            <span className="ml-auto text-label text-ink-2">{PHONES_EDIT_HINT}</span>
          </CardHeader>
          <CardContent>
            <CustomerPhoneEditor
              entries={record.entries}
              messages={record.messages}
              warnings={record.warnings}
              disabled={submitting}
              onChange={record.setPhone}
              onBlur={record.blurPhone}
              onAdd={record.addPhone}
              onRemove={record.removePhone}
              onUndo={record.undoRemove}
            />
          </CardContent>
        </Card>
        <CustomerActionBar status={SAVE_BAR_NEW}>
          <Button variant="secondary" asChild>
            <Link href="/masters/customers">{CANCEL_EDIT}</Link>
          </Button>
          <SubmitButton loading={submitting}>{submitting ? ADDING_CUSTOMER : ADD_CUSTOMER}</SubmitButton>
        </CustomerActionBar>
        <p role="status" aria-live="polite" className="sr-only">
          {record.announcement}
        </p>
      </GuardedForm>
    </>
  );
}
