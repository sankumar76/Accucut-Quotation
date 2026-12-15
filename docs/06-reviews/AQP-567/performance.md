# Review Report — AQP-567 (DEF-200, PR #1115) — Performance

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Review round | 1 |
| Base…branch | `master...fix/AQP-567-cost-tree-hydration` (base `4ccfe42c`, head `6b9fba3498855e25c3e8086e0b31522ec6785882`, commits `98448b48` part A and `6b9fba34` part B) |
| Commit reviewed | `6b9fba34` |
| Date | 2026-12-15 |
| **Verdict** | **REQUEST CHANGES** (one Major, PRF-567-01; a one-line fix) |

## Summary
Parts A and B do what DL-776 asked and the measurements agree. The cost view's hydration long task in the framework chunk fell from 145 to 152 ms in all 5 baseline reports to 54 to 117 ms in the 5 reports of the pre-merge Nightly; the median TBT is 88 ms against 105.5 ms at the same runner speed (benchmarkIndex 2,839); the document is 419 KB smaller; LCP is about 55 ms earlier; the three Stage 11b figures are confirmed. **One thing the PR's reasoning got wrong:** `fallback={null}` does not mean "nothing shifts". For a 500-row tree React sends the boundary after the shell, with nothing in its place, so the row's body paints first and is pushed down when the tree arrives. The Nightly measured it: 2 of 5 cost-view reports have a layout shift of 0.048 on `div[data-cost-body]`; all 5 baseline reports have none. The fix is a placeholder as the fallback. DL-780 (c)(i) is **not met** on my side until PRF-567-01 is fixed or waived by the delivery lead (CLAUDE.md §9 (3)). The TBT argument asked for in DL-781 is given below.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 |
| Minor | 1 |
| Info | 4 |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Diff read in full | `gh pr diff 1115`, `git diff 4ccfe42c...6b9fba34 -- src` in the `def200` worktree | 7 files, none outside `src/components/` and `tests/unit/` |
| Unit test of the PR | `node node_modules/vitest/vitest.mjs run tests/unit/cost-tree-payload.test.ts` (one file) | 11 of 11 passed |
| Per-row size | the test's own constants: 832,808 B / 500 = 1,666 B; 539,400 B / 500 = 1,079 B | agree with the Dev Record and with the test's 1,150 B ceiling |
| React behaviour of a dehydrated boundary | read `node_modules/react-dom/cjs/react-dom-client.development.js` 19.3.1, lines 11215 to 11290, 11535 to 11580, 18008 to 18016 | see TBT argument, section 1 |
| CI run 49512035002 (head `6b9fba34`) | `gh run view 49512035002 --json ...` and `--log`, Stage 11b | all 7 jobs success; figures in section 2 |
| Baseline for Stage 11b | `gh run view 49474755090 --log` (master `4ccfe42c` push CI) | 196,900 / 169,040 / 170,609 B exactly |
| Nightly 49520539684 (`workflow_dispatch`, branch `fix/AQP-567-cost-tree-hydration`, head `6b9fba34`) | `gh run view`, job log of "Lighthouse reference run", and the `lighthouse-reports` artifact (30 reports, read with a script kept outside every worktree) | finished; section 4 |
| Baseline Lighthouse | artifact of Nightly 48479424231 (`workflow_dispatch`, `master` `e441cb92`, the H1 reading) read the same way | section 1 table |
| Not run | any browser, `next build`, local Lighthouse, E2E | by rule |

## 1. Code-level argument that TBT drops on `/estimates/[code]/costs/[slNo]`

**Setting.** `lighthouserc.cjs:20,72-74` (mobile, 360 px, `throttlingMethod: 'simulate'`, `cpuSlowdownMultiplier: 4`) and `lighthouserc.cjs:90` (`total-blocking-time` median of 5, at most 200). In simulate mode the observed tasks are scaled up, so a task of about 12.5 ms of real time counts as over 50 ms. That is why a handful of 20 to 40 ms tasks matter.

