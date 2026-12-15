# Review Report — AQP-567 (DEF-200) — Quality, delta 3

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality |
| Review round | 4 (delta re-review of `quality-delta-2.md`) |
| Base…branch | `878121f2..57933196` on `fix/AQP-567-cost-tree-hydration` (PR #1115) |
| Commit reviewed | **`57933196c0573c934a9a542ffabf3a969610e30e`**. This is the PR head, the remote branch and the local worktree head, and the worktree is clean |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE** (quality area). SQR-567-13 and SQR-567-14 are closed. Nothing new at Blocker, Critical, Major or Minor. One Info (SQR-567-15) about a setting that was already there before this PR. This is a code-level review only: CI on `57933196` was still running when this was written |

## Summary
The commit follows the coordinator's ruling (A). The one gutter rule is now inside `@media (min-width: 1024px)` (`src/app/globals.css:370-374`), written in the same literal form as `:277` and `:291`. The code comment says why it applies from 1024 px only. One new unit assertion pins the rule inside that query. The third test is renamed to describe what it checks, and a comment points to the first-paint test in `cost-tree-payload.test.ts`. The commit changes 2 files (+12 / −4) and nothing else.

| Severity | Count (new in this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 1 (SQR-567-15) |

## Checks Run
| Check | Command | Result |
|-------|---------|--------|
| Delta, head and push state | `git log`, `git diff --stat 878121f2 57933196`, `git diff 878121f2 57933196`, `git ls-remote origin <branch>`, `gh pr view 1115 --json headRefOid,labels,statusCheckRollup` | 1 commit, 2 files: `src/app/globals.css` (comment and media wrapper) and `tests/unit/cost-view-scrollbar-gutter.test.ts` (one new `it`, one renamed `it` and one comment). The remote branch and the PR head are both `57933196`. The worktree is clean. CI: "Stages 1 to 11b" and E2E shards 1 to 5 were **in progress**, so they are not counted as green here |
| Unit: `tests/unit/cost-view-scrollbar-gutter.test.ts` | `npx vitest run <file> --testTimeout=120000` | **5 / 5 passed** (4 before, plus the new assertion) |
| Red before, green after; mutation check of the new assertion | `git show <rev>:src/app/globals.css`, piped to `node -e` (in memory, no file), with the test's exact comment strip and regex | At `878121f2`: **no match** (red). At `57933196`: **match** (green). At `57933196` with the rule moved out of the media query, or into `(min-width: 768px)`, `(min-width: 1024px) and (pointer: fine)` or `(max-width: 1023px)`: **no match** in each case |
| Breakpoints that decide the boundary | Read of `use-close-drawer-on-desktop.ts`, `design-tokens.ts:9`, `header.tsx:24-26`, `app-shell.tsx:119-125`, `tree-column-panel.ts:6-7`, `node_modules/tailwindcss/theme.css:329` | Menu drawer close hook: `(min-width: 1024px)`. Menu button: `lg:hidden`. Side menu: `hidden lg:block`. Tailwind `lg` is `64rem`, which is 1024 px at the default font size, and no theme override exists in `src`. Tree column: `min-[1024px]:` |
| No other writer of the gutter or the scroll-lock attribute | Grep for `scrollbar-gutter` and `data-scroll-locked` over `src` (`.css`, `.ts`, `.tsx`) | Only `globals.css:370-374` |

No browser, build, Playwright or E2E was run, as the brief requires. Only one vitest process ran.

## Previous Findings (re-review)
| ID | Delta-2 severity | Status at `57933196` | Evidence |
|----|------------------|----------------------|----------|
| SQR-567-13 | Minor | **Closed** | **Below 1024 px:** the rule does not apply, so `documentElement.clientWidth` no longer leaves out a reserved gutter. When the drawer's scroll lock (`react-remove-scroll-bar`) runs, it computes `gap = innerWidth − clientWidth`. With a classic scrollbar drawn, the gap is the bar's width, and the bar is removed and replaced by the same margin. With no bar, the gap is 0. The room is taken once, as at `0a168346`. **At exactly 1024 px:** `min-width: 1024px` includes 1024, and every other query uses the same comparison: Tailwind v4 `lg` (`width >= 64rem`), `min-[1024px]:` (`width >= 1024px`) and the close hook's `(min-width: 1024px)`. All of them measure the viewport width including the scrollbar. So at 1024 px the side menu is shown, the menu button is `display: none`, the tree column is laid out, and the gutter is kept. At 1023 px (and at any fractional width below 1024 under zoom), none of them match. No width has the drawer and the gutter together, and none has the column without the gutter. **The drawer cannot be open at 1024 px or wider:** its only opener is the menu button, which is hidden from `lg` and so cannot be pressed or focused, and widening across 1024 px closes it (`useCloseDrawerOnDesktop`, and `app-shell.tsx:88` cancels a pending open). **SQR-567-10 does not come back:** the gutter is on at every width where the tree column exists (`min-[1024px]:`), and that is the only place the list's arrival can add a scrollbar. Below 1024 px the panel is closed and the list's arrival moves nothing (delta 1) |
| SQR-567-14 | Info | **Closed** (as ruled, A) | The renamed test at `:66-67` is accurate. It asserts exactly one `data-cost-tree=""` in `CostDetails` with a tree and none without one, which matches "once when the page has a tree and not at all when it has none". It no longer claims "first paint". The comment above it correctly says this renderer does not stream, and it names the right test: `cost-tree-payload.test.ts:113` ("has the closed panel and its summary, … in the shell …"). One part of delta 2 is not addressed: the fourth test's name still says "no Suspense boundary of this fix is on it", but the test checks only the mark. I said that fix was optional, the ruling did not include it, and I do not reopen it |
| SQR-567-10 | Minor (closed in delta 2) | **Still closed** | See above: the gutter covers exactly the widths of the column |
| SQR-567-11, SQR-567-12 | Info | Unchanged | Not in this delta |

### Would the new assertion catch the regressions the brief names?
| Regression | Caught by | Judgement |
|---|---|---|
| The rule moved out of the media query (back to every width) | New assertion `:54-57` (the regex needs the `@media (min-width: 1024px) {` wrapper around the rule) | **Caught** (mutation run: no match) |
| The rule moved into a different media query (another width, `max-width`, or `and (pointer: fine)` added) | The same assertion: the query text must be exactly `(min-width: 1024px)` | **Caught** (3 mutations, all no match) |
| A second, unwrapped copy added next to the wrapped one | `:46-52`, which requires exactly one rule asking for `scrollbar-gutter` | **Caught** (by the existing test) |
| Formatting only (for example `(min-width:1024px)` without a space, or `(width >= 1024px)`) | The new assertion goes red | A false red that fails safe. It is acceptable, because Prettier keeps the current form, and the regex matches the literal form the file already uses |
| The wrapper nested inside another at-rule (for example `@supports`) | Not caught | Not plausible, and it would be visible in review. Not a finding |

## Findings (new in this delta)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| SQR-567-15 | Info | `src/app/globals.css:370`, `src/components/shared/header.tsx:24` (`lg:hidden`), `src/components/shared/use-close-drawer-on-desktop.ts:8` | Edge cases (this was already the case before the PR) | The gutter, the tree column and the close hook use `1024px`. The menu button and the side menu use Tailwind `lg`, which is `64rem`. A `rem` in a media query is based on the browser's default font size, not on the page's. If a user sets a larger default font size in the browser (for example 20 px, so `lg` = 1280 px), there is a band from 1024 px to `lg` in which the menu button is shown while the gutter is on. In that band, opening the drawer would take the room twice again, as in SQR-567-13. Browser zoom does not cause this, because both units scale together. This is reasoned from the CSS media query rules and was not checked in a browser. | Only users who changed the browser's default font size, only on the cost view, only with classic scrollbars, and only in that band of widths: a shift of about 15 to 17 px behind the scrim when the menu opens. The close hook already disagreed with `lg` in the same way before this PR. | None for this PR. For the final review, align the shell's menu breakpoint with the `1024px` queries, or set them all in one unit. This belongs with reviewer-standards and the solution-architect, not with AQP-567 |

## Reviewer-specific tables

### AC conformance (DEF-200 fix scope), at `57933196`
| AC / requirement | Implemented in | Tested by | Result |
|---|---|---|---|
| DEF-200 option A: the 500 rows in their own Suspense boundary, after `notFound()`/`forbidden()` | `cost-tree.tsx:117-124`; `page.tsx` (no change) | `cost-tree-payload.test.ts` (not in this delta) | Met (no change) |
| Option A' with ruling (A): no sideways jump when the tree streams in; only on routes that stream the tree; from 1024 px; not global; no client JS | `globals.css:370-374` | `cost-view-scrollbar-gutter.test.ts` (5 / 5); first paint in `cost-tree-payload.test.ts:113` | Met. The drawer double margin below 1024 px is removed |
| DEF-200 option B: fewer bytes per row, the same content | No change | `cost-tree-payload.test.ts` | Met (no change) |
| DEF-200 closing rule: cost-view TBT at most 200 ms (median of 5) | n/a (measured) | Nightly | **Not read** (reviewer-performance) |
| NFR-019 (supported browsers) | Standard CSS media query | n/a | Met |
| NFR-002: no figure in the cost tree | No change | CI cost-confidentiality scan | Met (no change) |

## Issues for other roles
- **master:** SQR-567-13 and SQR-567-14 are closed. Nothing is left open from the quality side.
- **qa-engineer:** keep the two checks from delta 2 for the final review, on a desktop browser with classic scrollbars: (a) at 1280 px, `main` does not move when the list arrives; (b) at about 900 px, the header's right edge stays still when the menu opens and closes on a cost-view row. Add (c): at exactly 1024 px, the side menu is shown and there is no menu button.
- **reviewer-standards / solution-architect:** SQR-567-15 (`lg` in `64rem` against the `1024px` queries) is for the final review.

## Hand-off
- Status: COMPLETE
- Verdict: APPROVE. SQR-567-13 and SQR-567-14 closed. New findings: Blocker 0, Critical 0, Major 0, Minor 0, Info 1 (SQR-567-15, already the case before this PR)
- Artefacts written/updated: `docs/06-reviews/AQP-567/quality-delta-3.md` (records worktree, not committed)
- Jira / GitHub updates: see the final message (PR #1115 review COMMENT, AQP-567 Jira comment)
- Open questions: none
- Risks raised: none
- Recommended next agent: orchestrator. The quality side has no merge terms left once CI on `57933196` is green. reviewer-performance's delta and the Nightly read still decide PRF-567-01
