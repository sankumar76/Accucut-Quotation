# DEF-196: `estimate-picture.spec.ts:115` [desktop] ("AC-1: choosing a file stores it and shows a preview with its name; it is still there after a reload"): `toHaveJSProperty('naturalWidth', 1)` at `:121` received 0 for 15 s with the `<img>` on the page, attempt 1, twice (#938's check run 47681093325 and #1012's PR run 47971599630); the retry passes; type Test, product NOT excluded, Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-650 (3)** (W-PIC115 fires: the second `:115` failure on any run, with the same assertion as the first). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.07 (AQP-315, the part picture of SCR-05 for an Engineer): AC-1 (choosing a file stores it and shows a preview with its name). **No AC is shown to fail on a stored value:** the retry passes, and the same assertion at `:128` (after the reload) is not the one that failed |
| Severity | **Sev-3 Moderate** (master, DL-650 (3)), provisional until the cause step reads: a picture preview that never draws is a user-visible fault if it is real |
| Priority | **P3** (Jira Medium). Hardening-window item (CLAUDE.md section 9 (3)); next free lane |
| Type | **Test, product NOT excluded.** `naturalWidth` 0 with the `<img>` present means the browser had the element but no decoded image (not fetched, still loading, failed, or answered with something that is not an image). The log cannot say which |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no budget, wait, retry, `slow()` or `src` change before it. A product reading goes to master the same day and any `src` fix gets the section 9 (2) review |
| Found by / date | CI, read by qa-engineer, 2026-12-08 (W-PIC115, opened 6 Dec 2026, DL-599 note (1)) |
| Build / commit | #1012's PR run 47971599630 (head before the squash to `cbd917bf`; #1012 touches `estimate-treatments`, not the picture). First occurrence: #938's check run 47681093325 (`7f9b2d23`), where master read #938's diff and found no picture, image or picture-slot file touched |
| Environment | GitHub-hosted runner, Stage 12, project `desktop` (1366 px), `next dev`, 4 workers, test time-out 30 s, expect 15 s, one retry; invented data only (a 1 x 1 `invented-front.png`) |
| Jira / GitHub | [AQP-563](https://sankumar76.atlassian.net/browse/AQP-563) / [#1023](https://github.com/sankumar76/Accucut-Quotation/issues/1023), cross-linked. Jira Bug relates to AQP-315 and AQP-1; labels `ai-delivery`, `aiid-DEF-196`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `hardening-window`, `final-review`); GitHub labels `bug`, `sev-3`, `ai-delivery`, `final-review` |

## Steps to Reproduce
CI only (CLAUDE.md section 9 (5)). Stage 12, [desktop].

## Expected Result
`:119` the preview with the file name is visible; `:121` the picture the server sent is decoded: a 1 x 1 image has a natural width of 1; `:128` the same after the reload at `:125`.

## Actual Result
| Run | Shard / time | Attempt 1 | Retry | Draw |
|---|---|---|---|---|
| #938's check run 47681093325 (6 Dec 2026) | shard 4 | 29.0 s failed at `:121`, `naturalWidth` received 0 for the 15 s expect, `<img>` on the page | 17.4 s passed | not recorded here (the test plan's W-PIC115 entry holds the readings) |
| #1012's PR run 47971599630 (8 Dec 2026) | shard 4, test 25, 02:35:38Z, 2.3 minutes in | 29.1 s failed, same assertion, same received value | 17.6 s passed | 1.297 |

Other readings of the case (passing attempt 1): [tablet] 31.3 s raw on `1e2b5adf` and 35.9 s on `f12403c7` (the case has a longer budget); [desktop] 22.8 s and 18.1 s on those pushes. No `master` push has failed it (W-PIC115's first trigger, a `:115` failure on a `master` push, has not fired).

## Cause step (route per DL-650 (3); no fix is proposed here)
1. **Spec-local step lines on `:115`** on DEF-192's terms (DL-640 (a)): at each step (open, choose, preview visible, `naturalWidth` first read, the read at the end of the wait) print the elapsed time and the `<img>` state: `complete`, `naturalWidth`, `naturalHeight`, and the `src` **path only**.
2. **A passive listener on the image request** (`page.on('response')` and `requestfinished`/`requestfailed`, no routing, no interception): URL **path only**, status, `content-type`, body byte length, and the times sent, headers and body end. It answers: did the browser fetch the image, how long did it take, and what came back?
3. No assertion, wait, time-out, retry, `slow()` or `src` change; no price or address printed. The lines stay until DEF-196 closes.

## Product triggers (DL-650 (3); to master the same day, the type moves to Product, and a `src` fix gets the section 9 (2) review)
- an image answer other than 200 with an `image/*` content type;
- a zero-length body;
- a stored picture that differs from the file chosen.

**If** the read shows only a slow first serve at the head of the shard, the file may join DEF-085's list under DL-647 (1)'s terms, **by master's word and not before.**

## Close rule (QA's proposal)
The step lines and the listener have run on two `master` pushes with no `:115` attempt-1 failure at any width, or the cause step has read a failure and the ruling it led to has landed. Otherwise DEF-196 goes to G8 open at Sev-3 and is named.

## The `master` push of `cbd917bf` (CI 47976224332): `:115` at three widths (8 Dec 2026 UTC; qa-engineer; test plan 0.3.297; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
Passed attempt 1 at all three widths: **20.5 s [mobile] (shard 1, draw 0.784), 32.6 s [tablet] (shard 2, draw 1.329), 16.9 s [desktop] (shard 4, draw 0.967)** raw (the [tablet] case has the longer budget, as on `1e2b5adf` 31.3 s and `f12403c7` 35.9 s). No `:115` failure on a `master` push: W-PIC115's first trigger is not met. The step lines and the image-request listener are not yet on `master`; no lane has taken the DEF.

## Linked to DEF-198 (master's DL-652 (1); 8 Dec 2026 UTC; recorded by qa-engineer)
DEF-198 (AQP-565, #1031; `estimate-tree-width:519` [desktop], a reload that never reaches `load`) is linked to this DEF **as a hypothesis only**: both are consistent with a resource on the estimate pages that does not finish (an `<img>` whose `naturalWidth` stayed 0 for 15 s here; a request that holds `load` there). That is a hypothesis to test, not a finding. The image-request listener of this DEF and the pending-request listener of DEF-198 are read together.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
Passed attempt 1 at all three widths: `estimate-picture.spec.ts:115` **31.4 s [mobile] (draw 1.000), 20.2 s [tablet] (0.871), 30.2 s [desktop] (1.588)** raw. No `:115` failure on a `master` push: W-PIC115 not fired. The step lines and the image-request listener are not yet on `master`.

## The `master` push of `d2dd5ca9` (CI 48061825627) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.300)
`estimate-picture.spec.ts:115` passed attempt 1 at all three widths: **26.2 s [mobile] (draw 0.815), 38.3 s [tablet] (1.300), 25.3 s [desktop] (1.313)** raw. W-PIC115 did not fire. The tablet reading is **38.3 s raw (about 48.6 s projected)**, over the 30 s default but inside this file's own 60 s time-out (`test.setTimeout(60_000)` at `:30`); it is recorded as a data point for the DEF's route, not as a new finding.

## The `master` push of `23301f3d` (CI 48067759681) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303)
`estimate-picture.spec.ts:115` passed attempt 1 at all three widths: **24.2 s [mobile] (draw 0.829), 31.7 s [tablet] (1.284), 27.7 s [desktop] (1.417)** raw (inside the file's own 60 s time-out). W-PIC115 did not fire.

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
No failure: `estimate-picture.spec.ts:115` passed attempt 1 at all three widths (26.7 s [mobile], 23.3 s [tablet], 23.1 s [desktop] raw; the file sets its own 60 s limit), no `naturalWidth` miss.

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
No `naturalWidth` miss: `estimate-picture.spec.ts:115` passed attempt 1 at three widths (20.7 / 29.0 / 19.7 s raw; the file sets its own 60 s limit).
