# Delta Review before G8: Standards (N `eadb32e0` to `ec9fb15b`)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | Delta of the CLAUDE.md section 9 item 3 final review. Baseline: `docs/06-reviews/final-g8/standards.md` (round 4, H0 `28c69084`; its finding IDs STD-F-nn, STD-C-nn, STD-G-nn, STD-G8-nn are not repeated here). New IDs in this file: `STD-D1-nn`. |
| Range read | `git diff eadb32e0 ec9fb15b` and `git show` of each commit, from the records worktree. 7 squash merges, 58 files, +4,081 -305: 27 under `src/` (+469 -176), 31 under `tests/`. Nothing under `deploy/`, `scripts/`, `.github/`, `prisma/`, `package.json`, `package-lock.json` or `eslint.config.mjs`. Out of scope: open PR #1146. |
| Commits | #1129 AQP-645 (`b3483ecf`), #1130 AQP-644 (`66ac0d69`), #1131 AQP-643 (`43d8c661`), #1133 AQP-646 (`04764222`), #1137 AQP-647 (`41aa1e20`), #1138 AQP-643 (`d684624c`, test only), #1144 AQP-650 (`ec9fb15b`) |
| Date | 2026-12-18 |
| Rule book | `docs/standards/coding-standards.md` (CS section n), CLAUDE.md sections 3, 6 (rule 7), 9 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major finding. Nine Minor and four Info items; none needs to be fixed before G8, and the Minor ones are cheap enough for the hardening window if the delivery lead wants them. |

## Summary

The delta is UI work: the SCR-06 review tree look and sticky action bar, the task folder block of SCR-03, spacing-scale classes that drew nothing (now tokens and a source-wide guard), the SCR-23 label column, and a touch floor of 300 px (mouse minimum 248 px) for the tree width. The hard rules of CS section 10 hold over every added line of `src/` and `tests/`: no `any`, no `as` assertion, no non-null assertion, no `console.*`, no `debugger`, no TODO or FIXME, no `eslint-disable` or `@ts-*` comment, no default export, no `innerHTML` or `dangerouslySetInnerHTML`, no `new Date()`, no `.only`. No dependency was added or changed. The one new link (`FolderBlock`) is drawn from the server-built `file:` URL only, and the path is rendered as React text. Test data is invented (`.test` addresses, `invented-server` shares, a made-up name).

Layering holds: the touch-floor rules are pure functions in `src/lib/ui/` (no DOM), the `matchMedia` subscription is a hook in `components/`, and `lib` imports nothing new from `components`. Good practice worth keeping: the test-first order inside #1138 (a red case, then the rule change, then a fixture fix, each commit carrying the key); a pinned query string shared between CSS and TypeScript by a unit test; a source-wide guard (`spacing-scale-classes.test.ts`) that replaces three one-file guards; the reasons written beside every `test.skip`.

What falls short is small and repeated: numbers written three times in CSS where a custom property would name them, a few copies of logic that already has a home (`isDesktopProject`, the copy-to-clipboard state, `OPEN_FOLDER_LABEL`), a stale docblock, and four files that grew past 400 lines.

| Severity | New in this delta |
|----------|-------------------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 9 (STD-D1-01 to STD-D1-09) |
| Info | 4 (STD-D1-10 to STD-D1-13; one is good practice) |

GitHub issues: none created (no Blocker, Critical or Major). Nothing to report to the orchestrator as a hardening-window item at those levels.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Lint, type-check, unit tests, E2E, secret scan, cost scan | Not run (brief: no builds or test runs). CI evidence: `gh api .../commits/ec9fb15b/check-runs` | "Stages 1 to 11", "Stages 1 to 11b" and "Stage 12: E2E" shards 1 to 5 all `success` on `ec9fb15b`. "Stage 13: Windows package" is `failure` (see STD-D1-11). Branch protection requires the context "Stages 1 to 11" only. |
| Format-check | none exists | Unchanged (STD-F-11). |
| Banned constructs | `git diff eadb32e0 ec9fb15b -U0 -- src tests` filtered to added code lines, pattern search for `any`, `as`, `!`, `console.`, `debugger`, `TODO`, `FIXME`, `eslint-disable`, `@ts-`, `innerHTML`, `export default`, `localStorage`, `new Date(`, `.only(` | None. 13 `test.skip(...)` with a stated reason each (STD-D1-04). |
| Secrets, personal data, URLs | pattern search over added lines of `src` and `tests` | Nothing real. Hits: invented `priya.nair@example.test`, `example.test` in a guard test's sample string, `invented-server` / `e2e-server` UNC names, `E2E_PASSWORD` as an imported test constant. |
| Dependencies | `git diff --stat eadb32e0 ec9fb15b -- package.json package-lock.json deploy scripts .github` | Empty. |
| Layering | read of every added import in `src/` | `lib/ui` imports only `lib/ui`; `components/features/estimate-workspace` imports `lib/ui` and its own folder; `queues/folder-block.tsx` imports `components/shared` and `components/ui` only. No violation. |
| Function and file size | line counts at `eadb32e0` and `ec9fb15b` (`git show ... \| wc -l`, `awk` over the function body) | `ReviewActions` 99 to 90 lines (still over 40), `TreeRow` 52 to 61, `EstimateReview` 164 to 173, `FolderBlock` 33. No new function over 40 lines; three existing ones are over and covered by STD-F-03 (waived, DL-298 (6)). Files over 400 lines: STD-D1-05. |
| Commit hygiene | `git log --format=%h\|%an\|%s%n%b eadb32e0..ec9fb15b` | 7 of 7 titles carry the Jira key; all squash, no merge commit; every body names the defect, the CI run and the first-load size. |