**Where the long tasks came from before** (DEF-200 file, "Cause"; the H1 baseline reports, 5 of 5 alike):
1. One framework-chunk task (`257mghfoz-7do.js`) of 145 to 152 ms: React hydrating the whole page in the root pass, so all 500 rows with it. The root's hydration is not time-sliced. Per row: about 13 to 15 host fibers, plus a client `Icon` component for the kind icon and another for each branch arrow; the Dev Record counts about 700 client icon components in total.
2. Inline-script tasks of 57 to 70 ms (the `self.__next_f.push` chunks, 865 KB of payload), and unattributable tasks of 63 to 209 ms (HTML parse, style, layout of 1.85 MB).

**What the code does now, and why each step cuts a task:**
- **A. The boundary** (`src/components/features/cost-details/cost-details.tsx:208-210`). In the react-dom 19.3.1 that this repo pins (`package.json:38-39`), when hydration reaches a complete dehydrated boundary (`<!--$-->`), `updateSuspenseComponent` gives it lane `536870912` (the offscreen lane) and returns `null`, so its children are skipped in the root pass (`react-dom-client.development.js:11262-11266`). A boundary that is still pending (`<!--$?-->`) is skipped too, with a retry whose lane is also `536870912` (`:11245`, `:11557-11560`). `performWorkOnRoot` time-slices every render whose lanes have none of bits 1 to 64 (`0 === (lanes & 127)`, `:18011`), and `536870912` is outside them. So the 500 rows leave the root's task and are hydrated in slices that yield to the browser at React's 5 ms frame. Under the 4x scaling a 5 ms slice is about 20 ms, under the 50 ms line, so it adds nothing to TBT. I verified this by reading the source; I did not run a browser.
- **A, the streaming order.** The PR's own test (`tests/unit/cost-tree-payload.test.ts`, "as the server streams it") shows that for 500 rows React outlines the boundary: the shell holds `<!--$?-->` and the row's body, and the tree follows with `$RC`. So the browser's HTML parse is also split in two, with the part the Lead came for first.
- **B. No client component in the tree** (`cost-tree.tsx:67`, `:112`; `node-kind-sprite-icon.tsx:17-24`; `icon-sprite.tsx:63-72`). The tree subtree is now host elements only: nothing for React to call on the client (about 700 component calls to 0), no ref or effect to run at commit, and, because the arrow element is one shared object, the flight payload can write it once and refer to it. The HTML is 35 % smaller per row and the payload 18 % smaller.

**Measured, same runner class (benchmarkIndex 2,742 to 2,876 before, 2,748 to 2,876 after), 5 reports each:**

| Cost view `/estimates/Q-2099-0002/costs/1.1.1`, Wi-Fi profile | Before (Nightly 48479424231, `master` `e441cb92`) | After (Nightly 49520539684, `6b9fba34`) |
|---|---|---|
| TBT, 5 runs (ms) | 105.5, 119.8, 105.3, 238.8, 81.5 | 221.5, 88.0, 55.0, 84.5, 151.0 |
| **TBT median** | **105.5** | **88.0** |
| Framework-chunk long task, per run (ms) | 146, 146, 145, 149, 152 | 66, 117, 115, 54, 55 (mean 148 down to 81) |
| Longest raw main-thread task (ms) | 36, 37, 36, 52, 38 | 41, 38, 38, 47, 38 |
| Style and layout, per run (ms) | 186, 179, 182, 188, 185 | 220, 209, 210, 219, 225 |
| Script evaluation, per run (ms) | 298, 334, 270, 298, 338 | 270, 258, 269, 277, 260 |
| LCP median (ms) | 374 | 319 |
| Document, uncompressed (KB) | 1,850 | 1,431 (-22.6 %) |
| Layout shift, per run | 0, 0, 0, 0, 0 | 0, 0.048, 0.048, 0, 0 (**PRF-567-01**) |

