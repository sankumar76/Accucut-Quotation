# Install rehearsal: step sheet for the delivery lead (first B, then P)

> **THIS IS A DRY RUN ON A PREP PACKAGE. P IS NOT THE RELEASE PACKAGE.** `master` is `bb719000`; #962, #966 and #937 (and maybe #956 and the DEF-174 slices) still merge before G8. Nothing you do tonight counts as "release package rehearsed"; that session runs once more, on the release zip, after the last merge (master's DL-577). Tonight's job is to find install and update problems early.
>
> **Rehearsal machine, not the real server.** Use **invented data only**: "Test Admin", "Test Lead", "Test Engineer" with made-up addresses ending `@example.test`, the customer "Test Customer 1", and the folders `D:\RFQ\TEST-1` and `\\fileserver\rfq\TEST-1`. Never type a real customer, rate, person or password into anything you send back. The repository is public.

Written by QA on 6 Dec 2026 from test plan section 14.10 and 14.9 (master confirmed the rows in DL-577). Where this sheet says "README", it means `deploy/windows/README.md` in the package you unpack; where it says "QA", send QA the lines it asks for.

**How long.** About half a day for Parts A to D, one more hour for Part E, up to an hour for the optional steps.

**Keep the PC quiet** (no builds or test runs) while you do Parts B and C: the timing steps need it.

**Two packages.** "B" is the version from just before the folder-path change (DEF-173). "P" is today's version, with the change. You install **B first**, then update to **P**. Reason: a fresh install applies every database change at once, so only an update from B shows the update applying the new one.

| | B (install this first) | P (update to this) |
|---|---|---|
| Built from | `master` `4921cea0` | `master` `bb719000` |
| GitHub Actions run (workflow "Windows package") | **47569690493** | **47597108039** |
| Artifact to download | `accucut-windows-package` (expires 19 Dec) | `accucut-windows-package` (expires 20 Dec) |
| File inside the artifact | `accucut-0.1.0-4921cea-win-x64.zip` (103,399,093 bytes) | `accucut-0.1.0-bb71900-win-x64.zip` (103,405,102 bytes) |
| SHA-256 of that zip | `2e9691506d5d003bbf641c5cfcaab0af899b154d0a70309f7390d52e67c6631d` | `f48bd29d87dd3e20397e17c33544ee97ddc072ebe14fdb74338332dc575f9ea2` |

Steps marked **(OPTIONAL)** can be skipped; say so in your notes. Every other step is part of the rehearsal.

---

## Part A. Get ready

**1. Download both packages.**
- Do: in a browser open `https://github.com/sankumar76/Accucut-Quotation/actions/runs/47569690493` (B) and then `.../runs/47597108039` (P). Scroll to **Artifacts** at the bottom, click `accucut-windows-package` on each, and save the two downloads in two separate new folders named `B` and `P`. Unzip each download (Extract All) into its own folder. Each has a `dist` folder holding the package zip and a `.sha256` file.
- Pass: you have two package zips with the names in the table above.

**2. Check that the files are the right ones.**
- Do: in Windows PowerShell run, once for each zip: `(Get-FileHash -LiteralPath "<path to the zip>" -Algorithm SHA256).Hash.ToLower()`
- Pass: the answer is exactly the SHA-256 in the table for that zip (B starts `2e969150`, P starts `f48bd29d`). If it differs, stop and tell QA.
- Keep: **B's zip and its hash on this PC until 19 Dec** (QA may ask you to repeat or to run step 41).

**3. Unblock both zips.**
- Do: right-click each zip, choose **Properties**, tick **Unblock** if it is there, click OK.
- Pass: done (the README asks for this so Windows does not refuse the scripts).

**4. Make what you need.**
- A throw-away **backup key pair** (with `age-keygen`): the public key (starts `age1`) is typed during the install; the private key (starts `AGE-SECRET-`) is pasted at the restore steps. **Keep the private key off this PC** (for example on a USB stick), never in a file QA sees. If you do not have `age-keygen`, ask QA.
- A Windows account of your own that is in the Administrators group (not a shared account).
- A second, ordinary (not administrator) Windows account with an invented name, for steps 11 and 12; delete it at the end.
- Node 22 and PostgreSQL 17, installed natively on this PC (**not** the Docker set-up). If Docker Desktop's PostgreSQL holds port 5432, stop it first.
- Optional, for step 18: a test mailbox you control.
- Pass: you can list each of the above. Write down anything the PC forced you to do differently from the README (QA needs that list).

