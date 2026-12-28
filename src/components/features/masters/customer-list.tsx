'use client';

import { Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import type { MouseEvent } from 'react';

import { Icon } from '@/components/shared/icon';
import { Paged } from '@/components/shared/paged';
import { Button } from '@/components/ui/button';
import { Table, TableActionsCell, TableActionsHead, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import { splitPhoneList } from '@/lib/masters/customer-details';
import type { CustomerSummaryRow } from '@/lib/masters/customers-client';

import {
  ALL_DEFAULT,
  CUSTOMER_HEADINGS,
  CUSTOMER_LIST_LABEL,
  CUSTOMER_REGION_LABEL,
  DELETE_ACTION,
  deleteCustomerLabel,
  differText,
  EDIT_ACTION,
  editCustomerLabel,
} from './customer-texts';
import { NOT_ENTERED } from './customer-record-texts';
import { isOpener, type Opener } from './master-opener';
import { BREAK_LONG_NAMES } from './master-texts';

/**
 * The customers of SCR-12 (STORY-02.02 AC-1, AC-8; STORY-02.07 AC-7): a masters table from 768 px (ux-spec section 6.0 "Masters tables" and "The Customers list from 768
 * px": the shared `Table` with its sticky Actions column holding Edit and Delete, 112 px (`actionButtons={2}`); names wrap; the E-mail column is
 * hidden below 1024 px because the same value is on the customer's page), and a card for each customer below it. CR-04 (SCR-12 "Row, keyboard and tablet"): the
 * name is the one link in the row; a click anywhere else on the row opens the customer's page (a pointer shortcut that adds no tab stop, and opens nothing after a
 * drag that selected text); the pencil, named `Edit <customer name>`, opens it in edit mode, and the pencil and the bin stop the click from reaching the row. The
 * Phone column lists every number, one per line. It decides nothing: it draws the customers it is given, 50 at a time.
 */

export interface CustomerListProps {
  readonly items: ReadonlyArray<CustomerSummaryRow>;
  /** The pencil: the customer's page in edit mode. */
  readonly onEdit: (id: string) => void;
  /** A click on the row (not on a link or a button, and not the end of a text selection): the customer's page, read-only. */
  readonly onOpen: (id: string) => void;
  /** The Delete button whose dialog is still loading: it keeps its pressed look and says it is busy (UX spec 7.3.1 rule 11). */
  readonly pendingOpener: Opener | null;
  readonly onDelete: (item: CustomerSummaryRow, button: HTMLButtonElement, byKeyboard: boolean) => void;
}

/** What the paging control calls the rows of this list (ux-spec 0.94, SCR-12 "Paging"). */
const CUSTOMER_NOUN = { one: 'customer', many: 'customers' } as const;

/** The Rates cell and line: how many differ, or that none does. Text, not colour alone. */
function RatesText({ differ }: { readonly differ: number }) {
  return differ === 0 ? <span className="text-ink-3">{ALL_DEFAULT}</span> : <span>{differText(differ)}</span>;
}

/** The customer's name is the one link in the row: Tab reaches it, Enter opens the page. The row click is a pointer shortcut and adds no tab stop. */
function NameLink({ item, onOpen }: { readonly item: CustomerSummaryRow; readonly onOpen: (id: string) => void }) {
  return (
    <Link
      href={`/masters/customers/${encodeURIComponent(item.id)}`}
      // A plain click (or Enter) goes through the list's own navigation, so the Loading state can show while the page is on its way; a new tab, a window or a modified click is the browser's.
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(item.id);
      }}
      className={cn('font-semibold text-ink underline-offset-2 hover:underline', BREAK_LONG_NAMES)}>
      {item.name}
    </Link>
  );
}

/** Every phone number, one per line, in saved order; `Not entered` for none. The numbers are the list's `phone` text split by the one rule the migration and the page use. */
function PhoneLines({ phone }: { readonly phone: string | null }) {
  const numbers = splitPhoneList(phone ?? '');
  if (numbers.length === 0) return <span className="text-ink-3">{NOT_ENTERED}</span>;
  return (
    <ul className="flex flex-col">
      {numbers.map((number, index) => (
        <li key={`${index}-${number}`} className={cn('text-ink-2', BREAK_LONG_NAMES)}>
          {number}
        </li>
      ))}
    </ul>
  );
}

/** A click on a row opens the customer unless it was on a link or a button, or it ended a drag that selected text (so copying a number opens nothing). */
function rowClick(event: MouseEvent<HTMLElement>, open: () => void): void {
  if (event.target instanceof Element && event.target.closest('a, button') !== null) return;
  if ((window.getSelection()?.toString() ?? '') !== '') return;
  open();
}

