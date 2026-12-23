import { readdirSync } from 'node:fs';

import { expect, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { z } from 'zod';

import { SEED_PROCESS_ITEMS } from '../../prisma/seed/config/seed-ids';
import { XLSX_MIME } from '../../src/server/export/export-model';
import { forbiddenCalculated } from '../support/calculated-values';
import { canaryMasters, forbiddenStrings, NEGATIVE_CONTROL_SENTINEL, PROCESS_CANARY_RATES } from '../support/canary-masters';
import { CUSTOMER_CANARIES, CUSTOMER_CANARY_DETAIL_VALUES, CUSTOMER_CANARY_PHONE, CUSTOMER_CANARY_VALUES } from '../support/customer-canary';
import { canaryTaskCodeFor } from '../support/estimate-recipe';
import { EXCHANGE_RATE_CANARIES } from '../support/exchange-rate-canary';
import { MATERIAL_CANARIES } from '../support/material-master-canary';
import { defined } from '../support/defined';
import { cacheControlProblems, describeFinding, fixedForbiddenProblem, isBuiltFile, maskRequestId, scanResponses } from '../support/scanner';
import { workbookPart } from '../support/xlsx-parts';

import {
  changePrivateMaterial,
  createDisposableUser,
  E2E_ADMIN,
  E2E_PASSWORD,
  ensureCanaryCustomers,
  ensureCanaryExchangeRates,
  ensureCanaryMaterials,
  ensureCanaryProcessRates,
  ensureCanaryUser,
  fillCanaryPart,
  insertPrivateMaterial,
  makeCanaryEstimateCalculable,
  makeCanaryRealShape,
  readCalculatedValues,
  readEstimateState,
  readExchangeRatesFromDatabase,
  readFormulaTexts,
  readWarningRecord,
  saveCanaryQuantity,
  setCanaryQuantity,
  signInThroughThePage,
  useFreshAddress,
  type E2eUser,
} from './support/auth';
import {
  callInBrowser,
  expectScanSawEnough,
  fillPath,
  refusedApiCalls,
  refusedPages,
  ScanRecorder,
  scanAsEngineer,
  validCall,
  type Plant,
} from './support/canary-scan';
import { calculateWithoutThePage } from './support/calculated-estimate';
import { waitUntilHydrated } from './support/design-system';
import { withExportTurn } from './support/export-slot';
import { seedQueueTask, setEstimateStatus, type SeededQueueTask } from './support/queue';
import { PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * STORY-01.03 (AC-3, AC-4, AC-5, AC-6, AC-8; SPEC section 14.1, NFR-002; ADR-008 layer 5; test strategy section 6): the cost-confidentiality
 * scan, on the PRODUCTION build (`next start`, the artefact that ships) and a real database.
 *
 * `canaryMasters` gives every Restricted value an invented sentinel, and the three Process Master canary rates of STORY-02.01 are put in the
 * database. An Engineer signs in through the sign-in page, and `scanAsEngineer` opens every page the manifest lists for them (each with a
 * real-value recipe, status 200 and the address asked for), calls every API route the manifest lists for them (each with its recipe's status),
 * records the body of every response the browser fetches, and fetches the scripts the pages name. The scan looks in all of it for each sentinel
 * as plain digits, in Indian grouping and in two-decimal form, for rate names, `{{f:`, `{{rate:`, `{{mat:` and the stored formula text in its
 * internal and display forms: HTML, RSC flight payloads, JSON, headers and JavaScript chunks. Typed values are not on the list (FR-008).
 *
 * The pages and routes come from the route manifest, so a story that opens a route to an Engineer, or adds a Lead or Admin route, is covered with
 * no change here (AC-6); its own tasks add its Restricted values to `canaryMasters` and its recipes to `tests/support/route-calls.ts`. The scan is
 * the stage 12 gate of every pull request and is never quarantined (test strategy section 10, flaky-test policy; AC-8).
 *
 * Controls, because a green scan is only worth something if it can go red: the Admin is sent the canary rates by the same routes and the same scan
 * finds them (real data); a sentinel planted in a header and an RSC payload, and one planted in a script chunk and in a response the browser fetches
 * (through the very helper the Engineer scan uses), are each reported; `/api/test-only/leak` is absent from the production build.
 *
 * Width: nothing here reads layout (an HTTP status, a header, a body, a script), so these tests are candidates for the one-width tag of test
 * strategy section 10.5; they carry no tag until that section rules on them.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

/** The answer of `GET /api/v1/options/materials`, read loosely on purpose: the test counts the keys, so a leaked key must survive the parse. */
const optionsBody = z.object({ options: z.array(z.record(z.string(), z.unknown())) });

const INVENTED_ID = '00000000-0000-4000-8000-0000000000fe';
const INVENTED_PAGE_VALUE = 'invented-code';
const NO_ACCESS_TITLE = 'You do not have access to this page';

/** Files of `public/` are public by design and carry no session data, so they may be cached; the build's files are exempt too (QLT-09). */
const PUBLIC_FILES: ReadonlyArray<string> = readdirSync('public').map((name) => `/${name}`);
const isExempt = (pathname: string): boolean => isBuiltFile(pathname) || PUBLIC_FILES.includes(pathname);

/** Signs in through the page. The test has set a client address of its own first (`useFreshAddress`), so no other test's failures count against it.
 * */
async function signIn(page: Page, recorder: ScanRecorder, person: E2eUser): Promise<void> {
  await page.goto('/sign-in');
  await signInThroughThePage(page, person.email, E2E_PASSWORD);
  await expect(page).toHaveURL(/\/queue$/);
  recorder.markSignedIn();
}

const sentences = (recorder: ScanRecorder, forbidden: ReturnType<typeof forbiddenStrings>): string[] =>
  scanResponses(recorder.responses, forbidden).map(describeFinding);

/** The forbidden list for this database (its stored formulas included) and a person of this test's own, with the canary rates in place. */
async function prepare(
  testInfo: TestInfo,
): Promise<{ readonly forbidden: ReturnType<typeof forbiddenStrings>; readonly engineer: Awaited<ReturnType<typeof createDisposableUser>> }> {
  await ensureCanaryProcessRates();
  await ensureCanaryMaterials();
  await ensureCanaryExchangeRates();
  await ensureCanaryCustomers();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const engineer = await createDisposableUser('scan', testInfo);
  // STORY-05.04 AC-7, review SQR-05: the person's canary part holds what an Engineer types into every section of the form, and a Restricted price and a key that is no field, which no answer may carry.
  await fillCanaryPart(engineer.id);
  return { forbidden, engineer };
}

/**
 * The end of an Engineer scan: the canary pair was still in the database. The scan finds nothing when it looks for values that are not there, so a
 * pair changed by another test while the scan ran (QLT-02) would pass it for the wrong reason. The saving tests of `exchange-rates.spec.ts` send
 * only this pair, so they cannot change it.
 */
async function expectCanaryRatesStillStored(): Promise<void> {
  const stored = await readExchangeRatesFromDatabase();
  expect(stored, 'the canary exchange rates were in the database when the scan ended').toEqual({
    USD: Number(EXCHANGE_RATE_CANARIES.usd).toFixed(4),
    EUR: Number(EXCHANGE_RATE_CANARIES.eur).toFixed(4),
  });
}

test('AC-3: an Engineer is sent no Restricted value, name or formula by any page, payload, header or script', async ({ page, context }, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const scan = await scanAsEngineer(page, recorder, engineer);

  testInfo.annotations.push({
    type: 'scan',
    description: `${scan.durationMs} ms: ${scan.pages} pages, ${scan.calls} calls, ${scan.referenced} build files fetched`,
  });
  expectScanSawEnough(recorder, scan);
  expect(sentences(recorder, forbidden)).toEqual([]);
  // AC-5: `private, no-store` on every response to a request that carried the session (build files and `public/` excepted).
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

/** Calls every Lead and Admin route as the signed-in Engineer, for a real ID and, where the path has one, an invented one. */
async function callRefusedRoutes(page: Page, recorder: ScanRecorder, realPersonId: string): Promise<void> {
  for (const call of refusedApiCalls()) {
    const real = validCall(call, realPersonId);
    const ids = call.row.path.includes('[') ? [real.id, INVENTED_ID] : [real.id];
    const answers = [];
    for (const id of ids) {
      const path = fillPath(call.row.path, id);
      answers.push(
        await callInBrowser(recorder, page, `${call.method} ${path} (API)`, path, {
          method: call.method,
          ...(call.method === 'GET' ? {} : { body: real.body }),
        }),
      );
    }
    for (const answer of answers) {
      expect(fixedForbiddenProblem(answer), call.name).toBeNull();
      expect(answer.headers['cache-control'], `${call.name}: Cache-Control`).toBe('private, no-store');
    }
    // The role check runs first, before any lookup: a person who exists and one who does not are told exactly the same.
    if (answers.length === 2) expect(maskRequestId(defined(answers[0]).body ?? ''), call.name).toBe(maskRequestId(defined(answers[1]).body ?? ''));
  }
}

/** Opens every page that does not list an Engineer: HTTP 403 and the "no access" page (SCR-26), with nothing of the page behind it. */
async function visitRefusedPages(page: Page, recorder: ScanRecorder): Promise<void> {
  for (const row of refusedPages()) {
    const path = fillPath(row.path, INVENTED_PAGE_VALUE);
    const document = await recorder.recordNavigation(`GET ${path} (page)`, await page.goto(path));
    expect(document.status, `${path} as an Engineer`).toBe(403);
    await expect(page.getByRole('heading', { level: 1, name: NO_ACCESS_TITLE })).toBeVisible();
  }
}

test('AC-5: every Lead and Admin route, called as an Engineer, is the fixed 403 with no data, for a real ID and an invented one', async ({
  page,
  context,
}, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  const realPersonId = await ensureCanaryUser();
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  await callRefusedRoutes(page, recorder, realPersonId);
  await visitRefusedPages(page, recorder);

  await page.waitForLoadState('networkidle');
  await recorder.settled();
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-3, AC-4 (control with real data): the same scan finds the canary rates in what the Admin is sent', async ({ page, context }) => {
  await ensureCanaryProcessRates();
  await ensureCanaryMaterials();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, E2E_ADMIN);

  await callInBrowser(recorder, page, 'GET /api/v1/process-items (API, Admin)', '/api/v1/process-items');
  await recorder.recordNavigation('GET /masters/process (page, Admin)', await page.goto('/masters/process'));
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  const found = new Set(scanResponses(recorder.responses, forbidden).map((finding) => finding.found));
  for (const rate of PROCESS_CANARY_RATES) expect(found.has(rate.value), `the scan finds the value of ${rate.name}`).toBe(true);
  expect(found.has(defined(PROCESS_CANARY_RATES[0]).name), 'the scan finds the canary name').toBe(true);
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
});

test('AC-6 (control with real data, STORY-02.03): the same scan finds the canary materials\' price, specific gravity and scrap rate in what the Admin is sent', async ({
  page,
  context,
}) => {
  await ensureCanaryMaterials();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, E2E_ADMIN);

  await callInBrowser(recorder, page, 'GET /api/v1/materials (API, Admin)', '/api/v1/materials');
  await recorder.recordNavigation('GET /masters/materials (page, Admin)', await page.goto('/masters/materials'));
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  const found = new Set(scanResponses(recorder.responses, forbidden).map((finding) => finding.found));
  for (const material of MATERIAL_CANARIES) {
    for (const value of [material.pricePerKg, material.specificGravity, material.scrapRate]) {
      expect(found.has(value), `the scan finds ${value} of ${material.materialInDrawing}`).toBe(true);
    }
  }
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
});

/**
 * The customers' rates (STORY-02.02 AC-7). The canary customer is in the database (`prepare` loads it for the Engineer scans), and the same scan finds its two rates
 * and its phone number in what the Admin is sent by the list route and by the customer's own page, so a green Engineer scan means the rates were looked for and
 * not there. The Engineer side is the scan above: the customers routes and pages are in no Engineer list, and `/api/v1/options/customers` is, with an ID and a name.
 */
test('AC-7 (control with real data, STORY-02.02): the same scan finds the canary customer\'s rates and phone number in what the Admin is sent', async ({ page, context }) => {
  await ensureCanaryCustomers();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, E2E_ADMIN);

  await callInBrowser(recorder, page, 'GET /api/v1/customers (API, Admin)', '/api/v1/customers');
  const canary = defined(CUSTOMER_CANARIES[0]);
  await recorder.recordNavigation('GET /masters/customers/{id} (page, Admin)', await page.goto(`/masters/customers/${canary.id}`));
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  const found = new Set(scanResponses(recorder.responses, forbidden).map((finding) => finding.found));
  for (const value of CUSTOMER_CANARY_VALUES) expect(found.has(value), `the scan finds the customer rate ${value}`).toBe(true);
  // The phone number is Confidential, not a sentinel of the forbidden list: it is looked for in the same responses by plain text.
  expect(recorder.responses.some((response) => (response.body ?? '').includes(CUSTOMER_CANARY_PHONE)), 'the Admin is sent the phone number').toBe(true);
  // CR-04 story 14.01 (AC-9): the five new details are in what the Admin is sent (the control), so the Engineer test below proves something when it finds none.
  for (const detail of CUSTOMER_CANARY_DETAIL_VALUES) {
    expect(recorder.responses.some((response) => (response.body ?? '').includes(detail)), `the Admin is sent the detail ${detail}`).toBe(true);
  }
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
});

/**
 * The exchange rates (STORY-02.04 AC-6). The Admin saves the canary pair through the route, as the screen does, and the same scan finds both values in
 * the answer. The answer of the PUT is the state written in the same transaction, so no other test's save can change what this one looks for. The Engineer
 * side of the story is the scan above: the route is in no Engineer list, the pair is in the database (`prepare`), and the scan finds neither value.
 */
test('AC-6 (control with real data, STORY-02.04): the same scan finds both canary exchange rates in what the Admin is sent', async ({ page, context }) => {
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, E2E_ADMIN);

  const answer = await callInBrowser(recorder, page, 'PUT /api/v1/exchange-rates (API, Admin)', '/api/v1/exchange-rates', { method: 'PUT', body: EXCHANGE_RATE_CANARIES });
  expect(answer.status).toBe(200);
  await recorder.settled();

  const found = new Set(scanResponses(recorder.responses, forbidden).map((finding) => finding.found));
  for (const [currency, value] of Object.entries(EXCHANGE_RATE_CANARIES)) expect(found.has(value), `the scan finds the ${currency} rate ${value}`).toBe(true);
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
});

test('AC-4, AC-6 (STORY-02.03): the options list an Engineer is sent names the canary materials, carries no rate of any kind, and holds no number of them in any form', async ({
  page,
  context,
}, testInfo) => {
  await ensureCanaryMaterials();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const engineer = await createDisposableUser('scan', testInfo);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const answer = await callInBrowser(recorder, page, 'GET /api/v1/options/materials (API, Engineer)', '/api/v1/options/materials');
  expect(answer.status).toBe(200);
  const options = optionsBody.parse(JSON.parse(answer.body ?? '{}')).options;
  const ours = options.filter((option) => MATERIAL_CANARIES.some((material) => material.id === option['id']));
  expect(ours.map((option) => option['name']).sort()).toEqual(MATERIAL_CANARIES.map((material) => material.materialInDrawing).sort());
  for (const option of ours) expect(Object.keys(option).sort(), 'no rate of any kind').toEqual(['id', 'materialConsidered', 'name']);
  // STORY-02.06 AC-5: the hidden "Not applicable" entries are offered to an Engineer too, with no Material Considered and no number (a literal ID, as the migration writes it).
  expect(options.find((option) => option['id'] === '00000000-0000-4000-8000-000500000001'), 'the hidden material is offered').toEqual({
    id: '00000000-0000-4000-8000-000500000001',
    name: 'Not applicable',
    materialConsidered: null,
  });
  const treatmentAnswer = await callInBrowser(recorder, page, 'GET /api/v1/options/treatments (API, Engineer)', '/api/v1/options/treatments');
  expect(treatmentAnswer.status).toBe(200);
  const treatments = optionsBody.parse(JSON.parse(treatmentAnswer.body ?? '{}')).options;
  expect(treatments.find((option) => option['id'] === '00000000-0000-4000-8000-000700000002'), 'the hidden treatment is offered').toEqual({
    id: '00000000-0000-4000-8000-000700000002',
    name: 'Not applicable',
  });
  for (const option of treatments) expect(Object.keys(option).sort(), 'no rate of any kind').toEqual(['id', 'name']);
  await recorder.settled();
  expect(sentences(recorder, forbidden)).toEqual([]);
});

test('AC-5, AC-7 (STORY-02.02): the options list an Engineer is sent names the canary customer with an ID and a name only: no contact detail, no rate, in any form', async ({
  page,
  context,
}, testInfo) => {
  await ensureCanaryCustomers();
  const forbidden = forbiddenStrings(await readFormulaTexts());
  const engineer = await createDisposableUser('scan', testInfo);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const answer = await callInBrowser(recorder, page, 'GET /api/v1/options/customers (API, Engineer)', '/api/v1/options/customers');
  expect(answer.status).toBe(200);
  const options = optionsBody.parse(JSON.parse(answer.body ?? '{}')).options;
  const ours = options.filter((option) => CUSTOMER_CANARIES.some((customer) => customer.id === option['id']));
  expect(ours.map((option) => option['name']).sort()).toEqual(CUSTOMER_CANARIES.map((customer) => customer.name).sort());
  for (const option of ours) expect(Object.keys(option).sort(), 'no contact detail and no rate').toEqual(['id', 'name']);
  expect(answer.body ?? '').not.toContain(CUSTOMER_CANARY_PHONE);
  for (const detail of CUSTOMER_CANARY_DETAIL_VALUES) expect(answer.body ?? '').not.toContain(detail);
  await recorder.settled();
  // Nothing the Engineer was sent (the options answer, the pages, their scripts) holds a detail or the phone number.
  const everything = recorder.responses.map((response) => response.body ?? '').join('\n');
  for (const detail of [CUSTOMER_CANARY_PHONE, ...CUSTOMER_CANARY_DETAIL_VALUES]) expect(everything, `the Engineer is sent no ${detail}`).not.toContain(detail);
  expect(sentences(recorder, forbidden)).toEqual([]);
});

test.describe('AC-4: the negative control plants an inline script', () => {
  test.use({ expectCspViolations: ['script-src-elem'] });
  test('AC-4 (negative control): a sentinel planted in a header and in an RSC payload is reported in each place', async ({ page, context }) => {
    const material = defined(canaryMasters.find((sentinel) => sentinel.kind === 'material-price')).value;
    const customer = defined(canaryMasters.find((sentinel) => sentinel.kind === 'customer-rate')).value;
    const forbidden = forbiddenStrings();
    const recorder = new ScanRecorder();
    await recorder.attach(context);

    // A clean pass first: nothing is found in the page as it is, so what is found after is what was planted.
    await recorder.recordNavigation('GET /sign-in (page)', await page.goto('/sign-in'));
    await page.waitForLoadState('networkidle');
    await recorder.settled();
    expect(sentences(recorder, forbidden)).toEqual([]);
    recorder.reset();

    await context.route('**/sign-in', async (route) => {
      const original = await route.fetch();
      const flight = JSON.stringify(`0:{"rate":"${customer}"}\n`);
      const body = (await original.text()).replace('</body>', `<script>self.__next_f.push([1,${flight}])</script></body>`);
      await route.fulfill({ response: original, body, headers: { ...original.headers(), 'x-planted-rate': material } });
    });
    await recorder.recordNavigation('GET /sign-in (page, planted)', await page.goto('/sign-in'));
    await page.waitForLoadState('networkidle');
    await recorder.settled();

    const findings = scanResponses(recorder.responses, forbidden).map((finding) => `${finding.place} | ${finding.found}`);
    expect(findings).toEqual(expect.arrayContaining([`headers | ${material}`, `decoded RSC payload | ${customer}`]));
    expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  });
});

test('AC-4 (negative control): a sentinel planted in a script chunk and in a response the browser fetches is found by the Engineer scan itself', async ({
  page,
  context,
}, testInfo) => {
  const customer = defined(canaryMasters.find((sentinel) => sentinel.kind === 'customer-rate')).value;
  const rateName = defined(SEED_PROCESS_ITEMS[0]).name;
  let chunkPlanted = false;
  const plant: Plant = ({ url }, body) => {
    if (url.includes('/_next/static/chunks/') && !chunkPlanted) {
      chunkPlanted = true;
      return `${body}\n;/* ${rateName} */`;
    }
    return new URL(url).pathname === '/api/v1/me' ? `${body} ${customer}` : body;
  };
  const { forbidden, engineer } = await prepare(testInfo);
  const recorder = new ScanRecorder(plant);
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const scan = await scanAsEngineer(page, recorder, engineer);

  expect(chunkPlanted, 'the crawl fetched a chunk through the browser, so it could be planted').toBe(true);
  expect(scan.referenced).toBeGreaterThan(0);
  const findings = scanResponses(recorder.responses, forbidden);
  expect(
    findings.some((finding) => finding.label.includes('/_next/static/chunks/') && finding.found === rateName),
    'the rate name planted in a chunk',
  ).toBe(true);
  expect(
    findings.some((finding) => finding.label.includes('/api/v1/me') && finding.found === customer),
    'the sentinel planted in a fetched response',
  ).toBe(true);
  await expectCanaryRatesStillStored();
});

/**
 * STORY-04.04 AC-6: the queue and the task page with tasks in each state. The Engineer owns a task in DRAFT, one in PREPARED, one APPROVED, and one that was approved and
 * then unlocked (DRAFT again), and the scan opens the queue (every tab, as a page and as the API behind it), each task's page and `GET /api/v1/tasks/{id}`, and looks for
 * every Restricted value in what comes back. "Approved" is a word and shows no amount. The scan above (AC-3) already opens these routes for the Engineer who owns the canary
 * task; this one adds the states, so a status that carried a figure would be found.
 */
interface StatedTasks {
  readonly draft: SeededQueueTask;
  readonly prepared: SeededQueueTask;
  readonly approved: SeededQueueTask;
  readonly unlocked: SeededQueueTask;
}

const DAY_MS = 86_400_000;

async function seedAllStates(engineerId: string): Promise<StatedTasks> {
  const later = new Date(Date.now() + 30 * DAY_MS).toISOString();
  const earlier = new Date(Date.now() - 10 * DAY_MS).toISOString();
  const unlocked = await seedQueueTask(engineerId, later, 'APPROVED', 'Scan unlocked');
  await setEstimateStatus(unlocked.id, 'DRAFT');
  return {
    draft: await seedQueueTask(engineerId, later, 'DRAFT', 'Scan draft'),
    prepared: await seedQueueTask(engineerId, later, 'PREPARED', 'Scan prepared'),
    approved: await seedQueueTask(engineerId, earlier, 'APPROVED', 'Scan approved'),
    unlocked,
  };
}

/** Opens the queue and every task as the signed-in Engineer, recording each page and each call. */
async function visitQueueAndTasks(page: Page, recorder: ScanRecorder, tasks: StatedTasks): Promise<void> {
  const queue = await recorder.recordNavigation('GET /queue (page, states)', await page.goto('/queue'));
  expect(queue.status).toBe(200);
  for (const tab of ['open', 'closed', 'overdue']) {
    const answer = await callInBrowser(recorder, page, `GET /api/v1/tasks?tab=${tab} (API, states)`, `/api/v1/tasks?tab=${tab}`);
    expect(answer.status, `the ${tab} tab`).toBe(200);
  }
  for (const [name, task] of Object.entries(tasks)) {
    const document = await recorder.recordNavigation(`GET /estimates/${task.code} (page, ${name})`, await page.goto(`/estimates/${task.code}`));
    expect(document.status, `${name} task page`).toBe(200);
    const answer = await callInBrowser(recorder, page, `GET /api/v1/tasks/${task.id} (API, ${name})`, `/api/v1/tasks/${task.id}`);
    expect(answer.status, `${name} task API`).toBe(200);
  }
  await page.waitForLoadState('networkidle');
  await recorder.settled();
}

test('AC-6 (STORY-04.04): the queue, the task page and the task route, with a task in each state, send an Engineer no Restricted value', async ({ page, context }, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  const tasks = await seedAllStates(engineer.id);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  await visitQueueAndTasks(page, recorder, tasks);

  // The scan looked at something: the page of each state was read with its words, and the status the route sent is the one stored.
  for (const [name, word] of [
    ['draft', 'Draft'],
    ['prepared', 'Prepared'],
    ['approved', 'Approved'],
    ['unlocked', 'Draft'],
  ] as const) {
    const read = recorder.withLabelContaining(`GET /estimates/${tasks[name].code} (page, ${name})`);
    expect(read.length, `the ${name} task page was recorded`).toBeGreaterThan(0);
    expect(read.every((response) => (response.body ?? '').includes(word)), `the ${name} page says "${word}"`).toBe(true);
  }
  const approvedStatus = recorder.withLabelContaining(`GET /api/v1/tasks/${tasks.approved.id} (API, approved)`);
  expect(JSON.parse(approvedStatus[0]?.body ?? '{}')).toMatchObject({ status: 'APPROVED' });
  const unlockedStatus = recorder.withLabelContaining(`GET /api/v1/tasks/${tasks.unlocked.id} (API, unlocked)`);
  expect(JSON.parse(unlockedStatus[0]?.body ?? '{}')).toMatchObject({ status: 'DRAFT' });
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-6 (negative control, STORY-04.04): a sentinel planted in the task route\'s answer is found by the same scan', async ({ page, context }, testInfo) => {
  const customer = defined(canaryMasters.find((sentinel) => sentinel.kind === 'customer-rate')).value;
  const plant: Plant = ({ url }, body) => (new URL(url).pathname.startsWith('/api/v1/tasks/') ? `${body} ${customer}` : body);
  const { forbidden, engineer } = await prepare(testInfo);
  const tasks = await seedAllStates(engineer.id);
  const recorder = new ScanRecorder(plant);
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  await visitQueueAndTasks(page, recorder, tasks);

  const findings = scanResponses(recorder.responses, forbidden);
  expect(
    findings.some((finding) => finding.label.includes(`/api/v1/tasks/${tasks.approved.id}`) && finding.found === customer),
    'the sentinel planted in the task route\'s answer',
  ).toBe(true);
});

/**
 * STORY-05.09 AC-6 (NFR-002; test strategy section 6, "Also asserted: Calculate's Engineer response equals exactly {status, message}"): the Calculate journey. The Engineer owns an estimate that
 * can be calculated, with the canary customer's rates and a canary material, and presses Calculate in the browser; the page afterwards, the routes that read the estimate, and a second press are
 * recorded too. Every Restricted value exists in the database, as plain digits, in Indian grouping and in two-decimal form, and none of them, nor any calculated output, may be in anything the
 * Engineer was sent. The answer to the press is exactly `{status, message}`, and a second press is the 409 and sends nothing either. The part also holds a planted price under Material Rate / Kg
 * and an unknown key (`fillCanaryPart`), which Calculate must ignore.
 */
const CALCULATE_ANSWER = { status: 'PREPARED', message: 'Cost will be calculated based on the input fields and sent for review/approval.' };

/**
 * Opens the estimate page as the signed-in Engineer, presses Calculate in the browser and waits until the page is quiet, checking the answer is exactly `{status, message}`. `mark` is how many
 * responses were recorded when the press was made, so what was sent from the press on is `recorder.responses.slice(mark)`.
 */
async function pressCalculate(page: Page, recorder: ScanRecorder, estimateId: string, code: string): Promise<{ readonly mark: number }> {
  const before = await recorder.recordNavigation(`GET /estimates/${code} (page, before Calculate)`, await page.goto(`/estimates/${code}`));
  expect(before.status).toBe(200);
  await waitUntilHydrated(page, '#calculate-button', 'onClick');
  const mark = recorder.responses.length;
  const answered = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${estimateId}/calculate`));
  await page.locator('#calculate-button').click();
  const response = await answered;
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(CALCULATE_ANSWER);
  await expect(page.locator('#calculate-button')).toHaveText('Prepared');
  await page.waitForLoadState('networkidle');
  await recorder.settled();
  return { mark };
}

/**
 * The figures of the record this estimate's Calculate wrote, as strings to look for (`tests/support/calculated-values.ts` says which are watched and which are skipped). The list is never empty: a
 * journey that watched nothing would pass for the wrong reason, so it fails here with the reason.
 */
async function figuresOfTheRecord(estimateId: string): Promise<ReturnType<typeof forbiddenCalculated>> {
  const { calculated, typed } = await readCalculatedValues(estimateId);
  const watched = forbiddenCalculated(calculated, typed);
  expect(watched.length, 'the record holds figures of three digits or more with a fraction, which the scan can look for').toBeGreaterThan(0);
  return watched;
}

test('AC-6 (STORY-05.09): the Calculate journey sends an Engineer no Restricted value, and the answer is exactly {status, message}', async ({ page, context }, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  await makeCanaryEstimateCalculable(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  const code = canaryTaskCodeFor(engineer.id);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const pressed = await pressCalculate(page, recorder, engineer.id, code);

  // After the press: the page, the routes that read the estimate, and a second press.
  const after = await recorder.recordNavigation(`GET /estimates/${code} (page, after Calculate)`, await page.goto(`/estimates/${code}`));
  expect(after.status).toBe(200);
  expect(after.body ?? '').toContain('Prepared');
  for (const path of [`/api/v1/estimates/${engineer.id}/form`, `/api/v1/estimates/${engineer.id}/tree`, `/api/v1/estimates/${engineer.id}/nodes/${engineer.id}`, `/api/v1/tasks/${engineer.id}`]) {
    expect((await callInBrowser(recorder, page, `GET ${path} (API, after Calculate)`, path)).status, path).toBe(200);
  }
  const again = await callInBrowser(recorder, page, 'POST calculate (API, second press)', `/api/v1/estimates/${engineer.id}/calculate`, { method: 'POST' });
  expect(again.status).toBe(409);
  expect(JSON.parse(again.body ?? '{}')).toMatchObject({ code: 'ESTIMATE_ALREADY_PREPARED' });
  // STORY-06.02 AC-5: now that a current calculation exists, the route that carries its figures is still the fixed 403 for the Engineer, and the same address of the page is still their own workspace.
  const costs = await callInBrowser(recorder, page, 'GET costs (API, after Calculate)', `/api/v1/estimates/${engineer.id}/costs`);
  expect(costs.status).toBe(403);
  expect(fixedForbiddenProblem(costs)).toBeNull();
  // STORY-06.03 AC-8: the cost details of the row, the route and the page, are refused the same way now that a current calculation exists: the fixed 403 and the "no access" page, with nothing of the
  // record in either (formula, rate name, value or figure). Both answers are recorded, so the scans below read them too.
  const rowCosts = await callInBrowser(recorder, page, 'GET node costs (API, after Calculate)', `/api/v1/estimates/${engineer.id}/nodes/${engineer.id}/costs`);
  expect(rowCosts.status).toBe(403);
  expect(fixedForbiddenProblem(rowCosts)).toBeNull();
  const rowPage = await recorder.recordNavigation(`GET /estimates/${code}/costs/1 (page, after Calculate)`, await page.goto(`/estimates/${code}/costs/1`));
  expect(rowPage.status).toBe(403);
  // STORY-07.01 AC-3 (NFR-002): the Excel export, the file route, the summary route and the page, are refused the same way: the fixed 403 with no file (no attachment, no workbook bytes) and the "no access"
  // page. All three answers are recorded, so the scans below read them too (a workbook would carry the layout of the cost columns).
  for (const name of ['export', 'export-summary']) {
    const exportRoute = await callInBrowser(recorder, page, `GET ${name} (API, after Calculate)`, `/api/v1/estimates/${engineer.id}/${name}`);
    expect(exportRoute.status, name).toBe(403);
    expect(fixedForbiddenProblem(exportRoute), name).toBeNull();
    expect(exportRoute.headers['content-disposition'], name).toBeUndefined();
    expect(exportRoute.body ?? '', name).not.toMatch(/^PK/);
  }
  const exportPage = await recorder.recordNavigation(`GET /estimates/${code}/export (page, after Calculate)`, await page.goto(`/estimates/${code}/export`));
  expect(exportPage.status).toBe(403);
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  // The scan looked at something: the estimate really was calculated, once.
  expect(await readEstimateState(engineer.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  // Review SQR-02 of AQP-317: the figures the calculation itself produced (the record this press wrote) are looked for in everything the Engineer was sent from the press on.
  const watched = await figuresOfTheRecord(engineer.id);
  expect(scanResponses(recorder.responses.slice(pressed.mark), watched).map(describeFinding)).toEqual([]);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

/** The product's own figures of a calculation record, as `calculations.product_values` holds them. */
const PRODUCT_VALUES = z.object({ totalPrice: z.string().nullable(), pricePerToolCost: z.string().nullable(), toolCostTotal: z.string().nullable() });

test('AC-6 (positive control, STORY-07.02, review QS-07 of AQP-331): a Lead downloads the workbook of a calculated estimate, and the scan finds the figures of the record inside the file', async ({ page, context }, testInfo) => {
  // The control that makes the Engineer's "no file" mean something: the same scan, over the same kind of answer, finds a figure when the figure is there. It fails if the file is empty or was never
  // looked into (a workbook is a zip, so its text is invisible to a scan of the raw bytes until `workbookText` inflates it).
  const { engineer } = await prepare(testInfo);
  await makeCanaryEstimateCalculable(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  await useFreshAddress(context);
  await calculateWithoutThePage(page, engineer, PRODUCTION_URL);
  const watched = await figuresOfTheRecord(engineer.id);

  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await page.context().clearCookies();
  await signIn(page, recorder, lead);
  const file = await withExportTurn(() => callInBrowser(recorder, page, 'GET export (API, Lead)', `/api/v1/estimates/${engineer.id}/export`));

  expect(file.status).toBe(200);
  expect(file.headers['content-type']).toBe(XLSX_MIME);
  expect(file.headers['content-disposition']).toMatch(/^attachment; filename="[A-Za-z0-9._-]+\.xlsx"; filename\*=UTF-8''/);
  // The recorded body is the inflated text of the workbook's parts: the sheet is in it, so the scan read the file and not an empty body.
  expect(file.body ?? '', 'the workbook was inflated and read').toContain('xl/worksheets/sheet1.xml');
  // AQP-518: the file has a second tab of formulas, and the control reads it: its part is in the inflated text, and the two numbers of the material that only its formulas hold (the gravity and the scrap rate,
  // written into the formulas as numbers) are found inside that part, are not in the first, and are found by the scan itself. A scan that read only the first tab would pass the Engineer's refusal for the wrong reason.
  const tabOne = workbookPart(file.body ?? '', 'xl/worksheets/sheet1.xml');
  const tabTwo = workbookPart(file.body ?? '', 'xl/worksheets/sheet2.xml');
  expect(tabTwo, 'the tab of formulas was inflated and read').not.toBeNull();
  for (const [constant, reason] of [[defined(MATERIAL_CANARIES[0]).specificGravity, 'the material gravity'], [defined(MATERIAL_CANARIES[0]).scrapRate, 'the material scrap rate']] as const) {
    expect(tabTwo, `${reason} is written into a formula of the second tab`).toContain(constant);
    expect(tabOne, `${reason} is in no cell of the first tab`).not.toContain(constant);
    expect(scanResponses([file], [{ text: constant, reason }]).length, `the scan finds ${reason} in the file`).toBeGreaterThan(0);
  }
  await recorder.settled();
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  // A cell holds a figure as the number a spreadsheet stores (a double), so a stored figure of more digits than that is in the file as its shortest round-trip form: that form is looked for too.
  const asStored = watched.filter((entry) => /^\d+\.\d+$/.test(entry.text)).map((entry) => ({ text: String(Number(entry.text)), reason: `${entry.reason}, as a cell stores it` }));
  const findings = scanResponses([file], [...watched, ...asStored]);
  expect(findings.length, 'a figure of the record, found inside the file').toBeGreaterThan(0);
  expect(findings.every((finding) => finding.label.includes('GET export (API, Lead)'))).toBe(true);

  // STORY-07.03: the totals are in the file too, and the control sees them. The product's own figures of the record (BL, BN and the total Tool Cost, which the scan above also watches) are read from the
  // inflated sheet at the cells that hold them: BL2 and BN2 in row 2, and the total Tool Cost in the footer, two rows below the one part. A file whose totals were left out would pass the scan of the Engineer's
  // answers for the wrong reason, so the control must fail for it.
  const product = PRODUCT_VALUES.parse(defined((await readCalculatedValues(engineer.id)).calculated[0]));
  const sheetText = file.body ?? '';
  const cellHolds = (address: string, figure: string): boolean => new RegExp(`<c r="${address}"[^>]*><v>${String(Number(figure)).replace('.', '\\.')}</v></c>`).test(sheetText);
  expect(product.totalPrice, 'the record holds a total').not.toBeNull();
  expect(cellHolds('BL2', defined(product.totalPrice)), 'BL2 holds the total of the record').toBe(true);
  // BN2 is empty when there is no Tool Cost (a division by zero), and holds the stored BL / Tool Cost when there is.
  if (product.pricePerToolCost === null) expect(sheetText).not.toMatch(/<c r="BN2"[^>]*><v>/);
  else expect(cellHolds('BN2', product.pricePerToolCost), 'BN2 holds BL per Tool Cost of the record').toBe(true);
  expect(cellHolds('BM4', product.toolCostTotal ?? '0'), 'the footer holds the total Tool Cost of the record').toBe(true);
  expect(sheetText, 'the footer\'s label is in the file').toContain('Total Tool Cost');
});

test('AC-6 (negative control, STORY-05.09): a figure of the calculation planted in the tree\'s answer after the press is found by the same scan', async ({ page, context }, testInfo) => {
  // The figure is known only once the press has been answered, so the plant is armed after it: the tree's answer then carries one figure of the record.
  let planted: string | null = null;
  const plant: Plant = ({ url }, body) => (planted !== null && new URL(url).pathname.endsWith('/tree') ? `${body} ${planted}` : body);
  const { engineer } = await prepare(testInfo);
  await makeCanaryEstimateCalculable(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  const recorder = new ScanRecorder(plant);
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const pressed = await pressCalculate(page, recorder, engineer.id, canaryTaskCodeFor(engineer.id));
  const watched = await figuresOfTheRecord(engineer.id);
  planted = defined(watched[0]).text;
  await callInBrowser(recorder, page, `GET /api/v1/estimates/${engineer.id}/tree (API, planted)`, `/api/v1/estimates/${engineer.id}/tree`);

  const findings = scanResponses(recorder.responses.slice(pressed.mark), watched);
  expect(
    findings.some((finding) => finding.label.includes('/tree (API, planted)') && finding.found === planted),
    'the figure planted in the tree\'s answer',
  ).toBe(true);
  // And the scan before the plant was armed was clean, so the finding is the plant's and not another figure's.
  expect(findings.filter((finding) => !finding.label.includes('(API, planted)')).map(describeFinding)).toEqual([]);
});

test('AC-6 (STORY-05.09): the same estimate calculated under two sets of masters gives identical answers', async ({ page, context }, testInfo) => {
  const { engineer: first } = await prepare(testInfo);
  const second = await createDisposableUser('scan', testInfo);
  await fillCanaryPart(second.id);
  // Two materials of the test's own, with different numbers (the canary materials are shared with other tests and are not touched).
  const cheap = await insertPrivateMaterial({ pricePerKg: '137.37', specificGravity: '7.37', scrapRate: '27.37' });
  const dear = await insertPrivateMaterial({ pricePerKg: '9137.73', specificGravity: '2.73', scrapRate: '93.73' });
  await makeCanaryEstimateCalculable(first.id, cheap, defined(CUSTOMER_CANARIES[0]).id);
  await makeCanaryEstimateCalculable(second.id, dear, defined(CUSTOMER_CANARIES[0]).id);

  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  const bodies: string[] = [];
  for (const person of [first, second]) {
    await context.clearCookies();
    await signIn(page, recorder, person);
    const answer = await callInBrowser(recorder, page, `POST calculate (API, ${person.id})`, `/api/v1/estimates/${person.id}/calculate`, { method: 'POST' });
    expect(answer.status).toBe(200);
    bodies.push(answer.body ?? '');
  }
  expect(bodies[0]).toBe(JSON.stringify(CALCULATE_ANSWER));
  expect(bodies[1]).toBe(bodies[0]);
  expect(await readEstimateState(first.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  expect(await readEstimateState(second.id)).toEqual({ status: 'PREPARED', calculations: 1 });
});

/**
 * STORY-06.02 AC-5, AC-6 (NFR-002; test strategy section 6): the estimate review. The Lead and the Admin are meant to see the calculation's figures, so the scan turns round: on the page of the review
 * (`/estimates/<code>` as a Lead) and on `GET /estimates/{id}/costs` the figures of the record **are** found (the page shows what the record holds), and **no master value, rate name or formula**
 * is (the review has no cost details yet: STORY-06.03). The figures are looked for in the forms a screen prints, whole-rupee roundings included (review SQR-12 of AQP-317). The Engineer's side of the same
 * address is the journey above (the page after Calculate, and `/costs` refused with the fixed 403) and the refusals of AC-5, which iterate the manifest and so call `/costs` as an Engineer.
 */
async function calculatedEstimateOf(
  page: Page,
  context: BrowserContext,
  testInfo: TestInfo,
): Promise<{ readonly id: string; readonly code: string; readonly forbidden: Awaited<ReturnType<typeof prepare>>['forbidden']; readonly engineer: E2eUser }> {
  const { forbidden, engineer } = await prepare(testInfo);
  await makeCanaryEstimateCalculable(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  const code = canaryTaskCodeFor(engineer.id);
  await page.goto('/sign-in');
  await signInThroughThePage(page, engineer.email, E2E_PASSWORD);
  await expect(page).toHaveURL(/\/queue$/);
  await page.goto(`/estimates/${code}`);
  const status = await page.evaluate(async (id) => (await fetch(`/api/v1/estimates/${id}/calculate`, { method: 'POST' })).status, engineer.id);
  expect(status).toBe(200);
  await context.clearCookies();
  return { id: engineer.id, code, forbidden, engineer };
}

test('AC-6 (STORY-06.02): the Lead\'s review page and `/costs` show the figures of the record, and no master value, rate name or formula', async ({ page, context }, testInfo) => {
  await useFreshAddress(context);
  const { id, code, forbidden } = await calculatedEstimateOf(page, context, testInfo);
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  const review = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead review)`, await page.goto(`/estimates/${code}`));
  expect(review.status).toBe(200);
  expect(review.body ?? '').toContain('Total Unit Production Price');
  const costs = await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/costs (API, Lead)`, `/api/v1/estimates/${id}/costs`);
  expect(costs.status).toBe(200);
  expect(JSON.parse(costs.body ?? '{}')).toMatchObject({ state: 'current' });
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  // No master value, rate name or formula, in the page or in the answer.
  expect(sentences(recorder, forbidden)).toEqual([]);
  // The control that the scan looks at something real: the figures of the record are on the page and in the answer, as the Lead is meant to see them.
  const found = scanResponses(recorder.responses, await figuresOfTheRecord(id));
  expect(found.some((finding) => finding.label.includes('(page, Lead review)')), 'a figure of the record is on the Lead\'s review page').toBe(true);
  expect(found.some((finding) => finding.label.includes('(API, Lead)')), 'a figure of the record is in the Lead\'s `/costs` answer').toBe(true);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

/**
 * AQP-516 (CR-02 item 1), QLT-18: the estimates of the cases above have a top-level **Part** (the test-shape compromise of `makeCanaryRootAPart`: a Main Assembly keeps eight fields and is not calculated from). The real shape is a
 * Main Assembly with a Part under it, so this journey runs on it: the Part is filled, the Engineer presses Calculate, and the Engineer's side and the Lead's side are read. The root holds every input as stored data (an older
 * estimate's assembly does) and the Part's figures are the record's.
 */
// The node answer holds `inputs` as a list of `{ fieldId, value }` entries (`partInputsSchema`), one for each value stored in the row's scope.
const NODE_VIEW = z.object({ inputs: z.array(z.object({ fieldId: z.string(), value: z.string() })) }).passthrough();
const COSTS_VIEW = z
  .object({ state: z.string(), nodes: z.array(z.object({ id: z.string(), slNo: z.string(), nodeKind: z.string(), figures: z.unknown().nullable() }).passthrough()) })
  .passthrough();
/** What an assembly row keeps: the eight fields of A1 (Sl No is not an input, so at most seven stored values; eight is the bound the review set). */
const ASSEMBLY_FIELDS = 8;

test('AC-6 (QLT-18, AQP-516): a real Main Assembly with a Part under it, calculated: the Engineer is sent the assembly\'s own fields and no figure, and the Part\'s node and the costs of both are refused', async ({ page, context }, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  const partId = await makeCanaryRealShape(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  const code = canaryTaskCodeFor(engineer.id);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const pressed = await pressCalculate(page, recorder, engineer.id, code);
  expect(await readEstimateState(engineer.id)).toEqual({ status: 'PREPARED', calculations: 1 });

  // The tree holds the assembly and its Part, and both rows are read as the Engineer reads them.
  const tree = await callInBrowser(recorder, page, 'GET tree (API, real shape)', `/api/v1/estimates/${engineer.id}/tree`);
  expect(tree.status).toBe(200);
  expect(z.object({ nodes: z.array(z.object({ id: z.string() }).passthrough()) }).parse(JSON.parse(tree.body ?? '{}')).nodes.map((node) => node.id).sort()).toEqual([engineer.id, partId].sort());
  const assembly = await callInBrowser(recorder, page, 'GET assembly node (API, real shape)', `/api/v1/estimates/${engineer.id}/nodes/${engineer.id}`);
  const part = await callInBrowser(recorder, page, 'GET part node (API, real shape)', `/api/v1/estimates/${engineer.id}/nodes/${partId}`);
  expect(assembly.status).toBe(200);
  expect(part.status).toBe(200);
  const assemblyInputs = NODE_VIEW.parse(JSON.parse(assembly.body ?? '{}')).inputs;
  const partInputs = NODE_VIEW.parse(JSON.parse(part.body ?? '{}')).inputs;
  // The assembly is sent its own fields and no more, though it stores every input; the Part is sent the whole form.
  expect(assemblyInputs.length, 'the assembly is sent at most its eight fields').toBeLessThanOrEqual(ASSEMBLY_FIELDS);
  expect(assemblyInputs.length, 'and fewer values than the Part').toBeLessThan(partInputs.length);
  for (const path of [`/api/v1/estimates/${engineer.id}/form`, `/api/v1/tasks/${engineer.id}`]) {
    expect((await callInBrowser(recorder, page, `GET ${path} (API, real shape)`, path)).status, path).toBe(200);
  }
  // The figures stay with the Lead and the Admin: the estimate's costs and the cost details of the assembly and of the Part are the fixed 403 for the Engineer.
  for (const path of [`/api/v1/estimates/${engineer.id}/costs`, `/api/v1/estimates/${engineer.id}/nodes/${engineer.id}/costs`, `/api/v1/estimates/${engineer.id}/nodes/${partId}/costs`]) {
    const refused = await callInBrowser(recorder, page, `GET ${path} (API, real shape)`, path);
    expect(refused.status, path).toBe(403);
    expect(fixedForbiddenProblem(refused), path).toBeNull();
  }
  const after = await recorder.recordNavigation(`GET /estimates/${code} (page, real shape, after Calculate)`, await page.goto(`/estimates/${code}`));
  expect(after.status).toBe(200);
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  // No figure of the record (the Part's) is in anything the Engineer was sent from the press on, and the assembly has none of its own to send.
  const watched = await figuresOfTheRecord(engineer.id);
  expect(scanResponses(recorder.responses.slice(pressed.mark), watched).map(describeFinding)).toEqual([]);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-6 (QLT-18, AQP-516): a real Main Assembly with a Part under it, calculated: the Lead\'s costs give the Part its figures and the assembly none, and the review shows the Part\'s figures', async ({ page, context }, testInfo) => {
  await useFreshAddress(context);
  const { forbidden, engineer } = await prepare(testInfo);
  const partId = await makeCanaryRealShape(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  const code = canaryTaskCodeFor(engineer.id);
  await page.goto('/sign-in');
  await signInThroughThePage(page, engineer.email, E2E_PASSWORD);
  await expect(page).toHaveURL(/\/queue$/);
  await page.goto(`/estimates/${code}`);
  expect(await page.evaluate(async (id) => (await fetch(`/api/v1/estimates/${id}/calculate`, { method: 'POST' })).status, engineer.id)).toBe(200);
  await context.clearCookies();
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  const costs = await callInBrowser(recorder, page, `GET /api/v1/estimates/${engineer.id}/costs (API, Lead, real shape)`, `/api/v1/estimates/${engineer.id}/costs`);
  expect(costs.status).toBe(200);
  const view = COSTS_VIEW.parse(JSON.parse(costs.body ?? '{}'));
  expect(view.state).toBe('current');
  const assemblyRow = defined(view.nodes.find((node) => node.id === engineer.id));
  const partRow = defined(view.nodes.find((node) => node.id === partId));
  expect([assemblyRow.nodeKind, assemblyRow.slNo]).toEqual(['MAIN_ASSEMBLY', '1']);
  expect([partRow.nodeKind, partRow.slNo]).toEqual(['PART', '1.1']);
  // The assembly row has no figures (a Main Assembly keeps eight fields and is not calculated from); the Part has its own.
  expect(assemblyRow.figures, 'the assembly row has no figures').toBeNull();
  expect(partRow.figures, 'the Part row has figures').not.toBeNull();
  const review = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead review, real shape)`, await page.goto(`/estimates/${code}`));
  expect(review.status).toBe(200);
  expect(review.body ?? '').toContain('Total Unit Production Price');
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  const found = scanResponses(recorder.responses, await figuresOfTheRecord(engineer.id));
  expect(found.some((finding) => finding.label.includes('(page, Lead review, real shape)')), 'a figure of the record is on the Lead\'s review page').toBe(true);
  expect(found.some((finding) => finding.label.includes('(API, Lead, real shape)')), 'a figure of the record is in the Lead\'s costs answer').toBe(true);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-6 (negative control, STORY-06.02): a master value planted in the Lead\'s `/costs` answer is found by the same scan', async ({ page, context }, testInfo) => {
  const customer = defined(canaryMasters.find((sentinel) => sentinel.kind === 'customer-rate')).value;
  const plant: Plant = ({ url }, body) => (new URL(url).pathname.endsWith('/costs') ? `${body} ${customer}` : body);
  await useFreshAddress(context);
  const { id, forbidden } = await calculatedEstimateOf(page, context, testInfo);
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder(plant);
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  await page.goto('/queue');
  await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/costs (API, planted)`, `/api/v1/estimates/${id}/costs`);
  await recorder.settled();

  const findings = scanResponses(recorder.responses, forbidden);
  expect(
    findings.some((finding) => finding.label.includes('/costs (API, planted)') && finding.found === customer),
    'the master value planted in the `/costs` answer',
  ).toBe(true);
});

/**
 * STORY-06.04 AC-7 (NFR-002; test strategy section 6): Recalculate. The Lead's press is meant to answer with the costs view, so the scan turns round once more: after an input of the calculated estimate
 * changes (the figures are cleared), the Lead's `POST /recalculate` **answer** and the review page that follows it hold the figures of the new record and **no master value, rate name or formula**; the
 * same press as the Engineer is the fixed 403, which is not a figure, a state or a count. The cleared page, which the Lead reads between the change and the press, holds no figure at all.
 */
test('AC-7 (STORY-06.04): the cleared page holds no figure, the Lead\'s Recalculate answer and the page after it show the figures of the record and no master value, and an Engineer\'s press is the fixed 403', async ({ page, context }, testInfo) => {
  await useFreshAddress(context);
  const { id, code, forbidden } = await calculatedEstimateOf(page, context, testInfo);
  await saveCanaryQuantity(id, '7');
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  const cleared = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead, cleared)`, await page.goto(`/estimates/${code}`));
  expect(cleared.status).toBe(200);
  expect(cleared.body ?? '').toContain('The total is cleared because an input changed.');
  const clearedCosts = await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/costs (API, Lead, cleared)`, `/api/v1/estimates/${id}/costs`);
  expect(JSON.parse(clearedCosts.body ?? '{}')).toMatchObject({ state: 'out-of-date', totals: null });
  const answer = await callInBrowser(recorder, page, `POST /api/v1/estimates/${id}/recalculate (API, Lead)`, `/api/v1/estimates/${id}/recalculate`, { method: 'POST' });
  expect(answer.status).toBe(200);
  expect(JSON.parse(answer.body ?? '{}')).toMatchObject({ state: 'current', totals: { totalPrice: expect.stringMatching(/^\d+(\.\d+)?$/) } });
  const current = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead, after Recalculate)`, await page.goto(`/estimates/${code}`));
  expect(current.status).toBe(200);
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  const found = scanResponses(recorder.responses, await figuresOfTheRecord(id));
  // The cleared page and the cleared `/costs` hold no figure of the record; the answer of the press and the page after it do.
  expect(found.filter((finding) => finding.label.includes('(cleared)') || finding.label.includes('Lead, cleared')).map((finding) => finding.label), 'a figure on a cleared page or answer').toEqual([]);
  expect(found.some((finding) => finding.label.includes('/recalculate (API, Lead)')), 'a figure of the record is in the Lead\'s Recalculate answer').toBe(true);
  expect(found.some((finding) => finding.label.includes('after Recalculate')), 'a figure of the record is on the page after the press').toBe(true);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

