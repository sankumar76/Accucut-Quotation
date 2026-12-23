# DEF-186: `partform-placeholder.spec.ts:242` (PF-14e, the reduced-motion ghost) failed attempt 1 twice on `master` pushes: the skeleton blocks' `animationName` reads `""` where `"none"` is expected (W-PF14E)

> **Logged 2026-12-07 by qa-engineer on watch W-PF14E's trigger** (master's DL-582 (1): a second attempt-1 failure on any run before G8; the first, on `739ee091`, logged with no DEF under DL-294). Read only: CI job logs read with `gh`; nothing was run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | DEF-145 (AQP-502, #832) "late layout shift above the Lead's action block", the case PF-14e: with reduced motion the ghost's grey blocks do not move. Relates to the reduced-motion preference (WCAG 2.3.3 area) |
| Severity | **Sev-3 Moderate** (graded by master in DL-600; was provisional). Each failure passed on retry, no wrong result is shown to a user, no data risk. Master grades and may regrade |
| Priority | P3 (Jira Medium; labels `sev-3`, `test`, `hardening-window`, `final-review`, `watch-wpf14e`) |
| Type | **Test (probable), product not excluded** (master's DL-600: the received value is an EMPTY string, not a keyframe name, which fits a ghost block read after it was detached; inference only) |
| Status | **New / Open (2026-12-07).** For the hardening window. W-PF14E continues until G8 |
| Found by / date | CI, read by qa-engineer, 2026-12-07 |
| Build / commit | `master` `739ee091` (first), `master` `5b0f2917` (second; docs-only change on `db578b35`) |
| Environment | GitHub-hosted runners, Stage 12 (`next dev`, Chromium, three widths) |
| Jira / GitHub | Jira **AQP-552** (priority Medium, relates to AQP-502) / GitHub **#977**. Labels: Jira `ai-delivery`, `aiid-DEF-186`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`, `watch-wpf14e`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review` |

## Steps to Reproduce (CI only; no local reproduction was attempted)
Run `tests/e2e/partform-placeholder.spec.ts:242` on a `master` push. It holds the part-form chunk, then reads `getComputedStyle(block).animationName` of every `[data-part-ghost] .skeleton-shimmer` block (`:249`) and expects the set `{"none"}` (`:251`).

## Expected Result
Under reduced motion every grey block of the ghost has `animation-name: none`.

## Actual Result
On the failing attempt the set was `{""}` (`- "none"`, `+ ""` in the diff): `expect(received).toEqual(expected)` failed at `:251`. Both failures passed on the retry.

## Evidence
| | Occurrence 1 | Occurrence 2 |
|---|---|---|
| Run | `master` push 47614095554 (`739ee091`) | `master` push **47733311160** (`5b0f2917`, docs-only; parent `db578b35`) |
| Job / shard | shard 4 | **shard 3, job 146347455295, 25.1 min Playwright**; draw **1.28** by the DL-599 (4) rule (686 pairs); other shards 0.85 / 1.35 / 1.04 |
| Width | [desktop] | **[tablet]** |
| Attempt 1 | failed at `:251`, `""` for `"none"` | failed at 8.8 s (02:15:24Z), the same error |
| Retry | passed 8.4 s | passed 10.7 s |
| Same push, other widths | (passed on #937's run of record) | [mobile] 9.6 s and [desktop] 6.6 s passed attempt 1 |

The second occurrence is on a different width from the first, and on a push that changes no code (the change is the ux-spec, `s2.cjs` and `SCR-06.html`).

## Suspected Area (two readings; neither is shown)
- **(a) Test:** the computed style is read before the emulated reduced-motion media has applied, or before the rule that sets `animation: none` has reached the freshly drawn ghost, so the read is the empty initial value. The code line is `partform-placeholder.spec.ts:249` to `:251`.
- **(b) Product:** in some state the ghost's `.skeleton-shimmer` blocks are not given `animation: none` under reduced motion (the user preference, WCAG 2.3.3 area). A docs-only push and a pass on retry point away from a code change, but they do not exclude it.

## Master's ruling (DL-600; recorded by qa-engineer, 7 Dec 2026)
- **W-PF14E FIRED under DL-582;** this defect is graded **Sev-3, type Test (probable)**. The received value is an empty string, not a keyframe name; that fits a ghost block read after it was detached (inference only).
- **REGRADE TRIGGER:** if any run shows a keyframe name other than `"none"`, the defect becomes a **provisional Sev-2 product defect (WCAG 2.3.3) that day.** QA reads every run's `:242` for the received value.
- **Hardening fix, to come from a developer:** poll the read and retry ONLY while the value is `""`; fail at once on any other non-`"none"` value. The assertion stays the same, with no budget or retry change, and it is shown red on a plant first. **W-PF14E stays open until it merges.**

## Later reading (7 Dec 2026 UTC; qa-engineer; test plan 0.3.265; CI job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
**`master` push 47738873159 (`def433de`, test-only, #975):** `partform-placeholder.spec.ts:242` passed attempt 1 at all three widths: **12.5 s [mobile, shard 1, draw 1.00] / 11.9 s [tablet, shard 3, draw 1.34] / 10.9 s [desktop, shard 4, draw 1.48]** (9.6 / 8.8 failed / 6.6 s on `5b0f2917`). No failure, so there is no received value to read and **no regrade** (the trigger of DL-600 (2), a keyframe name other than `"none"`, is not met). **W-PF14E stays open until the hardening fix merges.**

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on W-PF14E's trigger; master told | qa-engineer | 2026-12-07 | this record; AQP-552, #977 |
| Cause read (a or b) and grade confirmed or changed | master / developer | | |
| Fixed (a wait for the style, or the product rule) | developer | | |
| Verified: the case passes on attempt 1 at three widths on a `master` push | qa-engineer | | |

## Later reading (7 Dec 2026 UTC; qa-engineer; test plan 0.3.271)
`partform-placeholder.spec.ts:242` passed attempt 1 on the `master` push 47750315333 (`e2a2670e`) at all three widths: 11.8 s [mobile] / 11.9 s [tablet] / 12.5 s [desktop]. No third failure; no regrade; W-PF14E continues until the hardening fix merges.

## Later reading (7 Dec 2026 UTC; qa-engineer; test plan 0.3.272)
`partform-placeholder.spec.ts:242` passed attempt 1 on the `master` push 47755553552 (`e8c43255`, #980's squash): **11.8 s [mobile] / 6.7 s [tablet] / 11.6 s [desktop]**. No third failure; no regrade; W-PF14E continues until the hardening fix merges.

## Later reading (7 Dec 2026 UTC; qa-engineer; test plan 0.3.273)
`partform-placeholder.spec.ts:242` passed attempt 1 on the `master` push 47768250888 (`97869b2e`, #938 squashed; first push after #938): **9.1 s [mobile] / 8.7 s [tablet] / 9.0 s [desktop]**. No third failure; W-PF14E continues until the hardening fix merges.
