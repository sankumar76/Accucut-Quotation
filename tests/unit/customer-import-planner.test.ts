import { describe, expect, it, vi } from 'vitest';

import { type ImportDataKey } from '@/lib/masters/customer-import-headings';
import type { StoredCustomer } from '@/lib/masters/customer-import-plan';
import type { ImportCell } from '@/lib/masters/customer-import-cells';
import type { WorkbookReading } from '@/lib/masters/customer-import-reading';
import { createPreviewPlanner } from '@/server/services/customer-import-planner';

/**
 * The planner service (STORY-14.02 AC-5, AC-9): it reads the stored customers once, plans the rows of the file against them, and answers with the database's clock. The rules themselves are proved in
 * `customer-import-plan.test.ts`; the real read is proved against PostgreSQL in `tests/integration/masters/customer-import-reader.test.ts`.
 */

const EMPTY: ImportCell = { kind: 'empty' };
const cells = (given: Partial<Record<ImportDataKey, string>>): Record<ImportDataKey, ImportCell> => {
  const cell = (key: ImportDataKey): ImportCell => {
    const text = given[key];
    return text === undefined ? EMPTY : { kind: 'text', text };
  };
  return { shortName: cell('shortName'), name: cell('name'), customerType: cell('customerType'), address: cell('address'), state: cell('state'), pincode: cell('pincode'), country: cell('country'), mobile: cell('mobile'), email: cell('email'), gstin: cell('gstin') };
};

const STORED: StoredCustomer = {
  id: 'x',
  shortName: 'EXPUMP',
  name: 'Example Pumps Pvt Ltd',
  customerType: null,
  address: null,
  state: null,
  pincode: null,
  country: null,
  email: null,
  gstin: null,
  phones: [],
  deleted: false,
  ratesDiffer: 0,
};

const READ: Extract<WorkbookReading, { outcome: 'read' }> = {
  outcome: 'read',
  howRead: { ignoredColumns: [], shortNameReadAsCode: false },
  rows: [
    { excelRow: 2, cells: cells({ shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' }) },
    { excelRow: 3, cells: cells({ shortName: 'EXNEW', name: 'Example News Ltd' }) },
  ],
};

describe('the preview planner', () => {
  it('reads every customer once, plans the file against them and answers with the database clock taken by that read', async () => {
    const readAt = new Date('2026-12-14T10:00:00.000Z');
    const readAllForImport = vi.fn(() => Promise.resolve({ readAt, customers: [STORED] }));
    const plan = await createPreviewPlanner({ readAllForImport }).plan(READ);
    expect(readAllForImport).toHaveBeenCalledTimes(1);
    expect(plan.previewedAt).toBe(readAt);
    expect(plan.rows.map((row) => row.kind)).toEqual(['noChange', 'add']);
    expect(plan.totals).toMatchObject({ rowsRead: 2, noChange: 1, toAdd: 1 });
  });

  it('a failed read is the caller\'s failure: nothing is planned from half a read', async () => {
    const planner = createPreviewPlanner({ readAllForImport: () => Promise.reject(new Error('busy')) });
    await expect(planner.plan(READ)).rejects.toThrow('busy');
  });
});
