import { expect, type APIRequestContext, type Locator, type Page, type TestInfo } from '@playwright/test';

import { CUSTOMER_CANARIES } from '../../support/customer-canary';
import { defined } from '../../support/defined';

import { connectToTestDatabase, createDisposableUser, E2E_ENGINEER, ensureCanaryCustomers, insertPrivateMaterial, makeEstimateCalculable, type E2eUser } from './auth';
import { signInAs } from './calculated-estimate';
import { control, fieldIdOf, isPhone, showTree, tree, waitForForm } from './part-form';
import { NOT_APPLICABLE_MATERIAL_ID } from '../../../src/lib/masters/system-entries';
import { openTreePanel, reviewTree } from './review-tree';
import { DEVELOPMENT_URL } from './servers';

/**
 * What the deep-row specs share (AQP-650, DEF-223, DEF-225, DEF-227; UX ruling `scr06-tree-look-2026-12-16.md` Amendment 5, A5.8, A5.17 to A5.21): one estimate with rows at four levels, the readings of its rows, and the
 * values of the ruling as tables. This file has no tests and its name does not end in `.spec.ts`. Every name, cost and path is invented.
 *
 * The tree (the Sl. No is the row's place): `1` a Main Assembly, `1.1` and `1.1.1` Sub-Assemblies (counts and no figure), `1.1.1.1` to `1.1.1.3` Parts at level 4 and `1.1.1.4` a Sub-Assembly at level 4, `1.1.2` to `1.1.4`
 * Parts at level 3, and `1.1.5` a Part at level 3 whose figure is the smallest (three digits and a point). The Parts carry a figure of ten digits, nine digits and a short one (by the Machining Cost typed into each), and two of them each a 13-character and a 28-character name.
 */

const HEADERS = { origin: DEVELOPMENT_URL, 'content-type': 'application/json' };
const CUSTOMER = defined(CUSTOMER_CANARIES[0]);
const FUTURE = '2099-12-31T10:00';

export const SHORT_NAME = 'Invented text';
export const LONG_NAME = 'Invented text for a deep row';

/** The rows of the fixture by what they show. */
export const ROWS = {
  level1: '1',
  level2: '1.1',
  level3Assembly: '1.1.1',
  /** `tiny` is the row of the smallest figure (A5.24 section 5): a Part at level 3 whose figure is three digits and a point, so it fits beside the count in every look. */
  level3: { ten: '1.1.2', usual: '1.1.3', short: '1.1.4', tiny: '1.1.5' },
  level4: { ten: '1.1.1.1', usual: '1.1.1.2', short: '1.1.1.3' },
  level4Assembly: '1.1.1.4',
  /** The 13-character and the 28-character name sit on these rows (the second and the third Part of each level). */
  names: { '1.1.3': SHORT_NAME, '1.1.4': LONG_NAME, '1.1.1.2': SHORT_NAME, '1.1.1.3': LONG_NAME },
} as const;

/** Machining Cost (AP) of each Part: with the seeded rates at 0 and a cheap material the row's figure is this times the count of 12.5 plus a few thousand rupees, so about 3,00,0x,xxx.xx (ten digits), 30,0x,xxx.xx (nine) and a short one. */
const COSTS: Readonly<Record<string, string>> = { '1.1.2': '2400000.00', '1.1.3': '240000.00', '1.1.4': '49.00', '1.1.1.1': '2400000.00', '1.1.1.2': '240000.00', '1.1.1.3': '49.00' };

export interface DeepEstimateOptions {
  /** Adds a complete Part at level 5 (`LEVEL_FIVE_ROW`, named with the short name) before the estimate is made calculable, so it can be calculated (the Lead's wrapped-row cases, A5.29). */
  readonly levelFive?: boolean;
}

export interface DeepEstimate {
  readonly code: string;
  readonly estimateId: string;
  readonly lead: E2eUser & { readonly id: string };
}

async function addRow(api: APIRequestContext, estimateId: string, parentId: string | null, nodeKind: 'MAIN_ASSEMBLY' | 'SUB_ASSEMBLY' | 'PART'): Promise<string> {
  const added = await api.post(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes`, { headers: HEADERS, data: { parentId, nodeKind } });
  expect(added.status(), `a ${nodeKind} is added`).toBe(201);
  return defined(((await added.json()) as { nodeId: string | null }).nodeId);
}

async function typeInput(api: APIRequestContext, estimateId: string, slNo: string, letter: string, value: string): Promise<void> {
  const read = await api.get(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/tree`);
  expect(read.status()).toBe(200);
  const row = defined(((await read.json()) as { nodes: ReadonlyArray<{ id: string; slNo: string; revision: number }> }).nodes.find((candidate) => candidate.slNo === slNo));
  const saved = await api.patch(`${DEVELOPMENT_URL}/api/v1/estimates/${estimateId}/nodes/${row.id}/inputs`, { headers: HEADERS, data: { revision: row.revision, values: { [fieldIdOf(letter)]: value } } });
  expect(saved.status(), `column ${letter} of ${slNo} is saved`).toBe(200);
}

/** The ID of a person of the set-up project by e-mail, for the key of the stored tree width. */
export async function userIdOf(email: string): Promise<string> {
  const client = await connectToTestDatabase();
  try {
    const { rows } = await client.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
    return defined(rows[0]).id;
  } finally {
    await client.end();
  }
}

/**
 * The fixture, as a Draft: a task for the E2E Engineer made by a Lead of the case's own, the eleven rows, every input Calculate needs, the two names and the Machining Costs typed through the Lead's requests. Nothing is
 * calculated yet, so the Lead's tree shows dashes and the Engineer's tree is the Draft of SCR-05. The Lead is signed in at the end.
 */
