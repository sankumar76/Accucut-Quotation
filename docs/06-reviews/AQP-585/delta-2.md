# Review Report — AQP-585 (STORY-14.04 "Download of the current customer list") — Combined security and quality, delta 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality review of CLAUDE.md §9 (2) for 14.04 |
| Review round | Delta 2, after `delta-1.md` (at `45e3f990`, REQUEST CHANGES on SQR-585-15) |
| PR | #1110 (draft, `do-not-merge` until after G8, DL-734); head on origin `f8aaf306` (origin = local) |
| Range reviewed | `45e3f990..f8aaf306`, 3 commits: `6b4b4c03` (SQR-585-04, comment only), `913e38b5` (SQR-585-15), `f8aaf306` (`tests/e2e/customers.spec.ts` replaced with the DEF-213-fixed shared blob `7d41162802e3`) |
| Diff (delta) | 3 files, +114 / -21: `src/server/composition.ts` (comment only), `tests/e2e/customer-download.spec.ts` (one step), `tests/e2e/customers.spec.ts` (shared blob). No production logic, route, migration, workflow, `package.json` or lockfile change |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS**. The condition: CI run 49537723061 on `f8aaf306` must finish green. It was still running when this report was written |

## Summary

**SQR-585-15 is closed.**

- `913e38b5` replaces the `Choose another file` click with `await openImport(page);` (`tests/e2e/customer-download.spec.ts:137`).
- No assertion was removed. The step's checks at `:141-142` (the `Check the preview` heading is visible, and the region "Download the current list first" count is 0) now run.
- CI run 49521541432 on `913e38b5` is green. `customer-download.spec.ts:123` passed on the first try on mobile, tablet and desktop.

**The `customers.spec.ts` change is only the DEF-213 fix, and no coverage is lost.**

- The new blob `7d41162802e3` is byte-identical on the 14.01, 14.02, 14.03 and 14.04 branches.
- 14.04 had no commits of its own on this file before `f8aaf306`. Every earlier change came from AQP-582 or AQP-597.
- Every removed line is either replaced by an equal or stronger wait in the new `saveAndAwaitRefresh` helper, or is the same predicate moved into the helper.
- Two held-refresh scenarios are added.
- At `913e38b5`, the DEF-213 test `customers.spec.ts:677` was flaky on mobile. That is the failure this blob targets.

**The comment in `6b4b4c03` is correct.** It matches the service: the audit entry is written in the read's transaction and committed before the file is returned, and a failure of the entry or of the commit gives 503 with no entry and no file. The words "own short transaction" no longer appear in `src/` or `tests/`.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 2 (SQR-585-20, SQR-585-21) |

## Prior findings: verification

