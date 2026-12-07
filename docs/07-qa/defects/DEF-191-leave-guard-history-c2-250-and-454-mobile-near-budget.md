# DEF-191: `leave-guard-history.spec.ts:250` (c2, "two row links in quick succession") [mobile] passed attempt 1 at 29.1 s raw (97 % of its 30 s budget) on `master` `3098c9ec` at draw 0.94; `:454` (the u2 case of the DL-488 group) at 27.4 s joins it

> **Logged 2026-12-07 by qa-engineer on master's DL-627 (1).** Read only: CI job logs read with `gh`; nothing was run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | DEF-174 slice 3b (#938) / W-938: the history, guard and island path of the Lead's page; DL-487 c2 and DL-488 (QLT-845-19) |
| Severity | **Sev-3 Moderate, provisional** (master's DL-627 (1)): a test at 97 % of its budget at a normal draw; a shard about 3 % slower times it out on `master`. Master grades |
| Priority | P2 (it is on the release head; RISK-031's clean-push count is exposed) |
| Type | **Test probable, DEF-184's class (a test over its budget); product not excluded** until the check below is read by master |
| Status | **WIDENED to `leave-guard-history.spec.ts` [mobile] (master's DL-632 (b), 7 Dec 2026): c1 `:223`, c1 `:238` and DL-434 `:997` join c2 and u2 (off RISK-031); Sev-3, type Test, P2; owner #938's developer (the c2 PR next, then c1 and `:997`).** Earlier: **New / Open (2026-12-07). The test-only fix MAY START (master's DL-628); no product hold.** Fix by #938's developer; master's word before the squash |
| Found by / date | the standing read of `master` push 47817520503, qa-engineer, 2026-12-07 |
| Build / commit | `master` `3098c9ec` (#991's squash; the file is #938's) |
| Environment | GitHub-hosted runner, Stage 12 shard 1 (job 146623345613), `next dev`, Chromium at [mobile] (360 px) |
| Jira / GitHub | Jira **AQP-557** (priority Medium; "relates to" AQP-550 (DEF-184) and AQP-540 (DEF-174)). **GitHub #996** (created through the `gh` CLI on 7 Dec 2026, after the GitHub MCP returned 403; labels bug, sev-3, ai-delivery, final-review). Labels (Jira): `ai-delivery`, `aiid-DEF-191`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `near-budget`, `hardening-window`, `final-review`, `watch-w938` |

## Steps to Reproduce (CI only)
Run `tests/e2e/leave-guard-history.spec.ts` at [mobile] on a `master` push on a shard a little slower than shard 1 of `3098c9ec`. c2 (`:250`): an assigned estimate, two row links pressed in quick succession (the page resolves to the last one), typing there, Back and "Leave without saving" land exactly on the page before. `:454`: the u2 case of the "DL-488 u2, u3, u4 (QLT-845-19)" group, "the unarmed superseded link: clean page, row 1's read held, row 1 pressed, then row 1.1, released, typed: Back asks, Keep editing keeps row 1.1 and the text, Leave lands on the queue". (The brief called `:454` "u4"; the case at `:454` is titled u2, and `:458` is u3.)

## Expected Result
Each case passes attempt 1 well inside its 30 s budget on a normal shard (DEF-184's rule: at or under 25 s projected to 1.65).

## Actual Result
`master` push 47817520503, attempt 1, shard 1, draw 0.94 (against 25 s): c2 `:250` **29.1 s** raw (**50.9 s** projected); `:454` **27.4 s** raw (**47.9 s** projected). Both passed attempt 1 (no failure). Same file, [tablet] and [desktop]: c2 18.1 s and 17.1 s. A raw near-miss at a normal draw (DL-627 (1)).

## Before and after #938 (97869b2e), raw per unit of draw, [mobile] (DL-627 (1); records-only check)
Shard 1 in every run; draw by DL-599 (4) (spec `leave-guard-history` excluded, against `bb719000`); per-draw = raw time / draw; cases matched by title (the lines moved).

| Push | Product | shard 1 draw | c2 raw | c2 per draw | u2 `:454` raw | u2 per draw |
|------|---------|--------------|--------|-------------|----------------|-------------|
| `def433de` (47738873159) | before #938 | 1.000 | 25.9 s | 25.9 | 21.5 s | 21.5 |
| `41f021d1` (47747242415, docs) | before | 0.882 | 17.0 s | 19.3 | 17.6 s | 19.9 |
| **`e2a2670e` (47750315333)** | before | 0.974 | 23.1 s | **23.7** | 21.3 s | **21.9** |
| **`e8c43255` (47755553552)** | before | 0.638 | 16.5 s | **25.9** | 14.9 s | **23.4** |
| `97869b2e` (47768250888, #938) | after | 0.759 | 19.9 s | 26.2 | 15.4 s | 20.3 |
| `202c3633` (47780251687) | after | 1.074 | 26.3 s | 24.5 | 28.1 s | 26.2 |
| `3098c9ec` (47817520503) | after | 0.940 | 29.1 s | 30.9 | 27.4 s | 29.1 |

**Master's measure (the last two pushes before #938, bold, against the pushes after it):** c2 before 24.8, after 27.2 (mean of three; median 26.2): **+10 %** (+6 % on the median). u2 before 22.7, after 25.2 (median 26.2): **+11 %** (+16 % on the median). With all four "before" pushes: c2 23.7, +15 %; u2 21.7, +16 %. **Neither case rose 30 % or more per unit of draw across #938 by any of these aggregates, so a product slowdown on the row-link path is NOT indicated by this check, and the check does not by itself bar a test-only cut.** For master's reading, stated plainly: **single readings do touch 30 %**: the highest after reading against the lower before reading is c2 30.9 against 23.7 (**+30.4 %**), u2 29.1 against 21.9 (**+33 %**); against the highest before reading they are +19 % and +24 %. Points that bear on it: (1) #987 and #991 changed tests only, so `97869b2e`, `202c3633` and `3098c9ec` run the same product code, and their three readings of the same case already spread 24.5 to 30.9 (c2) and 20.3 to 29.1 (u2) per draw; the four before-#938 readings spread 19.3 to 25.9 and 19.9 to 23.4. (2) The reading at `e8c43255` is at a low draw (0.638), where per-draw figures overstate a case with a large fixed cost (DL-623 note), so the before figure there is, if anything, high. (3) Only the last reading (`3098c9ec`) is far above the rest; QA does not read a trend from one point. **QA does not rule; master reads it** (DL-627 (1)). If master reads it as a rise, the developer brings it to master before any test cut.

## Fix route (master's DL-627 (1); DEF-184's rule as in DL-618 (d))
Test-only; **no change to the time-out, `slow()`, retries, expect waits or any assertion.** **c2: setup cuts only**, because two row links in quick succession are what the case tests and its sequence must not be split. **`:454` may take a setup cut or a split that keeps its assertions.** Target: each case at or under 25 s projected at 1.65 on the fix PR's run, read per DL-623. S-PROJ projections in the PR for every case it adds or changes; no `src`, no `ci.yml`; fully green CI; master's word before the squash. Owner: #938's developer, after #993 squashed (`0ca34666`). W-938 watches both cases.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged (Jira AQP-557, GitHub #996) | qa-engineer | 2026-12-07 | this record; DL-627 (1) |
| Before/after-#938 comparison | qa-engineer | 2026-12-07 | the table above: +10 % and +11 %, under 30 %; master reads |
| Fixed (test-only; setup cuts only for c2; setup cuts or a hook for u2; sequences kept; projections shown in the PR) | #938's developer | | |
| Master's word before the squash | master | | |
| Verified (each case at or under 25 s projected at 1.65 on a `master` push, attempt 1, at the three widths) | qa-engineer | | |

## Master's DL-628 on the before/after-#938 check (recorded by QA) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.285; records only)
**The test-only fix MAY START; no product hold.** Master reads DL-627 (1)'s test as "rose by 30 % or more per unit of draw across #938", pushes before against pushes after, not one reading against another; by every aggregate the rise is well under 30 % (c2 +10 %, +6 %, +15 %; u2 +11 %, +16 %, +16 %). The single-reading figures that touch 30 % are inside the noise of the table itself: the three pushes after #938 run identical product code, yet c2 spreads 24.5 to 30.9 per draw (26 %) and u2 20.3 to 29.1 (43 %), and one push (`3098c9ec`) sits far above the rest. **More telling: c2 was already 25.9 s raw at draw 1.000 on `def433de`, before #938**, so this is mainly a test-budget defect, as typed. **Correction accepted: the case at `:454` is u2** (DL-627 said u4; this record already says u2). **Route (DEF-184's rule, DL-618 (d)):** test-only by #938's developer (#993 squashed as `0ca34666`); no `src` or `ci.yml` change; no change to the time-out, `slow()`, retries, expect waits or any assertion. **c2: setup cuts only**; the two row links in quick succession, the typing, Back and "Leave without saving" stay one unbroken sequence in one case. **u2: setup cuts, or moving its set-up into a hook** (bounds shown as in DL-626); its sequence stays in one case, and if u2 is in a `serial` group with u3 and u4 the group's mode and order are unchanged. Target: each changed case, and any hook, at or under 25 s projected at 1.65 on the fix PR's run, read per DL-623; fully green CI; master's word before the squash. **The +10 to +16 % is kept as data, not a hold:** QA adds it to DEF-184's cause-step notes and to the material for the §9 (3) performance review (done: see DEF-184's file). **Product trigger:** if, after the fix, c2's or u2's per-draw time (the whole case, or the part that stays in the case) is **30 % or more above its four-push "before" mean (c2 23.7, u2 21.7) on two `master` pushes**, it comes to master as a product check on the row-link path. W-938 watches both cases.

## The RED `master` push 47825541076 (`0ca34666`), attempt 1: c2 failed both attempts; c1 and DL-434 `:997` checked against DL-630 (c)(3) (7 Dec 2026 UTC; qa-engineer; test plan 0.3.286; read from CI job logs with `gh`, nothing run, no local browser, DL-233; placed per master's DL-630 (c), grades unchanged)
**c2 `:250` [mobile]: attempt 1 30.2 s (13:32:11Z), retry failed 31.4 s (13:32:47Z); no error text (the job was cut before the summary).** Shard 1 draw 1.14 (3098c9ec 0.94). It is DEF-191's own case: DEF-191's record now has c2 failing both attempts on a push at a draw of 1.14, 29.1 s raw passing at 0.94 on `3098c9ec`, 26.3 s at 1.07 on `202c3633`, 25.9 s at 1.00 on `def433de`. **`:454` (u2) passed attempt 1 at 28.5 s** (97 % of the budget less 1.5 s; per draw 25.0 against 29.1 on `3098c9ec`). **Master's DL-630 (c)(3) check, c1 `:223`, c1 `:238` and DL-434 `:997` [mobile], raw on the last three clean `master` pushes** (`41f021d1`, `e8c43255`, `3098c9ec`; shard 1 draws 0.88, 0.64, 0.94): `:223` **18.7 / 15.1 / 19.6 s**; `:238` **18.4 / 19.1 / 22.4 s**; `:997` **19.6 / 15.4 / 20.0 s**. **None is at 25 s raw at a draw near 1.0 on a clean push, so by the rule they do not join DEF-191 and are draw victims under RISK-031.** On this push they failed both attempts at 30.2 / 31.9 s, 31.3 / 32.8 s and 31.2 / 31.9 s. **For master, plainly (the rule counts clean pushes only):** on the pushes that were not clean but at a draw near 1.0 the same cases read, as attempt-1 passes, `:223` 22.7 s (`def433de`, 1.00) and 22.0 s (`e2a2670e`, 0.97), 24.8 s (`202c3633`, 1.07); `:238` **25.5 s** (1.00), **26.0 s** (0.97), 23.7 s (1.07); `:997` 22.5 s (1.00), 21.9 s (0.97), **27.9 s** (1.07). Counting every `master` push of 7 Dec, `:238` reaches 25 s raw near draw 1.0 twice and `:997` once. **No change to DEF-191's scope or grade by QA.** Also on this push, [mobile] `leave-guard-history` had ten other cases at 25.6 to 29.7 s raw (`:1279` 29.7, `:277` 28.3, `:1134` 28.1, `:1241` 27.7, `:1093` 27.6, `:837` 26.9, `:1113` 26.7, `:1126` 25.9, `:1259` 25.6, with `:454` above), against two at 25 s or more on `3098c9ec`. Product trigger of DL-628 (c2 or u2 per-draw time 30 % or more above the before mean, c2 23.7, u2 21.7, on two `master` pushes): c2 this push is not a reading (it failed); u2 25.0 per draw is +15 %.

## DL-632: widened to leave-guard-history [mobile]; the list of the cases over 25 s projected (7 Dec 2026 UTC; qa-engineer; test plan 0.3.287; master's DL-632; records only, CI job logs read with `gh`, nothing run, no local browser, DL-233)
**Scope now:** the file at [mobile]: c2 `:250`, u2 `:454` (DL-631: the u2 fix in #994 as a partial fix; c2 in a second PR with the c3b pattern, DL-631 (b)), and now **c1 `:223`, c1 `:238` and DL-434 `:997`** (failed both attempts on `0ca34666`, 30.2 / 31.9, 31.3 / 32.8 and 31.2 / 31.9 s), no longer under RISK-031 (DL-630 (c) (3) had placed them there pending this read). Sev-3, type Test, P2. **Fix route as in DEF-158 (DL-632 (b) (2)):** test-only; no time-out, `slow()`, retry, expect-wait or assertion change; setup cuts, a hook (serial group on one page) or a split that keeps every assertion; **quick-press and held-read sequences stay unbroken in one case (c1 as c2)**; each changed case and any hook at or under 25 s projected (DL-623); TIMING-TEMP lines in the PR, removed before the squash; master's word before each squash. **Order:** the cases that failed both attempts first (c1 `:223`, `:238`, c2, `:997`), then the rest by worst projection. **Every [mobile] case of the file projecting over 25 s at 1.65 on the clean `3098c9ec` push (shard 1 draw 0.938), worst first (30 of 51; the other 21 project at or under 25 s):**
| Case (3098c9ec line) | Raw s | Projected s (x 1.65 / 0.938) | On 0ca34666 attempt 1 |
|------|------|------|------|
| `:250` c2: two row links in quick succession resolve to the last one; typing ... | 29.1 | 51.2 | **failed** 30.2 s |
| `:454` u2 (the unarmed superseded link): clean page, row 1's read held, row 1... | 27.4 | 48.2 | passed 28.5 s |
| `:1279` PF-23a: three rows chosen by their links, then Back with nothing typed... | 24.4 | 42.9 | passed 29.7 s |
| `:1134` "Save draft and leave" saves what was typed and leaves the page... | 23.8 | 41.9 | passed 28.1 s |
| `:1126` "Leave without saving" leaves the page: the one before is shown... | 23.2 | 40.8 | passed 25.9 s |
| `:1113` Back, then "Save draft and leave": the queue, and the typed text is sa... | 22.7 | 40.0 | passed 26.7 s |
| `:1259` (ix) the Engineer's page, armed, a section-strip link: no entry is add... | 22.5 | 39.6 | passed 23.2 s |
| `:238` "Leave without saving" lands exactly on the page before... | 22.4 | 39.4 | **failed** 31.3 s |
| `:1138` "Keep editing" keeps the guard armed: the page stays, the text stays, ... | 21.9 | 38.5 | passed 21.5 s |
| `:1241` (vii) the rates-changed notice's link, pressed with Enter with the gua... | 21.4 | 37.7 | passed 27.7 s |
| `:1259` (ix) the Engineer's page, armed, a section-strip link: no entry is add... | 21.2 | 37.3 | passed 25.6 s |
| `:277` c3a: a row link, then Back with nothing typed, lands exactly on the pa... | 21 | 37.0 | passed 28.3 s |
| `:1214` (viii) the skip link, with the guard armed: no entry is added, and the... | 21 | 37.0 | passed 22.3 s |
| `:997` u2 on a Prepared estimate: the unarmed superseded link, then Back asks... | 20 | 35.2 | **failed** 31.2 s |
| `:171` Back, then "Save draft and leave": the queue, with the typed text save... | 19.6 | 34.5 | passed 23.6 s |
| `:223` the new row's address and the typed text are there after Back and "Kee... | 19.6 | 34.5 | **failed** 30.2 s |
| `:837` u6d (QLT-845-32): "Leave without saving" to the queue, the estimate op... | 19.5 | 34.3 | passed 26.9 s |
| `:458` u3: with row 1's read held, no key is accepted into the form (readonly... | 18.6 | 32.7 | passed 20.2 s |
| `:1093` Back, then "Leave without saving": the queue, and no entry further bac... | 18.6 | 32.7 | passed 27.6 s |
| `:1214` (viii) the skip link, with the guard armed: no entry is added, and the... | 18.6 | 32.7 | passed 22.1 s |
| `:1059` u5a, after the hold, on a Prepared estimate: row 1 at ?row=1#row-input... | 18.2 | 32.0 | passed 22.7 s |
| `:1227` (xi) the skip link while the page is still clean, then the first keyst... | 18.2 | 32.0 | passed 18 s |
| `:1241` (vii) the rates-changed notice's link, pressed with Enter with the gua... | 17.9 | 31.5 | passed 23.1 s |
| `:513` u4 (the slow-save case, not DL-488's trap: a row link waits for every ... | 17.6 | 31.0 | passed 21.4 s |
| `:1387` the skip link, then a save that makes the page read itself again (rout... | 17.6 | 31.0 | passed 18.8 s |
| `:744` u4f: the old row's save fails, another row's link is pressed, the dial... | 16.9 | 29.7 | passed 20.5 s |
| `:1102` Back, Back again with the dialog up, then "Leave without saving": the ... | 16.7 | 29.4 | passed 24.4 s |
| `:490` #853 (DL-496 (4)): while row 1's read is held, a key on its way into t... | 15.9 | 28.0 | passed 20.1 s |
| `:161` Back, then "Leave without saving": the queue, not the earlier row of t... | 15.4 | 27.1 | passed 17.9 s |
| `:1227` (xi) the skip link while the page is still clean, then the first keyst... | 14.3 | 25.2 | passed 16.5 s |
(Rows that share a line number are the file's parametrised cases, told apart by title.)

## Attempt 2 of 47825541076: the five named cases at draw 1.00 (7 Dec 2026 UTC; qa-engineer; test plan 0.3.287; read from the CI job log of attempt 2 with `gh`, nothing run, no local browser, DL-233)
attempt 2 of run 47825541076 (shard 1 job 146701714812, 14:18:13Z to 14:53:30Z, `success`: 723 passed, 22 skipped, 1 flaky, 34.3 min; shards 2 to 4 and Stages 1 to 11b carried from attempt 1; the run is `success`; draw 1.00 against `bb719000`, 602 matched cases, q25 0.89, q75 1.14; per test 1.07 times `3098c9ec` and 0.89 times attempt 1). **All 51 `leave-guard-history` [mobile] cases passed attempt 1.** The named cases, raw (projected at 1.65): **c1 `:223` 25.6 s (42.2), c1 `:238` 28.0 s (46.2), c2 `:250` 23.4 s (38.6), u2 `:454` 23.0 s (37.9), DL-434 `:997` 24.7 s (40.8)**. At a draw of 1.00 c1 `:238` is 28.0 s (93 % of the budget) and c1 `:223` 25.6 s: both are at or over the 25 s raw line of DL-630 (c) (3) at a draw near 1.0, on a re-run (not a clean push, so it is not that rule's count; DL-632 had already moved c1 and `:997` into this record). Four cases of the file are at 25 s or more raw (`:238` 28.0, `:223` 25.6, `:1279` 26.3, `:1138` 25.7). The c2 reading at draw 1.00 (23.4 s, 38.6 projected) is under the "before" mean of 23.7 per unit of draw (DL-628's product trigger base).
