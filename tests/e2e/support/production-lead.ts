import { expect, type Page, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../../support/customer-canary';
import { defined } from '../../support/defined';

import { E2E_ENGINEER, E2E_LEAD, E2E_PASSWORD, ensureCanaryCustomers, signInWithoutThePage } from './auth';
import { PRODUCTION_URL } from './servers';

/**
 * The set-up of the cases that run on the **production server** (`next start`, the build every user gets), signed in as the E2E Lead of the set-up project with a task and an estimate made through the API for the case
 * alone. Every name and path is invented. A case using it sets `baseURL: PRODUCTION_URL` and an empty `storageState`, and gives each case its own client address (`useFreshAddress`).
 */

export const PRODUCTION_HEADERS = { origin: PRODUCTION_URL, 'content-type': 'application/json' };
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);

export async function leadWithTask(page: Page, testInfo: TestInfo): Promise<{ readonly code: string; readonly estimateId: string }> {
  await ensureCanaryCustomers();
  await signInWithoutThePage(page, E2E_LEAD.email, E2E_PASSWORD);
  const context = (await (await page.request.get('/api/v1/options/assign-context')).json()) as { engineers: ReadonlyArray<{ id: string; name: string }> };
  const engineer = defined(context.engineers.find((candidate) => candidate.name === E2E_ENGINEER.name));
  const created = await page.request.post('/api/v1/tasks', {
    headers: PRODUCTION_HEADERS,
    data: { engineerId: engineer.id, customerId: CUSTOMER.id, folderPath: `\\\\e2e-server\\e2e-share\\RFQ-prod-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`, deadline: '2099-12-31T10:00', title: 'Invented timing case', subject: 'Invented subject' },
  });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { code: string; estimate: { id: string } };
  const main = await page.request.post(`/api/v1/estimates/${task.estimate.id}/nodes`, { headers: PRODUCTION_HEADERS, data: { parentId: null, nodeKind: 'MAIN_ASSEMBLY' } });
  expect(main.status()).toBe(201);
  const mainId = defined(((await main.json()) as { nodeId: string | null }).nodeId);
  for (let index = 0; index < 2; index += 1) expect((await page.request.post(`/api/v1/estimates/${task.estimate.id}/nodes`, { headers: PRODUCTION_HEADERS, data: { parentId: mainId, nodeKind: 'PART' } })).status()).toBe(201);
  return { code: task.code, estimateId: task.estimate.id };
}
