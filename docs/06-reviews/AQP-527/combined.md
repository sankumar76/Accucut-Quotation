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

---

## Re-review (round 2): PR #901, `fix/AQP-527-migration-transactions-v2` @ `f2f5366c` (2026-12-02)

PR #900 was closed and its branch deleted by the delivery lead, so commit `92c2a649` is no longer on any branch. PR #901 is one commit on `e4d7e6dd`. I reviewed the diff from `6059d90d` to `f2f5366c` (7 files).

**Verdict round 2: APPROVE WITH COMMENTS** (Blocker 0 · Critical 0 · Major 0 · Minor 1 · Info 4 open: QLT-10, QLT-12, QLT-14, QLT-15). Nothing blocks the merge under CLAUDE.md section 9 (2). The Windows package run is green too.

### Checks (read only)

| Check | Source | Result |
|-------|--------|--------|
| CI "Stages 1 to 11b" | run 46782576647, job 143124267241 | **success**. Stage 2 Gitleaks passed. Lint, type-check, unit (576 files, 12620 tests), dependency audit, licences, build, the migrations and drift check, integration (755 files, 18523 tests) and both coverage gates all passed. The log shows `migration-transactions.test.ts` (59), `prisma-deploy-transaction.test.ts` (2, including the 25P02 assertion) and `windows-deploy-files.test.ts` (73) passing |
| Windows package (Pester, real install) | run 46782576642 | success. Pester 639 passed, 0 failed, 0 skipped (elevated runner). This includes every deploy-lock case: the killed child, the grandchild still holding the lock after the run is killed, the ACL limited to Administrators and SYSTEM, the symbolic-link refusal (it ran, not skipped), the folder refusal, and the install, update and restore order cases. The real install, the update to -u2 and `ci/assert-install.ps1` passed (no lock file left in the root) |
| Frozen hashes | recomputed SHA-256 (CRLF→LF) of all 31 files, compared with the 31 `FROZEN_HASHES` entries | identical |
| `prisma/migrations` | `git diff --stat origin/master...HEAD -- prisma/` | empty |
| Trust block | SHA-256 of the block in update, install, restore, backup and clear-copies | all 5 = `70bcd910…c710f9`, the same as master |

### Previous findings

