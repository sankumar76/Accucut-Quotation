import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { clampTreeWidth, FORM_MIN_WIDTH, parseStoredTreeWidth, TREE_FORM_GAP, TREE_WIDTH_DEFAULT, TREE_WIDTH_MAX, TREE_WIDTH_MIN } from '@/lib/ui/tree-width';
import {
  dragCancel,
  dragMove,
  dragStart,
  keyKeepsStoredWidth,
  presetFits,
  presetOfWidth,
  presetWidth,
  shownTreeWidth,
  TREE_WIDTH_MIN_TOUCH,
  TREE_WIDTH_PRESETS,
  TREE_WIDTH_TOUCH_QUERY,
  treeWidthFloor,
  treeWidthForKey,
  type KeyPress,
} from '@/lib/ui/tree-width-gestures';

import { stripComments } from '../support/css-tokens';

/**
 * AQP-650 (DEF-223, DL-819 F-1, DL-820 C3; architect's route `tree-width-touch-min-route-2026-12-17.md`, option iii, tests U-1 to U-7): on a touch screen from 1024 px the parts tree is at least 300 px, and with a mouse it is
 * 240 px as before. The floor is a CSS rule on three existing selectors (what is drawn) and a pure rule in the lazy controls' own module (what the handle, the keys and the "Tree width" choices say and do). Every
 * number is an invented test value.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (path: string): string => readFileSync(`${ROOT}${path}`, 'utf8').replaceAll('\r\n', '\n');
const press = (key: string, extra: Partial<KeyPress> = {}): KeyPress => ({ key, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...extra });

const ROOMY = 1200;
const TOUCH = TREE_WIDTH_MIN_TOUCH;
const MOUSE = TREE_WIDTH_MIN;

/** The mouse minimum is 248 px (DEF-227 (b), the delivery lead's choice of 2026-12-17; it was 240). One place, so a later change is one line. */
const MOUSE_MINIMUM = 248;

describe('U-1: the floor (treeWidthFloor)', () => {
  it('is 300 on touch, whatever the room, and 248 with a mouse', () => {
    expect(TREE_WIDTH_MIN_TOUCH).toBe(300);
    expect(TREE_WIDTH_MIN).toBe(MOUSE_MINIMUM);
    expect(treeWidthFloor(true, null)).toBe(300);
    expect(treeWidthFloor(true, 1000)).toBe(300);
    expect(treeWidthFloor(false, null)).toBe(MOUSE_MINIMUM);
    expect(treeWidthFloor(false, 1000)).toBe(MOUSE_MINIMUM);
    expect(treeWidthFloor(false, 500)).toBe(MOUSE_MINIMUM);
  });

  it('never beats the ceiling: where the room is short, the ceiling wins (A5.16 (3))', () => {
    expect(treeWidthFloor(true, 500)).toBe(500 - TREE_FORM_GAP - FORM_MIN_WIDTH);
    expect(treeWidthFloor(true, 500)).toBe(252);
    expect(treeWidthFloor(true, 400)).toBe(MOUSE_MINIMUM);
  });
});

describe('U-2: the width shown (shownTreeWidth)', () => {
  it('on touch, 299 shows 300, 300 shows 300, 301 shows 301, a stored 240 shows 300 and 400 shows 400 (A5.15)', () => {
    expect(shownTreeWidth(299, TOUCH)).toBe(300);
    expect(shownTreeWidth(300, TOUCH)).toBe(300);
    expect(shownTreeWidth(301, TOUCH)).toBe(301);
    expect(shownTreeWidth(240, TOUCH)).toBe(300);
    expect(shownTreeWidth(400, TOUCH)).toBe(400);
  });

  it('with a mouse, 247 shows 248, 248 and 249 are as they are, and a stored 240 shows 248 (DEF-227 (b); the stored number is never rewritten)', () => {
    expect(shownTreeWidth(247, MOUSE)).toBe(248);
    expect(shownTreeWidth(240, MOUSE)).toBe(248);
    expect(shownTreeWidth(248, MOUSE)).toBe(248);
    expect(shownTreeWidth(249, MOUSE)).toBe(249);
    expect(shownTreeWidth(400, MOUSE)).toBe(400);
  });
});

