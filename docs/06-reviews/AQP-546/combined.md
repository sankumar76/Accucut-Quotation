# Review Report — AQP-546 (DEF-180, Back and Forward while the leave guard is pending) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security and quality, §9 (2)) |
| PR | #966 `fix/AQP-546-back-while-guard-pending` (draft). Red proof: #964, run 47534998615 |
| Rulings applied | DL-563 (2) (Back split; "nothing that stays after the guard registers"), DL-569 (2) (QLT-05 remainder, QLT-09, QLT-10 as merge conditions), DL-573 (option A and its bounds (a) to (f)) |
| Round 1 | head `a278b40b` — https://github.com/sankumar76/Accucut-Quotation/pull/966#pullrequestreview-6204251160 — **REQUEST CHANGES** (1 Critical, 3 Major, 1 Minor, 2 Info) |
| Round 2 | head `1668076a` — https://github.com/sankumar76/Accucut-Quotation/pull/966#pullrequestreview-6204390574 — **REQUEST CHANGES** (open: 0 Blocker, 0 Critical, 2 Major, 0 Minor, 2 Info) |
| Label | `review:quality-changes-requested` |
| Date | 2026-12-05 |

Finding IDs continue from the DEF-178 review (`docs/06-reviews/AQP-544/combined.md`, QLT-01 to QLT-11), because #966 changes the same file and carries QLT-05, QLT-09 and QLT-10.

---

# Round 1 (head `a278b40b`)

## Summary
The fallback puts one extra history entry of the same address on top while something is unsaved. Back then lands on the page's own entry and asks with `confirm`; "Cancel" re-arms, and "OK" goes one step back. The push cuts off forward history, so Forward has nowhere to go.

**DL-569 (2) conditions, all met:**
- QLT-10: the clean-up ends the pending ask, with a unit case.
- QLT-05: the shell-link step is in the hand-over case, and a workspace-level failed-guard E2E has a link, another part and Back each ask.
- QLT-09: a `download` row, and a code note that `defaultPrevented` cannot be seen in the capture phase.
- The notice uses the ruling's final string (`docs/03-ux/rulings/leave-guard-failed-notice-2026-12-05.md` §4), word for word.

**The Critical (QLT-12):** the fallback's entry stayed after the guard registered. The guard then stacked its own entry on top, and its "Leave without saving" (`go(-2)`) landed on the estimate itself.

