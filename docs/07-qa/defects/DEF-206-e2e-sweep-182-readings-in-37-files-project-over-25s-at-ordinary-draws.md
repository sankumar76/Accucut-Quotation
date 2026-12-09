# DEF-206: QA's one-time E2E sweep (DL-662 (4)): 182 readings on 125 spec lines in 37 files project over 25 s at ordinary draws on the `master` push of `033b7f40` and one PR run; 75 readings over 30 s; all passing attempt 1; type Test (budget, DEF-184 class), Sev-3, P2 (DL-655)

> **Logged 2026-12-08 by qa-engineer** under master's DL-662 (4): on QA's next `master` push read, project every E2E unit once (records only, nothing run) and place any unit over 25 s at a draw of 0.9 or more that no record holds. Read only: CI job logs read with `gh`; no local browser (DL-233); no kill by name (DL-629 (3)). **Master may regrade, split or close; the policy question below is master's.**

| Field | Value |
|-------|-------|
| Story / AC | None shown to fail: every reading passed attempt 1. Cross-cutting E2E budget (NFR-010 class: the 25 s target and the 30 s test time-out) |
| Severity / Priority | **Sev-3 Moderate / P2** (Jira High) by DL-655's standing rule: 75 readings project over 30 s at draws of 0.9 or more |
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
| File | No record names the file | Lines (reading letter m/t/d + projected s) | Readings | Over 30 s | Max |
|---|---|---|---|---|---|
| `leave-guard-history.spec.ts` | no | :163 m26; :173 m32; :328 m43; :529 m28; :568 m45; :591 m38; :822 m35; :915 m35; :1177 m28; :1211 m37; :1220 m43; :1332 m34 m33; :1345 m28 m32; :1505 m41 | 16 | 12 | 45 |
| `estimate-save.spec.ts` | no | :74 t26 m25; :128 t32 m25; :185 t34 m30; :202 t26; :220 t26; :341 t43 d39 m51; :353 t49 d36 m59 | 14 | 8 | 59 |
| `estimate-leave-loading.spec.ts` | no | :117 m28; :179 m26; :316 t33 m41; :350 t31 d26 m38; :402 t38 d27 m40; :459 t31 m35 | 12 | 8 | 41 |
| `estimate-tree.spec.ts` | no | :683 m27; :719 m25; :779 m26; :797 m31; :1202 t28 m27; :1233 m44; :1382 m34; :1406 m35 | 9 | 4 | 44 |
| `mark-quoted.spec.ts` | no | :104 t32 d26 m43; :157 m28; :173 m26; :200 m33; :221 m31 | 7 | 4 | 43 |
| `estimate-review-row-return.spec.ts` | no | :50 t26 m28; :231 t27 m40; :378 t29 m38; :396 t26 m34; :411 m28; :503 m28; :507 t29 m41; :529 t26 m30; :547 m26 | 15 | 4 | 41 |
| `estimate-treatments.spec.ts` | no | :95 t31 m35; :212 t26 m36; :339 m27; :383 m33 | 6 | 4 | 36 |
| `estimate-picture.spec.ts` | no | :131 t29 m31; :227 t26; :241 t33 d34 m34; :397 m29 | 7 | 4 | 34 |
| `cost-details.spec.ts` | no | :310 m26; :342 t26 m33; :400 t32 d25 m45 | 6 | 3 | 45 |
| `part-form-revision-conflict.spec.ts` | no | :146 t31 m42; :171 t30 d27 m44 | 5 | 3 | 44 |
| `estimate-calculate.spec.ts` | no | :155 m36; :185 t27 d28 m43; :215 m31; :250 m27; :308 m26; :316 m27 | 8 | 3 | 43 |
| `estimate-fasteners.spec.ts` | no | :188 t26 d30 m35; :237 t30 d33 m38 | 6 | 3 | 38 |
| `approve-override.spec.ts` | no | :224 d33 m26; :260 m30; :375 t28 d33 m37 | 6 | 3 | 37 |
| `estimate-review.spec.ts` | no | :512 m35; :548 m29; :566 m33 | 3 | 2 | 35 |
| `partform-placeholder.spec.ts` | no | :86 m32; :138 m34; :167 m26 | 3 | 2 | 34 |
| `estimate-tree-plus-menu.spec.ts` | no | :70 t26 m41 | 2 | 1 | 41 |
| `cancel-approval.spec.ts` | no | :76 m29; :141 d27 m27; :209 d30 m30; :257 d28 m36; :283 d25; :315 m26 | 9 | 1 | 36 |
| `estimate-send-back.spec.ts` | no | :111 m26; :186 m33; :291 m29; :305 m26 | 4 | 1 | 33 |
| `formula-editor.spec.ts` | no | :88 m33 | 1 | 1 | 33 |
| `estimate-review-tree-area.spec.ts` | no | :53 m32; :105 m30; :128 m26; :858 m25 | 4 | 1 | 32 |
| `approve-engineer-no-price.spec.ts` | yes | :132 d31 m26 | 2 | 1 | 31 |
| `download-marker.spec.ts` | no | :128 m31 | 1 | 1 | 31 |
| `ignore-restore.spec.ts` | no | :365 m29; :425 m27; :472 m31; :635 m30 | 4 | 1 | 31 |
| `estimate-review-first-paint-move.spec.ts` | yes | :99 m30; :121 m26; :134 d28 | 3 | 0 | 30 |
| `estimate-customer.spec.ts` | no | :128 d30 m28; :167 t27; :207 t26 m27 | 5 | 0 | 30 |
| `estimate-form-sections.spec.ts` | no | :223 t28 m30; :266 m25; :306 t27 m28; :480 d25 m27 | 7 | 0 | 30 |
| `account.spec.ts` | no | :113 m30 | 1 | 0 | 30 |
| `estimate-form.spec.ts` | no | :378 m28 | 1 | 0 | 28 |
| `delete-field.spec.ts` | no | :61 d28 m26 | 2 | 0 | 28 |
| `export.spec.ts` | no | :82 m28 | 1 | 0 | 28 |
| `lead-warning.spec.ts` | no | :165 m28 | 1 | 0 | 28 |
| `unlock.spec.ts` | no | :145 m26 t27; :262 d25; :308 d27 | 4 | 0 | 27 |
| `shell-lazy-load.spec.ts` | no | :152 t27 | 1 | 0 | 27 |
| `estimate-cleared.spec.ts` | no | :161 d26 m27 | 2 | 0 | 27 |
| `admin-handover.spec.ts` | no | :115 d26; :214 d25 | 2 | 0 | 26 |
| `approve.spec.ts` | no | :307 m26 | 1 | 0 | 26 |
| `checkpoints.spec.ts` | no | :284 m26 | 1 | 0 | 26 |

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
