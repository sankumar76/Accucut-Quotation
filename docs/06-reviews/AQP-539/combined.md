# Review Report — AQP-539 (DEF-173) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): input handling and a new migration are critical areas; DL-547 T5) |
| Review round | 1, then 2 (round 2 is at the end of this file) |
| Base…branch | `master...fix/AQP-539-network-folder-paths` (PR #940, GitHub #933) |
| Commit reviewed | round 1: `b2687306` (merge base `904011e9`); round 2: `b713fd8d` (merge base `18121a2f`, 0 behind) |
| Date | 2026-12-04 |
| **Verdict** | round 1: **REQUEST CHANGES**; round 2: **REQUEST CHANGES**. The code now resolves QLT-01 to QLT-06, but the run of record is red (QLT-07). |

## Summary
The security core is sound. One shared rule (`isFolderPath`) decides what is kept, in the form (`use-assign-form.ts:63`) and on the server (`task-service.ts:300`), through `checkAssign`. Assign is the only write path: the reassign body has no folder key (`schemas/tasks.ts`, `reassignTaskBodySchema`, strict) and no repository updates `folder_path`. Only a UNC path ever becomes an `href`, and that `href` is still built on the server by `folderUrlOf` from a constant `file:////` and encoded segments. Every other form is React text or text escaped by the mail layout. `javascript:`, `data:`, `vbscript:` and every other scheme are refused, and so are control, format (bidi, zero-width) and separator characters. The Excel export does not hold the folder, and a guard test holds that.

The PR is not ready to merge, for four reasons:
- **QLT-01 (Blocker):** three existing E2E tests in `tests/e2e/assign-task.spec.ts` still assert the old UNC-only rule and message. They fail at all three widths.
- **QLT-02 (Major):** the words that DL-547 (3) asked the ux-expert to name were not changed. "Everyone sees the path as a link" and "copy it yourself" are now false for most paths.
- **QLT-03 (Major):** the new database CHECK uses the locale-dependent `[[:cntrl:]]`. Its safety on rows that already exist is claimed but not tested.
- **QLT-04 (Major):** no E2E covers the new behaviour, and the CI red proof stopped at type-check, so no test ran red in CI.

| Severity | Count |
|----------|-------|
| Blocker | 1 |
| Critical | 0 |
| Major | 3 |
| Minor | 2 |
| Info | 5 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `gh pr diff 940`, `git log origin/master..b2687306` | 22 files: 13 `src/`/`prisma/`, 9 tests. Within DL-547 (3) DEF-173. The E2E spec it needed to change is missing (QLT-01). |
| Display sites | `git grep -E "folderPath\|folder_path\|folderUrl" b2687306 -- src` | Every site is listed under CHECK 2. None was missed. |
| Write paths | `git grep` of the repositories and services for `folder_path` writes; `reassignTaskBodySchema` | Assign only (`task-service.ts:298-320` → `createTask`). |
| Excel | `git grep -l exceljs src` → `src/server/export/*` only | No folder field. The guard test `folder-path-display.test.ts` "the Excel export" walks `src/server/export/`. |
| Migration guards | `tests/unit/migration-transactions.test.ts` (31 frozen by hash; new files `BEGIN;`…`COMMIT;`) | The new file is wrapped. No frozen file changed (`git diff --stat` on `prisma/migrations`: one added file). |
| Red-first run | `gh run view 47343510771` (head `c0225fc3`) | failure at **Stage 5: type-check** and at every E2E shard's **next build**. No test ran (see CHECK 7). |
| Run of record | `gh run view 47352161340` (head `b2687306`, `pull_request`, attempt 1) | **FAILED, so it is void as a run of record.** "Stages 1 to 11b" succeeded: Vitest unit 586 files and 12,873 tests passed; the full suite 766 files and 18,782 tests passed, including `folder-path-display` (28), `tasks-lib` (152), `task-folder-path-migration` (5) and `migration-transactions` (59). E2E shard 4 passed (679 passed, 20 skipped). **Shard 2 failed**: 3 failed, 19 skipped, 677 passed. The failures are `assign-task.spec.ts:227`, `:253` and `:301` at [tablet], each failing its retry too (QLT-01). Shards 1 and 3 were still running when this was written; they hold the [mobile] and [desktop] instances of the same 3 tests. |
| Stage 11b | job 145107120360 log, read by hand | `/estimates/[code]` gzip **194,057 B** (master 194,035: +22 B; **43 B under** the DL-541 ceiling of 194,100 B). `/queue` **194,256 B** (master 194,251: +5 B). The script's "limit 200,000" is not the ruled ceiling. The fix for QLT-01 to QLT-04 should add almost nothing to the client (text constants only), but it must be read again on the new run of record. |

## CHECK 1: Validation (`src/lib/tasks/folder-path.ts`)
| Case | Result | Evidence |
|---|---|---|
| UNC, drive (`C:\`, `D:/`), mapped (`Z:\`), `http`, `https`, `file`, `ftp`, `smb` accepted | PASS | `isFolderPath` :87-90 = `isUncPath ∥ isDrivePath ∥ isWebAddress`; `ADDRESS_SCHEMES` :34. `tasks-lib.test.ts` "accepts" (17 cases). |
| `javascript:`, `data:`, `vbscript:`, `blob:`, `mailto:`, `tel:`, `about:`, `ssh://` refused | PASS | `SCHEME_PREFIX` :32 needs `scheme://`, and the scheme is then allow-listed after `toLowerCase()`. `javascript://…` is caught by the allow-list. Tests at both levels (`tasks-lib`, `task-service`), plus the 422 at the route (E2E `:316-323`, see QLT-01). |
| Case (`JavaScript:`, `HTTPS://`) | PASS | Lower-cased before the allow-list. Tested. |
| Leading or trailing whitespace | PASS | `checkAssign` trims (`assign.ts:125`) on both sides. Every form is anchored with `^`, so `' javascript:'` cannot match. Tested. |
| Embedded tab or newline (`java\tscript:`), which the WHATWG parser would strip | PASS | `HIDDEN_OR_CONTROL` :24 runs first and refuses any `\p{Cc}`. Tested. |
| Encoded scheme (`%6Aavascript:`), homoglyph or full-width scheme | PASS | The scheme regex is ASCII-only, so these match no form and are refused. A refused value would never be a link anyway. |
| Control (C0, DEL, C1), bidi (U+202A–E, U+2066–9), zero-width, U+2028 and U+2029 | PASS | `[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]` covers every range DL-547 names. Tested: `\n \r \t \0 \x7F \x85 \u2028 \u202E \u200B` on each form. |
| Over 500, blank | PASS | `pathProblem` gives the too-long message first (code points). `isFolderPath` checks code points. The DB `char_length ≤ 500` stays. Boundary tested at 500 and 501 for each form. |
| Mixed slashes | PASS, with a note | A drive path takes `\` or `/`. A UNC path refuses `/` (unchanged). See QLT-I3. |
| Same check on form and server | PASS | `checkAssign`, imported by `use-assign-form.ts:6` and `task-service.ts:5`. |

## CHECK 2: Output (no typed text becomes an `href`)
| Site | Result | Evidence |
|---|---|---|
| `FolderPath` (assign success notice, queue table and cards, reassign locked field) | PASS | `folder-path.tsx`: `<a href={url}>` only when `url !== null`, otherwise a `<span>`. `url` comes from the server only. |
| Estimate workspace task card (Engineer's view) | PASS | `task-cards.tsx:48-60`: the `null` branch is text plus copy-only. The `<a href={view.folderUrl}>` holds `folderUrlOf` output (`estimate-service.ts:413`). |
| SCR-06 head | PASS | `review-head.tsx:97-105`: Open folder only when `folderUrl !== null`. |
| Queue JSON / assign JSON | PASS | `schemas/tasks.ts:66, 150, 188`: `startsWith('file:///').nullable()` on every answer that carries a link. |
| Task-assigned and task-overdue mails | PASS | `Folder:` is a paragraph escaped by `renderMail`. "Folder link:" appears only when `folderUrlOf` gives one (`task-assigned.ts:48-49`, `task-overdue.ts:51-52`). Tests assert that the only `href` in the HTML is the task link, and that `<img …>` and `"` are escaped. |
| Excel | PASS | Not exported. The guard test fails if `src/server/export/` ever mentions the folder (its comment names the formula guard that would then be needed). |
| Audit | PASS | The assign flow writes no folder into audit data (the outbox payload carries it, for the mail). |
| **The T5 test that fails if a component used the typed text as `href`** | named | `tests/unit/folder-path-display.test.ts`: "FolderPath without a link" (`expectNoLink`: no `<a`, no `href=`), plus the task card, SCR-06 head and reassign cases. `task-queue-screen.test.ts` adds `not.toContain(\`href="${folderPath}"\`)`. The mail tests pin the `href` list. |

## CHECK 3: Migration `20261204100000_task_folder_path_free_text`
| Check | Result | Evidence |
|---|---|---|
| `BEGIN;` first, `COMMIT;` last (DEF-163) | PASS | File lines 14 and 21. The new test asserts it, and the global guard `migration-transactions.test.ts` covers it too. |
| No change to applied migrations | PASS | One added file. The 31 frozen hashes are untouched. |
| Accepts everything the app rule accepts (DL-547 (3)) | PASS | The CHECK is looser than `isFolderPath`. |
| Safe on existing data, and a test that proves it | **NOT PROVEN** | QLT-03. |
| Rollback note | Works, but not as ruled | QLT-05. |

## CHECK 4: NFR-002 and fixtures
PASS. No cost data, view or role check changed. Every path, server and address is invented (`example.test`, `\\server\share`, `e2e-server`, `Invented …`). The person and customer names in `folder-path-display.test.ts` (`Brightwater Controls`, `Kiran Bose`, `Priya Nair`) are the suite's existing invented fixtures. `lead.folder-path@example.com` and `portal.example.com` are reserved domains.

## CHECK 5: Tests
The unit and integration additions are thorough (validator, form, service, schema, client parse, every display site, mails, Excel guard, DB CHECK, rollback). No `retries`, `timeout`, `waitFor` or wait was loosened (none is in the diff). Gaps: the stale E2E (QLT-01), no positive E2E (QLT-04), and no forward-migration-over-existing-rows test (QLT-03).

## CHECK 6: Scope
Within DL-547 (3) DEF-173 and T4. `prisma/schema.prisma` changes only a doc comment. The words were changed by the developer and flagged for the ux-expert rather than named by them (QLT-02). T6: the body says "Refs #933", and no closing keyword appears in the body or the commits.

## CHECK 7: Red-first proof (for master)
The CI red run (`47343510771`) failed at **type-check** and at **`next build`**, because the restored `src` lacks `isFolderPath`. No unit, integration or E2E case executed, so it shows only that the tests use the new API. That is not the T1 evidence. The local evidence (91 unit failures against master's `src`) is partly assertion-level. From the code I can confirm these new cases fail on master on their assertions, not on the import:
- `checkAssign` with `C:\…` returns `FOLDER_PATH_MESSAGE`;
- master's `FolderPath` with `url: null` renders `<a>`;
- the queue's Copy path count is 2 against 0;
- the service throws for a drive path.

The cases that fail with "isFolderPath is not a function" prove nothing. **Recommendation: show it in CI.** The fix needs a new push and a new run of record anyway (QLT-01 to QLT-04). The E2E spec does not import `isFolderPath`, so a red commit holding only the new and updated E2E cases over master's `src` compiles, and it shows assertion-level red at [mobile], [tablet] and [desktop], exactly as T1 asks. Local, unreproducible results should not stand in for that on a critical-area PR.

## Findings
| ID | Severity | File:line | Rule / AC | Issue | Impact | Suggested fix | Test that catches it |
|----|----------|-----------|-----------|-------|--------|---------------|----------------------|
| QLT-01 | **Blocker** | `tests/e2e/assign-task.spec.ts:31`, `:219-246`, `:250-274`, `:316-323` (not in the diff) | DL-547 T2; Definition of Done | The spec still pins the old rule. `PATH_MESSAGE` (:31) is the old "…starts with two backslashes…" text, used by "an empty form is refused" (:233, :242). "a path that is not a UNC path" fills `C:\not\a\network\path` (:258), which is now **valid**, so it expects 4 problems and the path message, and gets 3 and no message. The route test expects `'Enter the network folder path.'` in the 422 for `javascript:alert(1)` (:323). | **Confirmed** on run 47352161340: shard 2 has `:227`, `:253` and `:301` ✘ at [tablet], each failing its retry too; [mobile] and [desktop] are expected to fail the same way in shards 1 and 3. The run is void (T2). The PR body says E2E were not run locally. On the new head, check that these assertions are **changed, not weakened**: each test keeps its intent (an empty form names the folder; a refused path keeps what was typed and counts 4 problems; the route refuses `javascript:` with 422 and the new message). | Set `PATH_MESSAGE` to the new `FOLDER_PATH_MESSAGE` text (or import it). In :250-274, use a value that is still refused (`RFQ-123` or `javascript:alert(1)`) and rename the test. At :323, assert the new message. | The suite itself, at three widths. |
| QLT-02 | Major | `src/components/features/tasks/assign-texts.ts:76-77`; `src/components/features/estimate-workspace/task-cards-texts.ts:8`; `src/lib/tasks/assign.ts:66`; `assign-texts.ts:18` | DL-547 (3): "the ux-expert names the new words (the field hint, the error, `FOLDER_HELP_BODY`, the note, the e-mail advice), true for every accepted form, before the run of record" | `FOLDER_HELP_BODY` still says "Everyone sees the path as a link plus a Copy path button", and `FOLDER_HELP_LABEL` says "How the folder link works": both false for drive paths and URLs. The Engineer's task card now shows `NO_LINK_NOTE` "This path has no link. Select it and copy it yourself." next to a **Copy path** button for every drive or URL task (the common case now). The too-long message and the field label still say "network folder path". The hint and the error are the developer's own words, and the ux-spec has no DEF-173 entry. | Lead and Engineer are told something untrue on SCR-04 and SCR-05. A merge term is not met. | The ux-expert names the words (hint, error, too-long message, label, help label and body, the no-link note; the mail advice can stay because it appears only with a link). The developer applies them and updates the text-pinning tests (`tasks-lib`, `task-service`, `reassign-page.test.ts:49`, E2E labels). | Text-pinning unit tests plus the E2E label lookups. |
| QLT-03 | Major | `prisma/migrations/20261204100000_task_folder_path_free_text/migration.sql:19` and header :5; `tests/integration/tasks/task-folder-path-migration.test.ts` | DL-547 (3) (any replacement check accepts every app value); safety on existing data; architecture one codebase, two set-ups | **(a)** `[[:cntrl:]]` (and `[[:space:]]`) depend on the cluster's `LC_CTYPE` and provider. In the C locale they cover ASCII only; under libc they follow `iswcntrl` (glibc adds C1, U+2028 and U+2029; the Windows CRT has its own table). So the constraint means different things on the Windows install and on Railway. **(b)** The old rule (`hasIllegalCharacter`) refused only C0 and DEL, so an existing UNC row may hold a C1 character or U+2028/U+2029. Where the locale classes those as `cntrl`, `ADD CONSTRAINT` fails and `migrate deploy` stops the update. The header's "every stored path … satisfies the new check" is asserted, not proven. **(c)** The test inserts rows only **after** the migration. Unlike `task-subject-migration.test.ts`, it never applies the forward file over pre-existing rows. | The update can fail on a customer database (it rolls back cleanly thanks to `BEGIN`/`COMMIT`, but the release does not start). Behaviour also differs between the two set-ups. Low likelihood, high cost on the one path the partial rehearsal checks. | Make the check locale-independent and provably satisfied by the old data, for example `CHECK ("folder_path" ~ '[^ ]' AND "folder_path" !~ '[\x01-\x1f\x7f]')` (the code rule stays stricter). In the test: run the rollback, plant rows the way an install could hold them (trailing `\`, spaces, non-ASCII, 500 characters, and one with U+0085 that the old rule allowed), run the forward file in one message, then assert that the rows are unchanged and the CHECK exists. | The extended `task-folder-path-migration.test.ts`. |
| QLT-04 | Major | (no E2E in the diff); red run `47343510771` | DL-547 T1, T2; §9 (1) test-first | No E2E covers the new behaviour: assign with a drive path and a URL → the notice shows text and Copy path with no anchor → the Engineer's `/estimates/[code]` card and the SCR-06 head show text, with no Open folder. The red run failed at compile, so no case was red in CI (CHECK 7). | The route, real DB CHECK, nullable answer, client parse and page chain is proven only in parts. T1's three-width red and T2's "new instances at three widths" have nothing to point at. | Add one E2E spec (drive path, URL, `javascript:` refused with the new message) and show it red in CI on a commit that puts only the E2E changes over master's `src`, then green on the run of record. | That spec, at [mobile], [tablet] and [desktop]. |
| QLT-05 | Minor | migration header :9-13; PR body "Rollback" | DL-547 (3): "the PR body states the rollback effect … rolling back is a restore of the pre-update backup", and the solution-architect decides on a README line | The body and header describe a different rollback: correct each drive or URL path to a UNC path, then re-add the old CHECK. That tells an operator to rewrite what a Lead typed. It is also unnecessary: the previous release runs with the new CHECK in place (it writes only UNC) and reads non-UNC rows as plain text (`master` `review-head.tsx:97-105`, the `task-cards`, queue and reassign `null` branches, mail `folderUrl: null`). No record of the solution-architect's README decision. | An operator could alter customer data during a rollback. A DL-547 term is not visibly met. | PR body: "Rolling back the release is a restore of the pre-update backup (DL-547). The previous release also runs against this schema unchanged, showing non-UNC paths as plain text. The header SQL only re-tightens the CHECK and is optional." Put the same line in the header with the next push. Ask the solution-architect for the README decision. **Note for master:** DL-547's premise "an older release cannot read non-UNC rows" is not borne out by master's code. | — (documentation) |
| QLT-06 | Minor | `src/lib/tasks/folder-path.ts:72-80` | Architecture section 8 data handling (class Internal) | A URL with credentials (`https://user:secret@example.test/rfq`) is accepted. It is stored, shown to the Engineer and mailed in clear text. | A Lead pasting a link with an embedded password spreads it by e-mail. | Refuse when `parsed.username !== '' \|\| parsed.password !== ''`, and add a `tasks-lib` case. | `tasks-lib.test.ts` "refuses" case. |
| QLT-I1 | Info | `folder-path.ts:46` vs `:88` | — | `segmentsOf` counts UTF-16 units (`path.length`), while `isFolderPath` counts code points. A UNC path of 500 or fewer code points but more than 500 units (astral characters) is refused with the "Enter the folder path or link" message. | Edge case only. | Use `Array.from(path).length` in `segmentsOf` after G8. | — |
| QLT-I2 | Info | `folder-path.ts:77` | — | `file://` or `file:///` alone is accepted (the `scheme === 'file'` short-circuit). It is harmless text. | — | Optional: require a path after `file:///`. | — |
| QLT-I3 | Info | `folder-path.ts:19, 46-55` | Customer: "accept any folder structure" | `\\server\share/RFQ` (mixed separators) and `//server/share` are refused, although Windows accepts both. This is a scope reading, not a defect. | — | ux-expert or product-manager to confirm. | — |
| QLT-I4 | Info | `src/server/mail/templates/task-assigned.ts:19`, `task-overdue.ts:19`; `src/server/views/schemas/tasks.ts:16` | — | Stale doc comments: "The UNC path, as text"; "a path that is not a UNC path". | — | Update with the next push. | — |
| QLT-I5 | Info | `src/components/features/queues/queue-list.tsx:311` | — | The once-per-list "Your browser may block links to network folders" note shows even when no row has a link. | — | ux-expert to decide, after G8. | — |

## Hand-off notes for master's merge ruling
- Run 47352161340 is void (QLT-01). A new head needs a new run of record (T2, T5) and Stage 11b read again by hand. This head has 43 B of headroom under 194,100 B on `/estimates/[code]`.
- The orchestrator reports the developer is already updating `assign-task.spec.ts`. That fixes QLT-01 only. QLT-02 (words, ux-expert first), QLT-03 (CHECK and migration test) and QLT-04 (E2E for the new behaviour, red-first in CI) should ride in the same push, so that only one more run is needed.
- QLT-05 needs only a PR-body edit now. Its header line can ride with the push.
- Under DL-547 T5, a Major is fixed before the squash unless the delivery lead waives it.
- Re-review needed on the new head (T5): verify QLT-01 to QLT-04 and read the new diff only.

---

# Round 2: head `b713fd8d` (2026-12-04)

| Field | Value |
|-------|-------|
| Delta read | `git diff b2687306 9d7a2924` (the fix commit, 25 files). `1ef5528c` reverts red proof 2, and its tree equals `9d7a2924` (`git diff 9d7a2924 1ef5528c` is empty). The merge `b713fd8d` brings in `master` `18121a2f` (#939) only: the files it changes are exactly `904011e9..18121a2f`, and none of them is a folder, task, mail or queue file. |
| **Verdict** | **REQUEST CHANGES**. All six round-1 findings are fixed in the code, with no weakening. The run of record `47366352905` is red on `assign-task.spec.ts:227` [tablet], an axe `target-size` failure (QLT-07, Blocker). |

| Severity | Open after round 2 |
|----------|-------|
| Blocker | 1 (QLT-07) |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 3 carried (QLT-I1 to QLT-I3, listed in the PR body as after-G8) and 2 new (QLT-I6, QLT-I7) |

## Round-1 findings, re-read
| ID | Status | Evidence |
|----|--------|----------|
| QLT-01 | **Fixed, not weakened** | `assign-task.spec.ts`:<br>• `PATH_MESSAGE` is now the new text, a full-string link-name match as before.<br>• The label `Network folder path` is now `Folder path or link` throughout (a rename).<br>• `:253` now types `javascript:alert(1)`, which is still refused. The test still counts "4 things", still expects the same 4 messages and still checks that the typed value is kept. It is stronger than before, because the refused value is now the hostile one.<br>• `:323` checks for `'Enter the folder path or link.'`, the same prefix check as before.<br>• The UNC link test `:188` is unchanged: it still asserts the `file:////` `href` and the blocked-link note.<br>• `reassign-task.spec.ts:81` is the label rename only.<br>No `retries`, `timeout`, wait or skip was added. |
| QLT-02 | **Fixed** (words as in docs PR #943, ux-spec 0.42) | Label "Folder path or link" (assign and reassign). Hint "…For example `\\server\share\RFQ-123`, `D:\RFQ-123` or `https://example.test/RFQ-123`." Four folder messages, one at a time in the order form, too long, hidden character, user name or password (`assign.ts:65-69`; `folderPathProblem`). Help label "How the folder is shown", and a help body that is true for every form. `NO_LINK_NOTE` "This is not a link. Choose Copy path, then paste it into File Explorer or your browser." appears on the no-link task card and, new here, on the SCR-06 head, only when `folderUrl === null`. Mail: "Copy it and paste it into File Explorer or your browser." appears only without a link. The queue's blocked-link note appears only when some row has a link (QLT-I5 done too). Unit tests pin every string, including the negatives ("Everyone sees the path as a link", "Select it and copy it yourself."). |
| QLT-03 | **Fixed** | `CHECK ("folder_path" ~ '[^ ]' AND "folder_path" !~ '[\x01-\x1f\x7f]')`, with no POSIX class. The test asserts that no `[:class:]` appears in any statement. It plants rows under the restored old CHECK (trailing `\`, spaces, umlauts, an IPv4 address with a `$` share, 500 characters, U+0085 and U+2028), applies the file in one message, and asserts that the rows are unchanged and the CHECK is swapped. Run 47366352905: `task-folder-path-migration.test.ts` 6 ✓ on real PostgreSQL. The CHECK accepts U+0085 (the code refuses it) and refuses `\x01`, `\x1f` and `\x7f` (tested). The header claim is now true and proven. |
| QLT-04 | **Fixed** | New `tests/e2e/assign-folder-forms.spec.ts` with 5 cases: a drive path, and then a URL, are assigned, and the notice shows text and Copy path with 0 links. `javascript:` and a credential URL are refused with their own messages, and nothing is sent. The SCR-05 Engineer card shows text, the note and 0 links, without the blocked-link note. The SCR-06 Lead head shows the note and has no Open folder. Red-first in CI: run 47360024027 (head `8b6b302b`), 14 failed at each of [mobile], [tablet] and [desktop] (5 new, 9 updated); see QLT-I6. On the run of record, all 5 pass on attempt 1 at [tablet] and [desktop]; [mobile] is in shard 1, still running at the time of writing. |
| QLT-05 | **Fixed** | Header: "Rollback (DL-547): rolling back the release is a restore of the pre-update backup… no path has to be rewritten… optional". The PR body has the same text in its "Rollback" section, and the test asserts the phrase. The solution-architect's README decision is listed as a follow-up in the body, which is acceptable as a records item. |
| QLT-06 | **Fixed** | `hasCredentials` checks for an `@` in the authority (up to the first `/`, `\`, `?` or `#`). Refused, with its own message, at the server too: `user:secret@`, `user@`, `:secret@`, and the `ftp` and `smb` forms. Kept: an `@` in the path, query or fragment, or in a drive path. |

## New code read (round 2)
| Check | Result | Evidence |
|---|---|---|
| `folderPathProblem` order cannot be bypassed | PASS | The form is judged on the text with hidden characters removed, but the original is still checked for them before `null` is returned. So stripping can change which message shows, never whether a value is kept. `java\tscript:` gets the form message. Hidden characters are still refused in every form, and the order test covers all five cases. |
| Length is now judged after the form | PASS | `shapeSegmentsOf` has no length test. The length is in code points, as the database counts it. `folderUrlOf` still refuses a UNC path over 500 UTF-16 units (no link; QLT-I1 stays Info). |
| No new `href` source | PASS | The only `href` sites are the same three, all fed by `folderUrlOf`. The new SCR-06 note is plain text. |
| Mail | PASS | `COPY_ADVICE` is a constant. The tests pin the `href` list and the escaping. |
| E2E helper `setCanaryFolderPath` | PASS | A direct `UPDATE` on the throwaway database only (`connectToTestDatabase` guard), used to plant a no-link folder on a canary task. Invented values. |
| Fixtures / NFR-002 | PASS | `e2e.example.test`, `192.0.2.10` (TEST-NET-1), `Invented …`. No cost data. |

## Run of record `47366352905` (head `b713fd8d`, `pull_request`, attempt 1)
| Item | Result |
|---|---|
| Stages 1 to 11b | ✓. Vitest: unit 588 files and 12,912 tests; full suite 768 files and 18,822 tests, all passed (+2 files and +40 tests against round 1, the added cases). |
| **Stage 11b (read by hand)** | `/estimates/[code]` gzip **192,698 B**, against master `18121a2f`'s 192,672 B: **+26 B**, 1,402 B under 194,100 B (after the #939 trim). `/queue` gzip **194,270 B**, against master's 194,251 B: **+19 B**. |
| E2E shard 2 | **✘ 1 failed** (683 passed, 19 skipped): `assign-task.spec.ts:227` [tablet] failed on attempt 1 and on its retry. **QLT-07.** |
| E2E shards 3 and 4 | ✓: 695 passed and 8 skipped; 683 passed and 20 skipped. 0 flaky. |
| E2E shard 1 ([mobile]; includes `unlock.spec.ts:206`, the DL-550 watch) | Still running when this round was recorded. It is not read here: the run is void anyway (QLT-07). |
| Base `master` push `18121a2f` (run 47360647937) for comparison | 2,725 passed, 5 flaky ([mobile] `estimate-tree:484`; [desktop] `estimate-form-sections:525`, `estimate-form:263`, `:294`, `:308`), and 1 failed ([tablet] `estimate-tree:484`). `assign-task:227` passed at all 3 widths there. |

## Findings (round 2)
| ID | Severity | File:line | Rule / AC | Issue | Impact | Suggested fix | Test that catches it |
|----|----------|-----------|-----------|-------|--------|---------------|----------------------|
| QLT-07 | **Blocker** | `tests/e2e/assign-task.spec.ts:227-251` (the axe scan at `:250`); cause in the SCR-04 layout | DL-547 T2; NFR accessibility (axe at three widths); WCAG 2.5.8 and 2.4.11 | axe `target-size` (serious) on `#assign-engineer`, whose neighbours are top-bar targets (`a[aria-label="Overdue tasks: 6"]`, `.px-0`, …). It failed on both attempts at [tablet] and passed at [desktop]. It did not occur on `master`'s push. A refused submit focuses the first field. The new label, hint and messages changed the form's height, so at 768×1024 the Engineer select now ends partly under the sticky top bar. This is a real defect: a focused field is partly hidden. | The run of record is red, so T2 is not met. At tablet width, keyboard and screen-reader users land on a field that is partly obscured. | A **code** fix, as the orchestrator has asked: a scroll margin on the form's focus targets (for example `scroll-margin-top` equal to the top bar's height on the assign form's fields, or `scroll-padding-top` on the page's scroll container), so focus always lands clear of the bar. Keep it narrow: state any file outside the DL-547 list to master first (T4). **Not acceptable:** excluding `target-size`, changing `expectNoAxeViolations`, or scrolling in the test. | `assign-task.spec.ts:227` at [tablet] (and its peers at [mobile] and [desktop]) on the next run of record. A unit or class test that the field wrapper carries the scroll margin is a cheap extra guard. |
| QLT-I6 | Info | red run 47360024027 | DL-547 T1 | The red is genuine, and it is at all three widths. But 11 of the 14 per width failed at a **precondition**, not at the behaviour assertion. 9 failed at `getByLabel('Folder path or link')` (the label is renamed on master's code), and the 2 SCR-05/SCR-06 cases failed in `setCanaryFolderPath`, because master's `ck_tasks_folder_path_is_unc` refuses `D:\…`. Only `:63`, `:227` and `:301` failed on their own assertions. The "0 links / Copy path / no note" assertions are proven red at **unit** level (round 1, CHECK 7), not in E2E. | — | Master may accept this as T1: each case fails on master because of what this PR changes (the ux-spec words, the database refusal). Note it in the ruling. | — |
| QLT-I7 | Info | `src/components/features/estimate-review/review-head.tsx:6` | Architecture feature boundaries | `estimate-review` now imports `NO_LINK_NOTE` from `estimate-workspace/task-cards-texts` (both `server-only`). The architecture tests pass, but the folder words would sit better in `src/components/shared/folder-path-texts.ts`. | Coupling only. No bytes: server-only. | After G8: move the folder texts to the shared file. | — |

## Hand-off notes for master's merge ruling (round 2)
- Run 47366352905 is **void** (QLT-07). A new head needs a new run of record, Stage 11b read again by hand, and my re-read of the new delta (the scroll-margin fix only).
- On the next run, check: the 5 new `assign-folder-forms` cases and the 9 updated `assign-task` cases pass on attempt 1 at [mobile], [tablet] and [desktop]; the E2E total is the base push plus 15 new instances; `unlock.spec.ts:206` [mobile] (DL-550) is read against its watch.
- Bytes: +26 B on `/estimates/[code]` and +19 B on `/queue` against `18121a2f`. A scroll margin should add a few bytes of CSS at most.

## Round 2 addendum: the `tests/e2e/support/auth.ts` change (asked by master, DL-553)
- **What changed:** 14 added lines and 0 changed. One new exported helper, `setCanaryFolderPath(ownerId, folderPath)` (`auth.ts:324-332` at `b713fd8d`). No existing function, constant or import in the file is touched.
- **What it does:** it opens a connection through `connectToTestDatabase()` (`auth.ts:81`). That function runs the same `assertSafeDatabaseTarget` guard as every test run, so it cannot write to a live database. The helper then runs one parameterised `UPDATE tasks SET folder_path = $2 WHERE id = $1::uuid` on the canary task of a disposable `scan` user (the task's ID is the owner's ID, `estimate-recipe.ts`). It throws unless exactly one row changed, and it closes the connection in `finally`.
- **Why it is needed:** the assign form cannot place a no-link folder on an existing canary estimate, and the SCR-05 and SCR-06 cases of `assign-folder-forms.spec.ts` (`:105`, `:121`) need one. It follows the same pattern as its neighbours `setCanaryCustomer` (`:267`) and `setCanarySubject` (`:303`).
- **Blast radius:** used only by `assign-folder-forms.spec.ts:107` and `:124` (`git grep setCanaryFolderPath b713fd8d -- tests`). It writes only the per-test disposable user's own task, so no other spec or shared fixture is affected. It is test support, not product code, and the values are invented (`D:\E2E\RFQ-canary`, `https://e2e.example.test/rfq/canary`).
- **Reading:** within DL-547 T4 as test support for the DEF-173 cases. No finding. The PR body should say the same in one line, as master asks.

## QLT-07 under DL-553 (pending the next head)
Master's DL-553 rules QLT-07 a scan-position artefact: the flagged control is not the focused one, the focused control is clear of every `[data-sticky-bar]`, and the same scan at the top of the page is clean. It also rules the shared `error-summary.tsx` change NOT approved. QLT-07 closes when the next head has, in `assign-task.spec.ts:227` after `:247` and before the scan:
1. a geometry assertion that the focused Deadline control is fully outside every visible sticky bar;
2. then `window.scrollTo(0, 0)`;
3. then the unchanged `expectNoAxeViolations`.

It also needs red-first proof by a throwaway plant (`scroll-padding-top: 0`) that turns the geometry assertion red, and my re-read of that delta. On the re-read I will check:
- the assertion covers every visible `[data-sticky-bar]` with the full rectangle, not a single edge;
- the helper and the axe rules are unchanged;
- no other test changes;
- the plant is reverted.

---

# Round 3: QLT-07 under DL-553 (test change `dd28fb50`, plant `7c5bcc85`)

| Field | Value |
|-------|-------|
| Delta read | `dd28fb50`: `assign-task.spec.ts` +11, nothing else. `7c5bcc85` (the PLANT): `src/app/globals.css` +9. |
| Status | **The test change is APPROVED and the red proof is ACCEPTED.** QLT-07 closes on the run of record of the reverted head (the green, still to come). |

## The test change (`dd28fb50`, `assign-task.spec.ts:248-258`)
| Check | Result | Evidence |
|---|---|---|
| Placed as DL-553 says | PASS | After `await expect(page.getByLabel('Deadline date')).toBeFocused()` (`:247`): the geometry assertion, then `window.scrollTo(0, 0)`, then `expectNoAxeViolations(page)`, which is unchanged. `sent` and `horizontalOverflow` simply move after the scroll and are unchanged. |
| Full rectangle, every visible bar | PASS | `getBoundingClientRect()` of the focused control against every `[data-sticky-bar]` with `height > 0`, as a strict intersection on all four edges (touching is allowed). It covers the top and bottom bars the product marks (`header.tsx:21`, `section-strip.tsx:41`, `calculate-bar.tsx:41`), the same selector `use-sticky-offsets.ts` measures. The failure message names the bar and both spans. |
| Not vacuous | PASS | The plant run turned it red at three widths (below). |
| Scroll is synchronous | PASS | There is no `scroll-behavior: smooth` in `src` (only `auto !important` under reduced motion), so `scrollTo(0, 0)` completes before the scan. |
| Nothing loosened | PASS | `expectNoAxeViolations`, the axe rules, `retries`, `timeout` and waits are unchanged. No other test changed. |

## The plant (`7c5bcc85`): is it a valid red-first proof?
**Yes.** DL-553 says "such as", and this plant produces exactly the condition the assertion exists to catch: a product sticky bar (the real `header[data-sticky-bar="top"]`) covering the focused control on the real page, at every width.
- It is scoped to the Assign page (`html:has(form[aria-label="Assign task"])`; the form carries `aria-label={ASSIGN_TITLE}`, `assign-screen.tsx:140`).
- `pointer-events: none` keeps the summary-link clicks working, so the test reaches the assertion instead of failing earlier.
- The developer's reason for not using `scroll-padding-top: 0` holds. Focus scrolls only as needed, so with the Deadline already on screen that change would not be sure to redden the assertion, and a plant that may not fail proves nothing.
- The plant's coordinates are not real layout: the 100vh bar also inflates the measured `--sticky-top`. That is irrelevant, because only detection is being proven.

## Red run `47372605724` (head `7c5bcc85`, attempt 1)
| Item | Result |
|---|---|
| `assign-task.spec.ts:227` | **✘ at [mobile], [tablet] and [desktop], on attempt 1 and its retry, at the new assertion** ("the focused control lies clear of every sticky bar"): "the top sticky bar (0 to 800 px) covers the focused Deadline date (786 to 830 px)" [mobile]; "(0 to 1024 px) … (989 to 1033 px)" [tablet]; "(0 to 768 px) … (754 to 798 px)" [desktop]. |
| Plant side effects (expected) | `assign-task.spec.ts:63` and `:171` ✘ at 3 widths: axe `color-contrast` under the near-transparent full-page bar. They disappear with the revert. |
| Not plant-related (the CSS is scoped to the Assign page) | [desktop] `aqp-65-qa.spec.ts:72` (Users page, `waitForLoadState('networkidle')` timeout, both attempts) and [tablet] `estimate-cleared.spec.ts:84` (failed). Flaky: [mobile] `unlock.spec.ts:206` (DL-550 watch), [tablet] `estimate-cleared.spec.ts:155` (DEF-144 watch), [tablet] `estimate-review.spec.ts:433`. **QA should read these against their watches. If any recurs on the run of record, it goes to master (no re-run, DL-233).** |
| Stages 1 to 11b | ✓ |

## To close QLT-07 (the run of record of the reverted head)
- `src/app/globals.css` is identical to `master` (today, `git diff origin/master origin/fix/… -- src/app/globals.css` shows the 9 plant lines, as expected before the revert).
- `assign-task.spec.ts:227` ✓ on attempt 1 at [mobile], [tablet] and [desktop], together with the 5 new `assign-folder-forms` cases and the 9 updated `assign-task` cases.
- `unlock.spec.ts:206` [mobile] read against DL-550. Stage 11b read by hand again after the master merge (TB-5).
- My re-read of the revert and of the merge delta only.

---

# Round 4 (closing): head `8358d355` (2026-12-05)

| Field | Value |
|-------|-------|
| **Verdict** | **APPROVE** (PR review 6206255329, submitted as COMMENT under single-token; label `review:quality-approved`) |
| Open findings | Blocker 0 · Critical 0 · Major 0 · Minor 0 · Info 5 (QLT-I1, I2, I3 after G8 per the PR body; QLT-I6 and I7 notes) |

## Net diff `b713fd8d..8358d355`
| Commit | Kind | Reading |
|---|---|---|
| `dd28fb50` | #940 | The DL-553 test change (`assign-task.spec.ts` +11), approved in round 3. |
| `7c5bcc85` | #940 | The plant (`globals.css` +9), the red proof of round 3. |
| `e7a8c8f0` | #940 | The plant's revert. **Exact:** `git diff 7c5bcc85^ e7a8c8f0` is empty, and `git diff origin/master 8358d355 -- src/app/globals.css` is empty. |
| `8358d355` | merge of `master` `4921cea0` (#955, #948, #952, #965) | None of those commits changes a #940 file. Every #940 file at `8358d355` equals `e7a8c8f0` (checked file by file), so no reviewed file has a conflict resolution. The #940 file set is the same 33 files as round 2; the only content change since round 2 is the 11 test lines. |

## Run of record `47569932030` (head `8358d355`, `pull_request`, attempt 1, 0 behind, `mergeStateStatus` CLEAN)
| Item | Result |
|---|---|
| Jobs | All six ✓: Stages 1 to 11b, E2E shards 1 to 4, and the fan-in "Stages 1 to 11". |
| Vitest | 770 files and 18,850 tests passed (unit 590 files, 12,940 tests). |
| Stage 11b (hand-read) | `/estimates/[code]` **194,045 B** (master's reading: +25 B, under the 194,100 B ceiling; DL-574 note 6). `/queue` 194,270 B. |
| `assign-task.spec.ts` | Every case ✓ on attempt 1 at [mobile], [tablet] and [desktop], with no retries: :63, :100, :112, :122, :146, :155, :164, :171, :178, :188, **:227 (QLT-07)**, :264, :286, :300, :312, :378. The cases after :245 sit 11 lines lower than in round 2. |
| `assign-folder-forms.spec.ts` | :55, :69, :82, :105, :121 ✓ at all three widths. |
| `unlock.spec.ts:206` (DL-550) | ✓ at all three widths. |
| E2E totals | 690 + (689 + 1 flaky) + 690 + (701 + 1 flaky) passed; 20, 21, 21 and 8 skipped; 0 failed. |
| Flaky (2) | [mobile] `rates-changed.spec.ts:325` and [tablet] `leave-guard-history.spec.ts:219`. Neither is on a new or changed case or in a #940 file. QA should name them against their watches (DL-233). |

## Closure
QLT-01 to QLT-07 are closed. The red-first proofs are run 47360024027 (folder cases, 14 at each width) and run 47372605724 (`:227` at the new assertion, all three widths). The `auth.ts` change is explained in the round-2 addendum. The PR may go to master's merge ruling (DL-547 T7).
