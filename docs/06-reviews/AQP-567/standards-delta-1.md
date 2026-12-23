# Review Report — AQP-567 (DEF-200, PR #1115) — Standards, delta review 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | 2 (delta of `standards.md`, SRS-567-01 to 15) |
| Range | `353cdcdd..0a168346` (five commits: `8c1aca16`, `a1a59494`, `9ba08f25`, `74c3e4b4`, `0a168346`), branch `fix/AQP-567-cost-tree-hydration` |
| Commit reviewed | `0a168346` (PR head, equal to the `def200` worktree HEAD) |
| Date | 2026-12-15 |
| Rule book | `docs/standards/coding-standards.md` (cited CS section n), `docs/04-architecture/architecture.md`, CLAUDE.md sections 6, 7.3, 9 |
| Finding prefix | `SRS-567-NN`; this round continues at 16 |
| **Verdict** | **APPROVE WITH COMMENTS.** Ten of the fifteen earlier findings are closed. No Blocker, Critical or Major finding, new or old. Two new Minor and three new Info items; none needs the head to move. |

## Summary

The delta does what the developer says. The Suspense boundary now sits around `PartsTreeList` inside `CostTree`, and the placeholder, its copied height and the test that pinned the copy are gone, which removes the cause of SRS-567-01, 02 and 08 instead of patching them. The sprite resolves lucide's lines once at module scope, both sprite files carry `import 'server-only'`, `SpriteIcon` hides itself unless it has a name, and the drift guard now compares the chevron and the sprite kind icon with lucide's and with `NodeKindIcon`'s own markup. The new code is in the right layer, follows the naming of the files around it, adds no dependency, no secret, no `console`, no `any`, no `as` in `src/`, no TODO and no commented-out code. No user path, URL or customer data is in any added line or commit message.

The new findings are small: a test that changes lucide's shared object and restores it only when it passes (SRS-567-16), an exported function named as a noun (SRS-567-17), and three Info notes on a doc claim, a source-text guard and a comment's place.

| Severity | Open now | Of which new in this delta |
|----------|----------|----------------------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 3 (SRS-567-07, 16, 17) | 2 (16, 17) |
| Info | 7 (SRS-567-12, 13, 14, 15, 18, 19, 20) | 3 (18, 19, 20) |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Lint | `node node_modules/eslint/bin/eslint.js` on the 6 changed source files and the 5 changed or new test files, `def200` worktree | exit 0, no output |
| Type-check | `node node_modules/typescript/bin/tsc --noEmit` (whole project, one process) | exit 0, no output |
| Unit tests (one process at a time) | `vitest run tests/unit/source-conventions.test.ts tests/unit/icon-sprite.test.ts`; then `tests/unit/cost-tree-payload.test.ts` | 2 files, 15 of 15; 1 file, 15 of 15 (it had 12 at the first round; three tests are new) |
| Not run by me | `tests/unit/review-tree-markup.test.ts` (builds a review world), `tests/unit/parts-tree-card.test.ts` | Left to CI to spare the PC; both read clean and lint clean |
| Format-check | none exists (STD-F-11, known) | n/a |
| Added lines for paths, URLs, secrets, banned constructs | `git diff 353cdcdd..0a168346` filtered for `http`, drive letters, `/Users/`, user name, host names, `.env`, `TODO`, `FIXME`, `console.`, `eslint-disable`, `@ts-` | One hit, a regex containing `$\?` in a test. No path, URL or secret. |
| Commit messages | `git log --format=%B 353cdcdd..0a168346` | All five: `<type>(estimates): ... [AQP-567]`, with the `Claude-Session:` line last. See SRS-567-12. |
| Jira keys | `searchJiraIssuesUsingJql` for AQP-469, AQP-494, AQP-567 | AQP-469 is DEF-113, AQP-494 is DEF-137, AQP-567 is DEF-200 |
| Importers of the sprite files | `git grep` for `icon-sprite` and `node-kind-sprite-icon` in `src` and `tests` | `src`: `cost-tree.tsx` (server component) only, plus the two sprite files and a doc line in `icon.tsx`. No client component imports either. |
| CI | `gh pr checks 1115` at the time of reading | "Stages 1 to 11b" and the five E2E shards were still pending |
| Not run | any browser, `next build`, E2E, Lighthouse | by rule |

## Verification of the claimed closures

File:line are at `0a168346`.

