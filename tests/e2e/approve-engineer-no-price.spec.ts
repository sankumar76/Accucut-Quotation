import { expect, type BrowserContext, type Page } from '@playwright/test';
import { z } from 'zod';

import { approvedPriceForbidden, type ApprovedPriceForbidden } from '../support/approved-price-forbidden';
import { defined } from '../support/defined';
import { decodeFlightPayload, describeFinding, scanResponses, type RecordedResponse } from '../support/scanner';

import { APPROVED_PRICE, approvedEstimate, type ApprovedEstimate } from './support/approved-estimate';
import { useFreshAddress } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { callInBrowser, ScanRecorder } from './support/canary-scan';
import { attachEngineerPageOnFailure } from './support/engineer-page-evidence';
import { test } from './support/test';
import { warmEngineerRoutes } from './support/warm-engineer-routes';

/**
 * AQP-547 (DEF-181, NFR-002), probe (a): an Engineer who opens an APPROVED estimate is sent neither the Approved Quote Price, nor its name, nor the calculated total it was set against, by the page
 * or by anything the page asks for, **and the check has no timer to lose to**. The Engineer's "sees no price" lines of `approve.spec.ts` count what the page draws, once, inside the 30 s of a long
 * case, and a count that never came back (the clock ran out first) told nobody whether the price was there. These cases read the **bytes**: every response is recorded as it is received and judged by the
 * cost-confidentiality scanner (`tests/support/scanner.ts`) against the price in the forms a screen prints it (plain, two decimals, both groupings), its name and the calculated total. A failure names
 * the response and the value, never a time-out. Scripts and style sheets are not read: they are code and not data, and the label lives in code the Lead's screens use; `canary-scan.spec.ts` crawls them.
 *
 * Two cases, each with its own 30 s, and a warm-up of the routes they ask for (`warmEngineerRoutes`, below): a development server compiles each route the first time it is asked (AQP-340), and one case that asked for
 * all of them took 17 to 28 s on the first run, and after the split each case still took 27 to 28 s on the mobile shard, where they ran among the first of the shard:
 *   1. The page and what it draws from: its HTML (with the payload inside it), the RSC payload of the same address (what `router.refresh()` fetches), and the answers its scripts ask for on this
 *      estimate, called from the page with its own cookies: the tree, the form and each part, recorded by interception (`ScanRecorder`). The Lead's costs are asked for as well and must be the 403.
 *   2. The answers that need no page: the two lists the form chooses from, and the Lead's costs, which an Engineer is refused (the 403). The export and its summary are refused in `export-refusal.spec.ts` and
 *      by every refused route in `canary-scan.spec.ts`; they are not asked for here, because each is one more route for the development server to compile.
 * The control of the scan (a planted price must be reported) is `canary-scan.spec.ts` for the recorder and `tests/security/approved-price-forbidden.test.ts` for this list. The set-up is made through the
 * API (`approvedEstimate`), so each case spends its seconds on the subject. Every name and number is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

// The evidence of a failed attempt (probe (d)): the page's HTML as a file and one line of counts in the log.
test.afterEach(async ({ page }, testInfo) => {
  await attachEngineerPageOnFailure(page, testInfo, [APPROVED_PRICE, '48,271.37']);
});

// The routes the cases below ask for that no earlier case of a worker has made the development server compile: asked once here, in a hook of their own, so a case spends its 30 s on its subject.
test.beforeAll(async ({ browser }, testInfo) => {
  await warmEngineerRoutes(browser, testInfo, ({ id, code }) => [
    `/estimates/${code}`,
    `/api/v1/estimates/${id}/tree`,
    `/api/v1/estimates/${id}/form`,
    `/api/v1/estimates/${id}/nodes/${id}`,
    '/api/v1/options/materials',
    '/api/v1/options/treatments',
  ]);
});

const costsShape = z.object({ approval: z.object({ calculatedTotal: z.string().min(1) }).nullable() });
const treeShape = z.object({ nodes: z.array(z.object({ id: z.string().min(1) })) });

const LOCKED_NOTICE = 'Approved and locked.';

/** The list for this approval: the price, its name and the calculated total the Lead's costs show (read as the Lead who approved, who is still signed in when `approvedEstimate` returns). */
async function forbiddenFor(page: Page, approved: ApprovedEstimate): Promise<ApprovedPriceForbidden> {
  const costs = await page.request.get(`/api/v1/estimates/${approved.owner.id}/costs`);
  expect(costs.status(), 'the Lead\'s read of the costs').toBe(200);
  const { calculatedTotal } = defined(costsShape.parse(await costs.json()).approval, 'the approval of the estimate');
  return approvedPriceForbidden(approved.price, [calculatedTotal]);
}

interface EngineerScan {
  readonly recorder: ScanRecorder;
  readonly document: RecordedResponse;
  readonly tree: RecordedResponse;
  readonly parts: number;
}

/**
 * Signs in as the Engineer, opens the estimate, and records what the page and what it draws from send back. The only waits are for the page's own answers (the locked notice drawn, the page's own
 * tree request answered), never for a count of what is not there.
 */