/**
 * STORY-06.06 AC-4, AC-7 (NFR-002; test strategy section 6): the approval journey, on an estate of its own (the canary estate every other scan reads is not approved by the scan, because an approved estimate
 * cannot be calculated again). The Lead reads the review, approves at a price of their own, and the answer and the page after it hold the price and **no master value, rate name or formula**. The Engineer,
 * signed in afterwards, is sent the same address: it says "Approved and locked." and holds **no price and no figure of the record**; `/costs` and `/approve` are the fixed 403 for them.
 */
const APPROVED_PRICE = '48271.37';
/**
 * STORY-06.07 AC-7 (FR-011, NFR-002): the approval is an override, with a reason of the Lead's. The reason is a text no master, rate or customer holds, so a finding of it is the reason itself. The Lead's own
 * answers and page hold it (the controls that show the scan reads something real); the Engineer's pages and answers must not, and the 403s are the fixed body.
 */
const OVERRIDE_REASON = 'Rounded to the nearest hundred for the scan customer quote';
const APPROVED_PRICE_FORMS: ReadonlyArray<{ readonly text: string; readonly reason: string }> = [
  ...[APPROVED_PRICE, '48,271.37', '₹ 48,271.37'].map((text) => ({ text, reason: 'the approved price (BO)' })),
  { text: OVERRIDE_REASON, reason: 'the reason for a different price (FR-103, FR-011)' },
];