| Earlier ID | Status | Evidence |
|------------|--------|----------|
| SRS-567-01 (placeholder height restates two facts) | **Fixed** (by removal) | `cost-details.tsx:201-202`: `CostTree` is rendered with no wrapper; `Suspense` is no longer imported there (the import list at `:1-44` has none). `git grep` finds `min-h-[calc(var(--control-h)+2px)]` only in a negative assertion, `cost-tree-payload.test.ts:124`. |
| SRS-567-02 (comment calls the fallback "hidden") | **Fixed** (by removal) | The comment and the test names are gone. The word "placeholder" survives only in a test comment that says there is none (`cost-tree-payload.test.ts:132`). The boundary's fallback is `null` (`cost-tree.tsx:117`). |
| SRS-567-03 (wrong Jira keys) | **Fixed in the diff's own file** | `cost-tree.tsx:18` now cites AQP-469 with DEF-113, `:98` AQP-494 with DEF-137, and the new comments (`:37`, `:44`, `:101`) cite AQP-567 with DEF-200, the defect's own key. The four AQP-452 comments outside the diff (`cost-details.tsx:64,78`, `cost-details-texts.ts:12`, `costs/[slNo]/page.tsx:40`) and `cost-details.tsx:180` (AQP-491 with DEF-136, which I did not look up) stay for the post-G8 sweep I proposed; they are not in this PR's files and do not block. |
| SRS-567-04 (server-only is a comment) | **Fixed** | `icon-sprite.tsx:1` and `node-kind-sprite-icon.tsx:1` are `import 'server-only';`. The doc comment says so (`icon-sprite.tsx:12`). `vitest.config.ts:23` stubs it, so the unit tests still import the files. Pinned by `icon-sprite.test.ts:69-74`; see SRS-567-19 for a note on that test. |
| SRS-567-05 (drift guard gaps) | **Fixed** | (a) `cost-tree-payload.test.ts:222-238` compares the chevron's lines, stroke, linecap, linejoin, fill and the 16 px box with lucide's rendering of `ChevronDown`. (b) `:240-262` renders `NodeKindIcon` and `NodeKindSpriteIcon` per kind and compares the tile, the attributes, the title and the lines. (c) the 16 px box is compared with lucide's, not a literal. The `strokeWidth: 2` at `cost-tree.tsx:45` is still a literal, but the test at `:222` now pins it to lucide's own output, which was the point of the optional suggestion. |
| SRS-567-06 (`SpriteIcon` not hidden by default, guard blind to `<svg>`) | **Fixed** | `icon-sprite.tsx:84-88`: `aria-hidden` unless `children`, `aria-label` or `aria-labelledby`, and an explicit `aria-hidden` wins (it is spread last). Tests at `icon-sprite.test.ts:52-67`. Guard at `source-conventions.test.ts:38-40`, which passes. `icon.tsx:13-16` names `SpriteIcon` as the one other way. |
| SRS-567-08 (placeholder test too wide) | **Fixed** | The placeholder test is replaced by three tests (`cost-tree-payload.test.ts:100`, `:113`, `:130`), one behaviour each: rows after the shell, panel in the shell, body in its column. The middle one has nine assertions, all on the one shell regex; acceptable. |
| SRS-567-09 (stray blank line) | **Fixed** | `node-kind-icon.tsx` ends `}` + one line ending; the diff removes the extra line. |
| SRS-567-10 (`iconNodeOf` exported; error does not name the icon) | **Fixed** | `icon-sprite.tsx:38` is no longer exported; `:44` names `icon.displayName`. Test at `icon-sprite.test.ts:43-48`. |
| SRS-567-11 ("about 150 fewer bytes") | **Fixed** | `cost-tree.tsx:37` says "about 120". |
| SRS-567-07 (PR body) | Open on purpose | The PR body is the delivery lead's to rewrite. Nothing to verify in code. The new test count is 15 in `cost-tree-payload.test.ts` and 9 new tests in `icon-sprite.test.ts`, which the body should carry. |
| SRS-567-12, 13, 14, 15 | Open on purpose | Unchanged. SRS-567-12: the longest subject is now 169 characters (`0a168346`); `master`'s own last 60 subjects average 80, with 13 over 100 and a longest of 177, so it is within the project's practice. |

## Findings

File:line are at `0a168346`.

