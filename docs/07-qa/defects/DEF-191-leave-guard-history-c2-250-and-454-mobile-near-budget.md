# DEF-191: `leave-guard-history.spec.ts:250` (c2, "two row links in quick succession") [mobile] passed attempt 1 at 29.1 s raw (97 % of its 30 s budget) on `master` `3098c9ec` at draw 0.94; `:454` (the u2 case of the DL-488 group) at 27.4 s joins it

> **Logged 2026-12-07 by qa-engineer on master's DL-627 (1).** Read only: CI job logs read with `gh`; nothing was run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | DEF-174 slice 3b (#938) / W-938: the history, guard and island path of the Lead's page; DL-487 c2 and DL-488 (QLT-845-19) |
| Severity | **Sev-3 Moderate, provisional** (master's DL-627 (1)): a test at 97 % of its budget at a normal draw; a shard about 3 % slower times it out on `master`. Master grades |
| Priority | P2 (it is on the release head; RISK-031's clean-push count is exposed) |
| Type | **Test probable, DEF-184's class (a test over its budget); product not excluded** until the check below is read by master |
| Status | **New / Open (2026-12-07).** Fix by #938's developer after #993, one lane: test-only (DL-627 (1)); master's word before the squash |
| Found by / date | the standing read of `master` push 47817520503, qa-engineer, 2026-12-07 |
| Build / commit | `master` `3098c9ec` (#991's squash; the file is #938's) |
| Environment | GitHub-hosted runner, Stage 12 shard 1 (job 146623345613), `next dev`, Chromium at [mobile] (360 px) |
| Jira / GitHub | Jira **AQP-557** (priority Medium; "relates to" AQP-550 (DEF-184) and AQP-540 (DEF-174)). **GitHub mirror pending: the GitHub MCP returns 403 "Resource not accessible by personal access token" on creating issues (7 Dec 2026).** Labels (Jira): `ai-delivery`, `aiid-DEF-191`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`, `watch-w938` |

## Steps to Reproduce (CI only)
Run `tests/e2e/leave-guard-history.spec.ts` at [mobile] on a `master` push on a shard a little slower than shard 1 of `3098c9ec`. c2 (`:250`): an assigned estimate, two row links pressed in quick succession (the page resolves to the last one), typing there, Back and "Leave without saving" land exactly on the page before. `:454`: the u2 case of the "DL-488 u2, u3, u4 (QLT-845-19)" group, "the unarmed superseded link: clean page, row 1's read held, row 1 pressed, then row 1.1, released, typed: Back asks, Keep editing keeps row 1.1 and the text, Leave lands on the queue". (The brief called `:454` "u4"; the case at `:454` is titled u2, and `:458` is u3.)

## Expected Result
Each case passes attempt 1 well inside its 30 s budget on a normal shard (DEF-184's rule: at or under 25 s projected to 1.65).

## Actual Result
`master` push 47817520503, attempt 1, shard 1, draw 0.94 (against 25 s): c2 `:250` **29.1 s** raw (**50.9 s** projected); `:454` **27.4 s** raw (**47.9 s** projected). Both passed attempt 1 (no failure). Same file, [tablet] and [desktop]: c2 18.1 s and 17.1 s. A raw near-miss at a normal draw (DL-627 (1)).

## Before and after #938 (97869b2e), raw per unit of draw, [mobile] (DL-627 (1); records-only check)
Shard 1 in every run; draw by DL-599 (4) (spec `leave-guard-history` excluded, against `bb719000`); per-draw = raw time / draw; cases matched by title (the lines moved).

| Push | Product | shard 1 draw | c2 raw | c2 per draw | u2 `:454` raw | u2 per draw |
|------|---------|--------------|--------|-------------|----------------|-------------|
| `def433de` (47738873159) | before #938 | 1.000 | 25.9 s | 25.9 | 21.5 s | 21.5 |
| `41f021d1` (47747242415, docs) | before | 0.882 | 17.0 s | 19.3 | 17.6 s | 19.9 |
| **`e2a2670e` (47750315333)** | before | 0.974 | 23.1 s | **23.7** | 21.3 s | **21.9** |
| **`e8c43255` (47755553552)** | before | 0.638 | 16.5 s | **25.9** | 14.9 s | **23.4** |
| `97869b2e` (47768250888, #938) | after | 0.759 | 19.9 s | 26.2 | 15.4 s | 20.3 |
| `202c3633` (47780251687) | after | 1.074 | 26.3 s | 24.5 | 28.1 s | 26.2 |
| `3098c9ec` (47817520503) | after | 0.940 | 29.1 s | 30.9 | 27.4 s | 29.1 |

**Master's measure (the last two pushes before #938, bold, against the pushes after it):** c2 before 24.8, after 27.2 (mean of three; median 26.2): **+10 %** (+6 % on the median). u2 before 22.7, after 25.2 (median 26.2): **+11 %** (+16 % on the median). With all four "before" pushes: c2 23.7, +15 %; u2 21.7, +16 %. **Neither case rose 30 % or more per unit of draw across #938 by any of these aggregates, so a product slowdown on the row-link path is NOT indicated by this check, and the check does not by itself bar a test-only cut.** For master's reading, stated plainly: **single readings do touch 30 %**: the highest after reading against the lower before reading is c2 30.9 against 23.7 (**+30.4 %**), u2 29.1 against 21.9 (**+33 %**); against the highest before reading they are +19 % and +24 %. Points that bear on it: (1) #987 and #991 changed tests only, so `97869b2e`, `202c3633` and `3098c9ec` run the same product code, and their three readings of the same case already spread 24.5 to 30.9 (c2) and 20.3 to 29.1 (u2) per draw; the four before-#938 readings spread 19.3 to 25.9 and 19.9 to 23.4. (2) The reading at `e8c43255` is at a low draw (0.638), where per-draw figures overstate a case with a large fixed cost (DL-623 note), so the before figure there is, if anything, high. (3) Only the last reading (`3098c9ec`) is far above the rest; QA does not read a trend from one point. **QA does not rule; master reads it** (DL-627 (1)). If master reads it as a rise, the developer brings it to master before any test cut.

## Fix route (master's DL-627 (1); DEF-184's rule as in DL-618 (d))
Test-only; **no change to the time-out, `slow()`, retries, expect waits or any assertion.** **c2: setup cuts only**, because two row links in quick succession are what the case tests and its sequence must not be split. **`:454` may take a setup cut or a split that keeps its assertions.** Target: each case at or under 25 s projected at 1.65 on the fix PR's run, read per DL-623. S-PROJ projections in the PR for every case it adds or changes; no `src`, no `ci.yml`; fully green CI; master's word before the squash. Owner: #938's developer, after #993 squashed (`0ca34666`). W-938 watches both cases.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-557; GitHub mirror pending, 403) | qa-engineer | 2026-12-07 | this record; DL-627 (1) |
| Before/after-#938 comparison | qa-engineer | 2026-12-07 | the table above: +10 % and +11 %, under 30 %; master reads |
| Fixed (test-only; setup cut for c2; setup cut or split for u2; projections shown in the PR) | #938's developer | | |
| Master's word before the squash | master | | |
| Verified (each case at or under 25 s projected at 1.65 on a `master` push, attempt 1, at the three widths) | qa-engineer | | |
