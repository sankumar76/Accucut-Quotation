import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// The error pages ask the router for a fresh read (DEF-033); there is no router in a static render.
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }));

import CustomersError from '../../src/app/(portal)/masters/customers/error';
import CustomerPageError from '../../src/app/(portal)/masters/customers/[id]/error';

/**
 * SCR-12 "Error" (ux-spec v0.24 and v0.26): the list and the customer's page each have their own error boundary and their own title; the list has the
 * standard sentence under it, and the page one that does not claim nothing was changed (the read can fail after a save). The `?added=1` notice, which
 * no flow sets, is gone (QLT-03, AQP-142 G6).
 */

const MASTERS = join(__dirname, '..', '..', 'src', 'components', 'features', 'masters');
const props = { error: new Error('invented failure'), reset: () => undefined };

describe('the load error of SCR-12 (ux-spec v0.24 and v0.26)', () => {
  it("the customer's page says We could not load this customer, with the sentence that its last change was kept, a Try again button, under the Customers header", () => {
    const html = renderToStaticMarkup(createElement(CustomerPageError, props));
    expect(html).toContain('We could not load this customer');
    expect(html).toContain('Check your connection and try again. If you just saved or reset this customer, that change was kept.');
    expect(html).toContain('Try again');
    expect(html).toContain('Customers');
    expect(html).not.toContain('We could not load customers');
  });

  it("the customer's page never says Nothing was changed: the read can fail after a save or a reset that went through (v0.26, test 6)", () => {
    expect(renderToStaticMarkup(createElement(CustomerPageError, props))).not.toContain('Nothing was changed');
  });

  it('the list keeps its own title and the standard sentence, which is true of a read', () => {
    const html = renderToStaticMarkup(createElement(CustomersError, props));
    expect(html).toContain('We could not load customers');
    expect(html).toContain('Check your connection and try again. Nothing was changed.');
    expect(html).not.toContain('We could not load this customer');
  });
});

/** The one file that may read the address, and the two reads it may make (SQR-29, SQR-32, SQR-33): `edit`, which opens the form, and `added`, which can only suppress the Added notice the server built (it never makes it appear). */
const ADDRESS_READER = 'use-edit-in-address.ts';
const THE_EDIT_READ = "useSearchParams().get('edit')";
const THE_ADDED_READ = "useSearchParams().get('added')";

/** Whether a customer file breaks the rule: it reads the address anywhere but in the one allowed read, reads `added`, or builds the Added notice from anything but the server. */
function breaksTheAddressRule(file: string, source: string): boolean {
  if (/customerCreatedNotice/.test(source)) return true;
  if (file !== ADDRESS_READER) return /useSearchParams|get\(['"]added['"]\)/.test(source);
  const rest = source.split(THE_EDIT_READ).join('').split(THE_ADDED_READ).join('').replace("import { useSearchParams } from 'next/navigation';", '');
  return /useSearchParams/.test(rest);
}

describe('the Added notice (QLT-03; CR-04 story 14.01 sets it from the New customer page only)', () => {
  it('no customer file or hook reads the address except the one `edit` read, or uses customerCreatedNotice, and only the New customer page writes ?added=1', () => {
    const files = readdirSync(MASTERS).filter((file) => /^(customer-.*\.tsx?|use-customers?.*\.tsx?|use-edit-in-address\.ts)$/.test(file));
    expect(files.length).toBeGreaterThan(5);
    expect(files).toContain(ADDRESS_READER);
    expect(files).toContain('use-customer-page.ts');
    expect(files).toContain('use-customers.ts');
    for (const file of files) {
      const source = readFileSync(join(MASTERS, file), 'utf8');
      expect(breaksTheAddressRule(file, source), file).toBe(false);
      if (file !== 'customer-new-screen.tsx') expect(source, file).not.toMatch(/added=1/);
    }
  });

  it('the rule catches what it is for: a hook that reads `added` or anything else in any other customer file, and any third read in the allowed file', () => {
    const edit = `import { useSearchParams } from 'next/navigation';\nconst x = ${THE_EDIT_READ};`;
    expect(breaksTheAddressRule(ADDRESS_READER, edit)).toBe(false);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst y = ${THE_ADDED_READ};`)).toBe(false);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst y = useSearchParams().get('added') ?? '';`)).toBe(false);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst y = useSearchParams().get('added2');`)).toBe(true);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst p = useSearchParams();\nconst y = p.get('added');`)).toBe(true);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst y = useSearchParams().get('row');`)).toBe(true);
    expect(breaksTheAddressRule(ADDRESS_READER, `${edit}\nconst y = useSearchParams();`)).toBe(true);
    expect(breaksTheAddressRule('use-customer-notice.ts', edit)).toBe(true);
    expect(breaksTheAddressRule('use-customer-notice.ts', "const a = useSearchParams().get('added');")).toBe(true);
    expect(breaksTheAddressRule('customer-page.tsx', 'const n = customerCreatedNotice(name);')).toBe(true);
    expect(breaksTheAddressRule('use-customers.ts', 'const rows = useRows();')).toBe(false);
  });
});