| ID | Severity | File:line | Rule | Issue | Why it matters | Suggested fix |
|----|----------|-----------|------|-------|----------------|---------------|
| SRS-567-16 | Minor | `tests/unit/icon-sprite.test.ts:30-41` (the test "does not touch lucide while it draws") | CS section 6 (tests are deterministic and isolated) | The test replaces `Package.render`, lucide's own exported object, with `Reflect.set` (`:34`) and puts it back with a second `Reflect.set` at `:40`, after the `expect` calls. If any of the four assertions between them fails, the original is never restored and the changed object stays for the rest of the file. | Today the other tests in the file do not read `Package.render`, and Vitest isolates files, so nothing else breaks. But a failure here would be followed by a second, misleading failure in whichever test is added next to read `Package` or the sprite's lines, and the first red test would point at the wrong place. | Wrap the body in `try { ... } finally { Reflect.set(Package, 'render', original); }`, or use `vi.spyOn(Package, 'render')` with `mockRestore()` in `afterEach`. |
| SRS-567-17 | Minor | `src/components/shared/icon-sprite.tsx:52` (`export function spriteShapes`), used at `node-kind-sprite-icon.tsx:16` and `cost-tree.tsx:45`; also the test names at `icon-sprite.test.ts:15-39` | CS section 2 (functions are verbs: `calculateTotal`) | `spriteShapes` is a noun, and it is the function that does the work: it reads each icon's lines from lucide and throws if the shape changed. At the call site (`...spriteShapes([{ id, icon, strokeWidth }])`) it reads as a list of shapes, not as an act. Its input type is `SpriteShape` and its output `ResolvedSpriteShape`, which says what it does better than its name. It is new and exported, with two callers, so the rename is cheap now and dearer later. | A reader who sees `spriteShapes(...)` at module scope cannot tell that it reads lucide's private structure and can throw on import, which is the property the SQR-567-01 comment relies on. | Rename to `resolveSpriteShapes`, and update the two callers, the doc comment at `icon-sprite.tsx:48-51` and the import in `icon-sprite.test.ts:8`. |
| SRS-567-18 | Info | `src/components/shared/icon-sprite.tsx:81-86` (doc "a `<title>` child"; code `children !== undefined`) | CS section 8 (comments are accurate) | The doc says the icon is not hidden when it has "a `<title>` child". The code treats any `children` other than `undefined` as a name: `children={null}`, `false`, or a `<desc>` would also unhide it, and a caller who wrote `{cond && <title>...</title>}` with a false condition would get an unhidden, unnamed graphic. The one caller today passes a real `<title>` or nothing. | Narrow edge, no caller affected. The rule of "hidden unless named" is the safe default only if "named" is exact. | Say "any child" in the doc, or test `Children.count(children) > 0`, and add one case to `icon-sprite.test.ts`. |
| SRS-567-19 | Info | `tests/unit/icon-sprite.test.ts:69-74` (`startsWith("import 'server-only';")`) against `tests/unit/source-conventions.test.ts` (where the repo keeps source-text guards) | CS section 6 (tests: location and structure) | The pin on `server-only` works, and it fails if a header comment or `'use client'` is ever put above the import, which is a false alarm for a harmless change. It also lives in the sprite's own test file, while the repo's other "read the source text" conventions (STD-08, STD-09, STD-10) live in `source-conventions.test.ts` and scan every file. The stub for `server-only` (`vitest.config.ts:23`) means the unit tests cannot show the real build behaviour; only `next build` can. | None for behaviour. A general guard would also catch the next server-only file. | Optional: in `source-conventions.test.ts`, one guard that every file under `src/components/shared` whose header says "server code alone" has `import 'server-only'` as its first import (allow a header comment before it). Keep or drop the current test. |
| SRS-567-20 | Info | `src/components/features/cost-details/cost-tree.tsx:98-108` | CS section 8 (comments explain why; keep them next to what they explain) | The Suspense reasoning (`:101-108`, eight lines) was appended to the existing `//` block about the closed panel (`:98-100`, DEF-137), with no blank line between, and it sits above `return`, three lines away from the `<Suspense>` it explains (`:117`). One block now holds two unrelated reasons; a reader looking for why the panel is closed meets the hydration story first. | Readability only. A later edit to one reason is likely to disturb the other. | Move the Suspense paragraph into a JSX comment `{/* ... */}` directly above `<Suspense fallback={null}>` (`:117`), or separate the two with a blank line. |

## Good practice noted (Info)

Removing the placeholder, rather than keeping and re-pinning it, is the better answer to SRS-567-01 and 02: the copied height no longer exists to go out of date, and the test says so (`cost-tree-payload.test.ts:123`, `:124`). The parity test of SRS-567-05 (b) compares the two icon components by their output instead of by a list of attributes, so a new attribute on one that is missing on the other fails. Each new test was shown red against a planted change, as the commit message of `0a168346` records. The stale-file hygiene is also good: the test file's header (`:19`) and its `describe` names were updated to say "list", not "tree".

## Issues for other roles

- **solution-architect:** SRS-567-13 is still open: the as-built row for `icon-sprite.tsx` and `node-kind-sprite-icon.tsx`, and one sentence on the list-only boundary. Now that the boundary is around the list and the placeholder has gone, write the sentence for the boundary as it is at `0a168346`.
- **orchestrator:** the post-G8 sweep of the five Jira key pairs outside this PR (SRS-567-03) is unchanged. I did not verify DEF-136's own key for `cost-details.tsx:180`.
- **reviewer-quality / reviewer-performance (cross-reference only):** the `named` rule in `SpriteIcon` (SRS-567-18) and the boundary's `fallback={null}` (the panel's interior is empty until the list arrives; below 1024 px the panel is closed, from 1024 px it is open and the list area is blank for the stream's duration) are theirs to weigh; I do not rate them.

## Hand-off

- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS**
- Counts (new in this delta): Blocker 0, Critical 0, Major 0, Minor 2, Info 3. Open in total after the delta: Minor 3, Info 7. Closed: 10 of the 15 earlier findings.
- Artefacts written/updated: `docs/06-reviews/AQP-567/standards-delta-1.md` (records-u worktree, not committed)
- Jira / GitHub updates: a review COMMENT on PR #1115 and a comment on AQP-567, both with the verdict and the report path
- Open questions: none
- Risks raised: none new
- Recommended next agent: orchestrator. This review leaves no open Blocker, Critical or Major finding, so reviewer-standards' part of the merge terms is met once CI is green. Developer may take SRS-567-16 and 17 in the next push if the head moves for another reason; otherwise they wait for the first update after G8.
