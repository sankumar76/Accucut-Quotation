# DEF-206: QA's one-time E2E sweep (DL-662 (4)): 182 readings on 125 spec lines in 37 files project over 25 s at ordinary draws on the `master` push of `033b7f40` and one PR run; 75 readings over 30 s; all passing attempt 1; type Test (budget, DEF-184 class), Sev-3, P3 (tier 2 again, 10 Dec 2026, DL-717; was P2 under DL-655 and DL-711)

> **Logged 2026-12-08 by qa-engineer** under master's DL-662 (4): on QA's next `master` push read, project every E2E unit once (records only, nothing run) and place any unit over 25 s at a draw of 0.9 or more that no record holds. Read only: CI job logs read with `gh`; no local browser (DL-233); no kill by name (DL-629 (3)). **Master may regrade, split or close; the policy question below is master's.**

| Field | Value |
|-------|-------|
| Story / AC | None shown to fail: every reading passed attempt 1. Cross-cutting E2E budget (NFR-010 class: the 25 s target and the 30 s test time-out) |
| Severity / Priority | **Sev-3 Moderate / P3** (Jira Medium) **since 10 Dec 2026: back in tier 2 (DL-717)**; the return triggers STAND on every run up to and including the frozen head's regression of record (DL-694, DL-675 (3), DEF-206's raw clause); the unlock hook cut is no longer owed before G8 and stays a tier-2 option. Earlier: P2 (Jira High), **tier 1 again since 10 Dec 2026 (`unlock:427` [desktop] 29.4 s raw on `c16257db`; DL-711, last section)**. Earlier: P2 by DL-655's standing rule: 75 readings project over 30 s at draws of 0.9 or more. **9 Dec 2026 (DL-675 (3), DL-676):** tiers are judged against each unit's own limit and raw time; tier 1 is `unlock:262` alone (#1067); everything else here is tier 2 (P3, hardening window). The umbrella stays P2 while #1067 is open (QA's reading; master rules), see the last section. **DROPPED TO P3 (Jira Medium) at #1072's squash `8245ceae` (9 Dec 2026, DL-678 (5)): #1067 is in it, so tier 1 is empty** |
| Type | **Test (budget, DEF-184 class).** No product signal |
| Status | **New / Open (2026-12-08).** Cause step first, by file; no time-out, `slow()`, retry, wait or assertion change |
| Jira / GitHub | [AQP-573](https://sankumar76.atlassian.net/browse/AQP-573) (Bug; labels `ai-delivery`, `aiid-DEF-206`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; relates to AQP-1) / [#1050](https://github.com/sankumar76/Accucut-Quotation/issues/1050) (`bug`, `sev-3`, `ai-delivery`, `final-review`), cross-linked |

## Method (records only)
- **Sources.** The `master` push of `033b7f40` (CI 48099291695, `success`; #1036's squash), shards saved as `qa19-s1..4`: shard 2 [mobile] draw **1.076** and [tablet] **1.147**, shard 3 [tablet] **1.273** and [desktop] **1.200**, shard 4 [desktop] **1.028**. Shard 1 [mobile] was at a **low draw (0.722)** on that push, so its readings come from **#1045's PR run 48100470204** (head `362a1757`, shard 1 [mobile], draw **1.091**; a PR run that differs from `master` only in `estimate-treatments.spec.ts`). Draw = median per-test ratio against baseline run 47597107820 (`bb719000`), `leave-guard-history` excluded; projection = raw x 1.65 / draw (DL-623). Only passing readings count; failed lines are placed on their own records.
- **"Unplaced".** A spec line counts as unplaced if no defect record and no test-plan entry names it as `file:line`. Line numbers drift and a reading listed in a record is not a placement, so this is an upper bound for some lines and a lower bound for others. **Held by their own DEFs, not in this table (DEF-203 and DEF-204 name their lines without the file prefix, so QA excluded them by hand: `approve` `:288`, `:332`, `:457`, `:477`; `leave-guard-history` `:536`, `:1231`, `:1244`, `:1252`, `:1256`, `:1359`, `:1377`, `:1397`; DEF-207 is excluded from the check, so `mark-quoted:104` is in the table):** DEF-195 (`estimate-calculate:139`), DEF-197 (`cost-details:321`), DEF-199 (`estimate-treatments:380`), DEF-194 (`ignore-restore:270`, `:351`), DEF-202 (`remove-price:300`), DEF-203 (`approve` four cases), DEF-204 (ten `leave-guard-history` units), DEF-196, DEF-198 and others that name their line.

## Result
**182 readings on 125 spec lines in 37 files project over 25 s at a draw of 0.9 or more; 75 of them over 30 s.** Highest unplaced lines: `estimate-save:353` (59 s) and `:341` (51 s), `cost-details:400` (45 s), `estimate-tree:1233` (44 s), `part-form-revision-conflict:171` (44 s), `estimate-calculate:185` (43 s), `mark-quoted:104` (43 s; **DEF-207**). **Two files have no record at all:** `approve-engineer-no-price.spec.ts` `:132` and `estimate-review-first-paint-move.spec.ts` `:99`, `:121`, `:134`. Reading letters in the table: m = [mobile], t = [tablet], d = [desktop], then the projected seconds.

**Why it matters.** The PR runs of #1045 (48100470204) and #1048 (48107680278) went red on lines in files they do not touch (`leave-guard-history`, `mark-quoted`, `approve-override`, `estimate-calculate`, `estimate-review`) at draws of 1.1 to 1.3: the same class (see the PR-run sections in DEF-204, DEF-207, DEF-195 and DEF-085).

## Policy question for master
DL-655 would make every over-30 s unit a P2 DEF (75 readings). **QA proposes this one umbrella record instead**, worked by file in the hardening window, with the units that have already failed on a run first (DEF-204, DEF-207, DEF-195's file `estimate-calculate`, `approve-override:375`, `estimate-review:512`). Master rules on the grade, the split and the lane.

## Per-file table (readings over 25 s projected at a draw of 0.9 or more, by line)
| File | No record names the file | Lines (reading letter m/t/d + projected s) | Readings | Over 30 s | Max | Own limit (code at `fa4e9a83`) |
|---|---|---|---|---|---|---|
| `leave-guard-history.spec.ts` | no | :163 m26; :173 m32; :328 m43; :529 m28; :568 m45; :591 m38; :822 m35; :915 m35; :1177 m28; :1211 m37; :1220 m43; :1332 m34 m33; :1345 m28 m32; :1505 m41 | 16 | 12 | 45 | limit 30 s (default) |
| `estimate-save.spec.ts` | no | :74 t26 m25; :128 t32 m25; :185 t34 m30; :202 t26; :220 t26; :341 t43 d39 m51; :353 t49 d36 m59 | 14 | 8 | 59 | limit 60 s (file `beforeEach` `setTimeout`) |
| `estimate-leave-loading.spec.ts` | no | :117 m28; :179 m26; :316 t33 m41; :350 t31 d26 m38; :402 t38 d27 m40; :459 t31 m35 | 12 | 8 | 41 | limit 60 s (file `beforeEach` `setTimeout`) |
| `estimate-tree.spec.ts` | no | :683 m27; :719 m25; :779 m26; :797 m31; :1202 t28 m27; :1233 m44; :1382 m34; :1406 m35 | 9 | 4 | 44 | `:1406` is `slow()`: limit 90 s; the other lines limit 30 s (the file has two more `slow()` units, `:615` and `:883`, not in this table) |
| `mark-quoted.spec.ts` | no | :104 t32 d26 m43; :157 m28; :173 m26; :200 m33; :221 m31 | 7 | 4 | 43 | limit 30 s (default) |
| `estimate-review-row-return.spec.ts` | no | :50 t26 m28; :231 t27 m40; :378 t29 m38; :396 t26 m34; :411 m28; :503 m28; :507 t29 m41; :529 t26 m30; :547 m26 | 15 | 4 | 41 | limit 30 s (default) |
| `estimate-treatments.spec.ts` | no | :95 t31 m35; :212 t26 m36; :339 m27; :383 m33 | 6 | 4 | 36 | limit 30 s (default) |
| `estimate-picture.spec.ts` | no | :131 t29 m31; :227 t26; :241 t33 d34 m34; :397 m29 | 7 | 4 | 34 | limit 60 s (file `beforeEach` `setTimeout`) |
| `cost-details.spec.ts` | no | :310 m26; :342 t26 m33; :400 t32 d25 m45 | 6 | 3 | 45 | limit 30 s (default) |
| `part-form-revision-conflict.spec.ts` | no | :146 t31 m42; :171 t30 d27 m44 | 5 | 3 | 44 | limit 60 s (file `beforeEach` `setTimeout`) |
| `estimate-calculate.spec.ts` | no | :155 m36; :185 t27 d28 m43; :215 m31; :250 m27; :308 m26; :316 m27 | 8 | 3 | 43 | limit 30 s (default) |
| `estimate-fasteners.spec.ts` | no | :188 t26 d30 m35; :237 t30 d33 m38 | 6 | 3 | 38 | `slow()`: limit 90 s (both lines, `:188` and `:237`, are `slow()` units; the file has a third, `:151`) |
| `approve-override.spec.ts` | no | :224 d33 m26; :260 m30; :375 t28 d33 m37 | 6 | 3 | 37 | limit 30 s (default) |
| `estimate-review.spec.ts` | no | :512 m35; :548 m29; :566 m33 | 3 | 2 | 35 | limit 30 s (default) |
| `partform-placeholder.spec.ts` | no | :86 m32; :138 m34; :167 m26 | 3 | 2 | 34 | limit 30 s (default) |
| `estimate-tree-plus-menu.spec.ts` | no | :70 t26 m41 | 2 | 1 | 41 | limit 30 s (default) |
| `cancel-approval.spec.ts` | no | :76 m29; :141 d27 m27; :209 d30 m30; :257 d28 m36; :283 d25; :315 m26 | 9 | 1 | 36 | limit 30 s (default) |
| `estimate-send-back.spec.ts` | no | :111 m26; :186 m33; :291 m29; :305 m26 | 4 | 1 | 33 | limit 30 s (default) |
| `formula-editor.spec.ts` | no | :88 m33 | 1 | 1 | 33 | limit 30 s (default) |
| `estimate-review-tree-area.spec.ts` | no | :53 m32; :105 m30; :128 m26; :858 m25 | 4 | 1 | 32 | limit 30 s (default) |
| `approve-engineer-no-price.spec.ts` | yes | :132 d31 m26 | 2 | 1 | 31 | limit 30 s (default) |
| `download-marker.spec.ts` | no | :128 m31 | 1 | 1 | 31 | `:128` limit 30 s (the file's `:54` and `:82` are `slow()`: limit 90 s, not table lines) |
| `ignore-restore.spec.ts` | no | :365 m29; :425 m27; :472 m31; :635 m30 | 4 | 1 | 31 | limit 30 s (default) |
| `estimate-review-first-paint-move.spec.ts` | yes | :99 m30; :121 m26; :134 d28 | 3 | 0 | 30 | limit 30 s (default) |
| `estimate-customer.spec.ts` | no | :128 d30 m28; :167 t27; :207 t26 m27 | 5 | 0 | 30 | limit 30 s (default) |
| `estimate-form-sections.spec.ts` | no | :223 t28 m30; :266 m25; :306 t27 m28; :480 d25 m27 | 7 | 0 | 30 | limit 30 s (default) |
| `account.spec.ts` | no | :113 m30 | 1 | 0 | 30 | limit 30 s (default) |
| `estimate-form.spec.ts` | no | :378 m28 | 1 | 0 | 28 | `:378` limit 30 s (`:341` is `slow()`: limit 90 s, not a table line) |
| `delete-field.spec.ts` | no | :61 d28 m26 | 2 | 0 | 28 | limit 30 s (default) |
| `export.spec.ts` | no | :82 m28 | 1 | 0 | 28 | limit 30 s (default) |
| `lead-warning.spec.ts` | no | :165 m28 | 1 | 0 | 28 | limit 30 s (default) |
| `unlock.spec.ts` | no | :145 m26 t27; :262 d25; :308 d27 | 4 | 0 | 27 | limit 30 s on all three lines (the file's `:206` is `slow()`: limit 90 s, not a table line) |
| `shell-lazy-load.spec.ts` | no | :152 t27 | 1 | 0 | 27 | limit 30 s (default) |
| `estimate-cleared.spec.ts` | no | :161 d26 m27 | 2 | 0 | 27 | limit 30 s (default) |
| `admin-handover.spec.ts` | no | :115 d26; :214 d25 | 2 | 0 | 26 | limit 30 s (default) |
| `approve.spec.ts` | no | :307 m26 | 1 | 0 | 26 | limit 30 s (default) |
| `checkpoints.spec.ts` | no | :284 m26 | 1 | 0 | 26 | limit 30 s (default) |

## Route
Phase stamps (tagged with this DEF's Jira key) around each file's set-up, spec-local, in the file concerned only, then a set-up cut or a hook pattern (DL-637 (1)), each unit at or under 25 s projected at three widths, measured in the PR. A test-only PR needs no section 9 (2) review unless it touches `src`. **Owner:** to be named by master (the P2 queue is full: DEF-195, DEF-194, DEF-199, DEF-202, DEF-203; dev938: DEF-197, DEF-188, DEF-198, DEF-193, DEF-204).

## Readings on the `master` push of `0a65d92b` (not a measuring push) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Lines of this table read again: `approve-override:375` [desktop] 24.1 s (31.8 projected, draw 1.250) passed; `estimate-calculate:139` 20.2 s [tablet] (26.8) / 21.6 s [desktop] (28.5), `:185` 23.8 s [desktop] (31.4) passed; `estimate-review:512` 21.9 s [desktop] (22.8) passed; `cost-details:321` 24.2 s [tablet] (32.1) / 21.1 s [desktop] (27.9) passed. **New unplaced line from this push:** `unlock.spec.ts:262` [desktop] failed attempt 1 at 30.6 s (see DEF-194's section); it is listed in this record's table (`unlock`) and now has a failure behind it.

## FIRST DL-666 measuring push: `bfcb4089` (CI 48215440531, `success`) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.313; CI job logs of run 48215440531 read with `gh`, saved under the scratchpad as `r23/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**What can be read.** Draws on this push: shard 1 [mobile] 0.712; shard 2 [mobile] 0.574, [tablet] 0.639; shard 3 [tablet] 0.667; shard 4 [tablet] 0.935 (a 97-unit slice, 88 matched) and [desktop] 0.970; shard 5 [desktop] 1.100. **Only the [desktop] shards (and the small [tablet] slice) are at a draw of 0.9 or more**; the [mobile] and [tablet] halves of the sweep cannot be read at an ordinary draw on this push. **At a draw of 0.9 or more:** 1,156 passing units; **61 over 25 s projected and 29 over 30 s, in 23 files** (the [desktop] part: 1,059 units, **55 over 25 s, 26 over 30 s, in 23 files**; the [tablet] slice: 6 and 3). **56 of the 61 are on a line of the DEF-206 table** (167 of the table's 176 file:line pairs ran on this push); **5 are not on it:** `unlock.spec.ts:66` [tablet] (31.4 s projected), `unlock.spec.ts:323` [tablet] (25.6) and [desktop] (25.8), `estimate-review-tree-area.spec.ts:339` [desktop] (25.7), `estimate-treatments.spec.ts:204` [desktop] (28.2). **At a draw under 0.9:** one unit at 25 s raw or more, `estimate-tree.spec.ts:883` [mobile] 35.5 s (it is `test.slow()`, so its limit is three times 30 s). Highest raw [desktop] units: `download-marker:82` 29.1 s, `estimate-tree:615` 28.2 s, `estimate-save:304` 26.4 s, `download-marker:54` 25.0 s (all passed attempt 1). **Reading: at the desktop draws the sweep shows no improvement (55 units over 25 s, 26 over 30 s, against 54 and 18 on `033b7f40` by the same method over all lines, held lines included; the draws differ, 1.200 and 1.028 then, 0.970 and 1.100 now); no failure in a table line, no time-out.** The projection is proportional (DL-589 (3)) and overstates at low draws (master, DL-623 (1)).

## SECOND DL-666 measuring push: `9016d8f9` (CI 48223743833, `success`) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.314; CI job logs of run 48223743833 read with `gh`, saved under the scratchpad as `r24/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Draws: shard 1 [mobile] 0.667; shard 2 [mobile] 0.688, [tablet] 0.762; shard 3 [tablet] 0.975; shard 4 [tablet] 0.933 (a 97-unit slice) and [desktop] 1.021; shard 5 [desktop] 0.923. **[tablet] and [desktop] are both readable at an ordinary draw on this push; [mobile] is not.** At a draw of 0.9 or more: 1,723 passing units, **101 over 25 s projected, 47 over 30 s, in 28 files** ([tablet] 664 units: **57 over 25 s, 24 over 30 s, 20 files**; [desktop] 1,059 units: **44 over 25 s, 23 over 30 s, 19 files**). **91 of the 101 are on a DEF-206 table line** (160 of its 176 file:line pairs ran at the same line number; the rest moved or were skipped); **10 are not on it:** `estimate-treatments:92` [tablet] (31.1 s projected) and `:204` (25.2), `rates-changed:375` (28.1) and `:345` (27.4), `reassign-task:110` (26.2), `remove-price:162` (25.7) and `:300` (27.1), `unlock:66` (33.2) and `:323` (25.1) at [tablet]; `estimate-tree-width:497` [desktop] (26.5). At a draw under 0.9: two units at 25 s raw or more, `estimate-tree:883` [mobile] 32.8 s and `estimate-tree:615` [mobile] 27.8 s (the first is `test.slow()`). Highest raw: `estimate-form:341` [desktop] 31.2 s (passed; 50.4 projected; it is `test.slow()`, three times the default), `download-marker:82` 28.1 s, `estimate-picture:241` [tablet] 26.6 s. **Reading, over the two pushes:** [desktop] 55 then 44 over 25 s (26 then 23 over 30 s), against 54 and 18 on `033b7f40`; [tablet] 57 over 25 s, 24 over 30 s, against 71 and 27 on `033b7f40`. A small fall, within what a different draw and a moved shard split change; **the sweep does not show the 3-worker configuration clearing DEF-206's lines.** No table line failed on either push.

## Watch reading, `master` push `adf1966a` (CI 48229630953) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.316; CI job logs of run 48229630953 read with `gh`, saved under the scratchpad as `r25/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Draws: shard 1 [mobile] 0.728; shard 2 [mobile] 0.590, [tablet] 0.631; shard 3 [tablet] 0.847; shard 4 [tablet] 0.595 and [desktop] 0.639; shard 5 [desktop] 1.152. **Only shard 5 [desktop] is at a draw of 0.9 or more**: 580 passing units, **11 over 25 s projected, 4 over 30 s, in 8 files** (9 of the 11 on a DEF-206 table line; the two not on it: `estimate-treatments:365` 31.1 s, `process-propagation:131` 25.5 s). Readable counts are not comparable with the earlier pushes (580 units against 1,059 to 1,723). At a draw under 0.9: five units at 25 s raw or more, one over 30 s raw (`estimate-tree:883` [mobile] 39.6 s, `test.slow()`). No table line failed.

---
## DL-675 (4) and DL-676: each unit's own limit; tier 1 defined against it; QA's check of master's lists (9 Dec 2026 UTC; qa-engineer; test plan 0.3.318; master's decision-log tip `250af045`; limits read from the code at the `master` tip `fa4e9a83` with `git show` and `git grep`; raw times read from the CI job logs saved as `r23/`, `r24/` and `r25/` (the three measuring pushes `bfcb4089`, `9016d8f9`, `adf1966a`; every shard); nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))

**The rule as master set it (DL-676 (3)).** Every unit is judged against the limit Playwright applies to it: 30 s by default, `slow()` 90 s, a file-level `beforeEach` `setTimeout` 60 s, a per-test `setTimeout` 300 s, the set-up steps 180 s. **Tier 1** is a time-out-mode attempt-1 failure that no other DEF holds (since 2026-12-01), or a raw time at or above the unit's own limit less 5 s (25 s, 55 s, 85 s, 295 s, 175 s), read only on pushes since `bfcb4089`. **Tier 2** is everything else in this record: hardening window, P3, accepted at G8 as a Sev-3 budget item if not reached. A cut's target is the unit's own limit less 5 s, projected. No limit, `slow()` or `setTimeout` is changed by any of this.

### The limits in the code (spec files at `fa4e9a83`)
| Own limit | Where it is set | Units |
|---|---|---|
| **`slow()`: limit 90 s** | `test.slow()` inside the unit | `download-marker.spec.ts` `:54` (slow at `:56`) and `:82` (`:84`); `estimate-tree.spec.ts` `:615` (`:618`), `:883` (`:885`) and `:1406` (`:1407`); `estimate-form.spec.ts` `:341` (`:345`); **`estimate-fasteners.spec.ts` `:151` (`:154`), `:188` (`:192`) and `:237` (`:241`); `unlock.spec.ts` `:206` (`:210`)** (the last two files are not on master's list, see below) |
| **limit 60 s (file `beforeEach` `setTimeout`)** | `test.setTimeout(60_000)` in a file-level `beforeEach` | every unit in `estimate-autosave.spec.ts` (`:21`), `estimate-autosave-retry.spec.ts` (`:19`), `estimate-leave-loading.spec.ts` (`:23`), `estimate-picture.spec.ts` (`:31`), `estimate-save.spec.ts` (`:19`) and `part-form-revision-conflict.spec.ts` (`:27`) |
| **limit 300 s** | `test.setTimeout(300_000)` per test | `aqp-234-qa.spec.ts` units `:175` (`:177`) and `:207` (`:209`) |
| **limit 180 s** | `setup.setTimeout(SETUP_TIMEOUT)`, `SETUP_TIMEOUT = 180_000` (`auth.setup.ts:20`) | the four set-up steps `:24`, `:55`, `:70`, `:178` (set-up steps, not DEF-206 units) |
| limit 30 s (default) | `playwright.config.ts` sets no `timeout`; `expect` is 15 s | every other unit |

No file combines `slow()` with a `setTimeout`, so there is no case where the effective limit needs a second reading. `describe.configure` is used only for `mode: 'serial'`; no test-level `{ timeout }` option and no `testInfo.setTimeout` exists in `tests/e2e`. The mentions of `slow()` at `estimate-review-row-return.spec.ts:193`, `masters-table-actions.spec.ts:426`, `approve.spec.ts:46` and `rates-changed.spec.ts:37` are comments, not calls. The per-file table above now carries an "Own limit" column on the same evidence; its "Over 30 s" and "Max" columns are the old projections against 30 s and stay as history (they place nothing).

### QA's check of master's lists: what matches, and what differs
**Matches.**
- The `slow()` units master named (DL-675 (4)): `download-marker:54` and `:82`, `estimate-tree:615` and `:883`, `estimate-tree:1407` (the `slow()` line of the `:1406` unit), `estimate-form:341`. Same lines.
- The six files at 60 s and `aqp-234-qa` at 300 s (DL-676 (1)): same files, same lines (`:177`, `:209`), and `auth.setup.ts` at 180 s.
- The list of units at 25 s raw or more at any draw on the three measuring pushes (DL-676 (2)): QA scanned every shard log of the three pushes and found the same nine lines with the same ranges (table below). **No unit under the default 30 s limit reached 25 s raw**, and **no attempt-1 failure was a time-out** on any of the three pushes (the only failure lines are `overdue-bell:95` [tablet], 3.3 s, DEF-161 finding 2, and `settings-alerts:115` [mobile], 1.6 s and 1.7 s, DEF-208; none near a limit).

**Differences (nothing that changes a tier).**
1. **`estimate-fasteners.spec.ts` has three `slow()` units (`:151`, `:188`, `:237`) and `unlock.spec.ts:206` is `slow()`.** None is named in DL-675 (4) or DL-676 (1). Two of them are lines in this record's table (`estimate-fasteners` `:188` and `:237`, old projections 26 to 38 s against a 90 s limit), now marked. `unlock:206` is not a table line. None of the four reached 25 s raw on the three pushes (so none is in the nine-line list). No tier moves.
2. **`estimate-tree:1407` is a `slow()` line, and the unit is `:1406`**, which is the line the table and the old readings use. The same unit.
3. **`unlock:262` is tier 1 on the time-out limb alone, and the failure is older than the three-worker change.** It failed attempt 1 on the `0a65d92b` push (four workers) at 30.6 s at `:272`, retry 27.4 s. It has **not** recurred on `bfcb4089`, `9016d8f9` or `adf1966a`, and it is under the default 30 s limit (the `slow()` unit in that file is `:206`, a different case). QA agrees with master's reading of the limb (DL-676 (2): since 2026-12-01, not tied to a push date, unlike the raw limb) and records only that tier 1 rests on one failure on a four-worker push. If #1067's write trace places it as a DEF-194 write stall, it would leave tier 1 by DL-676 (2)'s own wording; that is for master.
4. **"Four pushes" or "three".** DL-675 (3) says DEF-204's evidence is over "the four pushes since the three-worker change"; DL-676 (2) counts three measuring pushes. QA's readings are on three (`bfcb4089`, `9016d8f9`, `adf1966a`; 459 `leave-guard-history` readings, raw maximum **19.3 s**, `:1252` [desktop] on `bfcb4089`), which agrees with the 19.3 s in DL-675 (3). If a fourth push was counted it is not one QA has read. Nothing changes.

### Units at 25 s raw or more on the three measuring pushes, against their own limit
| Unit | Own limit | Raw readings (push, width) | Raw max as a share of the limit | Tier-1 bar (limit less 5 s) | Tier |
|---|---|---|---|---|---|
| `estimate-picture:241` | 60 s | 26.6 (`9016d8f9` [tablet]) | **44 %** | 55 s | 2 |
| `estimate-tree:883` | `slow()` 90 s | 35.5 (`bfcb4089` [mobile]), 32.8 (`9016d8f9` [mobile]), 39.6 (`adf1966a` [mobile]) | **44 %** | 85 s | 2 |
| `estimate-save:304` | 60 s | 26.4 (`bfcb4089` [desktop]), 25.9 (`adf1966a` [tablet]) | **44 %** | 55 s | 2 |
| `estimate-autosave:47` | 60 s | 25.2 (`9016d8f9` [desktop]) | 42 % | 55 s | 2 |
| `estimate-form:341` | `slow()` 90 s | 31.2 (`9016d8f9` [desktop]) | 35 % | 85 s | 2 |
| `download-marker:82` | `slow()` 90 s | 29.1 (`bfcb4089` [desktop]), 28.1 (`9016d8f9` [desktop]), 27.6 (`adf1966a` [mobile]) | 32 % | 85 s | 2 |
| `estimate-tree:615` | `slow()` 90 s | 28.2 (`bfcb4089` [desktop]), 27.8 (`9016d8f9` [mobile]), 25.4 (`adf1966a` [mobile]) | 31 % | 85 s | 2 |
| `download-marker:54` | `slow()` 90 s | 25.0 (`bfcb4089` [desktop]), 25.3 (`9016d8f9` [desktop]), 25.2 (`adf1966a` [mobile]) | 28 % | 85 s | 2 |
| `auth.setup.ts:178` (set-up step, not a DEF-206 unit) | 180 s | 27.5 to 38.0 (all three pushes) | 21 % | 175 s | none |

**Result.** Not one unit is within 5 s of its own limit; the nearest is 44 % of it. **Tier 1 is `unlock:262` alone (#1067, AQP-573's first file), as master ruled.** Everything else in this record is tier 2. **QA's order for tier 2** (DL-676 (2): by raw time as a share of the unit's own limit, highest first): `estimate-picture:241`, `estimate-tree:883`, `estimate-save:304`, `estimate-autosave:47`, `estimate-form:341`, `download-marker:82`, `estimate-tree:615`, `download-marker:54`; then the old sweep's lines by file, as the table lists them. The first three are within 0.3 points of each other, so the order among them is not a finding.

**One observation for master, not a tier change.** In the old sweep (four workers, `033b7f40`), one 60 s line projected above its own bar of 55 s: `estimate-save:353` [mobile] at 59 s projected (the old table's maximum). It has not been seen at 25 s raw on any of the three measuring pushes, and the projection overstates (DL-623), so by the raw rule it is tier 2. It is named here so that the hardening order does not lose it.

### Grade
By DL-675 (3) a budget DEF's priority follows the tiers: tier 1 P2, tier 2 P3. **This umbrella holds `unlock` (tier 1, #1067 open) and tier 2 lines, so it stays Sev-3 / P2 (Jira High) while #1067 is open (QA's reading of DL-675 (3), master rules).** When #1067 squashes and its terms are met, only tier-2 lines remain and QA proposes P3 (Jira Medium) for the umbrella. A unit that later meets tier 1 (a time-out-mode attempt-1 failure no other DEF holds, or a raw time at or above its own limit less 5 s on a push since `bfcb4089`) comes to master the same day (DL-676 (2)). QA reads each master push against the new bars (own limit, raw) from here; the sweep's projection stays a recorded reading and a RISK-051 watch item (DL-675 (3)).

---
## Readings on `b7225cc6` (CI 48233642480) and `fa4e9a83` (CI 48239850238), under DL-676's bars (9 Dec 2026 UTC; qa-engineer; test plan 0.3.319; CI job logs read with `gh`, saved under the scratchpad as `r31/` and `r32/`; nothing run or re-run, no local browser (DL-233), no kill by name (DL-629 (3)))
**Tier 1, the time-out limb.** No attempt-1 time-out on either push (0 `Test timeout of` in all ten shard logs). **`unlock:262` passes attempt 1 at three widths on both pushes** (`b7225cc6`: [mobile] 8.3 s, [desktop] 11.7 s, [tablet] 10.6 s; `fa4e9a83`: 16.7, 13.1, 13.9 s); `unlock:206` (`slow()`) 10.9 to 16.8 s. Tier 1 is still `unlock:262` alone, as DL-676 (2) ruled, and #1067 is not on `master` yet.

**Tier 1, the raw limb (a raw time at or above the unit's own limit less 5 s, on a push since `bfcb4089`).** **One new line meets it: `mark-quoted.spec.ts:104` [mobile], `fa4e9a83`, shard 2, 25.5 s raw at draw 1.000 (an ordinary draw; default 30 s limit, so within 5 s of it).** It is DEF-207's unit (AQP-574, #1051; #1057, its fix, is open), it was 10.7 s on `b7225cc6` and 12.2 s on `adf1966a` at the same width, and [desktop] 17.5 s and [tablet] 12.9 s on `fa4e9a83`. DL-676 (2) says a unit that meets the raw limb comes to master the same day; QA sent it, and master rules whether it is a new tier-1 trigger or stays with DEF-207. Every other unit at 25 s raw or more is under its own limit and far from the bar:
| Unit | Own limit | Raw readings on `b7225cc6` / `fa4e9a83` | Share of the limit |
|---|---|---|---|
| `estimate-autosave:47` | 60 s | [tablet] 26.9, [desktop] 25.6 (`fa4e9a83`) | **44.8 %** (the highest share so far) |
| `estimate-save:304` | 60 s | [mobile] 25.5 (`b7225cc6`) | 42 % |
| `estimate-tree:883` | `slow()` 90 s | [mobile] 36.8 / 32.7 | 41 % |
| `estimate-form:341` | `slow()` 90 s | [mobile] 25.2 (`b7225cc6`) | 28 % |
| `download-marker:82` | `slow()` 90 s | [mobile] 26.3, [desktop] 25.8 / [tablet] 28.5 | 32 % |
| `download-marker:54` | `slow()` 90 s | [desktop] 25.0 / [tablet] 25.1 | 28 % |
| `estimate-tree:615` | `slow()` 90 s | [mobile] 25.6 (`fa4e9a83`) | 28 % |
| `auth.setup.ts:24` and `:178` (set-up steps) | 180 s | `:178` 35.5, 32.0, 35.3, 36.4 / 40.3, 35.2, 26.8, 33.8, 34.4; `:24` 25.7 (`fa4e9a83`) | 22 % |
None is within 5 s of its own limit. The tier-2 order by share (picture 44.3 %, tree:883 44.0 %, save:304 44.0 %, autosave:47 44.8 %) moves only within 1 point, so QA keeps the order recorded above. `estimate-picture:241` was not at 25 s raw on either push.

---
## Master's DL-678 (5): `unlock` stays tier 1; the umbrella falls to P3 at #1067's squash (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.320)
**(a)** `unlock:262` stays tier 1: its time-out-mode failure (30.6 s, `0a65d92b`) came before DEF-194's write trace reached `master` (`fa4e9a83`), so no evidence shows it was a write stall, and DL-676 (2) keeps the time-out limb from 2026-12-01. #1067 (head `2fe602d5`, run 48240263317 green, hook 1 at most 15.9 s projected) lands in batch 2. If a later `unlock` failure is traced to a write stall, that failure goes to DEF-194; the cut stands either way (it costs no coverage). **(b)** The umbrella **falls to P3 (Jira Medium) at #1067's squash** (DL-675 (3): a budget DEF's priority follows its tiers, and tier 1 is then empty). Its tier-2 units go to the hardening window, and any not reached are accepted for G8 as Sev-3, named in the G8 record. **It returns to P2 the day any unit meets DL-676's tier 1, and that comes to master.** QA sets the Jira priority and this record's grade at the squash. **(c)** The `mark-quoted:104` raw reading on `fa4e9a83` stays with DEF-207 (DL-678 (3)), not here.

---
## Reading on `2d8ba7ec` (CI 48243627767; #1064's squash) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.321; CI job logs read with `gh`, saved as `r36/`; nothing run)
0 `Test timeout of`. **`unlock:262` passes attempt 1 at three widths** ([desktop] 15.7 s, [mobile] 15.1 s, [tablet] 10.2 s); tier 1 stays `unlock:262` alone. **No unit is within 5 s of its own limit:** the 25 s raw lines are `estimate-autosave:47` [tablet] 26.4 s (60 s limit, 44 %), `estimate-tree:883` [mobile] 27.6 s (`slow()` 90 s, 31 %; draw 0.491, low) and the set-up step `auth.setup.ts:178` (180 s). `mark-quoted:104` ([mobile] 18.4 s, [desktop] 17.2 s, [tablet] 11.6 s) is under 25 s; no new raw-limb reading.

---
## DROPPED TO P3 at batch 2's squash `8245ceae` (9 Dec 2026 UTC; recorded by qa-engineer on master's instruction (DL-678 (5), DL-675 (3)); test plan 0.3.322)
**#1067 (`unlock` AC-5, the tier-1 file, "set-up in two hooks, plus the write trace") is in #1072's squash `8245ceae`, so tier 1 is empty and this umbrella is Sev-3 / P3 (Jira Medium; AQP-573's summary and priority updated; comment added).** All remaining lines are tier 2: the hardening window, and any not reached are accepted for G8 as Sev-3 and named in the G8 record (CLAUDE.md section 9 (3)). **It returns to P2 the day any unit meets DL-676's tier 1** (a time-out-mode attempt-1 failure no other DEF holds, or a raw time at or above the unit's own limit less 5 s on a push since `bfcb4089`), and that comes to master the same day. **`33983d23`'s run (CI 48251872339, before the squash):** `unlock:262` passed attempt 1 at three widths ([desktop] 13.9 s, [mobile] 8.7 s, [tablet] 11.1 s); the 25 s raw lines are all under their own limits (`estimate-form:341` [mobile] 28.2 s, `estimate-tree:883` [mobile] 34.6 s, both `slow()` 90 s; `download-marker:82` 25.8 s; `estimate-autosave:47` 25.4 s of 60 s); no default-limit unit reached 25 s raw. The first reading of `unlock` after the cut is `8245ceae`'s own run (CI 48256466494).

---
## Reading on `8245ceae`: `unlock` after the cut, tier 1 still empty (CI 48256466494) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.323)
- **Tier 1 stays empty; P3 stands, no return trigger.** 0 `Test timeout of`, 0 failed, 0 flaky in all five shards. Units at 25 s raw or more, each against its own limit: `download-marker:82` ([tablet] 30.2 s, [mobile] 25.6 s; `slow()` 90 s, 34 %), `estimate-tree:615` ([mobile] 28.9 s; `slow()` 90 s, 32 %), `estimate-tree:883` ([mobile] 34.4 s; `slow()` 90 s, 38 %), `estimate-save:304` ([tablet] 27.2 s; 60 s, **45 %, the nearest**), `estimate-picture:241` ([tablet] 26.2 s; 60 s, 44 %). `auth.setup.ts:178` (26.1 to 37.0 s; 180 s) is a set-up step. **No unit is within 5 s of its own limit.** The five are tier 2, as before.
- **`unlock` after the cut (#1067, in `8245ceae`):** the AC-5 case (`:307`, "a serial group of one case, its set-up in the hooks") passed attempt 1: [desktop] 4.4 s, [mobile] 3.7 s, [tablet] 4.5 s. The two hooks (`[AQP-573 phases]`, to the dialog open): [desktop] 8.4 s, [mobile] 9.1 s, [tablet] 5.7 s, the case itself 4.4 / 3.7 / 4.4 s. Projected, even at the low draws: hook 13.2 s [desktop] (draw 1.052), 17.2 s [mobile] (0.871), 13.9 s [tablet] (0.677); case at most about 8 s. The longest other `unlock` unit is `:149` at 17.9 s [desktop] (`slow()` is not set; 30 s limit, 60 %: it is below the 25 s raw bar). **`unlock` is no longer a tier-1 unit.**
- Draws: [desktop] 1.052 (s5), [tablet] 1.000 (s2) and 0.986 (s3), [mobile] 0.742 (s1) and 0.871 (s2), [desktop] 0.707 and [tablet] 0.677 (s4, thin). The longest job took 27.9 min (all under 45).

---
## Reading on `e2e6045e`: tier 1 still empty, two new tier-2 lines (CI 48261220032) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.325; CI job logs of run 48261220032 read with `gh`, saved as `r42/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
0 time-out lines, 0 both-attempts failures. Units at 25 s raw or more, each against its own limit (draw: [desktop] 1.027 shard 4, 0.821 shard 5; [mobile] 0.584, 0.909; [tablet] 0.981, 0.964, 1.000): `download-marker:82` [desktop] 31.3 s (`slow()` 90 s, 35 %), `download-marker:54` [desktop] 25.3 s (90 s), `estimate-tree:950` [mobile] 32.8 s (the old `:883`, `slow()` 90 s, 36 %), `estimate-save:304` [desktop] 25.8 s (60 s, 43 %), `estimate-autosave:47` [desktop] 25.5 s (60 s, 43 %), and **`estimate-leave-loading:350` and `:375` [desktop] 25.0 s each (60 s, 42 %), which are not in this record's table.** **No unit is within 5 s of its own limit** (the nearest is 43 %), so `estimate-leave-loading` joins tier 2 (the file sets 60 s, DL-676 (1)) and tier 1 stays empty; P3 stands, no return trigger. `unlock` is at most 21.1 s ([tablet] `:149`, `:210`; 30 s limit, under the 25 s raw bar), the AC-5 case well under. Longest job 28.1 min.

---
## Reading on `02b6422d`: `unlock:70` [tablet] at 28.4 s raw MEETS tier 1's raw bar; to master the same day (CI 48266190163) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.327; CI job logs of run 48266190163 read with `gh`, saved as `r44/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
0 time-out lines, 0 failures. **`unlock.spec.ts:70` [tablet] ("AC-1, AC-9: the dialog ... has no axe violations") took 28.4 s raw against its own limit of 30 s (no `slow()`, no file-level time-out: `unlock.spec.ts` sets neither on this case), and `:149` [tablet] took 25.4 s (also 30 s).** Both are at or above limit less 5 s (25 s), which is tier 1's raw bar (DL-665 (4), DL-676 (2)), read on a push since `bfcb4089`. By DL-675 (3) the umbrella returns to P2 the day any unit meets tier 1, and that comes to master the same day; **QA has not changed the Jira priority or this record's grade, and asks master to rule.**
- **Context for the ruling:** both ran in shard 4 [tablet] (97 tablet units; draw 0.939, ordinary), finishing at 09:03:58Z, 2.4 minutes after the shard's first test (09:01:33Z), with `:113` (10.5 s) and `:210` (22.5 s, `slow()`) alongside: a head-of-shard, first-compile shape. The same tablet `unlock` units ran in the same shard on the two earlier pushes: `8245ceae` (draw 0.677) 13.6 s (`:70`) and 12.7 s (`:149`); `e2e6045e` (draw 0.964) 19.6 s (`:70`) and 21.1 s (`:149`). The case set-up of the AC-5 case was already cut (#1067); `:70` and `:149` were not. The AC-5 case (`:307`) is 5.7 s [tablet]. `:149` is the first step of a serial group of two (the Lead, then the Engineer); `:70` runs the dialog with axe.
- Other units at 25 s raw or more, each against its own limit (all tier 2): `download-marker:82` [desktop] 27.1 s (`slow()` 90 s), `estimate-tree:950` [mobile] 34.5 s (`slow()` 90 s, 38 %), `estimate-form:341` [desktop] 25.2 s (`slow()` 90 s), `estimate-save:304` [desktop] 27.8 s and [tablet] 26.6 s (60 s, 46 %), `estimate-save:341` [desktop] 25.9 s (60 s), `estimate-picture:115` [desktop] 26.4 s (60 s), `estimate-autosave:47` [tablet] 26.1 s (60 s). **`estimate-save:341` and `estimate-picture:115` are not in this record's table**; each file sets 60 s (DL-676 (1)), so they join tier 2 (44 % at most).
- Draws: [desktop] 1.029 (s4), 0.782 (s5); [tablet] 0.939 (s4 and s3), 0.824 (s2); [mobile] 0.778 (s2), 0.689 (s1). Longest job 27.2 min.

---
## DL-688 (1): back to P2 (Jira High) on `unlock:70` and `:149` [tablet] (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.328)
**Priority P2 (Jira High), Sev-3, Test (budget); tier 1 is met.** `unlock.spec.ts:70` [tablet] took 28.4 s raw and `:149` [tablet] 25.4 s raw under the 30 s default limit on the `master` push `02b6422d` (CI 48266190163). The head-of-shard shape does not set the reading aside. **Route:** dev938 moves `:70` and the Lead half of `:149` into `beforeAll` hooks (#1067's pattern) with `[AQP-573 phases]` stamps, every assertion kept, no time-out, retry or `slow()` change. **The umbrella returns to P3 when that lands.** Jira AQP-573: priority High, summary "P2"; GitHub #1050 is titled P2.

---
## Reading on `1e7ddb09` (CI 48296217230): no tier-1 reading; `unlock:70` and `:149` (uncut) are low (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.329; the five shard logs of run 48296217230 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
0 failures, 0 time-outs; longest job 27.7 min; **every shard draw is low** (0.627 to 0.837), so no projection counts either way and only raw time reads. **`unlock:70` and `:149` (still uncut on this push; #1078 is not in it): [desktop] 8.1 / 11.8 s, [mobile] 8.7 / 10.3 s, [tablet] 12.1 / 13.7 s (30 s limit): under 25 s raw, so no tier-1 reading on this push.** (On `02b6422d` [tablet] was 28.4 / 25.4 s.) The AC-5 case (`:307`) is 3.6 to 4.6 s. Units at 25 s raw or more, each against its own limit (all tier 2): `download-marker:54` 25.1 s and `:82` 27.3 s [mobile] (`slow()` 90 s), `estimate-save:304` [mobile] 25.1 s (60 s), `estimate-tree:682` [mobile] 25.1 s (`slow()` 90 s, 28 %), `estimate-tree:950` [mobile] 37.2 s (`slow()` 90 s, 41 %, the nearest). **DL-689:** #1078 (the `unlock` hooks, updated to `52655aef`) is accepted; when its run of record completes, QA computes the 25 s projections of its `[AQP-573 phases]` hooks and cases (DL-689 term 3). The umbrella stays P2 until that lands.

---
## DL-689 term 3 on #1078's run of record: MET (run 48304170914, head `52655aef` on `bf40bb4f`) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.331; the five shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
**Run:** pull_request, `success`; five shards 582 / 599 / 572 / 582 / 584 passed, **0 failed, 0 flaky, 0 `Test timeout of`**; longest job 26.3 min. The two groups ("AC-1, AC-9: the dialog", now `:119`, was `:70`; "AC-2, AC-3, AC-7, AC-11: a good unlock, the Lead, then the Engineer", now `:219` and `:266`, was `:149`) are in the `[AQP-573 phases]` print at three widths. Projection = raw x 1.65 / draw (against `bb719000`); the draw is the shard-width median: **[tablet] 0.960 (shard 4, ordinary), [desktop] 0.824 (shard 5, low), [mobile] 0.732 (shard 2, low)**. A low-draw pass counts; a low-draw miss counts neither way.

| Width (draw) | Unit | Raw | Projected | Result |
|---|---|---|---|---|
| [tablet] (0.960) | AC-1 hook (`:119`'s set-up) | 11.1 s | 19.0 s | pass |
| | `:119` case (the dialog) | 8.5 s | 14.6 s | pass |
| | AC-2 hook (the Lead half's set-up) | 6.6 s | 11.3 s | pass |
| | `:219` case | 12.8 s | 22.0 s | pass |
| | `:266` case (the Engineer half) | 5.2 s | 8.9 s | pass |
| [desktop] (0.824, low) | AC-1 hook | 4.3 s | 8.6 s | low-draw pass |
| | `:119` case | 3.4 s | 6.8 s | low-draw pass |
| | AC-2 hook | 4.3 s | 8.6 s | low-draw pass |
| | `:219` case | 5.5 s | 11.0 s | low-draw pass |
| | `:266` case | 3.9 s | 7.8 s | low-draw pass |
| [mobile] (0.732, low) | AC-1 hook | 4.5 s | 10.0 s | low-draw pass |
| | `:119` case | 5.2 s | 11.7 s | low-draw pass |
| | AC-2 hook | 5.5 s | 12.4 s | low-draw pass |
| | `:219` case | 8.5 s | 19.2 s | low-draw pass |
| | `:266` case | 3.5 s | 7.9 s | low-draw pass |

(The AC-5 case's own hooks, `hook 1` and `hook 2` to the dialog open, are 8.0 / 7.5 / 6.9 s raw at [tablet] / [desktop] / [mobile]: 13.7 / 15.0 / 15.6 s projected; its case `:313` is 11.5 / 6.8 / 8.9 s raw, 19.8 / 13.6 / 20.1 s projected.)

**Term (2): met.** Both groups' cases pass at three widths, no ✘ line and no flaky line in any shard (so attempt 1). **Term (4): met.** The `[AQP-573 phases]` lines print for both groups (the hook, case begin and case end) at all three widths. **Term (3): met for the two groups:** every hook and case is at or under 25 s projected, [tablet] at an ordinary draw (largest 22.0 s, `:219`), [desktop] and [mobile] as low-draw passes (largest 19.2 s). **No unit in the two groups is over 25 s projected at a draw of 0.9 or more.**

**For master, outside the two groups (not a term-3 failure; the units were not in #1078's brief):** at [tablet], the draw 0.960 is ordinary, and three other `unlock` units project over 25 s: `:282` 18.9 s raw (32.5 s projected; this is the old `:210`, which has `test.slow()`, own limit 90 s), and `:426` 16.6 s (28.5 s) and `:441` 16.2 s (27.8 s), the two DEF-170 cases (30 s limit, raw 55 % of it, not within 5 s of it). At the low draws, `:282` projects 28.9 s [mobile] and `:426` 26.4 s [desktop], 26.4 s [mobile] (low-draw misses, neither way). **No unit is at 25 s raw or more, so tier 1 stays empty on this run.** The umbrella returns to P3 when #1078 lands (DL-688 (1)).

**Also on this run (for the record; master has it):** the first `[AQP-577]` call at [desktop] read **"figure visibility hidden, visible true", busy 0, +1220 ms**: a computed `hidden`, ruled (b) on #1073's tablet readings (DL-692 (3)); QA sent it through master the same day on the orchestrator's relay (no squash had happened). All other `[AQP-577]` lines read visible, visible true ([mobile] +329 and +6542 ms, [tablet] +391 and +4050 ms, [desktop] second +5839 ms).

---
## Back to P3 (DL-688 (1)) at #1078's squash `2d51342f`; the three tier-2 `unlock` rows (DL-694) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.332; the five shard logs of run 48304089943 streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
**Priority P3 (Jira Medium; summary "P3"), Sev-3, Test (budget), tier 2, hardening window.** #1078 (the `unlock` hooks for `:70` and the Lead half of `:149`) is squashed as `2d51342f` (parent `bf40bb4f`; DL-689's terms 2 to 4 met on its run of record 48304170914, DEF-206 section above). Tier 1 is empty again.
**The three `unlock` units on the tier-2 list (DL-694; after #1078 their lines are `:282`, `:426`, `:441`):**
| Unit | Own limit | Readings (push, width, raw / projected) | Raw share of limit | Return-to-P2 trigger (DL-694) | Status |
|---|---|---|---|---|---|
| `unlock:282` (was `:210`: "an input changed after the unlock clears every figure but not BO; a Recalculate brings the estimate back to Prepared") | `slow()` **90 s** | #1078's run (PR, draws low and `0.960` [tablet]): [tablet] 18.9 / 32.5 s; `bf40bb4f` (as `:210`): [tablet] 13.6, [desktop] 14.8, [mobile] 9.9 raw | 21 % at most | a time-out-mode attempt-1 failure, or 85 s raw or more | tier 2 |
| `unlock:426` (was `:354`: DEF-170, an approval cancelled in another window) | 30 s default | #1078's run: [tablet] 16.6 / 28.5 s; `bf40bb4f` (as `:354`): [tablet] 12.9, [desktop] 18.1 (25.5 s projected at draw 1.172, ordinary), [mobile] 13.8 raw | 60 % at most | a time-out-mode attempt-1 failure, or 25 s raw or more | tier 2 |
| `unlock:441` (was `:369`: DEF-170, an estimate ignored in another window) | 30 s default | #1078's run: [tablet] 16.2 / 27.8 s; `bf40bb4f` (as `:369`): [tablet] 11.9, [desktop] 15.7 (22.1 s projected), [mobile] 12.7 raw | 52 % at most | a time-out-mode attempt-1 failure, or 25 s raw or more | tier 2 |
A unit drops off the list after two readings in a row at or under its bar (DL-694). **`bf40bb4f` is the first reading after DL-694: all three are under their bars** ([desktop] `:354` 18.1 s is the highest, against 25 s). QA reads the three in every later run. Note: the `bf40bb4f` readings carry the old line numbers (#1078 was not in it).

---
## The three DL-694 `unlock` rows read two of two: `master` push `2d51342f` (CI 48309642043) (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.334; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
**Both readings after DL-694 are at or under every bar, so by DL-694's own rule all three units drop off DEF-206's tier-2 list. Master confirms.** Raw seconds, passing attempt 1 (the push has #1078, so the lines are `:282`, `:426`, `:441`):
| Unit (bar) | `bf40bb4f` (old lines `:210`, `:354`, `:369`) [mobile] / [tablet] / [desktop] | `2d51342f` [mobile] / [tablet] / [desktop] | #1079's PR run (for the record) [mobile] / [tablet] / [desktop] | Reading |
|---|---|---|---|---|
| `unlock:282` (85 s raw; `slow()` 90 s) | 9.9 / 13.6 / 14.8 | 9.8 / 14.5 / 11.9 | 14.4 / 12.3 / 11.3 | under, 2 of 2 |
| `unlock:426` (25 s raw) | 13.8 / 12.9 / 18.1 | 15.8 / 11.6 / 17.3 | 11.1 / 11.6 / 13.2 | under, 2 of 2 |
| `unlock:441` (25 s raw) | 12.7 / 11.9 / 15.7 | 13.2 / 9.2 / 15.6 | 10.1 / 10.9 / 11.9 | under, 2 of 2 |
**Tier 1: none.** No time-out-mode failure; no unit at or over its own limit less 5 s. Units at 25 s raw or more on the push: `estimate-tree:950` [mobile] 28.8 s (`slow()` 90 s: 32 %) and `estimate-save:304` [tablet] 26.9 s (file-level 60 s: 45 %; draw 0.957, ordinary; in the umbrella table). On #1079's run: `estimate-tree:906` [mobile] 26.9 s (the same `slow()` unit after #1079 moved it up 44 lines; draw 0.505, low). **Other prints:** `leave-guard-history` highest 16.4 s, no failure. DEF-206 stays P3 (the umbrella rows still await the hardening window).

---
## DL-696 (3): the `unlock` rows judged on PROJECTED time (the earlier "two of two, drop off" is SUPERSEDED); `:426` [desktop] joins tier 2; third reading on `0a3266f2` (9 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.335; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
**Correction.** The section above ("read two of two", `2d51342f`) judged raw seconds against the bar and proposed that all three units drop off. DL-696 (3) rules the bar is **25 s projected** (raw x 1.65 / draw), so that proposal is withdrawn. Rule applied: a reading passes if its projection is at or under 25 s (a low-draw pass counts); a miss at an ordinary draw (0.9 or more) counts and restarts the count; a miss at a low draw counts neither way.
**Draws used (the shard-width median ratio where each width's `unlock` lines ran):** `bf40bb4f`: [mobile] 0.743 (shard 2), [tablet] 0.727 (shard 4), [desktop] 1.172 (shard 5). `2d51342f`: [mobile] 0.759 (shard 2), [tablet] 0.682 (shard 4), [desktop] 0.894 (shard 5). `0a3266f2`: [mobile] 0.739 (shard 2), [tablet] 0.583 (shard 4), [desktop] 0.816 (shard 5). Master's thresholds (DL-696 (3)) are reproduced exactly from the [tablet] raw times.
| Row (tier-2 width) | `bf40bb4f` (raw s, draw, projected, verdict) | `2d51342f` | `0a3266f2` | Count and verdict |
|---|---|---|---|---|
| `unlock:282` [tablet] | 13.6, 0.727, 30.9: low-draw miss, neither | 14.5, 0.682, 35.1: low-draw miss, neither | 11.3, 0.583, 32.0: low-draw miss, neither | 0 of 2; STAYS |
| `unlock:426` [tablet] | 12.9, 0.727, 29.3: low-draw miss, neither | 11.6, 0.682, 28.1: low-draw miss, neither | 8.0, 0.583, 22.6: low-draw PASS, counts | 1 of 2; STAYS |
| `unlock:441` [tablet] | 11.9, 0.727, 27.0: low-draw miss, neither | 9.2, 0.682, 22.3: low-draw PASS, counts | 7.5, 0.583, 21.2: low-draw PASS, counts | **2 of 2 in a row (`2d51342f`, `0a3266f2`); drops off, QA proposes, master confirms** |
| **`unlock:426` [desktop] (JOINS tier 2)** | **18.1, 1.172 (ordinary), 25.5: MISS, counts** | 17.3, 0.894 (low, just under 0.9), 31.9: low-draw miss, neither | 13.0, 0.816, 26.3: low-draw miss, neither | 0 of 2 after the real miss; STAYS |
**Which width the "`:426` max 17.3 s" was:** [desktop] on `2d51342f` (and 18.1 s [desktop] on `bf40bb4f`). **Rule of DL-696 (3): a width enters the list only if it projects over 25 s at an ordinary draw; `:426` [desktop] on `bf40bb4f` does (18.1 x 1.65 / 1.172 = 25.5 s), by 0.5 s.** It is a tier-2 entry only: raw 18.1 s is far from the return-to-P2 triggers (a time-out-mode attempt-1 failure; `:426` or `:441` at 25 s raw or more; `:282` at 85 s raw or more). **No other width at any push projects over 25 s at an ordinary draw** (the only other ordinary draw is `bf40bb4f` [desktop]: `:282` 20.8 s and `:441` 22.1 s, both pass). The remaining misses are all at low draws (mobile and desktop of `2d51342f` and `0a3266f2`: `:426` and `:441` between 26.3 and 34.3 s) and count neither way; `:282` [desktop] at 12.4 s raw projects 25.1 s at 0.816 (low). Highest raw on `0a3266f2`: 15.0 s (`:426` [mobile]).
**`0a3266f2` (CI 48358278328, clean):** tier 1 none; units at 25 s raw or more: `estimate-tree:638` [mobile] 28.3 s and `estimate-tree:906` [mobile] 32.9 s (both `slow()`, 90 s; 31 % and 37 %; draw 0.690). DEF-206 stays P3.

---
## The `unlock` rows on the `master` push `41a4741c` (CI 48438649621, failed on DEF-210 alone) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.336; streamed, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
Shard-width draws where the lines ran: [mobile] 0.903 (shard 2, ordinary by 0.003), [tablet] 0.889 (shard 4, low), [desktop] 1.143 (shard 5, ordinary). Raw seconds, projected (raw x 1.65 / draw), verdict (DL-696 (3)):
| Row | [mobile] | [tablet] | [desktop] |
|---|---|---|---|
| `unlock:282` | 17.6, 32.2: **MISS at an ordinary draw** | 16.2, 30.1: low-draw miss, neither | 15.7, 22.7: pass |
| `unlock:426` | 14.3, 26.1: **MISS at an ordinary draw** | 15.0, 27.8: low-draw miss, neither | 14.9, 21.5: pass (first pass of `:426` [desktop] since its real miss on `bf40bb4f`: 1 of 2) |
| `unlock:441` | 13.3, 24.3: pass | 12.0, 22.3: low-draw pass (a third counting pass of `:441` [tablet]: it stays off the list) | 14.0, 20.2: pass |
**Two widths join the tier-2 list by DL-696 (3):** `unlock:282` [mobile] (32.2 s) and `unlock:426` [mobile] (26.1 s), both at a draw of 0.903, which is ordinary by 0.003. Both are tier 2 only: raw 17.6 s against the 85 s trigger for `:282` and 14.3 s against the 25 s trigger for `:426`. No return to P2. Tier 1: none. Units at 25 s raw or more: `download-marker.spec.ts:54` [desktop] 25.2 s and `:82` 27.4 s (both `slow()`, 90 s: 28 % and 30 %), `estimate-tree.spec.ts:906` [mobile] 29.1 s (`slow()`) and `estimate-autosave.spec.ts:47` [tablet] 29.6 s (file-level 60 s: 49 %). DEF-206 stays P3.

---
## The `unlock` rows on `master` push `02242e95` (CI 48443646461, clean): `:426` [desktop] drops off (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.337; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
Draws where the lines ran: [mobile] 0.731 (shard 2), [tablet] 0.639 (shard 4), [desktop] 0.889 (shard 5); all low. Raw s, projected, verdict (DL-696 (3)):
| Row | [mobile] | [tablet] | [desktop] |
|---|---|---|---|
| `unlock:282` | 11.1, 25.1: low-draw miss, neither | 11.0, 28.4: low-draw miss, neither | 10.9, 20.2: pass |
| `unlock:426` | 13.7, 30.9: low-draw miss, neither | 10.3, 26.6: low-draw miss, neither | 10.9, 20.2: pass: **2 passes in a row (`41a4741c` 21.5 s, `02242e95` 20.2 s) after the real miss on `bf40bb4f`; drops off, QA proposes, master confirms** |
| `unlock:441` | 12.2, 27.5: low-draw miss, neither | 9.5, 24.5: pass | 9.7, 18.0: pass |
**Tier-2 list now (QA's count):** `:282` [tablet] 0 of 2; `:282` [mobile] 0 of 2 (its real miss was `41a4741c`); `:426` [tablet] 1 of 2; `:426` [mobile] 0 of 2 (its real miss was `41a4741c`); `:426` [desktop] drops off (proposed); `:441` off since `0a3266f2`. **No raw trigger** (highest raw 13.7 s). Tier 1: none. Units at 25 s raw or more: `estimate-tree:906` [mobile] 31.3 s (`slow()`, 90 s). DEF-206 stays P3.

---
## The `unlock` rows on `master` push `88f44441` (CI 48449399058) (10 Dec 2026 UTC; recorded by qa-engineer; test plan 0.3.338; the shard logs streamed through grep, none saved; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
Draws where the lines ran: [mobile] 0.759 (shard 2), [tablet] 0.688 (shard 4), [desktop] 0.817 (shard 5); all low. All attempt 1. Raw s, projected, verdict (DL-696 (3)):
| Row | [mobile] | [tablet] | [desktop] |
|---|---|---|---|
| `unlock:282` | 11.6, 25.2: low-draw miss, neither | 17.1, 41.0: low-draw miss, neither | 10.1, 20.4: pass |
| `unlock:426` | 13.2, 28.7: low-draw miss, neither | 12.1, 29.0: low-draw miss, neither | 12.1, 24.4: pass |
| `unlock:441` | 12.6, 27.4: low-draw miss, neither | 9.6, 23.0: pass | 9.3, 18.8: pass |
**Tier-2 list (QA's count):** `:282` [tablet] 0 of 2 and `:282` [mobile] 0 of 2 (no pass since their misses; neither way here); `:426` [tablet] 1 of 2 (a pass on `0a3266f2`, neither since) and `:426` [mobile] 0 of 2. No row changes. **No raw trigger** (highest raw 17.1 s, `:282` [tablet], against 85 s). Tier 1: none. Units at 25 s raw or more: `estimate-tree:906` [mobile] 31.2 s (`slow()`, 90 s) and `estimate-save:304` [mobile] 26.1 s (file-level 60 s: 44 %). DEF-206 stays P3.

## Return to P2 (tier 1) on `c16257db`, and the readings of `28c69084` (10 Dec 2026 UTC; qa-engineer; test plan 0.3.339; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan: shard-width median ratio against baseline run 47597107820)
**Master's ruling (DL-711 as relayed, 10 Dec 2026): the return stands; P2, Sev-3 Test, not a pre-G8 must-fix.** Drop-out: two consecutive `master` pushes with the unit under 25 s raw at that width. At the frozen-head declaration, any tier-1 unit neither cut nor dropped out goes to master and is named in the G8 recommendation as an open Sev-3 under RISK-051. Jira AQP-573 is set to High.

**What fired.** DL-694's trigger ":426 or :441 at 25 s raw or more": `unlock.spec.ts:427` (the old :426, +1 line) [desktop] **29.4 s raw** on `c16257db` (shard 5, draw 1.538, the highest draw I have recorded; projected 31.5 s), limit 30 s (default; no `slow()`, no `setTimeout`, read at `c16257db`). The same unit read 16.1 s on `28c69084` (shard 5, draw 1.129). Nothing timed out (0 `Test timeout of` in all five shards of both pushes).

| Unit (limit) | `28c69084` [desktop] / [tablet] / [mobile] raw (projected) | `c16257db` [desktop] / [tablet] / [mobile] raw (projected) |
|--------------|------------------------------------------------------------|------------------------------------------------------------|
| `unlock:282`/`:283` (`slow()`, 90 s) | 13.2 (19.3) / 12.2 (29.1) / 9.0 (22.5) | 23.2 (24.9) / 16.4 (29.2) / 16.1 (29.0) |
| `unlock:426`/`:427` (30 s) | 16.1 (23.5) / 11.4 (27.2) / 11.6 (29.0) | **29.4 (31.5)** / 15.2 (27.0) / 15.6 (28.1) |
| `unlock:441`/`:442` (30 s) | 16.2 (23.7) / 10.5 (25.0) / 11.1 (27.7) | 19.9 (21.3) / 13.5 (24.0) / 13.5 (24.3) |

The :282/:283 raw maximum is 23.2 s against its 90 s limit (DL-694's 85 s trigger is far off).

**Folded in (DL-711 (b); no new DEF).** Three more default-30 s units read 25 s raw or more on `c16257db` [desktop], shard 5 (draw 1.538), all passing attempt 1: `remove-price.spec.ts:111` 26.2 s (projected 28.1; [tablet] 15.8 s, [mobile] 20.5 s), `ignore-restore.spec.ts:385` 26.6 s (28.5; [tablet] 10.7 s, [mobile] 11.8 s), `estimate-tree-names.spec.ts:426` 26.4 s (28.3; timing only, the axe flake stays under DEF-161). They are tier 1 under this record, with the drop-out term above.

**Within their own limits, not tier 1** (raw, `c16257db`): `estimate-form:342` 26.0 s (`slow()`, 90 s), `estimate-save:305` 27.1 s and `estimate-autosave:48` [tablet] 25.5 s (60 s file level), `estimate-tree:639` 45.2 s and `:907` 32.1 s / 30.6 s (`slow()`), `auth.setup` up to 47.5 s (180 s). On `28c69084` the 25 s raw list (all at draws under 1.13) was: `download-marker:54`/`:82` [mobile] 25.1 / 25.0 s, `estimate-form:341` [mobile] 26.8 s, `estimate-picture:241` [tablet] 27.0 s, `estimate-save:304`/`:353` [tablet] 25.9 / 25.5 s, `estimate-tree:638` [mobile] 28.5 s, `:906` 31.1 / 40.6 s, `auth.setup:178` up to 38.6 s; I did not check the limits of `download-marker:54`/`:82` (draw 0.802, a low draw, so nothing is counted from them).

**Cause reading (for master; not a finding).** Same-unit median ratios of `c16257db` over `28c69084`: [tablet] 0.94, [mobile] 0.90, **[desktop] 1.29**; `88f44441` to `28c69084` already read [desktop] 1.26 slower, before the CSP watch existed; the setup units (no CSP fixture) ran 1.30 slower on shard 5. So I read it as runner variance with desktop shard 5 as the hot spot. The CSP watch is not shown to be the cause and not proven free (DL-711 (c): #1086's note measures it).

## First drop-out reading on `20e0d6a4` (CI 48472083674) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.340; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
Under DL-711's drop-out term (two consecutive `master` pushes with the unit under 25 s raw at that width) every tier-1 unit read **under 25 s raw at every width** on `20e0d6a4`; no unit of this record's tier 1 is in the push's 25 s raw list. This is the **first** of two readings; it does not drop anything out yet. Raw seconds, [desktop] / [tablet] / [mobile] (draw shown for the desktop shard 5: 0.718, a fast shard, so the readings are raw, not projected):

| Unit | [desktop] | [tablet] | [mobile] |
|------|-----------|----------|----------|
| `unlock:427` (30 s) | 11.8 (was 29.4) | 19.0 | 11.9 |
| `remove-price:111` | 12.6 (was 26.2) | 19.4 | 15.0 |
| `ignore-restore:385` | 12.0 (was 26.6) | 14.7 | 14.6 |
| `estimate-tree-names:426` (timing) | 9.1 (was 26.4) | 14.2 | 16.4 |

Also on this push (own limits): `unlock:283` [tablet] 23.9 s (`slow()`, 90 s); `download-marker:55` 24.5 / 16.0 / 25.8 s and `:83` 26.6 / 20.7 / 29.1 s ([desktop] / [tablet] / [mobile]; both cases are `test.slow()`, so 90 s); `estimate-save:305` 28.9 / 25.0 / 25.0 s and `:354` [desktop] 29.9 s, `estimate-picture:116` [tablet] 35.2 s and `:132` 25.2 s (60 s file level). All attempt 1; 0 `Test timeout of`. The five shards ran fast on this push: draws [desktop] 0.718, [tablet] 0.773 to 0.976, [mobile] 0.737 to 0.805 (shard 5 finished in 14 min against 30 min on `c16257db`), which fits the runner-variance reading of `c16257db`.

## Readings on `cfa639c6` and `e441cb92`; tier 2 again (DL-717) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.341; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
**Master's ruling (DL-717, 10 Dec 2026): back to TIER 2, P3 (Jira Medium); Sev-3 Test unchanged.** The unlock hook cut is no longer owed before G8 and stays a tier-2 option. **The return triggers STAND on every run up to and including the frozen head's regression of record** (DL-694, DL-675 (3), and this record's raw clause). Jira AQP-573 is set to Medium.

**Readings.** The second drop-out reading (`cfa639c6`, CI 48475945727) and a third (`e441cb92`, CI 48479376588) found no unit of the former tier 1 at 25 s raw or more. Raw seconds, [desktop] / [tablet] / [mobile]:

| Unit | `cfa639c6` | `e441cb92` |
|------|------------|------------|
| `unlock:427` (30 s) | 10.8 / 14.4 / 11.7 | 15.3 / 18.6 / 10.8 |
| `remove-price:111` | 12.6 / 18.5 / 13.6 | **22.1** / 16.0 / 15.6 |
| `ignore-restore:385` | 10.2 / 10.1 / 10.5 | 20.0 / 14.2 / 9.1 |
| `estimate-tree-names:426` (timing) | 9.4 / 11.9 / 11.6 | 15.8 / 10.9 / [mobile] 9.2 (attempt 1 failed, see DEF-161) and 10.8 on the retry |

The `e441cb92` push ran slower on the [desktop] shard 5 (draw 1.189), and `remove-price:111` [desktop] read 22.1 s raw, 2.9 s under the trigger. No other unit of this record read 25 s raw or more except units inside their own limits: `download-marker:55` [desktop] 25.4 s and `:83` 26.4 s (`slow()`, 90 s), `estimate-leave-loading:376` [desktop] 25.8 s and `:403` [tablet] 28.5 s (60 s file level), `estimate-tree:907` [desktop] 28.9 s and [mobile] 29.1 s (`slow()`). 0 `Test timeout of` on either push.

## Reading on frozen head `4a9b59d3` (CI 48483669879) (10 Dec 2026 UTC; qa-engineer; test plan 0.3.342; CI job logs read with `gh`; nothing run, no local browser (DL-233); no kill by name (DL-629 (3)); draws as in the test plan)
No return trigger fired (DL-717 stands through the frozen head's regression of record). Raw seconds [desktop] / [tablet] / [mobile]: `unlock:427` 16.8 / 10.2 / 9.7; `remove-price:111` 20.8 / 16.9 / 15.1; `ignore-restore:385` 19.1 / 11.3 / 9.1; `estimate-tree-names:426` 20.8 / 12.6 / 10.2 (attempt 1 passed). The only units at 25 s raw or more were `estimate-tree:639` [desktop] 31.2 s and `:907` [mobile] 28.6 s, both `slow()` (90 s). 0 `Test timeout of`. Tier 2, P3 unchanged.
