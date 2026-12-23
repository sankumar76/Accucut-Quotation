import { expect, type APIRequestContext, type Browser, type Locator, type Page } from '@playwright/test';

import type { PartItem } from '../../../src/lib/estimates/tree-client';

import { useFreshAddress as freshAddressFor, type E2eUser } from './auth';
import { signInAs } from './calculated-estimate';
import { DEVELOPMENT_URL } from './servers';

/**
 * The Lead's and the Admin's parts tree on SCR-06 (DEF-131 stage 2T; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7, checks ED-18 to ED-37). The tree is the `nav` named "Parts tree", as on SCR-05, and a row is its
 * link, whose number is the text marked `data-sl-no`. The toolbar of a row is in view on the hovered row (a mouse), on the open row (a finger) and on a row that holds the keyboard focus, so a case chooses the row first,
 * as a person does. The words are the ruling's, written out here and not imported. Every name is invented.
 */

const escaped = (slNo: string): string => slNo.replaceAll('.', '\\.');

export const reviewTree = (page: Page): Locator => page.getByRole('navigation', { name: 'Parts tree' });
export const reviewRow = (page: Page, slNo: string): Locator =>
  reviewTree(page)
    .getByRole('link')
    .filter({ has: page.locator('[data-sl-no]', { hasText: new RegExp(`^${escaped(slNo)}$`) }) });
/** A button of one row: its name starts with the words and the number of its row ("Add under 1 ", "Delete 1.1 ", "Move 1.1 "). */
export const reviewButton = (page: Page, words: string, slNo: string): Locator => reviewTree(page).getByRole('button', { name: new RegExp(`^${words} ${escaped(slNo)} `) });
export const addMainAssemblyButton = (page: Page): Locator => page.getByRole('button', { name: 'Add main assembly' });
export const slNumbersOf = (page: Page): Promise<string[]> => reviewTree(page).locator('[data-sl-no]').allTextContents();

/** The tree card (the head, the rows and the foot), in the page at 768 px and wider and in the drawer below 768 px. Absent from the page while the phone's drawer is closed. */
export const reviewCard = (page: Page): Locator => page.locator('[data-review-tree]');

/** The tablet's button that shows and hides the panel (LT-6): it controls the panel and keeps its state as the person left it. */
export const tabletToggle = (page: Page): Locator => page.locator('button[aria-controls="parts-tree-panel"]');

/** The phone's "Parts tree" button, which names the open row and opens the drawer (LT-6). */
export const phoneButton = (page: Page): Locator => page.getByRole('button', { name: /^Parts tree/ });

/** True below 768 px (the tree is a drawer), and from 768 to 1023 px (it is a panel that a button shows and hides). */
export const isPhoneWidth = (page: Page): boolean => (page.viewportSize()?.width ?? 1_366) < 768;
export const isTabletWidth = (page: Page): boolean => {
  const width = page.viewportSize()?.width ?? 1_366;
  return width >= 768 && width < 1024;
};

/**
 * Waits until the column's code has taken the place of the first paint's stand-in for the "Parts tree" button (DEF-176: the stand-in does nothing when pressed). From 1024 px there is no such button, and nothing to wait for.
 */
export async function columnReady(page: Page): Promise<void> {
  if ((page.viewportSize()?.width ?? 1_366) < 1024) await expect(page.locator('[data-tree-stand-in]')).toHaveCount(0);
}

/**
 * The tree where the width puts it (DEF-174 slice 3b, UX spec 0.41 LT-6): below 768 px the "Parts tree" button opens it as a drawer, from 768 to 1023 px the same button shows and hides the panel, from 1024 px it is always there. Opens it when it
 * is closed, once the column's code has arrived.
 */
export async function openTreePanel(page: Page): Promise<void> {
  await columnReady(page);
  if (isPhoneWidth(page)) {
    // A drawer that has been told to close stays in the page for its animation: it is waited for, or it would be taken for an open one and be gone under the next click.
    if ((await page.locator('[role="dialog"][data-state="closed"]').count()) > 0) await expect(page.locator('[role="dialog"][data-state="closed"]')).toHaveCount(0);
    if (!(await reviewTree(page).isVisible())) await phoneButton(page).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  } else if (isTabletWidth(page)) {
    // The tablet's button keeps its state as the person left it (LT-6): it is pressed only when the panel is closed.
    if ((await tabletToggle(page).getAttribute('aria-expanded')) === 'false') await tabletToggle(page).click();
  }
  await expect(reviewTree(page)).toBeVisible();
}

/**
 * Closes the tree again where it is closable: the drawer below 768 px (the close button of its dialog) and the panel from 768 to 1023 px (the button). From 1024 px it stays. The drawer and the panel are both closed by pressing a row, so
 * this is for a case that wants the form alone.
 */
