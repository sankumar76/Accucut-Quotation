# QA final review before G8: product-wide pass at H0

| Field | Value |
|-------|-------|
| Author | qa-engineer |
| Date | 2026-12-10 |
| Jira | AQP-1 (Intake) |
| **H0** | `master` `28c6908478e886cc3057a7d34290f40eb3bf1a81` (`28c69084`, #1084, AQP-578). Its push run is CI **48463994515** (success, 03:23Z to 03:53Z), Windows package **48463994557** (success) |
| Master since H0 | `c16257db` (#1085, tests only), `20e0d6a4` (#1088, tests only, squashed 04:27Z). Open at the time of writing: #1090 (type only), #1091 (`src`, QLT-G8-01), #1092 (tests only) |
| Basis | CLAUDE.md section 9 (3); DL-706 (2)(b) and (2)(d); DL-707 (4); the orchestrator's brief |
| Method | Read only. Evidence from the CI logs of the H0 push run (streamed with `gh api`, nothing saved), `git show` and `git grep` at `28c69084` from the records worktree, the Jira records and the PRD. **No browser, no E2E, no `npm ci`, no build, no worktree was run or created.** Every "Pass" below means "the CI run of record at H0 passed that test", not "QA ran it" |
| **Verdict** | **REJECT in the sense of the QA rule, for evidence only; ACCEPT-ready on the automated side.** No automated test fails at H0 and QA found **no new defect**. The rule (an open Sev-1 or Sev-2 exists) still holds because five Sev-1/Sev-2 records wait for hand evidence that no agent can give (section 6). It flips to ACCEPT when those pass or the delivery lead waives them in writing |

## 1. What the automated evidence says at H0

| Check | Result at H0 (run 48463994515) |
|-------|-------------------------------|
| Stages 1 to 11 (lint, type-check, unit, integration, security, acceptance) | success. Vitest, two passes in the log: 609 files / 13,187 tests, and 790 files / 19,107 tests, all passed. No failure |
| Stage 11b (gzip first-load budget, every route) | success. `/estimates/[code]` reads **196,890 B**; the DL-613 ceiling to the G8 release is 197,000 B (CI prints limit 200,000, so master reads this one by hand). **Headroom 110 B.** The next smallest headrooms are `/queue` 4,555 B and `/masters/materials` 7,080 B (against 200,000) |
| Stage 12 E2E, 5 shards, three widths | all five success. **2,924 passed**, 98 skipped, 1 flaky, 0 failed. Per shard: 583, 600, 574, 582, 585 passed. The one flaky case is `estimate-review-tree.spec.ts:169` ED-37 [desktop] (axe, delete dialog open); it passed on retry. That is the document-title half of DEF-161, already open (not edited here) |
| Stage 13 Windows package (Pester) | success. 639 passed, 0 failed, 0 skipped |
| Secret scan, licence check, cost-confidentiality scan | inside Stages 1 to 11; the fan-in "Stages 1 to 11" is success. `canary-scan.spec.ts` (NFR-002: the Engineer sees no cost) 27 tests at each of three widths, all passed |
| Skips (98) | 38 [desktop], 27 [mobile], 33 [tablet]. Most sit in width-gated specs (`estimate-review-tree-area` 28, `estimate-tree-width` 23, `shell` 12, `estimate-tree` 10). I read the file distribution and sampled titles; I did **not** read the skip condition of each of the 98, so "every skip is a by-design width gate" is **Not verified** |
| Nightly (Lighthouse, capacity and latency) | not part of H0. NFR-009/010/011 at the head is reviewer-performance's reading (PRF-G8-01, route B1); QA only dispatches the H1 Nightly if asked |

## 2. Scope

In scope: every Story of the Jira project AQP (128 rows in section 3, grouped by the numbering of the specification), every functional requirement FR-001 to FR-122 that is not Won't or Could (section 4), the non-functional checks QA can read from CI (section 1), and the G8 conditions that sit in QA's lane (section 7). Out of scope: CR-03 and CR-04 (FR-123 to FR-136, planned after hosting release H1), FR-090, FR-092, FR-094 to FR-097 (Won't, Could, parked), real-device and real-mailbox steps (section 5), and the load or latency numbers (reviewer-performance).

Method and limits of the mapping (the same as `final-regression-report.md`): a story is mapped to a test by the story key, `STORY-nn.mm`, `AC-n` and `FR-nnn` that the test header or title cites (`git grep` at `28c69084`). An AC number cited in a file means the file claims it; QA read about 40 of those tests, not all 3,000. Where a story has a fixed numbered list of ACs the table says which are cited. The CR-02 stories carry assumption statements rather than numbered ACs; QA mapped each to its tests by hand (section 3.1).

## 3. AC coverage by Story (128 rows)

Columns: Jira key; story; title; the AC numbers the test headers cite; number of test files citing the story; up to two anchor tests (`tests/` path and line; `[3w]` means an E2E spec run at 360, 768 and 1366 px); result at H0. Every row passed in CI 48463994515; a row has no failing or flaky test (the one flaky case, ED-37, is in section 1).

| Jira | Story | Title | ACs cited in tests (1-n contiguous; +others) | Test files | Anchor tests (file:line) | H0 |
|---|---|---|---|---|---|---|
| AQP-27 | 10.01 | Scaffold, CI, hygiene | 1-10 | 3 | acceptance/aqp-27-database-roles.test.ts:9; acceptance/aqp-27-scaffold.test.ts:21 | Pass (CI) |
| AQP-28 | 10.02 | Design tokens, app shell | 1-10 | 12 | unit/cn.test.ts:9; unit/components-json.test.ts:11 | Pass (CI) |
| AQP-38 | 01.01 | Sign in and out | 1-8 | 19 | e2e/aqp-38-qa.spec.ts:12 [3w]; acceptance/aqp-38-sign-in.test.ts:23 | Pass (CI) |
| AQP-48 | 01.02 | Role enforcement, navigation | 1-9 | 18 | e2e/navigation.spec.ts:15 [3w]; security/manifest-completeness.test.ts:8; unit/http-page-access.test.ts:6 | Pass (CI) |
| AQP-57 | 01.03 | Engineer sees no cost | 1-8 +10 | 29 | security/canary-masters.test.ts:51 | Pass (CI) |
| AQP-65 | 01.04 | Users, one Admin | 1-10 +17 | 29 | e2e/aqp-65-qa.spec.ts:8 [3w]; e2e/materials.spec.ts:19 [3w]; e2e/users.spec.ts:26 [3w] | Pass (CI) |
| AQP-74 | 01.07 | Audit service and screen | 1-10 +17 | 30 | e2e/audit-production.spec.ts:17 [d]; acceptance/aqp-113-audit.test.ts:12; unit/treatments-audit-events.test.ts:7 | Pass (CI) |
| AQP-81 | 01.05 | Password rule, change own | 1-9 | 26 | e2e/account.spec.ts:15 [3w] | Pass (CI) |
| AQP-89 | 01.06 | 12-hour session | 1-8 | 17 | e2e/session-ended.spec.ts:11 [3w]; integration/auth/session-expiry.test.ts:17; unit/sign-in-page.test.ts:8 | Pass (CI) |
| AQP-90 | 01.08 | About page | 1-9 | 5 | unit/about-text.test.ts:15 | Pass (CI) |
| AQP-97 | 03.01 | Field registry seed | 1-8 | 6 | integration/auth/users-and-throttles.test.ts:10; acceptance/aqp-97-columns.test.ts:12; acceptance/aqp-97-registry.test.ts:21 | Pass (CI) |
| AQP-106 | 03.02 | Formula engine | 1-10 | 7 | acceptance/aqp-106-formula-engine.test.ts:35; security/engineer-import-rule.test.ts:26 | Pass (CI) |
| AQP-113 | 02.01 | Process Master | 1-10 +17 | 39 | e2e/process-master.spec.ts:19 [3w]; acceptance/aqp-113-add.test.ts:7; unit/formula/rate-set.test.ts:9 | Pass (CI) |
| AQP-122 | 02.03 | Material Master | 1-8 | 30 | e2e/aqp-122-qa.spec.ts:10 [3w]; integration/audit/late-failure-runner.test.ts:8; acceptance/aqp-122-materials-requests.test.ts:6 | Pass (CI) |
| AQP-123 | 02.04 | Exchange Rate Master | 1-9 | 20 | acceptance/aqp-123-exchange-rates.test.ts:9; unit/random-members.test.ts:9; unit/audit-transaction-architecture.test.ts:29 | Pass (CI) |
| AQP-130 | 02.05 | Treatment / Color list | 1-9 | 22 | acceptance/aqp-130-treatments.test.ts:8; unit/audit-transaction-architecture.test.ts:29 | Pass (CI) |
| AQP-142 | 02.02 | Customers, default rates | 1-9 +14,17 | 30 | unit/customers-texts.test.ts:6; unit/customers-audit-events.test.ts:10; unit/customers-error-pages.test.ts:17 | Pass (CI) |
| AQP-148 | 04.01 | Assign a task | 1-9 | 11 | e2e/assign-task.spec.ts:14 [3w]; integration/tasks/assign.test.ts:17; unit/time-deadline.test.ts:6 | Pass (CI) |
| AQP-169 | 10.10 | NFR-009 guards | 1-8 | 16 | integration/summarise-lighthouse-script.test.ts:10; unit/nightly-workflow.test.ts:7; integration/next-server.test.ts:12 | Pass (CI) |
| AQP-188 | 10.13 | First-load headroom (enabler) | +3,4,5,6,7,8,9,10 | 12 | e2e/shell-first-open.spec.ts:19 [3w]; unit/portal-frame-props.test.ts:7; e2e/masters-dialog-opener.spec.ts:20 [3w] | Pass (CI) |
| AQP-199 | 10.14 | CI feedback time | 1-8 | 13 | e2e/production-routes.spec.ts:13 [d]; e2e/audit-production.spec.ts:16 [d]; e2e/users-production.spec.ts:16 [d] | Pass (CI) |
| AQP-208 | 10.15 | CI shard step | 1-10 | 9 | unit/ci-feedback-time-sharded.test.ts:7; unit/ci-workflow-shards.test.ts:7; unit/ci-fan-in.test.ts:8 | Pass (CI) |
| AQP-216 | 10.16 | CI package cache | 1-8 | 4 | unit/playwright-deps-packages.test.ts:7; unit/playwright-system-deps.test.ts:10 | Pass (CI) |
| AQP-227 | 10.17 | CI three shards | 1-6 +8 | 4 | unit/ci-workflow-shards.test.ts:7; unit/e2e-shards.test.ts:15; unit/ci-run-summary.test.ts:25 | Pass (CI) |
| AQP-237 | 10.18 | audit.record static checks | 1-8 +10 | 5 | security/engineer-import-rule.test.ts:235 | Pass (CI) |
| AQP-243 | 10.19 | CI set-up cut | 1-10 | 6 | unit/ci-run-summary-attempts.test.ts:8; unit/ci-setup-cut.test.ts:9; unit/node-modules-integrity.test.ts:10 | Pass (CI) |
| AQP-244 | 10.20 | CI path variance | 1-8 | 5 | e2e/masters-table-actions.spec.ts:356 [d] | Pass (CI) |
| AQP-245 | 10.21 | Users list table pattern | 1-5 +7 | 1 | e2e/masters-table-actions.spec.ts:13 [d] | Pass (CI) |
| AQP-276 | 10.22 | CI fourth shard | 1-6 +8 | 1 | unit/ci-workflow.test.ts:184 | Pass (CI) |
| AQP-291 | 03.03 | Row-level outputs | 1-8 +10 | 7 | integration/calc/row-outputs.test.ts:14; unit/estimate/row-outputs.test.ts:10; unit/estimate/row-calculator.test.ts:13 | Pass (CI) |
| AQP-292 | 03.04 | Product total BL | 1-8 | 6 | integration/calc/quantity-cases.test.ts:14; unit/quantity/quantity-cases.ts:2; unit/quantity/quantity-cases.test.ts:13 | Pass (CI) |
| AQP-293 | 03.05 | Calculation record, snapshot | 1-8 +10 | 13 | integration/calc/calculate.test.ts:15 | Pass (CI) |
| AQP-294 | 03.06 | Calculation performance gate | 1-4 +8 | 9 | integration/calc/recalculate.test.ts:13; perf/calc-500-nodes.test.ts:19; unit/perf-stats.test.ts:5 | Pass (CI) |
| AQP-295 | 04.03 | Overdue cues and bell | 1-9 | 13 | e2e/overdue-bell.spec.ts:10 [3w]; integration/tasks/bell-count.test.ts:14; unit/tasks/overdue.test.ts:7 | Pass (CI) |
| AQP-296 | 04.04 | Engineer sees own status, no price | 1-10 | 15 | e2e/task-status.spec.ts:10 [3w]; integration/tasks/engineer-status.test.ts:14; security/engineer-import-rule.test.ts:43 | Pass (CI) |
| AQP-297 | 04.05 | Task closes on approval | 1-7 | 5 | integration/tasks/close-reopen.test.ts:16; unit/tasks/task-state.test.ts:8; unit/tasks/closed-rule-architecture.test.ts:10 | Pass (CI) |
| AQP-298 | 04.02 | My tasks, task queue | 1-9 | 13 | e2e/task-queue.spec.ts:10 [3w]; integration/tasks/queue.test.ts:14; unit/task-queue-client.test.ts:7 | Pass (CI) |
| AQP-299 | 06.01 | Estimate status flow | 1-8 +10 | 9 | integration/estimates/transition.test.ts:18; unit/estimate-transition.test.ts:20; unit/estimate/state-machine.test.ts:20 | Pass (CI) |
| AQP-300 | 06.14 | Password step-up | 1-10 | 13 | integration/auth/step-up.test.ts:23; unit/auth/throttle-key.test.ts:6; integration/users/admin-handover.test.ts:27 | Pass (CI) |
| AQP-301 | 05.01 | Open task, choose customer | 1-13 +17,18 | 15 | e2e/estimate-customer.spec.ts:14 [3w]; integration/estimates/customer.test.ts:19; unit/estimates-client.test.ts:6 | Pass (CI) |
| AQP-302 | 05.02 | Parts tree | 1-9 | 16 | integration/estimates/material-race.test.ts:18 | Pass (CI) |
| AQP-303 | 05.03 | Part form, first sections | 1-10 | 23 | e2e/estimate-form.spec.ts:10 [3w]; integration/estimates/material-race.test.ts:18; security/canary-part-inputs.test.ts:15 | Pass (CI) |
| AQP-304 | 05.04 | Part form, remaining sections | 1-9 | 16 | e2e/estimate-form-sections.spec.ts:15 [3w]; integration/estimates/form-sections.test.ts:19; security/canary-part-inputs.test.ts:15 | Pass (CI) |
| AQP-305 | 02.06 | Not applicable entries | 1-8 | 14 | integration/masters/not-applicable-migration.test.ts:12; integration/masters/not-applicable-options.test.ts:15; integration/masters/not-applicable-trigger.test.ts:15 | Pass (CI) |
| AQP-306 | 02.07 | Delete customer/material guard | 1-12 | 22 | integration/estimates/material-race.test.ts:18 | Pass (CI) |
| AQP-307 | 02.09 | Settings frame, Last backup | 1-10 | 16 | integration/settings/settings.test.ts:14; unit/settings/backup-status.test.ts:17 | Pass (CI) |
| AQP-308 | 10.03 | Page metadata, indexing | 1-8 | 5 | e2e/metadata.spec.ts:12 [d]; unit/metadata-coverage.test.ts:10; unit/page-metadata.test.ts:18 | Pass (CI) |
| AQP-309 | 10.12 | Privacy checks | 1-7 | 9 | unit/english-only.test.ts:9; unit/no-personal-data-delete.test.ts:9; unit/privacy-schema.test.ts:10 | Pass (CI) |
| AQP-310 | 10.04 | Windows install and update | 1-10 | 9 | security/manifest-completeness.test.ts:26; unit/windows-deploy-files.test.ts:7; unit/health-route.test.ts:9 | Pass (CI) |
| AQP-311 | 10.05 | Weekly backup, checks | 1-10 | 10 | integration/settings/settings.test.ts:15; unit/jobs/job-run-writer.test.ts:7; unit/jobs/backup-watch.test.ts:30 | Pass (CI) |
| AQP-312 | 10.11 | Guided restore (Windows) | 1-5 +7,8,9,10 | 1 | unit/windows-deploy-files.test.ts:982 | Pass (CI) |
| AQP-313 | 05.05 | Fasteners fields | 1-9 | 11 | e2e/estimate-fasteners.spec.ts:14 [3w]; integration/estimates/fasteners.test.ts:17; unit/estimate/fasteners-save.test.ts:11 | Pass (CI) |
| AQP-314 | 05.06 | Surface Treatments, Treatment/Color | 1-9 | 15 | e2e/estimate-treatments.spec.ts:17 [3w]; integration/estimates/treatment.test.ts:20; unit/treatments-no-foreign-key.test.ts:7 | Pass (CI) |
| AQP-315 | 05.07 | Part picture | 1-10 | 23 | e2e/estimate-picture.spec.ts:15 [3w]; integration/estimates/image.test.ts:21; unit/images/picture-rules.test.ts:6 | Pass (CI) |
| AQP-316 | 05.08 | Save draft, unsaved warning | 1-8 | 17 | e2e/estimate-save.spec.ts:8 [3w]; integration/estimates/revision-rules.test.ts:20; unit/save-gate-dirty.test.ts:6 | Pass (CI) |
| AQP-317 | 05.09 | Calculate | 1-10 | 33 | unit/calculated-values.test.ts:6; unit/save-gate.test.ts:6 | Pass (CI) |
| AQP-318 | 05.12 | Warn on 0 QTY | 1-10 +17 | 18 | e2e/lead-warning.spec.ts:137 [3w]; unit/overlay-imports.test.ts:78; e2e/estimate-warning.spec.ts:166 [3w] | Pass (CI) |
| AQP-319 | 06.02 | Estimate review totals | 1-12 | 22 | unit/estimate-review-tree-column.test.ts:15; unit/calculated-values.test.ts:29 | Pass (CI) |
| AQP-320 | 06.03 | Cost details, formula view | 1-11 | 27 | unit/estimate/cost-working-snapshot-shapes.test.ts:9; unit/cost-details-stage-cards.test.ts:13 | Pass (CI) |
| AQP-321 | 06.04 | Recalculate, cleared figures | 1-12 | 24 | integration/approval/approve.test.ts:298; unit/estimate-review-rates-screen.test.ts:122; integration/approval/unlock.test.ts:494 | Pass (CI) |
| AQP-322 | 06.05 | Approval blocked while not current | 1-10 | 8 | integration/approval/guard.test.ts:128; unit/approval/guard.test.ts:74; unit/approve-route.test.ts:330 | Pass (CI) |
| AQP-323 | 06.06 | Approve and lock | 1-12 +17 | 25 | integration/approval/grants.test.ts:149; unit/approval/guard.test.ts:234 | Pass (CI) |
| AQP-324 | 06.07 | Price override | 1-12 +17 | 15 | unit/approval/price.test.ts:7 | Pass (CI) |
| AQP-325 | 06.08 | Unlock with reason | 1-12 +17 | 29 | integration/approval/grants.test.ts:206 | Pass (CI) |
| AQP-326 | 06.09 | Approved keeps values | 1-7 | 4 | acceptance/aqp-approved-immutable.test.ts:27 | Pass (CI) |
| AQP-327 | 06.10 | Quantity warning (Lead) | 1-12 | 11 | e2e/lead-warning.spec.ts:9 [3w]; integration/calc/lead-warning.test.ts:16; unit/lead-warning-copy.test.ts:15 | Pass (CI) |
| AQP-328 | 06.11 | Rate-change notice | 1-11 | 14 | security/admin-password-reset-no-web-route.test.ts:13 | Pass (CI) |
| AQP-329 | 06.12 | Cancel approval | 1-12 +17 | 26 | integration/approval/remove-price.test.ts:42 | Pass (CI) |
| AQP-330 | 06.13 | Remove cancelled price | 1-12 +17 | 19 | e2e/remove-price.spec.ts:13 [3w]; integration/approval/remove-price.test.ts:39; unit/remove-price-client.test.ts:10 | Pass (CI) |
| AQP-331 | 07.01 | Download worksheet layout | 1-10 | 24 | perf/export-memory.test.ts:20; unit/export/workbook-text.test.ts:9 | Pass (CI) |
| AQP-332 | 07.02 | Node rows, picture | 1-10 | 29 | unit/images/convert-webp.test.ts:7; unit/canary-scan-recorder.test.ts:8 | Pass (CI) |
| AQP-333 | 07.03 | One total, Tool Cost | 1-12 | 15 | e2e/export-totals.spec.ts:14 [3w]; integration/export/totals.test.ts:24; acceptance/aqp-approved-immutable.test.ts:27 | Pass (CI) |
| AQP-334 | 07.04 | Refuse stale download | 1-9 | 6 | e2e/export-refusal.spec.ts:10 [3w]; integration/export/refusal.test.ts:20; unit/export-refusal.test.ts:16 | Pass (CI) |
| AQP-335 | 07.05 | Export size/time gate | 1-5 +8 | 10 | perf/export-concurrency.test.ts:12; unit/export-perf-support.test.ts:15; perf/export-50x50.test.ts:13 | Pass (CI) |
| AQP-336 | 07.06 | Export quantity notice | 1-9 | 7 | e2e/export-warning.spec.ts:13 [3w]; integration/export/warning-notice.test.ts:24 | Pass (CI) |
| AQP-337 | 08.01 | Fields and formulas list | 1-9 | 14 | e2e/config-fields.spec.ts:7 [3w]; integration/config/fields-list.test.ts:12; security/config-fields-confidentiality.test.ts:12 | Pass (CI) |
| AQP-338 | 08.02 | Edit a formula | 1-10 +17 | 21 | e2e/formula-editor.spec.ts:11 [3w]; integration/config/save-formula.test.ts:19; unit/config/formula-editor-client.test.ts:6 | Pass (CI) |
| AQP-339 | 05.13 | Workspace first-load headroom | 1-6 +8,9,10,11,12 | 6 | e2e/estimate-first-load.spec.ts:11 [3w]; unit/focus-field.test.ts:8; unit/overlay-imports.test.ts:8 | Pass (CI) |
| AQP-348 | 09.01 | Mail outbox, transport | 1-10 | 16 | unit/mail/mailpit-ci.test.ts:7 | Pass (CI) |
| AQP-349 | 09.02 | Mail settings, test e-mail | 1-10 | 13 | integration/settings/alerts-settings.test.ts:24 | Pass (CI) |
| AQP-350 | 09.03 | Assignment e-mail | 1-8 +10 | 8 | integration/tasks/assign-email.test.ts:269 | Pass (CI) |
| AQP-351 | 09.04 | Overdue e-mail | 1-10 | 8 | integration/jobs/overdue-scan-rules.test.ts:41; security/mail-confidentiality.test.ts:30; unit/tasks/task-link.test.ts:5 | Pass (CI) |
| AQP-352 | 09.05 | Daily digest | 1-10 | 6 | integration/jobs/daily-digest.test.ts:41; security/mail-confidentiality.test.ts:32; unit/time-ist-date.test.ts:6 | Pass (CI) |
| AQP-353 | 09.06 | No duplicates, retried | 1-10 | 15 | integration/mail/backup-missed.test.ts:12; security/mail-confidentiality.test.ts:21; unit/jobs/retry-policy.test.ts:6 | Pass (CI) |
| AQP-354 | 09.07 | Reset password by e-mail | 1-12 | 21 | e2e/password-reset.spec.ts:11 [3w]; integration/auth/password-reset.test.ts:22; security/password-reset-enumeration.test.ts:8 | Pass (CI) |
| AQP-355 | 09.08 | Real mailbox send (human) | - | 0 | none (human step) | n/a (human) |
| AQP-356 | 01.09 | Admin hand-over | 1-10 +17 | 12 | unit/audit-events.test.ts:77 | Pass (CI) |
| AQP-357 | 04.07 | Reassign, deadline | 1-10 +17 | 20 | e2e/reassign-task.spec.ts:11 [3w]; integration/tasks/reassign.test.ts:17; unit/tasks/reassign-client.test.ts:6 | Pass (CI) |
| AQP-358 | 08.03 | Insert a field | 1-10 +17 | 24 | e2e/insert-field.spec.ts:10 [3w]; integration/config/insert-field.test.ts:20; unit/config-insert-page.test.ts:6 | Pass (CI) |
| AQP-359 | 08.04 | Delete a field | 1-10 | 19 | e2e/delete-field.spec.ts:10 [3w]; integration/config/delete-field.test.ts:26; unit/config/delete-field-client.test.ts:6 | Pass (CI) |
| AQP-360 | 08.05 | Configuration versions | 1-6 | 7 | integration/config/version-writer.test.ts:22; unit/config/version-writer-architecture.test.ts:8; integration/config/version-pinning.test.ts:23 | Pass (CI) |
| AQP-361 | 08.06 | Checkpoints, revert | 1-10 | 23 | e2e/checkpoints.spec.ts:7 [3w]; integration/config/checkpoint-migration.test.ts:13; unit/config/checkpoints-client.test.ts:9 | Pass (CI) |
| AQP-362 | 08.07 | Change history | 1-9 | 4 | integration/audit/config-history-database.test.ts:9; security/config-history-confidentiality.test.ts:6; unit/config-history.test.ts:18 | Pass (CI) |
| AQP-363 | 10.06 | Drawing region | 1-4 | 3 | e2e/estimate-layout.spec.ts:8 [3w]; unit/estimate-workspace-region.test.ts:14 | Pass (CI) |
| AQP-364 | 07.07 | Download button when current | 1-12 | 5 | e2e/review-download.spec.ts:9 [3w] | Pass (CI) |
| AQP-365 | 02.08 | Propagate changed default | 1-10 | 13 | e2e/process-propagation.spec.ts:12 [3w]; integration/masters/process-propagation-approved.test.ts:8; unit/process-propagation-routes.test.ts:9 | Pass (CI) |
| AQP-366 | 04.06 | Lead filters, task filters | 1-9 | 11 | e2e/task-queue-filters.spec.ts:9 [3w]; integration/tasks/queue-filters.test.ts:14; unit/escape-like.test.ts:5 | Pass (CI) |
| AQP-367 | 05.10 | Autosave 30 s | 1-9 | 7 | e2e/estimate-autosave-leave.spec.ts:7 [3w]; unit/estimate-autosave.test.ts:13; e2e/estimate-autosave.spec.ts:8 [3w] | Pass (CI) |
| AQP-368 | 05.11 | Completeness, tree icons | 1-9 | 10 | integration/estimates/completeness.test.ts:23; unit/part-completeness.test.ts:11; unit/completeness-mark.test.ts:13 | Pass (CI) |
| AQP-369 | 10.07 | Loading, empty, error states | 1 +4,5,6,7,8 | 6 | unit/route-error-pages.test.ts:18 | Pass (CI) |
| AQP-370 | 10.08 | E2E, responsive, a11y suites | 1-8 | 19 | unit/playwright-system-deps.test.ts:126; unit/ci-workflow.test.ts:346 | Pass (CI) |
| AQP-371 | 10.09 | Performance, capacity, observability | 1-4 +6,7,8,9,10 | 16 | perf/load-25-50.ts:2; unit/load-client.test.ts:6; perf/load/config.ts:4 | Pass (CI) |
| AQP-372 | 08.08 | Engineer form: choice inputs | 1-10 | 14 | e2e/estimate-form-choice.spec.ts:12 [3w]; integration/config/insert-choice-section.test.ts:18; security/engineer-choice-section.test.ts:19 | Pass (CI) |
| AQP-375 | 10.09a | Observability code | 1-10 | 11 | integration/health-heartbeat.test.ts:8; security/mail-confidentiality.test.ts:41; unit/job-wrapper.test.ts:6 | Pass (CI) |
| AQP-388 | CR1 | CR-01 compact screens | 1-9 | 5 | e2e/compact-layout.spec.ts:9 [3w]; unit/compact-layout.test.ts:13 | Pass (CI) |
| AQP-389 | CR2 | CR-01 rename RFQ Portal | 1 +3,5,8,10 | 2 | security/mail-confidentiality.test.ts:44; unit/product-name.test.ts:14 | Pass (CI) |
| AQP-390 | CR6 | CR-01 assign: customer, short name, subject | 1-14 +16,17,18 | 24 | e2e/estimate-customer.spec.ts:14 [3w]; integration/masters/customer-short-name-migration.test.ts:10; unit/estimates-client.test.ts:6 | Pass (CI) |
| AQP-391 | CR9 | CR-01 Excel file name | 1-9 +16 | 9 | unit/export/file-name.test.ts:9; unit/http-content-disposition.test.ts:9; unit/export-download-client.test.ts:23 | Pass (CI) |
| AQP-398 | 7A | CR-01 7A Prepared | +2,3,4,5,6,7,9,10,17 | 2 | integration/estimates/estimate-status-prepared-migration.test.ts:10 | Pass (CI) |
| AQP-399 | 7B | CR-01 7B status machine | 1-10 | 12 | integration/estimates/estimate-quoted-ignored-migration.test.ts:11; unit/estimate/task-status.test.ts:7; integration/estimates/quoted-ignored.test.ts:18 | Pass (CI) |
| AQP-400 | 7C | CR-01 7C Mark as quoted | 1-12 +17 | 14 | e2e/mark-quoted.spec.ts:10 [3w]; integration/estimates/mark-quoted.test.ts:33; security/quoted-restricted.test.ts:15 | Pass (CI) |
| AQP-401 | 7D | CR-01 7D Ignore, Restore | 1-10 +17 | 29 | e2e/ignore-restore.spec.ts:27 [3w]; integration/tasks/ignored-tab.test.ts:16; security/ignored-estimate-refusals.test.ts:17 | Pass (CI) |
| AQP-402 | 7E | CR-01 7E download marker | 1-9 | 2 | unit/download-marker.test.ts:6 | Pass (CI) |
| AQP-403 | 3A | CR-01 3A node kinds | 1-9 | 8 | integration/estimates/node-kind-migration.test.ts:14; unit/estimate/node-kinds.test.ts:6; integration/estimates/node-kinds.test.ts:19 | Pass (CI) |
| AQP-404 | 3B | CR-01 3B tree rows | 1-6 +8,9 | 2 | unit/parts-tree-markup.test.ts:15 | Pass (CI) |
| AQP-405 | 3C | CR-01 3C row actions | 1-6 +8,9 | 3 | unit/tree-actions.test.ts:10; unit/tree-row-actions.test.ts:16 | Pass (CI) |
| AQP-406 | 3D | CR-01 3D reorder | 1-9 | 10 | integration/estimates/reorder.test.ts:17; unit/tree-reorder-replay.test.ts:6; unit/tree-reorder.test.ts:16 | Pass (CI) |
| AQP-426 | 3E | CR-01 3E resizable tree | 1-13 +15 | 8 | e2e/estimate-tree-width.spec.ts:30 [3w]; unit/tree-controls-ready.test.ts:9; unit/tree-resize-handle.test.ts:9 | Pass (CI) |
| AQP-428 | 01.10 | Emergency Admin password | 1-13 | 12 | integration/auth/admin-password-reset-script.test.ts:9; security/admin-password-reset-no-web-route.test.ts:10; unit/admin-password-reset-readme.test.ts:7 | Pass (CI) |
| AQP-516 | CR02-1 | CR-02 1 assembly eight fields | 1-9 | 12 | integration/export/assembly.test.ts:19; unit/node-kind-not-read.test.ts:10; unit/review-assembly-row.test.ts:10 | Pass (CI) |
| AQP-517 | CR02-2 | CR-02 2 nested sub-assembly | +2,3,4,5,6,8 | 2 | unit/estimate/node-kinds.test.ts:35 | Pass (CI) |
| AQP-518 | CR02-3 | CR-02 3 two-tab Excel | 1-10 | 8 | perf/export-memory.test.ts:34; unit/export/build-workbook-formulas.test.ts:11; unit/export/formula-cells.test.ts:17 | Pass (CI) |
| AQP-519 | CR02-4 | CR-02 4 dd/mm/yyyy | - | 0 | unit/time-ist-date.test.ts:7; acceptance/aqp-123-exchange-rates.test.ts:141; e2e/task-queue.spec.ts:88 [3w] | Pass (CI) |
| AQP-520 | CR02-5 | CR-02 5 Tool Cost label | - | 0 | e2e/estimate-review.spec.ts:70 [3w]; e2e/estimate-cleared.spec.ts:33 [3w] | Pass (CI) |
| AQP-521 | CR02-6 | Send back to Engineer | 1-7 +9,10,17 | 11 | e2e/estimate-send-back.spec.ts:10 [3w]; integration/estimates/send-back.test.ts:13; unit/send-back-client.test.ts:6 | Pass (CI) |
| AQP-524 | QF-TIME | Deadline time field | - | 3 | unit/time-field-component.test.ts:8; unit/time-field.test.ts:21 | Pass (CI) |
| AQP-528 | 08.DL528 | SCR-21 same-version notice | 1-4 +7,9,10 | 2 | unit/config-checkpoints-same-version.test.ts:12 | Pass (CI) |
| AQP-529 | 07.DL529 | Excel brand style | - | 0 | unit/export/build-workbook-style.test.ts:14 | Pass (CI) |
### 3.1 Rows that need a word

- **AQP-516 to AQP-521, AQP-523, AQP-524 (CR-02, send back, quick fixes):** no numbered ACs; QA hand-mapped each to tests at H0.
  - AQP-516 assemblies keep eight fields: `tests/integration/export/assembly.test.ts:19`, `tests/unit/node-kind-not-read.test.ts:10`, `tests/unit/review-assembly-row.test.ts:10` (12 files cite the story).
  - AQP-517 nested Sub-Assembly, 10-level cap (BR-071): `tests/unit/estimate-node-kinds-service.test.ts:118` (the 10th level allowed, the 11th refused with 422 `TREE_TOO_DEEP`, nothing written) and `:234` (a legacy deeper tree stays). **No E2E of the cap message on screen was found**; the cap is proven at the service and the unit level.
  - AQP-518 two tabs: `tests/integration/export/assembly.test.ts:88`, `totals.test.ts:274`, `warning-notice.test.ts:210`, `tests/unit/export-service.test.ts:423` and `:429` (a formula cell with its result), `tests/e2e/export.spec.ts` [3w].
  - AQP-519 dd/mm/yyyy: `tests/unit/time-ist-date.test.ts` (one formatter `dateOfParts` in `src/lib/time.ts`). **No story cites it**, so the file is the only anchor. My search of `tests/e2e` for AQP-519 and `dd/mm/yyyy` found no case, so a date printed on a screen or in an e-mail is proved at the unit level only; the hand check is in section 5 (H-6).
  - AQP-520 Tool Cost tile: `tests/unit/estimate-review-screen.test.ts:89`, `tests/e2e/estimate-review-tree-area.spec.ts:549` (QLT-02), `estimate-review.spec.ts`, `estimate-cleared.spec.ts` [3w].
  - AQP-521 Send back: `tests/e2e/estimate-send-back.spec.ts` (12 tests at each of three widths, passed), the client tests added with #915; DEF-168 (focus after Send back) verified and closed.
  - AQP-523 leading-dot decimals: `tests/unit/leading-dot-decimals.test.ts`.
  - AQP-524 time field: `tests/unit/time-field.test.ts`, `time-field-component.test.ts`, `tests/e2e/support/deadline-time.ts` used by the assign and reassign specs.
- **AQP-529 (Excel brand style):** no AC cited; the style is in `tests/unit/export/` and is checked by eye in Appendix A5 (Excel desktop).
- **AQP-355 (real mailbox send):** a human step; 0 tests by design (section 5).
- **AQP-312 (guided restore, JEA):** AC-1 to AC-5 are cited by the Pester stage (Stage 13, 639 passed). AC-7 and AC-8 are superseded by DL-362 (G8-C-AC8 "closed by the fallback, not by a PASS"). The real restore is open in the rehearsal (DEF-087, R17).
- **Partial AC lists (+n):** rows with "+3,4,5..." mean the file cites only those; the full list was checked against the story by key, not by AC text, for AQP-188, 398, 517, 528. This is a lossy anchor; the risk is a story whose ACs are tested under another key.

## 4. FR coverage (136 FR rows in the PRD)

78 FRs are cited by id in a test (`FR-nnn` in a header or title); 36 have no FR-id in any test and are mapped by QA to their story's tests (marked "Mapped"); 22 are out of G8 scope (FR-123 to FR-136 is CR-04, after H1; FR-090, FR-092, FR-094 to FR-097, FR-114 are Won't, Could or parked). **No in-scope FR is without any test.** "Mapped" is a judgement, not a citation; if an FR matters to the delivery lead, the story's tests above are what to read.


| FR | Pri / Rel | Summary | Evidence | Basis | H0 |
|---|---|---|---|---|---|
| FR-001 | Must / R1 | As any user, I sign in with e-mail and password and sign out. | 5 test(s); first tests/e2e/password-reset.spec.ts:112 | FR-id cited in test | Pass (CI) |
| FR-002 | Must / R1 | As any user, I change my own password, and the new password meets the  | AQP-81 (STORY-01.05): e2e/account.spec.ts:15 [3w] | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-003 | Should / R2 | As any user, I reset a forgotten password through an e-mailed single-u | AQP-354 (STORY-09.07): e2e/password-reset.spec.ts:11 [3w]; integration/auth/password-reset.test.ts:22 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-004 | Must / R1 | As Admin, I create, edit and deactivate users, set their role and rese | 2 test(s); first tests/integration/auth/password-reset.test.ts:289 | FR-id cited in test | Pass (CI) |
| FR-005 | Must / R1 | As Admin, I am the only active Admin at any time. | AQP-65 (STORY-01.04): e2e/aqp-65-qa.spec.ts:8 [3w]; e2e/materials.spec.ts:19 [3w] / AQP-356 (STORY-01.09): unit/audit-events.test.ts:77 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-006 | Should / R2 | As Admin, I hand the role to another active user in one confirmed step | 2 test(s); first tests/e2e/admin-handover.spec.ts:9 | FR-id cited in test | Pass (CI) |
| FR-113 | Must / R1 | As the Admin who has forgotten my own password while e-mail is off, I  | AQP-428 (STORY-01.10): integration/auth/admin-password-reset-script.test.ts:9; security/admin-password-reset-no-web-route.test.ts:10 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-007 | Must / R1 | As any user, I can reach only what my role allows; every route and API | AQP-48 (STORY-01.02): e2e/navigation.spec.ts:15 [3w]; security/manifest-completeness.test.ts:8 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-008 | Must / R1 | As an Engineer, I never receive any calculated value, material rate (I | 14 test(s); first tests/e2e/canary-scan.spec.ts:69 | FR-id cited in test | Pass (CI) |
| FR-009 | Must / R1 | As any user, I see a header with the logo, the name "ACCUCUT LASERS" i | AQP-28 (STORY-10.02): unit/cn.test.ts:9; unit/components-json.test.ts:11 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-010 | Must / R1 | As any user, I open an About page with the site description, "Version  | 1 test(s); first tests/security/canary-masters.test.ts:117 | FR-id cited in test | Pass (CI) |
| FR-011 | Must / R1 | As Admin, I can rely on a record of approvals, unlocks, Approved Quote | 9 test(s); first tests/acceptance/aqp-122-materials-audit.test.ts:10 | FR-id cited in test | Pass (CI) |
| FR-098 | Must / R1 | As any user setting or changing a password (my own, or one the Admin s | 4 test(s); first tests/e2e/pre-hydration-submit.spec.ts:32 | FR-id cited in test | Pass (CI) |
| FR-099 | Must / R1 | As any user, my session ends 12 hours after I sign in, and I sign in a | AQP-89 (STORY-01.06): e2e/session-ended.spec.ts:11 [3w]; integration/auth/session-expiry.test.ts:17 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-012 | Must / R1 | As Admin, I add, update and delete Process Master items (named rate, u | 1 test(s); first tests/perf/load/seed-masters.ts:23 | FR-id cited in test | Pass (CI) |
| FR-013 | Must / R1 | As Admin, I manage Customers (name, short name, phone, e-mail, address | 1 test(s); first tests/perf/load/seed-masters.ts:23 | FR-id cited in test | Pass (CI) |
| FR-014 | Must / R1+ | As Admin, when I change a Process Master default, customers whose valu | AQP-365 (STORY-02.08): e2e/process-propagation.spec.ts:12 [3w]; integration/masters/process-propagation-approved.test.ts:8 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-015 | Must / R1 | As Admin, I manage the Material Master (Material in Drawing unique; Ma | 2 test(s); first tests/integration/masters/materials.test.ts:163 | FR-id cited in test | Pass (CI) |
| FR-016 | Must / R1 | As Admin, I maintain the Exchange Rate Master (1 USD and 1 EUR in INR) | AQP-123 (STORY-02.04): acceptance/aqp-123-exchange-rates.test.ts:9; unit/random-members.test.ts:9 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-017 | Must / R1 | As Admin, I maintain the Treatment / Color list; "Other" is always ava | AQP-130 (STORY-02.05): acceptance/aqp-130-treatments.test.ts:8; unit/audit-transaction-architecture.test.ts:29 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-018 | Must / R1 | As a user who enters inputs, I can choose "Not applicable" in Material | 6 test(s); first tests/e2e/estimate-treatments.spec.ts:17 | FR-id cited in test | Pass (CI) |
| FR-019 | Must / R2 | As Admin, I turn e-mail alerts on or off, set the sender name and addr | 1 test(s); first tests/unit/auth/password-reset-service.test.ts:83 | FR-id cited in test | Pass (CI) |
| FR-105 | Must / R1 | As Admin, on Settings I see when the last good weekly backup was made, | AQP-307 (STORY-02.09): integration/settings/settings.test.ts:14; unit/settings/backup-status.test.ts:17 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-114 | Won't (PARKE / None | As the Admin setting up a new Accucut installation, I find the Process | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-020 | Must / R1 | As Admin, on first install the portal holds the field registry and sec | AQP-97 (STORY-03.01): integration/auth/users-and-throttles.test.ts:10; acceptance/aqp-97-columns.test.ts:12 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-021 | Must / R1 | As any user, I see Excel-style column letters derived from field posit | 2 test(s); first tests/unit/columns.test.ts:14 | FR-id cited in test | Pass (CI) |
| FR-022 | Must / R1 | As the business, calculations run in a formula engine that reads opera | 1 test(s); first tests/e2e/formula-editor.spec.ts:11 | FR-id cited in test | Pass (CI) |
| FR-023 | Must / R1 | As the business, formulas evaluate in dependency order, and a configur | 1 test(s); first tests/e2e/formula-editor.spec.ts:11 | FR-id cited in test | Pass (CI) |
| FR-024 | Must / R1 | As Lead or Admin, every output in SPEC §7.4 is calculated per BR-015 t | 5 test(s); first tests/integration/estimates/costs.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-025 | Must / R1 | As Lead or Admin, I see the product-level values once per estimate: BL | 4 test(s); first tests/integration/estimates/costs.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-026 | Must / R1 | As a user, division by zero shows "—" on screen and an empty cell in t | 3 test(s); first tests/unit/decimal.test.ts:17 | FR-id cited in test | Pass (CI) |
| FR-027 | Must / R1 | As the business, calculations run on the server; results are stored at | 4 test(s); first tests/unit/decimal.test.ts:17 | FR-id cited in test | Pass (CI) |
| FR-028 | Must / R1 | As the business, a rate named with "%" is typed as a percentage, a pla | 8 test(s); first tests/unit/calculation-service.test.ts:15 | FR-id cited in test | Pass (CI) |
| FR-029 | Must / R1 | As an Engineer, I type QTY per Assy (H) on every row as the count of t | 4 test(s); first tests/integration/estimates/costs.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-030 | Must / R1 | As Lead or Admin, the estimate's BL is the sum of column BG over every | 3 test(s); first tests/unit/estimate-review-service.test.ts:16 | FR-id cited in test | Pass (CI) |
| FR-031 | Must / R1 | As the business, each Calculate and Recalculate records the configurat | 5 test(s); first tests/integration/calc/calculate.test.ts:12 | FR-id cited in test | Pass (CI) |
| FR-032 | Must / R1 | As Admin or Lead, I assign a task to an Engineer with a Customer Name  | AQP-148 (STORY-04.01): e2e/assign-task.spec.ts:14 [3w]; integration/tasks/assign.test.ts:17 / AQP-390 (STORY-CR6): e2e/estimate-customer.spec.ts:14 [3w]; integration/masters/customer-short-name-migration.test.ts:10 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-033 | Must / R1 | As any user, I see the folder path as a link and a "Copy path" button  | AQP-148 (STORY-04.01): e2e/assign-task.spec.ts:14 [3w]; integration/tasks/assign.test.ts:17 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-034 | Must / R1 | As any user, I see Open, Overdue, Closed and Ignored tabs sorted by de | 4 test(s); first tests/e2e/task-queue.spec.ts:144 | FR-id cited in test | Pass (CI) |
| FR-035 | Should / R1+ | As a Lead, the queue opens filtered to "Assigned by me" and I can chan | AQP-366 (STORY-04.06): e2e/task-queue-filters.spec.ts:9 [3w]; integration/tasks/queue-filters.test.ts:14 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-036 | Must / R1 | As any user, I see overdue rows marked by colour, icon and the text "O | 1 test(s); first tests/unit/tasks/overdue.test.ts:7 | FR-id cited in test | Pass (CI) |
| FR-037 | Must / R1 | As any user, I see a bell with the count of my relevant overdue tasks  | 5 test(s); first tests/integration/tasks/bell-count.test.ts:14 | FR-id cited in test | Pass (CI) |
| FR-038 | Must / R1 | As the business, a task closes when its estimate is approved, stays cl | 3 test(s); first tests/integration/approval/cancel.test.ts:45 | FR-id cited in test | Pass (CI) |
| FR-039 | Should / R1+ | As Admin or Lead, I search and filter tasks by Engineer, customer and  | AQP-366 (STORY-04.06): e2e/task-queue-filters.spec.ts:9 [3w]; integration/tasks/queue-filters.test.ts:14 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-040 | Should / R2 | As Admin or Lead, I reassign a task or change its deadline, logged; ca | 5 test(s); first tests/integration/tasks/ignored-tab.test.ts:16 | FR-id cited in test | Pass (CI) |
| FR-041 | Should / R1 | As any user, I refer to a task or estimate by an ID in the form Q-<yea | AQP-148 (STORY-04.01): e2e/assign-task.spec.ts:14 [3w]; integration/tasks/assign.test.ts:17 / AQP-298 (STORY-04.02): e2e/task-queue.spec.ts:10 [3w]; integration/tasks/queue.test.ts:14 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-102 | Must / R1 | As an Engineer, I see the status of my own tasks and estimates (Draft, | 4 test(s); first tests/e2e/ignore-restore.spec.ts:27 | FR-id cited in test | Pass (CI) |
| FR-042 | Must / R1 | As an Engineer, I see my task's customer, its short name and its subje | AQP-301 (STORY-05.01): e2e/estimate-customer.spec.ts:14 [3w]; integration/estimates/customer.test.ts:19 / AQP-390 (STORY-CR6): e2e/estimate-customer.spec.ts:14 [3w]; integration/masters/customer-short-name-migration.test.ts:10 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-043 | Must / R1 | As an Engineer, I build the product tree from five kinds of row: Mai | 2 test(s); first tests/unit/add-node-menu-sub-part.test.ts:20 | FR-id cited in test | Pass (CI) |
| FR-044 | Must / R1 | As an Engineer, I see Sl. No (A) generated from the tree position and  | 1 test(s); first tests/unit/estimate/tree.test.ts:20 | FR-id cited in test | Pass (CI) |
| FR-045 | Must / R1 | As an Engineer, I enter one part at a time in the eight sections of SP | AQP-303 (STORY-05.03): e2e/estimate-form.spec.ts:10 [3w]; integration/estimates/material-race.test.ts:18 / AQP-304 (STORY-05.04): e2e/estimate-form-sections.spec.ts:15 [3w]; integration/estimates/form-sections.test.ts:19 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-046 | Must / R1 | As an Engineer, I press Enter to move to the next field. | AQP-313 (STORY-05.05): e2e/estimate-fasteners.spec.ts:14 [3w]; integration/estimates/fasteners.test.ts:17 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-047 | Must / R1 | As an Engineer, I add a part picture (C) by paste, drag and drop or fi | AQP-315 (STORY-05.07): e2e/estimate-picture.spec.ts:15 [3w]; integration/estimates/image.test.ts:21 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-048 | Must / R1 | As an Engineer, Fasteners Qty (T) and Cost (U) show only when Fastener | 4 test(s); first tests/e2e/estimate-fasteners.spec.ts:14 | FR-id cited in test | Pass (CI) |
| FR-049 | Must / R1 | As an Engineer, I choose Surface Treatments in one multi-select (selec | 2 test(s); first tests/e2e/estimate-treatments.spec.ts:17 | FR-id cited in test | Pass (CI) |
| FR-050 | Must / R1 | As an Engineer, I choose a Treatment / Color or "Other" and type free  | 2 test(s); first tests/e2e/estimate-treatments.spec.ts:17 | FR-id cited in test | Pass (CI) |
| FR-051 | Must / R1 | As an Engineer, auto-filled fields (F) are read-only and shaded, and M | AQP-303 (STORY-05.03): e2e/estimate-form.spec.ts:10 [3w]; integration/estimates/material-race.test.ts:18 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-052 | Must / R1 | As an Engineer, number inputs accept up to 2 decimals, no negatives, a | 3 test(s); first tests/unit/field-renderer-input-mode.test.ts:12 | FR-id cited in test | Pass (CI) |
| FR-053 | Must / R1 | As an Engineer, I save at any time including incomplete data, and I am | 1 test(s); first tests/unit/estimate/form-fields-choice.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-054 | Should / R1+ | As an Engineer, my draft saves automatically every 30 seconds (ASSUMPT | AQP-367 (STORY-05.10): e2e/estimate-autosave-leave.spec.ts:7 [3w]; unit/estimate-autosave.test.ts:13 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-055 | Must / R1 | As an Engineer, I press Calculate and, if any visible input of any nod | 5 test(s); first tests/integration/calc/calculate.test.ts:12 | FR-id cited in test | Pass (CI) |
| FR-056 | Must / R1 | As an Engineer, I enter 0 in a number field (other than QTY per Assy)  | 2 test(s); first tests/integration/calc/calculate.test.ts:12 | FR-id cited in test | Pass (CI) |
| FR-057 | Should / R1+ | As an Engineer, I see how many inputs are complete for the current par | 1 test(s); first tests/integration/estimates/completeness.test.ts:23 | FR-id cited in test | Pass (CI) |
| FR-104 | Must / R1 | As an Engineer, when I press Calculate and any row has 0 in QTY per As | 9 test(s); first tests/e2e/estimate-warning.spec.ts:13 | FR-id cited in test | Pass (CI) |
| FR-112 | Should / R1 | As an Engineer, on the estimate screen at 1024 px and wider with a mou | 4 test(s); first tests/e2e/estimate-tree-width.spec.ts:30 | FR-id cited in test | Pass (CI) |
| FR-117 | Must / R1 | As an Engineer, on a Main Assembly or a Sub-Assembly row I see and fil | AQP-516 (STORY-CR02-1): integration/export/assembly.test.ts:19; unit/node-kind-not-read.test.ts:10 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-118 | Must / R1 | As an Engineer, I can add a Sub-Assembly under a Sub-Assembly, so that | AQP-517 (STORY-CR02-2): unit/estimate/node-kinds.test.ts:35 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-058 | Must / R1 | As Lead or Admin, I see each node's inputs and final cost by default,  | 3 test(s); first tests/integration/estimates/node-costs.test.ts:15 | FR-id cited in test | Pass (CI) |
| FR-115 | Must / R1 | As Lead or Admin, reviewing an estimate, I see every input value the E | AQP-319 (STORY-06.02): unit/estimate-review-tree-column.test.ts:15; unit/calculated-values.test.ts:29 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-116 | Must / R1 | As Lead or Admin, reviewing a Draft or Prepared estimate, I change any | 3 test(s); first tests/e2e/estimate-review.spec.ts:336 | FR-id cited in test | Pass (CI) |
| FR-121 | Must / R1 | As Lead or Admin, on the result view of a calculated estimate I see th | AQP-520 (STORY-CR02-5): e2e/estimate-review.spec.ts:70 [3w]; e2e/estimate-cleared.spec.ts:33 [3w] | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-122 | Should / R1 | As Lead or Admin, reviewing a PREPARED estimate that is not ready to a | AQP-521 (STORY-CR02-6): e2e/estimate-send-back.spec.ts:10 [3w]; integration/estimates/send-back.test.ts:13 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-059 | Must / R1 | As Lead or Admin, I do not see cost lines for unselected Surface Treat | AQP-320 (STORY-06.03): unit/estimate/cost-working-snapshot-shapes.test.ts:9; unit/cost-details-stage-cards.test.ts:13 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-060 | Must / R1 | As a Lead, I view formulas read-only. | 1 test(s); first tests/unit/estimate/cost-working.test.ts:16 | FR-id cited in test | Pass (CI) |
| FR-061 | Must / R1 | As Lead or Admin, I recalculate whenever inputs changed after a calcul | 4 test(s); first tests/integration/calc/lead-warning.test.ts:16 | FR-id cited in test | Pass (CI) |
| FR-062 | Must / R1 | As Lead or Admin, I approve and lock by entering an Approved Quote Pri | 5 test(s); first tests/e2e/approve-override.spec.ts:12 | FR-id cited in test | Pass (CI) |
| FR-063 | Must / R1 | As Lead or Admin, I unlock an approved estimate with a reason; I see a | 6 test(s); first tests/acceptance/aqp-approved-immutable.test.ts:188 | FR-id cited in test | Pass (CI) |
| FR-064 | Must / R1 | As the business, the status runs DRAFT → PREPARED → APPROVED → QUOTED, | 11 test(s); first tests/e2e/estimate-send-back.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-065 | Must / R1 | As the business, an approved estimate keeps the fields, formulas, rate | 6 test(s); first tests/acceptance/aqp-approved-immutable.test.ts:14 | FR-id cited in test | Pass (CI) |
| FR-100 | Must / R1 | As Lead or Admin, when any input of the estimate is updated after a ca | 9 test(s); first tests/e2e/export-refusal.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-101 | Must / R1 | As the business, an estimate cannot be approved and locked while its t | 8 test(s); first tests/e2e/export-refusal.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-103 | Should / R1 | As Lead or Admin, when I approve at a price that differs from the calc | 7 test(s); first tests/e2e/approve-override.spec.ts:12 | FR-id cited in test | Pass (CI) |
| FR-106 | Must / R1 | As Lead or Admin, when rates, material prices or exchange rates have c | 4 test(s); first tests/e2e/rates-changed.spec.ts:15 | FR-id cited in test | Pass (CI) |
| FR-107 | Must / R1 | As Admin, I cancel an approval by giving a reason and my password (the | 7 test(s); first tests/e2e/cancel-approval.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-108 | Must / R1 | As Admin, after I have cancelled an approval, I can remove its price i | 3 test(s); first tests/e2e/remove-price.spec.ts:13 | FR-id cited in test | Pass (CI) |
| FR-109 | Must / R1 | As Lead or Admin, I can set an RFQ (a task and its estimate) to Igno | 7 test(s); first tests/e2e/ignore-restore.spec.ts:27 | FR-id cited in test | Pass (CI) |
| FR-110 | Must / R1 | As Lead or Admin, I press "Mark as quoted" on an APPROVED estimate onc | 5 test(s); first tests/e2e/mark-quoted.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-111 | Should / R1 | As Lead or Admin, I see a marker chip, not a status, that tells whethe | 1 test(s); first tests/integration/export/download-log.test.ts:11 | FR-id cited in test | Pass (CI) |
| FR-066 | Must / R1 | As Lead or Admin, I download an .xlsx that replicates the worksheet: h | 1 test(s); first tests/integration/export/layout.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-067 | Must / R1 | As Lead or Admin, the export has one row per tree node in depth-first  | 3 test(s); first tests/integration/export/rows-and-pictures.test.ts:27 | FR-id cited in test | Pass (CI) |
| FR-068 | Must / R1 | As Lead or Admin, every column is exported, including cost lines hidde | 2 test(s); first tests/integration/export/rows-and-pictures.test.ts:27 | FR-id cited in test | Pass (CI) |
| FR-069 | Must / R1 | As Lead or Admin, the export has one total only: BL2, BN2 and BO2 are  | 3 test(s); first tests/e2e/export-totals.spec.ts:14 | FR-id cited in test | Pass (CI) |
| FR-070 | Must / R1 | As the business, Lead and Admin can download the Excel file only while | 5 test(s); first tests/e2e/export-refusal.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-071 | Should / R1 | As Lead or Admin, the Excel file is named `<Customer Short Name>_<Subj | 1 test(s); first tests/integration/export/layout.test.ts:19 | FR-id cited in test | Pass (CI) |
| FR-119 | Must / R1 | As Lead or Admin, the downloaded .xlsx holds two tabs in the same layo | AQP-518 (STORY-CR02-3): perf/export-memory.test.ts:34; unit/export/build-workbook-formulas.test.ts:11 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-072 | Must / R2 | As Admin, I see the worksheet as a column list (letter, label, section | AQP-337 (STORY-08.01): e2e/config-fields.spec.ts:7 [3w]; integration/config/fields-list.test.ts:12 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-073 | Must / R2 | As Admin, I edit a formula in an editor with autocomplete, live check  | 1 test(s); first tests/e2e/formula-editor.spec.ts:11 | FR-id cited in test | Pass (CI) |
| FR-074 | Must / R2 | As Admin, I insert an input, an output, or an input with its cost colu | 8 test(s); first tests/e2e/estimate-form-choice.spec.ts:12 | FR-id cited in test | Pass (CI) |
| FR-075 | Must / R2 | As Admin, inserting or deleting a field re-letters later fields automa | 5 test(s); first tests/e2e/delete-field.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-076 | Must / R2 | As Admin, I delete a field only after every formula using it has chang | 2 test(s); first tests/e2e/delete-field.spec.ts:10 | FR-id cited in test | Pass (CI) |
| FR-077 | Must / R2 | As the business, every configuration change creates an immutable versi | 14 test(s); first tests/e2e/checkpoints.spec.ts:7 | FR-id cited in test | Pass (CI) |
| FR-078 | Must / R2 | As Admin, I save named checkpoints, list them and revert to one; rever | 4 test(s); first tests/e2e/checkpoints.spec.ts:7 | FR-id cited in test | Pass (CI) |
| FR-079 | Must / R2 | As Admin, I view and filter the change history (who, when, old → new)  | 1 test(s); first tests/integration/config/checkpoints-revert.test.ts:23 | FR-id cited in test | Pass (CI) |
| FR-080 | Must / R2 | As Admin, formula save, field delete and checkpoint revert each requir | 10 test(s); first tests/e2e/checkpoints.spec.ts:7 | FR-id cited in test | Pass (CI) |
| FR-081 | Must / R2 | As an Engineer, when a task is assigned I receive an e-mail (Cc the as | 1 test(s); first tests/unit/auth/password-reset-service.test.ts:83 | FR-id cited in test | Pass (CI) |
| FR-082 | Must / R2 | As an Engineer, when my task becomes overdue I receive an e-mail (Cc t | 1 test(s); first tests/unit/jobs/overdue-scan.test.ts:29 | FR-id cited in test | Pass (CI) |
| FR-083 | Must / R2 | As an Engineer with overdue tasks, I receive a daily digest at 11:00 A | 1 test(s); first tests/unit/jobs/daily-digest.test.ts:31 | FR-id cited in test | Pass (CI) |
| FR-084 | Must / R2 | As the business, no e-mail is sent twice for one event, every send and | 1 test(s); first tests/unit/auth/password-reset-service.test.ts:83 | FR-id cited in test | Pass (CI) |
| FR-085 | Must / R1 | As any user, every screen adapts to mobile, tablet and desktop as in t | AQP-370 (STORY-10.08): unit/playwright-system-deps.test.ts:126; unit/ci-workflow.test.ts:346 / AQP-388 (STORY-CR1): e2e/compact-layout.spec.ts:9 [3w]; unit/compact-layout.test.ts:13 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-086 | Must / R1 | As any user, I see the "Red Leads" brand, decided by the delivery lead | AQP-28 (STORY-10.02): unit/cn.test.ts:9; unit/components-json.test.ts:11 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-087 | Must / R1 | As a future user, the estimate screen leaves room to show a drawing be | 2 test(s); first tests/e2e/estimate-layout.spec.ts:8 | FR-id cited in test | Pass (CI) |
| FR-088 | Should / R1+ | As any user, I see clear loading, empty and error states and a confirm | 4 test(s); first tests/e2e/design-system.spec.ts:52 | FR-id cited in test | Pass (CI) |
| FR-089 | Must / R1 | As the business, every page has a title, meta description and Open Gra | AQP-308 (STORY-10.03): e2e/metadata.spec.ts:12 [d]; unit/metadata-coverage.test.ts:10 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-090 | Could / R3 | As any user, I can choose light or dark mode. Outside scope A (the | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-091 | Must / R1 | As Accucut's IT person, I install and update the system on the Windows | AQP-310 (STORY-10.04): security/manifest-completeness.test.ts:26; unit/windows-deploy-files.test.ts:7 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-120 | Must / R1 | As any user, every date the portal prints on a screen or in an e-mail  | AQP-519 (STORY-CR02-4): unit/time-ist-date.test.ts:7; acceptance/aqp-123-exchange-rates.test.ts:141 | Mapped by story (QA judgement; no FR-id in tests) | Pass (CI) |
| FR-092 | Won't (this  / R-OFF | Offline use: the portal can be used without internet, "like running a  | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-093 | Won't / - | Show a drawing beside the form and read data from drawings. | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-094 | Won't / - | "Copy from part" and "Apply to selected" actions (rejected). | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-095 | Won't / - | "Not needed for this part" switch: closed, not built. Their own wo | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-096 | Won't / - | Import of past Excel estimates (ASSUMPTION-25). | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-097 | Could / R3 | UI-sample extras not in the SPEC (finding F-16), ranked by the product | - | Out of G8 scope (Won't / Could / parked) | n/a |
| FR-123 | Must / GOAL-03, | As Admin, I keep for each customer the Code (the Short name), Name, Ty | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-124 | Must / GOAL-03 | As Admin, I find on the Customers list the details shown today and no  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-125 | Must / GOAL-03 | As Admin, I open a customer's page by clicking or tapping anywhere on  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-126 | Must / GOAL-03 | As Admin, I see on that page all the customer's fields, its phone numb | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-127 | Must / GOAL-03 | As Admin, I change any field of a customer by hand on that page (the C | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-128 | Must / GOAL-03 | As Admin, I give a customer any number of phone numbers and add, edit  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-129 | Must / GOAL-01, | As Admin, I import an Excel file in the delivery lead's format (sheet  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-130 | Must / GOAL-01, | As Admin, I see a preview before anything is written: rows to add, to  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-131 | Must / GOAL-01, | As Admin, I confirm to write the good rows or cancel to write none, th | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-132 | Must / GOAL-01 | As Admin, I import the same file, or a corrected one, as often as I ne | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-133 | Must / GOAL-06 | As Admin, I rely on an audit record of every customer the import adds  | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-134 | Must, on t / GOAL-01, | As Admin, I download the current customers in the import format, and t | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-135 | Must / GOAL-02 | As an Engineer or Lead, I see no more of a customer than today: an Eng | - | Out of G8 scope (CR-04, after H1) | n/a |
| FR-136 | Should / GOAL-01 | As Admin, I download the problem rows that the import skipped, in the  | - | Out of G8 scope (CR-04, after H1) | n/a |

## 5. ACs and checks with no automated evidence, and what a person does

"Needs a human" means no agent can produce the evidence (a real device, an elevated Windows window, a real mailbox, or the delivery lead's eyes). Steps use invented data only (Test Admin, Test Lead, Test Engineer, `@example.test`, "Test Customer 1"). Full step text is in `docs/07-qa/g8-regression-summary.md` Appendix A, `docs/07-qa/device-steps-DEF-152-E1-E2.md` and `docs/07-qa/rehearsal-step-sheet-reduced-2026-12-07.md`; the short form is here.

| # | What has no automated proof | Story / FR / defect | Who | Steps (short form) and pass rule |
|---|----------------------------|--------------------|-----|---------------------------------|
| H-1 | Typed text is not lost when leaving a page on a real iPhone or iPad (E1 steps 2 to 7, E2); E1 step 1 passed 7 Dec | DEF-152 (Sev-1), G8-C-DEF152-IOS | delivery lead | Follow `device-steps-DEF-152-E1-E2.md` on the Railway preview with #938. Safari on the device, Test Lead, an invented Prepared estimate; write the device, iOS and Safari version. **Pass:** each step's stated result. **Fail (open Sev-1):** typed text lost or the page cannot be left |
| H-2 | The row toolbar on the Lead's tree shows only for the pointed or open row, with no jump (ED-32) | DEF-131 (Sev-2), G8-C-FR064; Appendix A9 | delivery lead | Test Lead, a Prepared estimate with 6+ rows, 1366 px, mouse. (1) Pointer outside the tree: no toolbar anywhere. (2) Point at a row: that row's toolbar only; move slowly down five rows: one toolbar at a time, no row moves. (3) Tab to a row: its toolbar shows. (4) On the tablet, a finger on a row shows its toolbar. **Fail:** two toolbars, or a row that moves |
| H-3 | Parts tree reading at three widths and legends at 100 % and 200 %; tint and tile contrast; touch drag of the tree width on the workshop tablet | DEF-081 close-out, A1, A2, A3 (AQP-426) | delivery lead | Appendix A1 (1366, 768, 360 px; legends at 100 % and 200 %), A2 (tell the four kinds apart by symbol alone; Windows high contrast on then off), A3 (finger on the grip drags the width; reload keeps it; Tree width button Narrow, Wide, Standard) |
| H-4 | A real restore of a backup on the Windows package, both runs (R17, R18) | DEF-087 (Sev-2, provisional), G8-C-DEF087, AQP-312 AC-7/AC-8 (superseded by DL-362) | delivery lead, QA records | Reduced rehearsal sheet rows R17 and R18 on the release package. **Pass:** the restore succeeds both times and the data is back. R19 alone does not close it (DL-602 note (3)) |
| H-5 | Interrupted migration, deploy lock, README "P3009" (P3a, P4b, P4c); the update applies the DEF-173 migration, both services start, one backup and restore | DEF-163 (Sev-2, rehearsal half), DEF-173 update check | delivery lead | Appendix A8 rows P3a, P4b, P4c and rehearsal Part C to E. **Pass:** each message and exit code as written |
| H-6 | A date printed on any screen reads dd/mm/yyyy (CR-02 item 4); proved at unit level only | AQP-519, FR-120 | delivery lead or QA in a 10-minute look | Test Lead, 1366 px: My tasks and Task queue (deadline), an estimate header, Audit (SCR-16), Settings (Last backup). **Pass:** every date is two-digit day, two-digit month, four-digit year (for example 09/12/2026) and none is month-first or has a month name. E-mail is off at go-live, so no e-mail date is expected on the install |
| H-7 | Excel desktop opens the download without a repair prompt; two tabs "Quotation" and "With formulas", styled; values and formulas unchanged | AQP-518, AQP-529, NFR-027, Appendix A5 | delivery lead or QA | New download from the rehearsal install, Excel desktop. **Pass:** the A5 rule (a) to (f). **Any prompt or changed value is a Sev-2** and the remedy is an immediate revert PR |
| H-8 | The emergency Admin password command: refused from a non-elevated window, works from an elevated one | AQP-428 AC-13, AQP-439, Appendix A4 | delivery lead | Appendix A4 steps 1 to 4 (also the AQP-439 hand-off). **Pass:** elevated run finishes with exit code 0 and one audit entry; non-elevated run never starts and changes nothing |
| H-9 | One real mail through the real mailbox (MAIL-1 to MAIL-4) | AQP-355, G8-C-MAILOFF | delivery lead | Only if e-mail is to be on at go-live; otherwise e-mail stays off (DL-534, DL-602 note (4)) and the story stays a human step. Order in Appendix A8 |
| H-10 | The bare portal address and the logo behave on the installed app | DEF-164 (Sev-3), Appendix A6 | delivery lead | Signed out, type the address followed by `/`: land on sign-in, then on My tasks (Engineer) or Task queue (Lead, Admin), no "being built" text. Click the logo: stay on the landing page |
| H-11 | The 10-level cap of nested Sub-Assemblies on screen (BR-071); proved at the service level only | AQP-517, FR-118 | optional, QA | Test Engineer, one Main Assembly, add a Sub-Assembly under a Sub-Assembly down to level 10. **Pass:** nothing deeper than level 10 can be added, any refusal is in plain words, and nothing is written |
| H-12 | "Every one of the 98 skipped E2E tests is a by-design width gate" | all | QA (agent), on the frozen head | Read the skip condition of each of the 98 in the frozen head's log or spec. Not a human step. **Not verified** at H0 |

AC counts for this review: **128 Jira Story rows**: 120 have automated evidence at H0 and passed; **8 have none or only partial** (AQP-355 and AQP-312 AC-7 and AC-8 by design; AQP-519 and AQP-529 mapped by hand with unit evidence only; AQP-520 mapped by hand to E2E and unit anchors; AQP-517 service-level for the cap; AQP-398 and AQP-402, two test files each, kept as thin). **FR rows: 114 of 114 in-scope FRs have a test or a mapped story; 0 without.** Items that need a human: **H-1 to H-10** (10), plus H-11 optional and H-12 an agent task. Items "Not verified": H-12 and the content of 98 skips.

## 6. Open defects at H0, by severity

Source: `docs/07-qa/defects/DEF-*.md` (209 files, read for Severity and Status) cross-checked with the Jira Bugs that are not Done (read 2026-12-10 04:50Z). DEF-206, DEF-207, DEF-210, DEF-211, DEF-161 and DEF-177 are being updated by another QA instance; they are counted from their current text and not edited here.

| Severity | Open | Which |
|----------|------|-------|
| Sev-1 | **1** | **DEF-152** (iOS leave guard; fixed on master by #845; open only until E1/E2 pass on a real device: H-1) |
| Sev-2 | **4** | **DEF-131** (ED-32 by hand: H-2); **DEF-087** (provisional; rehearsal restore: H-4); **DEF-163** (rehearsal half: H-5); **DEF-171** (accepted in writing for G8, DL-544 and DL-545; fix by Fri 11 Dec; a hardening-window item, Jira AQP-537 To Do) |
| Sev-3 | about 44 by record text; **39** open Jira Bugs carry `sev-3` | mostly Test or budget items (DEF-140 to 144, 155 to 157, 186 to 211) and the DEF-057, 068, 071, 074, 082, 085, 088 flakes; Product ones: DEF-164, DEF-169, DEF-185, DEF-188, DEF-114 (reopened at Sev-4, Jira title still says Sev-3), DEF-210 and DEF-211 (product not excluded; DEF-211's product cause is fixed in #1091) |
| Sev-4 | 18 (Jira: 18 open with `sev-4`) | DEF-019 and the DEF-100 to DEF-138 conformance list |

Counts by record are by Severity line and Status text; the Status wording varies, so the count of open Sev-3 by record is approximate (the Jira figure is exact for what Jira holds). The Sev-1 and Sev-2 rows above are exact (read one by one).

**New defects raised by this review: none.** No Jira Bug or GitHub issue was created (next free number DEF-212). No Sev-1 or Sev-2 needs reporting at once.

## 7. G8 conditions in QA's lane (Part 3 of `g8-readiness-decisions.md`)

| Condition | State at H0 (QA reading) |
|-----------|-------------------------|
| G8-C-DEF150-PROD | **Met.** DEF-150 closed 3 Dec (CI 47147279653, production build, 360 and 1366 px); GitHub #846 is CLOSED |
| G8-C-FR064 | **Open, one term.** Row E: ED-4, ED-6, ED-9 verified 4 Dec on push 47269672801. ED-32 by hand (H-2) is the remainder |
| G8-C-DEF087 | **Open.** Stage 13 is green on every push since #730 (H0: 639 passed, 0 failed). R17 and R18 need the delivery lead (H-4) |
| G8-C-DEF152-IOS | **Open.** H-1 |
| G8-C-NFR9, G8-C-PRF811-NFR9 | reviewer-performance's reading at H1 (PRF-G8-01, route B1). QA dispatches the Nightly on H1 if asked (release plan I-09) |
| G8-C-NFR10 (b), G8-C-MAILOFF, G8-C-ADMFB read-back | reduced rehearsal rows R21, R7 R9 R10 and the ADMFB read-back (H-4, H-5, H-9) |
| G8-C-PICNAME (b-ii) | The PF-21c case line is present and passed at the three widths in the H0 push run (`estimate-review-first-paint-move.spec.ts:121`, [mobile] [tablet] [desktop]). The condition named run 46336314952; QA reports the H0 reading instead. Master confirms |
| G8-C-UX05 | **Met** (DEF-166 verified and closed 4 Dec on docs PR #919); master reads at G8 |
| G8-C-AUDIT-CROSS-SPAWN, -UNZIPPER, -NEXTADV | `package-lock.json` at H0 has cross-spawn 7.1.1, unzipper 0.12.4 under exceljs, next 16.4.5; Stage 7 inside "Stages 1 to 11" is success at H0. Met |
| G8-C-AC8 | Closed by the fallback (DL-362), not by a PASS; the recommendation says so |
| Stage 11b ceiling | `/estimates/[code]` 196,890 B at H0 and **196,900 B on #1091's PR run 48468267801**: headroom 110 B and 100 B against the 197,000 ceiling (DL-613). Inside, but 100 B is thin: any further `src` change to that route needs a fresh reading |

## 8. Story status check (Jira, read 2026-12-10)

| Key | Jira before | QA finding | Action |
|-----|-------------|-----------|--------|
| AQP-516, AQP-517, AQP-518, AQP-519, AQP-520, AQP-521, AQP-524 | In Review (PRs merged) | Tests at H0 pass in CI 48463994515; the mapping is section 3.1. Thin points: the cap message (AQP-517) and printed dates (AQP-519) are proved below the E2E level; H-6 and H-11 are the optional eye checks | **Transition to Done** (QA owns Done) |
| AQP-523 (Bug, quick fix, leading-dot decimals) | In Review | `tests/unit/leading-dot-decimals.test.ts` passes at H0 | **Transition to Done** |
| AQP-312 (guided restore) | In Review | AC-1 to AC-5 by Pester (Stage 13); AC-7 and AC-8 superseded (DL-362); the real restore is open (DEF-087, H-4) | **Left In Review** until R17 and R18 |
| AQP-355 (real mail, human step) | To Do | No `deferred` label; it is a human step, off at go-live by default | Left To Do. Suggest the scrum-master adds `deferred` or the delivery lead decides |
| AQP-439 (T11 subtask, rehearsal hand-off AC-13) | To Do | Human step H-8 | Left To Do |
| AQP-575 (CI capacity, DL-666) | To Do | The records say it merged; Jira status looks stale | Report only (orchestrator) |
| AQP-24, AQP-25 (Epics) | To Do | Epic status is not QA's | Report only |
| AQP-4, AQP-11 (open questions Q-03, Q-18) | To Do | Not stories | Report only |

Every other Story in Jira is Done.

**#696 (AQP-405 QLT-05, Minor, DL-312 list).** Not confirmed as closed. The Lead and Admin screens now call `treeActionsOffered` (`review-page.tsx:89`, `estimate-review.tsx:148`) and are covered by `review-tree-edit-wiring.test.ts:70` and `review-island-seed-wiring.test.ts:94`, with E2E that the actions are absent when not offered (`estimate-review-tree-area.spec.ts:283`, `ignore-restore.spec.ts:629`). The Engineer's workspace still calls `canEditInputs` directly (`estimate-workspace.tsx:105`) while the comments at `row-actions.tsx:67` and `tree-panel.tsx:43` say the actions follow `treeActionsOffered`; `tree-actions.test.ts:23` only proves the two equal. The issue's own suggested fix (call it, or correct the comments) is not met for the Engineer path. It stays open as a Minor for master.

## 9. Regression of record for the frozen head

Delta H0 to the frozen head (DL-706 (2)(b), DL-707 (4)): #1088 (squashed as `20e0d6a4`; tests only), #1090 (type only: `'form'` added to the `Omit` list in `submit-button.tsx`; `guarded-form.test.ts`), #1091 (**product `src`**: `recalculate-button.tsx` adds `data-recalculating={busy}`; `figure-tiles.tsx` keys the totals skeleton on `[data-recalculating=true]` instead of `[aria-busy=true]`; QLT-G8-01, DEF-211's product cause), #1092 (tests and `eslint.config.mjs`: a CSP-violation watch for every context).

**What QA reads on the frozen head's push CI (checklist):**

1. The master-push run is green on all jobs on attempt 1: Stages 1 to 11, 11b, five E2E shards, Stage 13. Record run id, head, and the counts (H0: 609 + 790 files, 19,107 tests; E2E 2,924 passed / 98 skipped / 1 flaky / 0 failed; Pester 639).
2. Stage 11b `/estimates/[code]` is at or under **197,000 B** (H0 196,890; #1091's PR run 196,900). The CI limit shows 200,000, so read the number by hand.
3. The E2E count is not lower than H0 less skips (a lower count means a test was lost); read the new cases: the unit cases of #1091 (`estimate-review-screen.test.ts` "QLT-G8-01" and `recalculate-client.test.ts`), the CSP watch cases of #1092 (`tests/unit/csp-violation.test.ts`), and the flaky list (H0: ED-37 `estimate-review-tree.spec.ts:169` desktop).
4. **Re-verify these ACs, because #1091's code is theirs:** AQP-321 (06.04 Recalculate, cleared figures, AC-1 to AC-12), AQP-319 (06.02 review totals), AQP-520 (Tool Cost tile), AQP-317 and AQP-316 only where the Recalculate button is on the page, AQP-323 and AQP-324 (approve and override read the totals: `approve.spec.ts:319`, DEF-211), FR-121, FR-115, and NFR-002 (`canary-scan.spec.ts`, 27 tests per width) because the tile markup changed. #1090 touches every form's submit button: re-read AQP-316 (save draft), AQP-390 (assign) and the guarded-form unit tests, which are green at H0. #1092 touches every E2E context: confirm no spec was skipped to make it pass.
5. DEF-211 closes only after two clean master pushes after #1091; DEF-210 after two after #1088 (DL-705, DL-707). QA reads, master rules.
6. Hand evidence still owed on the frozen package: H-1 to H-8.

## 10. Issues for other roles (records)

- **reviewer-performance / orchestrator:** the headroom of 100 to 110 B on `/estimates/[code]` is the thinnest in the product. If the delta moves it past 197,000 B it is a G8-C finding, not a defect.
- **QA records (not edited here, another QA instance owns them):** DEF-173 reads "New" in its record, DEF-176 reads "Open" with the 5 Dec time-box text, and DEF-163's Jira bug AQP-527 is Done while the record keeps the rehearsal half open; DEF-114 is Sev-4 in the record and Sev-3 in the Jira title. These are record-hygiene gaps for the G8 records pass.
- **scrum-master:** AQP-355 has no `deferred` label; AQP-575 looks stale.
- **product-manager:** QLT-G-03 (the Engineer is never shown the send-back reason) is still a product question.

## 11. Verdict

- **Automated side: ACCEPT-ready at H0.** 2,924 E2E, 19,107 Vitest and 639 Pester tests passed, 0 failed, 1 flaky that is an open record. Every Story has a test; every in-scope FR has a test or a mapped story. No new defect.
- **QA rule: REJECT as it stands** because one Sev-1 (DEF-152) and four Sev-2 (DEF-131, DEF-087, DEF-163, DEF-171) are open. Four are waiting for hand evidence (H-1, H-2, H-4, H-5); DEF-171 is accepted in writing for G8. None is a product failure that QA found.
- **To flip to ACCEPT:** the delivery lead runs H-1, H-2 and the reduced rehearsal (H-4, H-5); QA reads the frozen head's push CI by the checklist in section 9 and re-verifies the delta ACs; or the delivery lead waives the items in writing.

## 12. Limits of this review

- No test was run by QA; all results are from CI at H0 and from reading code and records.
- The AC citation method is lossy (section 2): a test that cites no story id, or the wrong one, is invisible to it.
- The 98 skips and the full skip conditions are not read (H-12).
- Sev-3 counts are approximate because Status wording varies across 209 records.
- No customer workbook was opened; no secret or real personal data is in this file.