---

## Part B. Install B and check it (README "Install"; test plan 14.9 rows P2 to P12)

**5. Check which PostgreSQL will be used (P2).**
- Do: in PowerShell as administrator: `Get-NetTCPConnection -LocalPort 5432 -State Listen | ForEach-Object { Get-Process -Id $_.OwningProcess }` (use your port if you chose another).
- Pass: the answer is `postgres` (the PostgreSQL 17 you installed), not Docker.

**6. (OPTIONAL, this PC only, only before the real install) A root folder that someone else owns (P3a).**
- Do: sign in as the ordinary account of step 4, make a folder `C:\Accucut`. Then, as administrator, run the install command of step 7. Then remove the folder (sign the ordinary user out first) or use `-Root C:\Accucut2` (then read every `C:\Accucut` below as `C:\Accucut2`).
- Pass: the install **stops** with a message that `'C:\Accucut' already exists` and **"Nothing was changed."**, with a non-zero exit code, and no service, database or settings file was made. **Never do this on a machine with a real install.**

**7. Install B (P4).**
- Do: (a) unpack **B's** zip into an administrators-only folder such as `C:\Program Files\accucut-pkg` (right-click, Extract All). (b) Open **Windows PowerShell as administrator**. (c) Run:
  `cd "C:\Program Files\accucut-pkg"` then `.\install.ps1 -ZipPath "<path to B's zip>" -Sha256 <B's SHA-256 from the table>`. No other switches. (d) Answer the questions: the address people will type (for the rehearsal `http://127.0.0.1:3000` or the address the README asks for), the first Admin's e-mail (invented, `@example.test`) and a first password (invented; do not write it anywhere QA sees), **the backup public key** (the `age1...` line), the PostgreSQL administrator password, and leave the mail settings empty (**e-mail stays off**). Time the install.
- Pass: it ends with **Done**. Opening `http://127.0.0.1:3000/api/health` shows `{"status":"ok"}`; the sign-in page loads; `Get-Service AccucutApp, AccucutWorker, postgresql-x64-17` shows all three **Running**; the scheduled task "Accucut weekly backup" has run once with result 0 (the install runs the first backup itself). Send QA the clock time and the last ten lines of the output with every name and path removed.

**8. First sign-in, and the test people.**
- Do: sign in as the first Admin; you are asked to choose a new password (invented). Open **Users** and **Add user**: "Test Lead" (role Lead) and "Test Engineer" (role Engineer), invented `@example.test` addresses, temporary passwords you invent. Open the customers list and **Add customer**: "Test Customer 1".
- Pass: all three sign-ins work later; you can see the customer in the list.

**9. Export after the install (P4a; needs a calculated estimate).**
- Do: sign in as Test Lead, open one calculated estimate (README at-install row 10 says the rates and materials must be entered first; enter a few invented ones if you have none), press **Download .xlsx**.
- Pass: the file downloads, opens in Excel, and its total matches the page. If the page says "We could not build the file", check that `C:\Accucut\current\app\.next\export-worker.mjs` exists before anything else and tell QA. If you cannot enter rates tonight, say so: skip this step and step 10's timing.

**10. (OPTIONAL) A 50-part export timing (P10, README at-install row 7).**
- Do: only with the PC quiet: an estimate of 50 parts and 50 pictures (invented), time **Download Excel** from the click to the file.
- Pass: within 10 seconds. Write down the figure. **On this prep package the figure is for information only** (it is repeated on the release package if master asks).

**11. The deploy lock is closed to ordinary users (P4b (a)).**
- Do: sign in as the **ordinary** account of step 4 and try to open `C:\Accucut\deploy.lock` (for example `[IO.File]::Open('C:\Accucut\deploy.lock','OpenOrCreate')` in PowerShell). If you can, also try as the `AccucutApp` service account (for example with `runas` or a one-off scheduled task under it); if not practical, write "not run".
- Pass: **access denied** for each. Send QA the exact error text.