export async function deepEstimate(page: Page, testInfo: TestInfo, options: DeepEstimateOptions = {}): Promise<DeepEstimate> {
  await ensureCanaryCustomers();
  const lead = await createDisposableUser('axe', testInfo, 'LEAD');
  await signInAs(page, lead);
  const context = (await (await page.request.get(`${DEVELOPMENT_URL}/api/v1/options/assign-context`)).json()) as { engineers: ReadonlyArray<{ id: string; name: string }> };
  const engineer = defined(context.engineers.find((candidate) => candidate.name === E2E_ENGINEER.name));
  const created = await page.request.post(`${DEVELOPMENT_URL}/api/v1/tasks`, {
    headers: HEADERS,
    data: { engineerId: engineer.id, customerId: CUSTOMER.id, folderPath: `\\\\e2e-server\\e2e-share\\RFQ-deep-${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`, deadline: FUTURE, title: 'Invented deep tree', subject: 'Invented subject' },
  });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { code: string; estimate: { id: string } };
  const estimateId = task.estimate.id;
  const api = page.request;
  const main = await addRow(api, estimateId, null, 'MAIN_ASSEMBLY');
  const level2 = await addRow(api, estimateId, main, 'SUB_ASSEMBLY');
  const level3 = await addRow(api, estimateId, level2, 'SUB_ASSEMBLY');
  for (let index = 0; index < 3; index += 1) await addRow(api, estimateId, level3, 'PART');
  const level4Assembly = await addRow(api, estimateId, level3, 'SUB_ASSEMBLY');
  // AQP-653 (F-2, A5.29): a Part at level 5 (1.1.1.4.1) that is as complete as the others, so a calculated estimate has a plain level 5 row with its cost-details line.
  if (options.levelFive === true) await addRow(api, estimateId, level4Assembly, 'PART');
  for (let index = 0; index < 4; index += 1) await addRow(api, estimateId, level2, 'PART');
  // A cheap material of the case's own (as estimate-review-tree.spec.ts does for its figures): the canary Material Alpha costs about 13.5 lakh a piece, which for a count of 12.5 is a figure of eight digits before the point whatever Machining Cost is typed (CI run 50072053833: the figure of 1.1.1.2 was ten digits, not nine).
  await makeEstimateCalculable(estimateId, await insertPrivateMaterial({ pricePerKg: '137.37', specificGravity: '7.37', scrapRate: '27.37' }));
  for (const [slNo, name] of Object.entries(ROWS.names)) await typeInput(api, estimateId, slNo, 'D', name);
  for (const [slNo, cost] of Object.entries(COSTS)) await typeInput(api, estimateId, slNo, 'AP', cost);
  // The row of the smallest figure (A5.24 section 5, DL-826 (3)): three digits and a point, 28 px at 14 px (the ruling's 4.80). A Part's figure is (Material Cost AK + Total Process Cost AY + Fasteners AZ) times the count H (seed-config.ts: BA = AK + AY + AZ, BB = BA * H, the overhead rates are 0).
  // CI run 50096609212 read 2,75,589.38 for a row with the Not applicable material, Plating Cost 0 and Machining Cost 0.40: 22,047.15 a piece, 22,046.75 of it from the process costs that the invented inputs of 12.50 drive (cutting time, bends, welds, drilling, tapping and CSK, each times a rate; the other rows read 22,402.96 a piece over their Machining Cost, the same 22,046.75 plus 343.71 of the cheap material and 12.50 of Plating Cost).
  // So this row has the hidden Not applicable material (no Material Cost), and 0 in each input that a rate multiplies (P cutting time, R bends, V welds, W, X and Y holes, N part weight), no Plating Cost, and a Machining Cost of 0.40 on the count of 12.5: 5.00.
  const tiny = ROWS.level3.tiny;
  await typeInput(api, estimateId, tiny, 'E', NOT_APPLICABLE_MATERIAL_ID);
  for (const letter of ['P', 'R', 'V', 'W', 'X', 'Y', 'N', 'AU']) await typeInput(api, estimateId, tiny, letter, '0.00');
  await typeInput(api, estimateId, tiny, 'AP', '0.40');
  if (options.levelFive === true) await typeInput(api, estimateId, LEVEL_FIVE_ROW, 'D', SHORT_NAME);
  return { code: task.code, estimateId, lead };
}

/** The set-up Engineer presses Calculate (the request the button sends); the estimate is Prepared and the Lead is signed in again. */
export async function calculateDeepEstimate(page: Page, estimate: DeepEstimate): Promise<void> {
  await signInAs(page, E2E_ENGINEER);
  const calculated = await page.request.post(`${DEVELOPMENT_URL}/api/v1/estimates/${estimate.estimateId}/calculate`, { headers: HEADERS });
  expect(calculated.status(), "the Engineer's Calculate").toBe(200);
  await signInAs(page, estimate.lead);
}

/** One row of a tree as it is drawn. Lengths are in CSS pixels. */
export interface RowReading {
  readonly slNo: string;
  /** 1 for a Main Assembly, 2 for a row under it, and so on. */
  readonly level: number;
  /** The row's own item (`li`) left edge: the staircase. */
  readonly itemLeft: number;
  readonly linkLeft: number;
  readonly linkHeight: number;
  /** The name: its box, its font, the lines it takes, and the lines as text (a break inside a word is a break between two letters of one word). */
  readonly name: { readonly width: number; /** The width of the name's text column: its box less its own left and right padding (A5.26 gives the Engineer's name a 26 px right padding for the status icon, so the box alone is no longer the column). */ readonly column: number; /** The name's computed `padding-right`: the status icon's room (A5.26 gives the Engineer's name 26 px; A5.29 gives the Lead's row 0 until it wraps, then 26 or 50 px). */ readonly paddingRight: number; readonly fontSize: number; readonly lineHeight: number; readonly lines: ReadonlyArray<string>; /** The name as the page has it (the text a person can read, single-spaced), for the word-split check. */ readonly text: string };
  readonly figure: { readonly text: string; readonly width: number; readonly left: number; readonly right: number; readonly fontSize: number; readonly lineHeight: number } | null;
  /** Sub-line 1 (`data-tree-fig`): its left edge and its height, and the count in it. */
  readonly line1: { readonly left: number; readonly right: number; readonly height: number } | null;
  readonly count: { readonly left: number; readonly right: number; readonly lines: number } | null;
  readonly markRight: number | null;
  readonly rowRight: number;
  /** The toolbar's box (`data-row-actions`), when the row has one in view. */
  readonly toolbar: { readonly left: number; readonly right: number } | null;
  /** The height of the row's own box (its first `div`: the link, the sub-lines and the toolbar slot). */
  readonly rowHeight: number;
  readonly hasCostLink: boolean;
  /** The height of the cost-details line (`data-tree-cost-link`), null when the row has none: 24 px a line with a mouse from 1024 px, and a deep row's narrow room can wrap its words onto a second line (48 px). */
  readonly costLinkHeight: number | null;
  readonly selected: boolean;
  /** What the row's height is made of, for a failure message: the heights of the row's own box's children and of the item's other children (not the nested list), by name. */
  readonly parts: string;
}

