# Review Report — AQP-567 (DEF-200) — Quality, delta 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | 2 (delta re-review of round 1, `quality.md`) |
| Base…branch | `353cdcdd..0a168346` on `fix/AQP-567-cost-tree-hydration` (PR #1115) |
| Commits reviewed | `8c1aca16`, `a1a59494`, `9ba08f25`, `74c3e4b4`, `0a168346` |
| Commit reviewed | **`0a168346d44b311a10ffd516d076d5a308ffbbaa`** (PR head and the local worktree head when this report was written; worktree clean) |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS** (quality area). Every round-1 finding that was claimed closed is closed. No Blocker, Critical or Major. One new Minor (SQR-567-10) and two Info notes. This is a code-level review only: CI on `0a168346` and the Nightly after it were not read as green |

## Summary
The five commits do what the PR claims. The Suspense boundary now sits inside `CostTree`, around `PartsTreeList` only, with `fallback={null}`. The sprite, the `<details>` panel and its summary (with the open row's name) are in the streamed shell. The placeholder and its copied height are gone. Lucide's data is read once, when the module loads, and `IconSprite` can no longer read lucide while it draws: its input type has no icon in it. `SpriteIcon` hides itself unless it has a name. The three test gaps from SQR-567-03 are filled. I read each planted-defect claim against the tests, and each plant would turn a test red.

`PartsTreeList`, `ReviewTree` and the workspace tree have no source change in this delta. The only shared-code changes are `SpriteIcon`'s default hiding, which reaches only the cost tree, and the `server-only` import, which stops a client file importing the sprite.

**On the layout question in the brief.** From 1024 px, the tree's grid track is a fixed width (`var(--tree-w)`). The panel holds that column from the first paint, whatever its content, and the body stays in column 2. With `items-start` the body does not move when the panel grows. Nothing follows the layout in `main` and nothing follows `main` in `AppShell`, so the panel's growth moves nothing below it. Below 1024 px the panel is closed, so the list's arrival moves nothing. There is one exception, which is new with option A (present since `6b9fba34`, and I missed it in round 1): from 1024 px, on a row whose body is shorter than the window, the document has no scrollbar until the list arrives. With classic (non-overlay) scrollbars, the whole page then moves sideways by the scrollbar's width (SQR-567-10, Minor).

**Visible change for the Lead.** From 1024 px, the "Parts tree" card is drawn first as its header and a 16 px empty strip. It grows to the window's height when the list is revealed, which is at least about 300 ms after the first frame (React's `$RC`, round 1 SQR-567-07). Below 1024 px the closed summary is the same before and after, unless the Lead opens it in that window (SQR-567-11, Info).

| Severity | Count (new in this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (SQR-567-10) |
| Info | 2 (SQR-567-11, SQR-567-12) |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Delta and head | `git log --oneline 353cdcdd..0a168346`, `git diff --stat`, `git diff 353cdcdd..0a168346`, `gh pr view 1115 --json headRefOid,labels,body` | 5 commits, 11 files (6 under `src/components/`, 5 under `tests/unit/`). PR head `0a168346`. Worktree clean (`git status --short` empty) |
| Unit: `tests/unit/cost-tree-payload.test.ts` | `npx vitest run <file> --testTimeout=120000` | **15 / 15 passed** |
| Unit: `tests/unit/icon-sprite.test.ts` (new) | same | **9 / 9 passed** |
| Unit: `tests/unit/review-tree-markup.test.ts` (new) | same | **6 / 6 passed** |
| Unit: `tests/unit/parts-tree-card.test.ts` | same | **28 / 28 passed** |
| Unit: `tests/unit/source-conventions.test.ts` | same | **6 / 6 passed** |
| Who imports the server-only files | Grep over `src/` for `icon-sprite`, `node-kind-sprite-icon`, `cost-tree`, `cost-details`, and for `'use client'` in those importers | Only `cost-tree.tsx`, `node-kind-sprite-icon.tsx`, `cost-details.tsx` and the costs `page.tsx`. None is a client file. `server-only` is already used in 8 other `src` files, and `vitest.config.ts:23` stubs it |
| Library behaviour relied on | Read of `lucide-react` 1.73.0 `Icon.mjs` and `hasA11yProp.mjs` | lucide hides an icon unless `Boolean(children)` or any `aria-*`, `role` or `title` prop is given. See the SQR-567-02 note |
| Layout facts | Read of `tree-column-panel.ts`, `cost-details.tsx:187-205`, `app-shell.tsx:115-128`, `globals.css:310-325` | Fixed first track; `items-start`; nothing after the layout; no `scrollbar-gutter` anywhere in `src/` |

**Process note.** Two vitest files (`icon-sprite`, `review-tree-markup`) ran at the same time, because I sent the two commands in one batch. That broke the "one light process at a time" rule of the brief for about four seconds. Every other run was alone. No browser, `next build`, Playwright, E2E or Lighthouse run was made.

## Previous Findings (re-review)
| ID | Round-1 severity | Status at `0a168346` | Evidence |
|----|------------------|----------------------|----------|
| SQR-567-09 | Minor | **Closed** | `cost-tree.tsx:111-126`: `<details>` and `<summary>` are outside, and `<Suspense fallback={null}>` wraps `PartsTreeList` alone. `cost-details.tsx:201-202`: no Suspense and no placeholder around `<CostTree>`. Tests: `cost-tree-payload.test.ts:60-76` (list only in the boundary; panel, summary and `<defs>` outside; body after it); `:113-128` (the shell has the panel and its summary, with a wrapped-length name, followed by an **empty** boundary, `<!--$?--><template id="B:…"></template><!--/$-->`, and no copied `min-h`); `:130-146` (the layout's children are, in order, the sprite (absolute), the panel (no placement class) and the body; no placeholder before the body). A height is no longer copied anywhere. The phone claim holds because the summary is real content, and the closed panel lays out none of its content |
| SQR-567-01 | Minor | **Closed** | `icon-sprite.tsx:52-54` `spriteShapes` resolves the nodes; `iconNodeOf` is no longer exported. `IconSprite` (`:57`) takes `ResolvedSpriteShape`, which has no `icon`, so it cannot read lucide while it renders. The type enforces this, not just a test. Module-scope constants: `node-kind-sprite-icon.tsx:16`, `cost-tree.tsx:45`. Tests: `icon-sprite.test.ts:17-48` (resolved on creation; resolved on import; no call to `render` while drawing; a throw at creation for an icon of another shape). Residual: SQR-567-12 (Info) |
| SQR-567-02 | Minor | **Closed** (the default) | `icon-sprite.tsx:84-91`: `aria-hidden` unless named, and the caller's `aria-hidden` wins. `node-kind-sprite-icon.tsx:22` passes `role="img"`, `aria-label` and a `<title>`, so it stays exposed (pinned at `cost-tree-payload.test.ts:240-263`). The chevron's `svg` is now `aria-hidden` inside an `aria-hidden` cell, which is redundant and harmless. STD-08 guard: `source-conventions.test.ts:38-40` (no `<svg` outside `icon-sprite.tsx`). **Residual edge, not a new ID:** `named` uses `children !== undefined`, whereas lucide uses `Boolean(children)` (`Icon.mjs`, `hasAccessibleProp`). So `{cond && <title/>}` with `cond` false leaves an unnamed `svg` exposed, which is exactly what the doc says the component mirrors. The same happens if a caller spreads `aria-hidden={undefined}`, which overwrites the default. Reviewer-standards raised the first case as SRS-567-18 (Info). I concur, and from the correctness side I also weigh it as Info, because no caller is affected today. Fix: `const named = Boolean(children) \|\| …`, plus one test with `children: false` |
| SQR-567-03 (a) | Minor | **Closed** | `cost-tree-payload.test.ts:222-238`: the `cost-tree-chevron` group's inner markup equals the inner markup of lucide `ChevronDown` drawn by `Icon` at `small`, and the stroke, 16 px box and `viewBox` match |
| SQR-567-03 (b) | Minor | **Closed** | `parts-tree-card.test.ts:280-300`: in an interactive tree, every `aria-controls` names a `ul id` that exists, and the set of ids equals the set of controls. In a read-only tree (neither prop, `closed` only, or `onToggle` only) there is no list id, no `parts-tree-branch-` and no `aria-controls` |
| SQR-567-03 (c) | Minor | **Closed** | `tests/unit/review-tree-markup.test.ts` (new) renders `ReviewTree` with `edit` false and true: the leaf cell keeps its size classes and has no flex or centring classes; no `ul` has an id and there is no `aria-controls`; every kind icon is lucide's own `NodeKindIcon` markup; the chevron count equals the open-branch count; there is no `<use>` |
| SQR-567-04 to 08 | Info | Unchanged, still true | SQR-567-04: the boundary still catches a render fault in the list, now in the list alone. SQR-567-05: `parts-tree-list.tsx` has no change in this delta. SQR-567-07: the column placement now holds without a placeholder. SQR-567-08: the blank line is removed (`74c3e4b4`) |

### Planted-defect claims (commit `0a168346` message, and the PR body) — would the tests catch each?
I did not re-plant the defects (no code edits, by rule). I read each test against the regression it claims to catch.

| Planted change | Test that goes red | Judgement |
|---|---|---|
| Leaf cell centred again (`flex items-center justify-center shrink-0` back on `EMPTY_ARROW_CELL`) | `review-tree-markup.test.ts:37-45` (the classes are forbidden) | **Caught, by that one test only.** `parts-tree-card.test.ts:81-84` and `cost-tree-payload.test.ts:181-187` check that the size classes are present (`arrayContaining` / `includes`), not that the others are absent. The 1,150 B ceiling may not trip either: about 37 B on the leaf rows alone. That is enough, because the review test runs in the required unit job. If the plant also changed the attribute order, the leaf regex finds no match and `leaves.length > 0` fails, so it is still red |
| List `id` always written | `parts-tree-card.test.ts:293-300`; `review-tree-markup.test.ts:47-53`; `cost-tree-payload.test.ts:176-179` | **Caught** in three files |
| `interactive` condition inverted, or `&&` changed to `\|\|` | `parts-tree-card.test.ts:284-291` (the interactive tree then has controls with no ids); `:293-300` (the "only one of them" cases catch `\|\|`) | **Caught** |
| `ChevronRight` in `COST_TREE_SHAPES` | `cost-tree-payload.test.ts:222-238` (the lines differ from `ChevronDown`'s) | **Caught** |
| `data-node-kind` lost on `NodeKindSpriteIcon` | `cost-tree-payload.test.ts:240-263` (`toBeDefined` for each attribute, then equality with `NodeKindIcon`) | **Caught** |
| Review tree's arrow replaced (for example by the sprite arrow, or a different `Icon`) | `review-tree-markup.test.ts:55-71` (no `<use>`; the exact `Icon ChevronDown small` markup, counted against the open branches) | **Caught** |
| Boundary moved back around the whole `CostTree`, or a placeholder fallback put back | `cost-tree-payload.test.ts:60-76`, `:116` (the empty-boundary regex), `:145` | **Caught** |
| Lucide read again at request time | Not representable: `IconSprite`'s input has no icon (type error). A `spriteShapes(...)` call moved into a render body would pass every test (SQR-567-12) | **Prevented by the type** for `IconSprite`. Module scope is a convention |

## Findings (new in this delta)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| SQR-567-10 | Minor | `src/components/features/cost-details/cost-tree.tsx:111-126` with `src/components/shared/tree-column-panel.ts:6-7` (`min-[1024px]:max-h-[calc(100dvh-…)]`); `src/components/shared/app-shell.tsx:125`; `src/app/globals.css:311-316` (no `scrollbar-gutter`) | PRF-567-01 residual; option A "no change to what the Lead sees" | From 1024 px, the panel in the shell is only its header plus a 16 px strip. When the list is revealed, it grows to its `max-h` (the window's height minus the top bar and `--s-4`). With `main`'s padding and the page head above it, the document then becomes taller than the window. On a row whose body is shorter than the window (the "not calculated" and "out of date" states: a heading and a notice), the shell has **no** vertical scrollbar, and one appears at the reveal. This was not so on `master`, where the 500 rows were in the first paint. It has been so since `6b9fba34` (option A). Round 1 missed it. | On a browser with classic scrollbars (the usual setting for desktop Chrome and Edge on Windows), the whole page shifts sideways by the scrollbar's width (about 15 to 17 px; about half that where `main` is centred with room to spare), or `main` narrows and re-wraps. This happens at least about 300 ms after the first paint, on rows whose figures are not current, for estimates with trees long enough to fill the window. The layout-shift score is small (roughly 0.01 or less), but the jump is visible. A headless measurement may hide scrollbars and not see it; I did not verify the Nightly runner's scrollbar mode. | Not a merge blocker. The options are for master and UX to choose from: (1) `html { scrollbar-gutter: stable; }` in `globals.css`, which is global and leaves a gutter on every page, so it is a UX call; (2) accept it and record it as a known side effect of option A next to the "late tree" and "no-JS" notes (round-1 SQR-567-07); (3) only if (1) is refused: from 1024 px, give the panel a `min-h` equal to its `max-h` when the tree certainly fills the window. That needs a row-count threshold, so it is the least preferred. Test: no unit test can see a scrollbar. If (1) is taken, an E2E at 1280 × 800 on a "not calculated" row, comparing `document.documentElement.clientWidth` before and after the reveal |
| SQR-567-11 | Info | `src/components/features/cost-details/cost-tree.tsx:111-117` | Edge cases; option A side effects | Two states of the panel while the list is not yet revealed. (a) Below 1024 px, a Lead who opens the closed panel in that window sees an empty panel with no loading cue. The list then pushes the body down by the full height of the list. This is user-initiated, but it is counted as a shift if the reveal comes more than 500 ms after the tap, which is plausible on a slow mobile link (500 rows are about 540 KB of HTML at 1,079 B per row). (b) Without script, the list stays in `<div hidden>`. The panel is now drawn titled "Parts tree" with nothing in it. At `353cdcdd` there was an empty placeholder; on `master` there was the full list. | Rare, and part of option A as accepted in round 1. | None required. If master wants (a) covered, a short status line as the fallback ("Loading the parts…") is the usual answer, but it changes what the Lead sees, which DL-776 ruled out. Record it with the round-1 notes |
| SQR-567-12 | Info | `tests/unit/icon-sprite.test.ts:30-41`; `src/components/shared/icon-sprite.tsx:48-54` | Test adequacy | (a) The "does not touch lucide while it draws" test does not check that `Reflect.set(Package, 'render', render)` succeeded. If lucide's export were ever non-writable (frozen), the set would fail silently and `not.toHaveBeenCalled()` would pass with no check made. This is a different point from SRS-567-16 (restoring the original outside a `finally`), which reviewer-standards owns. (b) "Call it once, at module scope" is a convention that no test enforces. A later `spriteShapes([...])` inside a component body would pass every test and bring back SQR-567-01. | None today: both callers are module-scope constants. | (a) `expect(Reflect.set(Package, 'render', render)).toBe(true)`, or `vi.spyOn`, which throws if it cannot replace (this also closes SRS-567-16). (b) Optional: a line in `source-conventions.test.ts` that `spriteShapes(` appears only in a `const … =` at the start of a line |

<details><summary>Detailed notes</summary>

### Why the body cannot move from 1024 px (apart from SQR-567-10)
`TREE_COLUMN_LAYOUT` = `min-[1024px]:grid min-[1024px]:grid-cols-[var(--tree-w)_minmax(0,1fr)] min-[1024px]:items-start`. The first track is a fixed length, so column 1's width does not depend on the panel's content. The sprite is `absolute`, so it is not placed in a grid cell. The panel is the first in-flow child (column 1) and the body is the second (column 2), as pinned at `cost-tree-payload.test.ts:133-135`. With `items-start`, the body's block position is the row's start, whatever the panel's height. The row may grow when the panel does, but `CostDetails` draws nothing after the layout, and `AppShell` draws nothing in flow after `main` (`app-shell.tsx:125-127`; the drawer is an overlay).

### Hydration of the moved boundary
`CostTree` is still a server component with no hook. The `<details>`'s `open` is not a React prop, so a tap that opens the panel before hydration is kept. The boundary's markers are inside the panel's `div`, and `$RC` replaces only the `<template>` between them. Nothing outside the boundary differs between the server and the client.

### Shared tree (workspace and review)
`git diff 353cdcdd..0a168346 -- src/components/shared/parts-tree-list.tsx src/components/features/estimate-review/` is empty. `SpriteIcon` is used only in `cost-tree.tsx:121` and `node-kind-sprite-icon.tsx:22`. The workspace tree and both review trees still draw lucide's `Icon` (pinned for the review tree by `review-tree-markup.test.ts:55-71`). `server-only` on the sprite files makes any future client import fail the build. That is the intended guard for NFR-009 on the shared routes. Its runtime effect is seen only by `next build` (CI), because the unit tests stub it.
</details>

## Reviewer-specific tables

### AC conformance (DEF-200 fix scope, and the screens the code reaches), at `0a168346`
| AC / requirement | Implemented in | Tested by | Result |
|---|---|---|---|
| DEF-200 option A: the 500 rows in their own Suspense boundary, after `notFound()`/`forbidden()` | `cost-tree.tsx:117-124` (boundary around the list); checks at `page.tsx:32-42`, unchanged | `cost-tree-payload.test.ts:60-76`, `:99-111`, `:113-128`, `:130-146` | Met. Column placement holds, and the copied height is gone. SQR-567-10 is a residual for short bodies with classic scrollbars |
| DEF-200 option B: fewer bytes per row, the same content | Unchanged in this delta, apart from the sprite's resolution moving to module scope | `cost-tree-payload.test.ts:149-276` (B cases; 1,150 B ceiling at `:273`) | Met |
| DEF-200 closing rule: cost-view TBT at most 200 ms (median of 5) | n/a (measured) | Nightly after `0a168346` (pending) | **Not read in this delta**; reviewer-performance |
| Cost view tree column (AQP-469 / DEF-113; DEF-136, DEF-137): a link per row, `aria-current` on the open row, closed panel below 1024 px, 320 px column, no figure | `cost-tree.tsx:64-83`, `:111-126` | unit as above; E2E `cost-details.spec.ts` in CI at `0a168346` (pending) | Met at code level. Below 1024 px the summary, with the open row's name, is now in the first paint |
| Kind icons in the cost tree equal SCR-05 and SCR-06 (NFR-018) | `node-kind-sprite-icon.tsx:20-25` | `cost-tree-payload.test.ts:240-263` (SRS-567-05) | Met |
| Lead and Admin review tree: unchanged except deltas A and B | No source change in this delta | `review-tree-markup.test.ts` (new, 6 / 6) | Met, and now pinned |
| Engineer workspace tree: the list id and `aria-controls` kept | No source change in this delta | `parts-tree-card.test.ts:280-300` (new) | Met, and now pinned |
| STD-08: one way to draw an icon; unnamed icons hidden | `icon-sprite.tsx:84-91`; `icon.tsx:12-17` | `icon-sprite.test.ts:51-68`; `source-conventions.test.ts:38-40` | Met. The `children` edge is SRS-567-18 |
| NFR-002: no figure in the cost tree | No new value | Existing cases; the CI cost-confidentiality scan | Met |

## Issues for other roles
- **master:** SQR-567-10 is a UX and global-CSS decision (`scrollbar-gutter`), or an accepted side effect to record. It does not block the merge. The round-1 note stands: the `PartsTreeList` reach (SQR-567-05) is safe.
- **reviewer-performance:** SQR-567-10 is a layout shift that a headless runner may not show. Please weigh it with PRF-567-01's closure.
- **qa-engineer:** in the N re-verification, check one "not calculated" row with a long tree at 1280 px in a browser with classic scrollbars, before and after the reveal. Below 1024 px, also open the panel in the first second once.
- **developer:** if the head moves for another reason, SQR-567-12 (a) and SRS-567-16 are one change (`vi.spyOn`), and the `Boolean(children)` fix for SRS-567-18 is one line plus one test.

## Hand-off
- Status: COMPLETE
- Verdict: APPROVE WITH COMMENTS. New findings: Blocker 0, Critical 0, Major 0, Minor 1 (SQR-567-10), Info 2 (SQR-567-11, SQR-567-12). Round 1: SQR-567-01, 02, 03 (a) to (c) and 09 closed
- Artefacts written/updated: `docs/06-reviews/AQP-567/quality-delta-1.md` (records worktree, not committed)
- Jira / GitHub updates: PR #1115 review COMMENT 6351227677 (https://github.com/sankumar76/Accucut-Quotation/pull/1115#pullrequestreview-6351227677); AQP-567 Jira comment 15114. The `review:quality-approved` label was already on the PR and is unchanged
- Open questions: none
- Risks raised: none new (SQR-567-10 is for master and UX to rule on)
- Recommended next agent: orchestrator. Merge terms from the quality side are met once CI on `0a168346` is green; reviewer-performance's delta and the Nightly read still decide PRF-567-01