**12. E-mail is off (P5) and the emergency Admin command (P8).**
- Do: (a) the five checks of README at-install row 6, in PowerShell as administrator: the `.env` has no `FEATURE_EMAIL=on` line; the machine variable and the service files hold nothing; after `Restart-Service AccucutWorker, AccucutApp` and a minute's wait, the newest `C:\Accucut\logs\AccucutWorker.*.out.log` holds `mail jobs are off: FEATURE_EMAIL is not on, so outbox-send is not scheduled`; the sign-in page says "Forgot your password? Ask the Admin to reset it." and has no link; `/forgot-password` shows the explanation and no form. (b) The emergency command (README "If the Admin forgets their password"): the four lines in an **administrator** window, type `RESET` and a temporary password twice at the hidden prompt; then sign in as Test Admin with the old password (refused), then the temporary one (you must choose a new password); then try the same lines from a **non-administrator** window.
- Pass: (a) all five. (b) one reset works; the non-administrator attempt **never starts** (access denied; no `RESET` prompt; the password and sessions unchanged). **Never write the temporary password anywhere.**

**13. A forgotten password with e-mail off (P9).**
- Do: as Test Admin open **Users**, **Reset password** for "Test Engineer", set a temporary password; sign in as Test Engineer in a private window.
- Pass: you are taken to "Set a new password", you set one and reach the portal; the old password no longer works.