**What is guaranteed and what is not.**
- *Guaranteed by the code (high confidence, about 90 %):* the 500 rows are no longer hydrated inside the root's task, and no row runs a client component on hydration. The measured framework-chunk task shrinking by about 45 % agrees with that.
- *Not guaranteed:* the median of 5 stays at or under 200 ms on a slow runner. Size alone does not give it: the document fell 22.6 %, but the long task fell about 45 %, which is the slicing, not the bytes. What is left is not touched by A and B: the unattributable parse and layout tasks (68 to 188 ms in the after reports, as before), the inline-script tasks of 54 to 79 ms (the payload is only 18 % smaller), and the work of laying out 500 rows. Style and layout rose about 33 ms in all 5 reports (non-overlapping with the baseline's 5), which fits `<use>` making a shadow tree for each icon, plus the second layout pass of the late tree; this is a different master head and a different day, so I call it likely, not proven. One of the 5 after-reports is still at 221.5 ms (the baseline's tail was 238.8), so a single run can still exceed 200; the median needs 3 of 5.
- *Slow-runner sensitivity (estimate).* The 8 failing runs in the DEF-200 file are at benchmarkIndex of about 2,000 and read 203 to 249 ms, against about 105 ms at 2,800 for the same code, so the page roughly doubles its TBT for a runner 30 % slower. This Nightly ran at 2,839 and cannot test that case. If the median gain (-17 %) were all there is, 203 to 249 would become about 170 to 205, and some runs would still miss; the larger drop in the long task (-45 %) points to a better result than that. **My confidence that the cost view's median is at or under 200 ms on a comparable runner at benchmarkIndex of about 2,000 is about 65 to 70 %.** It is a good bet, not a proof, which is why DEF-200's closing rule (a pass at the frozen head plus two Nightlies) should stay as written.

## 2. The three Stage 11b figures (CI run 49512035002, head `6b9fba34`, job "Stages 1 to 11b")

| Route | This PR | Master `4ccfe42c` (push CI 49474755090) | Change | Room |
|---|---:|---:|---:|---|
| `/estimates/[code]` | 196,933 B | 196,900 B | **+33 B** | 3,067 B under the 200,000 B limit; **67 B under DL-613's 197,000 B ceiling** |
| `/estimates/[code]/costs/[slNo]` | 169,040 B | 169,040 B | 0 | 30,960 B |
| `/estimates/[code]/export` | 170,609 B | 170,609 B | 0 | 29,391 B |

All three confirmed (log lines `PASS /estimates/[code] gzip 196,933`, `.../costs/[slNo] gzip 169,040`, `.../export gzip 170,609`; "all 24 rows are within their limit"). The figures are exact on both sides, and the two unchanged routes match to the byte, so the build is deterministic and the +33 B is real, not noise.

**Is +33 B explained by the diff? Yes (by reasoning; I did not build).** The cost view is a server page, so it adds nothing to the client. The sprite files are imported only from `cost-tree.tsx` (`node-kind-sprite-icon.tsx` says so at lines 7-10). The two shared files that client islands do import changed by a few tokens: `parts-tree-list.tsx` (the `readOnlyArrow` prop threaded through `PartsTreeList` and `BranchItem` at `:53`, `:80`, `:118`, `:144`, `:156`, `:169`, `:177`, the conditional `id` at `:154`, `EMPTY_ARROW_CELL` at `:72`) and `node-kind-icon.tsx` (`:24-26`, exported constants that the minifier inlines). That is on the order of 300 to 400 raw bytes, and the repeated words compress against `ARROW_CELL`, so about 33 B gzip is what I would expect (estimate). It reaches `/estimates/[code]` through `tree-panel.tsx` and `review-tree-editor.tsx`.

**Is the margin a risk?** Yes, to note (PRF-567-02): 67 B is the whole margin to DL-613's ceiling, and any further client change on that route will cross it. The 200,000 B Stage 11b limit that fails the build has 3,067 B left, so nothing breaks, but "a ceiling is not raised without the delivery lead's word" (DL-780 (a3)). DL-780 (c)(4)(iv) (no other product-code PR before G8) protects it. The figure on N should be the same 196,933 B as long as `master` does not move (the branch is 0 behind).

