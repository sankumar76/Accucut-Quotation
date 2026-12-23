# Review Report — AQP-540 (DEF-174) slice 2 — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2); DL-547 (b) and T5: the change touches the NFR-002 cost boundary and opens a Lead's editing of the surface treatments) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-540-form-parity` (PR #941) |
| Commit reviewed | `a945cb82` (merge base `904011e9`; 1 behind `master` `18121a2f`, which is #939) |
| Date | 2026-12-04 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary
While the estimate is editable (Draft or Prepared, not ignored), the Lead's and the Admin's part form is now the Engineer's form. It has the intro line, every hint, no "Not entered", and the real surface-treatments list instead of chips. A read-only estimate (Approved, Quoted, Ignored) keeps the Stage 1 look. Before the island can save, the page's first paint draws the same editing look through `editableLook`, with the boxes still read-only and the checkboxes disabled.

A Lead's treatment choice adds **no new write path**. It goes through the same `saveInputs` as every other field: the estimate lock, `assertEditable`, the revision check, validation, and the Lead's audit entry written in the same transaction. Step-up is not involved in input edits, before or after.

Nothing added carries a figure, rate or formula. The new words (the intro line and the hints) are the form definition's own and are already shown to Engineers. The Engineer's form takes the same branches as on `master`. There are three Minor findings (an inaccurate PR body, an incomplete overlap list, and the read-only half of LT-8 lacking a browser assertion) and three Info notes. None blocks the merge.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 3 |
| Info | 3 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr diff 941`; `git log 904011e9..a945cb82` (`b93536bf` red, `a4ece3c1` fix, `8f22d6bd` and `a945cb82` two more fixes) | 12 files: 6 `src/` (form, ghost, picture slot, `review-look.ts`, `form-layout.ts`, a one-line prop in `estimate-review.tsx`) and 6 tests. Inside DL-547 (3) DEF-174. No `tests/security/`, `scripts/`, `.github/` or config change. |
| Red-first (T1) | PR body: `b93536bf`, run 47343888180 (10 unit cases red in 3 files; both E2E cases red at 3 widths) | As stated. The two later fix commits came after the first-paint guards caught a 16 px and a 24 px move (the test comments say so). QLT-01. |
| Run of this head | `gh run view 47360396271` | `pull_request`, head `a945cb82`, attempt 1, every job success. |
| E2E totals | run log | 681 + 681 + 692 + (676 + 4 flaky) = 2,734; skipped 19 / 19 / 8 / 20. The new case `estimate-review-tree.spec.ts:221` passes on attempt 1 at [mobile], [tablet] and [desktop]. |
| Flaky (4, all [desktop], shard 4) | run log | `estimate-form-sections.spec.ts:525`, `estimate-form.spec.ts:263`, `:294` and `:308`: tests 5 to 8 at shard start, all at once, `waitForForm` `form[data-part-form]` not found in 15 s, every retry green. This is the same cold-start set as #926's QLT-05 (b). QLT-05. |
| Unit / integration | run log | Unit 586 / 586 files; Stage 11 765 / 765. |
| Stage 11b (T3) | run log | `/estimates/[code] gzip 194,035`, at or below 194,100 B. The run's merge ref predates #939, so the next run of record will read lower. The body's local delta is +2 B. |
| NFR-002 guards | run log | `canary-scan.spec.ts:136` and `:190` ✓ at 3 widths. All unit files green, including `estimate-review-architecture.test.ts` (part form, `part-fields.tsx` and `review-look.ts` import no figure) and `estimate-page.test.ts` AC-6 strict scans. |
| Retries, waits, time-outs | grep of added lines | None added. |

## Authorisation (CHECK 2)
| Check | Result | Evidence |
|---|---|---|
| Same client path as every field | PASS | `part-fields.tsx:266-273`: `onToggle` → `values.setText` + `values.commit(flag, text)`, the Engineer's own handler, unchanged. Only `review={readOnlyLook}` decides chips or list. |
| Same server checks | PASS | `estimate-inputs.ts:216-262` `saveInputs`: `lockForChange` (`:226`, which calls `assertEditable`: ignored refused, `canEditInputs` for the Lead and Admin on Draft or Prepared), the part's revision (409), `readValues` validation (a flag is `"1"` or `"0"`), the hidden-field rule, and the conditional write. |
| Audit | PASS | `:260` `trace.audit.recordMany(... inputsChanged ...)` in the same transaction for a Lead or Admin. A flag is worded Yes or No (`src/lib/estimate/input-change.ts:53-54`; `tests/unit/estimate/input-change.test.ts:81` "shows a flag as Yes or No"). |
| Step-up | PASS (unchanged) | Input edits have no step-up on `master` either. Only approval actions do, and none is touched. |
| No new write path | PASS | No route, service or manifest change. Before this PR the server already accepted flag keys from a Lead; only the UI did not offer them. |
| First paint cannot write | PASS | With `editableLook` and `editable=false`, `surface-treatments.tsx:83` renders `disabled={!editable}` checkboxes, and the boxes are `readOnly` (unit "is read-only all the same"). QLT-04. |

## Security and NFR-002 (CHECK 1)
PASS. The changed files in `estimate-workspace/` import nothing new besides `FORM_INTRO`, `INTRO_LINE`, `SURFACE_HINT` and type-only props. The flags added to shared components are `editableLook`, on the Lead's existing `PartReview` prop, and `unframed`, a layout flag. Both are look and layout only and carry no cost, price or approval data, so they meet DL-547 (3)'s intent (no cost module or field reaches the Engineer's bundle or payloads). The Lead's Draft ghost strict scan (`estimate-page.test.ts` SEC-833-04) still fails on any word that is not on its allow-list. The test that fails if a shared component drew a cost on the Engineer's route is the same as for slice 1: `canary-scan.spec.ts:136` (runtime) and the architecture tests named there (static).

## Correctness against the spec (CHECK 3, LT-8)
| Item | Result | Evidence |
|---|---|---|
| Editable: intro line after the notice, word for word | PASS | `part-fields.tsx:226`; ghost `part-form-ghost.tsx:177`. Unit order case; E2E AC-2 and `:221`. |
| Editable: every hint, the picture's too | PASS | `field` (not `reviewField`) when `!readOnlyLook` (`:280-294`). The picture's hint is drawn by its lazy control (E2E reads it). |
| Editable: no "Not entered" | PASS | `FieldRenderer review={readOnlyLook}`. Unit; E2E `getByText('Not entered')` count 0. |
| Editable: the treatments list with its hint, and a choice is saved | PASS | E2E `:221`: "None selected", choose Primer, PUT 200, "1 selected: Primer", axe clean, at 3 widths. |
| Read-only estimate keeps the Stage 1 look | PASS (unit only) | `readOnlyLook` true when `!editable && editableLook !== true`; unit "a read-only estimate keeps the Stage 1 review look". There is no browser assertion. QLT-03. |
| First paint moves nothing at the swap (DL-465, PF-4) | PASS | Ghost and skeleton heights follow `unframed`; `picture-zone-reserve.test.ts` holds the parts. The first-paint-move and partform-placeholder guards are green at 3 widths on this run. |
| The Engineer's form is unchanged | PASS | With `review === undefined`, `readOnlyLook` is false and `unframed` is false, so `hinted && !unframed` equals `hinted` and the intro guard is null: the same branches as `master`. Engineer suites at [mobile] and [tablet] pass on attempt 1. |

## Accessibility (CHECK 4)
PASS. The treatments control is the Engineer's (button with `aria-haspopup="dialog"`, a dialog named "Surface treatments", checkboxes named by option). E2E axe after the choice at 3 widths. The intro line is plain text after the notice, in visual order.

## Changed assertions and steps (for master's ruling)
| Item | Verdict | Why |
|---|---|---|
| `tests/e2e/estimate-review.spec.ts` AC-2: `not.toContainText("Every field is needed to Calculate")` becomes `toContainText(full intro)` plus "Not entered" count 0 plus the list button visible | **Changed, not weakened** (stronger) | LT-8 reverses the behaviour. Three positive assertions replace one negative. |
| `tests/unit/part-form-ghost.test.ts` PF-2 narrowed to `editable: false` | **Changed, not weakened** | PF-2's purpose (the ghost's lines equal the form's lines) is kept for the read-only ghost. The editable Lead ghost's lines, now the Engineer's, are asserted by the new "DEF-174 (ux-spec LT-8)" case, with hints, intro and treatments hint, and its negative for the locked ghost. |
| `tests/unit/estimate-page.test.ts` SEC-833-04: the Lead (Draft) ghost's allow-list gains `FORM_INTRO`, `SURFACE_HINT` and the definition's hints | **Changed, not weakened** | A Draft is editable for the Lead, so the ghost is the Engineer's form without values. The added words are exactly the form definition's own, which the Engineer's ghost already allows. The strict scan still fails on any other word, figure or class token. |
| `tests/unit/picture-zone-reserve.test.ts`: unchanged lines plus two cases | **Not changed** (additions) | The diff is +54 −0. The PF-19 guard lines are untouched. |

## Tests (CHECK 6)
PASS with QLT-03. Unit: `review-editable-look.test.ts` (editable, first-paint and read-only looks), the ghost cases, and the picture parts. E2E: the AC-2 lines and `:221`. No retry, wait or time-out changed.

## Scope and overlaps (CHECK 7)
The files are inside DEF-174. The overlap list is incomplete (QLT-02).

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | Minor | PR #941 body, "What changes" bullet 5, "Tests" and "Red first" | DL-547 T1, T7 (master rules on the body); CLAUDE.md §6 rule 1 | (a) "The picture reserve on `#row-inputs` is the hinted box (146, 130, 114 px); the separate 'held' reserve goes" is not what the head does. `estimate-review.tsx:156` still picks `PICTURE_ZONE_RESERVE_HELD` or `PICTURE_ZONE_RESERVE`, and `8f22d6bd` made the Lead's box the unhinted one ("follows the layout, not the hint"). (b) "Tests" says `picture-zone-reserve.test.ts` was "rewritten for the hinted reserve", while "Changed assertions" correctly says it is unchanged plus two cases. (c) "Red first" names `a4ece3c1` as the fix and omits `8f22d6bd` and `a945cb82`, and the runs whose first-paint guards (16 px at 768 px, then 24 px) led to them. | Master's merge ruling reads a stale description of the layout change. | Rewrite bullet 5 to match the head, drop "rewritten", and add the two commits with their run IDs. No code change. |
| QLT-02 | Minor | PR #941 body, "Files shared with other open AQP-540 PRs" | DL-548 (3); DL-147 | It names `estimate-review.tsx` with slice 1 but lists `part-fields.tsx` only for 3b. Slice 1 also changes `part-fields.tsx` (the fold effect, `:177-183` on its head), and both E2E spec files. `git merge-tree 9a1eaa12 a945cb82` and `git merge-tree 6faf6ba4 a945cb82` both report a **content conflict in `tests/e2e/estimate-review-tree.spec.ts`** (both add a case after `:217` and both change the `./support/part-form` import). The source files auto-merge. | The later PR meets an unpredicted conflict, and a new run of record follows anyway (T7). | List the overlaps. When this PR takes `master` after slice 1 (DL-548 order), keep both cases and one import. |
| QLT-03 | Minor | `tests/e2e/estimate-review-tree.spec.ts` (AQP-496 ignored case, `:245` on this head) or an Approved RO case in `tests/e2e/estimate-review.spec.ts` | ux-spec 0.41 LT-8, second half; test adequacy | The read-only half of LT-8 (no intro, no hints except the quantity one, "Not entered", chips) is held only by a static render (`review-editable-look.test.ts`). No browser case asserts it on an Approved, Quoted or Ignored estimate, though the new flag logic (`readOnlyLook`) is what decides it. | A future change to `editableLook` wiring could give a locked estimate the editing look (a live-looking list with disabled boxes) and no E2E would notice. | Add three lines to the existing ignored case: `not.toContainText(FORM_INTRO)`, the chips present (`[data-treatments]` with no `button`), and no `button` named `/^Surface treatments/`. |
| QLT-04 | Info | `part-fields.tsx:200, 266`; `surface-treatments.tsx:83` | LT-8; DL-465 | On the first paint, before the island arrives, the treatments trigger is live and opens the list with disabled checkboxes (the Engineer's locked look). If the island replaces the columns while the list is open, the popover goes with it and focus falls to the body. Nothing can be sent, and the window is the island's load time. | Fail-safe. A rare, momentary focus loss. | None before G8. If the ux-expert prefers, the first paint could draw the trigger `aria-disabled`. Fold into the DL-554 (3) lazy-load item if it is ever seen. |
| QLT-05 | Info | run 47360396271 shard 4 | DL-547 T2 | The 4 flaky [desktop] cases are the Engineer's form suites, failing together at the shard's start on `waitForForm` (15 s) and green on retry. That is the cold-start pattern named in #926's review (QLT-05 (b)), on a PR that did not touch forms. This PR's Engineer branches equal `master`'s (above), and the same cases pass on attempt 1 at [mobile] and [tablet]. | Not shown to be caused by this PR. | QA names them against the cold-start watch. A recurrence on the run of record comes to master (T2). |
| QLT-06 | Info | `tests/e2e/estimate-review-tree.spec.ts:221` | ux-spec 0.41 "Verification" (an Admin as well as a Lead) | The new case signs in as a Lead only. The code path is role-agnostic: `canEditInputs` treats the Lead and the Admin the same, and so does the audit `actorRole`. | — | QA's scoped re-read (DL-547 (5)) covers one Admin pass, or add an Admin variant after G8. |

## Hand-off notes for master's merge ruling
- Order per DL-548 (3): after slice 1, so this PR takes `master` by a merge commit (resolving QLT-02's conflict) and needs a new run of record at 0 behind after DL-551.
- Stage 11b must be read on that new run; this run's 194,035 B predates #939.