/** Reads every row of the tree `nav` in one step. */
export function readRows(nav: Locator): Promise<RowReading[]> {
  return nav.evaluate((root) => {
    const boxOf = (element: Element | null | undefined): DOMRect | null => (element === null || element === undefined ? null : element.getBoundingClientRect());
    /** The lines a text takes, as the text of each line: a letter belongs to the line its box is on. */
    const linesOf = (element: Element): string[] => {
      const lines: Array<{ top: number; text: string }> = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (node.parentElement?.closest('.sr-only') !== null) continue;
        const text = node.textContent ?? '';
        const range = document.createRange();
        for (let index = 0; index < text.length; index += 1) {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const rect = range.getClientRects()[0];
          if (rect === undefined || (rect.width === 0 && text.charAt(index).trim() === '')) continue;
          const top = Math.round(rect.top);
          const last = lines[lines.length - 1];
          if (last !== undefined && Math.abs(last.top - top) <= 3) last.text += text.charAt(index);
          else lines.push({ top, text: text.charAt(index) });
        }
      }
      return lines.map((line) => line.text.trim()).filter((line) => line !== '');
    };
    /** The text a person can read in an element: every text node but the screen-reader-only ones, with its white space collapsed. */
    const readableText = (element: Element): string => {
      let text = '';
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (node.parentElement?.closest('.sr-only') === null) text += node.textContent ?? '';
      }
      return text.replace(/\s+/g, ' ').trim();
    };
    const items = Array.from(root.querySelectorAll('li[data-part-row]'));
    return items.map((item) => {
      const box = item.querySelector(':scope > div') ?? item;
      const number = box.querySelector('[data-sl-no]');
      const link = number?.parentElement ?? null;
      const nameElement = number?.nextElementSibling ?? null;
      const nameStyle = nameElement === null ? null : getComputedStyle(nameElement);
      const figureElement = box.querySelector('[data-tree-figure]');
      const figureBox = boxOf(figureElement);
      const figureStyle = figureElement === null ? null : getComputedStyle(figureElement);
      const lineElement = box.querySelector('[data-tree-fig]');
      const lineBox = boxOf(lineElement);
      const countElement = lineElement === null ? null : Array.from(lineElement.children).find((child) => child !== figureElement && /nos/.test(child.textContent ?? '')) ?? null;
      const countBox = boxOf(countElement);
      const toolbar = boxOf(box.querySelector('[data-row-actions] > div'));
      let depth = 0;
      for (let up: Element | null = item; up !== null; up = up.parentElement?.closest('li[data-part-row]') ?? null) depth += 1;
      return {
        slNo: number?.textContent?.trim() ?? '',
        level: depth,
        itemLeft: item.getBoundingClientRect().left,
        linkLeft: boxOf(link)?.left ?? -1,
        linkHeight: boxOf(link)?.height ?? -1,
        name: {
          width: boxOf(nameElement)?.width ?? -1,
          column: (boxOf(nameElement)?.width ?? -1) - (nameStyle === null ? 0 : parseFloat(nameStyle.paddingLeft) + parseFloat(nameStyle.paddingRight)),
          paddingRight: nameStyle === null ? -1 : parseFloat(nameStyle.paddingRight),
          fontSize: nameStyle === null ? -1 : parseFloat(nameStyle.fontSize),
          lineHeight: nameStyle === null ? -1 : parseFloat(nameStyle.lineHeight),
          lines: nameElement === null ? [] : linesOf(nameElement),
          text: nameElement === null ? '' : readableText(nameElement),
        },
        figure:
          figureBox === null || figureStyle === null
            ? null
            : { text: figureElement?.textContent?.trim() ?? '', width: figureBox.width, left: figureBox.left, right: figureBox.right, fontSize: parseFloat(figureStyle.fontSize), lineHeight: parseFloat(figureStyle.lineHeight) },
        line1: lineBox === null ? null : { left: lineBox.left, right: lineBox.right, height: lineBox.height },
        count: countBox === null || countElement === null ? null : { left: countBox.left, right: countBox.right, lines: linesOf(countElement).length },
        markRight: boxOf(box.querySelector('[data-completeness]'))?.right ?? null,
        rowRight: boxOf(box)?.right ?? -1,
        toolbar: toolbar === null || toolbar.width <= 2 ? null : { left: toolbar.left, right: toolbar.right },
        rowHeight: boxOf(box)?.height ?? -1,
        hasCostLink: box.querySelector('[data-tree-cost-link]') !== null,
        costLinkHeight: boxOf(box.querySelector('[data-tree-cost-link]'))?.height ?? null,
        selected: box.querySelector('a[aria-current="true"], a[aria-current="page"]') !== null,
        parts: [
          ...Array.from(item.children)
            .filter((child) => child.tagName !== 'UL')
            .map((child) => `item > ${child.tagName.toLowerCase()}${Array.from(child.getAttributeNames()).filter((name) => name.startsWith('data-')).slice(0, 2).join('')}=${child.getBoundingClientRect().height.toFixed(1)}`),
          ...Array.from(box.children).map((child) => `row > ${child.tagName.toLowerCase()}${Array.from(child.getAttributeNames()).filter((name) => name.startsWith('data-')).slice(0, 2).join('')}=${child.getBoundingClientRect().height.toFixed(1)}`),
        ].join(', '),
      };
    });
  });
}

/**
 * What a person can scroll sideways, by name (`scrollWidth - clientWidth`): the page, the body, and every element in or around the tree whose `overflow-x` is `auto` or `scroll` (the tree's card and panel, a drawer, the
 * form's strips). Nothing is allowed to (T1). An element that is `overflow: visible` is not here: it cannot be scrolled, and what it holds past its edge is either on the page (the page's own reading) or cut by an
 * ancestor (`treeBoxProblems`). The old probe read `scrollWidth - clientWidth` of `#parts-tree-column`, which is overflow visible: it counted the resize handle's hit area (24 px with a mouse, 16 px with a finger) that
 * hangs past the column's edge by design (UX-AC-15.2). `text boxes` is the widest of the row's boxes (see `treeBoxProblems`, which names them).
 */
