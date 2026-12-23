import { describe, expect, it } from 'vitest';

import { firstLineOf, valueImportClosure } from '../support/client-import-graph';

/**
 * The first-load JS of the customer list, `/masters/customers` (NFR-009: 200,000 bytes gzip). The list carries one thing of the customer import, its link ("Import from Excel", STORY-14.02). The link used to import
 * its one word from `customer-import-texts.ts`, which holds every text of the import page and reads the headings module, and the list grew by 4.3 KB gzip (CI: 185,219 to 189,513) for a link. The link's word now
 * lives in a file of its own, and this test follows every value import of the list's client entry, `customer-screen.tsx` (`'use client'`, imported by the route's page), and fails when it reaches any other file of
 * the import, the preview module, or `zod`. A type-only import is erased by the compiler and is not followed.
 */

const LIST_ENTRY = 'src/components/features/masters/customer-screen.tsx';
const IMPORT_FILES = /(?:^|\/)(?:customer-import-|use-customer-import)[^/]*$/;
// The only files of the import the list may reach: the link, and the one word it shows.
const ALLOWED = ['src/components/features/masters/customer-import-link.tsx', 'src/components/features/masters/customer-import-link-text.ts'];

describe('the first-load code of the customer list (NFR-009)', () => {
  const reached = valueImportClosure([LIST_ENTRY]);

  it('starts at a client entry and finds what it imports, the link included (a scan that read nothing cannot pass)', () => {
    expect(firstLineOf(LIST_ENTRY)).toMatch(/^['"]use client['"];?$/);
    expect(reached.size).toBeGreaterThan(20);
    expect(reached.has(ALLOWED[0] ?? '')).toBe(true);
  });

  it('reaches no file of the import but the link and its word', () => {
    expect([...reached.keys()].filter((file) => IMPORT_FILES.test(file) && !ALLOWED.includes(file))).toEqual([]);
  });

  it('never reaches zod, and nothing under the server tree', () => {
    expect([...reached].filter(([, packages]) => packages.includes('zod')).map(([file]) => file)).toEqual([]);
    expect([...reached.keys()].filter((file) => file.startsWith('src/server/'))).toEqual([]);
  });
});