## 3. Regressions and reach: every user of `parts-tree-list` and `node-kind-icon`

| Place | What #1115 changes there | Result |
|---|---|---|
| Cost view, SCR-07 (`cost-tree.tsx`) | sprite icons, open-row look on one row, Suspense boundary | Items below. One finding: PRF-567-01 |
| Lead/Admin review page `/estimates/[code]`, SCR-06 (`review-tree.tsx`, `review-tree-editor.tsx`) | none of the sprite: `readOnlyArrow` is not passed, so the lucide chevron stays; the nested `<ul>` loses its `id` (`parts-tree-list.tsx:154`); the empty leaf cell loses `flex items-center justify-center` (`:72`, `:84`) | No consumer of the id exists: `grep` of `src` and `tests` finds `parts-tree-branch` only in `parts-tree-list.tsx`, the interactive-tree tests and the new test; `aria-controls` is written only by the arrow button, which a read-only tree does not have. The leaf cell is a grid item (`grid-cols-[auto_minmax(0,1fr)]`), which is blockified, so its `min-h` and `w` still apply and it has no children to centre. The PR's test pins the size classes. No effect on layout (by reading). Bundle: the 33 B above |
| Engineer's workspace tree, SCR-05 (`tree-panel.tsx`, `tree-row-face.tsx`) | `PartsTreeList` interactive: `id` still written (`interactive` is true), arrow button unchanged; the kind icon is still `NodeKindIcon` (lucide) | Nightly route `/estimates/Q-2099-0001` (the Engineer's workspace): TBT median 41.5 ms against 44.7 ms before, CLS 0.011 in all 5 reports both before and after. No regression |
| Tree legend (`tree-legend.tsx`), add-node menu (`add-node-menu-panel.tsx`) | `node-kind-icon.tsx` only exports its tile, tint and stroke constants (`:24-26`, `:30`, `:32`) | No change in output |

**Sprite, once per document and where it is needed.** `CostTree` is the only caller of `IconSprite` (`cost-tree.tsx:102`) and `CostDetails` draws one `CostTree`, so there is one sprite per cost-view document, written before the `<details>` panel and so present when the panel is closed (`:99-101` says why). The test counts one `<g id>` per shape, no repeat, and that every `<use href="#...">` has its target. No other page draws the sprite IDs (`grep` of `IconSprite|SpriteIcon|NodeKindSpriteIcon` finds only the cost tree), so there is no duplicate ID on any page. The sprite is `position: absolute`, 0 by 0, `aria-hidden` (`icon-sprite.tsx:42`), so it is not a flex or grid item of `TREE_COLUMN_LAYOUT` and adds no row or gap.