## Findings

File:line are at `ec9fb15b`.

| ID | Severity | File:line | Rule | Issue | Why it matters | Suggested fix |
|----|----------|-----------|------|-------|----------------|---------------|
| STD-D1-01 | Minor | `src/app/globals.css:498-500` (three uses in one block); `src/lib/ui/tree-width-gestures.ts:9-11` and `src/lib/ui/tree-width.ts:10,13-16` (the TypeScript twins) | CS section 1 (no magic numbers, DRY) | The floor expression `max(min(300px, 100% - 248px), var(--tree-w))` is typed out three times in one `@media` block, as `min(300px, 100% - 248px)` once more at line 499, plus a bare `14.5rem` at line 500. `300px` is `TREE_WIDTH_MIN_TOUCH`; `248px` is `TREE_FORM_GAP + FORM_MIN_WIDTH` (16 + 232) but is written as one literal, and the same number 248 is also `TREE_WIDTH_MIN` (the mouse minimum, `tree-width.ts:10`) with a different meaning. The test `tree-width-touch-floor.test.ts:225-227` pins the three strings, so the duplication is guarded, not removed. | A change to either number has to be made in five places in CSS and two in TypeScript, and a reader cannot tell that the two 248s are unrelated. | Name them once in `:root` or in the block: `--tree-floor-touch: 300px; --tree-room-for-form: 248px; --tree-col-w: max(min(var(--tree-floor-touch), 100% - var(--tree-room-for-form)), var(--tree-w));` then `grid-template-columns: var(--tree-col-w) minmax(0, 1fr)` and `min-width: min(var(--tree-floor-touch), 100% - var(--tree-room-for-form))`. Update the pin test to read the two custom properties and compare them with the TypeScript constants. |
| STD-D1-02 | Minor | `src/app/globals.css:446` | CS section 1 (no magic values); architecture token file | `box-shadow: 0 -4px 12px rgba(23, 24, 28, 0.08);` writes the ink colour as a literal. The token block already holds the same base colour as `--shadow-1`, `--shadow-2`, `--shadow-pressed` (`:88-90`) and `--shadow-card` (`:240`), and the sibling bar of SCR-05 (`calculate-bar.tsx:42`) uses the `shadow-card` utility. A change of the ink colour would miss this line. | A theme or contrast change leaves one bar with an old shadow. | Add `--shadow-bar: 0 -4px 12px rgba(23, 24, 28, 0.08);` beside `--shadow-1` and use `box-shadow: var(--shadow-bar);`. |
| STD-D1-03 | Minor | `src/components/features/queues/folder-block.tsx:12` and `:25-54`; `src/components/features/estimate-review/review-head-texts.ts:9`; `src/components/shared/folder-path.tsx:50-60` | CS section 1 (DRY, rule of three); CS section 3 (cross-cutting code uses the shared module); user rule "use reusable components" | (a) `OPEN_FOLDER_LABEL = 'Open folder'` is now defined twice (`folder-block.tsx:12` and `review-head-texts.ts:9`), and the new one sits in a component file although the queue's texts live in `queue-texts.ts`. (b) `FolderBlock` re-implements the copy state of `FolderPath`: the same `CopyState` type, the same `MESSAGES` record, the same `try { await navigator.clipboard.writeText(path) } catch` and the same `role="status"` line. The docblock says the shared component is deliberately not changed, which is fair for its markup, but the logic is not markup. | Two copies of the clipboard logic and two of a user-facing string; a fix to the failure wording or the announcement has to be made twice. | Move `OPEN_FOLDER_LABEL` to `components/shared/folder-path-texts.ts` (already importable by server components) and re-export it from `review-head-texts.ts`. Extract `useCopyPath(path)` returning `{ state, copy }` into `components/shared/` and call it from both `FolderPath` and `FolderBlock`; the markup of each stays as it is. |
| STD-D1-04 | Minor | `tests/e2e/estimate-review-action-bar.spec.ts:99,254`; `tests/e2e/estimate-review-tree.spec.ts:518,590,662,707`; `tests/e2e/estimate-tree-deep-rows.spec.ts:176,275`; `tests/e2e/estimate-tree-width-touch.spec.ts:208,231,267,311` (plus `estimate-review.spec.ts:671`, `queue-actions-visible.spec.ts:320`, older) | CS section 1 (DRY); CS section 6; CLAUDE.md section 2 point 4 (use the project's helper) | `testInfo.project.name === 'mobile' \|\| testInfo.project.name === 'tablet'` appears 14 times, 12 of them new in this delta (2 at `eadb32e0`). The project already has `isDesktopProject(projectName)` at `tests/e2e/support/design-system.ts:30` and other specs use it (`about.spec.ts`, `ignore-restore.spec.ts`, `mark-quoted.spec.ts`, `navigation.spec.ts`). The string names a project twice, so a fourth Playwright project would be treated as desktop here and not there. | The three project names are the contract between the specs and `playwright.config.ts:85-99`; twelve hand-written copies drift. | Use `test.skip(!isDesktopProject(testInfo.project.name), OWN_WIDTH)`; put `OWN_WIDTH` (defined twice, `estimate-tree-deep-rows.spec.ts:51`, `estimate-tree-width-touch.spec.ts:44`) in `support/design-system.ts` with the helper. |
| STD-D1-05 | Minor | `src/app/globals.css` (403 to 501 lines); `tests/e2e/support/deep-tree.ts` (new, 566 lines); `tests/e2e/estimate-review-tree.spec.ts` (479 to 873); `tests/e2e/account.spec.ts` (403 to 466); `tests/unit/estimate-review-screen.test.ts` (1,012 to 1,059) | CS section 1 (files <= 400 lines, justify exceptions inline) | Five files over 400 lines grew or arrived in this delta, none with a stated justification. `globals.css` holds tokens, resets and now three feature blocks (system card, SCR-06 bar, deep rows). `estimate-review-tree.spec.ts` nearly doubled (+394 lines). Same class as STD-F-04 (no gate). | Long files hide where a rule lives; the deep-row rules and the bar are only found by searching. | After G8: move the two feature blocks to `src/app/review-tree.css` imported from `globals.css` (the tests read the file by path, so update `GLOBALS_CSS` in `tree-width-touch-floor.test.ts` and `deep-tree-rows-css.test.ts`); split `deep-tree.ts` into `deep-tree-fixtures.ts` and `deep-tree-measure.ts`; split the tree spec by topic. Or add one line at the top of each file saying why it stays whole. |
| STD-D1-06 | Minor | `src/components/features/estimate-review/estimate-review.tsx:260` and `:302` (function `EstimateReview`, `:139-311`, 164 to 173 lines) | CS section 1 (functions <= 40 lines; single responsibility); CS section 2 (readable predicates) | `cancelOffer(viewerRole, costs.approval)` is now called twice in one render, once in a four-term inline condition for `onlyAdminCancels` and once for `cancel=`. The condition `!isIgnored && !isLocked(header.status) && cancelOffer(...)?.kind === 'lead'` is hard to read inside JSX and repeats the rule that used to live in `ReviewActions` (a Lead sees the sentence only while the estimate is not locked). | Two evaluations of one decision can drift; the function is 173 lines and gets longer with every story (waived as STD-F-03, but not by 9 lines a time). | Before the `return`: `const cancel = cancelOffer(viewerRole, costs.approval);` and `const onlyAdminCancels = !isIgnored && !isLocked(header.status) && cancel?.kind === 'lead';`, then `cancel={cancel}` and `onlyAdminCancels={onlyAdminCancels}`. |
| STD-D1-07 | Minor | `src/components/features/estimate-review/review-actions.tsx:47-60` | CS section 8 (comments explain why; docs current) | The rewritten docblock lists "Download .xlsx" twice (`:49` "Ignore RFQ, Download .xlsx, the primary **Calculate**" and again at the end of the sentence, "**Approve and lock**, and Download .xlsx"), still describes the old bar as "the line ... (FR-031)" in the first lines of the paragraph before saying it moved, and omits Send back, Mark as quoted, Cancel approval and Remove price from the order it announces. It also sits above the `APPROVE_REASON_ID` constants, not above `ReviewActions` (`:234`), so an editor's hover on the component shows nothing. | The bar's order is the point of C-06 and the test `review-action-bar.test.ts` pins it; the comment next to the code says something else. | Rewrite as two sentences, move it above `export function ReviewActions`, and state the order once: "Ignore RFQ, Download .xlsx, Recalculate, Send back, then Approve and lock or Unlock, Mark as quoted, Cancel approval, Remove price." Keep the old paragraphs on Approve and Download where they are, without the repeat. |
| STD-D1-08 | Minor | `src/lib/ui/tree-width-gestures.ts:42,77,103,106,109` (`floor: number = TREE_WIDTH_MIN`), `:65` (`keyKeepsStoredWidth`) | CS section 1 (fail fast at boundaries); CS section 10 TypeScript (types inferred from one source) | Five exported functions take `floor` as an optional parameter that falls back to the mouse minimum. All six production callers pass it today (`tree-resize-handle.tsx:79,106,139`, `tree-width-menu.tsx:48,50,58`), but a new caller that forgets it gets the mouse floor on a touch screen with no compiler or test failure. `keyKeepsStoredWidth` retypes the shape of `KeyOutcome` by hand instead of using `NonNullable<KeyOutcome>`. | The floor is the one number DEF-227 is about; the default makes the wrong value the silent one. | Make `floor` required (the unit tests already pass it, or update the few that do not) and change the parameter to `outcome: NonNullable<KeyOutcome>`. |
| STD-D1-09 | Minor | `src/app/globals.css:400,406,449,455,461,489,494` | CS section 2 (consistency); architecture breakpoints (`md` 768, `lg` 1024) | One stylesheet now writes breakpoints four ways in the same delta: `(min-width: 48rem)`, `(min-width: 1280px)`, `(max-width: 767px)`, and the range form `(width < 768px)` / `(width >= 1024px)` (`:489,494`); older blocks use `(min-width: 1024px) and (pointer: fine)` (`:283-297`). The range form needs the newer syntax support that the rest of the file does not rely on, and 768/767 are written as two numbers. | A reader cannot grep for one breakpoint; a browser that lacks range syntax drops the whole deep-row block silently (the guard tests read text, not a browser). | Pick the file's existing form (`min-width` / `max-width` in px) for the two new blocks, or add one comment at the top of the file naming the range form as the new standard and why. |
| STD-D1-10 | Info | `tests/e2e/support/deep-tree.ts`; `src/components/features/config/suggestions.tsx:96`, `src/components/features/cost-details/stage-panel.tsx:47`, `src/components/features/masters/customer-rates-table.tsx:75`, `src/components/features/estimate-workspace/part-form-ghost.tsx:171` | CS section 1 (no magic numbers) | The same story that adds named tokens (`--dialog-w`, `--page-narrow-w`, `--list-max-h`, `globals.css:66-71`) replaces other dead classes with pixel literals in brackets: `min-h-[120px]`, `min-h-[52px]`, `min-w-[176px]`, `w-[96px]`. Both forms are allowed by the new guard (its own message names them), and the spacing scale is replaced so these classes must be written this way. Recorded only so the next reader knows it is deliberate, not an oversight. | None now. | No change. If a value appears a third time, give it a token as was done for the 240 px list height. |
| STD-D1-11 | Info | CI: runs 50206628879 (`ec9fb15b`, step "Pester tests of the scripts (deploy/windows/tests)") and 50034978638 (`41aa1e20`, step "Update to a broken release, and see it rolled back (update.ps1)"); also E2E shard 3 on run 50071906471 (`d684624c`) and shard 4 on run 49974039370 (`66ac0d69`) | CLAUDE.md section 9 item 1 (fully green CI); DoD | Four of the seven master push runs are not fully green: "Stage 13: Windows package" failed on two (not a required check; the failing steps are in `deploy/windows`, which this delta does not touch) and "Stage 12: E2E" had one red shard on two others ("Stages 1 to 11" red on the push run, green on the PR run that merged). Nothing in the delta explains either, so this is a note for the orchestrator, not a finding against the code. | A red Stage 13 on the tip means the Windows package is not proven at `ec9fb15b`; the E2E reds suggest a flake the PR runs did not show. | Re-run Stage 13 on `ec9fb15b` before G8 and record the result; link the two E2E reds to DEF-037-style flake follow-ups if they repeat. |
| STD-D1-12 | Info | `docs/` (not touched by the delta) | CS section 8 (documentation updated when behaviour changes) | Behaviour that changed and is described in the architecture or UX spec: dialog width now capped at 560 px (`--dialog-w`), the SCR-06 bar sticky at the bottom, the folder block of SCR-03, the tree floor 300/248 px. The commits reference rulings (`scr06-tree-look-2026-12-16`, amendments 1 to 5, DL-814 to DL-828) and the story PRs touched no `docs/` file. | If the architecture's "Sticky bars" and tree-width sections are not on the records branch, they still describe the old bar and the 240 px minimum. | Records pass: confirm architecture section 11 "Sticky bars" and the tree-width section name the SCR-06 bar and the new floors; I do not edit the architect's file. |
| STD-D1-13 | Info (good practice) | whole delta | CS sections 5, 6, 9, 10 | (a) **Red then green inside one PR** (#1138: the F-G case first, red on the old rule, then the rule, then the fixture fix) with the key on each commit. (b) **One query written once in TypeScript and held to the CSS by a unit test** (`TREE_WIDTH_TOUCH_QUERY`, `tree-width-touch-floor.test.ts:216-217`). (c) **A source-wide guard** for classes that draw nothing (`spacing-scale-classes.test.ts`) that replaced three single-file guards and carries its own plant-a-fault cases. (d) **A stored width is shown as the floor but not rewritten** until the person changes it (`keyKeepsStoredWidth`, `tree-width-gestures.ts:65`; `STORED_WIDTH_LEAST`, `tree-width.ts:11-12`): a user's data is not changed by a layout rule. (e) **Pure rules in `lib/ui`, browser read in `components/`** (`use-tree-width-floor.ts`, with a server snapshot so first paint matches the server). (f) **Commit bodies** state the defect, the CI run and the first-load size against its ceiling. (g) **Every `test.skip` has a reason string.** | None. | Keep. |

<details><summary>Detailed notes and code suggestions</summary>

### STD-D1-01 (CSS floor written three times)

**Current** (`globals.css:498-500`)
```css
[data-review-columns] { grid-template-columns: max(min(300px, 100% - 248px), var(--tree-w)) minmax(0, 1fr); }
#parts-tree-column { min-width: min(300px, 100% - 248px); }
[data-drawing-region] { max-width: calc(100% - max(min(300px, 100% - 248px), var(--tree-w)) - 14.5rem - 2 * var(--s-4)); }
```
**Suggested**
```css
@media (width >= 1024px) and (not (pointer: fine)) {
  :root {
    --tree-floor-touch: 300px;   /* TREE_WIDTH_MIN_TOUCH */
    --tree-room-for-form: 248px; /* TREE_FORM_GAP + FORM_MIN_WIDTH */
    --tree-floor: min(var(--tree-floor-touch), 100% - var(--tree-room-for-form));
  }
  [data-review-columns] { grid-template-columns: max(var(--tree-floor), var(--tree-w)) minmax(0, 1fr); }
  #parts-tree-column { min-width: var(--tree-floor); }
}
```
(`100%` in a custom property resolves where it is used, so keep the property on the elements that use it if `:root` gives the wrong containing block.)

### STD-D1-08 (required floor)

**Current**
```ts
export const presetOfWidth = (width: number, floor: number = TREE_WIDTH_MIN): TreeWidthPreset | null => ...
```
**Suggested**
```ts
export const presetOfWidth = (width: number, floor: number): TreeWidthPreset | null => ...
```

### STD-D1-06 (one decision, one evaluation)

**Suggested** (in `EstimateReview`, before the `return`)
```ts
const cancel = cancelOffer(viewerRole, costs.approval);
const onlyAdminCancels = !isIgnored && !isLocked(header.status) && cancel?.kind === 'lead';
```
</details>

## Previous Findings

Not a re-review. The baseline's open items were not re-measured here except where this delta touches them: STD-F-03 (functions over 40 lines) is unchanged in count (`ReviewActions` 99 to 90 lines, `TreeRow` 52 to 61, `EstimateReview` 164 to 173; all three were already over), STD-F-04 (files over 400 lines) grew by the files in STD-D1-05, STD-F-11 (no formatter) is unchanged. No `eslint-disable` was added, so the count of three from STD-G8-04 holds.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-N-ec9fb15b/standards.md`
- Jira / GitHub updates: none made (no Blocker, Critical or Major; the brief asked for one file only)
- Open questions: none
- Risks raised: none new (STD-D1-11 asks the orchestrator to re-run Stage 13 on `ec9fb15b`)
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 9, Info 4
- Recommended next agent: orchestrator, to fold this into the delta consolidation; reviewer-quality / reviewer-performance for their lanes
