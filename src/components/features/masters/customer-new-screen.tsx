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
import { changedRateInputs, initialRateInputs, rateEditProblems, rateErrorKey, serverEditErrors, withoutEditError, type RateInputs } from '@/lib/masters/customer-form';
import { keptPhones, newCustomerBody, recordFieldOrder, recordProblems, serverRecordErrors } from '@/lib/masters/customer-record-form';
import type { CustomerRate } from '@/lib/masters/customers';
import { createCustomer } from '@/lib/masters/customers-client';

import { CustomerActionBar } from './customer-action-bar';
import { CustomerPhoneEditor } from './customer-phone-editor';
import { CustomerRatesTable } from './customer-rates-table';
import { CustomerRecordFields } from './customer-record-fields';
import { CUSTOMER_DETAILS_TITLE, DETAILS_EDIT_HINT, ERROR_SUMMARY_TITLE, NEW_CUSTOMER_DESCRIPTION, NEW_CUSTOMER_TITLE, PHONES_CARD_ID, PHONES_EDIT_HINT, phonesTitle, SAVE_BAR_NEW } from './customer-record-texts';
import { ADD_CUSTOMER, ADDING_CUSTOMER, BREADCRUMB_LABEL, CANCEL_EDIT, CUSTOMERS_TITLE, FAILED_ADD_CUSTOMER_MESSAGE, FAILED_WRITE_KEEPS_FORM_BODY, RATES_HINT, RATES_TITLE } from './customer-texts';
import { controlIdFor, ERROR_SUMMARY_ID, useCustomerRecordForm } from './use-customer-record-form';

/**
 * SCR-27 "New customer" (CR-04 story 14.01, AQP-593): the page that replaces the Add customer dialog. The same nine details and phone list as the edit form, two required (Short name and Customer name), and the
 * rates card as drawn (DL-754): every rate at the current default, each one editable. Only the rates typed to another value are sent; the server copies the defaults for the rest (SPEC section 4.2 rule 1). It only collects and shows; the server decides, and a refusal comes back with its reason under the field it names, with
 * what was typed kept. After an add the page goes to the customer's own page, read-only, with the success notice (`?added=1`).
 */

/** What the rate inputs say the customer is called while its name is not typed yet. */
const NEW_CUSTOMER_LABEL = 'the new customer';

export function CustomerNewScreen({ defaultRates }: { readonly defaultRates: ReadonlyArray<CustomerRate> }) {
  const router = useRouter();
  const record = useCustomerRecordForm(null);
  const [inputs, setInputs] = useState<RateInputs>(() => initialRateInputs(defaultRates));
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [failure, setFailure] = useState<{ readonly title: string; readonly body: string | null } | null>(null);
  const failureRef = useRef<HTMLDivElement>(null);
  const showErrors = useFocusOnRefusal<string>(
    [...recordFieldOrder(record.entries), ...defaultRates.map((rate) => rateErrorKey(rate.processItemId))],
    () => document.getElementById(ERROR_SUMMARY_ID)?.focus(),
    record.setMessages,
  );

  useEffect(() => {
    if (failure !== null) failureRef.current?.focus();
  }, [failure]);

  function setRate(processItemId: string, value: string): void {
    setInputs((current) => ({ ...current, [processItemId]: value }));
    record.setMessages((current) => withoutEditError(current, rateErrorKey(processItemId)));
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submitting) return;
    setFailure(null);
    const found = { ...recordProblems(record.values, record.entries), ...rateEditProblems(defaultRates, inputs) };
    setAttempted(Object.keys(found).length > 0);
    showErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    const rateChanges = changedRateInputs(defaultRates, inputs);
    const outcome = await createCustomer({ ...newCustomerBody(record.values, record.entries), ...(rateChanges.length > 0 ? { rates: rateChanges } : {}) });
    if (outcome.status === 'ok') return router.push(`/masters/customers/${encodeURIComponent(outcome.value.id)}?added=1`);
    setSubmitting(false);
    const fromServer = outcome.status === 'refused' ? { ...serverRecordErrors(outcome.fields, record.entries), ...serverEditErrors(outcome.fields, rateChanges) } : {};
    if (Object.keys(fromServer).length === 0) {
      return setFailure(
        outcome.status === 'refused' && outcome.httpStatus === 409
          ? { title: outcome.title, body: null }
          : { title: FAILED_ADD_CUSTOMER_MESSAGE, body: FAILED_WRITE_KEEPS_FORM_BODY },
      );
    }
    setAttempted(true);
    showErrors(fromServer);
  }

  const items = Object.entries(record.messages).flatMap(([key, message]) => (message === undefined ? [] : [{ fieldId: controlIdFor(key), message }]));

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
      {failure === null ? null : (
        <div ref={failureRef} tabIndex={-1} className="outline-none">
          <Notice tone="danger" title={failure.title}>
            {failure.body}
          </Notice>
        </div>
      )}
      <GuardedForm noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-s-5">
        {attempted ? <ErrorSummary title={ERROR_SUMMARY_TITLE(items.length)} items={items} focusId={ERROR_SUMMARY_ID} /> : null}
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
            <CardTitle id={PHONES_CARD_ID}>{phonesTitle(keptPhones(record.entries).length)}</CardTitle>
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
        <Card aria-labelledby="customer-rates-title">
          <CardHeader>
            <CardTitle id="customer-rates-title">{RATES_TITLE}</CardTitle>
            <span className="ml-auto text-label text-ink-2">{RATES_HINT}</span>
          </CardHeader>
          <CustomerRatesTable customerName={record.values.name.trim() === '' ? NEW_CUSTOMER_LABEL : record.values.name.trim()} rates={defaultRates} inputs={inputs} errors={record.messages} onChange={setRate} />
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
