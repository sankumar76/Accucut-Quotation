import { TriangleAlert } from 'lucide-react';

import { Icon } from '@/components/shared/icon';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import { RECORD_FIELDS, recordValuesOf, type RecordField } from '@/lib/masters/customer-record-form';
import { differCount, differsFromDefault } from '@/lib/masters/customers';
import type { CustomerRow } from '@/lib/masters/customers-client';
import { formatDefaultValue } from '@/lib/masters/process-items';

import { CUSTOMER_DETAILS_TITLE, NOT_ENTERED, phonesTitle, PHONES_CARD_ID, RECORD_LABELS } from './customer-record-texts';
import { ALL_DEFAULT, DIFFERS_TAG, RATE_HEADINGS, RATES_TITLE, rateRegionLabel, SAME_AS_DEFAULT } from './customer-texts';
import { BREAK_LONG_NAMES } from './master-texts';

/**
 * The read-only page of a customer (SCR-27 "View mode"): three cards, the details as a description list ("Short name, EXPUMP" to a screen reader), the phone numbers, and the rates beside their defaults. A value that
 * is not given reads `Not entered`, in words. It draws what it is given and decides nothing.
 */

/** The value of a detail as it is shown, or `null` when it is not given. */
function shown(customer: CustomerRow, field: RecordField): string | null {
  const value = recordValuesOf(customer)[field];
  return value === '' ? null : value;
}

export function CustomerDetailsView({ customer }: { readonly customer: CustomerRow }) {
  return (
    <Card aria-labelledby="customer-details-title">
      <CardHeader>
        <CardTitle id="customer-details-title">{CUSTOMER_DETAILS_TITLE}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-s-5 gap-y-s-4 md:grid-cols-2 xl:grid-cols-3">
          {RECORD_FIELDS.map((field) => {
            const value = shown(customer, field);
            return (
              <div key={field} className={cn('flex flex-col gap-s-1', field === 'address' ? 'md:col-span-2 xl:col-span-3' : undefined)}>
                <dt className="text-label font-semibold text-ink-2">{RECORD_LABELS[field]}</dt>
                <dd className={cn(value === null ? 'text-ink-3' : 'text-ink', field === 'address' ? 'whitespace-pre-line' : undefined, BREAK_LONG_NAMES)}>{value ?? NOT_ENTERED}</dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}

export function CustomerPhonesView({ phones }: { readonly phones: ReadonlyArray<string> }) {
  return (
    <Card aria-labelledby={PHONES_CARD_ID}>
      <CardHeader>
        <CardTitle id={PHONES_CARD_ID}>{phonesTitle(phones.length)}</CardTitle>
      </CardHeader>
      <CardContent>
        {phones.length === 0 ? (
          <p className="text-ink-3">{NOT_ENTERED}</p>
        ) : (
          <ul className="flex flex-wrap gap-x-s-6 gap-y-s-2">
            {phones.map((number, index) => (
              <li key={`${index}-${number}`} className={cn('text-ink', BREAK_LONG_NAMES)}>
                {number}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CustomerRatesView({ customer }: { readonly customer: CustomerRow }) {
  const none = differCount(customer.rates) === 0;
  return (
    <Card aria-labelledby="customer-rates-title">
      <CardHeader>
        <CardTitle id="customer-rates-title">{RATES_TITLE}</CardTitle>
        {none ? <Badge className="ml-auto">{ALL_DEFAULT}</Badge> : null}
      </CardHeader>
      <Table regionLabel={rateRegionLabel(customer.name)} caption={rateRegionLabel(customer.name)}>
        <TableHeader>
          <TableRow>
            <TableHead>{RATE_HEADINGS.rate}</TableHead>
            <TableHead className="text-right">{RATE_HEADINGS.default}</TableHead>
            <TableHead className="text-right">{RATE_HEADINGS.own}</TableHead>
            <TableHead>{RATE_HEADINGS.status}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customer.rates.map((rate) => (
            <TableRow key={rate.processItemId} data-rate-id={rate.processItemId}>
              <TableHead scope="row" className={cn('bg-transparent text-body font-normal tracking-normal text-ink normal-case', BREAK_LONG_NAMES)}>
                {rate.name}
              </TableHead>
              <TableCell className="text-right text-ink-2 tabular-nums">{formatDefaultValue(rate.defaultValue, rate.unit)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatDefaultValue(rate.value, rate.unit)}</TableCell>
              <TableCell>
                {differsFromDefault(rate) ? (
                  <Badge tone="warn">
                    <Icon icon={TriangleAlert} size="hint" />
                    {DIFFERS_TAG}
                  </Badge>
                ) : (
                  <span className="text-label text-ink-3">{SAME_AS_DEFAULT}</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