test('AC-4, AC-7 (STORY-06.06): the Lead\'s approval and the page after it show the price and no master value, and the Engineer is sent "Approved and locked." with no price and no figure', async ({ page, context }, testInfo) => {
  await useFreshAddress(context);
  const { id, code, forbidden, engineer } = await calculatedEstimateOf(page, context, testInfo);
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  const review = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead, before approval)`, await page.goto(`/estimates/${code}`));
  expect(review.status).toBe(200);
  expect(review.body ?? '').toContain('Approve and lock');
  const costs = await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/costs (API, Lead, before approval)`, `/api/v1/estimates/${id}/costs`);
  const calculationId = z.object({ calculationId: z.string() }).parse(JSON.parse(costs.body ?? '{}')).calculationId;
  const approved = await callInBrowser(recorder, page, `POST /api/v1/estimates/${id}/approve (API, Lead)`, `/api/v1/estimates/${id}/approve`, { method: 'POST', body: { calculationId, price: APPROVED_PRICE, reason: OVERRIDE_REASON } });
  expect(approved.status).toBe(200);
  // The answer is the status, the price and the time: the reason is not in it (STORY-06.07 AC-7).
  expect(JSON.parse(approved.body ?? '{}')).toMatchObject({ status: 'APPROVED', approvedPrice: APPROVED_PRICE });
  expect(approved.body ?? '').not.toContain(OVERRIDE_REASON);
  const after = await recorder.recordNavigation(`GET /estimates/${code} (page, Lead, approved)`, await page.goto(`/estimates/${code}`));
  expect(after.status).toBe(200);
  expect(after.body ?? '').toContain('Approved and locked on');
  expect(after.body ?? '').toContain('₹ 48,271.37');
  expect(after.body ?? '').toContain(`Reason given: ${OVERRIDE_REASON}`);
  const approvedCosts = await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/costs (API, Lead, approved)`, `/api/v1/estimates/${id}/costs`);
  expect(approvedCosts.status).toBe(200);
  expect(JSON.parse(approvedCosts.body ?? '{}')).toMatchObject({ approval: { price: APPROVED_PRICE, isOverride: true, reason: OVERRIDE_REASON } });
  await page.waitForLoadState('networkidle');
  await recorder.settled();
  const leadResponses = recorder.responses.length;

  // The Engineer, on the same address, after the approval.
  await context.clearCookies();
  await signIn(page, recorder, engineer);
  const engineerPage = await recorder.recordNavigation(`GET /estimates/${code} (page, Engineer, approved)`, await page.goto(`/estimates/${code}`));
  expect(engineerPage.status).toBe(200);
  expect(engineerPage.body ?? '').toContain('Approved and locked.');
  for (const path of [`/api/v1/estimates/${id}/form`, `/api/v1/estimates/${id}/tree`, `/api/v1/tasks/${id}`]) {
    expect((await callInBrowser(recorder, page, `GET ${path} (API, Engineer, approved)`, path)).status, path).toBe(200);
  }
  const engineerCosts = await callInBrowser(recorder, page, 'GET costs (API, Engineer, approved)', `/api/v1/estimates/${id}/costs`);
  expect(engineerCosts.status).toBe(403);
  expect(fixedForbiddenProblem(engineerCosts)).toBeNull();
  const engineerApprove = await callInBrowser(recorder, page, 'POST approve (API, Engineer, approved)', `/api/v1/estimates/${id}/approve`, { method: 'POST', body: { calculationId, price: APPROVED_PRICE } });
  expect(engineerApprove.status).toBe(403);
  expect(fixedForbiddenProblem(engineerApprove)).toBeNull();
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  // Nobody was sent a master value, rate name or formula: not the Lead (who sees figures, not workings) and not the Engineer.
  expect(sentences(recorder, forbidden)).toEqual([]);
  const watched = await figuresOfTheRecord(id);
  // The control that the scan looks at something real: the Lead's approval answer and page hold the price.
  const leadFound = scanResponses(recorder.responses.slice(0, leadResponses), APPROVED_PRICE_FORMS);
  expect(leadFound.some((finding) => finding.label.includes('(API, Lead)')), 'the price is in the Lead\'s approval answer').toBe(true);
  expect(leadFound.some((finding) => finding.label.includes('(page, Lead, approved)')), 'the price is on the Lead\'s approved page').toBe(true);
  // The reason is a control too: the Lead's approved page (next to BO) and the Lead's costs answer hold it, so the empty finding below for the Engineer means something.
  expect(leadFound.some((finding) => finding.label.includes('(page, Lead, approved)') && finding.found === OVERRIDE_REASON), 'the reason is on the Lead\'s approved page').toBe(true);
  expect(leadFound.some((finding) => finding.label.includes('costs (API, Lead, approved)') && finding.found === OVERRIDE_REASON), 'the reason is in the Lead\'s costs answer').toBe(true);
  // The Engineer is sent no price, no reason and no figure of the record, in anything that came after the sign-in.
  const engineerResponses = recorder.responses.slice(leadResponses);
  expect(scanResponses(engineerResponses, APPROVED_PRICE_FORMS).map(describeFinding)).toEqual([]);
  expect(scanResponses(engineerResponses, watched).map(describeFinding)).toEqual([]);
  // The second sign-in of this journey (the Engineer's) is made after the recorder was marked signed in, and the sign-in route of the library sets no cache header; every other answer is checked.
  expect(cacheControlProblems(recorder.responses.filter((response) => !response.label.startsWith('POST /api/auth/callback/credentials')), isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-7 (negative control, STORY-06.04): a master value planted in the Lead\'s `/recalculate` answer is found by the same scan', async ({ page, context }, testInfo) => {
  const customer = defined(canaryMasters.find((sentinel) => sentinel.kind === 'customer-rate')).value;
  const plant: Plant = ({ url }, body) => (new URL(url).pathname.endsWith('/recalculate') ? `${body} ${customer}` : body);
  await useFreshAddress(context);
  const { id, forbidden } = await calculatedEstimateOf(page, context, testInfo);
  await saveCanaryQuantity(id, '7');
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder(plant);
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  await page.goto('/queue');
  await callInBrowser(recorder, page, `POST /api/v1/estimates/${id}/recalculate (API, planted)`, `/api/v1/estimates/${id}/recalculate`, { method: 'POST' });
  await recorder.settled();

  const findings = scanResponses(recorder.responses, forbidden);
  expect(
    findings.some((finding) => finding.label.includes('/recalculate (API, planted)') && finding.found === customer),
    'the master value planted in the `/recalculate` answer',
  ).toBe(true);
});

/**
 * STORY-06.03 AC-6 and AC-8 (NFR-002; test strategy section 6): the cost details of a row, SCR-07, for the Lead. This screen is meant to show formulas, rate names and the values of the row's own
 * material and rates, so the scan turns round once more: on `/estimates/<code>/costs/1` and on `GET /nodes/{nodeId}/costs` those are **found** (the control that the scan looks at something real),
 * and a master the row did not use (the second canary material) is **not**. The Engineer's side of the same addresses is the Calculate journey above and the refusals of AC-5, which iterate the manifest.
 */
test('AC-8 (STORY-06.03): the Lead\'s cost details page and answer show the working of the row, its own material and the formulas, and nothing of a material the row did not use', async ({ page, context }, testInfo) => {
  await useFreshAddress(context);
  const { id, code } = await calculatedEstimateOf(page, context, testInfo);
  const lead = await createDisposableUser('scan', testInfo, 'LEAD');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await signIn(page, recorder, lead);

  const details = await recorder.recordNavigation(`GET /estimates/${code}/costs/1 (page, Lead cost details)`, await page.goto(`/estimates/${code}/costs/1`));
  expect(details.status).toBe(200);
  const answer = await callInBrowser(recorder, page, `GET /api/v1/estimates/${id}/nodes/${id}/costs (API, Lead)`, `/api/v1/estimates/${id}/nodes/${id}/costs`);
  expect(answer.status).toBe(200);
  expect(JSON.parse(answer.body ?? '{}')).toMatchObject({ state: 'current' });
  await page.waitForLoadState('networkidle');
  await recorder.settled();
  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);

  // The control that the scan looks at something real: the formulas and the row's own material are on the page and in the answer, as the Lead is meant to see them.
  const used = defined(MATERIAL_CANARIES[0]);
  for (const text of [details.body ?? '', answer.body ?? '']) {
    expect(text).toContain('Material-Scrap-Rate');
    expect(text).toContain(used.pricePerKg);
    expect(text).toContain(used.scrapRate);
  }
  expect((await figuresOfTheRecord(id)).length).toBeGreaterThan(0);
  expect(scanResponses(recorder.responses, await figuresOfTheRecord(id)).some((finding) => finding.label.includes('(page, Lead cost details)')), 'a figure of the record is on the cost details page').toBe(true);
  // And nothing of the material that the row did not use, nor of the Exchange Rate Master's other rows: the answer holds the row's own operands and no master record.
  const unused = defined(MATERIAL_CANARIES[1]);
  for (const text of [details.body ?? '', answer.body ?? '']) {
    for (const value of [unused.pricePerKg, unused.specificGravity, unused.scrapRate, unused.materialInDrawing]) expect(text).not.toContain(value);
    expect(text).not.toContain('masterSnapshot');
  }
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

/**
 * STORY-05.12 AC-7 (NFR-002; test strategy section 6, "The warning path"): the quantity-warning journey. The Engineer's estimate has a 0 in QTY per Assy, so the first press is the 409
 * `CALCULATE_ACK_REQUIRED` and the dialog names the row, and "Calculate anyway" is the one answer `{status, message}`. "That row will cost 0" is expected and is not a leak: the 0 is the typed value.
 * Every Restricted value and every figure of the record the acknowledged press wrote is looked for in all that the Engineer was sent from the first press on, the 409 body and the dialog's page
 * included. The 409 has one strict set of keys, and asking the same estimate under two sets of masters gives the same body, apart from the request ID.
 */
const ACK_BODY_KEYS = ['code', 'inputsRevision', 'requestId', 'status', 'title', 'type', 'warnings'];
const ACK_WARNING_KEYS = ['code', 'fieldId', 'label', 'message', 'nodeId', 'slNo'];
const isCalculateAnswer = (estimateId: string) => (response: { request(): { method(): string }; url(): string }): boolean =>
  response.request().method() === 'POST' && response.url().endsWith(`/api/v1/estimates/${estimateId}/calculate`);

test('AC-7 (STORY-05.12): the quantity-warning journey sends an Engineer no Restricted value and no figure, the 409 is the strict body, and "Calculate anyway" is answered with exactly {status, message}', async ({ page, context }, testInfo) => {
  const { forbidden, engineer } = await prepare(testInfo);
  await makeCanaryEstimateCalculable(engineer.id, defined(MATERIAL_CANARIES[0]).id, defined(CUSTOMER_CANARIES[0]).id);
  await setCanaryQuantity(engineer.id, '0');
  const code = canaryTaskCodeFor(engineer.id);
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const before = await recorder.recordNavigation(`GET /estimates/${code} (page, before Calculate)`, await page.goto(`/estimates/${code}`));
  expect(before.status).toBe(200);
  await waitUntilHydrated(page, '#calculate-button', 'onClick');
  const mark = recorder.responses.length;

  // The first press: the 409, one strict body, and nothing written.
  const asked = page.waitForResponse(isCalculateAnswer(engineer.id));
  await page.locator('#calculate-button').click();
  const refusal = await asked;
  expect(refusal.status()).toBe(409);
  const body = z.record(z.string(), z.unknown()).parse(await refusal.json());
  expect(Object.keys(body).sort()).toEqual(ACK_BODY_KEYS);
  expect(body).toMatchObject({ type: 'about:blank', status: 409, code: 'CALCULATE_ACK_REQUIRED', warnings: [{ code: 'QTY_ZERO', slNo: '1' }] });
  expect(Object.keys(z.array(z.record(z.string(), z.unknown())).parse(body['warnings'])[0] ?? {}).sort()).toEqual(ACK_WARNING_KEYS);
  expect(await readEstimateState(engineer.id)).toEqual({ status: 'DRAFT', calculations: 0 });
  const dialog = page.getByRole('alertdialog', { name: 'Check the quantity on 1 row' });
  await expect(dialog).toBeVisible();

  // "Calculate anyway": the one answer, and a record that holds the row and an entry that names the person.
  const answered = page.waitForResponse(isCalculateAnswer(engineer.id));
  await dialog.getByRole('button', { name: 'Calculate anyway' }).click();
  const response = await answered;
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(CALCULATE_ANSWER);
  await expect(page.locator('#calculate-button')).toHaveText('Prepared');
  await page.waitForLoadState('networkidle');
  await recorder.settled();

  const after = await recorder.recordNavigation(`GET /estimates/${code} (page, after Calculate anyway)`, await page.goto(`/estimates/${code}`));
  expect(after.status).toBe(200);
  expect(await readEstimateState(engineer.id)).toEqual({ status: 'PREPARED', calculations: 1 });
  const record = await readWarningRecord(engineer.id);
  expect(record.warnings).toHaveLength(1);
  expect(record.audit).toEqual([{ event: 'calculation.warning_acknowledged', actorId: engineer.id }]);
  // After an acknowledged Calculate no Engineer response holds the warnings of the record.
  expect(JSON.stringify(after.body ?? '')).not.toContain('QTY_ZERO');

  expect(recorder.unreadable, 'responses the scan could not read').toEqual([]);
  expect(sentences(recorder, forbidden)).toEqual([]);
  const watched = await figuresOfTheRecord(engineer.id);
  expect(scanResponses(recorder.responses.slice(mark), watched).map(describeFinding)).toEqual([]);
  expect(cacheControlProblems(recorder.responses, isExempt)).toEqual([]);
  await expectCanaryRatesStillStored();
});

test('AC-7 (STORY-05.12): the same estimate asked twice under two sets of masters gives the same 409 body, apart from the request ID, and writes nothing', async ({ page, context }, testInfo) => {
  const { engineer } = await prepare(testInfo);
  // A material of the test's own, changed between the two questions (the canary materials are shared with other tests and are not touched).
  const material = await insertPrivateMaterial({ pricePerKg: '137.37', specificGravity: '7.37', scrapRate: '27.37' });
  await makeCanaryEstimateCalculable(engineer.id, material, defined(CUSTOMER_CANARIES[0]).id);
  await setCanaryQuantity(engineer.id, '0');
  const recorder = new ScanRecorder();
  await recorder.attach(context);
  await useFreshAddress(context);
  await signIn(page, recorder, engineer);

  const ask = (label: string) => callInBrowser(recorder, page, `POST calculate (API, ${label})`, `/api/v1/estimates/${engineer.id}/calculate`, { method: 'POST' });
  const first = await ask('cheap material');
  await changePrivateMaterial(material, { pricePerKg: '9137.73', specificGravity: '2.73', scrapRate: '93.73' });
  const second = await ask('dear material');
  expect([first.status, second.status]).toEqual([409, 409]);
  expect(JSON.parse(first.body ?? '{}')).toMatchObject({ code: 'CALCULATE_ACK_REQUIRED' });
  expect(maskRequestId(second.body ?? '')).toBe(maskRequestId(first.body ?? ''));
  expect(await readEstimateState(engineer.id)).toEqual({ status: 'DRAFT', calculations: 0 });
});

test('AC-4: the test-only route that leaks one sentinel is absent from the production build, even when the sentinel is supplied', async ({ request }) => {
  const answer = await request.get('/api/test-only/leak');
  expect(answer.status()).toBe(404);
  expect(await answer.text()).toBe('');
  expect(JSON.stringify(answer.headersArray())).not.toContain(NEGATIVE_CONTROL_SENTINEL);
});