describe('UX-AC-15.8 (c) and (d), OQ-15.8-a (the main session, option 1): what a stored number shows', () => {
  /** The whole path a stored number takes to the page: the parser, the first-load clamp and, in the controls, the floor of the pointer. */
  const shownFrom = (raw: string | null, floor: number): number => shownTreeWidth(clampTreeWidth(parseStoredTreeWidth(raw) ?? TREE_WIDTH_DEFAULT, ROOMY), floor);

  it('a stored 239 is not a width and the default 320 shows; 401 too', () => {
    expect(shownFrom('239', MOUSE)).toBe(320);
    expect(shownFrom('239', TOUCH)).toBe(320);
    expect(shownFrom('401', MOUSE)).toBe(320);
    expect(shownFrom('401', TOUCH)).toBe(320);
    expect(shownFrom(null, TOUCH)).toBe(320);
  });

  it('a stored 240 shows 248 with a mouse and 300 with a finger, for display only', () => {
    expect(shownFrom('240', MOUSE)).toBe(248);
    expect(shownFrom('240', TOUCH)).toBe(300);
    expect(shownFrom('247', MOUSE)).toBe(248);
    expect(shownFrom('299', TOUCH)).toBe(300);
  });

  it('from the least to 400 a stored width shows as stored', () => {
    expect(shownFrom('248', MOUSE)).toBe(248);
    expect(shownFrom('300', TOUCH)).toBe(300);
    expect(shownFrom('301', TOUCH)).toBe(301);
    expect(shownFrom('400', MOUSE)).toBe(400);
    expect(shownFrom('400', TOUCH)).toBe(400);
  });
});

describe('U-3: the keys with a floor (treeWidthForKey)', () => {
  it('Home is the floor: 300 on touch, 248 with a mouse (the default)', () => {
    expect(treeWidthForKey(320, press('Home'), ROOMY, TOUCH)).toEqual({ width: 300, reset: false });
    expect(treeWidthForKey(320, press('Home'), ROOMY)).toEqual({ width: 248, reset: false });
    expect(treeWidthForKey(320, press('Home'), ROOMY, MOUSE)).toEqual({ width: 248, reset: false });
  });

  it('Left narrows to 300 and stops there, by 16 or by 64 with Shift', () => {
    expect(treeWidthForKey(316, press('ArrowLeft'), ROOMY, TOUCH)).toEqual({ width: 300, reset: false });
    expect(treeWidthForKey(300, press('ArrowLeft'), ROOMY, TOUCH)).toEqual({ width: 300, reset: false });
    expect(treeWidthForKey(310, press('ArrowLeft'), ROOMY, TOUCH)).toEqual({ width: 300, reset: false });
    expect(treeWidthForKey(340, press('ArrowLeft', { shiftKey: true }), ROOMY, TOUCH)).toEqual({ width: 300, reset: false });
    expect(treeWidthForKey(320, press('ArrowLeft'), ROOMY, TOUCH)).toEqual({ width: 304, reset: false });
  });

  it('with a mouse Left stops at 248', () => {
    expect(treeWidthForKey(250, press('ArrowLeft'), ROOMY, MOUSE)).toEqual({ width: 248, reset: false });
    expect(treeWidthForKey(248, press('ArrowLeft'), ROOMY)).toEqual({ width: 248, reset: false });
  });

  it('Right, End and Enter are as before', () => {
    expect(treeWidthForKey(300, press('ArrowRight'), ROOMY, TOUCH)).toEqual({ width: 316, reset: false });
    expect(treeWidthForKey(300, press('End'), ROOMY, TOUCH)).toEqual({ width: TREE_WIDTH_MAX, reset: false });
    expect(treeWidthForKey(300, press('Enter'), ROOMY, TOUCH)).toEqual({ width: 320, reset: true });
  });

  it('a key that is not the handle\'s, or is held with Alt, Ctrl or Meta, is still not taken', () => {
    expect(treeWidthForKey(320, press('ArrowUp'), ROOMY, TOUCH)).toBeNull();
    expect(treeWidthForKey(320, press('Home', { altKey: true }), ROOMY, TOUCH)).toBeNull();
  });
});