| ID | Prior | Status | Note |
|----|-------|--------|------|
| QLT-01 | Blocker | **Fixed** | Names (`FROZEN_NAMES`, 31) and hashes (`FROZEN_HASHES`, keyed by 14-digit timestamp) are now separate. A new test requires the hash keys to equal the names' timestamps exactly, so the 31 timestamps must be unique and every name has exactly one hash. "Never edited" is still enforced for all 31, and "nothing deleted or renamed" still holds. Stage 2 is green |
| QLT-02 | Major | **Fixed** | The handle is now `'None, Inheritable'`. Every program started during a locked run is started with `Process.Start` and `UseShellExecute = $false` (.NET Framework then calls `CreateProcess` with `bInheritHandles = TRUE`): `Invoke-AccucutNative` (node, sc.exe, winsw `install`, `cmd /c rd`), the backup pipe (pg_dump, age), the restore pipe, `cmd rd` in the scripts, and the trusted child `powershell.exe` (release backup). Services start through `Start-Service` (the service manager) and the first backup through `Start-ScheduledTask` (Task Scheduler), so neither inherits. There is no `Start-Process`, browser or other long-lived child. The new Pester case (child holds the lock, grandchild started with `UseShellExecute=false`, child killed, lock still held until the grandchild exits) proves the mechanism. **Node → schema engine:** libuv also starts children with handle inheritance on, but this is not tested. Accepted as a rehearsal item, because node itself keeps the lock while it lives, Prisma's advisory lock still serialises migrations, and the README's new step 0 checks the advisory lock |
| QLT-03 | Minor | Fixed | README 382 now gives the right reason (the file's own access list) |
| QLT-04 | Minor | Fixed | Administrators and SYSTEM only. The static test asserts no `GetCurrent()`, and the Pester case checks the exact entries, that none is inherited and that none is a deny entry |
| QLT-05 | Minor | Fixed, with a gap (QLT-13) | Step 0 added. Starting the services and Way B now come after it |
| QLT-06 | Minor | Fixed | The tag is taken from the log line "updating <old> -> <new>" (exists: `update.ps1:766`) and from `release.json`. The README warns against picking by elimination |
| QLT-07 | Minor | Fixed | `CHECKPOINT_DISABLE` and `PRISMA_HIDE_UPDATE_MESSAGE` are set and removed, and so is `Remove-Variable line` |
| QLT-08 | Minor | Fixed | Both variables are reset per test. The drop runs in `try` and the folder removal in `finally`. `scratch()` and `projectDirectory()` give a clear set-up error |
| QLT-09 | Minor | Fixed | T2 pins "current transaction is aborted, commands ignored until end of transaction block" and asserts that `probe_missing` is absent. It passed in CI. The README states the same text |
| QLT-10 | Info | Not fixed, accepted | `PREPARE TRANSACTION` and a committing `DO`/`CALL` in a marked file: unlikely in a migration |
| QLT-11 | Info | Fixed | A folder, or a link of either kind, named `deploy.lock` is refused with "is a link or a folder" (Pester case for a folder) |
| QLT-12 | Info | Not fixed, accepted | backup and clear-copies take no lock. Follow-up after G8 |

### New findings (round 2)

| ID | Severity | File:line | Issue | Why | Fix |
|----|----------|-----------|-------|-----|-----|
| QLT-13 | Minor | `deploy/windows/README.md` (step 0, "First, make sure nothing of the update is still running") | `Get-Process node, schema-engine-windows \| Where-Object { $_.Path -like 'C:\Accucut\releases\*' }` never finds the migration's **node**. `Invoke-AccucutMigration` runs the installed node from `install-state.json` (`update.ps1:772-775`, normally `C:\Program Files\nodejs\node.exe`), so its `Path` is not under `releases`. Only the schema-engine part of the check works. | An orphaned node from a closed window (which still holds the deploy lock) is missed by the process check. The psql advisory-lock check and the engine check still catch a migration that is actually running, so this is a gap in a backstop only. | Match on the command line: `Get-CimInstance Win32_Process -Filter "Name = 'node.exe' OR Name = 'schema-engine-windows.exe'" \| Where-Object { $_.CommandLine -like '*\Accucut\releases\*' }` must print nothing. Can go in this PR or the hardening window |
| QLT-13 follow-up | — | PR #903 @ `914bebd0` | **Fixed** (2026-12-02). Step 0 now uses `Get-CimInstance Win32_Process` and matches `CommandLine`/`ExecutablePath` against `*\releases\*\migrate\*`. That matches the installed node running `…\releases\<tag>\migrate\node_modules\prisma\build\index.js` and `ensure-seed-version.mjs`, and the engine under `…\migrate\node_modules\@prisma\engines`. It does not match the services' `server.js` or `main.mjs`, and it only reads. Review: https://github.com/sankumar76/Accucut-Quotation/pull/903#pullrequestreview-6143409103 | — |
| QLT-14 | Info | `deploy/windows/tests/DeployLock.TestSupport.ps1:34-37`, `AccucutOps.Tests.ps1` (killed-child case) | `Test-DeployLockFree` now counts `UnauthorizedAccessException` as "held". On a non-elevated local run, the "held" assertions and the killed-child refusal are satisfied by access denied rather than a sharing violation. | On the elevated CI runner the assertions are the real ones, so this affects local runs only. | None needed. Optionally say in the helper that only an elevated run tests the sharing violation |
| QLT-15 | Info | `AccucutOps.psm1` `Enter-AccucutDeployLock` (comment) | Design constraint now in force: any program started while the lock is held, and that outlives the run, would keep the lock for as long as it lives. Today there is none, and the comment says services go through the service manager. | A future `Start-Process` of a long-lived helper (a browser, a tail window) during a locked run would freeze every later deploy. | Optional: a static test asserting no `Start-Process` in install, update, restore or the module |

## Issues for other roles

- **solution-architect** (docs PR #899): the note's T4 row says the root lets no one else create or open the file. That premise is wrong after install (QLT-03). The note should record the developer's protected-ACL deviation as the design.
- **orchestrator / delivery lead:** QLT-01 needs a baseline decision (or a branch-rewrite authorisation) from the delivery lead. Until then, Stage 2 fails on every PR, including #899.
