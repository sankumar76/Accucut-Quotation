import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { z } from 'zod';

import { APPROVED_PRICE_LABEL, approvedPriceForbidden, type ApprovedPriceForbidden } from '../support/approved-price-forbidden';
import { defined } from '../support/defined';
import { decodeFlightPayload, describeFinding, scanResponses, type RecordedResponse } from '../support/scanner';

import { APPROVED_PRICE, approvedEstimate, type ApprovedEstimate } from './support/approved-estimate';
import { useFreshAddress } from './support/auth';
import { signInAs } from './support/calculated-estimate';
import { callInBrowser, ScanRecorder, type Plant } from './support/canary-scan';
import { attachEngineerPageOnFailure } from './support/engineer-page-evidence';

/**
 * AQP-547 (DEF-181, NFR-002), probe (a): an Engineer who opens an APPROVED estimate is sent neither the Approved Quote Price, nor its name, nor the calculated total it was set against, by the page
 * or by anything the page asks for, **and the check has no timer to lose to**. The Engineer's "sees no price" lines of `approve.spec.ts` count what the page draws, once, inside the 30 s of a long
 * case, and a count that never came back (the clock ran out first) told nobody whether the price was there. This case reads the **bytes**: every response is recorded as the browser receives it
 * (`ScanRecorder`: the page's own HTML, its RSC payload and every `fetch` it makes, read before the page gets them) and judged by the cost-confidentiality scanner (`tests/support/scanner.ts`) against the
 * price in the forms a screen prints it (plain, two decimals, both groupings), its name and the calculated total. A failure here names the response and the value, never a time-out.
 *
 * What is looked at: the page's HTML (with the payload inside it); the RSC payload of the same address (what `router.refresh()` fetches); and every answer an Engineer's page can ask for on this estimate,
 * called from the page with its own cookies, as its scripts call them: the tree, the form, each part, the two option lists. Then the Lead's and the Admin's routes that an Engineer is refused (the costs and the export) are called too, and
 * each must be the 403, so the file and the figures are shown to be out of reach on the same page. Scripts and style sheets are not read: they are code and not data, and the label lives in code the
 * Lead's screens use; `canary-scan.spec.ts` crawls them. The set-up is made through the API (`approvedEstimate`), so the case spends its seconds on the subject. Every name and number is invented.
 *
 * The second case is the control (AC-4 of the scan, here for this list): the same scan, with the price planted in the tree's answer by the recorder, must report it, so a green first case means the
 * scan could see it.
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

const costsShape = z.object({ approval: z.object({ calculatedTotal: z.string().min(1) }).nullable() });
const treeShape = z.object({ nodes: z.array(z.object({ id: z.string().min(1) })) });

const LOCKED_NOTICE = 'Approved and locked.';

interface EngineerScan {
  readonly recorder: ScanRecorder;
  readonly document: RecordedResponse;
  readonly tree: RecordedResponse;
  readonly parts: number;
  readonly skippedFigures: ReadonlyArray<string>;
  readonly forbidden: ApprovedPriceForbidden['forbidden'];
}

/** The calculated total the approval was set against, read as the Lead who approved (still signed in when `approvedEstimate` returns). */
async function calculatedTotalOf(page: Page, approved: ApprovedEstimate): Promise<string> {
  const costs = await page.request.get(`/api/v1/estimates/${approved.owner.id}/costs`);
  expect(costs.status(), 'the Lead\'s read of the costs').toBe(200);
  return defined(costsShape.parse(await costs.json()).approval, 'the approval of the estimate').calculatedTotal;
}

/**
 * Signs in as the Engineer, opens the estimate, and records what the page and everything it asks for send back. `plant` is for the control only: it changes a body as the recorder reads it.
 * The only waits are for the page's own answers (the locked notice drawn, the page's own tree request answered), never for a count of what is not there.
 */
