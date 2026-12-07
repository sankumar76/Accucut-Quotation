import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/**
 * DEF-141 step 2 (DL-455, the architect's note v1.1): the Lead's editing island starts from what the page read and reads none of it again. The page's seed reaches the island through the thin shell; the island hands
 * it to the tree hook (the tree) and to the form (the definition, the materials, the part's values and the treatments), so the island makes no second `/form`, `/options/*`, `/nodes/<id>` or `/tree` read of its own.
 * The behaviour is in `part-form-seeded-reads.test.ts` and `part-form-seed.test.ts`; this keeps the wiring from being cut by an edit that still compiles.
 */

const read = (path: string): string => readFileSync(path, 'utf8');
const ISLAND = read('src/components/features/estimate-review-edit/review-tree-editor.tsx');
const SHELL = read('src/components/features/estimate-review-edit/review-edit-shell.tsx');
const REVIEW = read('src/components/features/estimate-review/estimate-review.tsx');
const PAGE = read('src/app/(portal)/estimates/[code]/review-page.tsx');

describe('the island and the seed', () => {
  it('the island gives the seed to the tree hook and to its form', () => {
    expect(ISLAND).toMatch(/usePartsTree\(estimateId, refresh, \{[^}]*\bseed\b[^}]*\}\)/);
    expect(ISLAND).toMatch(/<ReviewForm[\s\S]*?\bseed=\{formSeed\}/);
  });

  it('DL-470 (3): the form gets the page seed only until another row is shown; the first row opened again is read from the server, never from the snapshot', () => {
    // The seed is the first row's data as drawn; once any other row is shown it is dropped for good (state, set during the render), so the first row form, mounted again, starts from the server.
    expect(ISLAND).toMatch(/const \[seedKept, setSeedKept\] = useState\(true\)/);
    expect(ISLAND).toMatch(/if \(seedKept && firstSeed !== undefined && shown !== null && shown\.id !== firstSeed\.partId\) setSeedKept\(false\)/);
    expect(ISLAND).toMatch(/const formSeed = seedKept && tree\.fromSeed \? firstSeed : seedOpenedBy\(navigationSeed, shown\?\.id \?\? ''\)/);
    // ARC-811-01: the form starts from the seed only when the tree came from it.
    expect(ISLAND).not.toContain('formSeedOf');
    // DL-496 (4), DL-470 (3) narrowed: a row opened by the router's own navigation takes the seed that navigation drew the page with (held in state when the row is opened), so no second read follows; a row the
    // island opens itself has none. A page drawn again later (a refresh) never feeds a form that is already mounted.
    expect(ISLAND).toMatch(/choose\(follow\.open\);\s+setNavigationSeed\(seedOpenedBy\(seed, follow\.open\)\)/);
    // The island keeps the first seed (state) for the first row.
    expect(ISLAND).toMatch(/const \[firstSeed\] = useState\(seed\)/);
    expect(ISLAND).toMatch(/seed: firstSeed/);
    // The tree hook starts from the page's tree once and reads its seed at mount only (use-parts-tree.ts), so the same rule needs nothing there.
  });

  it('DL-470 (3), DL-465: a row named by the address (a link the leave guard took, Back) is opened by the island as a press on it would', () => {
    // After a save the leave guard holds the click and navigates with the router, so the row link's own handler never runs: the island follows the address instead.
    expect(ISLAND).toMatch(/const rowParam = useSearchParams\(\)\.get\('row'\)/);
    expect(ISLAND).toMatch(/followAddress\(\{ rowParam, seenRow, held, refreshing, items, selectedId, hasUnsaved: reviewSaveGate\.hasUnsaved\(\) \}\)/);
    expect(ISLAND).toMatch(/if \(follow\.open !== null\) \{\s+choose\(follow\.open\)/);
    // Not while the leave guard holds the form's fields: the address passes through the page's own older entry then (the repair of the guard, DL-487).
    expect(ISLAND).toMatch(/const held = useSyncExternalStore\(reviewSaveGate\.subscribeInputHeld, reviewSaveGate\.isInputHeld/);
    // A change of the address that comes with a refresh of the page (a late commit) moves no row.
    expect(ISLAND).toMatch(/const refreshing = refreshingOwn \|\| reviewSaveGate\.isRefreshing\(\)/);
    // QLT-811-01: not while something is typed and not saved; the open row's number goes back into the address instead, written with no state of its own (writeRowAddress).
    expect(ISLAND).toMatch(/rowParam === shownSlNo \|\| !reviewSaveGate\.hasUnsaved\(\)\) return;\s+writeRowAddress\(window, shownSlNo\)/);
  });

  it("QLT-811-01: a row added from the tree, or chosen from the summary of a refused Recalculate, asks first while something is typed and not saved, as the Engineer's tree does", () => {
    expect(ISLAND).toMatch(/const guarded = \(go: \(\) => void\): void => \(reviewSaveGate\.isDirty\(\) \? askToLeave\(\{ proceed: go, cancel: \(\) => undefined, samePage: true \}\) : go\(\)\)/);
    expect(ISLAND).toMatch(/addUnder: \(parentId, nodeKind\) => guarded\(\(\) => tree\.addUnder\(parentId, nodeKind\)\)/);
    expect(ISLAND).toContain('<TreePanel tree={guardedTree}');
    expect(ISLAND).toContain('onChoosePart={guardedTree.select}');
  });

  it('QLT-811-09: the list of a refused Recalculate is shown only on the estimate that was refused, and is cleared when the island goes', () => {
    expect(ISLAND).toMatch(/const blocked = refusedFor === estimateId \? refusedList : null/);
    expect(ISLAND).toMatch(/useEffect\(\(\) => \(\) => reviewBlocked\.clear\(\), \[\]\)/);
  });

  it('SEC-836-03: no mounted form goes from locked to editable (Unlock, Restore): the page swaps element types, so the form mounts again with the new page\'s own seed, and the island\'s form is editable from its mount', () => {
    // The locked page's columns are a ReviewLockedShell and the editable page's are a ReviewEditShell: a different type in the same place, so React unmounts one and mounts the other (the seed guard reads `editable` at mount only).
    expect(REVIEW).toMatch(/\{editTree \? \(\s*(?:\/\/[^\n]*\n\s*)*<ReviewEditShell[\s\S]*?<\/ReviewEditShell>\s*\) : \(\s*(?:\/\/[^\n]*\n\s*)*<ReviewLockedShell[\s\S]*?\/>\s*\)\}/);
    // The shell's first paint always draws the read-only form (editable={false}) and the island's form is editable by construction: neither takes the flag from state that can change while mounted.
    expect(REVIEW).toMatch(/<PartForm[\s\S]*?editable=\{false\}/);
    expect(ISLAND).toMatch(/<ReviewForm[\s\S]*?\n\s+editable\r?\n/);
  });

  it('DEF-145, DL-465: the page draws ONE ghost on the server, for the page\'s own editable; the first paint\'s form and the island\'s form both get it, so the swap moves nothing', () => {
    expect(REVIEW).toMatch(/const ghost = seed === undefined \? undefined : ghostOf\(\{[^}]*head: 'lead', editable \}\)/);
    expect(REVIEW.match(/ghostOf\(/g)).toHaveLength(1);
    expect(REVIEW).toMatch(/<ReviewEditShell[\s\S]*?\bghost=\{ghost\}[\s\S]*?>/);
    expect(REVIEW).toMatch(/<PartForm[\s\S]*?\bghost=\{ghost\}/);
    expect(ISLAND).toMatch(/<ReviewForm[\s\S]*?\bghost=\{ghost\}/);
  });

  it('the island takes the form\'s revision from the tree row it shows, not from a placeholder', () => {
    expect(ISLAND).toMatch(/part=\{\{ id: shown\.id, slNo: shown\.slNo, revision: shown\.revision \}\}/);
  });

  it('the shell passes every prop of the island on, the seed included', () => {
    expect(SHELL).toMatch(/\.\.\.island/);
    expect(REVIEW).toMatch(/<ReviewEditShell[\s\S]*?\bseed=\{seed\}[\s\S]*?>/);
  });

  it('the server-drawn read-only form gets the same seed, so it reads nothing either', () => {
    expect(REVIEW).toMatch(/<PartForm[\s\S]*?\bseed=\{seed\}/);
  });

  it('the page asks for the tree in the seed only where the island is drawn', () => {
    expect(PAGE).toMatch(/treeActionsOffered\(\{ status: header\.status, ignored: ignored !== null \}, viewer\.role\)/);
  });
});
