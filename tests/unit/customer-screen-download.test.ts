import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { CustomerSummaryRow } from '@/lib/masters/customers-client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined, prefetch: () => undefined }),
  usePathname: () => '/masters/customers',
  useSearchParams: () => new URLSearchParams(),
}));

const { CustomerScreen } = await import('@/components/features/masters/customer-screen');

/**
 * SCR-12 and the current list (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6; mock-up SCR-12.html), rendered to markup: the header's buttons in the order Download the current list, Import from Excel, Add customer;
 * the two muted lines under the Search box, the first of which describes the download button; and, with no customer yet, the line that says the download is the template. The states of the download are
 * `customer-list-download-view.test.ts`'s. Every name is invented.
 */

const ROW: CustomerSummaryRow = { id: '00000000-0000-4000-8000-000000000001', name: 'Example Pumps Pvt Ltd', shortName: 'EXPUMP', phone: '00000 00001', email: 'sales@example.invalid', address: null, differ: 0 };
const render = (items: ReadonlyArray<CustomerSummaryRow>): string => renderToStaticMarkup(createElement(CustomerScreen, { initialItems: items }));
const text = (markup: string): string => markup.replace(/<[^>]*>/gu, ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replace(/\s+/gu, ' ').trim();

describe('the header', () => {
  const markup = render([ROW]);

  it('has the download first, then Import from Excel, then Add customer', () => {
    const download = markup.indexOf('Download the current list');
    const importLink = markup.indexOf('Import from Excel');
    const add = markup.indexOf('Add customer');
    expect(download).toBeGreaterThan(-1);
    expect(importLink).toBeGreaterThan(download);
    expect(add).toBeGreaterThan(importLink);
  });

  it('draws the download as a secondary button that is described by the line under the Search box', () => {
    const match = /<button[^>]*aria-describedby="([^"]+)"[^>]*>[^]*?Download the current list/u.exec(markup);
    expect(match?.[1]).toBeDefined();
    expect(markup).toContain(`id="${match?.[1]}"`);
    expect(text(markup)).toContain('Download the current list gives an Excel file (Customer-Master-<date>-<time>.xlsx) of your active customers in the import format. Deleted customers are not in it. It is also the template for an import.');
  });

  it('has the two muted lines under the Search box, the selection line first', () => {
    const t = text(markup);
    expect(t.indexOf('Select a customer to see all of its details, phone numbers and rates.')).toBeGreaterThan(t.indexOf('Search'));
    expect(t.indexOf('Download the current list gives an Excel file')).toBeGreaterThan(t.indexOf('Select a customer to see all of its details'));
  });

  it('says nothing about a download before one is asked for', () => {
    expect(markup).not.toContain('was downloaded');
    expect(markup).not.toContain('We could not prepare the list');
  });
});

describe('with no customer yet', () => {
  it('keeps the download in the header and says in the empty state that it gives the headings only, as the template', () => {
    const markup = render([]);
    expect(markup).toContain('No customers yet');
    expect(markup).toContain('>Download the current list</button>');
    expect(text(markup)).toContain('With no customers yet, Download the current list gives the headings only. Use it as your template.');
    // The two lines under the Search box are about customers there are, and the button has no line to be described by.
    expect(text(markup)).not.toContain('Select a customer to see all of its details');
    expect(markup).not.toContain('aria-describedby');
  });

  it('does not say it when there are customers', () => {
    expect(text(render([ROW]))).not.toContain('With no customers yet');
  });
});
