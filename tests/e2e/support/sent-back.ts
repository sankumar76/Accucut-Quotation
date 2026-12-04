import { expect, type Page, type TestInfo } from '@playwright/test';
import { z } from 'zod';

import { APPROVED_PRICE } from './approved-estimate';
import { connectToTestDatabase, createDisposableUser, type E2eUser } from './auth';
import { calculateWithoutThePage, engineerWithEstimate, signInAs } from './calculated-estimate';
import { DEVELOPMENT_URL } from './servers';

/**
 * A Prepared estimate for the specs of "Send back to Engineer" (CR-02 AQP-521, DL-523, QLT-G-01), made **through the API** and not through the pages: the Engineer's Calculate (the same request the button sends),
 * then a Lead of the test's own, left signed in. A spec whose subject is the send-back does not need the page loads of the Engineer's screens (AQP-340, DL-229 to DL-233: the 30 s of a test are spent on the subject).
 * Every name and path is invented.
 */

const JSON_HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const costsShape = z.object({ calculationId: z.string().min(1) });

export interface PreparedEstimate {
  readonly owner: E2eUser & { readonly id: string };
  /** The Lead of the test, who is signed in when this returns. */
  readonly lead: E2eUser & { readonly id: string };
  readonly code: string;
}

/** An Engineer with a calculable estimate that the Engineer has calculated (PREPARED, one calculation), and a Lead of the test's own, signed in. */
export async function preparedEstimate(page: Page, testInfo: TestInfo): Promise<PreparedEstimate> {
  const { owner, code } = await engineerWithEstimate(testInfo);
  await calculateWithoutThePage(page, owner);
  const lead = await createDisposableUser('axe', testInfo, 'LEAD');
  await signInAs(page, lead);
  return { owner, lead, code };
}

/** The Lead's send-back through the API, as another window would send it. Returns the status of the answer. */
export async function sendBackThroughTheApi(page: Page, estimateId: string, reason: string): Promise<number> {
  return (await page.request.post(`/api/v1/estimates/${estimateId}/send-back`, { headers: JSON_HEADERS, data: { reason } })).status();
}

/** The signed-in Lead's approval through the API (the read of the costs for the calculation's ID, then Approve and lock at `APPROVED_PRICE`), as another window would send it. Returns the status of the approval's answer. */
export async function approveThroughTheApi(page: Page, estimateId: string): Promise<number> {
  const costs = await page.request.get(`/api/v1/estimates/${estimateId}/costs`);
  expect(costs.status(), "the Lead's read of the costs").toBe(200);
  const { calculationId } = costsShape.parse(await costs.json());
  return (await page.request.post(`/api/v1/estimates/${estimateId}/approve`, { headers: JSON_HEADERS, data: { calculationId, price: APPROVED_PRICE } })).status();
}

/** The signed-in Lead's Ignore through the API, as another window would send it. Returns the status of the answer. */
export async function ignoreThroughTheApi(page: Page, estimateId: string): Promise<number> {
  return (await page.request.post(`/api/v1/estimates/${estimateId}/ignore`, { headers: JSON_HEADERS, data: { remarks: 'Set aside in another window.' } })).status();
}

export interface StoredReturn {
  /** How many audit entries `estimate.returned` the estimate has. */
  readonly entries: number;
  /** Who sent it back, and the entry's `before` and `after` as stored (`null` when there is no entry). */
  readonly by: string | null;
  readonly before: unknown;
  readonly after: unknown;
}

/** What the estimate's send-back audit entries hold, read from the throwaway database as its owner. */
export async function readReturn(estimateId: string): Promise<StoredReturn> {
  const client = await connectToTestDatabase();
  try {
    const { rows } = await client.query<{ actor_id: string; before: unknown; after: unknown }>(
      "SELECT actor_id::text, before, after FROM audit_log WHERE event = 'estimate.returned' AND object_id = $1::uuid ORDER BY created_at, id",
      [estimateId],
    );
    const first = rows[0];
    return { entries: rows.length, by: first?.actor_id ?? null, before: first?.before ?? null, after: first?.after ?? null };
  } finally {
    await client.end();
  }
}