export function sidewaysScroll(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => {
    const result: Record<string, number> = { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, body: document.body.scrollWidth - document.body.clientWidth };
    const roots = Array.from(document.querySelectorAll('#parts-tree-column, #parts-tree-panel, [data-review-tree], [data-cost-tree], [role="dialog"], nav[aria-label="Parts tree"]'));
    const scope = new Set<Element>();
    for (const root of roots) {
      for (let up: Element | null = root; up !== null; up = up.parentElement) scope.add(up);
      for (const inner of Array.from(root.querySelectorAll('*'))) scope.add(inner);
    }
    let count = 0;
    for (const element of scope) {
      if (element === document.documentElement || element === document.body) continue;
      const overflow = getComputedStyle(element).overflowX;
      if (overflow !== 'auto' && overflow !== 'scroll') continue;
      count += 1;
      result[`scroller ${count}: ${element.tagName.toLowerCase()}${element.id === '' ? '' : `#${element.id}`}${element.hasAttribute('data-review-tree') ? '[data-review-tree]' : ''}`] = element.scrollWidth - element.clientWidth;
    }
    const boxes = Array.from(document.querySelectorAll('li[data-part-row], li[data-part-row] a, [data-tree-fig], [data-tree-figure], [data-row-link]'));
    result['text boxes'] = Math.max(0, ...boxes.map((box) => box.scrollWidth - box.clientWidth));
    return result;
  });
}

/**
 * What a person would see cut, as text (an empty list is a pass): (1) a box of the tree (or the resize handle's hit area, separator and grip) that lies past the client edge of an ancestor that clips or scrolls
 * (`overflow-x` other than visible), by more than 1 px, so some of it cannot be seen; the ancestors an absolutely placed box escapes (those between it and its containing block) are not counted. (2) A row's own box
 * whose content is wider than it is (`scrollWidth - clientWidth` over 1): the row, its link, its figures line, and the containers the old probe read (the panel, the card, the cost panel, the dialog, each nav). (3) Anything
 * visible in the tree's column, outside the resize handle, that ends past the column's right edge by over 1 px. Each entry names the element so the run says which.
 *
 * `costLinkException` is the one named exception of DL-825 (5) and DL-827, for DEF-224 (the "View cost details" line is too narrow in a deep row with a mouse: its longest word hangs out of the row's box by 4 px at a tree of 248 to 320 px: the DL's decision of 18 Dec, first update). The caller says it holds (the Lead's tree, a mouse, a tree
 * width of 248 to 320 px, `costLinkExceptionHolds`); here, a row's `li` (a parent row reports the same 4 px up the tree) or a nav of the tree (the review's nav is labelled "Parts tree, N rows", so any nav inside a root) that is wider than itself by 3 to 5 px is let go when, and only when, every box inside it (all descendants, nested rows included) that lies past its
 * edge by over 1 px is the `a` inside a `[data-tree-cost-link]` of a row at level 4 (the box master graded).
 */
export function treeBoxProblems(page: Page, costLinkException = false): Promise<string[]> {
  return page.evaluate(({ excepted }) => {
    const describe = (element: Element): string => {
      const marks = element.getAttributeNames().filter((name) => name.startsWith('data-') || name === 'role').slice(0, 3).map((name) => `[${name}${element.getAttribute(name) === '' ? '' : `=${element.getAttribute(name)}`}]`);
      return `${element.tagName.toLowerCase()}${element.id === '' ? '' : `#${element.id}`}${marks.join('')} "${(element.textContent ?? '').trim().slice(0, 24)}"`;
    };
    const roots = Array.from(document.querySelectorAll('#parts-tree-column, #parts-tree-panel, [data-review-tree], [data-cost-tree], [role="dialog"], nav[aria-label="Parts tree"]'));
    const inside = new Set<Element>();
    for (const root of roots) {
      inside.add(root);
      for (const inner of Array.from(root.querySelectorAll('*'))) inside.add(inner);
    }
    const problems: string[] = [];
    for (const element of inside) {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (box.width <= 0 || box.height <= 0 || style.visibility !== 'visible' || style.display === 'none' || element.closest('.sr-only') !== null || element.closest('[hidden]') !== null) continue;
      let child: Element = element;
      for (;;) {
        const childStyle = getComputedStyle(child);
        if (childStyle.position === 'fixed') break;
        let up = child.parentElement;
        // The box's containing block: the nearest positioned ancestor, or a static one that has a transform, a filter or `contain` (each makes one).
        const makesBlock = (style: CSSStyleDeclaration): boolean => style.position !== 'static' || style.transform !== 'none' || style.filter !== 'none' || style.contain !== 'none';
        if (childStyle.position === 'absolute') while (up !== null && !makesBlock(getComputedStyle(up))) up = up.parentElement;
        if (up === null) break;
        const upStyle = getComputedStyle(up);
        if (upStyle.overflowX !== 'visible' && up !== document.documentElement && up !== document.body) {
          const upBox = up.getBoundingClientRect();
          const left = upBox.left + up.clientLeft;
          const right = left + up.clientWidth;
          if (box.right > right + 1 || box.left < left - 1) problems.push(`clipped by ${describe(up)} (overflow-x ${upStyle.overflowX}, ${left.toFixed(1)} to ${right.toFixed(1)}): ${describe(element)} lies ${box.left.toFixed(1)} to ${box.right.toFixed(1)}`);
        }
        child = up;
      }
    }
    // The containers the old probe read, each by its own `scrollWidth - clientWidth` (the panel, the card, the cost panel, the dialog and every nav inside a root; not the column, whose hit area hangs past its edge by design).
    const containers = new Set<Element>(Array.from(document.querySelectorAll('#parts-tree-panel, [data-review-tree], [data-cost-tree], [role="dialog"]')));
    for (const root of roots) for (const nav of Array.from(root.querySelectorAll('nav'))) containers.add(nav);
    for (const nav of Array.from(document.querySelectorAll('nav[aria-label="Parts tree"]'))) containers.add(nav);
    // The column's own content: every visible descendant outside the resize handle ends at or before the column's right edge, within 1 px.
    const column = document.querySelector('#parts-tree-column');
    if (column !== null) {
      const edge = column.getBoundingClientRect().left + column.clientLeft + column.clientWidth;
      for (const element of Array.from(column.querySelectorAll('*'))) {
        if (element.closest('[data-tree-hit]') !== null || element.closest('.sr-only') !== null || element.closest('[hidden]') !== null) continue;
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        if (box.width <= 0 || box.height <= 0 || style.visibility !== 'visible' || style.display === 'none') continue;
        if (box.right > edge + 1) problems.push(`past the column's right edge (${edge.toFixed(1)}) by ${(box.right - edge).toFixed(1)} px: ${describe(element)}`);
      }
    }
    const wide = [...Array.from(document.querySelectorAll('li[data-part-row], li[data-part-row] a, [data-tree-fig], [data-tree-figure], [data-row-link]')), ...containers];
    for (const element of wide) {
      const excess = element.scrollWidth - element.clientWidth;
      if (excess <= 1) continue;
      const rowOrNav = element.matches('li[data-part-row]') || element.matches('nav');
      if (excepted && excess >= 3 && excess <= 5 && rowOrNav) {
        const limit = element.getBoundingClientRect().left + element.clientLeft + element.clientWidth;
        const past = Array.from(element.querySelectorAll('*')).filter((inner) => {
          if (inner.closest('.sr-only') !== null) return false;
          const innerBox = inner.getBoundingClientRect();
          return innerBox.width > 0 && innerBox.height > 0 && innerBox.right > limit + 1;
        });
        // The level of a row is the number of rows it is inside, itself included (the Main Assembly is level 1).
        const levelOf = (inner: Element): number => {
          let depth = 0;
          for (let up: Element | null = inner.closest('li[data-part-row]'); up !== null; up = up.parentElement?.closest('li[data-part-row]') ?? null) depth += 1;
          return depth;
        };
        // DEF-224 (the Lead's tree): the box past the edge is the cost-details link of a level 4 row, 3 to 5 px.
        if (excepted && rowOrNav && excess <= 5 && past.length > 0 && past.every((inner) => inner.matches('a') && inner.closest('[data-tree-cost-link]') !== null && levelOf(inner) === 4)) continue;
      }
      // The box that reaches furthest to the right inside it (its own nested rows are not counted for a row's own box), so the run names what overhangs.
      const edge = element.getBoundingClientRect().left + element.clientLeft + element.clientWidth;
      let furthest: Element | null = null;
      let furthestRight = -Infinity;
      for (const inner of Array.from(element.querySelectorAll('*'))) {
        if (inner.closest('ul') !== null && element.matches('li') && inner.closest('ul')?.closest('li') === element) continue;
        const innerBox = inner.getBoundingClientRect();
        if (innerBox.width <= 0 || innerBox.height <= 0 || inner.closest('.sr-only') !== null) continue;
        if (innerBox.right > furthestRight) {
          furthestRight = innerBox.right;
          furthest = inner;
        }
      }
      problems.push(`wider than itself by ${excess} px: ${describe(element)} (client ${element.clientWidth}, scroll ${element.scrollWidth}); furthest right inside: ${furthest === null ? 'nothing' : `${describe(furthest)} ends at ${furthestRight.toFixed(1)}, the edge is ${edge.toFixed(1)}`}`);
    }
    return problems;
  }, { excepted: costLinkException });
}

