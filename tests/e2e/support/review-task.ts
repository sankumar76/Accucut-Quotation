import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../../support/customer-canary';
import { defined } from '../../support/defined';

import { E2E_ENGINEER, ensureCanaryCustomers } from './auth';
import { DEVELOPMENT_URL } from './servers';

/**
 * A task and its rows for the cases of the Lead's parts tree that need an estimate of their own (DEF-174 slice 3b, `estimate-review-tree-area.spec.ts`): the signed-in Lead of the set-up project assigns a task to the
 * E2E Engineer through the API, and adds rows through the same request the "+" sends. The older review specs keep their own copies of these two calls (a follow-up can move them here). Every name and path is invented.
 */

const HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);
const FUTURE = '2099-12-31T10:00';

export interface MadeTask {
  readonly code: string;
  readonly estimateId: string;
}

/** A task for the E2E Engineer made by the signed-in Lead through the API: an empty Draft estimate with the customer chosen. */
export async function assignedTask(page: Page, testInfo: TestInfo): Promise<MadeTask> {
  await ensureCanaryCustomers();
  const context = (await (await page.request.get(`${DEVELOPMENT_URL}/api/v1/options/assign-context`)).json()) as { engineers: ReadonlyArray<{ id: string; name: string }> };
  const engineer = defined(context.engineers.find((candidate) => candidate.name === E2E_ENGINEER.name));
  const created = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
    headers: HEADERS,
    data: {
      engineerId: engineer.id,
      customerId: CUSTOMER.id,
      folderPath: `\\\\e2e-server\\e2e-share\\RFQ-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`,
      deadline: FUTURE,
      title: 'Invented tree area case',
      subject: 'Invented subject',
    },
  });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { code: string; estimate: { id: string } };
  return { code: task.code, estimateId: task.estimate.id };
}

/** Adds a row as the Lead does with the "+" (the same request); returns the ID of the new row. */
async function addRow(api: APIRequestContext, estimateId: string, parentId: string | null, nodeKind: 'MAIN_ASSEMBLY' | 'PART'): Promise<string> {
  const added = await api.post(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes`, { headers: HEADERS, data: { parentId, nodeKind } });
  expect(added.status()).toBe(201);
  return defined(((await added.json()) as { nodeId: string | null }).nodeId);
}

/** A main assembly (1) with `parts` Parts under it (1.1, 1.2, ...). */
export async function withParts(page: Page, estimateId: string, parts: number): Promise<void> {
  const main = await addRow(page.request, estimateId, null, 'MAIN_ASSEMBLY');
  for (let index = 0; index < parts; index += 1) await addRow(page.request, estimateId, main, 'PART');
}
