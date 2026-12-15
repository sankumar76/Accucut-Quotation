# Review Report — AQP-567 (DEF-200) — Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | 1 (final-review delta read under DL-780 (a5) (i)) |
| Base…branch | `master...fix/AQP-567-cost-tree-hydration` (PR #1115) |
| Commit reviewed | **`353cdcddf7822ffa174ab8907565b20e4ea2643e`** (PR head when this report was written: `6b9fba34` plus the PRF-567-01 fix `353cdcdd`); base `master` `4ccfe42c` |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS** (quality area). No Blocker, Critical or Major of mine. PRF-567-01 is fixed at `353cdcdd` for the column placement; see SQR-567-07 and SQR-567-09. Merge still waits on CI 49525503483 on `353cdcdd` and on reviewer-performance's re-read |

## Summary
The change does what DEF-200 options A and B describe. All the access checks and `notFound()` calls run before render. The sprite is drawn once per document, every `<use href>` resolves, and the icons keep their accessible names and hiding. The two markup changes in the shared `PartsTreeList` (leaf cell classes, read-only list `id`) reach the Lead's review tree and the Engineer's workspace tree. That reach is safe and has no observable effect. Nothing reads the removed `id`.

I raise no Blocker, Critical or Major of my own. Reviewer-performance raised the streamed layout shift as PRF-567-01 (Major). I concurred with it from the correctness side: at `6b9fba34` the row's body sat in the wrong grid column. `353cdcdd` fixes the column placement with a placeholder fallback. One residual gap remains: the placeholder's height is a copied literal and is shorter than the closed panel when the summary wraps on a phone (SQR-567-09, Minor).

My findings are four Minors: lucide internals are read at request time, `SpriteIcon` has no default hiding, there are three test gaps, and the placeholder height is still fragile. There are also five Info notes.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 (PRF-567-01 is reviewer-performance's; I concurred, and at `353cdcdd` it is fixed for the column placement) |
| Minor | 4 |
| Info | 5 |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| PR diff and files | `gh pr diff 1115`, `gh pr view 1115 --json files,headRefOid` | 7 files, all under `src/components/` and `tests/unit/`; head `6b9fba34` |
| CI on the heads | `gh pr checks 1115` | `6b9fba34`: run 49512035002, all pass. **`353cdcdd`: run 49525503483 was pending when this report was written.** Not read as green |
| Delta `6b9fba34..353cdcdd` | `git diff 6b9fba34 353cdcdd` | 2 files: `cost-details.tsx` (fallback plus comment), `cost-tree-payload.test.ts` (+1 stream test) |
| Unit: `tests/unit/cost-tree-payload.test.ts` | `npx vitest run <file> --testTimeout=120000` | 11 / 11 passed at `6b9fba34`; **12 / 12 passed at `353cdcdd`** (worktree clean at that head) |
| Unit: `tests/unit/parts-tree-card.test.ts` | same | 26 / 26 passed |
| Unit: `tests/unit/parts-tree-markup.test.ts` | same | 20 / 20 passed |
| Unit: `tests/unit/cost-details-tree.test.ts` | same | 10 / 10 passed |
| Callers of the changed components | Grep over `src/` for `PartsTreeList`, `NodeKindIcon`, `parts-tree-branch-`, `aria-controls`, `aria-owns` | See SQR-567-05 |
| Library behaviour relied on | Read of `lucide-react` 1.73.0 `createLucideIcon.mjs` and `Icon.mjs`; `react-dom` 19.3.1 server build (`progressiveChunkSize` 12,800, the outlining condition, `$RC`/`$RV`); Next 16.4.5 Fizz call (no `progressiveChunkSize`) | See SQR-567-01 and SQR-567-07 |

**Caveat on the local runs.** While I read `6b9fba34`, the review worktree had uncommitted edits by another agent (the PRF-567-01 fix). That fix was then committed and pushed as `353cdcdd`. The first payload run (11/11) came before those edits. The `parts-tree-card`, `parts-tree-markup` and `cost-details-tree` runs came after the `cost-details.tsx` edit, which none of them depends on. The 12/12 run is on a clean worktree at `353cdcdd`. I did not touch the worktree.

No browser, build, E2E or Lighthouse run was made, by rule.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| SQR-567-01 | Minor | `src/components/shared/icon-sprite.tsx:29-37`, `:40-52` | Maintainability; dependency coupling | `iconNodeOf` reads lucide-react's private structure: the forwardRef `.render`, called outside React, and then `element.props.icon.node`. It does this on every render of the cost page. It matches 1.73.0 today (`createLucideIcon.mjs` passes `icon: iconData`), but this is not a public API. | If a lucide bump changes that shape, the cost view throws for every Lead and Admin while it renders. With the new boundary, it fails as described in SQR-567-04. Required CI mitigates this: `cost-tree-payload.test.ts:177-193` compares the shapes with lucide's own markup, so a Dependabot bump goes red first. That is why this is Minor. | Resolve the sprite's nodes **once at module scope**, for example a `spriteShapes()` that returns `{id, node, strokeWidth}`. A shape change then fails on import (unit tests, and `next build` while it collects page data), never on a live request. Optionally read the data from the per-icon module's `__iconData` (the `./icons/*` export) instead of calling `render`. |
| SQR-567-02 | Minor | `src/components/shared/icon-sprite.tsx:64-72` | STD-08 (one way to draw an icon), accessibility | `SpriteIcon` is a new shared primitive. Unlike `Icon` (`icon.tsx:12-15`, where lucide sets `aria-hidden` itself when there is no name), it does not hide itself when it has no name. Both callers today are correct: the chevron sits in an `aria-hidden` span (`parts-tree-list.tsx:88`), and the kind icon is named (`node-kind-sprite-icon.tsx:20`). | The next caller that writes `<SpriteIcon shape=… />` beside words gets an unnamed `svg` exposed to assistive technology, where `Icon` would have hidden it. That is an inconsistent contract between two "icon" primitives. | Mirror `Icon`: `aria-hidden="true"` by default unless `aria-label`, `aria-labelledby` or `children` (a `<title>`) is given. Test: `renderToStaticMarkup(<SpriteIcon shape="x" />)` contains `aria-hidden="true"`; with `aria-label` it does not. |
| SQR-567-03 | Minor | `tests/unit/cost-tree-payload.test.ts:177-196`; `src/components/shared/parts-tree-list.tsx:154`; `src/components/features/estimate-review/review-tree.tsx:108` | Test adequacy | Three gaps. (a) The kinds' lines are compared with lucide, but the **chevron's** lines are not: lines 194-195 check only its stroke and the `<use>`. Putting `ChevronRight` in `COST_TREE_SHAPES` (`cost-tree.tsx:44`) would pass. (b) The list `id` is now conditional on `interactive`, but no test pins that, **in an interactive tree, every `aria-controls` names an existing `ul id`**. `parts-tree-card.test.ts:87` catches a loss only indirectly, through a class lookup. (c) The two deltas on the **Lead's read-only review tree** (`ReviewTree`, first paint and island) are proven only by QA's one-off markup diff, which is not committed. | A wrong chevron, or an inverted `interactive` condition, would reach `master` green. The interactive case is the Engineer's workspace arrow buttons (`aria-controls` pointing at nothing). | (a) Add the chevron to the shape-equality loop: `[...NODE_KINDS.map(k => [\`node-kind-${k}\`, NODE_KIND_ICON[k]]), ['cost-tree-chevron', ChevronDown]]`. (b) In `parts-tree-card.test.ts`, assert that every `aria-controls="X"` on an open branch has a matching `id="X"`. (c) One `ReviewTree` render asserting no `parts-tree-branch-` id and the leaf cell's size classes. |
| SQR-567-04 | Info | `src/components/features/cost-details/cost-details.tsx:212-214`; `src/app/(portal)/estimates/[code]/costs/[slNo]/page.tsx:32-42` | TD-06; error paths | **Verified:** `authorizePage`, the three `notFound()` calls and both reads (`costsOfRow`, `getTree`) are awaited before `CostDetails` is returned. There is no `loading.tsx` anywhere under `src/app`. `CostTree` is synchronous, throws no promise and calls no `notFound()`/`forbidden()`. Status codes and the access path are therefore unchanged, which confirms DL-780 evidence (2). **One changed path:** an unexpected render fault *inside* `CostTree` (the likeliest is SQR-567-01) is now caught by the boundary during SSR. The response is 200 with a client-rendered boundary, and `costs/[slNo]/error.tsx` takes the segment after hydration. Before, the server shell failed. | The person ends on the same error screen, after a short flash of the page. Monitoring that counts 5xx would not see it. | No change needed. Fixing SQR-567-01 removes the main source. |
| SQR-567-05 | Info | `src/components/shared/parts-tree-list.tsx:72`, `:84`, `:97`, `:135`, `:154` | Item 1 of the brief; DEF-200 options A and B | **Reach confirmed, safe, intended by the developer.** The PR's Files table names `parts-tree-list.tsx` "conditional list `id`, … unused leaf-cell classes dropped". The DEF-200 file's option B said "on this read-only tree", so the reach goes past the option's wording, not past its intent. **(A) leaf cell:** the span is empty, `aria-hidden` and a direct child of the row's `grid` (`:143`), so it is blockified whatever its `display`. `shrink-0` has no effect on a grid item, and `items-center`/`justify-center` have nothing to centre. The size classes are kept and pinned (`parts-tree-card.test.ts:80-84`, `cost-tree-payload.test.ts:157-164`; E2E `estimate-tree.spec.ts:743` "a leaf keeps the space"). It reaches the cost view, both review trees and the workspace. **(B) list `id`:** written only when `closed` and `onToggle` are both given (`:135`). `TreePanel` always passes both (`tree-panel.tsx:161-162`), so the workspace and the island's editing mode keep the id. `ReviewTree` (`review-tree.tsx:108`), the island's reading mode (`review-tree-editor.tsx:236`) and `CostTree` pass neither and lose it. Server and island render the read-only tree the same way, so there is no hydration mismatch. **No `aria-controls` or `aria-owns` names the removed id.** The only `aria-controls` on a branch is the interactive button (`:97`). Other `aria-controls` in `src/` name `parts-tree-panel`, the tree column and a suggestion list. There is no `aria-owns` in `src/`. No CSS, script or test reads `parts-tree-branch-` in a read-only tree (`review-tree-panel.test.ts:74` reads the interactive review mode). The tree legend and `NodeKindIcon` output are unchanged: the constants are only exported, with the same values. | None observable. Pre-existing and unchanged: a *closed* branch in the interactive tree renders no `ul`, so its button's `aria-controls` points at nothing (`:97` with `:152`). This is not this PR's change. | None. Master may note the reach in the G8 record, because it touches SCR-05 and SCR-06 code. |
| SQR-567-06 | Info | `src/components/features/cost-details/cost-tree.tsx:41-44`, `:102`, `:112`; `src/components/shared/node-kind-sprite-icon.tsx:11-25` | Item 3 of the brief | **Verified:** `IconSprite` is drawn by `CostTree` alone, which `CostDetails` draws once and only when it has a tree. `CostDetails` is used only by the costs page. So there is one sprite per document and no duplicate ids. Ids come from one function (`kindShapeId`) and one constant (`CHEVRON_SHAPE`), so the sprite and its users cannot drift. The test asserts unique ids and that every `<use href>` resolves (`cost-tree-payload.test.ts:171-174`). The kind icon keeps `role="img"`, `aria-label`, `<title>` and `data-node-kind`. The arrow stays in its `aria-hidden` cell. The sprite is `aria-hidden`, 0 × 0 and `absolute`, so it is out of grid and flex placement and gap. `currentColor` resolves from the `<use>` element's ancestors, so the tint is unchanged. | Nothing enforces the pairing of a future `NodeKindSpriteIcon` with an `IconSprite`. A page that forgets the sprite draws empty tiles with no error. | Optional: a dev-only check, or a note in `node-kind-sprite-icon.tsx`'s header. It already states the contract. |
| SQR-567-07 | Info | `src/components/features/cost-details/cost-details.tsx:202-214`; `tests/unit/cost-tree-payload.test.ts:80-123` | Concurrence with PRF-567-01 (Major, reviewer-performance); option A "no change to what the Lead sees" | **At `353cdcdd`: fixed for the column placement.** The fallback is now an empty `aria-hidden` `div`. It is the layout's first in-flow child, as the tree is, so from 1024 px it takes the tree's column and the body stays in the second. The new stream test (`:95-123`) pins the shell's order, the hiding, and that neither the placeholder nor the panel names a grid placement. The rewritten comment (`:203-210`) is now accurate. What remains is SQR-567-09. **My reading at `6b9fba34` (kept for the record):** I concurred with PRF-567-01, and did not raise it again. From the code: Next 16.4.5 calls Fizz without `progressiveChunkSize`, so React's 12,800 B applies. The outlining condition is `flushedByteSize + boundary.byteSize > progressiveChunkSize`, so the 500-row boundary is outlined. The PR's own stream test (`:80-92`) asserts exactly that. In the shell, the grid's only in-flow child is `data-cost-body` (`<template>` is `display:none`), so from 1024 px the body is auto-placed in the 320 px tree column. That is a layout-correctness defect, as well as CLS. **Two more facts for the fix.** (1) React 19.3's `$RC` defers the reveal: `requestAnimationFrame` if no frame has passed, else `setTimeout` to `$RT + 300 ms`. Whenever the shell paints first, the tree therefore appears at least about 300 ms after that first frame. (2) Without script, the outlined tree stays in `<div hidden>`. The read-only tree's plain links used to work without JS. Both facts are still true at `353cdcdd`. They are accepted side effects of option A, not defects: before the reveal, the Lead sees an empty tree column, or an empty summary-height strip, for at least about 300 ms. | Column placement: fixed. Late tree and no-JS: noted. | None for the placement. See SQR-567-09 for the height. |
| SQR-567-08 | Info | `src/components/shared/node-kind-icon.tsx` (last line) | Cross-reference to reviewer-standards | The file now ends with an extra blank line (diff line `+` at the end). Lint is green, so this is not enforced. | None. | Reviewer-standards' call. |
| SQR-567-09 | Minor | `src/components/features/cost-details/cost-details.tsx:212`; `src/components/shared/tree-column-panel.ts:10`; `src/components/features/cost-details/cost-tree.tsx:104-107`; `tests/unit/cost-tree-payload.test.ts:107` | PRF-567-01 residual; maintainability (no unexplained magic numbers) | The placeholder is a **fixed** `min-h-[calc(var(--control-h)+2px)]`, copied by hand from the panel's 1 px borders and `TREE_COLUMN_SUMMARY`'s `min-h-(--control-h)`. But the closed panel below 1024 px is not a fixed height. The summary is `flex … items-center` with only a *minimum* height. Its "· 1.1.1 *name*" span (`min-w-0`, no truncation, `cost-tree.tsx:106`) wraps when the row's name is long at phone widths, so the summary grows past `--control-h`. The test pins the literal class, not equality with the panel. | Below 1024 px, on a row with a long name, the body still moves down by one line, about 20 to 24 px, when the tree arrives. This is much smaller than the defect at `6b9fba34`. A later change to the summary's height or the panel's border brings the shift back with every test green. | Preferred: move the boundary inside `CostTree`, around `PartsTreeList` only (sketch below). The sprite, `<details>` and `<summary>` (with its text) are then in the shell, so there is no copied height and nothing below 1024 px moves. The 500 rows' hydration is still sliced. Minimal alternative: keep the placeholder and make the summary line one line (`truncate` on the span) with a constant shared by both. Test: in the streamed shell (before `<div hidden id="S:`), `data-cost-tree` and `<summary` are present and come before `data-cost-body`. |

<details><summary>Detailed notes & code suggestions</summary>

### SQR-567-01
**Current** (`icon-sprite.tsx:40-52`, which runs `iconNodeOf` on each render)
```tsx
{shapes.map(({ id, icon, strokeWidth }) => (
  <g key={id} id={id} …>{iconNodeOf(icon).map(([tag, attributes]) => createElement(tag, attributes))}</g>
))}
```
**Suggested** (resolve once, at import)
```tsx
export interface ResolvedSpriteShape { readonly id: string; readonly node: IconNode; readonly strokeWidth: number }
export const resolveShapes = (shapes: ReadonlyArray<SpriteShape>): ReadonlyArray<ResolvedSpriteShape> =>
  shapes.map(({ id, icon, strokeWidth }) => ({ id, node: iconNodeOf(icon), strokeWidth }));
// cost-tree.tsx
const COST_TREE_SHAPES = resolveShapes([...NODE_KIND_SHAPES, { id: CHEVRON_SHAPE, icon: ChevronDown, strokeWidth: 2 }]);
```

### SQR-567-02
**Suggested**
```tsx
export function SpriteIcon({ shape, size = 'default', children, ...props }: SpriteIconProps) {
  const pixels = ICON_SIZE[size];
  const named = children !== undefined || props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined;
  return (
    <svg width={pixels} height={pixels} viewBox="0 0 24 24" {...(named ? {} : { 'aria-hidden': true })} {...props}>
      {children}
      <use href={`#${shape}`} />
    </svg>
  );
}
```

### SQR-567-03 (b)
**Suggested** (in `parts-tree-card.test.ts`, on the interactive `list`)
```ts
it('points every open arrow at the list it opens', () => {
  const ids = new Set([...list.matchAll(/<ul id="([^"]+)"/g)].map((m) => m[1]));
  const controls = [...list.matchAll(/aria-expanded="true"[^>]*aria-controls="([^"]+)"/g)].map((m) => m[1]);
  expect(controls.length).toBeGreaterThan(0);
  for (const id of controls) expect(ids.has(id)).toBe(true);
});
```

### SQR-567-09: the boundary moved inward (sketch)
```tsx
// cost-tree.tsx: the shell keeps the sprite, the panel and its summary; only the 500 rows are set aside
<>
  <IconSprite shapes={COST_TREE_SHAPES} />
  <details data-cost-tree="" className={TREE_COLUMN_PANEL}>
    <summary className={TREE_COLUMN_SUMMARY}>…</summary>
    <div className="px-s-4 pb-s-4">
      <Suspense fallback={null}>
        <PartsTreeList … />
      </Suspense>
    </div>
  </details>
</>
// cost-details.tsx: no Suspense and no placeholder around <CostTree>
```
Test: in the streamed shell (before `<div hidden id="S:`), `data-cost-tree` and `<summary` are present and precede `data-cost-body`.
</details>

## Reviewer-specific tables

### AC conformance (DEF-200 fix scope, and the ACs of the screens the code reaches)
| AC / requirement | Implemented in | Tested by | Result |
|---|---|---|---|
| DEF-200 option A: `CostTree` in its own Suspense boundary, after `notFound()`/`forbidden()` | `cost-details.tsx:212-214`; checks at `page.tsx:32-42` | `cost-tree-payload.test.ts:57-78` (one complete boundary), `:80-93` (streamed), `:95-123` (placeholder holds the tree's place) | Met at `353cdcdd`. The column placement is fixed (SQR-567-07); the residual height gap below 1024 px is SQR-567-09 |
| DEF-200 option B: fewer bytes per row, the same content | `cost-tree.tsx:38-44`, `:64`, `:102`, `:112`; `icon-sprite.tsx`; `node-kind-sprite-icon.tsx`; `parts-tree-list.tsx:72`, `:154` | `cost-tree-payload.test.ts:125-208` (every row's number, name, kind name, shape, address, open row, no ids, leaf cell, sprite, 1,150 B ceiling) | Met (1,079 B per row) |
| DEF-200 closing rule: cost-view TBT at most 200 ms, median of 5 | n/a (measured) | Nightly 49520539684 (reviewer-performance: 88 ms median) | Met on that run. Closing rule DL-652 (6) still applies |
| Cost view tree column (AQP-469 / DEF-113; layout rulings DEF-136, DEF-137): a link per row, `aria-current` on the open row only, closed panel below 1024 px, 320 px column, no figure | `cost-tree.tsx:64`, `:78` | E2E `cost-details.spec.ts` (green on 49512035002 at `6b9fba34`; 49525503483 at `353cdcdd` pending); unit `cost-details-tree.test.ts` (10/10), `cost-tree-payload.test.ts:144-151` | Met. Before the reveal, the body keeps its column at `353cdcdd`; a phone with a long row name still shifts by one line (SQR-567-09) |
| Lead and Admin review tree (AQP-540 LT-1 to LT-7; AQP-488 ED-group; AQP-405 and AQP-406 through the review mode) | Unchanged except deltas A and B (SQR-567-05) | E2E `estimate-review-tree*.spec.ts` (green); unit `review-tree-*.test.ts`; no committed test of the deltas (SQR-567-03 (c)) | Met |
| Engineer workspace tree (AQP-404 AC-1, AC-4, AC-5; AQP-405, AQP-406, AQP-418, AQP-419, AQP-426, AQP-448) | Unchanged except delta A; the id is kept (interactive) | E2E `estimate-tree*.spec.ts` (green); unit `parts-tree-card.test.ts` (26/26), `parts-tree-markup.test.ts` (20/20) | Met |
| Tree legend and kind icons (AQP-404 AC-1; AQP-424; NFR-018 shape before colour) | `node-kind-icon.tsx`: exports only, the same values | E2E legend cases (green); QA's byte-identical diff | Met |
| NFR-002: no figure in the cost tree | No new value in a row | `cost-tree-payload.test.ts:130-143` (visible text is number and name only); cost-confidentiality scan in CI | Met |

## Previous Findings (re-review only)
None: this is round 1.

## Issues for other roles
- **developer:** `353cdcdd` fixes PRF-567-01's column placement. SQR-567-09 (Minor) is best closed by moving the boundary inward, which also removes the copied height. SQR-567-01 to 03 are cheap to take in the same push. None of my findings blocks the merge or G8.
- **qa-engineer:** the targeted re-verification on N should include the cost view at 1024 px and wider for the first-paint layout, and below 1024 px with a long row name (SQR-567-09), not only after load.
- **master:** the `PartsTreeList` reach (SQR-567-05) goes past the DEF-200 file's wording of option B. It is safe and has no observable effect. Recording it is your call.
</content>
</invoke>
