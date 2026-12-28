import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { CustomerSummaryRow } from '@/lib/masters/customers-client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined, prefetch: () => undefined }),
  usePathname: () => '/masters/customers',
  useSearchParams: () => new URLSearchParams(),
}));

const { CustomerScreen } = await import('@/components/features/masters/customer-screen');
const { CustomerResults } = await import('@/components/features/masters/customer-results');
const { filterCustomersByName } = await import('@/components/features/masters/use-customers');
type CustomersState = import('@/components/features/masters/use-customers').CustomersState;

/**
 * DEF-248 (AQP-693; CR-04 final review PRF-01): SCR-12 draws 50 customers at a time, in the table and in the cards, with the import preview's "Show 50 more" control; the search still covers the whole list. Rendered to
 * markup (there is no browser here): the press of the button is the E2E suite's. Every name, number and address is invented.
 */

const customer = (n: number): CustomerSummaryRow => {
  const place = String(n).padStart(4, '0');
  return { id: `00000000-0000-4000-8000-00000000${place}`, name: `Example customer ${place}`, shortName: `EX${place}`, phone: '+99 555 0160, +99 555 0161', email: `buyer-${place}@example.test`, address: null, differ: 0 };
};
const customers = (count: number): ReadonlyArray<CustomerSummaryRow> => Array.from({ length: count }, (_, index) => customer(index + 1));

const render = (items: ReadonlyArray<CustomerSummaryRow>): string => renderToStaticMarkup(createElement(CustomerScreen, { initialItems: items }));
/** The text a person reads: tags out, and no space added between the parts of one sentence that React splits with a comment. */
const text = (markup: string): string => markup.replace(/<!--[^>]*-->/gu, '').replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim();
/** How many elements of one kind are drawn as a customer: the table's rows and the cards. */
const drawn = (markup: string, tag: 'tr' | 'li'): number => [...markup.matchAll(new RegExp(`<${tag}[^>]*data-item-id=`, 'gu'))].length;

describe('the Customers list draws 50 at a time', () => {
  it.each([51, 500, 2_000])('draws 50 rows and 50 cards of %i customers, with the button and the count', (total) => {
    const markup = render(customers(total));
    expect(drawn(markup, 'tr')).toBe(50);
    expect(drawn(markup, 'li')).toBe(50);
    const next = Math.min(50, total - 50);
    expect(text(markup)).toContain(`Showing 50 of ${total} customers.`);
    expect(markup).toMatch(new RegExp(`<button[^>]*>Show ${next} more<span class="sr-only"> ${next === 1 ? 'customer' : 'customers'}</span></button>`, 'u'));
  });

  it.each([[70, 'Show 20 more', 'customers'], [51, 'Show 1 more', 'customer']])('names the real number on the button when fewer than 50 of %i remain', (total, label, noun) => {
    expect(render(customers(total))).toContain(`>${label}<span class="sr-only"> ${noun}</span></button>`);
  });

  it('draws the first 50 in the order given, and not the 51st', () => {
    const markup = render(customers(60));
    expect(markup).toContain('Example customer 0050');
    expect(markup).not.toContain('Example customer 0051');
  });

  it('has no button and no count when 50 or fewer customers are all on screen', () => {
    const markup = render(customers(50));
    expect(drawn(markup, 'tr')).toBe(50);
    expect(markup).not.toMatch(/Show \d+ more/u);
    expect(text(markup)).not.toContain('Showing');
  });
});

describe('the search covers the whole list, not only the rows drawn', () => {
  const all = customers(200);
  const stateFor = (query: string): CustomersState =>
    ({
      list: { status: 'ready', showSkeleton: false, items: all, shown: filterCustomersByName(all, query), query },
      remove: { loader: { pending: false }, pressed: null, onDelete: () => undefined },
      readAgain: () => Promise.resolve(),
      onEdit: () => undefined,
      onOpen: () => undefined,
    }) as unknown as CustomersState;
  const results = (query: string) => CustomerResults({ customers: stateFor(query), changeSaved: false }) as ReactElement;

  it('finds a customer that is far past the first 50', () => {
    const markup = renderToStaticMarkup(results('customer 0180'));
    expect(markup).toContain('Example customer 0180');
    expect(drawn(markup, 'tr')).toBe(1);
  });

  it('starts again at the first 50 when the search changes, as the preview does when its filter changes: the list is keyed by what is searched for', () => {
    expect(results('customer 01').key).toBe('customer 01');
    expect(results('  Customer 01 ').key).toBe('customer 01');
    expect(results('').key).toBe('');
  });
});
