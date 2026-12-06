# DEF-172: Session ended notice shows in a fresh tab or browser; it should show only in the tab whose session ended

| Field | Value |
|-------|-------|
| Story / AC | Authentication, session expiry notice (customer-reported) |
| Severity | Sev-2 Major |
| Priority | P1 (High) |
| Type | Product |
| Status | **Closed 6 Dec 2026 UTC**: fixed by #937 (`739ee091`); verified on the first `master` push, run 47614095554, on attempt 1 at three widths |
| Found by / date | the customer (reported to the delivery lead), logged by qa-engineer, 2026-12-04 |
| Build / commit | Reported on the Railway preview (e4d7e6dd); to be checked on master 89b97fc0 |
| Environment | Railway preview |
| Jira / GitHub | AQP-538 / issue #932 |

## Steps to Reproduce
1. Sign in; let the session end (12 hours) or expire it in a test.
2. In the same tab the "session ended" notice is correct.
3. Open a new tab or a new browser and go to the website.

## Expected Result
The notice shows only in the tab whose session ended. A fresh tab or browser, with an expired or missing session, gets the plain sign-in screen.
## Actual Result
The fresh tab or browser also shows "Your session ended".
## Evidence
Delivery lead: "When a session ends after 12 hours that is fine to show 'your session ended' on the same tab on the browser. But when I open a new tab/new browser and go to the website, show the login screen. Do not show 'Your session ended'."
Direction: do NOT weaken the session expiry itself; only change which message appears.

## Suspected Area (optional)
Not investigated (developers do that).
## Closure: F3 on the first `master` push after #937's squash (qa-engineer, 6 Dec 2026 UTC; test plan 0.3.248; read only, DL-233; DL-547 (5))
**CLOSED on its own cases; one unrelated first-time flaky entry is reported separately (below).** #937 (AQP-538) was squashed as `739ee091`; its push run **47614095554** (attempt 1, `push`, created 05:39:07Z, all six jobs success) is the first `master` push after the squash. Read at three widths ([mobile] / [tablet] / [desktop]):
- **DEF-172's cases:** `session-ended.spec.ts` 7 of 7 at each width on attempt 1, no retry, including the DEF-172 case "a new tab or browser with a cookie of an ended session (expired-token) gets the plain sign-in screen, with the page it asked for kept" (the Section's cases run 1.1 to 3.2 s); the unit tests `tab-session.test.ts` and `session-ended-gate.test.ts` are in the 592-file / 13,012-test and 773-file / 18,932-test Vitest passes.
- **`approve-override.spec.ts:246` on attempt 1 at three widths:** 8.7 (mobile) / 9.4 (tablet) / 10.2 s (desktop); the file is 11 of 11 at each width. **The line `[AQP-538 blank BL figure]` appears in none of the four shard logs** (0, 0, 0, 0): the blank-figure diagnostic never fired.
- **The other re-reads:** `leave-guard-history` 51 of 51, `estimate-leave-loading` 10 of 10, `approve` 7 of 7 (the "locks the estimate" case at `:316` 21.8 / 19.8 / 20.0 s), `unlock` 9 of 9 (`:206` 24.6 / 18.1 / 22.1 s), `users` 34 of 34 over the widths, `estimate-tree-names` 5 of 5 (`:425` 18.2 / 16.3 / 20.2 s, passing on attempt 1 on this push), `estimate-tree` `:488` 32.5 / 26.8 / 29.8 s and `:923` 10.0 / 3.9 / 4.1 s, `estimate-cleared` `:84` and `:155`. Totals: mobile 881 passed / 24 skipped, tablet 884 / 21, desktop 1,030 / 25 (including the one retried case), **0 failed**.
- **Stage 11b (read by hand for master's new base): `/estimates/[code]` 194,778 B; `/queue` 194,788 B.** That is 22 B under DL-575's 194,800 B on `/estimates/[code]` (+518 B on 194,260 B at `255e1566`) and 12 B under it on `/queue`.
- **One flaky entry, on shard 4, not on any watch:** `partform-placeholder.spec.ts:242` (PF-14e, DEF-145) [desktop]: attempt 1 failed at `:251` (the ghost's `animationName` read `""` where `"none"` was expected), the retry passed. First occurrence in QA's records. See the test plan 0.3.248 entry. It is not one of DEF-172's cases and nothing ties it to #937 by the evidence read; it is reported to the orchestrator and master for a ruling.
- **Shard minutes** 32.4 / 24.4 / 20.6 / 27.9: shard 1 is 8.0 min over the median of the others (24.4), with no failure on it; shard 4 is 3.5 over (the median of 32.4, 24.4, 20.6 is 24.4).
**Nothing was run by QA and the #937 diff was not re-read** (the §9 (2) read is the reviewer's).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | 2026-12-06 | #937 (AQP-538), squashed as `739ee091` |
| Regression test added | developer | 2026-12-06 | `tests/e2e/session-ended.spec.ts`, `tests/unit/tab-session.test.ts`, `tests/unit/session-ended-gate.test.ts` |
| Verified: `session-ended.spec.ts` 7 of 7 and `approve-override.spec.ts:246` on attempt 1 at three widths; no `[AQP-538 blank BL figure]` line; Stage 11b 194,778 B | qa-engineer | 2026-12-06 | run 47614095554 (`739ee091`); test plan 0.3.248 |
