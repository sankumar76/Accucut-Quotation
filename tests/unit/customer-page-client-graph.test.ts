import { describe, expect, it } from 'vitest';

import { firstLineOf, valueImportClosure } from '../support/client-import-graph';

/**
 * The first-load JS of the customer page, `/masters/customers/[id]` (NFR-009: 200,000 bytes gzip; CI measured 199,647 bytes with 353 bytes to spare, AQP-583). The customer import (STORY-14.02) must add
 * nothing to this page: its code is for the list's "Import customers" link and for its own page, and the customer page reaches none of it. This test follows every value import of the page's client entry,
 * `customer-page.tsx` (`'use client'`, imported by `[id]/page.tsx`), and fails when any module it reaches belongs to the import, is the preview module (which builds the zod schemas of the server answer), imports
 * `zod`, or is the workbook reader. A type-only import is erased by the compiler and is not followed, which is how `src/lib/errors.ts` may name `ImportRefusal` without shipping the preview module.
 */

const PAGE_ENTRY = 'src/components/features/masters/customer-page.tsx';
// Files of the import: the screen, its hook, the texts, the client, the plan, the checks, the headings, the cells, the token and the preview's view. A name begins with one of these.
const IMPORT_FILES = /(?:^|\/)(?:customer-import-|use-customer-import)[^/]*$/;

describe('the first-load code of the customer page (NFR-009)', () => {
  const reached = valueImportClosure([PAGE_ENTRY]);

  it('starts at a client entry and finds what it imports (a scan that read nothing cannot pass)', () => {
    expect(firstLineOf(PAGE_ENTRY)).toMatch(/^['"]use client['"];?$/);
    expect(reached.size).toBeGreaterThan(30);
    expect(reached.has('src/lib/masters/customers.ts')).toBe(true);
    expect(reached.has('src/lib/errors.ts')).toBe(true);
  });

  it('reaches no file of the customer import', () => {
    expect([...reached.keys()].filter((file) => IMPORT_FILES.test(file))).toEqual([]);
  });

  it('reaches neither the workbook reader nor anything under the server tree', () => {
    expect([...reached.keys()].filter((file) => file.startsWith('src/server/'))).toEqual([]);
  });

  it('never reaches zod', () => {
    expect([...reached].filter(([, packages]) => packages.includes('zod')).map(([file]) => file)).toEqual([]);
  });

  it('never reaches exceljs or jszip', () => {
    expect([...reached].filter(([, packages]) => packages.some((name) => name === 'exceljs' || name === 'jszip')).map(([file]) => file)).toEqual([]);
  });
});
