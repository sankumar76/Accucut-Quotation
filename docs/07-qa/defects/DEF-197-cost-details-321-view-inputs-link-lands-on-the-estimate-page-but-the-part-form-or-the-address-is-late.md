# DEF-197: `cost-details.spec.ts:321` ("AC-1: an Admin sees the same page, and the review of the estimate links to it from the row") hit the 30 s test time-out on attempt 1 in three runs in 8 Dec 2026, at `:337` (address still `/costs/1` after the "View inputs" press) and at `:339` (`#row-inputs form[data-part-form]` not found for 15 s); the retry passed every time; type Test, product NOT excluded, Sev-3, P3

> **Logged 2026-12-08 by qa-engineer** on the relay from master's session (a6b30eb4e384d8d1d) of two PR-run sightings, joined to the `cbd917bf` push read. QA judged that three sightings in three runs, one of them an attempt-1 time-out on a `master` push and none in the first 3 minutes of its shard, on a case that is not on DEF-085's list, match DL-647 (2)'s precedent (`aqp-65-qa:72` got its own DEF) and DL-650 (2)'s. **Master may re-type, re-grade or merge it.** Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | STORY-06.03 (AQP-320, the Lead's cost-details page, SCR-07): AC-1, and the "View inputs" way back to the row's inputs (AQP-496, DEF-139, RO-18). **No AC is shown to fail:** every retry passed |
| Severity | **Sev-3 Moderate** (qa-engineer; master grades). Fails closed (a time-out, no wrong value); passes on retry; three sightings in one day |
| Priority | **P3** (Jira Medium). Hardening-window item (CLAUDE.md section 9 (3)); next free lane |
| Type | **Test, product NOT excluded.** At `:339` the address and `#row-inputs` are right, and the part form is not on the page for 15 s: DEF-085's signature (`form[data-part-form]` not found), on a file that is not on DEF-085's list. At `:337` the address stayed `/costs/1` for 15 s after the press. Either a cold first compile or load of the estimate page for this person (the case is on a new person's first visit to it, from the cost page), or a navigation that did not start. The log cannot say which |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no budget, wait, retry or `slow()` change before it |
| Found by / date | CI, read by qa-engineer, 2026-12-08 |
| Environment | GitHub-hosted runner, Playwright Chromium, `next dev`, 4 workers, test time-out 30 s, expect 15 s, one retry; invented data only |
| Jira / GitHub | [AQP-564](https://sankumar76.atlassian.net/browse/AQP-564) / [#1030](https://github.com/sankumar76/Accucut-Quotation/issues/1030), cross-linked (relates to AQP-320 and AQP-1; labels `ai-delivery`, `aiid-DEF-197`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Sightings
| Run | Width / shard | Place in the shard | Draw | Attempt 1 | Retry |
|---|---|---|---|---|---|
| #1017's PR run 47960201964 (head `52f32525`, all jobs `success`) | [mobile], shard 1, test 183, 01:22:23Z | 5.9 minutes | 0.994 | **30.4 s, time-out; `:339` `#row-inputs form[data-part-form]` not found for 15 s** | 21.5 s, passed |
| `master` push of `cbd917bf`, CI 47976224332 (every job `success`) | [tablet], shard 2, test 380, 03:19:23Z | 11.0 minutes | 1.329 | **30.2 s, time-out; `:337` `toHaveURL` expected `/estimates/<code>?row=1#row-inputs`, received `/estimates/<code>/costs/1`** (15 s) | 25.9 s, passed |
| #1021's PR run 47977706554 (head `05aaa1f8`, all jobs `success`) | [tablet], shard 2, test 380, 03:30:13Z | 10.9 minutes | 1.312 | **30.8 s, time-out; `:339` form not found for 15 s** | 25.2 s, passed |

Other readings of attempt 1 on the `cbd917bf` push: [mobile] 16.5 s (shard 1, draw 0.784) and [desktop] 17.3 s (shard 3, draw 1.000), both passing. Earlier history (test plan, 27 Nov): the case (then `:320`) was one of three flaky lines at the 30 s time-out on a `master` push in the DEF-141 wave (retries 23.3 to 26.5 s among the three; the width was not read here), and it read 19.9 / 22.6 / 14.6 s raw on a later push. QA did not open the PR diffs: #1017 is the export PR (DL-647) and #1021 is the PR the relay named, with its scope not read here; neither PR run was a run of record for this case.

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5)). The case: an Engineer's estimate is calculated; an Admin signs in; the tree panel opens on the estimate page; "View cost details for 1" is pressed (`/costs/1`); the page's "View inputs" link (`href` `/estimates/<code>?row=1#row-inputs`) is pressed (`:336`); the address, `#row-inputs` and the part form are expected (`:337` to `:339`).

## Expected Result
`:337` the address becomes `/estimates/<code>?row=1#row-inputs`; `:338` `#row-inputs` is visible; `:339` `#row-inputs form[data-part-form]` is visible, each inside the 15 s expect.

## Cause step (route per DL-647 (2) and DL-650 (2) terms; no fix is proposed here)
1. **Spec-local step lines on `:321` only** (DL-640 (a) terms): after each of the two presses and each expectation, the elapsed time, the address (path and query, no code or personal data beyond what the spec already prints), whether `#row-inputs` exists, and whether the form exists. A **passive listener** on the requests after the "View inputs" press: path only, method, status, content-type, times (sent, headers, body end) for the document or RSC request of `/estimates/<code>?row=1`.
2. No assertion, wait, time-out, retry, `slow()` or `src` change; no price printed. The lines stay until DEF-197 closes.
3. **Then the route:** if the read shows a late first load of the estimate page for that person (a cold compile), the cost-details warm-up hook of DEF-069 (AQP-411) is extended to that route or the case's set-up is cut, with every assertion kept (DL-637 (1) terms); if it shows a navigation that never started, or a response that is not 200 with the expected body, it goes to master the same day as a product reading (section 9 (2) review for any `src` fix).

## Close rule (QA's proposal)
The step lines have run on two `master` pushes with this case under 25 s projected at three widths on attempt 1 and no attempt-1 failure, or the cause step has read a failure and the ruling it led to has landed. A fourth sighting on any run, or one on a `master` push after the step lines are on `master`, comes to master the same day.

## Related
DEF-069 (closed; `cost-details.spec.ts:152`, the cost route's first compile, the warm-up of AQP-411), DEF-085 (the part-form-not-found signature; this file is NOT on its list and master has not added it; DL-640 (b) and DL-647 (1) allow a file in only at the head of a shard, and none of the three sightings is within 3 minutes), DEF-141 (the Lead-page files' slow cases).

## Master's DL-652 (2): stays Sev-3, "Test, product NOT excluded", raised to P2, linked to DEF-188, one owner for both cause steps (8 Dec 2026 UTC; recorded by qa-engineer; records only)
**Grade (DL-617 line):** a late address or a late form after the "View inputs" link is **Sev-3**. It becomes **Sev-2** (to the delivery lead the same day) **only if the form shows a row other than the one the screen names, or a save lands on another row.** **Priority raised to P2** (Jira High): three first-attempt failures in one day means a both-attempt failure on a `master` push is a real prospect; it is **first among the hardening window's test items.** **Linked to DEF-188 (AQP-554, #988):** `:337`'s "address late" and DEF-188's c3b "form title behind the address" both concern following a `?row=` address, and DL-617's LATE or STUCK question may have one answer for both. **One owner for both cause steps: #938's developer (DL-650 (1)).** Each has **spec-local step lines on DEF-192's terms: the link press, the address change, the RSC or document request (status, time) and the form's first sight, with the row-identity value of DL-650 (1)** (QA reads "the row-identity value" as the one DL-650 (1) names for DEF-188: a value that identifies the row the fields belong to, for example the Part No. field's value). **Trigger: a both-attempt failure of `cost-details:321` on a `master` push comes to master and the delivery lead the same day.** QA's record and type stand (none of the three was at the head of a shard; the file is not on DEF-085's list). Jira AQP-564 is now High and relates to AQP-554.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
Passed attempt 1 at all three widths: `cost-details.spec.ts:321` **19.9 s [mobile] (1.000), 12.1 s [tablet] (0.871), 16.1 s [desktop] (1.108)** raw. No failure on the push; the step lines are not on `master` yet.

## FOURTH SIGHTING, on #1021's PR run 48067785243 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303; the job log of shard 2 read with `gh`; nothing run or re-run): to master the same day
**`cost-details.spec.ts:321` [tablet]** (shard 2, job 147482265559, draw [tablet] **1.364**, test 380, 13:26:36Z, about 11.6 min in): **attempt 1 hit the 30 s time-out (30.2 s)** with `expect(locator('#row-inputs form[data-part-form]')).toBeVisible()` not found (`:339`); the retry passed in 26.4 s (test 389). Projected 36.5 s (attempt 1) and 31.9 s (retry) at draw 1.364. The same slot as the `cbd917bf` push and #1021's earlier run (shard 2, test 380, [tablet]). **The rule on this record is met: "a fourth sighting on any run ... comes to master the same day."** On the `master` push of `23301f3d` the case passed attempt 1 at all three widths (20.0 / 26.7 / 22.2 s raw; projected 39.8 (low draw) / 34.3 / 34.2 s). The step lines (cause step) are not yet on `master`.