describe('U-3 (A5.16 (1)): a key that only moved the floor stores nothing (keyKeepsStoredWidth)', () => {
  it('on touch with a stored 240 shown as 300, Home and Left leave the stored number alone', () => {
    const home = treeWidthForKey(300, press('Home'), ROOMY, TOUCH);
    const left = treeWidthForKey(300, press('ArrowLeft'), ROOMY, TOUCH);
    expect(home && keyKeepsStoredWidth(home, 300, 240)).toBe(true);
    expect(left && keyKeepsStoredWidth(left, 300, 240)).toBe(true);
  });

  it('on touch Home at 350 changes the width, so it is stored', () => {
    const home = treeWidthForKey(350, press('Home'), ROOMY, TOUCH);
    expect(home && keyKeepsStoredWidth(home, 350, 350)).toBe(false);
  });

  it('on touch Right from a shown 300 (stored 240) is a change and is stored', () => {
    const right = treeWidthForKey(300, press('ArrowRight'), ROOMY, TOUCH);
    expect(right && keyKeepsStoredWidth(right, 300, 240)).toBe(false);
  });

  it('with a mouse Left at 248 still stores 248, as before (shown and stored are one number)', () => {
    const left = treeWidthForKey(248, press('ArrowLeft'), ROOMY, MOUSE);
    expect(left && keyKeepsStoredWidth(left, 248, 248)).toBe(false);
  });

  it('a reset is always taken', () => {
    expect(keyKeepsStoredWidth({ width: 320, reset: true }, 320, 320)).toBe(false);
  });
});

describe('U-4: the drag with a floor (dragMove)', () => {
  it('stops at 300 on touch when dragged far to the left, and at 248 with a mouse or by default', () => {
    expect(dragMove(dragStart(320, 500), -1000, ROOMY, TOUCH).width).toBe(300);
    expect(dragMove(dragStart(320, 500), -1000, ROOMY, MOUSE).width).toBe(248);
    expect(dragMove(dragStart(320, 500), -1000, ROOMY).width).toBe(248);
  });

  it('follows the pointer above the floor, and a drag started at the shown 300 does not go under it', () => {
    expect(dragMove(dragStart(300, 500), 530, ROOMY, TOUCH).width).toBe(330);
    expect(dragMove(dragStart(300, 500), 490, ROOMY, TOUCH).width).toBe(300);
  });

  it('Escape gives the width the drag began with', () => {
    const moved = dragMove(dragStart(320, 500), 400, ROOMY, TOUCH);
    expect(dragCancel(moved).width).toBe(320);
  });
});