async function scanAsTheEngineer(page: Page, context: BrowserContext, approved: ApprovedEstimate, forbiddenFor: ApprovedPriceForbidden, plant?: Plant): Promise<EngineerScan> {
  const { owner, code } = approved;
  const base = `/api/v1/estimates/${owner.id}`;
  await signInAs(page, owner);
  const recorder = new ScanRecorder(plant);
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
  await callInBrowser(recorder, page, 'GET options/materials (API, Engineer)', '/api/v1/options/materials');
  await callInBrowser(recorder, page, 'GET options/treatments (API, Engineer)', '/api/v1/options/treatments');
  await callInBrowser(recorder, page, 'GET /estimates/{code} (RSC, Engineer)', `/estimates/${code}`, { method: 'GET', headers: { RSC: '1' } });
  // The routes an Engineer is refused: each is the fixed 403, so the figures and the file are out of reach from this page too.
  for (const refused of ['costs', 'export', 'export-summary']) {
    const answer = await callInBrowser(recorder, page, `GET ${refused} (API, refused)`, `${base}/${refused}`);
    expect(answer.status, `${refused} as an Engineer`).toBe(403);
  }
  await recorder.settled();
  return { recorder, document, tree, parts: nodeIds.length, skippedFigures: forbiddenFor.skippedFigures, forbidden: forbiddenFor.forbidden };
}

/** The scan looked at something, so "found nothing" means something (the same rule as `expectScanSawEnough` of the scan): bodies were read, and the page is the locked Engineer's. */
function expectTheScanSawTheEngineersPage(scan: EngineerScan): void {
  const { recorder, document, tree } = scan;
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(defined(document.body, 'the page\'s HTML'), 'the Engineer\'s page is the locked page').toContain(LOCKED_NOTICE);
  expect(decodeFlightPayload(document.body ?? '').length, 'the page carries an RSC payload').toBeGreaterThan(0);
  expect(tree.status, 'the tree').toBe(200);
  expect(scan.parts, 'parts in the tree').toBeGreaterThan(0);
  const readOfType = (type: RegExp): RecordedResponse[] => recorder.responses.filter((response) => response.body !== null && type.test(response.headers['content-type'] ?? ''));
  expect(readOfType(/text\/x-component/).length, 'RSC payloads read').toBeGreaterThan(0);
  // The tree, the form, each part, the two option lists and the three refusals are JSON; the page's own tree request is among them.
  expect(readOfType(/json/).length, 'JSON answers read').toBeGreaterThanOrEqual(scan.parts + 6);
  expect(
    recorder.responses.every((response) => !/\(API, Engineer\)$/.test(response.label) || response.status === 200),
    'every answer the Engineer asked for was a 200',
  ).toBe(true);
}

test.describe('AQP-547: the Engineer and an approved estimate (NFR-002)', () => {
  test('AC-5: the page, its payload and every answer it asks for hold no Approved Quote Price, no name for it and no calculated total', async ({ page, context }, testInfo) => {
    const approved = await approvedEstimate(page, testInfo);
    const forbiddenFor = approvedPriceForbidden(approved.price, [await calculatedTotalOf(page, approved)]);
    const scan = await scanAsTheEngineer(page, context, approved, forbiddenFor);
    testInfo.annotations.push({
      type: 'scan',
      description: `${scan.recorder.responses.length} responses, ${scan.parts} parts, ${scan.forbidden.length} forbidden texts${scan.skippedFigures.length === 0 ? '' : `, ${scan.skippedFigures.length} figure(s) too short to tell from a typed value`}`,
    });

    expectTheScanSawTheEngineersPage(scan);
    expect(scanResponses(scan.recorder.responses, scan.forbidden).map(describeFinding)).toEqual([]);
  });

  test('control: the same scan reports a price planted in the answer of the tree, so a clean result above means the scan could see it', async ({ page, context }, testInfo) => {
    const approved = await approvedEstimate(page, testInfo);
    const forbiddenFor = approvedPriceForbidden(approved.price);
    const plantAt = '{"nodes":';
    const plant: Plant = (request, body) => (request.url.endsWith('/tree') ? body.replace(plantAt, `{"approvedPrice":"${approved.price}","nodes":`) : body);
    const scan = await scanAsTheEngineer(page, context, approved, forbiddenFor, plant);

    // The planted answer was read, and the scan names the response and the value.
    expect(defined(scan.tree.body, 'the tree answer')).toContain(`"approvedPrice":"${approved.price}"`);
    const findings = scanResponses(scan.recorder.responses, scan.forbidden);
    expect(findings.length, 'findings').toBeGreaterThan(0);
    expect(findings.every((finding) => finding.found === approved.price && finding.label.includes('tree')), findings.map(describeFinding).join('; ')).toBe(true);
    expect(scan.document.body ?? '', 'the page itself held no price: only the planted answer did').not.toContain(approved.price);
    expect(scan.document.body ?? '', 'the page does not name the figure').not.toContain(APPROVED_PRICE_LABEL);
  });
});
