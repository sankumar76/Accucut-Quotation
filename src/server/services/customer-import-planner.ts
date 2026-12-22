import { planImport } from '../../lib/masters/customer-import-plan';
import type { CustomerImportMethods } from '../repositories/customer-import-repository';

import type { PreviewPlanner } from './customer-import-service';

/**
 * The planner of the customer import's preview (STORY-14.02 AC-5 to AC-8; ADR-023): the rows read from the file are checked against **one read of every customer, deleted ones included**, by the pure
 * planner (`src/lib/masters/customer-import-plan.ts`), and the answer is the rows, the totals and the database's own `now()` taken before that read (`previewedAt`: the database's clock, while the hand paths write the application's; ADR-023 12.2.6).
 * **It reads and never writes**: the only database call is `readAllForImport`, a select.
 */
export function createPreviewPlanner(customers: Pick<CustomerImportMethods, 'readAllForImport'>): PreviewPlanner {
  return {
    async plan(reading) {
      const { readAt, customers: stored } = await customers.readAllForImport();
      const { rows, totals } = planImport(reading.rows, stored);
      return { rows, totals, previewedAt: readAt };
    },
  };
}