/** The Edit and Delete buttons of a row: the table's are the 36 px icon buttons of dense tables, the cards' are full-size, and both are named for the customer. */
function RowButtons({ item, onEdit, onDelete, pendingOpener, compact }: CustomerListProps & { readonly item: CustomerSummaryRow; readonly compact: boolean }) {
  const size = compact ? 'icon-row' : 'default';
  const variant = 'secondary';
  // Passed only when true: an explicit `aria-busy={undefined}` would replace the one a `loading` button sets itself.
  const busy = isOpener(pendingOpener, item.id, 'delete') ? ({ 'aria-busy': true } as const) : {};
  return (
    <>
      <Button
        variant={variant}
        size={size}
        data-action="edit"
        aria-label={editCustomerLabel(item.name)}
        onClick={(event) => {
          event.stopPropagation();
          onEdit(item.id);
        }}
      >
        <Icon icon={Pencil} size={compact ? 'large' : 'default'} />
        {compact ? null : EDIT_ACTION}
      </Button>
      <Button
        variant={variant}
        size={size}
        data-action="delete"
        aria-label={deleteCustomerLabel(item.name)}
        {...busy}
        onClick={(event) => {
          event.stopPropagation();
          onDelete(item, event.currentTarget, event.detail === 0);
        }}
      >
        <Icon icon={Trash2} size={compact ? 'large' : 'default'} />
        {compact ? null : DELETE_ACTION}
      </Button>
    </>
  );
}

/** The table from 768 px: it scrolls inside its own container only, and its Actions column holds two buttons, Edit and Delete (112 px). */
function CustomerTable(props: CustomerListProps) {
  const { items } = props;
  return (
    <Table regionLabel={CUSTOMER_REGION_LABEL} caption={CUSTOMER_LIST_LABEL} actionButtons={2}>
      <TableHeader>
        <TableRow>
          <TableHead>{CUSTOMER_HEADINGS.name}</TableHead>
          <TableHead>{CUSTOMER_HEADINGS.shortName}</TableHead>
          <TableHead>{CUSTOMER_HEADINGS.phone}</TableHead>
          <TableHead className="hidden lg:table-cell">{CUSTOMER_HEADINGS.email}</TableHead>
          <TableHead className="text-right">{CUSTOMER_HEADINGS.rates}</TableHead>
          <TableActionsHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id} data-item-id={item.id} className="group cursor-pointer hover:bg-surface-2 focus-within:bg-surface-2" onClick={(event) => rowClick(event, () => props.onOpen(item.id))}>
            <TableCell className={BREAK_LONG_NAMES}>
              <NameLink item={item} onOpen={props.onOpen} />
            </TableCell>
            <TableCell className={cn('font-mono text-ink', BREAK_LONG_NAMES)}>{item.shortName}</TableCell>
            <TableCell className={BREAK_LONG_NAMES}>
              <PhoneLines phone={item.phone} />
            </TableCell>
            <TableCell className={cn('hidden text-ink-2 lg:table-cell', BREAK_LONG_NAMES)}>{item.email}</TableCell>
            <TableCell className="text-right tabular-nums">
              <RatesText differ={item.differ} />
            </TableCell>
            {/* The sticky cell is opaque, so the row's highlight is given to it too: no white block at the right of a highlighted row. */}
            <TableActionsCell className="group-hover:bg-surface-2 group-focus-within:bg-surface-2">
              <div className="flex flex-nowrap items-center justify-end gap-s-2">
                <RowButtons {...props} item={item} compact />
              </div>
            </TableActionsCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** A card for each customer below 768 px. It carries the same two actions as the table (ux-spec section 6.0). */
function CustomerCards(props: CustomerListProps) {
  const { items } = props;
  return (
    <ul aria-label={CUSTOMER_LIST_LABEL} className="flex flex-col">
      {items.map((item) => (
        <li
          key={item.id}
          data-item-id={item.id}
          className="flex cursor-pointer flex-col gap-s-3 border-b border-border p-s-4 last:border-b-0 hover:bg-surface-2 focus-within:bg-surface-2"
          onClick={(event) => rowClick(event, () => props.onOpen(item.id))}
        >
          <div className="flex flex-col gap-s-1">
            <NameLink item={item} onOpen={props.onOpen} />
            <span className={cn('font-mono text-label text-ink-2', BREAK_LONG_NAMES)}>{item.shortName}</span>
            <PhoneLines phone={item.phone} />
            <span className="text-label text-ink-2">
              <RatesText differ={item.differ} />
            </span>
          </div>
          <div className="flex flex-wrap gap-s-2">
            <RowButtons {...props} item={item} compact={false} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Both layouts draw the same 50 customers, then 50 more for each press of "Show 50 more" (DEF-248): the whole list is in the page's data, so the search still covers all of it. */
export function CustomerList(props: CustomerListProps) {
  return (
    <Paged items={props.items} noun={CUSTOMER_NOUN} countsWithNoun footerClassName="border-t border-border px-s-4 py-s-3 md:px-s-5">
      {(shown) => (
        <>
          <div className="hidden md:block">
            <CustomerTable {...props} items={shown} />
          </div>
          <div className="md:hidden">
            <CustomerCards {...props} items={shown} />
          </div>
        </>
      )}
    </Paged>
  );
}
