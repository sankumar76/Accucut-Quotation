import { expect, type Page, type Response } from '@playwright/test';

import { waitUntilHydrated } from './design-system';
import {
  BLANK_PARTS,
  costLinkExceptionHolds,
  LEVEL_FIVE_ROW,
  LONG_NAME,
  mostBreaksInAWord,
  near,
  readReviewFaces,
  readRows,
  ROWS,
  showReviewTree,
  SHORT_NAME,
  sidewaysScroll,
  treeBoxProblems,
  type DeepEstimate,
  type ReviewFace,
  type RowReading,
} from './deep-tree';
import { columnReady } from './review-tree';
import { columnWidth, storageKey, store } from './tree-width';

/**
 * AQP-653 (F-2; UX ruling `scr06-tree-look-2026-12-16.md` Amendment 5, A5.29; decision DL-850, conditions C1 to C14): the Lead's row (SCR-06) WRAPS by its own width, in every look (a mouse from 1024 px, a finger from 1024 px, the phones).
 * What the cases of `estimate-tree-deep-rows.spec.ts` share: the model of the row's width, the state a row is in at each cell (wrapped, one line or an EDGE cell that is not judged), the values the ruling and DL-850 give for the cells that change,
 * the caps of the edge cells, the cells that are pinned to the first CI print (`PINNED`: the cells on one line, as they were before the CSS; DL-850 C2, C10, C11, DL-854), and the terms F2-1 to F2-5 that every cell keeps. This file has no tests and its
 * name does not end in `.spec.ts`. Every name, cost and path is invented.
 *
 * The fixture's rows: the plain ones are the calculated deep estimate with its level 5 Part (`deepEstimate(..., { levelFive: true })`): 1.1.1 (a Sub-Assembly, level 3), 1.1.3 ("Invented text", level 3), 1.1.1.2 ("Invented text", level 4),
 * 1.1.1.3 (the 28-character name, level 4) and 1.1.1.4.1 ("Invented text", level 5). The rows with the triangle are three blank Parts of a Draft that the Lead's refused Recalculate names: 1.1.6 (level 3), 1.1.1.5 (level 4) and 1.1.1.4.1
 * (level 5), each "Invented text" (a refused Recalculate on a Draft is ED-25's set-up; the triangle is the island's, so it is there after the press and gone after a reload). A Draft has no cost-details line, so the triangle rows are read
 * without it and the plain rows, which are calculated, with it.
 */

/** A press on Calculate is the request the button sends. */
export const isCalculate = (response: Response): boolean => response.request().method() === 'POST' && /\/api\/v1\/estimates\/[^/]+\/calculate$/.test(new URL(response.url()).pathname);

const print = (text: string): void => { process.stdout.write(`${text}\n`); };

export type Look = 'mouse' | 'finger' | 'phone';
export type Form = 'plain' | 'triangle';
type State = 'wrapped' | 'one line' | 'edge';

/** The stored tree widths of the mouse case (A5.29.8: the ten of the request, 292 and 340 where the edges are) and of the finger case (A5.29.7). */
export const MOUSE_WIDTHS = [248, 256, 264, 280, 292, 300, 310, 320, 330, 340, 360, 400] as const;
export const FINGER_WIDTHS = [300, 310, 320, 330, 360] as const;

/** Sub-line 1 when the figure is on a line of its own under the count: the height of two lines, which differs by look because the figure's line is 24 px with a mouse (44), and its own text size elsewhere (phones 42, a finger 36). DL-858 (1a). */
const TWO_LINES: Readonly<Record<Look, number>> = { mouse: 44, phone: 42, finger: 36 };

/** The name column on the line it is on is never under this (36 px, +/-2: DL-838 (2) 2, F2-2). */
const NAME_COLUMN_LEAST = 34;
/** A cell this close to its limit (in px) is an edge cell: its state is not asserted (A5.29.8). */
const EDGE = 3;

// ---- The model ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** The width R of a row of the tree (A5.29.6, A5.29.4, A5.29.7): a mouse `T - 116`, `T - 137`, `T - 158` at level 3, 4 and 5; a finger `T - 124`, `T - 129`, `T - 134`; a phone's drawer 180.6 px at 320 px and 187.0 px at 360 px. */
export function modelRowWidth(look: Look, at: number, level: number): number {
  if (look === 'phone') return at === 320 ? 180.6 : 187.0;
  const offsets = look === 'mouse' ? ([116, 137, 158] as const) : ([124, 129, 134] as const);
  return at - (offsets[Math.min(Math.max(level, 3), 5) - 3] ?? 158);
}

/** The row width under which the name column would be under 41 px (36 + a margin of 5): `112 + 14 x level` plain, `136 + 14 x level` with the triangle (A5.29.3). */
export const limitOf = (form: Form, level: number): number => (form === 'plain' ? 112 : 136) + 14 * level;

export function stateOf(look: Look, at: number, form: Form, level: number): State {
  const margin = modelRowWidth(look, at, level) - limitOf(form, level);
  if (Math.abs(margin) < EDGE) return 'edge';
  return margin < 0 ? 'wrapped' : 'one line';
}

const keyOf = (look: Look, form: Form, level: number, at: number): string => `${look}|${form}|L${level}|${at}`;

/** The link's height at most, for the edge cells (A5.29.8, DL-850 (4)). Every edge cell the model finds is in here (a test of the case says so). */
const EDGE_CAPS: Readonly<Record<string, number>> = {
  'mouse|plain|L5|340': 76,
  'mouse|triangle|L3|292': 76,
  'mouse|triangle|L4|330': 76,
  'phone|plain|L5|320': 76,
  // DL-858 (2a): the row does not wrap here (R 180.6 px against a limit of 178): three lines of the name, a link of 74 px; the cell is pinned in `PINNED`, so a wrapped form (link 58) means R has moved.
  'phone|triangle|L3|320': 76,
  'finger|triangle|L3|300': 54,
  'finger|triangle|L4|320': 54,
};

type Pair = readonly [lines: number, link: number];
/** A cell whose lines and link height are pinned to the test-first run's print (DL-850 C10: the three font-edge cells, where the text is within 2.5 px of its column). */
const PIN = 'pin';

const cells = (look: Look, form: Form, level: number, values: Readonly<Record<number, Pair | typeof PIN>>): Array<readonly [string, Pair | typeof PIN]> =>
  Object.entries(values).map(([at, value]) => [keyOf(look, form, level, Number(at)), value] as const);

/**
 * The lines of "Invented text" and the link's height of the cells that change (DL-850, A5.29.6 and A5.29.7 with C9: at level 5 with a mouse under T = 265 the number takes a line of its own, so the link is 56 + 22 n, not 36 + 22 n).
 * A wrapped cell that is not here has its box and its column asserted and its lines and link pinned.
 */
const WRAPPED_LINES: ReadonlyMap<string, Pair | typeof PIN> = new Map([
  ...cells('mouse', 'plain', 3, { 248: [1, 58], 256: [1, 58], 264: [1, 58] }),
  ...cells('mouse', 'plain', 4, { 248: [2, 80], 256: [2, 80], 264: PIN, 280: [1, 58], 300: [1, 58] }),
  ...cells('mouse', 'plain', 5, { 248: [2, 100], 256: [2, 100], 264: [2, 100], 280: PIN, 300: [1, 58], 310: [1, 58], 320: [1, 58], 330: [1, 58] }),
  ...cells('mouse', 'triangle', 3, { 248: [2, 80], 256: [2, 80], 264: PIN, 280: [1, 58] }),
  ...cells('mouse', 'triangle', 4, { 248: [2, 80], 256: [2, 80], 264: [2, 80], 280: [2, 80], 300: [1, 58], 310: [1, 58], 320: [1, 58] }),
  ...cells('mouse', 'triangle', 5, { 248: [4, 144], 256: [3, 122], 264: [2, 100], 280: [2, 80], 300: [2, 80], 310: [1, 58], 320: [1, 58], 330: [1, 58], 360: [1, 58] }),
  ...cells('phone', 'triangle', 4, { 320: [1, 58], 360: [1, 58] }),
  ...cells('phone', 'triangle', 5, { 320: [1, 58], 360: [1, 58] }),
  ...cells('finger', 'plain', 5, { 300: [1, 52], 310: [1, 52] }),
  ...cells('finger', 'triangle', 4, { 300: [1, 52], 310: [1, 52] }),
  ...cells('finger', 'triangle', 5, { 300: [1, 52], 310: [1, 52], 320: [1, 52], 330: [1, 52] }),
]);