## Checks run (round 1)
| Check | Result |
|-------|--------|
| Red proof 47534998615 (`b5ef12ce` = `master` `21466bd7` plus the spec only) | Back `:262` and Forward `:301` red by their own assertions at [mobile] (s1), [tablet] (s2) and [desktop] (s4). Back landed on `/queue` and Forward on `/queue?tab=overdue` with no question. **Red by mechanism.** |
| Run 47535397409 on `a278b40b`, attempt 1 | **Cancelled** (shard 2 was cut off by the push of the new head). Stages 1 to 11b: success; unit tests 589 and 768 files passed. |
| Stage 11b `/estimates/[code]` | **194,128 B, 28 B over DL-541's 194,100 B** |
| Shard 1 | `estimate-leave-loading.spec.ts:212` [mobile] FAILED on both attempts at `:238` (QLT-18). Flaky: ED-37 `estimate-review-tree.spec.ts:148` [mobile], axe `document-title`, which is **DEF-161 finding 2** (known family, SCR-06), not caused by this PR. |
| Shard 4 | 4 flaky: `estimate-form.spec.ts:308`, `:341`, `:378`, `:405` [desktop], the shard's first four tests. Each is a 15 s "element(s) not found" before any typing: a cold-start pattern. The fallback acts only once something is unsaved, so it is not attributed to this PR. |
| Shard 2 (before the cancel) | `rates-changed.spec.ts:325` and `review-download.spec.ts:69` [mobile] failed on attempt 1 (the shard's first tests) and passed on retry. |

## Findings (round 1)
| ID | Severity | File:line | Rule | Issue | Smallest fix |
|----|----------|-----------|------|-------|--------------|
| QLT-12 | Critical | `src/lib/estimates/first-load-leave.ts:153` (clean-up), `:78` (arm) | DL-563 (2) "nothing that stays after the guard registers"; STORY-05.08 AC-4 | The guard installs with `armedFor = null` and pushes its own entry on top of the fallback's: `[prev, own, fallback entry, guard entry]`. Back lands on the fallback entry and the guard asks. "Leave without saving" runs `go(-2)` and lands on the page's own entry, so the person stays on the estimate with the gate clean. This holds for the life of the page once the fallback has armed. | DL-573 A: the fallback writes the guard's mark with the page's address, and the guard adopts that entry on install. |
| QLT-13 | Major | `first-load-leave.ts:113-114` | parity with the guard (`tryArm()` before `ask`) | No entry is put back while the question waits on `settle()`. A second Back then leaves silently; the clean-up ends the pending ask, and if the in-flight save fails, the value is lost. | Push before asking; `go(-2)` on OK. |
| QLT-14 | Minor | `first-load-leave.ts:64` | SQR-03 (no dead Back press) | After OK on a link and a Back to the estimate, or after a reload while armed, a fresh fallback starts with `armed = false`, so the next Back is a dead press. | The fallback adopts a marked entry on install (the DL-573 rule). |
| QLT-15 | Info | `first-load-leave.ts:15` | — | Judge (a): cutting forward history while unsaved is the guard's own behaviour. Acceptable; no UX or master word needed. | — |
| QLT-16 | Major (merge term, master's) | Stage 11b | DL-541 | 194,128 B, 28 B over 194,100 B. | Master's hand reading (DL-573 (3), (f)). |
| QLT-17 | Info | `tests/e2e/estimate-leave-loading.spec.ts:278` | DL-560 (3) | The Back "OK" path does not assert the server's saved value. | Add `savedLength`. |
| QLT-18 | Major | `tests/e2e/estimate-leave-loading.spec.ts:238` | §6 | At 360 px the bell is hidden by the tree's modal Sheet, which `showTree` opened, so `:212` [mobile] times out on both attempts. | Close the Sheet before the bell step. |

## Judged as asked
- **(a)** The Forward cut is acceptable (it matches the guard). The dead press is QLT-14 (no loss).
- **(b)** Cancel and OK, repeated Back, and fragment or no-state entries are handled correctly, and there is no double question at the hand-over. The defects are QLT-12, QLT-13 and QLT-14.
- **(c)** QLT-16.

---

# Round 2 (head `1668076a`, 0 behind `master` `21466bd7`)

## Summary
The product code is correct and the Critical is closed.
- **Adoption:** the guard (`leave-guard.ts:159`) and the fallback (`first-load-leave.ts`, install) both call `adoptableMark(state, href)` from the new `leave-entry-mark.ts`. They take a top entry whose `GUARD_MARK` address matches the page by path and query, and push none of their own.
- **Back in the fallback:** the entry goes back on before the question; "OK" runs `go(-2)`; with nothing unsaved the press is passed on.

What holds the head is one new test defect (QLT-19), which leaves the run of record red, plus the bytes (QLT-16).

| Severity (open) | Count |
|---|---|
| Blocker | 0 |
| Critical | 0 |
| Major | 2 (QLT-16 bytes, for master; QLT-19 test) |
| Minor | 0 |
| Info | 2 (QLT-06 carried; QLT-20) |

## DL-573 bounds
| Bound | Result | Evidence |
|---|---|---|
| (a) adopt only on `GUARD_MARK` plus the DL-487 address match, no push; a mark that does not match is ignored | Holds | `leave-guard.ts:159-163` (`armedFor` and `knownPage` from `adoptableMark`); `leave-entry-mark.ts` (string mark, `pathname` and `search` equal, else `null`); `tryArm` and `committed` then see `armedFor` |
| (b) nothing else in the guard changes | Holds | The guard diff is `GUARD_MARK` moved (comment verbatim) and the two install lines only; `tryArm`, `popstate`, `go(-2)`, the fail-safe, DL-488 and DL-489 are untouched |
| (c) the key is defined once; the fallback does not pull in the guard chunk | Holds | `leave-entry-mark.ts` has no imports; the first load imports it, not `leave-guard.ts` |
| (d) named new cases; existing guard assertions not edited | Holds | E2E `:312`, `:346`, `:371`; `leave-guard.test.ts` gains a DEF-180 describe, and its fixture change is additive (an optional start state, `pushedStates`); a unit case for a mark of another address (fallback side, shared function) |
| (e) one head | Holds | `1668076a` |
| (f) bytes, read by hand | **194,236 B** | QLT-16 |

## Previous findings
| ID | Status | Evidence |
|---|---|---|
| QLT-12 Critical | **Fixed** | Adoption; `:312` (Back asks, "Keep editing", Back asks again, "Leave" lands on `/queue`) green at three widths on attempt 1; guard unit cases |
| QLT-13 Major | **Fixed** | `arm()` before `ask`; `go(-2)`; unit "a second Back while the first question still waits" |
| QLT-14 Minor | **Fixed** | The fallback adopts on install; unit cases |
| QLT-16 Major | **Open, for master** | 194,236 B |
| QLT-17 Info | **Fixed** | `:277` asserts the saved value |
| QLT-18 Major | **Fixed** | `:212` green at [mobile] on attempt 1 ("Close parts tree" at `:239`) |
| QLT-06 Info | Carried | See below |

## Item 3: the chunk-gate matcher `[data-part-form]`
It does not weaken what the gate proves. The literal is only in `leave-guard.ts` (`ROW_FORM_SELECTOR`); every other source writes the attribute without brackets (`git grep`). The old literal `leaveGuardEntryAbove` is now in the first load, so the old matcher would have held the page's own script; the change was necessary. Residual (QLT-06): if the matcher ever held nothing, the hand-over cases would still pass as ordinary guard cases, and only the sibling native-`confirm` cases would go red. #956 must take this matcher when rebased.

## Checks run (round 2)
| Check | Result |
|---|---|
| Run 47539913562 on `1668076a`, attempt 1 | **FAILURE** (shard 1; Stages 1 to 11 fan-in failure) |
| Stage 11b `/estimates/[code]` | **194,236 B, 136 B over DL-541's 194,100 B** (+108 B on `a278b40b`, +216 B on `master`) |
| Unit tests | 589 and 768 files passed |
| Shard 1 | `estimate-leave-loading.spec.ts:346` [mobile] FAILED on both attempts at `:361` (QLT-19). Flaky: `estimate-tree-names.spec.ts:425` [mobile], axe `color-contrast` on the `alertdialog`, which is **DEF-161 finding 1** (known family, fade-in), not caused by this PR. |
| Shards 2, 3, 4 | 690, 703, 691 passed; no failed or flaky entry |
| Leave-loading cases | `:117`, `:149`, `:179`, `:212`, `:277`, `:312`, `:371`, `:398`, `:455` passed on attempt 1 at [mobile] (s1), [tablet] (s2) and [desktop] (s4); `:346` passed at [tablet] and [desktop] |

## Findings (round 2, new)
| ID | Severity | File:line | Rule | Issue | Smallest fix |
|----|----------|-----------|------|-------|--------------|
| QLT-19 | Major | `tests/e2e/estimate-leave-loading.spec.ts:361` (helper `:263`) | §6 | `:346` [mobile] waits 60 s for "Save draft". `guardTakesOver` opens the tree with `showTree`, and at 360 px its modal "Close parts tree" Sheet hides the action bar. Same pattern as QLT-18. | Close the Sheet inside `guardTakesOver` on a phone, as `:239` does. Proof: `:346` green at [mobile] on attempt 1. |
| QLT-20 | Info | `tests/e2e/estimate-leave-loading.spec.ts:312` | DL-573 (d) | The new hand-over cases were not shown red on `a278b40b`; by reading, `:312`'s Leave step would land on the estimate there. | None required. |

---

# Round 3 (head `1deb0d88`, 0 behind `master` `4921cea0`)

| Field | Value |
|---|---|
| PR review | https://github.com/sankumar76/Accucut-Quotation/pull/966#pullrequestreview-6206228684 (COMMENT; label changed to `review:quality-approved`) |
| **Verdict** | **APPROVE WITH COMMENTS.** Open review findings: 0 Blocker, 0 Critical, 0 Major, 0 Minor, 2 Info (QLT-06, QLT-20). **QLT-16 (the bytes) is referred to master and not counted as a code finding: the merge needs master's ceiling ruling (DL-573 (3) and (f)).** |

## Delta (narrow)
- `e6b9286f` (`tests/e2e/estimate-leave-loading.spec.ts`, +2 lines): `guardTakesOver` clicks "Close parts tree" on a phone after "Keep editing", as `:239` does. No assertion changed. `:314` and `:373` now also run with the Sheet closed, which is neutral or better.
- The merge of `master` `4921cea0` (#965, `tests/e2e/unlock.spec.ts` only) is exact: `diff <(git diff 21466bd7 e6b9286f) <(git diff 4921cea0 1deb0d88)` is identical.

## Checks run (round 3)
| Check | Result |
|---|---|
| Run 47570065232 on `1deb0d88`, attempt 1 | **SUCCESS, all six jobs green** |
| Stage 11b `/estimates/[code]` | **194,236 B** (unchanged), 136 B over DL-541's 194,100 B: QLT-16, for master |
| Unit tests | 589 and 768 files passed |
| Shards | s1 691, s2 690, s3 703, s4 691 passed; **no failed or flaky entry** |
| Leave-loading cases | `:117`, `:149`, `:179`, `:212`, `:279`, `:314`, `:348` (was `:346`), `:373`, `:400`, `:457` passed on attempt 1 at [mobile] (s1), [tablet] (s2) and [desktop] (s4) |

## Previous findings
| ID | Status |
|---|---|
| QLT-12, QLT-13, QLT-14, QLT-17, QLT-18 | Fixed (round 2) |
| QLT-19 Major | **Fixed**: `:348` [mobile] green on attempt 1 |
| QLT-16 Major | **Referred to master** (ceiling ruling) |
| QLT-06 Info | Content as a follow-up issue, before G8 or with #956's rebase. The sibling native-`confirm` cases go red if the matcher holds nothing, so matcher rot cannot pass unseen. |
| QLT-15, QLT-20 Info | No action |

---

# Run-of-record read (after #940 and #962) — 2026-12-06

This is a short read of the fresh run, not a new review round.

| Item | Value |
|---|---|
| Head | `266e37c8` (merge of `master` `dbc719d8`), 0 behind `master` |
| Run | 47605456723, attempt 1 |
| Approved head | `1deb0d88` (round 3) |

## Checks
| Check | Result |
|---|---|
| (1) Net diff byte-identical | **Yes.** `git diff 4921cea0 1deb0d88` and `git diff dbc719d8 266e37c8` have the same SHA-256 (`e3acbbab…`, 50,175 B) and the same 8 files. The `master` delta `4921cea0..dbc719d8` (#940, #962) touches none of #966's files. |
| (2) Run 47605456723, attempt 1 | **SUCCESS, all six jobs green.** Unit: 590 files (12,965 tests) and 771 files (18,885 tests) passed. Shards: s1 697, s2 696, s3 709, s4 697 passed. **No failed, flaky or retried entry in any shard.** |
| Leave-loading suite | All ten cases (`:117`, `:149`, `:179`, `:212`, `:279`, `:314`, `:348`, `:373`, `:400`, `:457`) passed on attempt 1 at [mobile] (s1), [tablet] (s2) and [desktop] (s4): 30 of 30 |
| Leave-guard suites | Every `leave-guard*.spec.ts` entry passed on attempt 1 (153 entries); none failed or retried |
| (3) Stage 11b `/estimates/[code]` | **194,260 B**, at or under DL-575's 194,800 B (540 B headroom). `master` `dbc719d8` reads 194,045 B (run 47605102777), so #966 adds 215 B. The +24 B against round 3's 194,236 B comes from the `master` merge (#940), not from #966's own diff, which is unchanged. |

## Result
The round-3 verdict stands: **APPROVE WITH COMMENTS**, with 0 Blocker, 0 Critical, 0 Major, 0 Minor and 2 Info (QLT-06, QLT-20). QLT-16 is closed by DL-575's 194,800 B ceiling. Master reads 11b by hand before the squash; DL-579 is already recorded.

**Closed 2026-12-06:** #966 was squash-merged as `255e1566` under master's DL-579. Master made the net-diff comparison independently (identical: 901 lines, 8 files), so this read is filed as confirmation only. No further review action on AQP-546; QLT-06 continues as the developer's follow-up issue.
