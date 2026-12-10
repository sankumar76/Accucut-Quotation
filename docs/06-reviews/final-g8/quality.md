# Review Report: final review before G8 (whole product at H0 = `28c69084`): Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality. Lane: functional correctness against the ACs, design, maintainability, edge cases, error paths, concurrency, test adequacy, and the security correctness of NFR-002, auth, step-up and approvals |
| Review round | 2 of the §9 (3) final review. Round 1 was at `e2483eb6` (3 Dec, commit `c5d381c1`, kept in git history). This round follows DL-706: the review started when development was complete, it is staggered, and reviewer-quality goes first |
| **H0** | **`master` `28c69084`** (#1084, AQP-578). Before G8 this reviewer reads `git diff 28c69084..<frozen head>` in the quality lane (DL-706 (2)(b)) |
| Base of the in-depth read | `e2483eb6` (round 1) … `28c69084`: 19 product commits; `src`, `prisma`, `scripts`, `deploy`: 109 files, +2,317 −639 |
| Date | 2026-12-10 |
| **Verdict** | **REQUEST CHANGES (one Major: QLT-G8-01, #1089).** No Blocker and no Critical. The Major is a small product fix in the hardening window. It also removes the product-side cause of DEF-211 (#1087) |

## Summary

The server and data layers changed little since round 1, and what changed holds the disciplines round 1 checked:
- **DEF-173 (the folder path as free text).** The migration is one transaction, has rollback notes, and its CHECK is deliberately looser than the code's `folderPathProblem`. Only a UNC path ever becomes a link. A web address that carries credentials is refused. Every `folderUrl` reader takes `null`.
- **DEF-205 (no field values in the address).** Three independent layers: CSP `form-action 'none'`, `GuardedForm`'s `method="post"` with no `action`, and submit buttons held until hydration with the typed values pulled into state.
- **DEF-172 (the session-ended notice only in the expired tab).** A marker that only picks the words, and an allow-listed redirect.
- **The DEF-174 slices.** The Lead's island reuses the Engineer's tree code, but the figures are handed in as elements and never pass through the Engineer's code. The Engineer's page still has no route to the review folder (NFR-002).

**The Major is in the review screen's client code, where several PRs, each reviewed alone, interact.** The figure tiles hide BL, BN and BO whenever any element in the review root is `aria-busy="true"` (`figure-tiles.tsx:62-63`). DEF-174 slice 3b and AQP-540 (DL-551) put a move-handle stand-in into every row of the Lead's editable tree. That stand-in is permanently `aria-busy="true"` until the lazy toolbar chunk arrives. As a result:
- the totals flash to skeletons on every open of a Draft or Prepared review;
- they stay hidden until a reload if that chunk fails twice;
- the same code is behind DEF-211 and the DL-692 / DL-693 readings.

| Severity | Count (new this round) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (QLT-G8-01, #1089) |
| Minor | 2 (QLT-G8-02, QLT-G8-03) |
| Info | 3 (QLT-G8-04 to QLT-G8-06) |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading at H0 | `git show 28c69084:<path>`, `git grep -n … 28c69084 -- src tests`, `git diff e2483eb6 28c69084` from the records-u worktree (fetched; no checkout, no build, no new worktree) | Done (scope below) |
| Combined reviews on record for the delta (evidence, not redone) | `docs/06-reviews/AQP-538`, `AQP-539`, `AQP-540-slice2`, `-slice3a`, `-slice3b`, `-rowactions`, `-tabfocus`, `AQP-544`, `AQP-545`, `AQP-546`, `AQP-547`, `AQP-572`, `AQP-575`, `AQP-576` | Each ends with no open Blocker, Critical or Major in quality. I read the code at H0 for how these changes interact, which a per-PR review cannot see |
| CI on H0 | `gh run list --commit 28c69084…` | Windows package 48463994557: **success**. CI 48463994515: **in progress** when this was written, so its result is not read here |
| Suites run locally | none | **Not run.** The brief forbids `npm ci`, builds and local browser tests (CI runs them). Every statement below comes from reading code |
| Duplicate check | `gh issue list --state all --search …` ("figure tiles aria-busy", "QLT-G8", "stand-in skeleton tiles") | No duplicate. #1089 filed. DEF-211 (#1087) is cross-referenced, not duplicated |

## Findings (new)

| ID | Severity | File:line (H0 `28c69084`) | Rule / FR / AC | Issue | Why | Fix (and the test that would catch it) |
|----|----------|-----------|-----------------|-------|-----|-----|
| QLT-G8-01 | **Major** (#1089) | `src/components/features/estimate-review/figure-tiles.tsx:62-63`; `src/components/features/estimate-review/estimate-review.tsx:205`; `src/components/features/estimate-workspace/row-actions.tsx:70`, `:87-89`, `:111`; `src/components/features/estimate-review-edit/review-tree-editor.tsx:241`; `tests/unit/estimate-review-screen.test.ts:306`; `tests/e2e/approve.spec.ts:284-289` | STORY-06.04 AC-9 (the skeleton is shown while a **recalculation** is under way); UX spec SCR-06 "Loading: tile skeletons"; checklist 3 (error paths); DL-692 (3), DL-693, DL-704 | **The totals hide for any busy element in the review root.** The selector `group-has-[[aria-busy=true]]/review` matches more than the Recalculate button. On a Draft or Prepared estimate the Lead's island draws `TreePanel`, and each row's `RowActions` draws a **move-handle stand-in with a fixed `aria-busy="true"`** (`row-actions.tsx:111`) until `row-actions-body` arrives. `sr-only` does not stop `:has()` from matching it. If the chunk fails twice, `useLazyComponent` sets `gaveUp`. `RowActions` reads only `Component` (no retry, no fallback: AQP-540-rowactions QLT-01), so the stand-ins **stay busy**. Also, every first-open action button (Approve, Cancel approval, Change customer, Ignore, Restore, Mark as quoted, Remove price, Unlock and Send back) blanks the totals while its dialog's code loads | (1) **Every open of an editable review** flashes BL, BN and BO to skeletons for about 1 s. The screen says "recalculating" when nothing is, and a screen reader loses the figures for that time. (2) **The totals stay hidden for that Lead until a reload** if the toolbar chunk fails twice: a weak workshop Wi-Fi, or an update installed while a tab is open, which turns old chunk names into 404s. This is on the approval screen. It is the condition DL-704 set for grading the product question above Sev-4. (3) It is the code cause of **DEF-211** (#1087, P2): `totalOnTheTile` waits for the figure to be visible, then reads it once, and the stand-ins mount after the wait. It also explains the "computed hidden, busy 0" readings at +1.2 to 1.4 s on every width, and it feeds RISK-051 (score 9). The transient flash alone would be a Minor. (2) and (3) make it a Major | Key the skeleton on the recalculation alone: in `recalculate-button.tsx:100` add `data-recalculating={busy \|\| undefined}`; in `figure-tiles.tsx:62-63` use `group-has-[[data-recalculating]]/review:invisible` and `…:block`; update `estimate-review-screen.test.ts:306`. Separately, give `RowActions` a way back after `gaveUp` (`retry` on the stand-in's next press or focus), or drop the stand-in's `aria-busy` once `gaveUp` is set. **Tests:** a unit test showing that a stand-in in the review root does not match the tile's hide selector. An E2E on a Prepared estimate that holds the `row-actions-body` chunk with `page.route` for 2 s, then fails it twice, and asserts that the BL figure stays visible with non-empty `innerText` throughout. `approve.spec.ts` then needs no change, and DEF-211's close term can be read on it |
| QLT-G8-02 | Minor | `src/lib/estimates/review-tree-edit.ts:34-39` (`writeRowAddress`), `:91` (`refreshing` branch); `src/components/features/estimate-review-edit/review-tree-editor.tsx:156-162`, `:205-210` | DL-699 product question; ED rules 4.7 (c) (the address names the open row, so a reload and a shared link open it) | **The address and the island can part after a traversal that commits during a refresh, and only unsaved text mends it.** `followAddress` records an address that commits while a refresh is in flight as seen, and opens no row (`:91`, by design, against DEF-150). The mend effect writes the island's row back only when `hasUnsaved()` (`:208`). So with nothing unsaved, the address can name row A while the island shows row B. A row link to A is then a `replace` to the same URL, and `useSearchParams` does not change, so `rowParam === seenRow` and nothing opens. Only a press on another row, or a reload, resyncs. Also, `writeRowAddress` checks only the `row` value, not the pathname. If a Back to another page commits before the island's passive effect runs, it would write `?row=` onto that page's entry. That is a timing inference with a window of one frame | The title and the form agree, so a save always goes to the row on screen (no data risk). The address is wrong for a reload or a copied link, and one press appears to do nothing. Sev-4 class. Inference from code, not reproduced | (a) Also run the mend when a refresh ends: in the second effect, depend on `refreshing` and drop the `hasUnsaved()` condition once `!refreshing` and nothing is dirty. Or, in `followAddress`, keep `seen` unchanged for a refreshing commit whose row differs from the island's, so the next render after the refresh follows or mends it. (b) In `writeRowAddress`, return when `new URL(href).pathname` is not the island's `/estimates/<code>`. **Tests:** two `review-address-follow` unit rows: "a traversal committed while refreshing, then the refresh ends, nothing dirty → the address is the island's row", and "a write with another pathname → no `replaceState`" |
| QLT-G8-03 | Minor | `src/components/features/estimate-workspace/press-hold.ts:103-115` (`createSettleGuard`), `:140-162` (`onDown` and `onClick`); no `touch-action` on the tree (the only `touch-action` in `src` is `tree-resize-handle.tsx:26`) | Rule P2 (AQP-419 comment 13032); DL-681 | **Rule P2's guard is armed by tap 1's `click`, and nothing in the page guarantees that the click comes before tap 2's `pointerdown`.** `pointerdown` is dispatched at once, and `click` only after the tap gesture is confirmed. A browser that still waits to see whether a tap is the first of a double-tap zoom can deliver tap 2's `pointerdown` while `last` is unset. The page sets no `touch-action: manipulation`, which is what removes that wait. **Assumption, not verified on a device:** with Next's default `width=device-width` viewport, current Chrome on Android and iOS Safari do not wait. In that case the order holds and the guard works as master's DL-681 proof says | If a device does wait, the second tap of a double tap on a row name at a touch width could land on the new row's "+" and add a Fastener, which is DEF-177's product path. Unshown, which is why this is a Minor | Add `touch-action: manipulation` to the tree container (`#<treeId>`, or `PartsTreeList`'s root): one class, no behaviour change for a mouse. Optionally also arm the guard from the link's `pointerup` (the same point and time base). **Test:** a unit test of `attachPressHold` that arms from `pointerup`; the real-device check stays with the ux-expert (DL-681) |
| QLT-G8-04 | Info (carried, now with a consequence) | `src/components/features/estimate-workspace/row-actions.tsx:70` | AQP-540-rowactions QLT-01 (Minor, hardening) | The toolbar shell still ignores `failed`, `gaveUp` and `retry`. If the chunk is lost, the Engineer's and the Lead's tree has no move, "+" or "-" for the rest of the visit, with no word. QLT-G8-01 adds the consequence on the review (the hidden totals) | No data at risk | Fix with QLT-G8-01 (see its fix) |
| QLT-G8-05 | Info (process) | `src/app/(portal)/estimates/[code]/engineer-ghost.tsx:18` (imported only by `tests/unit/estimate-page.test.ts:7` and `tests/unit/part-form-ghost.test.ts:8`); `src/server/services/estimate-inputs.ts:120`, `:265` (`visibleInputs`, no caller in `src` or `tests`) | Round 1 QLT-G-02 | QLT-G-02 is unchanged. Its trap (`visibleInputs` builds values with no scope) is still there | — | As round 1. It stays on the DL-312 Minor list |
| QLT-G8-06 | Info (good practice) | `src/lib/tasks/folder-path.ts` (`folderPathProblem`, one order for screen and server); `prisma/migrations/20261204100000_task_folder_path_free_text/migration.sql`; `src/components/shared/guarded-form.tsx`; `src/lib/ui/pull-form-values.ts` (`pullThenRelease` always releases); `src/lib/security/csp.ts` (hashes computed from the constants); `src/lib/auth/tab-session.ts` (`SIGN_IN_ADDRESS` allow-list) | — | Done well: defence in depth on the DEF-205 path; a database CHECK that is looser than the application rule, so the rule can change without a migration; and no `folderUrl` reader assumes a non-null link | — | — |

## Answers to the open final-review items (`docs/project-state.md`)

| Item | Answer (code read at H0; no device, no browser) |
|------|------|
| **DL-693: what sets `first.pending` without a press?** | **Nothing.** `first.pending` comes only from `activate`. Every caller of `activate` is a press handler or a replay of a press (the 23 callers found by grep, for example `approve-button.tsx:84`, `tree-column.tsx:128` for a phone stand-in that was pressed, and `move-handle.tsx:85` `ReplayPress`). The other caller is the early-tap hand-over at `use-first-open.ts:101-104`, which reads the record that only a **click** writes (`early-intent-script.ts:25`). Prefetch and hydration do not set it. **The busy element with no press is the toolbar stand-in** (`row-actions.tsx:111`, fixed `aria-busy="true"`), drawn in every row of the Lead's editable tree until its chunk arrives. That is QLT-G8-01. Pressing any of the eight review action buttons also blanks the totals until its dialog's code arrives, which is the same over-match |
| **DL-692 (3) and DL-704: the tiles hide for any busy element. Narrow the selector?** | **Yes, narrow it to the recalculation** (QLT-G8-01; the ux-expert confirms the design intent). The over-match is not only cosmetic. A chunk that fails twice leaves the totals hidden until a reload, which is the "stays empty for a person" condition of DL-704. In code, narrowing touches one attribute and two class names. Whether the tablet tiles paint after the heading is the ux-expert's to answer on the running build |
| **DL-699: can a Back within about 100 ms of the island's own `writeRowAddress` leave the address and the island on different rows, and does the next navigation put them back in step?** | **Not through the write itself. Yes through the refresh branch, at most Sev-4 (QLT-G8-02).** (1) The review's row links use `replace` (`review-tree-row.tsx:81`). So the entry below a review entry is normally another page (Back unmounts the island: no mismatch), or the leave guard's own entry, whose traversal `held` and the mend effect cover while text is unsaved. (2) If the write and the Back's restore both reach the router, the later restore wins and `followAddress` opens its row, so they stay in step. If the Back lands before the island's passive effect, `writeRowAddress` rewrites the entry Back landed on with the island's row, so they stay in step, but the Back is undone (and, inferred, a different page's entry could gain `?row=`). (3) **They can part** when the traversal commits while a refresh is in flight: `review-tree-edit.ts:91` records the address as seen and opens nothing, and `review-tree-editor.tsx:208` mends only when something is unsaved. (4) **The next navigation** puts them back in step if it names a different row. A press on the row the address already names does nothing (same URL, `rowParam === seenRow`). A reload opens the address's row. No save can go to an unnamed row: the title and the form always agree |
| **DL-681: could a real touch device dispatch tap 2's `pointerdown` before tap 1's `click` arms the rule P2 guard?** | **In principle yes, if the browser delays the click to wait for a double-tap zoom.** The page does nothing to rule that out (no `touch-action: manipulation`; QLT-G8-03). **Assumption:** with Next's default `width=device-width` viewport, current mobile Chrome and Safari dispatch the click without that delay, so the order holds. A browser that does treat the pair as a double-tap zoom normally sends no click for either tap, so the "+" would not fire anyway. Not shown on a device. The ux-expert's real-device check at a touch width settles it. Cheap hardening: `touch-action: manipulation` on the tree |
| #1086 (QLT-1085-01, Major, before G8), #1081 (QLT-1060-01) | Open and carried, not re-raised. #1086 is a test-harness Major from the #1085 review |

## Re-check of this round's findings (hardening fixes)

| Finding | Severity | Fix PR / head | Status | Evidence |
|---|---|---|---|---|
| QLT-G8-01 (#1089) | Major | #1091 (AQP-579), head `92766038`, from `28c69084`; 5 files, +25 −8 | **Fixed** (2026-12-10). DL-707 (2) terms (a) to (d) are met, and this is term (e). The squash still needs a green run of record: CI 48468267801 was pending when I read it | PR review https://github.com/sankumar76/Accucut-Quotation/pull/1091#pullrequestreview-6273517782. `figure-tiles.tsx:62-63` keys on `data-recalculating=true`. `recalculate-button.tsx:100` sets it from `busy`. By `git grep`, the only recompute control on the review is that button: "anyway" is the same `press`, the approve dialog's "Recalculate first" only reads again, and `calculate-client` is SCR-05 only. No other `aria-busy` change; `row-actions.tsx` untouched; no E2E change. Unit cases: `estimate-review-screen.test.ts:306-314` and `recalculate-client.test.ts` |
| QLT-G8-07 (new on #1091's re-check) | Minor | — | Open, for the DL-312 list (a test-text-only follow-up after the squash) | The old rationale ("the review hides its figure tiles behind a busy element") is still stated in `tests/unit/review-tree-column.test.ts:136`, `tests/e2e/estimate-review-tree-area.spec.ts:543`, `:560` and `tests/e2e/approve-override.spec.ts:118`, `:142`. The assertions stay true; only the stated reason is now wrong. Not needed for "Fixed" |
| QLT-1085-01 (#1086) | Major (carried into the hardening window, DL-701) | #1092 (AQP-572), head `cc43bc3a`, from `c16257db`; 8 files, +311 −57, tests and `eslint.config.mjs` only | **Fixed in code** (2026-12-10). Browser proof: the run of record must show the two new QLT-1085-02 controls and the three existing controls passing at attempt 1 at three widths (CI pending when I read it) | PR review https://github.com/sankumar76/Accucut-Quotation/pull/1092#pullrequestreview-6273575221. `_cspWorker` wraps `browser.newContext` per worker, which covers the test context, `beforeAll` contexts and `browser.newPage`. `reporter()` binds a context made during a test to that test, so its late reports are printed and never counted. `_cspJudgement` judges before the context closes. One sink per worker process, so nothing crosses workers. No skip, only, retries or time-out change; no product file |
| QLT-1085-02, -04, -05 (#1086) | Minor | #1092 | **Fixed** | Two new controls in `security-headers.spec.ts` (`beforeAll` page with no fixture; `browser.newPage`). The import guard reads any folder, either quote style, `test as`, `import type` and `import *`, and covers `auth.setup.ts`; the lint glob is `{spec,setup}`. Unit cases for credentials, `javascript:` and `blob:` |
| QLT-1092-01 (new on #1092) | Minor | — | Open, for the DL-312 list; does not hold the squash | `tests/support/csp-violation.ts:114`: held entries (reported while no test runs) are recorded like the next test's own. They are unmarked, so the next test, possibly in another file, fails as if it had caused them. A held entry of a control's expected directive also satisfies that control. Fix: mark held entries, and never count them toward an expected directive. The docblock at `tests/e2e/support/test.ts:21` ("names it in its failure") becomes true with the marker |
| QLT-G8-04 | Minor | — | Unchanged. #1091 rightly leaves `row-actions.tsx` alone. A lost toolbar chunk no longer hides the totals, but the tree still has no toolbar and no word | DL-312 list |

## Re-check of round 1 (`e2483eb6`) and earlier end reviews at H0

| Finding | Severity | At `28c69084` | Evidence |
|---|---|---|---|
| QLT-G-01 (#913) Send back has no E2E and no client test | Major | **Fixed** (#915, DL-535); #913 closed | `tests/e2e/estimate-send-back.spec.ts`; `tests/unit/send-back-client.test.ts`, `send-back-dialog.test.ts`, `send-back-focus.test.ts` |
| QLT-G-02 dead code (`engineerGhost`, `visibleInputs`) | Minor | **Still open** (QLT-G8-05) | No caller in `src` |
| QLT-G-03 the Engineer is not told the send-back reason | Info | Deferred to after G8 by decision (DL-538; `project-state.md:732`) | — |
| QLT-G-04 the leave guard relies on unpublished Next behaviour | Info | Unchanged; `next` still pinned at exactly `16.4.5` (`package.json:31`) | — |
| QLT-G-05 | Info | — | — |
| QLT-F-02 (#684), QLT-F-03 (#685), QLT-F-06 (#688), QLT-F-07 (#689), #382, #626 | Minor | **Still open** (DL-312 Minor list) | Issues open |
| QLT-23, QLT-24, QLT-27 (CR-02), AQP-403 QLT-01 | Minor | Not re-read this round; DL-312 list | — |
| #696 (fixed in code at round 1) | Minor | Issue still **open**: close it | — |

**Not re-raised (fixed, waived or accepted in writing):** everything closed in `final/quality.md`, `final-cr01/quality.md` and `consolidated.md`, round 1 of this folder, and the combined reviews of the delta.

## AC / FR conformance (product changes since `e2483eb6`)

| Story / DEF | AC / point | Implemented in (H0) | Tested by | Result |
|---|---|---|---|---|
| AQP-539 DEF-173: the folder accepts UNC, drive and web addresses | FR-033, STORY-04.01 AC-3 and AC-4; only a UNC path is a link; no `javascript:`; no credentials | `folder-path.ts`; migration `20261204100000`; `task-service.ts`; `tasks.ts`; mail templates | `tests/integration/tasks/task-folder-path-migration.test.ts`; AQP-539 combined review | Met |
| AQP-572 DEF-205: no field values in the address | CWE-598; three layers | `csp.ts`, `guarded-form.tsx`, `submit-button.tsx`, `pull-form-values.ts` | AQP-572 combined review; #1060 | Met (#1081 Minor and #1086 Major open, both test or type hygiene) |
| AQP-538 DEF-172: the session-ended notice only in the expired tab | STORY-01.06 AC-3 | `tab-session*.ts`, `unauthorized.tsx`, `(portal)/layout.tsx` | AQP-538 combined review | Met |
| AQP-540 DEF-174 slices 1 to 3b: the Lead's tree is the Engineer's | NFR-002; ux-spec 0.41 LT-1 to LT-6 | `review-tree-editor.tsx`, `review-tree-column.tsx`, `tree-column.tsx`, `row-actions.tsx`, `part-form-seed.ts` `completenessOf` | Combined reviews of the slices | Met, **except QLT-G8-01** (AC-9's skeleton fires for the toolbar stand-ins) |
| AQP-544 / 546 DEF-178, DEF-180: no silent loss while the guard loads | STORY-05.08 AC-4 | `first-load-leave.ts`, `leaving-link.ts`, `leave-entry-mark.ts` | AQP-544 and AQP-546 combined reviews | Met |
| AQP-545 DEF-179: the autosave chunk is retried once, then the notice | DL-555 (B) | `use-lazy-component.ts` | AQP-545 combined review | Met. QLT-G8-04 is the toolbar's missing use of it |
| STORY-06.04 AC-9: tile skeletons while recalculating | AC-9 | `figure-tiles.tsx:62-63`; `recalculate-button.tsx:100` | `estimate-review-screen.test.ts:306` (pins the selector string only) | **Partly met: QLT-G8-01** |
| AQP-533, 534, 536: focus fixes (DEF-167, 168, 170) | WCAG 2.4.3 | `calculate-button.ts`, `unlock-*`, `send-back` focus | `send-back-focus.test.ts` and E2E | Met (logic read; layout is not this lane) |

## Scope read

- **In depth, the whole delta of product code since `e2483eb6`:**
  - server: `task-service.ts`, `tasks.ts` schema, the mail templates, the migration and `schema.prisma`, `csp.ts`, `(portal)/layout.tsx`, `unauthorized.tsx`, `review-page.tsx`, `part-form-seed.ts`;
  - libraries: `folder-path.ts`, `tab-session*.ts`, `pull-form-values.ts`, `first-load-leave.ts`, `review-tree-edit.ts`;
  - client: `guarded-form.tsx`, `row-actions.tsx`, `use-lazy-component.ts`, `use-first-open.ts`, `early-intent*.ts`, `figure-tiles.tsx`, `estimate-review.tsx`, `review-tree-editor.tsx`, `review-tree-column.tsx`, `review-tree-row.tsx`, `tree-button-stand-in.tsx`, `use-input-held.ts`, `press-hold.ts`, `recalculate-button.tsx`.
- **Whole product:** round 1 read the whole product at `e2483eb6`, and the server delta since then is small. The §9 (2) areas (auth, NFR-002, approvals and step-up, data integrity) were checked again where the delta touches them: the migration, the folder rule, the sign-in path forms, the session-ended gate, the review's server reads, and every `aria-busy` setter in `src` (by grep at H0).
- **Not covered, or only lightly:**
  - `leave-guard.ts` and `leave-guard.tsx` beyond their interfaces (many rounds of combined review);
  - the PowerShell scripts;
  - layout, CSS, accessibility conformance, first-load bytes and performance (other lanes);
  - no suite was run (forbidden by the brief), and CI on H0 was still in progress.

## Issues for other roles

- **developer (hardening window):**
  - QLT-G8-01 (#1089): the selector narrowing and the `RowActions` give-up path, with their tests. This lands before DEF-211's test fix is judged.
  - Minors QLT-G8-02 and QLT-G8-03 for the DL-312 list.
- **ux-expert:** confirm that the skeleton is for the recalculation only (QLT-G8-01). Do the DL-681 real-device check at a touch width, and check whether the tablet tiles paint after the heading.
- **qa-engineer / master:** after #1089 lands, read DEF-211's `totalOnTheTile` readings against it. The product-side cause should be gone.
- **orchestrator:** close #696. Add QLT-G8-02 and QLT-G8-03 (and QLT-G-02, still open) to the DL-312 Minor list.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/quality.md` (round 2 at H0 `28c69084`; round 1 is kept in git history at `c5d381c1`)
- Jira / GitHub updates: GitHub #1089 (QLT-G8-01, Major; labels `ai-delivery`, `tech-debt`, `final-review`); a hand-off comment on AQP-1
- Open questions: DL-681 real-device check (ux-expert); confirm the narrowing of the AC-9 skeleton (ux-expert)
- Risks raised: none new. QLT-G8-01 bears on RISK-051 and DEF-211
- Recommended next agent: developer for #1089, then reviewer-standards (the next staggered reviewer)