**14. Two restores from the README alone (P6; first run of P12 if the Admin is there).**
- Do: take a backup first if there is none newer than the install (start the scheduled task "Accucut weekly backup", or the README's command). Then, as administrator: `cd C:\Accucut\current` and `.\restore.ps1`. Pick the newest weekly copy, type its date, paste the private key at the secure prompt (nothing shows). Read each message. When it ends, run the restore **a second time** straight away.
- Pass: each run ends with **"Restore finished"**; no "permission denied to terminate process" and no "restore-failed" in `C:\Accucut\logs\restore.log` or the Application events (source `Accucut`, 1100 means done); the first line of `restore.log` ends "Run by <machine><account>." Send QA the clock times and these lines with the account name removed.

**15. One clear (P7).**
- Do: as 14.8 step 5: the clear from the same administrator window.
- Pass: as 14.8 (the clear ends cleanly; the portal still answers `/api/health`).

**16. The rest of the at-install list (P11).**
- Do: go through README at-install rows 2, 3, 4 (only if IIS can be enabled on this PC) and 8. Mark each: **done on the rehearsal machine**, **differs on the server**, or **not applicable**. Row 2 is the three-line "where will the migrations go" check: run it now; it must say host `127.0.0.1`, your port, database `accucut`.
- Pass: the list is filled in and the differing steps (from step 4) are written down.

**17. (OPTIONAL) Windows account of the Admin, and Run B of the restore (P3, P12).**
- Do: the named Admin account in Administrators signs in, opens an administrator PowerShell and `cd C:\Accucut\current` without error; the Admin repeats step 14 alone from the README while you watch and do not help.
- Pass: no error at `cd`; the restore finishes from the README alone.

**18. (OPTIONAL, needs a mailbox you control) The mail check (P9a, MAIL-1 to MAIL-4).**
- Do: only after steps 12 and 13. Type the SMTP values in `C:\Accucut\config\.env` on the PC (never in Settings, never in any file QA sees), restart both services, save the sender name and address in Settings, press **Send test e-mail** (it goes to the Admin's own address), then switch `FEATURE_EMAIL=on`, restart both, write down the time, and send one assignment e-mail and one password-reset e-mail.
- Pass: the test message is in the inbox (not junk) from "Accucut RFQ Portal"; both later e-mails arrive; the worker log shows its three "scheduled" lines. **Switch e-mail off again before Part C** (`FEATURE_EMAIL=off`, restart both) so that step 28 sees it off.

---

## Part C. Update B to P (the DEF-173 migration)

**19. Before the update: three readings on B (U0).**
- Do: (a) as Test Lead (or Test Admin) open **Assign task** and assign **one task to Test Engineer with the folder `\\fileserver\rfq\TEST-0`** (customer "Test Customer 1", a future deadline). (b) In PowerShell as administrator open `psql` as the `postgres` role on the `accucut` database (type the `postgres` password at the prompt; never write it down) and run: `SELECT conname FROM pg_constraint WHERE conrelid = 'tasks'::regclass AND conname LIKE 'ck_tasks_folder_path%' ORDER BY 1;` and `SELECT migration_name FROM _prisma_migrations ORDER BY started_at DESC LIMIT 1;` (c) The three README lines "Before you run it: check where the migrations will go". (d) Count the files in `C:\Accucut\backups`. **Close `psql`** (the restore and update refuse to run while it is connected as `postgres`).
- Pass: (a) the task is assigned. (b) the constraints are `ck_tasks_folder_path_is_unc` and `ck_tasks_folder_path_length`, and the last migration is `20261123160000_estimate_quoted_ignored`. (c) host `127.0.0.1`, your port, database `accucut`.

**20. Update to P (U1; this is P4b (b) and P4c (2) with a real migration).**
- Do: note the clock time. In an administrator PowerShell: `cd C:\Accucut\current` then `.\update.ps1 "<path to P's zip>" -Sha256 f48bd29d87dd3e20397e17c33544ee97ddc072ebe14fdb74338332dc575f9ea2` (no `-NoBackup`). Time it. **At the same time, in a second administrator window, do step 21.**
- Pass: the log shows, in order: the zip's SHA-256 matches; a **release backup** is taken (a new `...-release.age`); the services stop; **one migration is applied: `20261204100000_task_folder_path_free_text`**; the `current` folder switches to the release `0.1.0-bb71900`; both services start; `/api/health` answers; it ends with its "done" lines and exit code 0. `C:\Accucut\deploy.lock` is gone afterwards. Only the new and the previous release are left in `C:\Accucut\releases`. Send QA the clock times and the log lines with names and paths removed.

**21. While step 20 runs: a second install, update or restore is refused (U2; P4b (c)).**
- Do: in a second administrator window, run `.\restore.ps1` (or another `install.ps1` or `update.ps1`) while step 20 is still working.
- Pass: it **stops** with "Another install, update or restore is running. Wait for it to finish. Nothing was changed." and a non-zero exit code; step 20 carries on unharmed.

**22. Read the interrupted-update section and try the refusal (U3).**
- Do: (a) read the README section **"If an update stopped during the migrations (P3009)"** from the README alone, command by command, **running none of the destructive commands**. Say: is every command there, are the placeholders clearly placeholders, could someone who is not a developer follow it? (b) Run `.\update.ps1 "<path to P's zip>" -Sha256 <P's hash>` **once more**.
- Pass: (a) your answer is written down. (b) it stops with **"Release 0.1.0-bb71900 is already the running release. Nothing was changed."**, non-zero exit code, `deploy.lock` gone afterwards (one more `-release.age` appears: that is expected). This corrects an error in the earlier plan, which said the repeat would run normally.

**23. The migration, read from the database (U4).**
- Do: `psql` as `postgres` again: the two queries of step 19 (b), then `SELECT migration_name, applied_steps_count, finished_at IS NOT NULL AS finished FROM _prisma_migrations WHERE migration_name LIKE '%task_folder_path%';`. Close `psql`.
- Pass: the constraints are now `ck_tasks_folder_path_length` and **`ck_tasks_folder_path_text`**; `ck_tasks_folder_path_is_unc` is gone; the new migration shows 1 applied step and `finished` true; the last migration is `20261204100000_task_folder_path_free_text`.

**24. Both services and the worker's lines (U5).**
- Do: `Get-Service AccucutApp, AccucutWorker, postgresql-x64-17`; open `/api/health`; `Restart-Service AccucutWorker, AccucutApp`, wait a minute; read the newest `C:\Accucut\logs\AccucutWorker.*.out.log` for `mail jobs are off: FEATURE_EMAIL is not on, so outbox-send is not scheduled`; list the newest `AccucutApp.*.err.log` and `AccucutWorker.*.err.log` and look for lines newer than step 20.
- Pass: three services Running; health `{"status":"ok"}` (not 503); the mail-off line is there; **no new line in either `.err.log`** after the update (copy any you find, names removed).

**25. (OPTIONAL) The lock-handle check (U3 (2b)).**
- Do: only if you have time and a calm moment. Go back on purpose: `.\update.ps1 "<path to B's zip>" -Sha256 <B's hash>`. While it runs, **close the PowerShell window** and, from another window, watch `C:\Accucut\deploy.lock`; try a second `update.ps1` from a new window. Do not kill any process. When it is over, run the P update of step 20 again so the install **ends on P**. If no step lasts long enough to close the window inside it, write "not testable on the day" (QA tells the architect).
- Pass: the lock file stays and a second run is refused until the `node.exe` or schema-engine process ends; then it is gone and the next update runs. The install ends on P.

---

## Part D. Check the folder paths (DEF-173)

**26. Sign in as the three test people (U6).**
- Do: sign in as Test Admin, Test Lead and Test Engineer in three browser windows or profiles.
- Pass: each reaches the portal's landing page with no error page. Test Engineer's **Open** queue still holds the task from step 19.

**27. Assign two tasks as Test Lead (U7).**
- Do: **Assign task** twice, both to Test Engineer, customer "Test Customer 1", a future deadline: first with the folder **`D:\RFQ\TEST-1`**, then with **`\\fileserver\rfq\TEST-1`**.
- Pass: both are accepted. The success notice for the **drive path** shows the path as plain text with **Copy path**, **no link**, and no sentence about blocked links. The notice for the **network path** shows it as a **link** with Copy path and the sentence "Your browser may block links to network folders. If nothing opens, choose Copy path and paste it into File Explorer."

**28. Two inputs the form must refuse (U7a).**
- Do: try the folder `javascript:alert(1)`, then `https://user:secret@example.test/x`. (Invented; do not use a real address.)
- Pass: nothing is saved. First: "Enter the folder path or link. Use a network path, a drive path or a web address." Second: "Remove the user name and password from the link. The folder is shown to everyone on the task and sent in e-mails."

**29. (OPTIONAL) A web address (U7b).**
- Do: assign one more task with the folder `https://example.test/rfq`.
- Pass: it is accepted; on Test Engineer's card (step 30) it shows as text with Copy path and the "This is not a link..." sentence, **no live link**.

**30. Read them as the Engineer (U8).**
- Do: as Test Engineer open each task's estimate page (the **Task folder** card) and the task queue.
- Pass: the **drive path** shows as text, a **Copy path** button, the sentence "This is not a link. Choose Copy path, then paste it into File Explorer or your browser.", and **no link**. The **network path** shows as a link with Copy path and the "Your browser may block links..." sentence. The queue shows each path as typed. **The task from step 19 (`\\fileserver\rfq\TEST-0`) reads the same as the new network path: same path, same link, still in the Open queue** (this proves the database change kept the old row).

**31. Copy path works (U9).**
- Do: press **Copy path** on each task (as Test Engineer), then paste into Notepad. Note the address you used in the browser.
- Pass: the page says "Path copied to the clipboard." and Notepad holds exactly `D:\RFQ\TEST-1`, then exactly `\\fileserver\rfq\TEST-1`. (Opened by a plain-http address that is not `127.0.0.1`/`localhost`, the browser may refuse the copy and the page says "The path could not be copied. Select it and copy it yourself.": that is the page's fallback, not a fail; write down the address you used.)

**32. "Open folder" appears only for the network path (U10).**
- Do: as Test Lead open the estimate page of each task (the head of the page).
- Pass: the **network-path** task has an **Open folder** link and Copy path; the **drive-path** task has Copy path and the "This is not a link..." sentence and **no Open folder**. (By design the Engineer's card has no control named "Open folder": it shows the network path itself as the link.)

---

## Part E. One backup and one restore, and the rollback note

**33. Take a backup (U11 (a)).**
- Do: start the scheduled task "Accucut weekly backup" (or the README's command), as administrator.
- Pass: a new `...-weekly.age` and its `.manifest.json` appear in `C:\Accucut\backups`; Application event 1000 (source `Accucut`) is written.

**34. Restore it once (U11 (b); P6).**
- Do: `cd C:\Accucut\current`, `.\restore.ps1`, choose the copy of step 33, type its date, paste the private key at the secure prompt.
- Pass: it ends **"Restore finished"**; no "permission denied to terminate process" and no "restore-failed"; the portal answers; **all three folder tasks (steps 19 and 27, plus step 29's if you did it) are there with their folders exactly as typed**; the constraint is still `ck_tasks_folder_path_text`; you can sign in. The first line of `restore.log` ends "Run by <machine><account>."

**35. Read the rollback note (U12).**
- Do: open the top of `prisma\migrations\20261204100000_task_folder_path_free_text\migration.sql` in the package folder `C:\Accucut\releases\0.1.0-bb71900\migrate` and read the paragraph that begins "Rollback". Run nothing.
- Pass: you say whether it reads clearly. (It says rolling back the release means restoring the backup taken before the update, and that the previous release also runs against the new database.)

---

## Part F. Optional extras (the very last things you do)

**36. (OPTIONAL) The old backup, restored forward (U13; P6 with real packages).** The most informative optional step. Run it **last** and **only on this rehearsal machine**.
- Do: `.\restore.ps1`, and from the list choose **the `release` copy that step 20's update took** (its time is just before the clock time you wrote down at step 20; it is the schema of B, before the DEF-173 change). Type its date, paste the key.
- What should happen (QA set this in advance from the README and `restore.ps1`): it is an **older** copy, which the README says "is brought up to date as part of the restore", so it is **not** refused with "made by a newer release". You see `Checks passed...`; a safety copy is made; the log says the migrations are run on the restored database "so that it matches this release"; then **"Restore finished: the portal runs on the copy of <date> UTC ... The portal as it was before is kept as the safety copy ..."**; event 1100; health 200.
- Pass: **the step-19 task is there; the tasks you made in steps 27 and 29 are not** (they were made after that copy; the README says everything entered after the copy is lost); the last migration is again `20261204100000_task_folder_path_free_text` and the constraint `ck_tasks_folder_path_text`; sign-in works; no left-over database named `accucut_new_...`, `accucut_old_...` or `accucut_failed_...`. A refusal, a restore with the migration not applied, a missing step-19 task or a left-over database is a **defect**: tell QA at once. If it fails and says the portal "is running on the old database", the install is still on P with its data from before this step.

**37. (OPTIONAL) The restore test of the scripts (P13).** Only if QA asked for it and you have the checkout of the frozen head on this PC (Pester 5): QA gives you the exact command (it replaces the rehearsal database after a safety copy, which is why it runs last).

---

## Part G. Finish and send QA the record

**38. Leave the PC in the state QA expects.**
- The running release is **P** (`0.1.0-bb71900`) and the database is at migration `20261204100000_task_folder_path_free_text`; e-mail is **off**; the previous release folder `0.1.0-4921cea` (B) stays. **Do not uninstall anything**: the release-package session later updates this same install.
- Delete: any values file or key file you made, the ordinary Windows account of step 4, and the throw-away private key from any place on this PC.
- Keep: **B's zip and its hash until 19 Dec.**

**39. Send QA, per step number:** PASS, FAIL, "not run" or "not testable"; the clock times; and the output lines asked for above, with **every name, personal path, key and password removed**. Also send: the list of steps the PC forced to differ (step 4), and any message you did not expect. A FAIL goes to QA the same day. QA grades each failure by its outcome; a Sev-1 or Sev-2 is a stop for G8 under DL-547.

**What happens next (not for tonight).** After the last merge before G8, QA lists the exact rows and master confirms them; you then update this install to the **release package** (same SHA-256 QA gives you) and repeat the checks that matter (services, worker lines, sign-in, the two paths, backup and restore). DEF-173's migration is already applied by tonight's update, so that update reads "no migration pending" unless the release package brings one.
