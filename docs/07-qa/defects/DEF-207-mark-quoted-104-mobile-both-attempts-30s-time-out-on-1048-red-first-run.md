# DEF-207: `mark-quoted.spec.ts:104` [mobile] failed both attempts at the 30 s test time-out on #1048's red-first PR run (file untouched); passes at 28.5 s raw on #1045's run; type Test (budget; product not excluded), Sev-3, P2

> **Logged 2026-12-08 by qa-engineer** on its own reading of two PR runs, at master's request to read the red lines of #1045's and #1048's runs. Read only: CI job logs read with `gh`; no local browser (DL-233); no kill by name (DL-629 (3)). **Master may regrade or close.**

| Field | Value |
|-------|-------|
| Story / AC | Mark as quoted ("AC-2, AC-5, AC-7: a good mark > shows "Marking as quoted" while it is under way, then the Quoted notice ..., the task stays closed in the Closed tab as Quoted"). No AC is shown to fail by a wrong result: both attempts ran out of time |
| Severity / Priority | **Sev-3 Moderate / P2** (Jira High): DL-655, over 30 s at a draw of 0.9 or more (both attempts at the limit at draw 1.129) |
| Type | **Test (budget); product not excluded.** The step on attempt 1 is a `page.goto` to the queue after the mark (an approval-class action) |
| Status | **New / Open (2026-12-08).** Cause step first |
| Jira / GitHub | [AQP-574](https://sankumar76.atlassian.net/browse/AQP-574) (Bug; labels `ai-delivery`, `aiid-DEF-207`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; relates to AQP-1, AQP-573) / [#1051](https://github.com/sankumar76/Accucut-Quotation/issues/1051), cross-linked |

## Evidence
- **#1048's red-first PR run 48107680278** (head `a9e3f6bd`; the PR adds only `tests/e2e/pre-hydration-submit.spec.ts`), shard 1 [mobile], draw **1.129**, 34 min into the shard (17:10Z): **attempt 1 (31.6 s)** hit the 30 s test time-out inside `page.goto('/queue?tab=closed&assignedBy=anyone&q=<code>')` at `mark-quoted.spec.ts:147`; **the retry (32.0 s)** hit the 30 s time-out with no error line (error context and trace written). **Both attempts failed.**
- **#1045's run 48100470204** (head `362a1757`, draw 1.091): the same case **passed attempt 1 at 28.5 s** raw. On the `master` push of `033b7f40` shard 1 [mobile] was at draw 0.722 (no reading of this case counts).
- DEF-206's sweep projects it 32 s [tablet], 26 s [desktop] and 43 s [mobile] at ordinary draws. `mark-quoted.spec.ts` has no defect record of its own (it is only named in older story-level records).
- In the same minutes of the same shard, `leave-guard-history:1397` [mobile] failed attempt 1 (bare 30.3 s time-out) and passed its retry at 29.4 s: the file is DEF-204's.

## Route
Cause step first: phase stamps (this DEF's Jira key) around the set-up, the mark, and the Closed-tab visit, spec-local, with no assertion, wait, time-out, retry or `slow()` change; then a set-up cut. If a stamped run shows the `page.goto` itself stalling (the queue not answering) rather than the set-up being long, it **comes to master as possibly product**. **Owner:** to be named by master.

## Reading of the `master` push of `0a65d92b` (not a measuring push) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`mark-quoted.spec.ts:104` passed attempt 1: 15.6 s [mobile] (39.8 projected, draw 0.647, low), 21.8 s [tablet] (27.1), 25.7 s [desktop] (26.8). The case stays near the limit at ordinary draws and has not failed on a `master` push. The CI-capacity change (DL-666 (1), (2)) is measured on the next two `master` pushes after its squash.

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531, `success`) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; CI job logs of run 48215440531 read with `gh`, saved under the scratchpad as `r23/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`mark-quoted.spec.ts:104` **passed attempt 1 at all three widths**: **[desktop] 20.4 s raw (30.6 projected, draw 1.100, ordinary)**, [tablet] 13.6 s (33.7 projected, draw 0.667, low), [mobile] 12.0 s (34.5 projected, draw 0.574, low). No failure, no time-out. **At the one ordinary draw the case still projects over 30 s ([desktop] 30.6), so P2 stands**; the [mobile] width (43 s at ordinary draws in DEF-206's sweep) cannot be read at a draw of 0.9 or more on this push. First of the two measuring pushes.

## SECOND DL-666 measuring push: `9016d8f9` (CI 48223743833, `success`) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; CI job logs of run 48223743833 read with `gh`, saved under the scratchpad as `r24/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`mark-quoted.spec.ts:104` **passed attempt 1 at three widths**: **[desktop] 14.2 s raw (25.4 projected, draw 0.923)**; **[tablet] 19.1 s raw (32.3 projected, draw 0.975, ordinary)**; [mobile] 14.6 s (35.0 projected, draw 0.688, low). No failure, no time-out. With the first push ([desktop] 20.4 s raw, 30.6 projected at 1.100) the case has passed attempt 1 at three widths on both measuring pushes; at an ordinary draw it projects over 30 s at [tablet] (32.3) and at [desktop] on the first push (30.6), and 25.4 on the second. **P2 stands; nothing here shows the both-attempts failure of #1048's red-first run recurring.**

## Watch reading, `master` push `adf1966a` (CI 48229630953) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.316; CI job logs of run 48229630953 read with `gh`, saved under the scratchpad as `r25/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`mark-quoted.spec.ts:104` (the old shape; #1057 has not squashed) passed attempt 1 at three widths: **[desktop] 16.2 s raw (23.2 projected, draw 1.152, ordinary)**; [tablet] 12.9 s (25.1, draw 0.847); [mobile] 12.2 s (34.1, draw 0.590, low). No failure.

---
## Readings on `b7225cc6` (CI 48233642480) and `fa4e9a83` (CI 48239850238) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.319; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`mark-quoted.spec.ts:104` (the old shape; #1057 has not squashed) passed attempt 1 at three widths on both pushes. **`b7225cc6`:** [mobile] 10.7 s, [desktop] 19.0 s, [tablet] 19.6 s. **`fa4e9a83`:** **[mobile] 25.5 s raw at draw 1.000 (an ordinary draw)**, [desktop] 17.5 s, [tablet] 12.9 s. **The [mobile] reading is within 5 s of the 30 s limit (DL-676 (2)'s raw bar of 25 s); it is on this record's unit, so QA tells master the same day and master rules whether it is a new tier-1 reading or stays here.** No failure, no time-out. See DEF-206's section for the same reading.

---
## Master's DL-678 (3): the 25.5 s raw reading stays here; no new trigger (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.320)
`mark-quoted:104` [mobile] on `fa4e9a83` (25.5 s raw, draw 1.000) is within 5 s of its default 30 s limit, so it meets tier 1's raw bar, **but it is this DEF's own unit (DL-665 (4): a file with its own DEF stays with it)**, DEF-207 is already P2 (the tier-1 grade under DL-675 (3)), and its fix, #1057 (a serial group of one; per-unit projections at or under 25 s on its own run, DL-671 (3)), is approved and in batch 2. **No new trigger and no new DEF: the reading is one more piece of evidence for the cut.** DEF-207 is Fixed at #1057's squash (or batch 2's), and Verified on the first `master` push meeting the same bar (DL-671 (3)). If #1057 is pulled out of batch 2, it goes serial, next.

---
## FIXED at batch 2's squash: #1072 as `8245ceae` (9 Dec 2026 UTC; recorded by qa-engineer on master's instruction; test plan 0.3.322; GitHub #1072 `MERGED` 07:57:42Z; #1057 is in it)
**Status: Fixed at `8245ceae`** (#1057, "DEF-207 mark-quoted phase stamps (cause step)", with the serial group of one DL-678 (3) names). **Verified on the first `master` push meeting the same bar** (DL-671 (3): per-unit projections at or under 25 s). The first `master` push after the squash is `8245ceae`'s own run (CI 48256466494, in progress), read when master sends it. **Not closed.** Priority unchanged (P2). On `33983d23`'s run (before the squash) `mark-quoted:104` passed at three widths, [mobile] 11.5 s, [desktop] 10.5 s, [tablet] 13.3 s.

---
## Reading on `8245ceae` against the Verified term (CI 48256466494) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.323)
Master keeps this **Fixed** (decision-log lines 702, 703, 706, 709). The file is now the serial group of one: nine cases, set-up in the hook (`[AQP-574 phases]`); the old `:104` no longer exists under that number.
- **All nine cases passed attempt 1 at three widths** (0 failed, 0 flaky). Hook (begin to ready): [desktop] 6.7 s, [tablet] 7.7 s, [mobile] 8.8 s. Highest case raw: [desktop] 13.1 s (`:308`), [tablet] 13.4 s (`:266`), [mobile] 14.5 s (`:245`), then 14.0 s (`:67`) and 13.7 s (`:308`).
- **Per-unit projections against DL-671 (3)'s 25 s:** [desktop] (draw 1.052, ordinary) hook 10.5 s, highest case 20.5 s; [tablet] (draw 0.986, ordinary) hook 12.9 s, highest case 22.4 s. **Both at or under 25 s.** **[mobile] draw is 0.871, under 0.9, so it counts neither way:** its three highest cases would project 27.5, 26.5 and 26.0 s at that draw (hook 16.7 s), which over-states (DL-623), but cannot be read as met either.
- **Result: the bar is met at two widths and not readable at [mobile] on this push.** Not Verified by QA's reading. QA asks master to rule whether a low-draw [mobile] pass counts as it did for #1042's squash (DL-671 (4)), or whether the term waits for a push with a [mobile] draw of 0.9 or more. Raw [mobile] time is at most 14.5 s against the 30 s limit (48 %).

---
## Master's DL-684 (3): stays Fixed, not Verified; the [mobile] term (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.324)
The [mobile] reading on `8245ceae` (draw 0.871; the three highest cases project 27.5, 26.5 and 26.0 s) is a low-draw **miss**: it over-states and counts neither way (DL-623, DL-647 (5): a low-draw reading counts only as a conservative pass, at or under 25 s). [desktop] (20.5 s at 1.052) and [tablet] (22.4 s at 0.986) are met. **Status stays Fixed (not Verified, not closed).** [mobile] is met on the first later `master` push whose [mobile] reading projects at or under 25 s at any draw (with raw at most 14.5 s, that is any [mobile] draw of 0.957 or more). A [mobile] reading at a draw of 0.9 or more that projects over 25 s counts against and comes to master the same day. No action meanwhile (raw at most 14.5 s against the 30 s limit).

---
## [mobile] reading on `e2e6045e` (CI 48261220032): a draw of 0.9 or more projecting over 25 s COUNTS AGAINST; to master the same day (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.325; CI job logs of run 48261220032 read with `gh`, saved as `r42/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
**The [mobile] term (DL-684 (3)) is not met on this push, and the reading is the one that goes to master the same day.** All nine cases passed attempt 1 at three widths (0 failed). [mobile] runs in shard 2 at **draw 0.909 (0.9 or more)**: the highest cases are `:67` 15.6 s raw (**28.3 s projected**), `:308` 14.9 s (**27.0**) and `:245` 12.8 s (23.2); hook 8.9 s (16.2). Two units project over 25 s at an ordinary draw (though only just above the 0.9 line, where the 1.65 / draw projection over-states, DL-623). Raw time is at most 15.6 s of the 30 s limit (52 %), and nothing failed. **[desktop]** (draw 0.821, low; conservative pass): highest case 11.4 s (22.9 projected), hook 4.2 s. **[tablet]** (draw 0.981, ordinary): highest case `:308` 14.7 s (**24.7 projected**, at the bar), hook 5.4 s. Status stays Fixed (not Verified, not closed); no action is claimed.