/** The widths of the tree (px) between which the DEF-224 exception holds: the DL's decision of 18 Dec (first update), after DL-825 (5) and DL-827 (248 to 251) were shown by CI run 50108359745 to reach 256 px and by the range to reach 320 px. */
export const DEF_224_LEAST_TREE = 248;
export const DEF_224_MOST_TREE = 320;

/** Does the DEF-224 exception hold here: the Lead's tree (not the Engineer's), with a mouse (the callers of this exception all set a mouse), the tree stored at 248 to 320 px. Removed when DEF-224 is fixed. */
export const costLinkExceptionHolds = (treeWidth: number, lead: boolean): boolean => lead && treeWidth >= DEF_224_LEAST_TREE && treeWidth <= DEF_224_MOST_TREE;

/**
 * T1, T-6, DL-822: nothing the person can scroll sideways, and nothing of the tree or its handle cut by an ancestor. `where` names the case.
 * `costLinkException` is DL-825 (5) and DL-827 (widened to 248 to 320 px by the DL's decision of 18 Dec, first update) and holds only for the Lead's tree with a mouse at a tree width of 248 to 320 px (`costLinkExceptionHolds`): then (and only then) the 4 px of the cost-details link of a level 4 row past its box, and past the box of each row it is inside, are let go (see `treeBoxProblems`), and the card's scroller, the page and the body must read 0, as the exception's conditions say.
 */
export async function expectTreeIntact(page: Page, where: string, costLinkException = false): Promise<Record<string, number>> {
  const scrolls = await sidewaysScroll(page);
  for (const [name, value] of Object.entries(scrolls)) {
    if (name === 'text boxes') continue;
    expect(value, `${where}: ${name} scrolls sideways by ${value} px (${JSON.stringify(scrolls)})`).toBeLessThanOrEqual(costLinkException && (name === 'page' || name === 'body' || name.includes('[data-review-tree]')) ? 0 : 1);
  }
  const problems = await treeBoxProblems(page, costLinkException);
  const exception = costLinkException ? ' (the one exception, DEF-224, DL-825 (5), DL-827 and the DL\'s decision of 18 Dec (first update): only the cost-details link of a level 4 row, 3 to 5 px, seen also by the rows it is inside, with a mouse at a tree of 248 to 320 px on the Lead\'s tree; it is removed when DEF-224 is fixed)' : '';
  expect(problems, `${where}: something of the tree is cut or wider than its box${exception} (${JSON.stringify(scrolls)})`).toEqual([]);
  return scrolls;
}

/** No text of the tree is smaller than 12 px (T9): the smallest font size of any text in it (what a screen reader alone reads is left out). */
export function smallestText(nav: Locator): Promise<number> {
  return nav.evaluate((root) => {
    let smallest = Infinity;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (parent === null || parent.closest('.sr-only') !== null || (node.textContent ?? '').trim() === '') continue;
      smallest = Math.min(smallest, parseFloat(getComputedStyle(parent).fontSize));
    }
    return smallest;
  });
}

// ---- Views --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** A width and a pointer a case reads the trees at. */
export interface Setting {
  readonly width: number;
  readonly height: number;
  readonly mouse: boolean;
}

