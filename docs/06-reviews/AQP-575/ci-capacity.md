# AQP-575: focused CI-capacity check (DL-666 (2) points (a) to (e))

| Item | Value |
|---|---|
| PR | #1054, `feat/AQP-575-ci-capacity`, head `4795ff9f` (one commit), cut from `master` `0a65d92b` (merge-base confirmed) |
| Reviewer | reviewer-quality, focused check (not a full review), 2026-12-09 |
| Rules | DL-666 (2); test strategy v0.48 section 10.5 item 13 (records branch `42af611d`) |
| PR run read | 48197372435, `pull_request`, head `4795ff9f`, `completed / success` |
| Baseline run | 48187458458, `push` of `master` `0a65d92b`, 4 shards, `completed / success` |
| **Verdict** | **APPROVE** (single-token identity, so the review is submitted as COMMENT). 0 Blocker, 0 Critical, 0 Major, 0 Minor, 2 Info |

## Verdict per point

| Point | Verdict | Evidence |
|---|---|---|
| (a) Scope | **MET** | The diff `0a65d92b...4795ff9f` touches 5 files, +23 / -22 lines. Functional lines: `playwright.config.ts:29` `CI_WORKERS = 4` to `3`, and `ci.yml:350` `shard: [1, 2, 3, 4]` to `[1, 2, 3, 4, 5]`. Guards: `ci-workflow.test.ts:184,191` (list pinned to `[1, 2, 3, 4, 5]`), `ci-workflow-shards.test.ts:49` (the anchored strategy block, still exact-match), and `one-width-tag.test.ts:224,227` (`CI_WORKERS = 3`; item 13 row 7). Each guard is updated to the new value with the same strictness: none is removed, loosened or made a range. Everything else is comments (`ci.yml:13-14, 330-332, 537, 544`; `playwright.config.ts:66-70`; `ci-workflow-shards.test.ts:40-42`; `ci-workflow.test.ts:188-189`). The diff has no `timeout-minutes` (`ci.yml:346` stays `50`), `retries`, `expect`, per-test time-out, `include`, `exclude` or `max-parallel` line. `playwright.sweep.config.ts:33` keeps `CI_WORKERS = 4`, and `playwright.sweep.config.ts`, `nightly.yml`, `scripts/` and the package files are byte-identical to `0a65d92b`. `e2e-shards.test.ts` needed no edit because it reads N from the matrix (`:24-25`). |
| (b) Gate | **MET** | `ci.yml:555-581` is unchanged. It keeps `name: Stages 1 to 11`, `needs: [verify, e2e]` and `if: ${{ always() }}`, and its step exits 1 unless both `needs.verify.result` and `needs.e2e.result` are exactly `success`. The matrix is one needed job, so a failed, cancelled or skipped fifth shard makes `needs.e2e.result` something other than `success`, and the fan-in goes red. `tests/unit/ci-fan-in.test.ts` (untouched; 3 tests green in this run) runs that script against failure, cancelled, skipped and empty. The nightly CI-time step (`scripts/lib/ci-feedback-time.ts:119, :228`) measures from the minimum `started_at` of all of the attempt's jobs (`per_page=100`) to the end of `Stages 1 to 11`. The run summary matches shards with `/^Stage 12: E2E \(shard (\d+) of \d+\)$/` (`ci-run-summary.ts:24`). Neither holds a count. The workflow has no literal N: `SHARD_TOTAL: ${{ strategy.job-total }}`, and `ci-workflow.test.ts:193-194` forbids a digit after `--shard` or in `SHARD_TOTAL`. Branch protection on `master`, read back with `gh api .../branches/master/protection`: required checks `["Stages 1 to 11"]` only (app 15368), `strict: true`, `enforce_admins: true`, force-push and deletion off. No change is needed. |
| (c) Coverage | **MET** | See the totals table below. With the set-up project (4 tests, once per shard) removed, both runs hold **2970 width tests: mobile 940, tablet 940, desktop 1090**. The sorted lists of unique `[project] › file:line › title` keys from the two runs are **identical** (`diff` empty), and no width test appears in two shards in either run. In the same run, `e2e-shards.test.ts` (6 tests, which list the suite whole and per shard at N = 5) passed in `verify`. |
| (d) The run | **MET** | Every job in run 48197372435 is `success`: `Stages 1 to 11b`, five `Stage 12: E2E (shard i of 5)` jobs, and `Stages 1 to 11`. Each shard reports `Running 598 tests using 3 workers, shard i of 5` on a runner with 4 vCPU and 15983 MB. Shard times: 1 = 26:30, 2 = 20:53, **3 = 28:07 (the longest)**, 4 = 16:41, 5 = 21:11. All are under the 50-minute limit and the 40-minute planning figure. The baseline's longest was shard 4 at 31:32. Unit tests in `verify`: 605 files / 13,138 tests and 786 files / 19,058 tests, all passed. The fan-in finished `success` at 01:03:47Z, after the last shard (01:03:34Z). |
| (e) Secrets, actions, dependencies | **MET** | No added line holds `uses:`, `secrets.`, a token, a password or an install command. No action and no SHA pin changed, and `package.json` and `package-lock.json` are unchanged. No `src/` file is touched. The secret scan in `verify` is green. |

