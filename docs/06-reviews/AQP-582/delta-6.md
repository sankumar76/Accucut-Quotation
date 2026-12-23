# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 6, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the delta review at merge under DL-747 (5), asked for by `delta-5.md` section 5 item 3 |
| Review round | 7 (delta 6) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (still draft; `mergeStateStatus` BLOCKED, `mergeable` MERGEABLE at the time of review) |
| Delta reviewed | `fdf13f0f..3ef90938` on `origin/feat/AQP-582-customer-record-page`: the SQR-37 fix `4064f14f`, and `3ef90938`, a GitHub update-branch merge of `master` at `8eb28e30` (#1190, DL-942). `fdf13f0f` is an ancestor of the head, so no reviewed commit was rewritten (DL-747 (5) (b)) |
| Merge of `master` (DL-747 (5) (b), (d)) | Clean. `git show --remerge-diff 3ef90938` is empty (no conflict, no hand resolution). The merge base is `543cb520`, and `543cb520..origin/master` is one commit, `8eb28e30`. It changes `package.json` (a `"prisma": { "mysql2": "3.27.0" }` entry in `overrides`; the other entries are unchanged) and `package-lock.json` (mysql2 3.24.4 to 3.27.0, sql-escaper 1.5.2 to 1.10.5, named-placeholders removed; nothing else). Neither file is a 14.01 file, and the merge's first-parent diff is those two files only. Nothing on CR-04's critical paths changed |
| Migration order (DL-746 (3)) | Still last. The newest migration on `origin/master` (`8eb28e30`) is `20261204100000_task_folder_path_free_text`, the last commit under `prisma/migrations` being `bb719000` (#940). `20261222120000_customer_master_details` sorts after it, and `prisma/` is unchanged across the delta. No re-stamp is needed |
| Delta size | One line of product code (`customer-phone-editor.tsx:47`) plus the two package files from `master` |
| CI | **Run 51103607991 (CI, `pull_request`) on `3ef90938` was IN PROGRESS when last read** (2026-12-22T16:10Z, read twice, no wait loop). By then Stages 1 to 10 had passed: install, secret scan, data-file check, lint, type-check, **Stage 6** (unit tests, including the spacing guard), **Stage 7** (dependency audit, now with mysql2 3.27.0), Stage 8 (licences), **Stage 9** (build) and **Stage 10** (migrations on an empty database under `20261222120000`, then the drift check). Stage 11 (integration) was running. Stage 11's changed-code coverage and Stage 11b were pending, and the five E2E shards were in progress. Nightly 51103607785 and Windows package 51103607883 were in progress. "CI feedback time" (Nightly) is red, which is the accepted non-required red (DL-762 (b)). **Earlier evidence for the fix:** run 51070833330 on `4064f14f` passed Stage 6, including the spacing guard that failed at `fdf13f0f`, and all five E2E shards. It failed only at Stage 7 (GHSA-f763-mv98-7rv9), which #1190 fixes |
| Spec | ux-spec 0.52, unchanged |
| Date | 2026-12-22 |
| **Verdict** | **APPROVE WITH COMMENTS**, on the condition that run 51103607991 goes fully green. 0 Blocker, 0 Critical, 0 Major open. SQR-37 is closed |

## Summary

The SQR-37 fix is correct and complete. `min-h-11` becomes `min-h-(--control-h)`. That is the 44 px token in `globals.css:42`, and the same pattern is used in at least ten other places in `src/` (for example `cost-tree.tsx:65` and `build-table.tsx:51`). The row now gets the floor it always meant to have. Because the 44 px Undo button already gave it that height, nothing visible changes.

I checked by reading: no other class in the branch's `src/` changes would fail the guard. The merge from `master` is clean, brings in only the mysql2 pin, and touches no 14.01 file. The migration still sorts last.

The PR body now carries the Dev Record items. SQR-38's folder name is fixed, and the DL-941 text follows DL-941 (5) and both of its addenda, with one clause missing (SQR-41). The SQR-19 move is acceptable for a Minor. CC4-13 is right.

The Dev Record's history still stops at delta 4 and `e4f8d756` (SQR-40). Both new findings are body edits, with no new head and no CI run.

What is left before the squash: run 51103607991 fully green, and #1100 merged first. Both are already in `delta-5.md` section 5.

| Severity | New in this delta | Open after this delta |
|---|---|---|
| Blocker | 0 | 0 (SQR-37 closed) |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 2 (SQR-40, SQR-41) | 4 (SQR-16 #1103, SQR-19, SQR-40, SQR-41); SQR-38 closed |
| Info | 1 (SQR-42) | 6 (SQR-23, SQR-24, SQR-35, SQR-36, SQR-39, SQR-42); SQR-21 and SQR-27 moved by DL-941 |

## 1. SQR-37, the fix (`4064f14f`)

- **Diff:** one class on one line, `src/components/features/masters/customer-phone-editor.tsx:47` (`RemovedRow`'s `<li>`): `min-h-11` becomes `min-h-(--control-h)`. Nothing else in the file or the commit changed.
- **Against the guard:** `tests/unit/spacing-scale-classes.test.ts` (at `3ef90938`) splits each `src/` file into words at quotes, spaces and JSX or template marks. It drops variants and `!`, and flags a word only when it is a spacing utility followed by a bare number other than `0`, or by `s-0`, `s-8`, `s-9` or `s-NN`. `min-h-(--control-h)` has neither a number nor `s-N` after `min-h-`, so it is not flagged. That is the case the guard's own "does not flag" list covers with `min-h-(--textarea-min-h)` and `max-w-(--dialog-w)`.
- **The token draws:** `--control-h: 44px` is defined at `src/app/globals.css:42`. The same `min-h-(--control-h)` is used in `email-off-explanation.tsx:21`, `cost-tree.tsx:65`, `controls-sections.tsx:99`, `change-customer-dialog.tsx:75`, `build-table.tsx:51`, `calculate-summary.tsx:56`, `surface-treatments.tsx:69, 82, 84` and `tree-row-face.tsx:17`.
- **Complete for the branch (read, not run):**
  - I applied the guard's pattern (the same utility list and number rule) to the 40 `.ts`, `.tsx`, `.css` and `.md` files under `src/` that the PR adds or changes against `origin/master` (`git grep` at `3ef90938`, matched per occurrence).
  - The only match is `bottom-0` in `customer-action-bar.tsx:22`. `0` is exempt (`(?!0$)`), so the guard does not flag it.
  - As a control, the same scan at `fdf13f0f` finds `customer-phone-editor.tsx:47: min-h-11`, the hit CI reported, so the scan is not blind.
  - Over the whole of `src/` at the head, it finds five more words, all inside comments, which the guard strips: `globals.css:47, 64, 66, 206` and `queues/folder-block.tsx:16`. Neither file is changed by the PR.
- **CI agrees:** run 51070833330 on `4064f14f` passed Stage 6, which holds this guard. The Dev Record reports it red, then green, locally (47 of 47).
- **Status: SQR-37 closed.**

## 2. The merge of `master` (`3ef90938`)

- **Clean:** the remerge-diff is empty. The two parents are `4064f14f` and `8eb28e30`, and the merge base is `543cb520`, the G8 head that `1e30bdca` merged in delta 5. So `master` brought exactly one commit.
- **What it brings:** #1190, under DL-942's terms (5) (a): an exact pin with no range, nested under `prisma` like the `exceljs` entries, with the existing overrides unchanged. The lockfile changes only `node_modules/mysql2`, its dependency ranges (`lru.min` `^1.1.5`, `sql-escaper` `^1.10.0`, `named-placeholders` dropped), `node_modules/sql-escaper` (1.5.2 to 1.10.5) and the removal of `node_modules/named-placeholders`. All three are `devOptional` and in mysql2's own chain, which DL-942 (5) (a) allows.
- **Nothing for 14.01:** `git diff --stat 4064f14f 3ef90938` lists only `package.json` and `package-lock.json`, and the PR does not change either. The portal has no MySQL path (DL-942 (2) (b)), and no 14.01 code reads these packages.
- **Not re-checked here:** DL-942's own checks (`npm audit --omit=dev`, `npm ls mysql2`) belong to #1190. On this head, Stage 7 in run 51103607991 is the evidence.

## 3. The PR body (read with `gh pr view 1101`, read only)

| Item | Finding |
|---|---|
| SQR-38 (folder name) | **Closed.** The AC row "Record and migration" names `prisma/migrations/20261222120000_customer_master_details`, re-stamped from `20261213100000` at `fdf13f0f`. The re-stamp item is ticked with `fdf13f0f` and lists the rollback line, `MIGRATION_NAME` and the unit-test paths. The CI-table part of SQR-38 waits for the run, and the open box "A final green CI on the merge head" tracks it (with SQR-40) |
| SQR-37 | Ticked with `4064f14f` and the guard result. It matches section 1 |
| DL-941 text | Matches DL-941 (5) and both addenda, item by item, with one gap (SQR-41).<br>(a) and (b) are (5)'s words, with "deployed" read as "updated … by the delivery lead", which is closer to the facts and allowed by (5).<br>(c) names the check by its owner (QA, addendum (C) (a)) and its place (`docs/07-qa/dl941-pre-update-checks.md` on the records branch) instead of quoting it, which (C) (a) allows. The sheet exists there (`23921d8b`, `06c537c1`). Its appendix backs "7/0/8 as expected", and runs 2 to 4 also show the migrations count catching one and two planted `_customer_master_details` rows and ignoring `_customer_master_details_fix`, so the stop case is proven too. The route of (C) (c) is not in (c), but (b) says the delivery lead holds both updates until all of CR-04 is on `master`, which carries the same effect.<br>(d) has the second addendum's route: master decides with the solution-architect's advice, the update stays on hold, and a data-changing remedy on the preview or the demo copy goes to the delivery lead. It is missing (F) (c)'s extension to H1 (SQR-41).<br>(e) is (5)'s words, with the runbook owner kept |
| SQR-19 | Moved to the delivery lead's CR-04 screen check before H1 (DL-755), marked "not a merge condition". **Acceptable for a Minor.** It is a presentation-only check (the `:active` pressed look in Firefox) with no data, security or confidentiality effect. Agents are barred from local browser use, so no agent can close it, and DL-755 already puts a human check of the CR-04 screens before H1. Since delta 4 it has never been a merge condition, only due in the full review. One condition: when the coordinator sends the delivery lead the CR-04 screen check, the list must name this item (the action bar and Add phone number in Firefox, pressed state), or it is lost. That is for the orchestrator, not the PR |
| CC4-13 | **Right.** `git grep master_snapshots origin/master -- prisma src` (at `8eb28e30`) finds nothing, so no `master_snapshots` table exists. The only near hit is the existing `master_snapshot` JSON column of calculation records (`schema.prisma:442`). Its `masterSnapshotSchema` (`calculation-repository.ts:33`, unchanged by the PR) is a `z.strictObject` that holds the customer as `{ id, name }` only, so none of 14.01's new details can reach it. By `cr04-build-plan.md` CC4-13 (3), with CR-04 merging first, the PR says so in one line and the cross-test belongs to CR-03's snapshot story. The body does exactly that |

## 4. Findings

### SQR-40 · Minor — the Dev Record's history stops at delta 4 and `e4f8d756`

- **Where:** the body of #1101.
  - Line 7: "Its combined security-and-quality review is **APPROVE WITH COMMENTS** (delta review 4 at `e4f8d756`)".
  - The Reviews table ends at "Delta 4", with no row for delta 5 (REQUEST CHANGES, Blocker SQR-37, at `fdf13f0f`) or for this review.
  - The Commits table ends at `e4f8d756`, so these are missing: `315c1ffe`, `8781c3c4`, `1d090964`, `57cb95c2`, `35f59f6e` (DEF-213 test hardening), the merges `a79a1d72`, `1e30bdca` and `3ef90938`, the re-stamp `fdf13f0f` and the fix `4064f14f`.
  - The CI table holds only 49198698940 on `e4f8d756`.
- **Impact:** the PR body is the Dev Record (CLAUDE.md §7.1), and the squash commit keeps none of the branch history. A later reader sees "APPROVE WITH COMMENTS at `e4f8d756`" as the last word and no review of the re-stamp, the guard failure or the merge head. The facts are in `docs/06-reviews/AQP-582/`, so nothing is lost, but the record does not point to them.
- **Fix (a body edit; no new head, no CI run):**
  - Add Reviews rows "Delta 5 | `fdf13f0f` | REQUEST CHANGES (B1: SQR-37; m1, I1)" and "Delta 6 | `3ef90938` | APPROVE WITH COMMENTS (m2, I1)".
  - Update line 7 to delta 6.
  - Add one Commits row for the DEF-213 test commits and one for `fdf13f0f`, `4064f14f` and the three merges.
  - Add run 51103607991 to the CI table once it is green, and tick the last box.

### SQR-41 · Minor — the DL-941 (d) text leaves out the second addendum's extension to H1

- **Where:** PR body, "Still open" item SQR-21 and SQR-27, sub-item (d): "If the fix would change or delete data on the preview or the demo copy, the choice goes to the delivery lead."
- **Against:** DL-941, second addendum (F) (c): "Master reads this on its narrow side (DL-733) for H1 and any other persistent database too: a remedy that changes or deletes data there is also the delivery lead's choice. A remedy that changes no data (for example a quiet-time deploy) is master's decision."
- **Impact:** someone who runs the H1 step from the Dev Record could read a data-changing remedy on H1 as master's alone. That is the one database customers will use. The decision log is right, so the H1 runbook step (DL-941 (8) (b)) will be right if the architect writes it from the log. The risk is only that the body is quoted on its own.
- **Fix (a body edit):** "If the fix would change or delete data on any set-up (the preview, the demo copy, H1 or any other persistent database), the choice goes to the delivery lead; a remedy that changes no data is master's."

### SQR-42 · Info — the QA sheet's proof is the developer's, and QA has not rerun it

- **Where:** `docs/07-qa/dl941-pre-update-checks.md` appendix, on the records branch: "QA has not rerun it (no containers were used for this sheet); the counts below are the developer's."
- **Against:** DL-941 addendum (C) (a): "The throwaway proof with one planted row per case is still required, now from QA, before the check is sent."
- **Ruling:** this does not affect #1101. The check is due before the first apply, not before this merge (DL-941). The PR body says "It was proven …", which is true and names no prover. The sheet is honest about who ran it. It is a question for master or QA: either QA repeats the proof before the check goes to the delivery lead, or master accepts the developer's proof, given the no-local-containers rule that QA works under.

## 5. Security and confidentiality

- **Admin-only:** the delta changes no route, page, service, authorisation file, manifest line or role-matrix entry.
- **NFR-002:** no cost-details file and no canary changed in the delta.
- **Data:** the fix is one class, so no test data changed. The lockfile entries come from the public npm registry, with integrity hashes. No secret and no `.env` path. Stage 2 (secret scan, full history) passed on `3ef90938` in run 51103607991.
- **Dependency:** the pin removes a high advisory from the dev chain (DL-942 (3): not reachable here). It loosens no audit level.
- **Migration:** unchanged and expand-only. It is still last and still never applied to a persistent database (DL-941 (4), agent half).

## 6. Earlier findings

| ID | Severity | Status at `3ef90938` |
|---|---|---|
| SQR-16 | Minor | Open, agreed: tech-debt #1103 |
| SQR-19 | Minor | Moved to the delivery lead's CR-04 screen check before H1 (DL-755). Accepted, with the condition in section 3 |
| SQR-21, SQR-27 | Info | Moved by DL-941 to before the first apply on each persistent set-up. Not merge conditions. The Dev Record carries them (section 3) |
| SQR-23, SQR-24 | Info | Left, agreed |
| SQR-35 | Info | Follow-up #1104 |
| SQR-36 | Info | Noted on #1005, per the PR body |
| SQR-37 | Blocker | **Closed** at `4064f14f` (section 1) |
| SQR-38 | Minor | **Closed** (section 3). The CI-table remainder is under SQR-40 |
| SQR-39 | Info | **Done on #1100's head `ee6f2613`:** ADR-023 lines 669 and 670 now give the final name `20261222120000_customer_master_details` and the re-stamp from the draft at `fdf13f0f`. It closes when #1100 merges |

## 7. What is needed before merge

1. **Run 51103607991 fully green on `3ef90938`.** Stages 1 to 10 are already green (CI row above). Still to come: Stage 11 (integration and the migration test, which reads the folder by its new name), changed-code coverage at or above 80 %, Stage 11b, and all five E2E shards. "CI feedback time" is the accepted non-required red (DL-762 (b)). If the run is red, or the head changes, the new head needs a new delta read. If another migration reaches `master` first, re-stamp again (DL-746 (3)).
2. **#1100 (ADR-023) merged first.** It is open and ready (not draft) at `ee6f2613`.
3. **SQR-40 and SQR-41:** body edits. They are Minor, but the Dev Record is DL-941 (5)'s merge condition, so make them in the same edit that adds the green run.

## Issues for other roles

- **developer:** SQR-40 and SQR-41 (PR body edits).
- **orchestrator:** merge only after item 1 and #1100. When the coordinator sends the delivery lead the CR-04 screen check, it must name SQR-19's Firefox pressed-state check (section 3).
- **qa-engineer or master:** SQR-42 (who proves the DL-941 check before it is sent).
- **solution-architect:** write the H1 runbook step of DL-941 (8) (b) from the decision log, including (F) (c) (SQR-41).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-6.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only:
  - `gh pr view 1101` and `gh pr view 1100`
  - `gh run list --commit 3ef90938` and `gh run view 51103607991` (in progress, jobs and steps)
  - `gh run view 51070833330` (on `4064f14f`: Stage 6 green, Stage 7 red, E2E green)
  - `gh run list --commit 8eb28e30`
  - `gh pr checks 1101`
- Open questions: none
- Risks raised: none
- Recommended next agent: developer, for the SQR-40 and SQR-41 body edits once run 51103607991 is green; then the orchestrator, for the squash after #1100
- Verdict: **APPROVE WITH COMMENTS**, on the condition that run 51103607991 goes fully green.
  - New: Minor 2 (SQR-40, SQR-41), Info 1 (SQR-42).
  - Closed: SQR-37 (Blocker), SQR-38 (Minor).
  - Open: Blocker 0, Critical 0, Major 0, Minor 4 (SQR-16, SQR-19, SQR-40, SQR-41), Info 6 (SQR-23, SQR-24, SQR-35, SQR-36, SQR-39, SQR-42). SQR-21 and SQR-27 are moved by DL-941
