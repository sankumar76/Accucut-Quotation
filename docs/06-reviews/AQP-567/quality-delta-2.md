# Review Report — AQP-567 (DEF-200) — Quality, delta 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | 3 (delta re-review of `quality-delta-1.md`) |
| Base…branch | `0a168346..878121f2` on `fix/AQP-567-cost-tree-hydration` (PR #1115) |
| Commit reviewed | **`878121f2c4c9f5f5c4a4e59d93ad030a43364a63`** (PR head and the local worktree head when this report was written; worktree clean) |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS** (quality area). SQR-567-10 is closed. No Blocker, Critical or Major. One new Minor (SQR-567-13) and one Info (SQR-567-14). Code-level review only: CI on `878121f2` was still running when this was written |

## Summary
The commit adds one rule, `html:has([data-cost-tree]) { scrollbar-gutter: stable; }` (`src/app/globals.css:370-372`), and one unit test file with 4 tests. It follows the coordinator's ruling (A'): the rule applies only to routes that stream the tree, it is not global, and it adds no client JS. The rule removes the sideways jump in SQR-567-10. The mark it keys on is in the streamed shell, outside the list's Suspense boundary, so the gutter is reserved from the first frame. Existing tests already pin that position, and the new tests pin the rule and where the mark is written.

There is one new side effect. On the cost view only, below 1024 px, with classic scrollbars, opening the menu drawer now moves the page behind the scrim sideways by the scrollbar's width. Radix's scroll lock adds a margin for a scrollbar that the reserved gutter already covers (SQR-567-13, Minor). Scoping the rule to `min-width: 1024px` fixes this. That is also the only width at which SQR-567-10 occurs.