## Totals comparison (passed + skipped + flaky; failed = 0 in both)

| Run | Shards x listed | Passed | Skipped | Flaky | Sum | Set-up (4 x shards) | Width tests |
|---|---|---|---|---|---|---|---|
| 48187458458 (`0a65d92b`, 4 shards, 4 workers) | 747 + 747 + 746 + 746 = 2986 | 2881 | 98 | 7 | 2986 | 16 | **2970** |
| 48197372435 (`4795ff9f`, 5 shards, 3 workers) | 598 x 5 = 2990 | 2891 | 98 | 1 | 2990 | 20 | **2970** |

The skipped count is the same (98), so no test moved into or out of a skip.

## Findings

| ID | Severity | File:line | Issue | Fix |
|---|---|---|---|---|
| QLT-01 | Info | `.github/workflows/nightly.yml:496` | Its comment still says "the required check and its four shards". That line is not in item 13 row 8's list of stale comments, nor in the PR body's list. No behaviour depends on it, and touching `nightly.yml` is out of this PR's scope (item 13). | Add it to the hardening-window stale-comment list alongside `tests/unit/sweep-config.test.ts:10`, so it reads "its shards" (no count) and does not go stale again. |
| QLT-02 | Info | `tests/e2e/estimate-review-tree.spec.ts:169` [tablet] (shard 3, attempt 1) | The run's one flaky test: assertion-mode, at `support/design-system.ts:114`, where axe found `document-title` (serious) on `html`. It was 9.6 minutes into the shard, took 8.7 s, and the retry passed. This is DEF-161 finding 2's signature (seen before at `:148` [desktop], `docs/06-reviews/AQP-540-slice1/combined.md:34`). It is not a time-out, and the worker or shard change did not cause it. | No change in this PR. QA records it as a DEF-161 occurrence. |

## Notes for the squash

- This check covers head `4795ff9f`. `master` is still `0a65d92b` and #1048 is open. Under DL-666 (2), #1054 squashes after #1048, so DL-641's update-branch makes a new head that needs its own fully green run. If that update is merge-only (`git diff` of the PR's own changes is still these 5 files), points (a), (b) and (e) carry over. Points (c) and (d) should be re-read from that run's shard summary lines: 5 shards, every one `success` and under 50 minutes, and passed + skipped + flaky − 20 = the width total on the new `master`.
- After the merge: RISK-051's 45-minute trigger and the two measuring `master` pushes are QA's (item 13). Nothing here changes them.

Evidence logs (not committed) were fetched into the session scratchpad, `aqp575-logs/base` and `aqp575-logs/pr`.
