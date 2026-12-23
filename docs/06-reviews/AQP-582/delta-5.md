# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 5, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the mandatory delta review at merge under DL-747 (5) and DL-746 (3), after `delta-4.md` |
| Review round | 6 (delta 5) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (still draft; G8 signed 2026-12-22, DL-939, so the CR-04 merge block is lifted) |
| Delta reviewed | `e4f8d756..fdf13f0f` on `origin/feat/AQP-582-customer-record-page`. Branch commits: `315c1ffe`, `8781c3c4`, `1d090964`, `57cb95c2`, merge `a79a1d72`, `35f59f6e`, merge `1e30bdca`, re-stamp `fdf13f0f`. `e4f8d756` is an ancestor of the head: the branch was merged, not rebased, so no reviewed commit was rewritten and no range-diff is needed (DL-747 (5) (b)) |
| Merge of `master` (DL-747 (5) (b), (d)) | Two clean merges, both with an empty `git show --remerge-diff` (no conflict, no hand resolution). `a79a1d72` brings `4ccfe42c` (#1108, the AQP-583 secret-scan baseline: CI, README and two tests; 5 files). `1e30bdca` brings `master` up to `543cb520` (G8 head). No file is changed on both sides: the PR's 97 files and `master`'s files over `92c7de1c..543cb520` do not intersect. `master` changed nothing on CR-04's critical paths (sign-in, step-up, lockout, roles, the audit writer, the customer model and queries, the Excel reader and writer, upload limits, snapshots). The master-side changes to `customer-rates-table.tsx`, `customer-reset-dialog.tsx`, `master-search-box.tsx` and `dialog.tsx` are AQP-644's spacing-class replacements (presentation only). **But the merge brings in a new source-wide guard that a 14.01 file fails: see SQR-37 (Blocker)** |
| Re-stamp (DL-746 (3), DL-747 (5) (c)) | `fdf13f0f`: `20261213100000_customer_master_details` becomes `20261222120000_customer_master_details`. `git show -M` gives a 99 % rename with one changed line, the rollback note's `DELETE FROM "_prisma_migrations"` line. No SQL statement changed. The three other references are updated: `customer-details.ts:139` (a comment), `customer-master-migration.test.ts:12, 20` and `customer-details-lib.test.ts:223, 228`. No reference to the old name is left in the tree at the head or on `origin/master`. The new name sorts after the newest migration on `origin/master` (`20261204100000_task_folder_path_free_text`; `origin/master` = `543cb520` at the time of review). The folder holds `migration.sql` only |
| Delta size | Branch-own changes: 10 files. 14.01's product code is unchanged apart from the comment in `customer-details.ts`; the rest is tests (`customers.spec.ts` +125 / -32, the sweep row) and the re-stamp |
| CI | Run **51068477667** (CI) on `fdf13f0f`, read with `gh run view` and the job log (read only, no wait). **Stages 1 to 11b: FAILED at Stage 6 (unit tests)**: 1 failed, 13,921 passed (642 files). The failure is `tests/unit/spacing-scale-classes.test.ts` > "finds none", with `src/components/features/masters/customer-phone-editor.tsx: min-h-11` (SQR-37). Stages 2 to 5 (secret scan, data-file check, lint, type-check) passed. **Stages 7 to 11b did not run**, so the build, the migrations under the new name with the drift check, integration and changed-code coverage are not proven on this head. The five E2E shards were still running when read. Nightly 51068477629 and Windows package 51068478051 were in progress. "CI feedback time" is the accepted non-required job (DL-762 (b)) |
| Spec | ux-spec 0.52, unchanged since delta 4 |
| Date | 2026-12-22 |
| **Verdict** | **REQUEST CHANGES** (1 Blocker: SQR-37, a red required check on the merge head) |

## Summary

The re-stamp is correct. It is a pure rename plus its references, the new name sorts last, and the migration's content is byte-identical apart from the rollback line, which now names the new folder. Neither merge of `master` brought a conflict, and neither changed any 14.01 file or anything on CR-04's critical paths. The five branch commits after delta 4 are test-only. They are sound, and they strengthen the checks: the waits added for DEF-213 come with probes that hold the post-Save refresh, so the race window the waits step around is still tested.

**The merge head cannot merge.** `master` gained AQP-644's source-wide spacing-scale guard (#1130, `66ac0d69`) after 14.01 branched. 14.01's removed-phone row uses `min-h-11`. That is a class of the default spacing scale, which this theme replaces (`--spacing-*: initial`), so Tailwind generates nothing for it. The guard now fails Stage 6. Every later stage was skipped, so the re-stamped migration has not yet run in CI either. DL-746 (3) requires CI green on the re-stamped name.

The fix is a one-word change with no visible effect (below). After it, the whole run must be green on the new head before merge.

| Severity | New in this delta | Open after this delta |
|---|---|---|
| Blocker | 1 (SQR-37) | 1 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 1 (SQR-38) | 3 (SQR-16 #1103, SQR-19, SQR-38) |
| Info | 1 (SQR-39) | 6 (SQR-23, SQR-24, SQR-27, SQR-35, SQR-36, SQR-39) |

## 1. Findings

### SQR-37 · Blocker — a spacing class that draws nothing fails `master`'s new guard, so the merge head's CI is red

- **Where:** `src/components/features/masters/customer-phone-editor.tsx:47` (`RemovedRow`): `className="flex min-h-11 flex-wrap …"`. It was added in `2ab1bfd6` (AQP-593..595) and is not new in this delta. Through `1e30bdca` it meets `tests/unit/spacing-scale-classes.test.ts` (AQP-644, DEF-217), which reads every file under `src/` and expects no class of the default scale.
- **Evidence:** run 51068477667, Stage 6: `AssertionError: expected [ Array(1) ] to deeply equal []`, with `+ "src/components/features/masters/customer-phone-editor.tsx: min-h-11"`. I checked the PR's other `src/` files against the guard's pattern, and this is the only hit.
- **Impact:** Stage 6 is a required check, so the PR cannot merge. The stages after it are skipped, so the build, the migration under `20261222120000` with the drift check, integration and coverage have no evidence on this head (DL-746 (3)). In the product, the class has never drawn anything, so the removed row's intended 44 px floor was never applied. The row still reaches it, because it holds a 44 px Undo button plus `py-s-2`. That is why no E2E caught it.
- **Fix (one word, no visible change):** use the token the portal already uses for this floor:

  ```tsx
  <li data-phone-row={entry.key} data-removed="" className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-s-2 rounded-md border border-dashed border-border-strong px-s-3 py-s-2">
  ```

  `--control-h: 44px` is in `globals.css:42`, and `cost-tree.tsx:65` and `build-table.tsx:51` use the same pattern.
- **Test that catches it:** the guard itself, `spacing-scale-classes.test.ts` > "finds none". It needs no new test. Run it locally (`npx vitest run tests/unit/spacing-scale-classes.test.ts`) before pushing.
- **Process note:** a source-wide guard that lands on `master` while a long-lived draft is open turns into a failure only at the merge. DL-747 (5) (d) lists the critical paths, not repository guards. The full CI run on the merge head is what catches this, and it did.

### SQR-38 · Minor — the Dev Record still names the old migration folder

- **Where:** the PR description of #1101, line 21 of its body (the AC table row "Record and migration": `prisma/migrations/20261213100000_customer_master_details`). The "Still open, before the merge" checklist still has the re-stamp item unticked, and the CI table names run 49198698940 on `e4f8d756` only.
- **Impact:** the PR body is the Dev Record (CLAUDE.md §7.1). After the squash merge, it is where an operator or a later reviewer looks up the folder name. A rollback that runs `DELETE … WHERE migration_name = '20261213100000_…'` deletes nothing and leaves the history row in place.
- **Fix:** update the row to `20261222120000_customer_master_details`, tick the re-stamp item with `fdf13f0f`, and add the green run of the final head to the CI table.

### SQR-39 · Info — ADR-023 open item 4 still names the draft folder

- **Where:** `docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md:669` on `docs/AQP-586-cr04-adr-023` (PR #1100, which must merge before #1101): "Today it is `20261213100000_customer_master_details` …".
- **Ruling:** this is expected, not a defect. Item 4 says the architect records the final name once the last re-stamp exists, and this is that point.
- **Action:** the solution-architect records `20261222120000_customer_master_details` in item 4. If the head is re-stamped again, the newer name is recorded instead.

## 2. The branch commits after delta 4 (test-only)

| Commit | Change | Correct? | Weakens a check? |
|---|---|---|---|
| `315c1ffe` | The sweep's SCR-12 row expects `Add customer` as a **link** | Yes. 14.01 made it a link to `/masters/customers/new`, and the SCR-27 rows are unchanged | No |
| `8781c3c4` | `saveAndAwaitRefresh`: wait for the post-Save RSC refresh (`GET` of the page, `rsc: 1`, not a prefetch) and two frames before Edit, typing and Back (DEF-213). The `waitForResponse` is registered **before** the press, so the race cannot be missed | Yes. The flake came from the test's steps reaching the router while the refresh was in flight | Only on its own, and the next commit removes the risk |
| `1d090964` | A probe phase in the same test **holds** the refresh at the browser. Edit, typing and Back then come while the refresh is pending, and the test asserts the dialog asks, Keep editing gives back the typed text, and both still hold after the refresh is let through, with no `?edit=1` | Yes. This is what keeps the wait honest: the window the wait avoids is still covered, so a real guard race would fail here | No. It strengthens the check |
| `57cb95c2` | The `:501` keyboard Save uses the helper and asserts a plain address. A probe phase holds the refresh, reloads while it is held, and expects the read-only page with the saved address as text and no `?edit=1` | Yes. If the address were ever written back with `?edit=1` (the SQR-29 concern), the reload would open the form and the text assertion would fail | No |
| `35f59f6e` | The route handler uses `isPostSaveRefresh` instead of a copy of it | Yes. One definition of "the refresh" | No |

On the tests themselves:

- Only the first matching request is held (`holding` is reset in the handler). Every other request falls back, and the `finally` always releases the hold.
- The `route.continue().catch(() => undefined)` swallows only the expected abandoned-request error, and it carries a comment saying why.
- If the refresh never comes, `await refreshHeld` times out, so the failure is loud.
- The routes stay installed until the test ends, in a no-op state. That is acceptable.
- The test count is unchanged, so the shards stay balanced.

## 3. Security and confidentiality

- **Admin-only:** no route, page, service or authorisation file of 14.01 changed in this delta. `master` changed nothing in roles, the route-access matrix or the proxy.
- **NFR-002 (Engineer cost visibility):** the cost-details files in `e4f8d756..fdf13f0f` (`cost-details.tsx`, `cost-tree.tsx`, `stage-panel.tsx`, `cost-working.ts`) come from `master` (AQP-567, AQP-643 and others) and are not 14.01 files. 14.01's canary customer, manifest line and role matrix are unchanged.
- **Data:** the new test data is invented (`3 Invented Road`, `Third address`, the `+99 555` numbers). No secret, and no `.env` path. The secret scan (Stage 2) passed on the head.
- **Migration:** the content is unchanged and expand-only. DL-746 (4) is not affected. The re-stamp exists precisely because the draft name was never applied to a persistent database, and that confirmation (SQR-21) stays an owner action.

## 4. Earlier findings

| ID | Severity | Status at `fdf13f0f` |
|---|---|---|
| SQR-16 | Minor | Open, agreed: tech-debt #1103 |
| SQR-19 | Minor | Open: manual Firefox check of `:active` on the action bar and on Add phone number. It is in the PR's checklist, unticked. It is due in the full review, and nothing in this delta touches it |
| SQR-21 | Info | Owner actions still unticked in the Dev Record: the `audit_log` count per set-up, the "never applied to a persistent database" confirmation, and the rollback and resync runbook entry. They are due before the merge |
| SQR-23, SQR-24 | Info | Left, agreed |
| SQR-27 | Info | The count-only query is still unticked in the Dev Record. It is due before the merge |
| SQR-35 | Info | Follow-up #1104 |
| SQR-36 | Info | Noted on #1005, per the PR body |

## 5. What is needed before merge

1. **SQR-37:** the one-word fix, pushed as a new head (a commit on the branch; no force-push).
2. **A fully green CI run on that head**, Stages 1 to 11b and all five E2E shards. This includes Stage 10 (migrations on an empty database plus the drift check, under `20261222120000`) and Stage 11 (the migration test, which reads the folder by its new name), and changed-code coverage at or above 80 %. If another migration reaches `master` first, re-stamp again (DL-746 (3)).
3. **A short delta review 6** of the fix commit, since it changes the merge head (DL-747 (5)). If the only change is that class, the review only confirms the one-line diff and the green run.
4. **The Dev Record (SQR-38) and the owner items** of `delta-4.md` section 6 (SQR-21, SQR-27), plus SQR-19 and CC4-13, as the PR checklist already lists.
5. **PR #1100 (ADR-023) merged first**, as the PR body requires, with SQR-39 recorded.

## Issues for other roles

- **developer:** SQR-37 (the fix and a push); SQR-38 (the PR body).
- **solution-architect:** SQR-39 (ADR-023 item 4 gets the final name).
- **owner of the shared migrations:** the SQR-21 and SQR-27 counts and confirmations, recorded in the Dev Record.
- **orchestrator:** do not merge `fdf13f0f`. Merge only after the green run on the fixed head, delta review 6, and #1100 merged.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-5.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `gh run list` and `gh run view 51068477667`, plus the job log of "Stages 1 to 11b" (157682989952); `gh pr view 1101` and `gh pr view 1100`
- Open questions: none
- Risks raised: none new. The process note under SQR-37 is about source-wide guards meeting long-lived drafts at merge
- Recommended next agent: developer, for SQR-37 and SQR-38; then reviewer-quality for delta review 6 once CI on the new head is green
- Verdict: **REQUEST CHANGES**. New: Blocker 1 (SQR-37), Minor 1 (SQR-38), Info 1 (SQR-39). Open: Blocker 1, Critical 0, Major 0, Minor 3 (SQR-16, SQR-19, SQR-38), Info 6 (SQR-23, SQR-24, SQR-27, SQR-35, SQR-36, SQR-39); SQR-21 is with the Dev Record