const escaped = (slNo: string): string => slNo.replaceAll('.', '\\.');
export const rowLink = (page: Page, nav: Locator, slNo: string): Locator => nav.getByRole('link').filter({ has: page.locator('[data-sl-no]', { hasText: new RegExp(`^${escaped(slNo)}$`) }) });
export const rowOf = (rows: ReadonlyArray<RowReading>, slNo: string): RowReading => {
  const row = rows.find((candidate) => candidate.slNo === slNo);
  if (row === undefined) throw new Error(`row ${slNo} is not in the tree: ${rows.map((entry) => entry.slNo).join(', ')}`);
  return row;
};

/** The tree of SCR-05 or SCR-06 is on screen where the width puts it: the drawer below 768 px (opened), the panel at 768 px, the card from 1024 px. */
export async function showReviewTree(page: Page): Promise<Locator> {
  await openTreePanel(page);
  return reviewTree(page);
}

/** The cost-details tree: a `details` that is closed below 1024 px (its summary opens it), the column from 1024 px. */
export async function showCostTree(page: Page): Promise<Locator> {
  const panel = page.locator('[data-cost-tree]');
  if ((await panel.getAttribute('open')) === null && (page.viewportSize()?.width ?? 1_366) < 1024) await panel.locator('summary').click();
  const nav = panel.locator('nav');
  await expect(nav.locator('li[data-part-row]')).toHaveCount(11);
  return nav;
}

/** SCR-05 as the Engineer: the tree where the width puts it, with its eleven rows. */
export async function showEngineerTree(page: Page): Promise<Locator> {
  const phone = (page.viewportSize()?.width ?? 1_366) < 768;
  if (phone && (await tree(page).isVisible())) return tree(page);
  await showTree(page);
  await expect(tree(page).locator('li[data-part-row]')).toHaveCount(11);
  return tree(page);
}

/** The Engineer's workspace is up (the part form is the sign, as in the tree specs). */
export async function openedByTheEngineer(page: Page, estimate: DeepEstimate): Promise<void> {
  await signInAs(page, E2E_ENGINEER);
  const response = await page.goto(`/estimates/${estimate.code}`);
  expect(response?.status()).toBe(200);
  await waitForForm(page, 'MAIN_ASSEMBLY');
  await expect(control(page, 'D')).toBeEnabled();
}

/**
 * Presses a row of the Engineer's tree. Below 768 px the tree is a drawer that closes on the press and may still be sliding when it is asked for again, so the open-and-press is tried again as a whole (a bounded wait, not
 * the test's) until the press lands, and the drawer is then waited out.
 */
export async function pressEngineerRow(page: Page, slNo: string): Promise<void> {
  await expect(async () => {
    const nav = await showEngineerTree(page);
    await rowLink(page, nav, slNo).click({ timeout: 4_000 });
  }).toPass({ timeout: 40_000 });
  if (isPhone(page)) await expect(tree(page)).toBeHidden();
}

/** SCR-05, the selected row's toolbar of a level-3 and a level-4 Part in Draft (SE-2, A5.6): the box ends at or inside the row's right edge (+1), and a finger sees it on the open row, a mouse on the hovered row. */
export async function expectToolbarsInside(page: Page, setting: Setting, look: LookKey): Promise<void> {
  for (const slNo of [ROWS.level3.usual, ROWS.level4.usual]) {
    await pressEngineerRow(page, slNo);
    // Below 768 px a press on a row closes the drawer: it is opened again to read the tree.
    const again = await showEngineerTree(page);
    if (setting.mouse) await rowLink(page, again, slNo).hover();
    const reading = rowOf(await readRows(again), slNo);
    const where = `SCR-05 in Draft, ${look}, ${setting.width} px, ${setting.mouse ? 'a mouse' : 'a finger'}, row ${slNo}`;
    expect(reading.toolbar, `${where}: the toolbar is in view`).not.toBeNull();
    expect(reading.toolbar?.right ?? Infinity, `${where}: the toolbar's box ends at ${reading.toolbar?.right.toFixed(1)} px, the row at ${reading.rowRight.toFixed(1)} px`).toBeLessThanOrEqual(reading.rowRight + 1);
    expect(reading.toolbar?.left ?? -Infinity, `${where}: the toolbar's box starts inside the row`).toBeGreaterThanOrEqual(reading.linkLeft - 1);
  }
}


// ---- The ruling's numbers ------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** +/-2 px (DL-816). */
export const TOLERANCE = 2;

export type LookKey = 'A360' | 'A320' | 'U768' | 'Umouse' | 'M';

/** Which look and which column of the tables a width and a pointer give (A5.1). */
export function lookKey(width: number, mouse: boolean): LookKey {
  if (width < 768) return width <= 320 ? 'A320' : 'A360';
  if (width < 1024) return 'U768';
  return mouse ? 'Umouse' : 'M';
}

/** Name column, SCR-05 and SCR-06, by level 1 to 4 (A5.8; the tree is 320 px wide), re-based by A5.23 (levels 3 and 4) and A5.24 section 4 (levels 1 and 2): the number's cell is 7.0 px a character, not 7.2. */
export const NAME_COLUMN: Readonly<Record<LookKey, readonly [number, number, number, number]>> = {
  A360: [127.0, 88.0, 74.0, 60.0],
  A320: [120.6, 81.6, 67.6, 53.6],
  U768: [541.0, 502.0, 463.0, 424.0],
  Umouse: [161.0, 126.0, 91.0, 56.0],
  M: [141.0, 102.0, 83.0, 64.0],
};

/** Name column, SCR-07 (A5.5; no status icon), re-based by A5.23 and A5.24 as above. */
export const COST_NAME_COLUMN: Readonly<Record<LookKey, readonly [number, number, number, number]>> = {
  A360: [191.0, 152.0, 138.0, 124.0],
  A320: [151.0, 112.0, 98.0, 84.0],
  U768: [583.0, 544.0, 505.0, 466.0],
  Umouse: [203.0, 168.0, 133.0, 98.0],
  M: [183.0, 144.0, 125.0, 106.0],
};