export interface Pinned {
  readonly column: number;
  readonly lines: number;
  readonly link: number;
  /** Where the first line of the cost line starts (the count, else the figure, else the cost-details link), in px from the link's left edge: A5.9's hang is in it (DL-854 (5a), (6a)). Not pinned in a wrapped plain row (the count starts at the link's left edge + 4 by the term) nor where the figure moved (held for master). */
  readonly left?: number;
  /** The figure line's (sub-line 1) height. */
  readonly fig: number;
  /** The cost-details link's height, where the row has one (24 or 48 with a mouse, 44 otherwise: DL-854 (4a)). */
  readonly cost?: number;
  /** The row's own height (DL-854 (4a): the row height is re-pinned). */
  readonly row: number;
  /** Right edge of the count, the figure's left and right edges and the cost-details link's right edge, in px from the link's left edge (DL-854 (5a), (6a)); the figure's left edge is +/-1 in a row on one line and +/-2 in a wrapped one. */
  readonly countRight?: number;
  readonly figure?: readonly [left: number, right: number];
  readonly costRight?: number;
  /** The name's box, where it is pinned apart from its column (an edge cell that does not wrap: DL-858 (2a)). */
  readonly box?: number;
}
/**
 * The cells whose values are pinned to CI's print (DL-850 C2, C10, C11; DL-854; DL-858). A row on one line is byte for byte the row of `master`, so its values are the before-print's (run 50307863847 on 08ec6bf0, the unwrapped CSS) and the print
 * of run 50317599306 on 110dae0e (the CSS of A5.29) gave the same ones, +/-1. A wrapped cell is pinned to the second run's print, +/-1 (DL-850's values are asserted beside them, +/-2); the DL-826 guard holds: a value is pinned only where the cell met every term.
 * The edge cells are not judged but for the one named in DL-858 (2a). Key: `<look>|<form>|L<level>|<T, or the phone's width>|<slNo>`.
 */