async function scanThePage(page: Page, context: BrowserContext, approved: ApprovedEstimate): Promise<EngineerScan> {
  const { owner, code } = approved;
  const base = `/api/v1/estimates/${owner.id}`;
  await signInAs(page, owner);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  recorder.markSignedIn();

  const pageAskedForTheTree = page.waitForResponse((response) => response.request().method() === 'GET' && response.url().endsWith(`${base}/tree`));
  void pageAskedForTheTree.catch(() => undefined);
  const document = await recorder.recordNavigation('GET /estimates/{code} (page, Engineer)', await page.goto(`/estimates/${code}`));
  expect(document.status, 'the Engineer\'s page').toBe(200);
  await expect(page.getByText(LOCKED_NOTICE, { exact: true })).toBeVisible();
  await pageAskedForTheTree;

  // What the page's scripts ask for, asked again from the page with its cookies, so each answer is read whatever the page did and when.
  const tree = await callInBrowser(recorder, page, 'GET tree (API, Engineer)', `${base}/tree`);
  const nodeIds = treeShape.parse(JSON.parse(defined(tree.body, 'the tree answer'))).nodes.map((node) => node.id);
  await callInBrowser(recorder, page, 'GET form (API, Engineer)', `${base}/form`);
  for (const nodeId of nodeIds) await callInBrowser(recorder, page, 'GET part (API, Engineer)', `${base}/nodes/${nodeId}`);
  await callInBrowser(recorder, page, 'GET /estimates/{code} (RSC, Engineer)', `/estimates/${code}`, { method: 'GET', headers: { RSC: '1' } });
  const costs = await callInBrowser(recorder, page, 'GET costs (API, refused)', `${base}/costs`);
  expect(costs.status, 'costs as an Engineer').toBe(403);
  await recorder.settled();
  return { recorder, document, tree, parts: nodeIds.length };
}

/** The scan looked at something, so "found nothing" means something (the rule of `expectScanSawEnough`): bodies were read, and the page is the locked Engineer's. */
function expectTheScanSawTheEngineersPage(scan: EngineerScan): void {
  const { recorder, document, tree } = scan;
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(defined(document.body, 'the page\'s HTML'), 'the Engineer\'s page is the locked page').toContain(LOCKED_NOTICE);
  expect(decodeFlightPayload(document.body ?? '').length, 'the page carries an RSC payload').toBeGreaterThan(0);
  expect(tree.status, 'the tree').toBe(200);
  expect(scan.parts, 'parts in the tree').toBeGreaterThan(0);
  const readOfType = (type: RegExp): RecordedResponse[] => recorder.responses.filter((response) => response.body !== null && type.test(response.headers['content-type'] ?? ''));
  expect(readOfType(/text\/x-component/).length, 'RSC payloads read').toBeGreaterThan(0);
  // The tree, the form, each part and the refused costs are JSON; the page's own tree request is among them too.
  expect(readOfType(/json/).length, 'JSON answers read').toBeGreaterThanOrEqual(scan.parts + 3);
  expect(
    recorder.responses.every((response) => !/\(API, Engineer\)$/.test(response.label) || response.status === 200),
    'every answer the Engineer asked for was a 200',
  ).toBe(true);
}

/** An answer of the API to the signed-in Engineer, read as text and recorded as the scanner wants it. */
async function askedAsTheEngineer(page: Page, label: string, address: string): Promise<RecordedResponse> {
  const answer = await page.request.get(address);
  return { label, url: answer.url(), status: answer.status(), headers: answer.headers(), body: await answer.text(), carriedSession: true };
}

test.describe('AQP-547: the Engineer and an approved estimate (NFR-002)', () => {
  test('AC-5: the page, its payload and what it draws from hold no Approved Quote Price, no name for it and no calculated total', async ({ page, context }, testInfo) => {
    const approved = await approvedEstimate(page, testInfo);
    const { forbidden, skippedFigures } = await forbiddenFor(page, approved);
    const scan = await scanThePage(page, context, approved);
    testInfo.annotations.push({
      type: 'scan',
      description: `${scan.recorder.responses.length} responses, ${scan.parts} parts, ${forbidden.length} forbidden texts${skippedFigures.length === 0 ? '' : `, ${skippedFigures.length} figure(s) too short to tell from a typed value`}`,
    });

    expectTheScanSawTheEngineersPage(scan);
    expect(scanResponses(scan.recorder.responses, forbidden).map(describeFinding)).toEqual([]);
  });

  test('AC-5: the lists the form chooses from hold none of it, and the costs are the 403 for an Engineer', async ({ page }, testInfo) => {
    const approved = await approvedEstimate(page, testInfo);
    const { forbidden } = await forbiddenFor(page, approved);
    const base = `/api/v1/estimates/${approved.owner.id}`;
    await signInAs(page, approved.owner);

    const lists = [
      await askedAsTheEngineer(page, 'GET options/materials (API, Engineer)', '/api/v1/options/materials'),
      await askedAsTheEngineer(page, 'GET options/treatments (API, Engineer)', '/api/v1/options/treatments'),
    ];
    const refused = [
      await askedAsTheEngineer(page, 'GET costs (API, refused)', `${base}/costs`),
    ];

    for (const list of lists) {
      expect(list.status, list.label).toBe(200);
      expect(list.body ?? '', `${list.label} is read`).toContain('"options":[');
    }
    for (const answer of refused) {
      expect(answer.status, answer.label).toBe(403);
      expect(answer.headers['cache-control'], `${answer.label}: Cache-Control`).toBe('private, no-store');
    }
    expect(scanResponses([...lists, ...refused], forbidden).map(describeFinding)).toEqual([]);
  });
});