/** The step of the staircase from the item of a row at `level` to the item of its first child (A5.8, T-3): level 1 to 2 is 25 px (21 with a mouse from 1024 px); from level 2 it is 0 in look A, 5 px in look M and 25 (21) in look U. */
export function stepFrom(look: LookKey, level: number): number {
  if (look === 'Umouse') return 21;
  if (level === 1) return 25;
  if (look === 'A360' || look === 'A320') return 0;
  return look === 'M' ? 5 : 25;
}

/** "Invented text" (13 characters), the lines at level 3 and level 4, as `[at least, at most]` (A5.8). */
export const SHORT_NAME_LINES: Readonly<Record<LookKey, readonly [readonly [number, number], readonly [number, number]]>> = {
  A360: [[2, 2], [2, 2]],
  A320: [[2, 2], [2, 2]],
  U768: [[1, 1], [1, 1]],
  Umouse: [[1, 1], [2, 2]],
  M: [[1, 1], [2, 2]],
};

/** "Invented text for a deep row" (28 characters), the most lines at level 3 and level 4, SCR-05 and SCR-06 (A5.18 at 320 px; A5.8 for look A). Look U has no limit set. */
export const LONG_NAME_LINES: Readonly<Partial<Record<LookKey, readonly [number, number]>>> = { A360: [3, 4], A320: [3, 5], M: [2, 3] };

/** How far the figure's left edge is left of where its line begins (the hang, H), by figure and level (A5.8, re-based by A5.23 to the figures CI measured: 96.0 px for ten digits, 84.0 for nine, 44.0 for the short one, at 14 px). */
export const HANG: Readonly<Record<LookKey, { readonly usual: readonly [number, number]; readonly ten: readonly [number, number] }>> = {
  A360: { usual: [0, 0], ten: [0, 10.0] },
  A320: { usual: [0, 4.4], ten: [2.4, 16.4] },
  U768: { usual: [0, 0], ten: [0, 0] },
  Umouse: { usual: [0, 2.0], ten: [0, 14.0] },
  M: { usual: [0, 0], ten: [0, 0] },
};

/** The figures' own widths are read from the page; their texts say which is which (ten digits, nine, short). */
export const TEN_DIGITS = /^\d,\d{2},\d{2},\d{3}\.\d{2}$/;
export const NINE_DIGITS = /^\d{2},\d{2},\d{3}\.\d{2}$/;
export const TINY_FIGURE = /^\d\.\d{2}$/;

export const near = (actual: number, expected: number, tolerance: number = TOLERANCE): boolean => Math.abs(actual - expected) <= tolerance;

/**
 * The most breaks inside one word (DL-821 (2): a word broken more than once is Sev-3 for any name). The lines are the text of each line as read from the page; each is found in the original in turn, and a line that
 * ends where the original has no space is a break inside a word, counted for that word.
 */