export async function closeTreePanel(page: Page): Promise<void> {
  if (isPhoneWidth(page)) {
    if (await page.getByRole('dialog').isVisible()) await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  } else if (isTabletWidth(page)) {
    if ((await tabletToggle(page).getAttribute('aria-expanded')) === 'true') await tabletToggle(page).click();
    await expect(tabletToggle(page)).toHaveAttribute('aria-expanded', 'false');
  }
}

/**
 * Chooses a row by a press on its link (a mouse hovers it first, which brings its toolbar into view). Below 1024 px a press on a row closes the drawer or the panel and the open row's title takes the focus (ruling 4.7, ED-34, LT-6):
 * the tree is opened again, so the case can reach the row's toolbar and read the tree.
 */
export async function chooseRow(page: Page, slNo: string): Promise<void> {
  await openTreePanel(page);
  const width = page.viewportSize()?.width ?? 1_366;
  await reviewRow(page, slNo).click();
  if (width < 768) await expect(page.getByRole('dialog')).toHaveCount(0);
  else if (width < 1024) await expect(tabletToggle(page)).toHaveAttribute('aria-expanded', 'false');
  if (width < 1024) await openTreePanel(page);
}

/**
 * ED-18, ED-33: once the island has read the tree, every row has the move handle and "-" (and "+" unless it is a Fastener) in its toolbar slot and "Add main assembly" is in the foot. The resize handle and the "Tree width" button
 * are the Engineer's own from 1024 px (LT-6, `estimate-review-tree-area.spec.ts`). The toolbar is clipped when not in view, but always in the page and the tab order. Below 768 px the drawer is opened to look, and left open.
 */
export async function expectTreeControls(page: Page): Promise<void> {
  await openTreePanel(page);
  await expect(addMainAssemblyButton(page)).toBeVisible();
  const rows = reviewTree(page).locator('[data-part-row]');
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const slot = rows.nth(index).locator('[data-row-toolbar]').first();
    await expect(slot.getByRole('button', { name: /^Move / })).toHaveCount(1);
    await expect(slot.getByRole('button', { name: /^Delete / })).toHaveCount(1);
  }
}

/** The number of times the page was asked for again by the router (`?_rsc=`), from now on. */
export function countPageReads(page: Page): () => number {
  let reads = 0;
  page.on('request', (request) => {
    if (request.method() === 'GET' && request.url().includes('_rsc=')) reads += 1;
  });
  return () => reads;
}

/** The number of times the form asked the server for a part's values (`GET /api/v1/estimates/<id>/nodes/<part>`), from now on. A row opened by the router's own navigation takes them from that navigation's page (DL-496 (4)). */
export function countPartReads(page: Page): () => number {
  let reads = 0;
  page.on('request', (request) => {
    if (request.method() === 'GET' && /\/api\/v1\/estimates\/[^/]+\/nodes\/[^/?]+$/.test(new URL(request.url()).pathname)) reads += 1;
  });
  return () => reads;
}

export const CLEARED_STATUS = 'The parts changed. Every calculated figure is cleared. Press Recalculate to see them again.';

/**
 * The Engineer's own window onto the same estimate (a context of its own, the same person, no new one): signs in through the two calls the sign-in page makes and gives the page's request context, which reads and
 * writes as the Engineer does. The caller closes it.
 */
export async function openEngineerWindow(browser: Browser, owner: E2eUser): Promise<{ readonly api: APIRequestContext; readonly close: () => Promise<void> }> {
  const window = await browser.newContext({ baseURL: DEVELOPMENT_URL });
  await freshAddressFor(window);
  const windowPage = await window.newPage();
  await signInAs(windowPage, owner);
  return { api: windowPage.request, close: () => window.close() };
}

/** The tree as the server holds it, read through a request context. */
export async function readTreeThrough(api: APIRequestContext, estimateId: string): Promise<ReadonlyArray<PartItem>> {
  const response = await api.get(`/api/v1/estimates/${estimateId}/tree`);
  expect(response.status()).toBe(200);
  return ((await response.json()) as { nodes: ReadonlyArray<PartItem> }).nodes;
}

/** Below 768 px: closes the drawer (Escape), so the form and the page behind it can be read, as a person does after choosing a row. Does nothing at another width. */
export async function closeDrawer(page: Page): Promise<void> {
  if (!isPhoneWidth(page)) return;
  if (await page.getByRole('dialog').isVisible()) await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** After a row was chosen: below 768 px the drawer is closed, from 768 to 1023 px the panel is closed (its button says so), from 1024 px the card stays (LT-6): the form is in view and the tree is out of the way where it can be. */
export async function expectTreeFolded(page: Page): Promise<void> {
  if (isPhoneWidth(page)) await expect(page.getByRole('dialog')).toHaveCount(0);
  else if (isTabletWidth(page)) {
    await expect(tabletToggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(reviewCard(page)).toHaveCount(0);
  } else await expect(reviewCard(page)).toBeVisible();
}