| ID | Delta-1 state | Delta-2 state | Evidence |
|---|---|---|---|
| SQR-585-15 (Blocker) | Open | **Closed** | `customer-download.spec.ts:136-137`: the comment says why the button is not drawn, and `openImport(page)` (`:46-49`) is called. `openImport` goes to `/masters/customers/import` and waits for the level-1 heading "Import customers from Excel". That is the same start as every other SCR-28 test (`:106, :124, :146, :176`), so the next `setInputFiles` and `Preview import` find their controls. The navigation is safe for three reasons. The import screen has no `beforeunload` or other unload guard (grep of `src/components/features/masters`, `src/lib/masters`: none). A preview writes nothing. The problems-only preview is a new, independent request. Assertions `:141-142` are unchanged from delta 1, and delta 1 judged them right. CI 49521541432, Stage 12: `[mobile] :123:3 ✓ (7.2s)`, `[tablet] :123:3 ✓ (9.2s)`, `[desktop] :123:3 ✓ (6.0s)`, all on the first try. The other six tests in the file are green at all three widths. |
| SQR-585-02 (Critical) | Closed in code and unit; E2E red | **Closed** | Its E2E proof (the problems-only preview has no card) now runs and passes at all three widths (above). |
| SQR-585-07 (Minor) item 3 | Red (via 15) | **Closed** | Same evidence. All five items of SQR-585-07 are now closed. Two are closed as recorded in DL-775: the header-removed and `0` forms, which are covered at unit level. |
| SQR-585-04 (Minor) | Closed; `6b4b4c03` local and unpushed | **Closed, pushed** | `src/server/composition.ts:566-570` at `f8aaf306`. Checked against `customer-download-service.ts:80-96`: read, build and `record(tx, …)` run in one `transactions.run`, `workDone` is set after `record`, and a failure after that point gives `ExportBusyError`. The comment says the same, with ADR-023 12.3.1. CI has now run it: lint and type-check are green at `913e38b5`, which contains `6b4b4c03`. |
| SQR-585-03 (Critical) | DEFERRED (DL-774, #1114) | **Unchanged, DEFERRED, not waived** | No code in this delta touches it. #1114 is still a merge condition for the release unit. |
| SQR-585-16, 17, 18 (Info) | Open, optional | **Unchanged** | Not addressed. All three are optional; see delta 1. |
| SQR-585-01, 05, 06, 08, 09 | Closed | Closed | No change in this delta touches them. |

## `customers.spec.ts`: `ea6f8ba2` to `7d41162802e3`, line by line

| Place (new blob) | Old | New | Coverage |
|---|---|---|---|
| `:1` | `expect, type Page` | adds `type Locator`, `type Request as PageRequest` | Types for the helper only |
| `:110-128` (new) | — | `isPostSaveRefresh` (GET of the customer page, `rsc: 1`, not a prefetch) and `saveAndAwaitRefresh` (wait for the refresh response, press, await it, **assert the "was saved." notice**, two frames) | The helper keeps the notice assertion that each call site removed |
| `:534-538` (keyboard save, then reload) | `pressWithKeyboard(save)` and notice visible | `saveAndAwaitRefresh(…, pressWithKeyboard)`, plus `toHaveURL(…/<id>$)` and `url` not containing `edit=1` | **Stronger**: same press, same notice, plus a wait for the refresh and two new address checks |
| `:557-591` (new) | — | The same save and reload with the refresh held at the browser: the reload lands before the refresh. The reloaded page must be read-only (Edit visible, Save absent), show `3 Invented Road`, and have no `edit=1` in the URL. The hold is released in a `finally` | Added |
| `:740` (Edit again and Back) | click Save, notice visible | `saveAndAwaitRefresh` | Equal, plus the refresh wait |
| `:756-798` (new) | — | DEF-213 with the refresh held: Save, Edit, type, Back. The dialog must ask, `Keep editing` must keep the typed text, and after release the dialog must be hidden, the text kept, and the URL free of `edit=1` | Added |
| `:805` (SQR-29 side menu) | click Save, notice visible | `saveAndAwaitRefresh` | Equal, plus the refresh wait |
| `:820` (refresh keeps the guard mark) | inline `waitForResponse` predicate, click, await, notice, two frames | `saveAndAwaitRefresh` | Identical steps, moved into the helper |

Nothing in this file is specific to 14.04. The list-header tests are unchanged from `ea6f8ba2`, and they passed at `913e38b5` with the download button in the header. ESLint on the three changed files: clean.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Commits and diff | In the cr04-s3 worktree, read only: `git log --oneline 45e3f990..f8aaf306`, `git diff --stat`, `git diff 45e3f990..913e38b5 -- src tests/e2e/customer-download.spec.ts`, `git diff 913e38b5 f8aaf306 -- tests/e2e/customers.spec.ts` | Read: 3 commits, as briefed |
| Blob identity | `git rev-parse <ref>:tests/e2e/customers.spec.ts` on `45e3f990`, `913e38b5`, `f8aaf306`, the merge base and `origin/master`, and on `origin/feat/AQP-582-…`, `AQP-583-…`, `AQP-584-…`, `AQP-585-…` | `45e3f990` = `913e38b5` = `ea6f8ba2`. The head and all four story branches = `7d41162802e3`. The merge base and master = `f829f4ee`. `git log <merge-base>..f8aaf306 -- tests/e2e/customers.spec.ts`: the only `[AQP-585]` commit is `f8aaf306` |
| Unload guard | grep `beforeunload` in `src/components/features/masters`, `src/lib/masters` | None |
| Service and comment agree | read `customer-download-service.ts:1-20, 76-100` | Agree |
| Lint | `node_modules/.bin/eslint` on `tests/e2e/customers.spec.ts`, `tests/e2e/customer-download.spec.ts`, `src/server/composition.ts` (one light local process) | **Exit 0, no findings** |
| CI on `913e38b5` | `gh run list --commit`, `gh run view 49521541432 --json jobs`, Stage 12 shard logs through `gh api …/jobs/<id>/logs` (filtered by grep; nothing saved) | See "CI" |
| CI on `f8aaf306` | `gh run list --commit` | **CI 49537723061 in progress**. Windows package: success. Nightly 49537722947: failure in "CI feedback time" only, which is allowed (test strategy section 10) and was the same at `913e38b5` |
| Not run locally | No E2E, Playwright, browser, `next build`, integration or unit run, as briefed | — |

## CI

| Workflow (run) | Commit | Result | Detail |
|---|---|---|---|
| CI (49521541432) | `913e38b5` | **success** | "Stages 1 to 11b": success. "Stages 1 to 11" gate: success. Stage 12, shards 1-5: success. Shard 1 (mobile) was 613 passed, 2 flaky: `customers.spec.ts:677` (the DEF-213 test that `f8aaf306` targets) and `estimate-tree-names.spec.ts:426` (not this story's). Shard 2: 632 passed. Shard 3: 605 passed. Shard 4 (desktop): 614 passed. Shard 5: 617 passed |
| Nightly (49521541350) | `913e38b5` | failure, as allowed | "CI feedback time" only. Lighthouse, capacity, sweep and keyboard flows, and the Playwright cache: success |
| Windows package (49521541355) | `913e38b5` | success | |
| CI (49537723061) | `f8aaf306` | **in progress** | The orchestrator relays the result. The approval is conditional on it being green, and in particular on `customers.spec.ts` at all three widths |
| Nightly (49537722947) | `f8aaf306` | failure, as allowed | "CI feedback time" only. The other four jobs: success |
| Windows package (49537722942) | `f8aaf306` | success | |

## Security scope: delta

No route, manifest, role, query, audit shape, log line or client code changed. S1 to S10 are unchanged from delta 1. The new test data is invented (`3 Invented Road`, `Third address`, `Fourth address, typed while the refresh is held`, `Example Download Problem Ltd`), and there are no secrets.

## Findings

| ID | Severity | Lens | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|------|-----------|-----------------|-------|--------|---------------|
| SQR-585-20 | Info | quality | `tests/e2e/customers.spec.ts:769-772` (shared blob `7d41162802e3`) | coding-standards §1 (no duplication) | The second held-refresh route rebuilds the `isPostSaveRefresh` condition inline (method, `rsc`, no prefetch, with the path in the URL predicate), while the first one (`:571-572`) calls the helper. Today the two are the same. | Drift only: a later change to the refresh's signature (a new header, say) could be made in the helper and missed here. Nothing is wrong today. | `if (!holding \|\| !isPostSaveRefresh(route.request(), customer)) return route.fallback();`. This blob is shared byte-for-byte by four branches. Make the change once, in the DEF-213 line or the hardening window, not on 14.04 alone. |
| SQR-585-21 | Info | quality | `tests/e2e/customer-download.spec.ts:136-137`; `tests/e2e/customers.spec.ts:110-128, 557-591` | Praise | The SQR-585-15 fix is the smallest correct change, with a comment that says why the button is absent. The DEF-213 helper puts one definition of "the refresh after a Save has landed" in place of four ad-hoc waits. The two held-refresh scenarios reproduce the CI failure shape on purpose, so the race is proved, not only waited out. | — | Keep them. |

## Issues for other roles

- **orchestrator:** relay the result of CI 49537723061 on `f8aaf306`. If it is green, this verdict stands, with no further review needed for 14.04's own findings. If `customers.spec.ts` is red or flaky at any width, it is a DEF-213 matter for all four branches, not a 14.04 regression. Keep #1110 a draft (`do-not-merge`, DL-734). SQR-585-03 stays DEFERRED under DL-774 and #1114.
- **developer (DEF-213 owner):** SQR-585-20 (optional), applied to the shared blob on all four branches at once.
- **ux-expert / solution-architect:** SQR-585-18 and SQR-585-17 from delta 1 are still open and optional.

## Hand-off

- Status: COMPLETE
- Verdict: **APPROVE WITH COMMENTS** (conditional on CI 49537723061 at `f8aaf306` finishing green). Blocker 0, Critical 0, Major 0, Minor 0, Info 2 (SQR-585-20, 21). SQR-585-15 is closed, and with it the E2E halves of SQR-585-02 and SQR-585-07 item 3. SQR-585-04 is closed and pushed. SQR-585-03 stays DEFERRED (DL-774, #1114).
- Artefacts written/updated: `docs/06-reviews/AQP-585/delta-2.md` (records-u worktree; not committed, as briefed)
- Open questions: none
- Risks raised: none new
- Recommended next agent: orchestrator, to relay CI on `f8aaf306` and keep #1110 a draft until the release unit and #1114 are ready