export function mostBreaksInAWord(lines: ReadonlyArray<string>, original: string): number {
  const counts = new Map<number, number>();
  let position = 0;
  for (const line of lines.slice(0, -1)) {
    while (original.charAt(position) === ' ') position += 1;
    position += line.length;
    if (position < original.length && original.charAt(position) !== ' ') {
      const word = original.slice(0, position).split(' ').length - 1;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return Math.max(0, ...counts.values());
}

/** The row of the level 5 case (A5.26 (b), DL-831): a Part under the Sub-Assembly 1.1.1.4, named with the short name. */
export const LEVEL_FIVE_ROW = '1.1.1.4.1';

/** Adds a Part named with the short name under the row `parentSlNo`, as the Lead who made the fixture (the Lead is signed in after `deepEstimate`); `slNo` is the place it gets. It has no inputs, so Calculate names it as missing. */
async function addNamedPart(page: Page, estimate: DeepEstimate, parentSlNo: string, slNo: string): Promise<void> {
  const read = await page.request.get(`${DEVELOPMENT_URL}/api/v1/estimates/${estimate.estimateId}/tree`);
  expect(read.status()).toBe(200);
  const parent = defined(((await read.json()) as { nodes: ReadonlyArray<{ id: string; slNo: string }> }).nodes.find((candidate) => candidate.slNo === parentSlNo));
  await addRow(page.request, estimate.estimateId, parent.id, 'PART');
  await typeInput(page.request, estimate.estimateId, slNo, 'D', SHORT_NAME);
}

/** Adds the level 5 row to the fixture's Draft (a Part under the Sub-Assembly 1.1.1.4). */
export async function addLevelFiveRow(page: Page, estimate: DeepEstimate): Promise<void> {
  await addNamedPart(page, estimate, ROWS.level4Assembly, LEVEL_FIVE_ROW);
}

/** The three blank Parts of the triangle case, by level. */
export const BLANK_PARTS = { level3: '1.1.6', level4: '1.1.1.5', level5: LEVEL_FIVE_ROW } as const;

/** Adds a blank Part at level 3, level 4 and level 5 (`BLANK_PARTS`), each named with the short name and with no input: pressing Calculate is then blocked and puts the triangle after the status icon of each of them (A5.26, the triangle variant). */
export async function addBlankParts(page: Page, estimate: DeepEstimate): Promise<void> {
  await addNamedPart(page, estimate, ROWS.level2, BLANK_PARTS.level3);
  await addNamedPart(page, estimate, ROWS.level3Assembly, BLANK_PARTS.level4);
  await addNamedPart(page, estimate, ROWS.level4Assembly, BLANK_PARTS.level5);
}

/** The boxes of one row of the Engineer's tree that decide where its name and status icon sit (A5.26): the kind tile, the link, the name, the status icon (null when the row draws none) and the row's `li`. */
export interface RowFace {
  readonly slNo: string;
  readonly level: number;
  readonly tile: { readonly top: number; readonly bottom: number };
  /** The row's number (`data-sl-no`): on the tile's line, or on a line of its own below it (A5.27). */
  readonly number: { readonly top: number; readonly bottom: number };
  readonly link: { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number };
  readonly name: { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number };
  readonly icon: { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number } | null;
  /** The triangle Calculate puts after the status icon on a part it found a blank in (null when the row has none). It is the one `svg` child of the link without `data-completeness`: the kind tile's `svg` is inside its own `span`. */
  readonly triangle: { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number } | null;
  readonly liRight: number;
}

/** Reads the faces of every row of the Engineer's tree `nav` (the rows with a link that carries `data-part-id`). */
export function readRowFaces(nav: Locator): Promise<RowFace[]> {
  return nav.evaluate((root) => {
    const pick = (element: Element | null | undefined) => {
      const box = element?.getBoundingClientRect();
      return box === undefined ? null : { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    };
    const faces: RowFace[] = [];
    for (const item of Array.from(root.querySelectorAll('li[data-part-row]'))) {
      const link = item.querySelector(':scope > div a[data-part-id]');
      const number = link?.querySelector(':scope > [data-sl-no]') ?? null;
      const tile = pick(number?.previousElementSibling);
      const name = pick(number?.nextElementSibling);
      const own = pick(link);
      const numberBox = pick(number);
      if (link === null || tile === null || name === null || own === null || numberBox === null) continue;
      let depth = 0;
      for (let up: Element | null = item; up !== null; up = up.parentElement?.closest('li[data-part-row]') ?? null) depth += 1;
      faces.push({
        slNo: number?.textContent?.trim() ?? '',
        level: depth,
        tile: { top: tile.top, bottom: tile.bottom },
        number: { top: numberBox.top, bottom: numberBox.bottom },
        link: own,
        name,
        icon: pick(link.querySelector(':scope > svg[data-completeness]')),
        triangle: pick(link.querySelector(':scope > svg:not([data-completeness])')),
        liRight: item.getBoundingClientRect().right,
      });
    }
    return faces;
  });
}

/** A box as the page lays it out (CSS pixels). */
export interface Box {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

/**
 * The boxes of one row of the Lead's tree (SCR-06) that decide where its name, status marks and cost line sit (AQP-653, F-2, UX ruling A5.29): the row's own box (`[data-review-row]`, the width the container query reads), the link (which spans
 * the row), the kind tile, the number, the name (with the width of its text on one line), the status icon and the triangle of a refused Recalculate (null when the row has none), and the cost line (the figure line, the count, the figure
 * and the "View cost details" link; null when the row has none).
 */
export interface ReviewFace {
  readonly slNo: string;
  readonly level: number;
  /** The row (`[data-review-row]`): its box, its width and its computed horizontal padding (DL-854 (3a): the content edge is the right edge less the computed `padding-right`). */
  readonly row: Box & { readonly width: number; readonly paddingLeft: number; readonly paddingRight: number };
  readonly link: Box;
  readonly tile: Box;
  readonly number: Box;
  readonly name: Box & { readonly textWidth: number };
  readonly icon: Box | null;
  readonly triangle: Box | null;
  /** `[data-tree-fig]`, the figure line (sub-line 1). */
  readonly fig: (Box & { readonly height: number; readonly paddingLeft: number }) | null;
  readonly count: Box | null;
  readonly figure: Box | null;
  /** `[data-tree-cost-link]`: its own box and the box of the link inside it. */
  readonly costLink: (Box & { readonly height: number; readonly anchor: Box }) | null;
  readonly liRight: number;
}

/** Reads the faces of every row of the Lead's tree `nav` (the rows whose link is `a[data-row-link]` inside a `[data-review-row]`). */
export function readReviewFaces(nav: Locator): Promise<ReviewFace[]> {
  return nav.evaluate((root) => {
    const pick = (element: Element | null | undefined) => {
      const box = element?.getBoundingClientRect();
      return box === undefined ? null : { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    };
    /** The visible text of an element (what a screen reader alone reads is left out), on one line, and how wide it is when it is not allowed to wrap: a probe with the same type, outside the tree. */
    const oneLineWidth = (element: Element): number => {
      let text = '';
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (node.parentElement?.closest('.sr-only') === null) text += node.textContent ?? '';
      }
      const style = getComputedStyle(element);
      const probe = document.createElement('span');
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0;font-family:${style.fontFamily};font-size:${style.fontSize};font-weight:${style.fontWeight};font-style:${style.fontStyle};letter-spacing:${style.letterSpacing}`;
      probe.textContent = text.replace(/\s+/g, ' ').trim();
      document.body.appendChild(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    };
    const faces: ReviewFace[] = [];
    for (const item of Array.from(root.querySelectorAll('li[data-part-row]'))) {
      const number = item.querySelector('[data-sl-no]');
      const link = number?.parentElement ?? null;
      const row = link?.parentElement ?? null;
      const nameElement = number?.nextElementSibling ?? null;
      const tile = pick(number?.previousElementSibling);
      const name = pick(nameElement);
      const own = pick(link);
      const numberBox = pick(number);
      const rowBox = pick(row);
      if (number === null || link === null || row === null || nameElement === null || tile === null || name === null || own === null || numberBox === null || rowBox === null || !row.hasAttribute('data-review-row')) continue;
      let depth = 0;
      for (let up: Element | null = item; up !== null; up = up.parentElement?.closest('li[data-part-row]') ?? null) depth += 1;
      const wrapper = link.querySelector(':scope > span:last-child');
      const fig = row.querySelector(':scope > [data-tree-fig]');
      const figureElement = fig?.querySelector(':scope > [data-tree-figure]') ?? null;
      const countElement = fig === null ? null : Array.from(fig.children).find((child) => child !== figureElement && /nos/.test(child.textContent ?? '')) ?? null;
      const figBox = pick(fig);
      const costLink = row.querySelector(':scope > [data-tree-cost-link]');
      const costBox = pick(costLink);
      const anchor = pick(costLink?.querySelector('a'));
      faces.push({
        slNo: number.textContent?.trim() ?? '',
        level: depth,
        row: { ...rowBox, width: rowBox.right - rowBox.left, paddingLeft: Number.parseFloat(getComputedStyle(row).paddingLeft), paddingRight: Number.parseFloat(getComputedStyle(row).paddingRight) },
        link: own,
        tile,
        number: numberBox,
        name: { ...name, textWidth: oneLineWidth(nameElement) },
        icon: pick(wrapper?.querySelector(':scope > svg[data-completeness]')),
        triangle: pick(wrapper?.querySelector(':scope > svg:not([data-completeness])')),
        fig: figBox === null || fig === null ? null : { ...figBox, height: figBox.bottom - figBox.top, paddingLeft: Number.parseFloat(getComputedStyle(fig).paddingLeft) },
        count: pick(countElement),
        figure: pick(figureElement),
        costLink: costBox === null || anchor === null ? null : { ...costBox, height: costBox.bottom - costBox.top, anchor },
        liRight: item.getBoundingClientRect().right,
      });
    }
    return faces;
  });
}
