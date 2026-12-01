# Review Report — AQP-527 (DEF-163) — Combined security and quality (critical story, CLAUDE.md section 9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security and quality review) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-527-migration-transactions` (PR #900) |
| Commit reviewed | `6059d90dd16bcab36871b080a775a97b983cc908` (base `e4d7e6dd`) |
| Spec | `docs/04-architecture/migration-transactions-note.md` v0.1, sections 1 to 6, tasks T1 to T6 (docs PR #899) |
| Date | 2026-12-01 |
| **Verdict** | **REQUEST CHANGES** (1 Blocker: the required secret scan fails; 1 Major) |

## Summary

The design is sound and the code is careful. The deploy lock (an exclusive `DeleteOnClose` file) is taken after the module loads and before any change in all three scripts. It is released in `finally` on every path, and install lets it go before `rd /s /q`. The trust block is unchanged and still identical in all five scripts. The 31 frozen hashes are correct, and no file under `prisma/migrations` changed. The T1 splitter handles tagged dollar quotes, nested comments, E-strings and `$1` correctly. I accept the developer's ACL deviation and think it is better than the spec.

Two problems:

- **The PR is not mergeable.** CI stage 2 (Gitleaks, full history) fails with one finding. Because of that, stages 3 to 11 were skipped, so lint, type-check, T1, T2 and the integration and coverage gates have not run in CI.
- **The lock covers less than it seems to.** It belongs to the PowerShell process, not to the `node` and `schema-engine` processes that do the migrating. If someone closes the window, the lock is freed while `migrate deploy` may still be running.

| Severity | Count |
|----------|-------|
| Blocker | 1 |
| Critical | 0 |
| Major | 1 |
| Minor | 7 |
| Info | 3 |

## Checks Run (read only; no Pester, vitest, tsc, Docker or build was run, per the brief)

| Check | Command / source | Result |
|-------|------------------|--------|
| CI "Stages 1 to 11b" | run 46725326520, job 142921933376 | **FAILED at Stage 2: secret scan** ("leaks found: 1", 1458 commits). Stages 3 to 11b were **skipped**: lint, type-check, unit, build, migrations, integration (T1, T2) and both coverage gates did not run |
| Same scan on docs PR #899 | run 46723309910 | Also fails with "leaks found: 1". The scan reads every branch on origin, so one finding on this branch fails every open PR |
| CI E2E shards | run 46725326520 | in progress when this review was written |
| Windows package (Pester, real install) | run 46725326616 | in progress when this review was written |
| Frozen list = files on disk | node one-liner: SHA-256 of each `prisma/migrations/*/migration.sql` after CRLF→LF, diffed against the test's list | 31 = 31, **identical** |
| No migration changed | `git diff --stat origin/master...HEAD -- prisma/` | empty |
| Trust block unchanged | SHA-256 of the `# >>> ACCUCUT TRUST BLOCK v1` … `<<<` block in update, install, restore, backup and clear-copies, on the branch and on `origin/master` | all 10 = `70bcd910…c710f9` |
| Root's own files untouched by update and restore | grep for `SetAccessControl`, `Grant-Accucut*`, `Remove-AccucutTrustedTree`, `rd /s` | Update and restore delete only under `releases` and `.in` and never change an ACL. The root ACL changes only during the install (`Grant-AccucutInstallFolderAccess`, `Grant-AccucutBackupRootAccess`), and those changes do not reach the protected lock file |

## AC conformance (the note's task table)

| Task | Implemented in | Tested by | Result |
|------|----------------|-----------|--------|
| T1 frozen 31 + wrap rule | `tests/unit/migration-transactions.test.ts` | itself, with a fixture for each refusal and each accepted shape | Met (see QLT-10 for edge cases). **Not run in CI** (QLT-01) |
| T2 real CLI pins per-statement commits | `tests/integration/migrations/prisma-deploy-transaction.test.ts`, `createEmptyScratchDatabase` | itself: (i) unwrapped keeps statement 1 and the next deploy gives P3009; (ii) wrapped keeps nothing, then `resolve --rolled-back` and the fixed file deploys | Met (QLT-08, QLT-09). **Not run in CI** (QLT-01) |
| T3 wording | 6 test files, titles and comments only | existing assertions unchanged | Met |
| T4 deploy lock | `AccucutOps.psm1:142-187`, `install.ps1:1118, 1182-1188`, `update.ps1:815-835`, `restore.ps1:600-623` | Pester: free, held, leftover, killed child, twice, folder missing, ACL, link; the order in all 3 scripts; install releases before remove-root; the foreign-owned root; static test | Met as specified; gap QLT-02 |
| T5 P3009 runbook | `deploy/windows/README.md:400-460` | n/a (docs) | Met; QLT-03, 05, 06, 07 |
| T6 | rule enforced by T1 | T1 | Met |

## Findings

| ID | Severity | File:line | Issue | Why | Fix |
|----|----------|-----------|-------|-----|-----|
| QLT-01 | **Blocker** | `tests/unit/migration-transactions.test.ts:32, :52` (most likely source; confirm locally) | CI stage 2 (Gitleaks) reports 1 leak, and stages 3 to 11 are skipped. Two lines of the frozen list have the shape of Gitleaks' `generic-api-key` rule: a keyword (`…_foreign_key`, `…_password_reset_tokens`), then `', '`, then a 64-hex value with high entropy. They were added in commit `92c2a649`. | A required check is red, so the PR cannot merge, and T1, T2, lint, type-check and the coverage gates have **no CI evidence**. The scan reads every ref, so it also fails docs PR #899 and every other open PR until this is resolved. | (1) Confirm with `gitleaks git --verbose --redact --config .gitleaks.toml --baseline-path .gitleaks-baseline.json .`. (2) If it is the hash list (a false positive: SHA-256 of public files), put the hash first, `['<sha256>', '<name>']`. The rule then no longer matches, so the squash commit on master is clean. (3) `92c2a649` stays on the branch ref, so record it in `.gitleaks-baseline.json` as the README section "Secret scan and its baseline" describes, with the **delivery lead's decision** (as for AQP-27). The alternative is that the delivery lead authorises rewriting the branch. Do not add a path or rule allow-list. (4) Re-run CI and confirm stages 3 to 11 (T1 and T2 included) and stage 13 are green. |
| QLT-02 | **Major** | `AccucutOps.psm1:167` (lock) with `AccucutOps.psm1:441-465` (`Invoke-AccucutNative`) | The lock handle belongs to `powershell.exe` only. The migration runs in `node.exe` and `schema-engine-windows.exe`. They start with `CreateNoWindow` (a console of their own) and no job object, so closing the window or killing PowerShell does not stop them. Windows then closes the lock handle and deletes `deploy.lock` while `migrate deploy` may still be running. | DEF-163 itself names this case ("the window can be closed"). After it: (a) another update or restore can take the lock at once. Prisma's advisory lock 72707369 still stops a second migration (it waits 10 s, then fails), but restore's database swap and the update's backup and stop and start steps are not protected. (b) The runbook (README 413, Way B) tells IT to start the services and undo objects by hand, possibly while the orphan is still applying statements. No data is lost: there is a backup, and new files are wrapped. Recovery can become confused, though (a row marked rolled back that the orphan then finishes). | Make the handle inheritable: `[System.IO.FileShare]'None, Inheritable'`. On .NET Framework that sets `bInheritHandle`. `Process.Start` with `UseShellExecute=false`, and libuv's spawn, inherit it, so the lock lasts until node and the schema engine have exited too. Services start through the SCM and the weekly task through Task Scheduler, so no child is meant to outlive a run, but confirm that. Pester: a child PowerShell takes the lock and starts a grandchild with `Process.Start` (`UseShellExecute=false`, for example `powershell -c Start-Sleep 60`). Kill the child, then assert that the lock is **still held** until the grandchild exits. Add the README step in QLT-05. If this is not fixed in this PR, the delivery lead should decide to track it before the first post-G8 migration (section 9 (3)). |
| QLT-03 | Minor | `deploy/windows/README.md:382` | The README says no one else can hold the file because "only Administrators and SYSTEM can write" the folder. The real reason is the file's own protected ACL. AccucutApp, AccucutWorker and AccucutBackup have read access on the root, and that access reaches every file that inherits. | An operator or a later maintainer may "simplify" the ACL away. The note's T4 wording has the same wrong premise ("no one else can create or open the file"). | Rephrase: "the file is created with its own access list (Administrators and SYSTEM), so the service accounts that read the install folder cannot open it". For the architect: correct the T4 row in the note (docs PR #899). |
| QLT-04 | Minor | `AccucutOps.psm1:162` | The file's ACL also gives FullControl to the running administrator's own SID. It is not needed: an elevated administrator matches `S-1-5-32-544`, SYSTEM has its own entry, and the creating handle gets the access it requested whatever the DACL says. | A non-elevated (medium-integrity) process in that administrator's session can open a file left by a power cut, with sharing, and block every run. That is denial of service only, and it needs a foothold in an admin's session already. | Use Administrators and SYSTEM only. Update the Pester ACL case. Check it on a non-admin run (the "free", "held" and "killed" cases must still pass). Preference-level hardening. |
| QLT-05 | Minor | `deploy/windows/README.md:413, 430` | Way B (and the "start the services" advice) has no step to make sure nothing is still running. A dead client does not stop a PostgreSQL statement already running, and see QLT-02. | Step 2 ("what it left") can read a state that is still changing. | Add step 0: `Get-Process node, schema-engine-windows -ErrorAction SilentlyContinue \| Where-Object { $_.Path -like 'C:\Accucut\releases\*' }` must return nothing. In psql, `SELECT pid, state, now() - query_start FROM pg_stat_activity WHERE pid IN (SELECT pid FROM pg_locks WHERE locktype = 'advisory' AND objid = 72707369);` must return no row. Wait otherwise, and start the services only after this check. |
| QLT-06 | Minor | `deploy/windows/README.md:432` | "the new one is the folder that is not `current`": pruning runs only after a successful update, so after a failed one there are **two** folders that are not `current` (the previous release and the new one). | IT may open the wrong `migration.sql` and undo the wrong objects. | Identify it by the tag of the zip that was run (the `tag` in that folder's release info), not by elimination. |
| QLT-07 | Minor | `deploy/windows/README.md:446-452` | `$line` holds the full owner URL with its password and stays in the session; `Remove-Item Env:` clears only the variables. The hand-run CLI also lacks `CHECKPOINT_DISABLE=1` and `PRISMA_HIDE_UPDATE_MESSAGE=1`, which `Invoke-AccucutMigration` sets (`AccucutOps.psm1:1182-1188`). | The secret is left in memory in an open admin window, and Prisma's update check calls out from the server. | Add `$env:CHECKPOINT_DISABLE = '1'`, and end with `Remove-Variable line` (or "close this window"). |
| QLT-08 | Minor | `tests/integration/migrations/prisma-deploy-transaction.test.ts:110-113` | `afterEach` runs `rmSync` before `database.drop()` without try/finally. If `createEmptyScratchDatabase` fails in `beforeEach`, `database` is undefined (first test) or already dropped (second test). | A file lock on Windows (the engine still exiting) leaks a scratch database, and a set-up failure is hidden behind a `TypeError`. | Reset `database` and `project` to `undefined` per test. Drop the database in `try` and remove the folder in `finally`, and skip each when it is undefined. |
| QLT-09 | Minor | same file `:136` | (ii) asserts that the wrapped deploy failed, but not with which error. README (around line 405) tells IT people that the error "can read 'current transaction is aborted'", and the PR says this was not verified. | The runbook states behaviour that no test checks. | Assert `failed.output` against the observed text (`/probe_missing\|25P02/`, then pin whichever appears) and make the README state exactly that. |
| QLT-10 | Info | `tests/unit/migration-transactions.test.ts:69, :199-203` | `TRANSACTION_CONTROL` misses `PREPARE TRANSACTION`, which ends the block so later statements commit on their own. The marker exception accepts one `DO`/`CALL` statement whose body runs `COMMIT` (allowed outside a block from PostgreSQL 11). The check is also stricter than needed: it refuses `BEGIN TRANSACTION;`, `START TRANSACTION;`, `COMMIT WORK;` and `END;` as the wrap. That matches the spec's literal `BEGIN;`/`COMMIT;`, and the message is clear. | All of this is unlikely in a migration. No false pass was found for the realistic shapes (lowercase, CRLF, BOM, tagged dollar quotes, nested comments, E-strings, quoted identifiers, `$1`, `BEGIN ATOMIC` refused). | Optional: treat `PREPARE TRANSACTION` as control, and refuse `COMMIT`/`ROLLBACK` inside the one statement of a marked file. |
| QLT-11 | Info | `AccucutOps.psm1:157` | The link check uses `File.Exists`, which is false for a directory or a junction named `deploy.lock`. The open then fails as "could not be opened: Access … denied". It fails closed, and only the message differs. Hard links are not reparse points, but only administrators can create entries in the root. | Wording only. | Optional: read `GetAttributes` for any existing entry (file or folder) and refuse a reparse point or a directory with the "is a link" message. |
| QLT-12 | Info | `backup.ps1`, `clear-copies.ps1` (unchanged) | These two do not take the lock (the spec's T4 names only install, update and restore). A guided `clear-copies` or the weekly backup can overlap a restore. | This behaviour already existed and is outside T4. | Follow-up candidate after G8. |

### Positive notes (Info)

- The **HResult mapping** is right: an `IOException` from a sharing violation on .NET Framework carries `0x80070020` (-2147024864). The generic `catch` gives the "could not be opened … Nothing was changed" message. The "missing folder" case is tested.
- **Release on every path:** update and restore use `try`/`finally`. Install's failure path calls `Exit-AccucutDeployLock` **before** `Remove-AccucutInstallRoot` (and only in the "no service registered" branch that removes the root), and the outer `finally` is a no-op because `Dispose` can safely run twice. Pester asserts the order `unlock,remove-root`.
- **After a kill or a power cut:** Windows closes the handle and deletes the file (tested with `Stop-Process -Force`). A file left by a power cut is taken over by the next `OpenOrCreate` (tested). Nothing skips the lock: the update's script body calls only `Invoke-AccucutLockedUpdate` (Pester and static test), restore takes it before the first question, and install's second half takes it before `Invoke-AccucutInstall`. The first half not taking it is justified, and a squatted root is refused before the lock (the new foreign-owner case asserts no module load and no lock).

## The ACL deviation (brief item 2): ACCEPTED

- **Correct and better than the spec.** The spec assumed the root is Administrators and SYSTEM only. After `Grant-AccucutInstallFolderAccess` and `Grant-AccucutBackupRootAccess`, the root grants read access, inheritable to files, to AccucutApp, AccucutWorker and AccucutBackup. With "bypass traverse checking" (granted to everyone by default), they could open an inherited file left by a power cut with sharing and block every run. A protected DACL closes that. The install's later `Directory.SetAccessControl` on the root does not spread to the lock file, because its DACL is protected.
- **`DeleteOnClose` still works.** The handle asks for `ReadData, WriteData, Delete`. `CreateFile` grants the requested access on creation, and on a leftover file the elevated caller matches the Administrators FullControl entry.
- **A later administrator can still take a file another administrator left.** The leftover's DACL holds `BUILTIN\Administrators` FullControl, so any **elevated** administrator (the scripts refuse a non-elevated one) and SYSTEM can open it with `OpenOrCreate` and delete it on close. The explicit FileSecurity is ignored when the file already exists, which is the intended behaviour. One nit: QLT-04.
- `FileShare.Delete` is absent, as the spec requires (also checked by the static test).

## Previous Findings

n/a (round 1).

## Issues for other roles

- **solution-architect** (docs PR #899): the note's T4 row says the root lets no one else create or open the file. That premise is wrong after install (QLT-03). The note should record the developer's protected-ACL deviation as the design.
- **orchestrator / delivery lead:** QLT-01 needs a baseline decision (or a branch-rewrite authorisation) from the delivery lead. Until then, Stage 2 fails on every PR, including #899.