**CSP.** `src/lib/security/csp.ts:77-90`: `<use href="#id">` is a reference inside the same document, not a fetch, so `img-src 'self' blob:` and `default-src 'self'` do not apply. The new markup has no inline `style` attribute (width and height are attributes, the sprite's `absolute` is a Tailwind class), no inline script and no `<style>`. Nothing in `script-src`, `style-src` or `style-src-attr` is touched.

**Accessibility.** The icon keeps `role="img"`, `aria-label` and `<title>` (`node-kind-sprite-icon.tsx:20-22`), as `NodeKindIcon` had for a labelled icon; the chevron has no name and sits in an `aria-hidden` cell (`parts-tree-list.tsx:87`); the sprite is `aria-hidden`. `currentColor` reaches the shape through `<use>` (the shadow tree inherits from the `<use>` element), so the tile's `text-*` colour still applies. Per-row check by the PR's test: the visible text of every link equals `slNo label`, kind name and `data-node-kind` are present.

**Layout shift from the boundary: see PRF-567-01.** `costs/[slNo]` has no `loading.tsx` (DL-780 evidence (2)), so nothing else holds the tree's place.

**JS budget for `/estimates/[code]`:** +33 B, explained above (PRF-567-02).

## 4. The Nightly read (run 49520539684)

Read at the start of this review (finished) and again at the end (unchanged). `workflow_dispatch` on `fix/AQP-567-cost-tree-hydration`, head `6b9fba3498855e25c3e8086e0b31522ec6785882`, which is the PR head, so the read counts (DL-781).

| Item | Result |
|---|---|
| benchmarkIndex | median **2,839**, 9.4 % from B0 2,595: comparable (at least 1,946). Slow 4G profile (report only) 2,792. The read is valid, not "unread" |
| Cost view TBT, median of 5 | **88 ms** (values 221.5, 88.0, 55.0, 84.5, 151.0); limit 200: pass. LCP median 319 ms (limit 2,000) |
| `/masters/customers` TBT, median of 5 | **92.3 ms** (133.5, 11.0, 128.0, 92.3, 59.0); pass. The baseline reading was 31.8 ms (23, 21.5, 50.5, 31.8, 161); PR #1115 changes nothing that this route loads (same JS figure in Stage 11b), so I read the difference as the spread of a 3.4 MB page, not a regression |
| Other Wi-Fi routes TBT | `/about` 0, `/assign` 0, `/estimates/Q-2099-0001` 42 (41.5 in the reports), `/queue` 3 |
| CLS, cost view | median 0, but **2 of 5 reports 0.048** (baseline: 0 in 5 of 5). Both on `div[data-cost-body]`. **PRF-567-01** |
| CLS, "review page" | The Nightly measures `/estimates/Q-2099-0001` as the Engineer (the workspace), not the Lead's review page: 0.011 in 5 of 5, identical to the baseline. The Lead's review page has no Nightly route (PRF-567-05) |
| Jobs | "Capacity and latency (NFR-010, NFR-011)" success (13m26s); "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" success (3m50s); "Warm the Playwright cache" success; "Lighthouse reference run" success (its assertions passed); "CI feedback time" failure (the only allowed red, DL-762 (b)) |

DL-780 (c)(4)(ii) (cost view at most 200 ms, median of 5, comparable runner): **met**. DL-780 (a4)(ii) (CLS no worse than before): **median equal, but two reports are worse**; the master's reading, with PRF-567-01.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| PRF-567-01 | **Major** | `src/components/features/cost-details/cost-details.tsx:208` (`<Suspense fallback={null}>`), with the grid at `src/components/shared/tree-column-panel.ts:13` and the comment at `cost-details.tsx:203-207` | DL-780 (a4)(ii) "CLS no worse than before"; Core Web Vitals CLS good at most 0.1 (assumed, PRF-567-04); AQP-452 layout | For 500 rows the boundary is larger than React's chunk size, so React sends the shell first with `<!--$?-->` and the tree after it with `$RC` (the PR's own test, "as the server streams it", asserts exactly this). The fallback is `null`, so the shell has nothing in the tree's place. The row's body paints first and moves when the tree arrives. **Measured:** Nightly 49520539684, 2 of 5 cost-view reports, layout shift 0.048 on `div[data-cost-body]`; the baseline has none. **Below 1024 px** the closed panel's summary (about `--control-h` plus border and gap) is inserted above the body: 0.048 of a 360 x 800 viewport. **From 1024 px** (the Lead's normal screen; Lighthouse does not emulate it, so this is an estimate) the grid is `grid-cols-[var(--tree-w)_minmax(0,1fr)]` with auto-placement, so a lone body sits in the 320 px first column and jumps to the second when the tree arrives, and its width changes too; I estimate a score well over 0.1 for a frame painted in between. The tree is 540 KB of HTML and the page about 1.4 MB uncompressed, so on a real network the shell will almost always paint before the tree. The comment "its fallback is never drawn" is wrong for this size | A visible jump of the whole page body on every load of the cost view on the Lead's desktop; CLS goes from 0 to 0.048 (measured, phone) and likely above 0.1 (desktop, estimate). It also contradicts the design intent in DL-780 ("nothing should shift") | Give the boundary a placeholder that holds the tree's place, so the grid keeps column 1 and the phone keeps the summary's height: `<Suspense fallback={<div aria-hidden="true" className="min-h-[calc(var(--control-h)+2px)]" />}>` (the `2px` is the panel's border). Alternatively, or as well, `min-[1024px]:col-start-2` on `data-cost-body`. Correct the comment. Add to the PR's test an assertion that the shell part of the stream contains the placeholder. On re-review: no layout shift in 5 of 5 cost-view reports of a Nightly on the new head. The change does not touch TBT work, so a re-dispatched Nightly is for the CLS and for DL-781's "the head read is the head squashed" |
| PRF-567-02 | Minor | `src/components/shared/parts-tree-list.tsx:53,72,80,118,144,154,156,169,177`; `src/components/shared/node-kind-icon.tsx:24-26` | NFR-009 (JS budget), DL-613 ceiling 197,000 B, DL-780 (a3) | `/estimates/[code]` first-load JS is 196,933 B gzip: +33 B, 67 B under the 197,000 B ceiling. The cause is the shared-component edits above (estimate; no build run). The sprite itself is server-only and costs nothing here | A margin of 67 B: any client change on this route before G8 crosses the ceiling. No effect on the 200,000 B limit (3,067 B left) | None for this PR. Keep DL-780 (c)(4)(iv) (no other product-code PR before G8) and re-read the figure on N. If bytes are needed later: `readOnlyArrow` could be passed through context-free by making the read-only tree a separate small component, but that is not worth doing now |
| PRF-567-03 | Info | `tests` (n/a); evidence in Nightly 49520539684 against 48479424231 | DEF-200 closing rule (DL-652 (6)); NFR-009 | The measured TBT gain is modest next to the run-to-run spread: median 88 against 105.5 ms (-17 %), tails 221.5 and 238.8. The framework-chunk long task fell by about 45 %, but style and layout rose about 33 ms in 5 of 5 reports, and the unattributable parse and layout tasks (68 to 188 ms) are as before. The Nightly ran at benchmarkIndex 2,839 and cannot show the slow-runner case that produced the 203 to 249 ms readings | The pass is real, but it does not prove the fix at a runner speed of about 2,000. The page's remaining cost is laying out 500 rows, which only option C (draw fewer rows) removes, and that was not offered to the delivery lead (DL-776) | None. Do not close DEF-200 on this read: keep the rule "a pass at the frozen head plus the next two `master` Nightlies" |
| PRF-567-04 | Info | `docs/02-product/prd.md`, `docs/standards/coding-standards.md` (no CLS figure in either; `grep -w CLS` finds none) | NFR gap | The PRD gives no CLS budget. Owner: product-manager. Assumption used: DL-780 (a4)(ii) "no worse than before", and the web-vitals "good" line of 0.1 | The Major above is judged on "no worse than before" and a visible jump, not on a stated NFR | Product-manager to decide whether a CLS line belongs in NFR-009 |
| PRF-567-05 | Info | `lighthouserc.cjs:35-40` | DL-780 (a4)(ii) | The "review page" CLS the ruling asks for is not measured by any Nightly route: `/estimates/Q-2099-0001` is the Engineer's workspace. The Lead's `/estimates/[code]` has only decision 4's 1 and 53 row reading (PRF-G8-01, DL-719) | The review page's only change is neutral (no sprite there, id and leaf-cell class), so I expect no change, but it is not measured | Master to read DL-780 (a4)(ii) as the workspace route plus my reading of the diff, or ask QA for one Lead-role read on N. No action for the developer |
| PRF-567-06 | Info | `src/components/shared/icon-sprite.tsx:29-37` | Maintainability (reviewer-quality's area) | `iconNodeOf` calls the `render` function of lucide's `forwardRef` object and reads `props.icon.node` from the element it returns. It depends on lucide's internals; the test `gives each kind the lines lucide draws for it` guards it and the error text says what broke. The cost is five calls per request | No performance effect | For reviewer-quality. A lucide upgrade after G8 will show it in the unit test |

<details><summary>Detailed notes: PRF-567-01 fix</summary>

**Current** (`cost-details.tsx:208-210`)
```tsx
<Suspense fallback={null}>
  <CostTree ... />
</Suspense>
{body}
```
**Suggested**
```tsx
// Holds the tree's place in the shell: React sends a boundary of 500 rows after the shell, and with nothing here the body paints in the tree's column and then moves.
<Suspense fallback={<div aria-hidden="true" className="min-h-[calc(var(--control-h)+2px)]" />}>
  <CostTree ... />
</Suspense>
{body}
```
The placeholder is a flex item below 1024 px (same gap as the panel) and the grid's first-column item from 1024 px, so `data-cost-body` stays in its column and at its height. React removes it when the tree arrives. It is hidden from assistive technology. The summary's text can wrap on a phone, so its height may be larger than the placeholder's minimum; that gives a small residual shift only in that case.
</details>

## Reviewer-specific tables
**NFR impact**

| NFR | Risk | Findings |
|-----|------|----------|
| NFR-009 TBT at most 200 ms (median of 5) on the cost view | Reduced: framework-chunk long task about -45 %, median 88 against 105.5 ms; not proven at a runner speed of about 2,000 | PRF-567-03 |
| NFR-009 LCP at most 2,000 ms | None: 319 ms (was 374) | n/a |
| NFR-009 first-load JS per route (200,000 B limit, DL-613 ceiling 197,000 B on `/estimates/[code]`) | Low for the limit; **67 B** to the ceiling on `/estimates/[code]` | PRF-567-02 |
| NFR-009 / Core Web Vitals CLS (no stated figure) | **Measured regression 0 to 0.048 in 2 of 5 reports**; desktop likely worse | PRF-567-01, PRF-567-04, PRF-567-05 |
| NFR-010, NFR-011 (capacity and latency) | None: job success on the head | n/a |
| NFR-002 (cost confidentiality) | Not in my area; the diff adds no value to the page | n/a |

## Previous Findings (re-review only)
Not applicable (round 1).

## DL-780 (c) status on the performance side
- **(c)(i), "reviewer-performance's check is posted with no open Blocker, Critical or Major":** **not met while PRF-567-01 is open.** The TBT argument DL-781 asked for is given (section 1). The fix is one line plus a test. A new head means CI on the exact head and a Nightly read of that head again (DL-781). If the delivery lead would rather accept PRF-567-01 as it is, that is their word to give (CLAUDE.md §9 (3)); I do not waive it.
- **(c)(ii), cost view at most 200 ms:** met on Nightly 49520539684 (88 ms, benchmarkIndex 2,839).
- **(c)(iii), the three Stage 11b figures read by hand:** met: 196,933 B, 169,040 B, 170,609 B.

## Hand-off
- Status: COMPLETE
- Verdict: REQUEST CHANGES. Blocker 0, Critical 0, Major 1, Minor 1, Info 4
- Artefacts written/updated: `docs/06-reviews/AQP-567/performance.md` (not committed); PR #1115 review comment with the verdict
- Jira / GitHub updates: PR #1115 review (comment). No Jira comment posted: the brief did not ask for one (the orchestrator posts the summary on AQP-567)
- Open questions: none
- Risks raised: PRF-567-01 (CLS from `fallback={null}` on an outlined boundary); PRF-567-02 (67 B room to the 197,000 B ceiling)
- Tooling gaps: no browser by rule, so the desktop CLS and the hydration slices are read from source and from the Nightly's reports, not observed; no `next build`, so +33 B is explained, not rebuilt
- Recommended next agent: developer, to apply the placeholder fallback and extend the stream test; then orchestrator to dispatch one Nightly on the new head and re-run required checks; reviewer-performance for a delta re-review (CLS in 5 of 5 reports, TBT median still at most 200 ms)
