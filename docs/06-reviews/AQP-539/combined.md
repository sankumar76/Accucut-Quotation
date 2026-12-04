# Review Report — AQP-539 (DEF-173) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): input handling and a new migration are critical areas; DL-547 T5) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-539-network-folder-paths` (PR #940, GitHub #933) |
| Commit reviewed | `b2687306` (merge base `904011e9`, the `master` tip; 0 behind) |
| Date | 2026-12-04 |
| **Verdict** | **REQUEST CHANGES** |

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