describe('U-5: the three choices with a floor', () => {
  const narrow = TREE_WIDTH_PRESETS[0];
  const standard = TREE_WIDTH_PRESETS[1];
  const wide = TREE_WIDTH_PRESETS[2];
  if (narrow === undefined || standard === undefined || wide === undefined) throw new Error('three presets');

  it('on touch Narrow is 300, Standard 320 and Wide 400; with a mouse 256, 320 and 400', () => {
    expect([narrow, standard, wide].map((preset) => presetWidth(preset, TOUCH))).toEqual([300, 320, 400]);
    expect([narrow, standard, wide].map((preset) => presetWidth(preset, MOUSE))).toEqual([256, 320, 400]);
  });

  it('is found again from the shown width: 300 is Narrow on touch, 256 is no choice on touch, 256 is Narrow with a mouse', () => {
    expect(presetOfWidth(300, TOUCH)?.id).toBe('narrow');
    expect(presetOfWidth(256, TOUCH)).toBeNull();
    expect(presetOfWidth(256)?.id).toBe('narrow');
    expect(presetOfWidth(256, MOUSE)?.id).toBe('narrow');
    expect(presetOfWidth(320, TOUCH)?.id).toBe('standard');
    expect(presetOfWidth(400, TOUCH)?.id).toBe('wide');
  });

  it('presetFits judges a choice by the width it will have on this pointer', () => {
    expect(presetFits(narrow, 300 + TREE_FORM_GAP + FORM_MIN_WIDTH, TOUCH)).toBe(true);
    expect(presetFits(narrow, 256 + TREE_FORM_GAP + FORM_MIN_WIDTH, MOUSE)).toBe(true);
    expect(presetFits(narrow, ROOMY)).toBe(true);
  });
});

describe('U-6: the CSS floor and the code agree (tests/unit/tree-width-touch-floor)', () => {
  const css = stripComments(read('src/app/globals.css'));

  it('the touch test is the query of the 12 px mix, written once in the code and in the style sheet', () => {
    expect(TREE_WIDTH_TOUCH_QUERY).toBe('(width >= 1024px) and (not (pointer: fine))');
    expect(css).toContain(`@media ${TREE_WIDTH_TOUCH_QUERY} {`);
  });

  it('the three floor rules are inside that block, with 300px and 248px, and the numbers are the code\'s own', () => {
    expect(TREE_WIDTH_MIN_TOUCH).toBe(300);
    expect(TREE_FORM_GAP + FORM_MIN_WIDTH).toBe(248);
    const start = css.indexOf(`@media ${TREE_WIDTH_TOUCH_QUERY} {`);
    const block = css.slice(start, css.indexOf('\n}\n', start));
    expect(block).toContain('[data-review-columns] { grid-template-columns: max(min(300px, 100% - 248px), var(--tree-w)) minmax(0, 1fr); }');
    expect(block).toContain('#parts-tree-column { min-width: min(300px, 100% - 248px); }');
    expect(block).toContain('[data-drawing-region] { max-width: calc(100% - max(min(300px, 100% - 248px), var(--tree-w)) - 14.5rem - 2 * var(--s-4)); }');
  });
});

describe('U-7: the pointer logic is in the lazy controls only', () => {
  const FIRST_LOAD = [
    'src/lib/ui/tree-width.ts',
    'src/components/features/estimate-workspace/use-tree-width.ts',
    'src/components/features/estimate-workspace/tree-column.tsx',
    'src/components/features/estimate-workspace/tree-resize-slots.tsx',
    'src/components/features/estimate-workspace/estimate-workspace.tsx',
    'src/components/features/estimate-review-edit/review-tree-column.tsx',
  ];

  it('no first-load module imports the floor hook or the gestures, other than as a type', () => {
    for (const path of FIRST_LOAD) {
      const source = read(path);
      const imports = source.match(/^import[^;]*from\s+'[^']*(?:use-tree-width-floor|tree-width-gestures)'/gm) ?? [];
      for (const statement of imports) expect(statement, `${path} imports a lazy-only module`).toMatch(/^import type /);
    }
  });

  it('the handle and the menu are the only readers of the floor hook', () => {
    expect(read('src/components/features/estimate-workspace/tree-resize-handle.tsx')).toContain("from './use-tree-width-floor'");
    expect(read('src/components/features/estimate-workspace/tree-width-menu.tsx')).toContain("from './use-tree-width-floor'");
  });

  it('the first-load clamp and hook keep the old minimum: nothing of the floor is in them', () => {
    expect(read('src/lib/ui/tree-width.ts')).not.toMatch(/touch|300/i);
    expect(read('src/components/features/estimate-workspace/use-tree-width.ts')).not.toMatch(/matchMedia|touch/i);
  });
});