| Severity | Count (new in this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (SQR-567-13) |
| Info | 1 (SQR-567-14) |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Delta and head | `git show --stat 878121f2`, `git show 878121f2`, `gh pr view 1115 --json headRefOid,labels,statusCheckRollup` | 1 commit, 2 files (`src/app/globals.css` +5, `tests/unit/cost-view-scrollbar-gutter.test.ts` +81). PR head `878121f2`. CI: "Stages 1 to 11b" and E2E shards 1 to 5 **in progress** (not read as green) |
| Unit: `tests/unit/cost-view-scrollbar-gutter.test.ts` (new) | `npx vitest run <file> --testTimeout=120000` | **4 / 4 passed** |
| Unit: `tests/unit/cost-tree-payload.test.ts` (pins the mark in the streamed shell) | same | **15 / 15 passed** |
| Where the mark is written and read | Grep for `data-cost-tree` over `src/` and `tests/` | Written only at `cost-tree.tsx:111`, on `<details>`, outside `<Suspense>` (`:117-124`). Read by the new rule, `cost-details.spec.ts:225,245` (E2E) and four unit files |
| First paint of the route | Read of `costs/[slNo]/page.tsx` and a search for `loading.tsx` under `src/app` | No `loading.tsx` anywhere under `src/app` (deliberate, TD-06, `page.tsx:29`). The page awaits its reads and then renders `CostDetails`, so the shell (with the mark) is the first HTML of `main`. The only streamed part is the list |
| Scroll container | Read of `layout.tsx:38-41`, `app-shell.tsx:119-128`, `globals.css:311-316`, `header.tsx:22` | `html` and `body` have no overflow or height classes. The header is `sticky`, the side nav is a sticky `aside` with its own `overflow-y-auto`, and `main` is in flow. The document is the scroller, so `scrollbar-gutter` on `html` applies to the viewport |
| Scroll-lock interaction | Read of `react-remove-scroll-bar` 2.3.8 `dist/es2015/utils.js` and `component.js`; `menu-drawer.tsx`, `account-menu-panel.tsx`, `sheet.tsx`, `use-close-drawer-on-desktop.ts`; `layout.tsx:30-31` | `gap = innerWidth - documentElement.clientWidth`, then `body[data-scroll-locked] { overflow: hidden !important; margin-right: <gap>px !important }`. No handling of `scrollbar-gutter` in the library. On the cost view, only the menu drawer (Radix `Sheet`, below 1024 px) locks scroll. The account menu is `modal={false}`. See SQR-567-13 |
| Browser support | `package.json` (no `browserslist`), `postcss.config.mjs` (Tailwind's PostCSS plugin only), PRD NFR-019 | NFR-019: the latest and the previous major versions of Chrome, Edge, Firefox and Safari. `:has()` is supported in Chrome and Edge 105+, Firefox 121+ and Safari 15.4+. `scrollbar-gutter` is supported in Chrome and Edge 94+, Firefox 97+ and Safari 18.2+, and Safari draws overlay scrollbars by default. Every browser in NFR-019 supports both. A browser without support ignores the rule and behaves as at `0a168346`. `:has()` is already used in `globals.css:380` and in many `has-[…]` classes |

No browser, `next build`, Playwright, E2E or Lighthouse was run, as the brief requires. Only one vitest process ran at a time.

## Previous Findings (re-review)
| ID | Delta-1 severity | Status at `878121f2` | Evidence |
|----|------------------|----------------------|----------|
| SQR-567-10 | Minor | **Closed** (by option (1), scoped, under the coordinator's ruling A') | **Does the rule stop the shift?** Yes. With `scrollbar-gutter: stable` on the root, the viewport keeps the scrollbar's room whether or not a scrollbar is drawn (root `overflow` is `visible`, which the viewport treats as `auto`, and `stable` applies there). When the list's reveal makes the document taller than the window, the bar is drawn in the room already kept, so `documentElement.clientWidth`, `main`'s width and its centring do not change. **Is the mark in the first paint?** Yes. `data-cost-tree` is on the `<details>` at `cost-tree.tsx:111`, outside `<Suspense>`, and `page.tsx` has no `loading.tsx`. The rule is in `globals.css`, which is render-blocking, so it applies from the first frame. That position is pinned by `cost-tree-payload.test.ts:71-73` (not inside the boundary, and before it), `:116` (the streamed shell holds `<details data-cost-tree="">` around an **empty** boundary) and `:124` (the streamed aside has no mark). **Residuals the developer states:** a permanent gutter strip on the whole cost-view document with classic scrollbars, and a width change on soft navigation into or out of the cost view when the other page has no scrollbar. Both are accepted under A'. A navigation is user input, so it is not counted as a layout shift. A new side effect below 1024 px is SQR-567-13 |
| SQR-567-11, SQR-567-12 | Info | Unchanged, still true | No source change in `cost-tree.tsx` or `icon-sprite*` in this delta |
| SRS-567-16, SRS-567-18 (standards, concurred in delta 1) | Info | Unchanged | Not in this delta |

### Would the tests catch the regressions the brief names?
| Regression | Test that goes red | Judgement |
|---|---|---|
| The mark moved inside the Suspense boundary (for example, onto the list's `<nav>` or a wrapper inside `<Suspense>`) | `cost-tree-payload.test.ts:71` (the mark is not inside the boundary), `:73`, `:116` (the shell regex needs the mark on `<details>` around an empty boundary), `:124` (no mark in the aside). If the mark moves into `parts-tree-list.tsx`, the new test at `cost-view-scrollbar-gutter.test.ts:70-80` also fails (only `cost-tree.tsx` writes it) | **Caught**, but **not by the new file's "first paint" test** (`:61-68`): it uses `renderToStaticMarkup`, which does not stream and writes the mark the same way inside or outside the boundary. See SQR-567-14 |
| The mark removed, or written twice | `cost-view-scrollbar-gutter.test.ts:65` (exactly one) | **Caught** |
| The rule made global (`html { … }`, `:root`, `html, html:has(…)`, a nested `@media` inside `html`) | `:46-52`. `rulesOf` finds every rule whose declarations contain `scrollbar-gutter`, and the selector must be exactly `html:has([data-cost-tree])` | **Caught**. I traced `rulesOf` against `@layer base { html { … } }` and `@custom-variant … { @media … { @slot; } }`. Both are parsed as inner rules, with no false match and no rule missed |
| A second gutter rule (in `globals.css`, another `.css`, an inline style or a Tailwind `[scrollbar-gutter:…]` class) | `:48` (exactly one rule in `globals.css`); `:54-59` (no other `.ts`, `.tsx` or `.css` under `src/`) | **Caught**. Gaps (trivial): `.js`, `.mjs` and files outside `src/` (for example `public/`) are not scanned |
| The value changed (`stable both-edges`, `auto`) | `:52` (`^scrollbar-gutter:\s*stable;?$`) | **Caught** |
| The Lead's review tree gets the mark | `:70-75` | **Caught** |

## Findings (new in this delta)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| SQR-567-13 | Minor | `src/app/globals.css:370-372`, with `src/components/shared/menu-drawer.tsx:22-23` (Radix `Sheet`) and `node_modules/react-remove-scroll-bar` 2.3.8 `dist/es2015/utils.js` (`getGapWidth`) | Edge cases; ruling A' "no change to what the Lead sees" beyond the fix | Below 1024 px the menu is a Radix `Sheet` drawer. When it opens, Radix's scroll lock measures `gap = window.innerWidth - document.documentElement.clientWidth` and sets `body { overflow: hidden !important; margin-right: <gap>px !important }`. With `scrollbar-gutter: stable` on `html`, `clientWidth` leaves out the reserved gutter even when no bar is drawn, so `gap` is the bar's width. The viewport's gutter also stays when `overflow` becomes `hidden` (`stable` applies to `hidden`). The room is taken twice: the gutter, plus the body's new right margin. The library has no code for `scrollbar-gutter` (grep: no match). | On the cost view only, below 1024 px (a narrow or zoomed desktop window, or a Windows tablet), with classic scrollbars, opening the menu moves the sticky header and the page behind the 60 % scrim left by about 15 to 17 px, and back when the menu closes. Before this commit there was no jump there: with a bar, the bar was removed and the margin replaced it; without one, `gap` was 0. Phones (overlay scrollbars) are not affected, because their `gap` is 0. From 1024 px nothing changes, because the drawer is closed by `useCloseDrawerOnDesktop` and the account menu is not modal. This is a reasoned result from the library's source and the CSSOM, and I did not observe it in a browser (no browser use, by rule). | Scope the rule to the width where SQR-567-10 happens. Below 1024 px the panel is closed and the list's arrival moves nothing, as delta 1 found, so the gutter has no purpose there:<br>`@media (min-width: 1024px) { html:has([data-cost-tree]) { scrollbar-gutter: stable; } }`<br>This removes the conflict, because the drawer exists only below 1024 px, and the strip below 1024 px too. It still satisfies A' (scoped, no JS). `rulesOf` still finds the inner rule, so tests `:46-59` keep passing unchanged. Add one assertion that the rule sits inside `@media (min-width: 1024px)` (a regex on the raw CSS). If master prefers to keep the rule at every width, use the alternative `html:has([data-cost-tree]) body[data-scroll-locked] { margin-right: 0 !important; }`, which wins on specificity, though it is more coupling to a library's internals. Test: no unit test can see a scrollbar, and headless Chromium hides scrollbars. QA: at 900 px in desktop Chrome or Edge on Windows, open the menu on a cost-view row and check that the header's right edge stays still |
| SQR-567-14 | Info | `tests/unit/cost-view-scrollbar-gutter.test.ts:61-68`, `:70` | Test adequacy (clarity) | The third test's name says it checks the mark in the cost view's **first paint**, but it uses `renderToStaticMarkup`, which does not stream. It proves that the mark exists once with a tree and not without one. It does not prove where the mark is relative to the boundary. That guarantee is held by `cost-tree-payload.test.ts:71-73`, `:116` and `:124`. Similarly, the fourth test's name says "no Suspense boundary of this fix is on it", but the test checks only the mark. | None today: the first-paint position is pinned elsewhere, and both suites run in the required unit job. It is a trap for a later edit that deletes one file believing the other covers it. | Rename the test (for example "writes the mark once when there is a tree and never without one"), and add a one-line comment pointing to `cost-tree-payload.test.ts:116` for the first-paint position. Optional |

<details><summary>Detailed notes</summary>

### Why the gutter is in place before the list arrives
The response for `/estimates/<code>/costs/<slNo>` has no route-level Suspense: `page.tsx` awaits authorisation, the workspace, the row's costs and the tree before it returns `CostDetails`. React's streaming renderer then sends the shell with the `<details data-cost-tree="">`, its summary and an empty boundary (`<!--$?--><template id="B:…"></template><!--/$-->`), and sends the list later in `<div hidden id="S:…">` with `$RC`. The stylesheet is linked in `<head>` and is render-blocking, so `html:has([data-cost-tree])` matches in the first style pass that sees the `<details>`, before the first paint of `main`. When `$RC` moves the list into the panel, the panel grows from 1024 px, and the document may become taller than the window. The bar is then drawn in the room already kept.

### Other routes
- The mark is written only by `CostTree`, and `CostTree` is rendered only by `CostDetails` (the `CostDetails` match in `insert-field-output-fields.tsx` is a different identifier, not this component). `CostDetails` is rendered only by the costs page. The Engineer's workspace tree and the Lead's review tree do not stream and have no mark (pinned at `:70-80`, and by `review-tree-markup.test.ts`).
- A cost page with no tree (`tree` undefined) has no column, no stream and no gutter (pinned at `:67`).
- Soft navigation between two cost rows keeps the gutter, because React commits the new page in one step and the mark is in both. Navigation to or from another page toggles it, as the developer states.
- E2E: `cost-details.spec.ts:245-250` measures the panel (320 px) and the right column (710 ± 2 px) at 1024 px and wider. Headless Chromium in Playwright hides scrollbars, and Firefox and WebKit on the Linux runner use overlay scrollbars, so the gutter is 0 there and these checks do not change. In a desktop browser with classic scrollbars, the widths are now the same as on a long cost page with a bar, which is the usual case already.

### Performance cross-reference (for reviewer-performance, not a finding here)
`:has()` with a descendant attribute subject on `html` means that a DOM insertion under `html` is checked for `[data-cost-tree]`. Browsers filter `:has()` invalidation by attribute name, so the `$RC` insertion of up to 500 rows should cost little. Measuring this, if anyone wants to, belongs with the Nightly TBT read for PRF-567-01.
</details>

## Reviewer-specific tables

### AC conformance (DEF-200 fix scope), at `878121f2`
| AC / requirement | Implemented in | Tested by | Result |
|---|---|---|---|
| DEF-200 option A: the 500 rows in their own Suspense boundary, after `notFound()`/`forbidden()` | `cost-tree.tsx:117-124`; `page.tsx:31-42` (unchanged) | `cost-tree-payload.test.ts:60-146` (15 / 15) | Met. The SQR-567-10 residual is now closed from 1024 px |
| Option A' (coordinator's ruling): no sideways jump when the tree streams in; scoped to routes that stream the tree; not global; no client JS | `globals.css:370-372` | `cost-view-scrollbar-gutter.test.ts` (4 / 4); first paint `cost-tree-payload.test.ts:71-73,116,124` | Met. Side effect below 1024 px: SQR-567-13 |
| DEF-200 option B: fewer bytes per row, the same content | No change in this delta | `cost-tree-payload.test.ts:149-276` | Met |
| DEF-200 closing rule: cost-view TBT at most 200 ms (median of 5) | n/a (measured) | Nightly after `878121f2` (pending) | **Not read**; reviewer-performance |
| NFR-019 (supported browsers) | Standard CSS only | n/a | Met. Every listed browser supports both `:has()` and `scrollbar-gutter`, and a browser without support ignores the rule |
| NFR-002: no figure in the cost tree | No change | Existing cases; the CI cost-confidentiality scan | Met |

## Issues for other roles
- **master:** SQR-567-10 is closed. SQR-567-13 is Minor. Either scope the rule to 1024 px and wider (a one-line change, and my recommendation), or record the drawer jump below 1024 px as accepted with A'. It does not block the merge.
- **developer:** if the head moves for SQR-567-13, the `@media (min-width: 1024px)` wrapper and a single assertion are the whole change. SQR-567-14 is a rename and a comment.
- **qa-engineer:** at the final review, on a desktop browser with classic scrollbars: (a) at 1280 px, on a "not calculated" row with a long tree, check that `main` does not move when the list arrives; (b) at about 900 px, open and close the menu on a cost-view row and check whether the header's right edge moves.
- **reviewer-performance:** see the `:has()` note above.

## Hand-off
- Status: COMPLETE
- Verdict: APPROVE WITH COMMENTS. SQR-567-10 closed. New findings: Blocker 0, Critical 0, Major 0, Minor 1 (SQR-567-13), Info 1 (SQR-567-14)
- Artefacts written/updated: `docs/06-reviews/AQP-567/quality-delta-2.md` (records worktree, not committed)
- Jira / GitHub updates: PR #1115 review COMMENT 6351416089 (https://github.com/sankumar76/Accucut-Quotation/pull/1115#pullrequestreview-6351416089), with inline comments on `globals.css:370` (SQR-567-13) and `cost-view-scrollbar-gutter.test.ts:61` (SQR-567-14); AQP-567 Jira comment 15117. The `review:quality-approved` label was already on the PR and is unchanged
- Open questions: none
- Risks raised: none new (SQR-567-13 is for master to rule on)
- Recommended next agent: orchestrator. Merge terms from the quality side are met once CI on `878121f2` is green; reviewer-performance's delta and the Nightly read still decide PRF-567-01