export const PINNED: Readonly<Record<string, Pinned>> = {
  'finger|plain|L3|300|1.1.1': { column: 63, lines: 2, link: 44, left: 79, fig: 24, row: 72, countRight: 126 },
  'finger|plain|L3|300|1.1.3': { column: 63, lines: 2, link: 44, left: 79, fig: 36, cost: 44, row: 128, countRight: 126, figure: [93, 168], costRight: 174 },
  'finger|plain|L3|310|1.1.1': { column: 73, lines: 2, link: 44, left: 79, fig: 24, row: 72, countRight: 126 },
  'finger|plain|L3|310|1.1.3': { column: 73, lines: 2, link: 44, left: 79, fig: 36, cost: 44, row: 128, countRight: 126, figure: [103, 178], costRight: 174 },
  'finger|plain|L3|320|1.1.1': { column: 83, lines: 1, link: 44, left: 79, fig: 24, row: 72, countRight: 126 },
  'finger|plain|L3|320|1.1.3': { column: 83, lines: 1, link: 44, left: 79, fig: 36, cost: 44, row: 128, countRight: 126, figure: [113, 188], costRight: 174 },
  'finger|plain|L3|330|1.1.1': { column: 93, lines: 1, link: 44, left: 79, fig: 24, row: 72, countRight: 126 },
  'finger|plain|L3|330|1.1.3': { column: 93, lines: 1, link: 44, left: 79, fig: 36, cost: 44, row: 128, countRight: 126, figure: [123, 198], costRight: 174 },
  'finger|plain|L3|360|1.1.1': { column: 123, lines: 1, link: 44, left: 79, fig: 24, row: 72, countRight: 126 },
  'finger|plain|L3|360|1.1.3': { column: 123, lines: 1, link: 44, left: 79, fig: 24, cost: 44, row: 116, countRight: 126, figure: [153, 228], costRight: 174 },
  'finger|plain|L4|300|1.1.1.2': { column: 44, lines: 2, link: 44, left: 93, fig: 36, cost: 44, row: 128, countRight: 140, figure: [88, 163], costRight: 171 },
  'finger|plain|L4|300|1.1.1.3': { column: 44, lines: 5, link: 88, left: 93, fig: 36, cost: 44, row: 172, countRight: 140, figure: [95, 163], costRight: 171 },
  'finger|plain|L4|310|1.1.1.2': { column: 54, lines: 2, link: 44, left: 93, fig: 36, cost: 44, row: 128, countRight: 140, figure: [98, 173], costRight: 181 },
  'finger|plain|L4|310|1.1.1.3': { column: 54, lines: 3, link: 56, left: 93, fig: 36, cost: 44, row: 140, countRight: 140, figure: [105, 173], costRight: 181 },
  'finger|plain|L4|320|1.1.1.2': { column: 64, lines: 2, link: 44, left: 93, fig: 36, cost: 44, row: 128, countRight: 140, figure: [108, 183], costRight: 188 },
  'finger|plain|L4|320|1.1.1.3': { column: 64, lines: 3, link: 56, left: 93, fig: 36, cost: 44, row: 140, countRight: 140, figure: [115, 183], costRight: 188 },
  'finger|plain|L4|330|1.1.1.2': { column: 74, lines: 1, link: 44, left: 93, fig: 36, cost: 44, row: 128, countRight: 140, figure: [118, 193], costRight: 188 },
  'finger|plain|L4|330|1.1.1.3': { column: 74, lines: 3, link: 56, left: 93, fig: 36, cost: 44, row: 140, countRight: 140, figure: [125, 193], costRight: 188 },
  'finger|plain|L4|360|1.1.1.2': { column: 104, lines: 1, link: 44, left: 93, fig: 36, cost: 44, row: 128, countRight: 140, figure: [148, 223], costRight: 188 },
  'finger|plain|L4|360|1.1.1.3': { column: 104, lines: 2, link: 44, left: 93, fig: 24, cost: 44, row: 116, countRight: 140, figure: [155, 223], costRight: 188 },
  'finger|plain|L5|300|1.1.1.4.1': { column: 128, lines: 1, link: 54, fig: 24, cost: 44, row: 126, countRight: 51, figure: [90, 158], costRight: 99 },
  'finger|plain|L5|310|1.1.1.4.1': { column: 138, lines: 1, link: 54, fig: 24, cost: 44, row: 126, countRight: 51, figure: [100, 168], costRight: 99 },
  'finger|plain|L5|320|1.1.1.4.1': { column: 45, lines: 2, link: 44, left: 107, fig: 36, cost: 44, row: 128, countRight: 154, figure: [110, 178], costRight: 186 },
  'finger|plain|L5|330|1.1.1.4.1': { column: 55, lines: 2, link: 44, left: 107, fig: 36, cost: 44, row: 128, countRight: 154, figure: [120, 188], costRight: 196 },
  'finger|plain|L5|360|1.1.1.4.1': { column: 85, lines: 1, link: 44, left: 107, fig: 36, cost: 44, row: 128, countRight: 154, figure: [150, 218], costRight: 202 },
  'finger|triangle|L3|310|1.1.6': { column: 49, lines: 2, link: 44, left: 169, fig: 24, row: 72, figure: [169, 178] },
  'finger|triangle|L3|320|1.1.6': { column: 59, lines: 2, link: 44, left: 179, fig: 24, row: 72, figure: [179, 188] },
  'finger|triangle|L3|330|1.1.6': { column: 69, lines: 2, link: 44, left: 189, fig: 24, row: 72, figure: [189, 198] },
  'finger|triangle|L3|360|1.1.6': { column: 99, lines: 1, link: 44, left: 219, fig: 24, row: 72, figure: [219, 228] },
  'finger|triangle|L4|300|1.1.1.5': { column: 109, lines: 1, link: 54, left: 154, fig: 24, row: 82, figure: [154, 163] },
  'finger|triangle|L4|310|1.1.1.5': { column: 119, lines: 1, link: 54, left: 164, fig: 24, row: 82, figure: [164, 173] },
  'finger|triangle|L4|330|1.1.1.5': { column: 50, lines: 2, link: 44, left: 184, fig: 24, row: 72, figure: [184, 193] },
  'finger|triangle|L4|360|1.1.1.5': { column: 80, lines: 1, link: 44, left: 214, fig: 24, row: 72, figure: [214, 223] },
  'finger|triangle|L5|300|1.1.1.4.1': { column: 104, lines: 1, link: 54, left: 149, fig: 24, row: 82, figure: [149, 158] },
  'finger|triangle|L5|310|1.1.1.4.1': { column: 114, lines: 1, link: 54, left: 159, fig: 24, row: 82, figure: [159, 168] },
  'finger|triangle|L5|320|1.1.1.4.1': { column: 124, lines: 1, link: 54, left: 169, fig: 24, row: 82, figure: [169, 178] },
  'finger|triangle|L5|330|1.1.1.4.1': { column: 134, lines: 1, link: 54, left: 179, fig: 24, row: 82, figure: [179, 188] },
  'finger|triangle|L5|360|1.1.1.4.1': { column: 61, lines: 2, link: 44, left: 209, fig: 24, row: 72, figure: [209, 218] },
  'mouse|plain|L3|248|1.1.1': { column: 94, lines: 1, link: 58, fig: 24, row: 86, countRight: 51 },
  'mouse|plain|L3|248|1.1.3': { column: 94, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [40, 124], costRight: 99 },
  'mouse|plain|L3|256|1.1.1': { column: 102, lines: 1, link: 58, fig: 24, row: 86, countRight: 51 },
  'mouse|plain|L3|256|1.1.3': { column: 102, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [48, 132], costRight: 99 },
  'mouse|plain|L3|264|1.1.1': { column: 110, lines: 1, link: 58, fig: 24, row: 86, countRight: 51 },
  'mouse|plain|L3|264|1.1.3': { column: 110, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [56, 140], costRight: 99 },
  'mouse|plain|L3|280|1.1.1': { column: 51, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'mouse|plain|L3|280|1.1.3': { column: 51, lines: 2, link: 52, left: 79, fig: 44, cost: 48, row: 148, countRight: 126, figure: [72, 156], costRight: 164 },
  'mouse|plain|L3|292|1.1.1': { column: 63, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'mouse|plain|L3|292|1.1.3': { column: 63, lines: 2, link: 52, left: 79, fig: 44, cost: 24, row: 124, countRight: 126, figure: [84, 168], costRight: 174 },
  'mouse|plain|L3|300|1.1.1': { column: 71, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'mouse|plain|L3|300|1.1.3': { column: 71, lines: 2, link: 52, left: 79, fig: 44, cost: 24, row: 124, countRight: 126, figure: [92, 176], costRight: 174 },
  'mouse|plain|L3|310|1.1.1': { column: 81, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'mouse|plain|L3|310|1.1.3': { column: 81, lines: 2, link: 52, left: 79, fig: 44, cost: 24, row: 124, countRight: 126, figure: [102, 186], costRight: 174 },
  'mouse|plain|L3|320|1.1.1': { column: 91, lines: 1, link: 36, left: 79, fig: 24, row: 64, countRight: 126 },
  'mouse|plain|L3|320|1.1.3': { column: 91, lines: 1, link: 36, left: 79, fig: 44, cost: 24, row: 108, countRight: 126, figure: [112, 196], costRight: 174 },
  'mouse|plain|L3|330|1.1.1': { column: 101, lines: 1, link: 36, left: 79, fig: 24, row: 64, countRight: 126 },
  'mouse|plain|L3|330|1.1.3': { column: 101, lines: 1, link: 36, left: 79, fig: 44, cost: 24, row: 108, countRight: 126, figure: [122, 206], costRight: 174 },
  'mouse|plain|L3|340|1.1.1': { column: 111, lines: 1, link: 36, left: 79, fig: 24, row: 64, countRight: 126 },
  'mouse|plain|L3|340|1.1.3': { column: 111, lines: 1, link: 36, left: 79, fig: 44, cost: 24, row: 108, countRight: 126, figure: [132, 216], costRight: 174 },
  'mouse|plain|L3|360|1.1.1': { column: 131, lines: 1, link: 36, left: 79, fig: 24, row: 64, countRight: 126 },
  'mouse|plain|L3|360|1.1.3': { column: 131, lines: 1, link: 36, left: 79, fig: 24, cost: 24, row: 88, countRight: 126, figure: [152, 236], costRight: 174 },
  'mouse|plain|L3|400|1.1.1': { column: 171, lines: 1, link: 36, left: 79, fig: 24, row: 64, countRight: 126 },
  'mouse|plain|L3|400|1.1.3': { column: 171, lines: 1, link: 36, left: 79, fig: 24, cost: 24, row: 88, countRight: 126, figure: [192, 276], costRight: 174 },
  'mouse|plain|L4|248|1.1.1.2': { column: 73, lines: 2, link: 80, fig: 44, cost: 24, row: 152, countRight: 51, figure: [19, 103], costRight: 99 },
  'mouse|plain|L4|248|1.1.1.3': { column: 73, lines: 3, link: 102, fig: 44, cost: 24, row: 174, countRight: 51, figure: [27, 103], costRight: 99 },
  'mouse|plain|L4|256|1.1.1.2': { column: 81, lines: 2, link: 80, fig: 44, cost: 24, row: 152, countRight: 51, figure: [27, 111], costRight: 99 },
  'mouse|plain|L4|256|1.1.1.3': { column: 81, lines: 3, link: 102, fig: 44, cost: 24, row: 174, countRight: 51, figure: [35, 111], costRight: 99 },
  'mouse|plain|L4|264|1.1.1.2': { column: 89, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [35, 119], costRight: 99 },
  'mouse|plain|L4|264|1.1.1.3': { column: 89, lines: 3, link: 102, fig: 44, cost: 24, row: 174, countRight: 51, figure: [43, 119], costRight: 99 },
  'mouse|plain|L4|280|1.1.1.2': { column: 105, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [51, 135], costRight: 99 },
  'mouse|plain|L4|280|1.1.1.3': { column: 105, lines: 2, link: 80, fig: 44, cost: 24, row: 152, countRight: 51, figure: [59, 135], costRight: 99 },
  'mouse|plain|L4|292|1.1.1.2': { column: 117, lines: 1, link: 58, fig: 24, cost: 24, row: 110, countRight: 51, figure: [63, 147], costRight: 99 },
  'mouse|plain|L4|292|1.1.1.3': { column: 117, lines: 2, link: 80, fig: 24, cost: 24, row: 132, countRight: 51, figure: [71, 147], costRight: 99 },
  'mouse|plain|L4|300|1.1.1.2': { column: 125, lines: 1, link: 58, fig: 24, cost: 24, row: 110, countRight: 51, figure: [71, 155], costRight: 99 },
  'mouse|plain|L4|300|1.1.1.3': { column: 125, lines: 2, link: 80, fig: 24, cost: 24, row: 132, countRight: 51, figure: [79, 155], costRight: 99 },
  'mouse|plain|L4|310|1.1.1.2': { column: 46, lines: 2, link: 52, left: 93, fig: 44, cost: 48, row: 148, countRight: 140, figure: [81, 165], costRight: 173 },
  'mouse|plain|L4|310|1.1.1.3': { column: 46, lines: 5, link: 118, left: 93, fig: 44, cost: 48, row: 214, countRight: 140, figure: [89, 165], costRight: 173 },
  'mouse|plain|L4|320|1.1.1.2': { column: 56, lines: 2, link: 52, left: 93, fig: 44, cost: 48, row: 148, countRight: 140, figure: [91, 175], costRight: 183 },
  'mouse|plain|L4|320|1.1.1.3': { column: 56, lines: 5, link: 118, left: 93, fig: 44, cost: 48, row: 214, countRight: 140, figure: [99, 175], costRight: 183 },
  'mouse|plain|L4|330|1.1.1.2': { column: 66, lines: 2, link: 52, left: 93, fig: 44, cost: 24, row: 124, countRight: 140, figure: [101, 185], costRight: 188 },
  'mouse|plain|L4|330|1.1.1.3': { column: 66, lines: 3, link: 74, left: 93, fig: 44, cost: 24, row: 146, countRight: 140, figure: [109, 185], costRight: 188 },
  'mouse|plain|L4|340|1.1.1.2': { column: 76, lines: 2, link: 52, left: 93, fig: 44, cost: 24, row: 124, countRight: 140, figure: [111, 195], costRight: 188 },
  'mouse|plain|L4|340|1.1.1.3': { column: 76, lines: 3, link: 74, left: 93, fig: 44, cost: 24, row: 146, countRight: 140, figure: [119, 195], costRight: 188 },
  'mouse|plain|L4|360|1.1.1.2': { column: 96, lines: 1, link: 36, left: 93, fig: 44, cost: 24, row: 108, countRight: 140, figure: [131, 215], costRight: 188 },
  'mouse|plain|L4|360|1.1.1.3': { column: 96, lines: 2, link: 52, left: 93, fig: 44, cost: 24, row: 124, countRight: 140, figure: [139, 215], costRight: 188 },
  'mouse|plain|L4|400|1.1.1.2': { column: 136, lines: 1, link: 36, left: 93, fig: 24, cost: 24, row: 88, countRight: 140, figure: [171, 255], costRight: 188 },
  'mouse|plain|L4|400|1.1.1.3': { column: 136, lines: 2, link: 52, left: 93, fig: 24, cost: 24, row: 104, countRight: 140, figure: [179, 255], costRight: 188 },
  'mouse|plain|L5|248|1.1.1.4.1': { column: 52, lines: 2, link: 100, fig: 44, cost: 48, row: 196, countRight: 51, figure: [6, 82], costRight: 90 },
  'mouse|plain|L5|256|1.1.1.4.1': { column: 60, lines: 2, link: 100, fig: 44, cost: 48, row: 196, countRight: 51, figure: [14, 90], costRight: 98 },
  'mouse|plain|L5|264|1.1.1.4.1': { column: 68, lines: 2, link: 100, fig: 44, cost: 24, row: 172, countRight: 51, figure: [22, 98], costRight: 99 },
  'mouse|plain|L5|280|1.1.1.4.1': { column: 84, lines: 2, link: 80, fig: 44, cost: 24, row: 152, countRight: 51, figure: [38, 114], costRight: 99 },
  'mouse|plain|L5|292|1.1.1.4.1': { column: 96, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [50, 126], costRight: 99 },
  'mouse|plain|L5|300|1.1.1.4.1': { column: 104, lines: 1, link: 58, fig: 44, cost: 24, row: 130, countRight: 51, figure: [58, 134], costRight: 99 },
  'mouse|plain|L5|310|1.1.1.4.1': { column: 114, lines: 1, link: 58, fig: 24, cost: 24, row: 110, countRight: 51, figure: [68, 144], costRight: 99 },
  'mouse|plain|L5|320|1.1.1.4.1': { column: 124, lines: 1, link: 58, fig: 24, cost: 24, row: 110, countRight: 51, figure: [78, 154], costRight: 99 },
  'mouse|plain|L5|330|1.1.1.4.1': { column: 134, lines: 1, link: 58, fig: 24, cost: 24, row: 110, countRight: 51, figure: [88, 164], costRight: 99 },
  'mouse|plain|L5|360|1.1.1.4.1': { column: 61, lines: 2, link: 52, left: 107, fig: 44, cost: 24, row: 124, countRight: 154, figure: [118, 194], costRight: 202 },
  'mouse|plain|L5|400|1.1.1.4.1': { column: 101, lines: 1, link: 36, left: 107, fig: 44, cost: 24, row: 108, countRight: 154, figure: [158, 234], costRight: 202 },
  'mouse|triangle|L3|248|1.1.6': { column: 70, lines: 2, link: 80, left: 113, fig: 24, row: 108, figure: [113, 124] },
  'mouse|triangle|L3|256|1.1.6': { column: 78, lines: 2, link: 80, left: 121, fig: 24, row: 108, figure: [121, 132] },
  'mouse|triangle|L3|264|1.1.6': { column: 86, lines: 1, link: 58, left: 129, fig: 24, row: 86, figure: [129, 140] },
  'mouse|triangle|L3|280|1.1.6': { column: 102, lines: 1, link: 58, left: 145, fig: 24, row: 86, figure: [145, 156] },
  'mouse|triangle|L3|300|1.1.6': { column: 47, lines: 2, link: 52, left: 165, fig: 24, row: 80, figure: [165, 176] },
  'mouse|triangle|L3|310|1.1.6': { column: 57, lines: 2, link: 52, left: 175, fig: 24, row: 80, figure: [175, 186] },
  'mouse|triangle|L3|320|1.1.6': { column: 67, lines: 2, link: 52, left: 185, fig: 24, row: 80, figure: [185, 196] },
  'mouse|triangle|L3|330|1.1.6': { column: 77, lines: 2, link: 52, left: 195, fig: 24, row: 80, figure: [195, 206] },
  'mouse|triangle|L3|340|1.1.6': { column: 87, lines: 1, link: 36, left: 205, fig: 24, row: 64, figure: [205, 216] },
  'mouse|triangle|L3|360|1.1.6': { column: 107, lines: 1, link: 36, left: 225, fig: 24, row: 64, figure: [225, 236] },
  'mouse|triangle|L3|400|1.1.6': { column: 147, lines: 1, link: 36, left: 265, fig: 24, row: 64, figure: [265, 276] },
  'mouse|triangle|L4|248|1.1.1.5': { column: 49, lines: 2, link: 80, left: 92, fig: 24, row: 108, figure: [92, 103] },
  'mouse|triangle|L4|256|1.1.1.5': { column: 57, lines: 2, link: 80, left: 100, fig: 24, row: 108, figure: [100, 111] },
  'mouse|triangle|L4|264|1.1.1.5': { column: 65, lines: 2, link: 80, left: 108, fig: 24, row: 108, figure: [108, 119] },
  'mouse|triangle|L4|280|1.1.1.5': { column: 81, lines: 2, link: 80, left: 124, fig: 24, row: 108, figure: [124, 135] },
  'mouse|triangle|L4|292|1.1.1.5': { column: 93, lines: 1, link: 58, left: 136, fig: 24, row: 86, figure: [136, 147] },
  'mouse|triangle|L4|300|1.1.1.5': { column: 101, lines: 1, link: 58, left: 144, fig: 24, row: 86, figure: [144, 155] },
  'mouse|triangle|L4|310|1.1.1.5': { column: 111, lines: 1, link: 58, left: 154, fig: 24, row: 86, figure: [154, 165] },
  'mouse|triangle|L4|320|1.1.1.5': { column: 121, lines: 1, link: 58, left: 164, fig: 24, row: 86, figure: [164, 175] },
  'mouse|triangle|L4|340|1.1.1.5': { column: 52, lines: 2, link: 52, left: 184, fig: 24, row: 80, figure: [184, 195] },
  'mouse|triangle|L4|360|1.1.1.5': { column: 72, lines: 2, link: 52, left: 204, fig: 24, row: 80, figure: [204, 215] },
  'mouse|triangle|L4|400|1.1.1.5': { column: 112, lines: 1, link: 36, left: 244, fig: 24, row: 64, figure: [244, 255] },
  // DL-859 (1): the figure's left edge of these three cells is pinned at 71, 79 and 87, +/-2 (DL-854 (6a)): 90 before the CSS, F-2's wrapped form after it (the right edge is fixed at R - 8; before, the figure was past the row's edge at 248 and 256). Pinning the 248 cell's
  // figure does not accept DEF-229: its named exception (column 28, 4 lines, link 144, DL-850 C14) stays as it is.
  'mouse|triangle|L5|248|1.1.1.4.1': { column: 28, lines: 4, link: 144, fig: 24, row: 172, figure: [71, 82] },
  'mouse|triangle|L5|256|1.1.1.4.1': { column: 36, lines: 3, link: 122, fig: 24, row: 150, figure: [79, 90] },
  'mouse|triangle|L5|264|1.1.1.4.1': { column: 44, lines: 2, link: 100, fig: 24, row: 128, figure: [87, 98] },
  'mouse|triangle|L5|280|1.1.1.4.1': { column: 60, lines: 2, link: 80, left: 103, fig: 24, row: 108, figure: [103, 114] },
  'mouse|triangle|L5|292|1.1.1.4.1': { column: 72, lines: 2, link: 80, left: 115, fig: 24, row: 108, figure: [115, 126] },
  'mouse|triangle|L5|300|1.1.1.4.1': { column: 80, lines: 2, link: 80, left: 123, fig: 24, row: 108, figure: [123, 134] },
  'mouse|triangle|L5|310|1.1.1.4.1': { column: 90, lines: 1, link: 58, left: 133, fig: 24, row: 86, figure: [133, 144] },
  'mouse|triangle|L5|320|1.1.1.4.1': { column: 100, lines: 1, link: 58, left: 143, fig: 24, row: 86, figure: [143, 154] },
  'mouse|triangle|L5|330|1.1.1.4.1': { column: 110, lines: 1, link: 58, left: 153, fig: 24, row: 86, figure: [153, 164] },
  'mouse|triangle|L5|340|1.1.1.4.1': { column: 120, lines: 1, link: 58, left: 163, fig: 24, row: 86, figure: [163, 174] },
  'mouse|triangle|L5|360|1.1.1.4.1': { column: 140, lines: 1, link: 58, left: 183, fig: 24, row: 86, figure: [183, 194] },
  'mouse|triangle|L5|400|1.1.1.4.1': { column: 77, lines: 2, link: 52, left: 223, fig: 24, row: 80, figure: [223, 234] },
  'phone|plain|L3|320|1.1.1': { column: 67.6, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'phone|plain|L3|320|1.1.3': { column: 67.6, lines: 2, link: 52, left: 79, fig: 42, cost: 44, row: 142, countRight: 126, figure: [88.6, 172.6], costRight: 174 },
  'phone|plain|L3|360|1.1.1': { column: 74, lines: 2, link: 52, left: 79, fig: 24, row: 80, countRight: 126 },
  'phone|plain|L3|360|1.1.3': { column: 74, lines: 2, link: 52, left: 79, fig: 42, cost: 44, row: 142, countRight: 126, figure: [95, 179], costRight: 174 },
  'phone|plain|L4|320|1.1.1.2': { column: 53.6, lines: 2, link: 52, left: 93, fig: 42, cost: 44, row: 142, countRight: 140, figure: [88.6, 172.6], costRight: 180.6 },
  'phone|plain|L4|320|1.1.1.3': { column: 53.6, lines: 5, link: 118, left: 93, fig: 42, cost: 44, row: 208, countRight: 140, figure: [96.6, 172.6], costRight: 180.6 },
  'phone|plain|L4|360|1.1.1.2': { column: 60, lines: 2, link: 52, left: 93, fig: 42, cost: 44, row: 142, countRight: 140, figure: [95, 179], costRight: 187 },
  'phone|plain|L4|360|1.1.1.3': { column: 60, lines: 3, link: 74, left: 93, fig: 42, cost: 44, row: 164, countRight: 140, figure: [103, 179], costRight: 187 },
  'phone|plain|L5|360|1.1.1.4.1': { column: 46, lines: 2, link: 52, left: 107, fig: 42, cost: 44, row: 142, countRight: 154, figure: [103, 179], costRight: 187 },
  'phone|triangle|L3|320|1.1.6': { column: 43.6, lines: 3, link: 74, left: 161.6, fig: 24, row: 102, figure: [161.6, 172.6], box: 43.6 },
  'phone|triangle|L3|360|1.1.6': { column: 50, lines: 2, link: 52, left: 168, fig: 24, row: 80, figure: [168, 179] },
  'phone|triangle|L4|320|1.1.1.5': { column: 118.6, lines: 1, link: 58, left: 161.6, fig: 24, row: 86, figure: [161.6, 172.6] },
  'phone|triangle|L4|360|1.1.1.5': { column: 125, lines: 1, link: 58, left: 168, fig: 24, row: 86, figure: [168, 179] },
  'phone|triangle|L5|320|1.1.1.4.1': { column: 118.6, lines: 1, link: 58, left: 161.6, fig: 24, row: 86, figure: [161.6, 172.6] },
  'phone|triangle|L5|360|1.1.1.4.1': { column: 125, lines: 1, link: 58, left: 168, fig: 24, row: 86, figure: [168, 179] },
};

// ---- The rows each form reads -----------------------------------------------------------------------------------------------------------------------------------------------------------------------

export interface Subject {
  readonly slNo: string;
  readonly level: 3 | 4 | 5;
  /** `named`: "Invented text", asserted in full. `assembly`: the Sub-Assembly 1.1.1 (its name is the kind's own): state, box and column, with the lines and the link pinned. `long`: the 28-character name, guarded and pinned. */
  readonly role: 'named' | 'assembly' | 'long';
  readonly original?: string;
}

export const PLAIN_SUBJECTS: ReadonlyArray<Subject> = [
  { slNo: ROWS.level3Assembly, level: 3, role: 'assembly' },
  { slNo: ROWS.level3.usual, level: 3, role: 'named', original: SHORT_NAME },
  { slNo: ROWS.level4.usual, level: 4, role: 'named', original: SHORT_NAME },
  { slNo: ROWS.level4.short, level: 4, role: 'long', original: LONG_NAME },
  { slNo: LEVEL_FIVE_ROW, level: 5, role: 'named', original: SHORT_NAME },
];
export const TRIANGLE_SUBJECTS: ReadonlyArray<Subject> = [
  { slNo: BLANK_PARTS.level3, level: 3, role: 'named', original: SHORT_NAME },
  { slNo: BLANK_PARTS.level4, level: 4, role: 'named', original: SHORT_NAME },
  { slNo: BLANK_PARTS.level5, level: 5, role: 'named', original: SHORT_NAME },
];

const TRIANGLES = '[data-review-row] > a[data-row-link] > span:last-child > svg:not([data-completeness])';

// ---- One row ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

interface Context {
  readonly look: Look;
  readonly label: string;
  readonly at: number;
  readonly form: Form;
}

const fixed = (value: number): string => value.toFixed(1);

/** The terms every row of every cell keeps (F2-1 to F2-5, DL-850 at every cell), read for one row, and the values of the ruling for it. Returns the failures, named by cell and row. */
function checkRow(context: Context, subject: Subject, row: RowReading, face: ReviewFace): string[] {
  const { look, label, at, form } = context;
  const level = subject.level;
  const where = `[F2] ${label} T=${look === 'phone' ? 'drawer' : at} L${level} ${form} ${subject.slNo}`;
  const failures: string[] = [];
  const fail = (message: string): void => { failures.push(`${where}: ${message}`); };
  const key = keyOf(look, form, level, at);
  const state = stateOf(look, at, form, level);
  const modelWidth = modelRowWidth(look, at, level);
  const wrapped = face.name.top >= face.tile.bottom - 1;
  const ownLine = face.number.top >= face.tile.bottom - 1;
  const column = row.name.column;
  const lines = row.name.lines.length;
  const def229 = look === 'mouse' && form === 'triangle' && level === 5 && at === 248;
  const origin = wrapped ? face.link.left + 4 : face.name.left;
  const left = (face.count?.left ?? face.figure?.left ?? face.costLink?.anchor.left ?? Number.NaN) - face.link.left;
  // The line of this cell, printed before anything is judged (DL-850 C11: the before-print has every cell).
  print(
    `${where}: box ${fixed(row.name.width)}, column ${fixed(column)}, lines ${lines} "${row.name.lines.join(' / ')}", link ${fixed(row.linkHeight)}, cost-line left +${fixed(left)}; ` +
      `R ${fixed(face.row.width)} (model ${fixed(modelWidth)}, ${state}), ${wrapped ? 'wrapped' : 'one line'}${ownLine ? ', number on its own line' : ''}, name text ${fixed(face.name.textWidth)} px on one line against the column ${fixed(column)} px, ` +
      `figure line ${face.fig === null ? 'none' : `${fixed(face.fig.height)} px, count at +${face.count === null ? 'none' : fixed(face.count.left - face.link.left)}`}, cost link ${face.costLink === null ? 'none' : `${fixed(face.costLink.height)} px at +${fixed(face.costLink.anchor.left - face.link.left)}`}`,
  );
  // The edges the second print pins (DL-854 (3a), (5a), (6a)): the row's computed padding, and every right edge and the figure's left edge as an offset from the link's left edge (the row's right edge is at +${row.width} of the link when there is no padding).
  print(
    `${where} edges: row padding ${fixed(face.row.paddingLeft)} / ${fixed(face.row.paddingRight)} px, row right +${fixed(face.row.right - face.link.left)}, row height ${fixed(face.row.bottom - face.row.top)} px, figure line +${face.fig === null ? 'none' : `${fixed(face.fig.left + face.fig.paddingLeft - face.link.left)} (content) to +${fixed(face.fig.right - face.link.left)}`}, ` +
      `count +${face.count === null ? 'none' : `${fixed(face.count.left - face.link.left)} to +${fixed(face.count.right - face.link.left)}`}, figure +${face.figure === null ? 'none' : `${fixed(face.figure.left - face.link.left)} to +${fixed(face.figure.right - face.link.left)}`}, ` +
      `cost-details link +${face.costLink === null ? 'none' : `${fixed(face.costLink.anchor.left - face.link.left)} to +${fixed(face.costLink.anchor.right - face.link.left)}`}`,
  );

  // The row's own width is the model's (the ruling's R, from #1150's readings): a cell that is off it is not the cell the table is about.
  if (!near(face.row.width, modelWidth, 1)) fail(`the row is ${fixed(face.row.width)} px wide, the model says ${fixed(modelWidth)} px (A5.29.6)`);

  // The state (not at an edge cell, A5.29.8) and what follows from it.
  if (state === 'edge') {
    const cap = EDGE_CAPS[key];
    if (cap === undefined) fail('an edge cell with no cap in the test (A5.29.8)');
    else if (row.linkHeight > cap) fail(`edge cell: the link is ${fixed(row.linkHeight)} px high, at most ${cap} px (A5.29.8)`);
    if (lines > 3) fail(`edge cell: "${row.name.lines.join(' / ')}" takes ${lines} lines, at most 3 (A5.29.8)`);
  } else if (wrapped !== (state === 'wrapped')) {
    fail(`${wrapped ? 'wrapped' : 'on one line'}, the table says ${state} (R ${fixed(modelWidth)} px against a limit of ${limitOf(form, level)} px)`);
  }
  if (state === 'wrapped') {
    // C3: the box is the whole line (R - 12) and the column is the box less the 26 or 50 px the icon takes.
    const box = modelWidth - 12;
    const text = box - (form === 'plain' ? 26 : 50);
    if (!near(row.name.width, box)) fail(`the name's box is ${fixed(row.name.width)} px, ${fixed(box)} px (R - 12)`);
    if (!near(column, text)) fail(`the name's column is ${fixed(column)} px, ${fixed(text)} px (the box less ${form === 'plain' ? 26 : 50})`);
    if (def229 && !near(column, 28)) fail(`DEF-229: the name's column is ${fixed(column)} px, 28 px (+/-2)`);
    // C1: lines equal and the link +/-2 where the table has them; the link by its lines where it does not (A5.29.5: 36 + a line each, 56 + when the number is on a line of its own).
    const listed = WRAPPED_LINES.get(key);
    if (subject.role === 'named' && listed !== undefined && listed !== PIN) {
      const [expectedLines, expectedLink] = listed;
      if (lines !== expectedLines) fail(`"${subject.original}" takes ${lines} lines (${row.name.lines.join(' / ')}), ${expectedLines} (DL-850)`);
      if (!near(row.linkHeight, expectedLink)) fail(`the link is ${fixed(row.linkHeight)} px high, ${expectedLink} px (DL-850${ownLine ? ', C9: the number on its own line' : ''})`);
    } else if (subject.role === 'named' && listed === PIN) {
      // C10: the three cells whose text is within 2.5 px of its column. At most 2 lines and 80 px are the guards; the value is the print's.
      if (lines > 2) fail(`font-edge cell: "${subject.original}" takes ${lines} lines (${row.name.lines.join(' / ')}), at most 2 (A5.29.8)`);
      if (row.linkHeight > 82) fail(`font-edge cell: the link is ${fixed(row.linkHeight)} px high, at most 80 px (A5.29.8)`);
    }
    if (subject.role === 'long' && look === 'mouse' && form === 'plain') {
      if (lines > 3) fail(`the long name takes ${lines} lines (${row.name.lines.join(' / ')}), at most 3 (A5.29.6)`);
      if (row.linkHeight > 104) fail(`the long name's link is ${fixed(row.linkHeight)} px high, at most 102 px (A5.29.6)`);
    }
    // The link by its lines, whatever the table says (A5.29.5): the tile line, the 4 px gaps, the name's lines and, when the number cannot sit by the tile, its own line.
    const expectedByLines = (ownLine ? 56 : 36) + row.name.lineHeight * lines;
    if (state === 'wrapped' && wrapped && !near(row.linkHeight, expectedByLines)) fail(`the link is ${fixed(row.linkHeight)} px high, a wrapped row of ${lines} line${lines === 1 ? '' : 's'} of ${fixed(row.name.lineHeight)} px is ${fixed(expectedByLines)} px (A5.29.5)`);
  }
  if (state === 'one line' && look === 'mouse' && form === 'plain' && level === 4 && at === 320) {
    // DL-829 (5), kept at 320 px only: the level 4 name column is 56 px, "Invented text" on 2 lines and the link 52 px; the long name on at most 5 lines.
    if (subject.role === 'named') {
      if (!near(column, 56)) fail(`the name column is ${fixed(column)} px, 56.0 px (+/-2)`);
      if (lines !== 2) fail(`"${subject.original}" takes ${lines} lines (${row.name.lines.join(' / ')}), 2`);
      if (!near(row.linkHeight, 52)) fail(`the link is ${fixed(row.linkHeight)} px high, 52 px`);
    } else if (subject.role === 'long' && lines > 5) {
      fail(`the long name takes ${lines} lines (${row.name.lines.join(' / ')}), at most 5`);
    }
  }
  const pinned = PINNED[`${key}|${subject.slNo}`];
  if (pinned !== undefined) {
    if (!near(column, pinned.column, 1)) fail(`the name's column is ${fixed(column)} px, ${fixed(pinned.column)} px (the test-first print, +/-1)`);
    if (lines !== pinned.lines) fail(`${lines} lines (${row.name.lines.join(' / ')}), ${pinned.lines} (the test-first print)`);
    if (!near(row.linkHeight, pinned.link, 1)) fail(`the link is ${fixed(row.linkHeight)} px high, ${fixed(pinned.link)} px (the test-first print, +/-1)`);
    // DL-854 (5a), (6a), (4a): a row on one line is as it is today, so where its cost line starts (the count's left edge; the figure's in a row with no count) and the heights of the figure line and of the cost-details link are the print's, +/-1.
    if (pinned.left !== undefined && !near(left, pinned.left, 1)) fail(`the cost line starts at +${fixed(left)} px, +${fixed(pinned.left)} px (the print, +/-1) (F2-5)`);
    if (face.fig === null || !near(face.fig.height, pinned.fig, 1)) fail(`sub-line 1 is ${face.fig === null ? 'missing' : `${fixed(face.fig.height)} px high`}, ${fixed(pinned.fig)} px (the test-first print, +/-1) (F2-5)`);
    if (pinned.cost === undefined ? face.costLink !== null : face.costLink === null || !near(face.costLink.height, pinned.cost, 1)) {
      fail(`the cost-details line is ${face.costLink === null ? 'missing' : `${fixed(face.costLink.height)} px high`}, ${pinned.cost === undefined ? 'there is none' : `${fixed(pinned.cost)} px`} (the print, +/-1) (F2-5)`);
    }
    // DL-858, DL-854 (4a), (5a), (6a): the row's height, the right edges, and the figure's edges (the left one +/-1 in a row on one line, +/-2 in a wrapped one: a figure wider than its room hangs left, A5.9).
    const edge = (value: number): number => value - face.link.left;
    if (!near(face.row.bottom - face.row.top, pinned.row, 1)) fail(`the row is ${fixed(face.row.bottom - face.row.top)} px high, ${fixed(pinned.row)} px (the print, +/-1)`);
    if (pinned.countRight !== undefined && (face.count === null || !near(edge(face.count.right), pinned.countRight, 1))) fail(`the count ends at +${face.count === null ? 'none' : fixed(edge(face.count.right))} px, +${fixed(pinned.countRight)} px (the print, +/-1) (F2-5)`);
    if (pinned.figure !== undefined) {
      if (face.figure === null || !near(edge(face.figure.left), pinned.figure[0], wrapped ? 2 : 1) || !near(edge(face.figure.right), pinned.figure[1], 1)) {
        fail(`the figure is at +${face.figure === null ? 'none' : `${fixed(edge(face.figure.left))} to +${fixed(edge(face.figure.right))}`} px, +${fixed(pinned.figure[0])} to +${fixed(pinned.figure[1])} px (the print, +/-${wrapped ? 2 : 1} at the left edge, +/-1 at the right) (F2-5)`);
      }
    }
    if (pinned.costRight !== undefined && (face.costLink === null || !near(edge(face.costLink.anchor.right), pinned.costRight, 1))) fail(`the cost-details link ends at +${face.costLink === null ? 'none' : fixed(edge(face.costLink.anchor.right))} px, +${fixed(pinned.costRight)} px (the print, +/-1) (F2-5)`);
    if (pinned.box !== undefined && !near(row.name.width, pinned.box, 1)) fail(`the name's box is ${fixed(row.name.width)} px, ${fixed(pinned.box)} px (the print, +/-1; a wrapped form is a link of 58 px and means R has moved: for master)`);
  }

  // F2-1: no word in more than two line boxes (DL-838 (2) 1), except DEF-229's named cell.
  if (!def229 && subject.original !== undefined && mostBreaksInAWord(row.name.lines, subject.original) > 1) fail(`a word of "${subject.original}" is broken more than once (${row.name.lines.join(' / ')}) (F2-1)`);
  // F2-2: the name's column on the line it is on is at least 36 px (+/-2); DEF-229's cell is asserted at 28 px above.
  if (!def229 && column < NAME_COLUMN_LEAST) fail(`the name's column is ${fixed(column)} px, at least 36 px (+/-2) (F2-2)`);
  // F2-3: the status icon, and the triangle of a refused Recalculate, on the name's line, inside its vertical span, inside the row, never alone, the triangle after the icon.
  if (face.icon === null) fail('no status icon (every row has one once the island is up) (F2-3)');
  if (form === 'plain' && face.triangle !== null) fail('a plain row has the triangle (F2-3)');
  if (form === 'triangle' && face.triangle === null) fail('no triangle: the refused Recalculate did not name this part (F2-3)');
  const marks: ReadonlyArray<readonly [string, ReviewFace['icon']]> = [['status icon', face.icon], ['triangle', face.triangle]];
  for (const [mark, box] of marks) {
    if (box === null) continue;
    if (box.top < face.name.top - 2 || box.bottom > face.name.bottom + 2) fail(`the ${mark} (${fixed(box.top)} to ${fixed(box.bottom)} px) is not inside the name's span (${fixed(face.name.top)} to ${fixed(face.name.bottom)} px): it is on a line of its own (F2-3)`);
    if (box.right > face.link.right + 0.5) fail(`the ${mark} ends ${fixed(box.right - face.link.right)} px past the link's right edge (F2-3)`);
  }
  if (face.icon !== null && face.triangle !== null) {
    if (Math.abs((face.icon.top + face.icon.bottom) / 2 - (face.triangle.top + face.triangle.bottom) / 2) > 2) fail('the icon and the triangle are not on one line (F2-3)');
    if (face.triangle.left < face.icon.right - 0.5) fail(`the triangle starts at ${fixed(face.triangle.left)} px, before the icon ends (${fixed(face.icon.right)} px) (F2-3)`);
  }
  // F2-5: the cost line is the same cost line. In a wrapped row the figure line and the cost-details link start at the link's left edge + 4 (+/-1) and end at most at the row's right edge (DL-854 (3a), (6a)); in a row on one line the cost-details link
  // starts where the name starts, as today, and the rest is the print's (`PINNED`, DL-854 (5a)): a figure that does not fit hangs to the left and takes the count with it (A5.9), so a row on one line has its left edge from the print, not from the name.
  const startsAt = (value: number, what: string): void => {
    if (!near(value, origin, 1)) fail(`${what} starts at +${fixed(value - face.link.left)} px, ${wrapped ? 'the link\'s left edge + 4' : 'the name\'s left edge'} is +${fixed(origin - face.link.left)} px (F2-5)`);
  };
  // DL-854 (6a): in a wrapped row the figure LINE (sub-line 1, `line1`: its box less its own padding-left, not the figure's text, which `ml-auto` puts at the right) starts at the link's left edge + 4 (+/-1), and so does the count, which is its first item;
  // in every row the figure stays inside the row (its left edge at least the link's left edge - 1).
  if (wrapped) {
    if (face.fig === null) fail('a wrapped row has no figure line (F2-5)');
    else startsAt(face.fig.left + face.fig.paddingLeft, 'the figure line (line1)');
    if (face.count !== null) startsAt(face.count.left, 'the count');
  }
  if (face.figure !== null && face.figure.left < face.link.left - 1) fail(`the figure starts at +${fixed(face.figure.left - face.link.left)} px, before the link's left edge - 1 (F2-5, A5.9)`);
  if (face.costLink !== null) startsAt(face.costLink.anchor.left, 'the cost-details link');
  // DL-854 (3a): the row has no horizontal padding of its own (the content edge is its right edge), and the figure line and the cost-details link end at most at the row's right edge less its computed padding-right, +1 (the padding is printed, so a later one is not missed).
  if (wrapped) {
    const edge = face.row.right - face.row.paddingRight + 1;
    for (const [what, box] of [['the count', face.count], ['the figure', face.figure], ['the figure line', face.fig], ['the cost-details link', face.costLink?.anchor ?? null]] as const) {
      if (box !== null && box.right > edge) fail(`${what} ends ${fixed(box.right - (edge - 1))} px past the row's right edge less its padding-right of ${fixed(face.row.paddingRight)} px (F2-5)`);
    }
  }
  // Heights (A5.29.5, DL-858 (1a)): sub-line 1 is 24 +/-1 when the count and the figure are on one line (their vertical centres within 2 px), and a row with no count or no figure is one line; otherwise the figure is on a line under the count (its top at or below the count's
  // bottom - 1) and sub-line 1 is the look's two-line height +/-1 (a mouse 44, the phones 42, a finger 36: the figure's own height differs by look). The cost-details link is one line or two (24 or 48) with a mouse, and 44 (two lines of 16 px are inside the minimum height) otherwise.
  if (face.fig !== null) {
    const centre = (box: { readonly top: number; readonly bottom: number }): number => (box.top + box.bottom) / 2;
    const oneLine = face.count === null || face.figure === null || Math.abs(centre(face.count) - centre(face.figure)) <= 2;
    if (oneLine) {
      if (!near(face.fig.height, 24, 1)) fail(`sub-line 1 is ${fixed(face.fig.height)} px high, 24 px: the count and the figure are on one line (F2-5, DL-858 (1a))`);
    } else if (face.count !== null && face.figure !== null) {
      const two = TWO_LINES[look];
      if (!near(face.fig.height, two, 1)) fail(`sub-line 1 is ${fixed(face.fig.height)} px high, ${two} px: the figure is on a line under the count (F2-5, DL-858 (1a))`);
      if (face.figure.top < face.count.bottom - 1) fail(`the figure's top (${fixed(face.figure.top)} px) is above the count's bottom - 1 (${fixed(face.count.bottom - 1)} px) though sub-line 1 is two lines (F2-5, DL-858 (1a))`);
    }
  }
  if (face.costLink !== null) {
    const ok = look === 'mouse' ? near(face.costLink.height, 24) || near(face.costLink.height, 48) : face.costLink.height >= 43 && face.costLink.height <= 46;
    if (!ok) fail(`the cost-details line is ${fixed(face.costLink.height)} px high (${look === 'mouse' ? '24 or 48' : '44'}) (F2-5)`);
  }
  // DL-854 (7): a Draft has no cost-details line, so a triangle row has none; the cost line's terms are exercised on the plain rows.
  if (form === 'triangle' && face.costLink !== null) fail('a triangle row has a cost-details line, a Draft has none (DL-854 (7))');
  return failures;
}

// ---- One cell: the page at one stored width, or one phone ------------------------------------------------------------------------------------------------------------------------------------

/** F2-4: nothing scrolls sideways (the page and the body read 0, every scroller at most 1) and no box of the tree is cut or wider than itself; DEF-224's cost-details link is the one named exception (DL-825 (5)), with a mouse at 248 to 320 px. */
async function overflowFailures(page: Page, where: string, exception: boolean): Promise<string[]> {
  const failures: string[] = [];
  const scrolls = await sidewaysScroll(page);
  for (const [name, amount] of Object.entries(scrolls)) {
    if (name !== 'text boxes' && amount > (name === 'page' || name === 'body' ? 0 : 1)) failures.push(`${where}: ${name} scrolls sideways by ${amount} px (F2-4)`);
  }
  const problems = await treeBoxProblems(page, exception);
  print(`[F2] ${where}: scrolls = ${JSON.stringify(scrolls)}, boxes cut or wider than themselves = ${JSON.stringify(problems)}`);
  for (const problem of problems) failures.push(`${where}: ${problem} (F2-4)`);
  return failures;
}

/** Stores the Lead's tree width, loads the estimate so the page reads it, and waits until the island is up and the column has the stored width (C6, DEF-231). A width that does not apply is a failure, not a reading. */
async function openAtStoredWidth(page: Page, estimate: DeepEstimate, width: number, failures: string[]): Promise<void> {
  if (!page.url().includes('/estimates/')) expect((await page.goto(`/estimates/${estimate.code}`))?.status()).toBe(200);
  await page.evaluate((key) => window.localStorage.removeItem(key), storageKey(estimate.lead.id));
  await store(page, storageKey(estimate.lead.id), String(width));
  expect((await page.goto(`/estimates/${estimate.code}`))?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
  try {
    await expect.poll(() => columnWidth(page), { message: `the tree column reaches the stored ${width} px`, timeout: 15_000 }).toBe(width);
  } catch {
    failures.push(`T=${width}: the tree column is ${await columnWidth(page)} px, the stored ${width} px did not apply (C6)`);
  }
}

/** A phone: the page loaded at the case's size, the island up, and the drawer opened by the "Parts tree" button (C6). */
async function openPhone(page: Page, estimate: DeepEstimate): Promise<void> {
  expect((await page.goto(`/estimates/${estimate.code}`))?.status()).toBe(200);
  await expect(page.locator('[data-review-tree-reserve]')).toHaveCount(0);
  await columnReady(page);
}

/** A refused Recalculate (ED-25): the Draft has three blank Parts, so the Lead's press is refused and names them; the summary says so and each of the three rows has the triangle. */
async function refuseRecalculate(page: Page): Promise<void> {
  await waitUntilHydrated(page, '#review-calculate', 'onClick');
  await page.locator('#review-calculate').click();
  await expect(page.locator('[data-calculate-summary]')).toContainText('missing inputs');
}

export interface Run {
  readonly look: Look;
  readonly form: Form;
  readonly viewports: ReadonlyArray<{ readonly width: number; readonly height: number }>;
  /** The stored widths (a mouse or a finger); the phones have none, the drawer is what they read. */
  readonly widths: ReadonlyArray<number>;
}

/**
 * Reads every cell of a run and returns the failures of all of them together (so one CI run shows everything, and every cell has printed before anything is asserted). Each cell waits for what it reads (C6): the island, the stored width
 * (or the open drawer) and, for the triangle rows, the refusal; it asserts that its rows were found (the level 4 rows with a name map to 1.1.1.2 and 1.1.1.3, every subject is there, the triangle form has its three triangles).
 */
export async function readLeadCells(page: Page, estimate: DeepEstimate, run: Run): Promise<string[]> {
  const failures: string[] = [];
  const subjects = run.form === 'plain' ? PLAIN_SUBJECTS : TRIANGLE_SUBJECTS;
  const expectedRows = run.form === 'plain' ? 12 : 14;
  for (const viewport of run.viewports) {
    await page.setViewportSize(viewport);
    for (const at of run.look === 'phone' ? [viewport.width] : run.widths) {
      const label = run.look === 'mouse' ? 'mouse' : `${run.look}-${viewport.width}`;
      const where = `${label} T=${run.look === 'phone' ? 'drawer' : at}`;
      const before = failures.length;
      if (run.look === 'phone') await openPhone(page, estimate);
      else await openAtStoredWidth(page, estimate, at, failures);
      if (run.form === 'triangle') await refuseRecalculate(page);
      const nav = await showReviewTree(page);
      if (run.form === 'triangle') await expect(page.locator(TRIANGLES)).toHaveCount(3);
      try {
        await expect(nav.locator('svg[data-completeness]').first()).toBeAttached({ timeout: 15_000 });
      } catch {
        failures.push(`${where}: the status icons are not drawn (the island has not read the tree)`);
      }
      const rows = await readRows(nav);
      const faces = await readReviewFaces(nav);
      // C6: the rows the cell reads were found.
      if (rows.length !== expectedRows) failures.push(`${where}: ${rows.length} rows, ${expectedRows} (C6)`);
      const levelFour = rows.filter((candidate) => candidate.level === 4 && candidate.slNo in ROWS.names).map((candidate) => candidate.slNo).sort();
      if (JSON.stringify(levelFour) !== JSON.stringify([ROWS.level4.usual, ROWS.level4.short])) failures.push(`${where}: the level 4 rows with a name are ${levelFour.join(', ')}, 1.1.1.2 and 1.1.1.3 (C6)`);
      if (run.form === 'triangle' && faces.filter((face) => face.triangle !== null).length !== 3) failures.push(`${where}: ${faces.filter((face) => face.triangle !== null).length} rows have the triangle, 3 (C6)`);
      // DL-854 (7a): the triangle rows were found at every level the case reads (3, 4 and 5), one at each.
      if (run.form === 'triangle') {
        const found = faces.filter((face) => face.triangle !== null).map((face) => face.slNo).sort();
        const wanted = TRIANGLE_SUBJECTS.map((subject) => subject.slNo).sort();
        if (JSON.stringify(found) !== JSON.stringify(wanted)) failures.push(`${where}: the rows with the triangle are ${found.join(', ')}, ${wanted.join(', ')}: levels 3, 4 and 5 (DL-854 (7a))`);
      }
      for (const subject of subjects) {
        const row = rows.find((candidate) => candidate.slNo === subject.slNo);
        const face = faces.find((candidate) => candidate.slNo === subject.slNo);
        if (row === undefined || face === undefined || row.level !== subject.level) {
          failures.push(`${where}: row ${subject.slNo} (level ${subject.level}, ${run.form}) was not found (C6)`);
          continue;
        }
        failures.push(...checkRow({ look: run.look, label, at, form: run.form }, subject, row, face));
      }
      failures.push(...(await overflowFailures(page, `${where} ${run.form}`, run.look === 'mouse' && costLinkExceptionHolds(at, true))));
      if (failures.length === before) print(`[F2] ${where} ${run.form}: every term holds`);
    }
  }
  return failures;
}
