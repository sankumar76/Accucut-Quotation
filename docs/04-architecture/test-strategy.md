# Technical Test Strategy — Accucut Quotation Portal

| Field | Value |
|-------|-------|
| Version | 0.63 (2026-12-23, **8.3.1's note records the developer's verification of steps 4 and 7 on the development PC and the points not yet tested**. Listed in the change log). Earlier, 0.62 (2026-12-23, **8.3.1 steps 4 and 7 rebuilt from the developer's sampler-alone check: processes read by ID through `Get-Process` with a held 1 s cadence, the Docker VM from its own counter, parents in a file of their own; master's interval wording of DL-962 answer note 3 in step 7, with the code at (time stamp − 1 s, time stamp]; UTF-8 load files; C34's meaning unchanged**. Listed in the change log). Earlier, 0.61 (2026-12-23, **8.3.1 way 1 corrected from the developer's dry run on `073ed5c7`: a new sampler that sees processes started after it (`Get-Counter` per sample, replacing `typeperf`), a measurement block with the per-run overlap rule and UTC throughout, and tear-down, logging and commit checks; 8.3's sampler paragraph follows; C34's meaning unchanged**. Listed in the change log). Earlier, 0.60 (2026-12-23, **DL-962 C36: 8.3.1 way 2 carries master's amendments (i) to (iv), the way-2 stall rule and the managed-platform "same size" rule; "subject to master's confirmation" becomes DL-962 C36**. Listed in the change log). Earlier, 0.59 (2026-12-23, **8.3.1 gains way 2, Railway Pro (managed): a throwaway Railway project, with a table of what it can and cannot meet of C34 and rule (A), and the judgement that it gives a valid reading for a Railway-hosted portal (master to confirm the visible-cause void rule); marked not yet dry-run; neutral wording for the DL**. Listed in the change log). Earlier, 0.58 (2026-12-23, **C35 (the DL-962 answer note): new 8.3.1, the delivery lead's run procedure for the judged NFR-033 reading on the hosting machine or a machine of its size**, for the revert and the preview verdicts, against a throwaway PostgreSQL server on 127.0.0.1, never a live system; the full 7e seed, 20 runs, the vacuum, the load ceiling and its sampler where the platform allows, the C34 record, tear-down and what to send back. Listed in the change log). Earlier, 0.57 (2026-12-23, **The shard balance guard's bound follows Playwright's grouping (#1202, AQP-675; section 10.5 item 2).** A serial group, or a chunk of tests that share `beforeAll`/`afterAll`, is never split by `--shard`, so "differ by at most one" held only by chance. The bound becomes 1 + 2 x (G - 1), with G a pinned constant; it must still fail the per-file plant. Listed in the change log). Earlier, 0.56 (2026-12-23, **DL-962 (5): how the NFR-033 verdict is read from the next head of #1203.** Section 8.3 gains the load ceiling declared as C16's non-timing cause (only the test's PostgreSQL container up; CPU 15 % or less over the 60 s before; outside load 15 % or less over each timed run), void attempts listed with their causes, `RUNS` 20 judged on the 19th value with the median reported, `VACUUM (ANALYZE)` before every run outside the timer, the stall rule, the judged G8 reading on the production host or a staging VM of its class, and what the verdict file changes; the section 8 row follows. Listed in the change log). Earlier, 0.55 (2026-12-23, **CR-03 NFR-033: the revert's timed verdict runs alone in `tests/perf/` (section 8 row, new 8.3), with a merge hold on C3-3a's and C3-3b's pull requests, an extra reading on any later pull request that touches the revert path, and readings at the C3-6a and final reviews (DL-960 C15 to C17, C19; ADR-022 Addendum 3).** Earlier, 0.54 (2026-12-22, **DL-944: the records line and the master line reconciled as a union, on the true content base #714 (`ac4efd4f`).** The two lines both used 0.48 to 0.50, for different content; both are kept, and a doubled number cited in `src/` or `tests/` means the master line. No clash. No rule changed. Listed in the change log). **Records line** (records-u, 0.47a and 0.48 to 0.50, last at `f59698c7`): 0.50 (2026-12-15, SQR-583-72: section 4 gains one sentence, review is the control for the CR-04 golden-digest fixtures and a base-branch CI check is a post-G8 follow-up, GitHub #1117; listed in the change log). Earlier, 0.49 (2026-12-10, records pass: section 10.5 items 12 and 13 and the three-shard rule point to the five-shard, three-worker layout on `master` since AQP-575 `bfcb4089`; STD-03 done with architecture §9.2 v0.73; no rule changes; listed in the change log). Earlier, 0.48 (2026-12-08, the delivery lead's option (b) on DL-665 (5), recorded in DL-666; RISK-051: section 10.5 item 13, stage 12 runs three workers per shard across five shards, with no time-out, retry or assertion change, the 50-minute job limit kept and the fan-in `Stages 1 to 11` covering all five; the expected shard time, QA's re-read of DEF-204, DEF-206 and DEF-207 on the next two `master` pushes, and the developer's implementation note; no branch-protection change; listed in the change log). **Master line** (#1100 for 0.48 to 0.53, at `bf9b3a34`): 0.53 (2026-12-15, ADR-023 decision 12.3.1, SQR-585-04: section 13.6's 14.04 row states the download's audit entry as built, in the read's transaction, with no entry and no file on any failure. Listed in the change log.) Earlier: 0.52 (2026-12-14, AQP-583: the planner landed on PR #1106 (c841d55f, 2015ac62). Section 10.5 retires the temporary planner guard: the `customer-import-planner-guard.spec.ts` row is marked removed and the allow-list is back to thirteen files and 56 tests, as `tests/unit/one-width-tag.test.ts` pins; the guard paragraph no longer names the file; the #1106 CI-reading paragraph is retired, so #1106 is read like any other PR. Section 10 keeps the one rule still in force from it, SQR-583-37, for every PR: while CLAUDE.md section 9 (4) holds, the Nightly job `CI feedback time` is the only check allowed to be red, a G8 known item; listed in the change log). Earlier, 0.51 (2026-12-14, SQR-583-37, the coordinator's decision of 2026-12-14: section 10.5, the #1106 CI-reading paragraph gains one line naming the Nightly job `CI feedback time` as the only other check allowed to be red while CLAUDE.md section 9 (4) is in force, a G8 known item; the rest of the rule is unchanged; listed in the change log). Earlier, 0.50 (2026-12-14, SQR-583-24, delta review 2 of PR #1106 (AQP-583), approved by the coordinator 2026-12-14: section 10.5, the #1106 CI-reading paragraph is tightened. The only acceptable failure is the guard's own, exactly one failed test whose message begins `SQR-583-06`; any failure attributed to the guard spec under another title, such as "Content Security Policy violations" pinned on it by the shared `test` fixture, is a real failure; the guard row is unchanged; listed in the change log). Earlier, 0.49 (2026-12-14, AQP-583 (STORY-14.02), PR #1106 at 951f63ff: section 10.5 item 2, new row `customer-import-planner-guard.spec.ts`, the deliberate red guard of SQR-583-06, allowed at one width with no retry and temporary; the allow-list becomes fourteen files and 57 tests; new paragraph on how to read CI on #1106; listed in the change log). Earlier, 0.48 (2026-12-13, CR-04, story 14.05 AC-1 (AQP-586): new section 13, the tests of the customer master, import and download under ADR-023, with NFR-037 measured as server work only; the change log becomes section 14). Earlier, on both lines, 0.47 (2026-11-24, ADR-015 Amendment 3.4: the AQP-312 full-administrator fallback. Section 10.8: no JEA endpoint in stage 13, new exact and negative ACL assertions, `restore.ps1` run as an administrator up to the copy list, `Jea.Tests.ps1` removed. The A-35 rehearsal row reads "as a local administrator"). Earlier, 0.46 (rulings on AQP-370 and AQP-371, 2026-11-19: new section 8.2, one tool for NFR-010 and NFR-011, the Node load script of 8.1, with k6 dropped, the nightly "Capacity and latency" job, the pre-release run on staging and the own-password line measured on the production host before G8; new section 10.9, the heavy E2E, responsive and accessibility suites in a separate Playwright configuration and a nightly job that is not required, with only the manifest guard in the required check; sections 2, 8, 9 and 10 follow; listed in the change log). Earlier, 0.45 (rulings on EPIC-09 stories, 2026-11-18: section 4 CI row, the Mailpit service in the `verify` job only, pinned, the required check unchanged; listed in the change log). Earlier, 0.44 (AQP-308, 2026-11-18: section 10.5 item 2, new row `metadata.spec.ts`, whole file at one width; the allow-list becomes thirteen files and 56 tests; listed in the change log). Earlier, 0.43 (DL-230 (5)(c), 2026-11-18: section 10.2's Tool, Browser and Baseline rows for `@lhci/cli` 0.16.1 with Lighthouse 13.6.0, and B0 = 2594.5 from run 44292597690). Earlier, 0.42 (AQP-331 review, 2026-11-16: section 11 lists the export thread's entry `src/worker/export-thread.ts` as not measured, with the reason). Earlier, 0.41 (ADR-015 Amendment 3.2, 2026-11-15, AQP-311: section 10.8 adds the batch-right assertions to stage 13). Earlier, 0.40 (ADR-015 Amendment 2, 2026-11-14: section 10.8 requires the trust-flow tests of STORY-10.04 and Node 22 from Program Files in the stage 13 install). Earlier, 0.39 (ADR-015, 2026-11-13: stage 13 runs on `windows-latest`, new section 10.8; the staging, NFR-030, A-35 and DL-034 rows read the Windows scripts). Earlier, 0.38 (DL-191 F9 for AQP-81, PRF-02. Section 10.5 item 2 rules one test of `account.spec.ts` at one width, the AC-6 block test; the other three account tests keep three widths. The allow-list becomes twelve files and 53 tests, and the guard paragraph names the file; listed in the change log). Earlier, 0.37 (DL-185 condition A for AQP-276, the fourth-shard enabler. Section 10.5 item 12 adds the following before the ten-run measure, with no pass line moved: the suite of each set (base 900 listed, head 903, both 891 real tests, plus Q and R); the expected medians on the post-AQP-142 suite (base 5:40 to 6:00, head 4:50 to 5:15, gain 35 to 50 s); the host-draw exit's comparator (the base's median minus the head's median, at least 20 s); a slow host is not replaced; a queue wait over 20 s, or a Next.js cache that is not an exact hit, is replaced within DL-128 (4)'s budget; proposal P-1 (a same-day exit for the 5:30 line, not applied); STD-03 goes with the AC-8 record; listed in the change log). Earlier, 0.36 (DL-176, DL-178 and DL-167 (2), routed by master on AQP-1 11630 and briefed in 11632. Section 10.3: the nightly window rule for GitHub #328 (deliverable branches only, first attempts whose required job succeeded, paged until 20 qualify within 72 hours, floor 13 kept). Section 10.5, new item 12: the manual gate-(b) reading by that rule, 20 runs, median 5:18, p95 5:50, so the fourth-shard gate is met and the rule is applied, with what the enabler must contain. Section 8.1, new: the NFR-011 master-data volume check, 500 customers × 50 items, seeded through the API, p95 at 25 virtual users, nightly and on demand, feasible with no product code. Section 10.7, new: OBS-1, the E2E web servers pipe stdout in every run; listed in the change log). Earlier, 0.35 (section 10, DL-161 condition D for AQP-237: the Vitest totals of record, `master` 2891457 at 2,922 / 5,285 / 778 / 24, and PR #250's fix head 57acbae at 3,078 / 5,441, +156 / +156 / +0 / +0; the architecture test's PRF-01 baseline as a range with a host factor, 4.4 to 10.5 s observed, with reviewer-performance's attribution, the meaning of AC-5's 10 s line and the PRF-03 trigger; section 10.5 item 11: the main job's slack is reported beside the path; listed in the change log). Earlier, 0.34 (section 10: `tests/support/spec-access.ts` and `tests/support/route-calls.ts` join the G12 scope, QLT-13 of AQP-130, DL-144 (3) and DL-150 (6); the Vitest totals of record, 5,237 on `master` b3403e3 and 5,277 with PR #235, and how many cases a new blocked repository or service file generates; listed in the change log). Earlier, 0.33 (section 10.5, new item 10: AQP-130's own-width test "(e)" moves, unchanged, from `treatments-focus.spec.ts` into the ruled own-width file `masters-table-actions.spec.ts`. No guard, pinned list or configuration changes, the E2E passed total stays 778, and master reads the commit at G7 with no review round; listed in the change log). Earlier, 0.32 (section 10.5, item 9: the 35 s balance line is withdrawn (PRF-01, DL-137) and balance is reported only, by counts, step times and host-free work. A balance story is worth it only at 80 s or more of host-free excess. The v0.31 claim about the model is corrected, the cut is credited with structural value only, and the skip marker is file-level (QLT-01); listed in the change log). Earlier, 0.31 (section 10.5, item 9: AQP-244's result. The measured per-shard reading governs AC-3 (c), and the modelled figure is reported, not judged. The cut is kept, shard-balance changes are judged on measured step times, and AC-3 (c) wording is proposed to the product-owner; listed in the change log). Earlier, 0.30 (section 10.5, item 9: AQP-244's stop-and-decide ruling. The cut is the own-width files listed in `desktop` only (about 12 s, public API, with a guard), and internal Playwright variables are refused. AC-3's lines become absolute ceilings, with AC wording proposed to the product-owner. The reading rule is the median of five full hit runs, and the fourth-shard gate and cost limit are set; listed in the change log). Earlier, 0.29 (section 10.5, G6 of AQP-243, DL-128: item 3, a run with a `miss` or `fallback` is replaced before it is read; item 7, the `node-modules-v<N>` format number and when N is raised, the AC-2 window named step by step without `Use the pinned npm`, `setup-node`'s `cache: npm` to be removed in a later story with its pass line, a bad entry deleted only with the delivery lead's approval, and the RISK-023 reading rule; listed in the change log). Earlier, 0.28 (section 10.5, item 7: the `node_modules` cache key adds the pinned npm version and hashes `package.json` and `.npmrc` with the lockfile, AQP-243 A-2; item 8: past per-test durations come from the `list` reporter lines in the job logs, because no JSON or blob report was kept, AQP-244 AC-1). Earlier, 0.27 (section 10.5, items 6 to 8: the RISK-023 trigger fired early at 7b1cf7f, median 5:53 (5:53, 4:53, 6:14; run 42733858791), with the per-job evidence: host speed outside the repository's control and shard 3 imbalance inside it; STORY-10.19 (AQP-243) confirmed at 3 points, with the `node_modules` cache, AC-2 defined, AC-4 corrected to a pooled median of 12 job runs plus no job worse, AC-3 (c) confirmed and a host line added to AC-5; STORY-10.20 (AQP-244) confirmed at 3 points, with 5:00 and 5:30 confirmed, the cut named conditionally and the 2.5 times guard restated as 1.30 times billed against the three-shard base). Earlier, 0.26 (section 10.5, corrections for G6 of AQP-227, DL-117 condition 7: the balance guard asserts `fullyParallel: true` and counts that differ by at most one, and the 10 % backstop is stated as not catching a per-file split; the AC-1 pin anchors the whole `strategy` block; the result of PR #124 with the slowest shard as the planning figure; headroom to the 5:30 trigger 53 s, about two stories; the fourth-shard figures, 15 to 25 s for about 22 % more runner time). Earlier, 0.25 (section 10.5: three shards for the enabler story, presumed STORY-10.17: the sharding rule, the guards, the measure (three full runs of the head, median at most 4:45), the runner-minutes guard with the 2.2 times estimate corrected, the next trigger and what follows; `@one-width` rulings on the canary scan (stays at three widths), three `process-master.spec.ts` tests and two `materials.spec.ts` tests; section 10: the G12 review rule, DL-114; DL-116, PRD v0.20 13.15, release plan v0.20 3.13). Earlier, 0.24 (section 10.6: `apt-get update --error-on=any` against an apt view holding only the Ubuntu mirror being tried, QLT-95). Earlier, 0.23 (section 10.6: the AQP-216 bounds, 90 s, 4 minutes and 8 minutes with their assumptions, and the DL-105 evidence rule; CR-49, CR-50). Earlier, 0.22 (section 10.5: the AQP-74 one-width ruling and the rule on counting `:visible` entries; section 10.6: a failed `apt-get update` skips its download, and a parser fallback, for AQP-216). Earlier, 0.21 (section 10.6: #93 and #99 as one fix, a master-side warm job on the CI runner label and a bounded download-only install with a mirror fallback). Earlier, 0.20 (section 10.5: `aqp-65-qa.spec.ts` joins the one-width allow-list for one test; the definition takes in a client rule with the same result at every width). Earlier, 0.19 (sections 10.3 and 10.5: the shard step's jobs, order, names and test split; the measure across jobs; a proposed lasting wording for the 9-minute line; what to do if the pull request misses 6:00; AQP-208, CR-44 to CR-46). Earlier, 0.18 (section 10.5: the AQP-199 result, three workers not better than four, the order DEF-015 first and then the shard step as its own story, and the one-width ruling for AQP-65's two specs). Earlier, 0.17 (section 10.6: browser system packages cached by runner image and Playwright version, a bounded download on a miss, the browser cache kept and re-keyed, stage 12a split out; DEF-015, DL-100). Earlier, 0.16 (section 10.5: stage 12 time, four CI workers and `@one-width` for tests that read no layout, AQP-199, DL-095). Earlier, 0.15 (the production check of `/design-system` moves to stage 12, `tests/e2e/production-routes.spec.ts`, and that spec is never quarantined, section 10; architecture v0.16). Earlier, 0.14 (master's rule on tests and machine load, DL-057, GitHub #24, section 10; the not-found row of the JS budget check, section 10.1; the path-limited pull-request trigger of the Lighthouse run, section 10.2, AQP-169 A-2. Earlier, 0.13: PRD NFR-009: the office Wi-Fi pass/fail profile, Slow 4G as report only, 200 KB gzip first-load JS per route, and CI feedback time, PROPOSED; AQP-1 comments 10712, 10713; GitHub #36; RISK-020; sections 2, 8 and 10. Earlier, 0.12: SPEC v1.13, D-38 to D-40: 15 seed Process Master items and the Material-Scrap-Rate name, sections 6 and 9; G6 of AQP-27, QLT-05: where the coverage gates sit, sections 10 and 11; CR-33, seed items, `clear-copies.sh`, AQP-1 comments 10546 to 10560, the quantity rule, Q-35 (b), Q-41, Q-37) |
| Owner | solution-architect |
| Status | Accepted at G3 as CONDITIONAL GO. Version 0.7 replaces the every-level rule and the parent figures on the delivery lead's answers (AQP-26 comment 10537; AQP-1 comment 10542; AQP-15 comment 10543), which changes what G3 accepted. Versions 0.8 and 0.9 add the tests for their later answers. For `master` to record and check at G4 |
| Date | 2026-12-22 |
| Inputs | SPEC v1.13 §4.1, §4.3, §14, §18 D-38 to D-40, §18.5; PRD v0.11; `architecture.md` v0.14; PRD NFR-009 (AQP-1 comments 10712, 10713; GitHub #36); gate log G6 AQP-27 attempt 1 and review 5746060549 (QLT-05); DL-012, DL-021, DL-022, DL-024; AQP-1 comment 10542; AQP-14 comment 10510; AQP-15 comments 10511, 10527, 10543; AQP-26 comments 10530 to 10537; `coding-standards.md` |
| Used by | `qa-engineer`, whose test plan builds on this; `developer` |

**Rule for all test data.** Every value here and in every fixture is invented. No cell value from the sample workbook is used, here or anywhere, and no real master data (NFR-006, ADR-014). Sample structure may be read for headers, widths and formats only.

---

## 1. Principles

1. The risks decide the depth. The three that matter most are a cost leak, a wrong price and a changed approved estimate.
2. Real PostgreSQL in integration tests. No mocked database: triggers, partial indexes, locks and JSONB are part of the design.
3. Mock only at external boundaries: SMTP (Mailpit), Microsoft's token endpoint (a local stub) and the clock (`Clock` argument).
4. Tests are deterministic. No sleeps; no network in unit tests.
5. A check that can pass for the wrong reason needs a negative control. The canary scanner must be shown to fail on a deliberate leak.

## 2. Test Levels

| Level | Purpose | Owner | Tooling | Location | Runs |
|-------|---------|-------|---------|----------|------|
| Unit | Formula engine, tree, state machine, validation, time, columns | developer | Vitest 5 | `tests/unit/` | Every PR |
| Integration | Services and routes against Postgres; migrations, triggers, grants | developer | Vitest, Postgres service | `tests/integration/` | Every PR |
| Contract | Route output schemas, strict keys | developer | zod, Vitest | `tests/integration/contract/` | Every PR |
| Security | Role matrix, canary scan, CSRF, cookies, uploads | developer, qa-engineer | Vitest, Playwright | `tests/security/` | Every PR |
| Acceptance | SPEC §14 items 1 to 14 | qa-engineer | Vitest, Playwright | `tests/acceptance/` | Every PR |
| E2E | Critical journeys at all viewports | qa-engineer | Playwright 1.64 | `tests/e2e/`; the sweep in `tests/e2e-sweep/` (10.9) | Every PR (Chromium at 3 widths, except the tests tagged `@one-width` that section 10.5 rules, which run at 1366 px only); nightly (full matrix: the sweep, the other sizes and Firefox and WebKit, 10.9) |
| Accessibility | WCAG 2.2 AA (PROPOSED, PRD v0.6) | qa-engineer | axe, keyboard run | Each story's spec in `tests/e2e/`; the manifest-wide sweep and keyboard flows in `tests/e2e-sweep/` (10.9) | Every PR (each story's spec); nightly (the sweep, 10.9); manual per release |
| Performance | NFR-008 to 011 | qa-engineer | Vitest timing, Node load script (8.1, 8.2), Lighthouse CI, JS budget check | `tests/perf/`, `scripts/check-js-budget.ts` | JS budget on every pull request; timing, load (8.2) and Lighthouse nightly; Lighthouse before a key screen's G6; load on staging and the own-password line on the production host before release (8.2) |
| Export | File fidelity | qa-engineer | ExcelJS read-back, Excel desktop | `tests/integration/export/` | Every PR; manual open per release |
| Operational | Install, backup, restore | qa-engineer, IT contact, the Admin for the restore | Scripts, stopwatch | Rehearsal log | Before go-live |

## 3. Risk-Based Priorities

| Area | Impact | Likelihood | Depth |
|------|--------|-----------|-------|
| Cost confidentiality (NFR-002) | Critical | Medium | Layers plus canary scan on every build |
| Quantity rule and BL (FR-029, 030) | Critical | Low | Constructed examples with their numbers, property tests, a test that holds H to BB; a parallel run against the worksheet; no pending case at G7 (section 5.6) |
| Count typed on each row (ARCH-R6) | Critical | Medium | **Cannot be tested:** a wrong count is a valid estimate. CE-2 variant C pins that the count is taken as typed. The hint on the field and H beside each row are checked in E2E |
| Quantity warning (OQ-ARCH-10, Q-41, RISK-013) | High | Medium | CE-9 at every level; no cost in the warning on any route beyond the 0 typed; a stale acknowledgement never passes (section 5.2) |
| Cleared totals (D-20) | Critical | Medium | Every read through `figure-state`; approval and export refusal; autosave does not clear |
| Row formulas (FR-024) | Critical | Low | One test per formula; end-to-end tree |
| Approved immutability (NFR-026) | High | Low | Regression test, DB refusal tests |
| Role enforcement (NFR-001) | High | Medium | Full matrix |
| Configuration edits (FR-074 to 078) | High | Medium | Property tests, SPEC §14 items 6 to 8 |
| Export fidelity (NFR-027) | High | Medium | Read-back, checklist, manual open |
| E-mail (NFR-014) | Medium | **High** until the account is known | Controlled-clock tests; a real send once OQ-ARCH-11 is answered |
| Backup (NFR-013) | High | Medium | Missed-run alert test; free-space test; restore rehearsal. **A server or disk failure cannot be tested for, as nothing survives it** |
| Responsive, accessibility | Medium | Medium | Automated at each width |

## 4. Environments and Test Data

| Environment | Database | Mail | Data |
|-------------|----------|------|------|
| Local | Docker Postgres 17 | Mailpit | Invented placeholders |
| CI | Postgres 17 service, one schema per Vitest worker | Mailpit service, from STORY-09.01: a `services:` entry in the existing `verify` job only (`axllent/mailpit`, MIT, pinned by version and digest, a release at least two weeks old), with no new job, no change to a job name or to `needs`, and the required check `Stages 1 to 11` unchanged. The E2E shards get no Mailpit: a browser test of the reset pages (09.07) plants a token row through the test database, and reading the link from a captured mail is an integration test in `verify` (ruling 2026-11-18, v0.45) | Invented placeholders |
| Staging | A Windows Server VM installed from the release zip (ADR-015) | Mailpit, then a real send through the actual mailbox once OQ-ARCH-11 is answered | Invented placeholders |

**Fixtures.**

| Fixture | Contents | Used for |
|---------|----------|----------|
| `seedConfig` | SPEC §7 registry; the same module production seeds from | All |
| `placeholderMasters` | Invented rates, materials and exchange rates; each number follows the fixed pattern `n.37` | Dev, CI |
| `canaryMasters` | Every Restricted value set to a unique sentinel (section 6) | Security |
| `quantityCases` | The constructed examples (section 5) | BL |
| `hiddenEntries` | The two "Not applicable" rows from the migration, fixed IDs | Section 9, added for SPEC v1.4 |
| `acceptanceTree` | Nodes 1, 1.1, 1.1.1, 1.1.2, 1.2 to 1.5 with invented inputs and hand-calculated outputs in a table reviewed before the test runs | SPEC §14.2 |
| `tree500` | Generated 500 nodes, depth up to 6 | Performance |
| `images` | PNG, JPG, GIF, WebP; 199 × 1024 and 201 × 1024 bytes; a text file renamed `.png`; a polyglot | Uploads |

Builders in `tests/support/` construct data; tests never depend on each other's rows. A test checks that every number in `placeholderMasters` matches the pattern, so a pasted real value fails (ADR-014). Parallel-run data (TR-004) stays outside the repository and its results are not committed.

**CR-04 golden-digest fixtures (SQR-583-72; v0.50).** Review is the control for the customer-import golden-digest records (`tests/support/golden-digests.ts` and the `customer-import-golden-*` tests, AQP-583): no test in the run remembers a digest's old value, so a change to a golden digest must be read in review against the base branch, and an automated base-branch CI check is a post-G8 follow-up (GitHub #1117).

---

## 5. The Quantity Rule and BL (G2 condition 5)

### 5.1 Oracle

SPEC v1.9 §7.1 H, §7.4 BL and §18.5, from the rule settled on AQP-26 (comments 10535, 10537). Expected values are worked by hand here, before any code exists, and were re-run through a throwaway script on 2026-11-02. All numbers are invented.

**The rule.** H is the count for the whole order, typed on every row. A row's cost is that count times the cost of one piece, `BB = BA x H`. **BL = `SUM(BG)` over all rows, with no multiplying down the tree.** A parent shows only its own row's figures (AQP-1 comment 10542).

**What this proves now.** The rule is the worksheet's, `SUM(BG2:BG11)` (SPEC §18.5), so a parallel run against the worksheet is a real test of BL at any quantity, which it was not under the old rule. Three cases carry the delivery lead's own numbers: the typed 2, 6, 24 (CE-1), 840 (CE-2) and 1000 (CE-12 variant D).

**What this does not prove.** A test cannot show that the count typed was the right count (ARCH-R6): 3 typed for 12 gives 660, and that is a valid estimate as far as the code can tell.

### 5.2 Constructed cases (`tests/unit/quantity/quantity-cases.ts`)

"Per-piece cost" is a row's cost before its own quantity. So stored BG = per-piece cost x H typed. Every H below is the count for the whole order. Every row's figure on screen is the figure in the file.

**CE-1: the frames example, typed 2, 6, 24 (AQP-26 comment 10537).** 2 frames, 3 pipes on each frame, 4 lids on each pipe.

| Row | H typed | Per-piece cost | BG, screen and export |
|-----|---------|----------------|-----------------------|
| Item I, frames | 2 | 0 | 0 |
| Part P, pipes | 6 | 1 | 6 |
| Sub-part S, lids | 24 | 1 | 24 |

**Expected:** BL = **30**, and the BG column adds up to it. With cost on S alone, BL = **24**.

Each wrong answer below names a specific defect, so the failure message tells the developer which.

| Wrong BL | Means |
|----------|-------|
| 300 | The withdrawn rule: typed counts multiplied down the tree again |
| 612 | A row's own H applied twice |
| 2 | H not applied at all |

**CE-2: an item with its own cost and a part below it. Their own sums (AQP-26 comment 10535).** Item 4 at 150, its part 12 at 20. Stored BG 600, 240. **BL = 840.**

| Variant | Tree | BL | Why it is here |
|---------|------|----|----------------|
| A | As above | **840** | Their number |
| B | Item 2 at 5, part 6 at 7, sub-part 24 at 11 | 10 + 42 + 264 = **316** | Three levels, each row with its own cost |
| C | As A, with 3 typed on the part | **660** | A valid estimate. It pins that the portal takes the count as typed, and that no check can catch it (ARCH-R6) |

A BL of 1560 for variant A means typed counts were multiplied down the tree.

**CE-3: two top-level items (D-12).** Item A quantity 2 and item B quantity 3, each with 0 on its row and one child typed 2 and 3, per-piece cost 1. **BL = 2 + 3 = 5.** No per-item figure exists in any response.

**CE-4: a parent's own cost counts, and it shows only its own (D-12; AQP-1 comment 10542).** Item quantity 1. Parent P quantity 1, per-piece cost 10. Child S quantity 1, per-piece cost 5. **BL = 15.** P shows 10 on screen and in the file, and S shows 5. A children-only reading gives 5. With P at quantity 2 and S still 1: BG(P) = 20, **BL = 25**: the parent's count does not reach its child. With S typed 2 as well, **BL = 30.**

**CE-5: all quantities 1.** BL equals the sum of the per-piece costs, for a random tree. This is the worksheet's result at quantity 1 (SPEC §18.5).

**CE-6: a deep chain.** Item 2, per-piece cost 0. Below it A 6, B 30, C 210, one under the other, each with per-piece cost 1. Stored BG 6, 30, 210. **BL = 246.**

**CE-7: BN (FR-025, D-12).** The CE-1 tree. Tool Cost 2 on P and 3 on S, typed entries. Total Tool Cost = **5**, with no quantity applied. **BN = 30 / 5 = 6.** With no Tool Cost, BN is `null`, shown as "—", with an empty export cell, and the total Tool Cost shows 0.

**CE-8: divide by zero (A-07).** Exchange rate USD 0: BJ is "—" on each row, BG and BL are unaffected, no error. A formula that makes a row's BG `null` gives a BL of "—", never a lower number.

**CE-9: a QTY per Assy of 0 (OQ-ARCH-10, Q-38, Q-41; "Keep warning", AQP-15 comment 10543; architecture section 4.3).** **A 0 affects only its own row, and every 0 warns,** wherever the row sits in the tree. Asserted from the first commit, never pending.

| Variant | Tree | BL | Warnings, code `QTY_ZERO` |
|---------|------|----|---------------------------|
| A | Item 2, cost 0; part H 0, cost 1; sub-part 24, cost 1 | **24**: the sub-part still counts. The withdrawn rule gave 0 | 1.1 |
| B | A plus a second part under the item: H 6, cost 1 | **30** | 1.1 |
| C | Item 2; part H 0; below it H 0; below that H 24, each cost 1 | **24** | 1.1 and 1.1.1 |
| D | Top-level item H 0, cost 3, one child H 4, cost 1 | **4**: the item's own cost goes, and the child stays | 1: a top-level item's own 0 warns |
| E | Item 2, cost 0; part H 0, cost 1, nothing below it; part H 2, cost 1 | **2** | 1.1 |
| F | Top-level item H 0, cost 5, nothing below it, a single-piece product | **0** | 1 |
| G | Item 2, cost 0; part H 0, cost 1; below it H 0, cost 1, nothing below that | **0** | 1.1 and 1.1.1 |

| Level | Assertion |
|-------|-----------|
| Unit, `SUM` through the evaluator | The BL column |
| Unit, `quantityWarnings` | The Warnings column. `0.00` is the same as 0, and 0.01 gives no warning. H is found through `systemRole: 'quantity'`, so a re-lettered H still warns. Moving a row with H = 0 leaves its warning as it was. The function takes rows and inputs only: a `@ts-expect-error` test shows a `RowOutputs` cannot be passed to it |
| Integration, no acknowledgement | `POST /calculate` as an Engineer and `POST /recalculate` as a Lead each give 409 `CALCULATE_ACK_REQUIRED`, with `inputsRevision` and one warning per row. No `calculations` row, no audit row, status and `inputs_revision` unchanged |
| Integration, acknowledged | The same request with `acknowledge.inputsRevision` succeeds. The Engineer's body is exactly `{status, message}`. The `calculations` row holds `warnings` with the code, node, Sl. No and label, and `created_by` is the person who pressed. One `calculation.warning_acknowledged` audit row, in the same transaction, naming the rows and holding no figure |
| Integration, stale | Acknowledge, but change any input first: 409 again with the new revision and the current list, and nothing written. Includes two concurrent requests, an input save and an acknowledged Calculate: the Calculate never succeeds on a list older than the save |
| Integration, nothing to warn | An `acknowledge` with no warning due is ignored: the calculation goes through with `warnings` empty and no audit row. A body that is not the stated shape, such as `{"acknowledge": true}`, is 400 |
| Integration, order | A blank input with an H of 0 gives 422 `CALCULATE_BLOCKED`, not the 409, so nobody acknowledges and is then refused |
| Integration, each press | A Lead's Recalculate of an estimate the Engineer acknowledged is asked again. The Engineer's calculation keeps the Engineer's name, and the Lead's new one has the Lead's |
| Integration, Lead data | `/costs` and `/export-summary` give the warnings, with who and when, while `current`, none while `out-of-date` or `none`. Approve succeeds at `current` with warnings on the calculation: Warn never stops approval |
| Security | Section 6, the warning path |
| E2E, 3 widths | SCR-05: the dialog says the row will cost 0. "Go back" leaves the estimate Draft and "Calculate anyway" gives Submitted with the one message. SCR-06: the same dialog, then the notice and the row mark. SCR-10: the notice. Keyboard only, and focus starts on the safe choice |

**CE-10: a fractional quantity.** Item 2 with cost 0, part 0.5 with cost 2, sub-part 1.25 with cost 4. BG 0, 1, 5. **BL = 6.**

**CE-11: changing the tree (architecture section 4.8).** From CE-1, reordering siblings leaves BL at 30. **Moving S directly under the item also leaves BL at 30**: a move no longer changes the price. It changes Sl. No in the record, so each change still clears the totals until Recalculate (A-29).

**CE-12: a childless top-level item, a single-piece product (DL-012).** Their number is 1000 for quantity 5 at 200 a piece (AQP-14 comment 10510).

| Variant | Tree | BL | Wrong: the item quantity applied to its own row a second time |
|---------|------|----|---------------------------------------------------------------|
| A | The item alone: H 3, per-piece cost 5, stored BG 15 | **15** | 45 |
| B | The same item at H 1, stored BG 5 | **5** | 5: the two agree, which is why a sample with quantity 1 on every row cannot catch this |
| C | Item X: H 2, cost 0, one child typed 2, cost 1. Item Y: as variant A | 2 + 15 = **17** | 47 |
| **D** | **Their own example:** the item alone, H 5, per-piece cost 200 | **1000** | 5000 |

Each variant also checks that BL with no parent and no child does not divide by zero or give an empty sum. Variant A's cleared state is in section 9.

### 5.3 Through the real evaluator

Each case above runs twice:
1. **Unit:** `SUM` through the evaluator, with stated BG.
2. **Integration:** a real estimate through `calculation-service` with the seed configuration. Machining Cost (AP) carries the per-piece cost, all other inputs are 0, all percent rates 0. Then AY = AP, BA = AP, BB = AP x H, BG = BB, so a per-piece cost travels through every stage, and the result is read from `calculations` and `calculation_rows`.

Also on the integration path: the export of CE-1 shows row BG of 0, 6, 24 and BL2 = 30, and the Lead's screen data shows the same three figures.

### 5.4 Holding the rule in place

| Test | Assertion |
|------|-----------|
| `quantity-in-one-formula` | In the seed configuration, H appears as an operand only in BB (SPEC §7.4), so a new use in a seed formula fails the test |
| `bl-is-sum-bg` | Seed BL is `SUM` over the field with `systemRole: 'unit-price'`, and it re-letters with it |
| `no-rolled-up-figure` | `/costs`, `/nodes/{id}/costs` and `/export-summary` strict schemas hold no sum over rows other than BL, BN and the total Tool Cost. A parent's figures equal its own row in the file (CE-4) |
| `quantity-cases-complete` | Section 5.6: every CE case has a numeric expected value, and no quantity test is skipped or pending |

Retired with the code they tested: `own-quantity-once`, `quantity-step-single-importer`, `quantity-step-unit`, `no-rollup-of-rollup`, `export-reads-outputs`, `no-recursion` and the closed-form oracle.

### 5.5 Properties

Fast generated trees, in Vitest, with no extra library needed. Compare at 2 decimals.

- BL = the sum over all rows of BG, which is the seed formula checked against a plain loop.
- Reordering siblings or moving a node to another parent leaves BL unchanged.
- Setting one row's H to 0 lowers BL by that row's own BG, and by nothing else.

The generator must make top-level items with their own cost, with no children and with children, and H of 0, above 1 and fractional.

### 5.6 No pending quantity case at G7 (G3 condition 14, DL-012)

**The rule.** The roll-up story, now the BL story, cannot pass G7 with any CE case pending. A test cannot show that a rule is right, so the delivery lead's numbers have to reach the build.

| # | Control | Owner | When | Stops it how |
|---|---------|-------|------|--------------|
| 1 | **Met.** The rule is settled with numbers: 840, 1000 and 2, 6, 24 (AQP-26 comments 10535, 10537; AQP-14 comment 10510), in SPEC v1.9. `master` records it | `master`; business-analyst | Before the story reaches Ready | The story stays out of Ready until the record and SPEC say the same |
| 2 | The story's acceptance criteria cite CE-1 at 30, CE-2 at 840, 316 and 660, CE-9 with variants A to G, and CE-12 at 15, 5, 17 and 1000 | product-owner, scrum-master | G4 | Definition of Ready check |
| 3 | The cases are written asserted from the first commit. **No `it.todo` is used** | developer | G5 | Review; control 4 |
| 4 | `quantity-cases-complete` fails if any CE case from 1 to 12 is missing or has no numeric expected value, or if a quantity test file uses `.todo`, `.skip`, `.skipIf`, `.fails` or `.only`. It covers `tests/unit/quantity/**` and the integration quantity tests | developer | Every PR, CI stage 6, which blocks merge | The build fails. Negative control (principle 5): the scanner is run on a planted string holding `it.todo` and must report it |
| 5 | The G7 report lists CE-1 to CE-12 and the properties by result. Pending, skipped or "not applicable" on any of them is an unverified AC | qa-engineer | G7 | G7 needs every AC verified, so `master` returns NO-GO |

**Where the expected values come from.** From their numbers and the rule they settle, and the developer does not choose. The history of how the rule was reached, including 660 and "Lids = 12", is on AQP-26. CE-2 variant C keeps 660 only as a mistyped count.

## 6. Cost Confidentiality (NFR-002, SPEC §14.1)

**Canary method.** `canaryMasters` gives every process rate (all 15 seed items, `Plating-rate-per-sqin` included), customer rate, material price, specific gravity, Material-Scrap-Rate (`materials.scrap_rate`, per kg) and exchange rate a unique invented value with a rare digit pattern. The test calculates and approves an estimate, so every Restricted output exists in the database with a known value.

**Forbidden list.**
- Each sentinel, and each calculated output, as plain digits, in Indian grouping, in 2-decimal form.
- Rate names, `Material-Price`, `Material-Specific-Gravity`, `Material-Scrap-Rate`, `{{f:`, `{{rate:`, `{{mat:`, formula text.

**Scan.** Signed in as an Engineer, Playwright runs the journeys (queue, open task, tree, form, images, Calculate, after submit, after approve) while recording every response. It also calls every Engineer-reachable route in the manifest directly. Scanned: HTML, RSC flight payloads, JSON, headers, and the JS chunks the Engineer's pages load. Plus direct requests to all Lead and Admin routes as an Engineer, which must give 403 with the fixed body and no data, for a real ID and an invented one alike (architecture section 6, CR-33).

**Negative control.** A test-only route returns one sentinel, and the scanner must report it. If the scanner cannot find a planted leak, the suite fails.

**Typed values are allowed.** An Engineer sees what they typed, including Machining, Plating, Tool and Fasteners Cost (FR-008). So the canary estimate's inputs must be chosen so that no output equals a typed value: an estimate with only AP set would make AY equal AP and give a false alarm.

**Also asserted.**
- Calculate's Engineer response equals exactly `{status, message}`.
- `GET /tree` and `GET /form` give the same keys to an Engineer and to a Lead (one route, one schema).
- For an Engineer, a missing estimate and another Engineer's estimate give byte-identical responses, on the API and the page.
- The export file, the export summary and the export page all refuse an Engineer, with no data in the body.
- No `calculation_rows` import reachable from Engineer views (ESLint; a test confirms that the rule fires).
- E-mail bodies contain no forbidden string.
- The Engineer's data carries no figure state and no `override_reason`, and `GET /options/*` for an Engineer holds no rate for the "Not applicable" entries.
- **The warning path (CE-9).** The journeys include an estimate with an H of 0, so the 409 body and the dialog are scanned. "That row will cost 0" is expected and is not a leak: the 0 is the typed value. The 409 has one strict schema, with the same keys for Engineer, Lead and Admin. The same estimate, calculated under two different sets of `canaryMasters`, gives the same 409 body except `requestId`, which shows the warning depends on nothing Restricted. After an acknowledged Calculate, no Engineer response holds `warnings`, and no `engineer-*.ts` view reads `calculations.warnings` (the ESLint rule on cost repositories holds).
- `Cache-Control: no-store` on every authenticated response.

## 7. Authorisation and Security Tests

| Test | Requirement | Method |
|------|-------------|--------|
| Role matrix | FR-007, NFR-001 | Every manifest row, as each role and signed out; expected result from SPEC §3. A refused role gets 403, signed out 401. The 403 body is identical on every route apart from `requestId`, and the same for a real ID and an invented one, so a refusal cannot show that a record exists |
| Manifest completeness | NFR-001 | Every `route.ts` and `page.tsx` appears; every handler uses `withRoute` |
| CSRF | NFR-003 | POST with a foreign `Origin` is refused on every state-changing route |
| Cookies | NFR-003 | HttpOnly, Secure, SameSite on staging over TLS |
| Lock-out | NFR-003 | 5 failures, 6th blocked for 15 minutes with a controlled clock; unknown e-mail takes the same path |
| Password rule | FR-098, BR-049 | One table, on the zod schema and on each of the five entry points: 9 and 129 characters; no number; no symbol; a space as the only symbol (accepted, ASSUMPTION-56); the user's e-mail in other letter case; `Password1!` and `Welcome@123` (refused after stripping). `bootstrap:admin` refuses a weak password. Sign-in with an existing password never runs the rule |
| Session | FR-099, A-23 | With a controlled clock, a request just before 12 hours after sign-in is accepted and one just after is refused, for a session used every minute, so activity does not extend it |
| Revocation | FR-004 | Deactivated user refused at the next request; role change effective at once |
| One Admin | FR-005 | Service refusal and direct SQL refusal |
| Step-up | NFR-004 | Three actions, four once FR-006 is built, six with cancel approval and remove price, refused without the password and with a wrong one (422 `STEP_UP_FAILED`, not 401); a wrong step-up does not block sign-in |
| Temporary password | FR-004 | A password set by the Admin, on add or reset, sends that user to SCR-23, with every other page and API route refused until they set one that meets FR-098 |
| Admin guards | FR-005 | The Admin cannot change their own role or deactivate themselves, by direct API call; an Admin reset clears a sign-in block |
| Open redirect | NFR-001 | A sign-in return address to another origin is ignored |
| System fields | FR-076 | Deleting A, H, BG, BL, BM or BO is refused; deleting a field used only by `hideWhenZero`, `visibleWhen` or a stage total is refused |
| Reset and sign-in pages | NFR-022, FR-089 | The reset page, the sign-in page and signed-out redirects carry `noindex`; the reset page sends `no-referrer`; no page has an image tag for sharing |
| Uploads | NFR-005 | 199 × 1024 accepted; 201 × 1024, renamed text, polyglot refused |
| Stored XSS | NFR-005 | Script payload in every text field renders as text |
| Export text | Section 8 of `architecture.md` | A value starting `=` is a string cell, not a formula |
| Audit | NFR-007 | One test per event type, including the override reason when given; direct `UPDATE` and `DELETE` refused |
| Immutability | NFR-026 | Direct `UPDATE` on `calculations`, `calculation_rows`, `config_versions` refused |
| Hidden entries | D-17 | Direct SQL `UPDATE` and `DELETE` on an `is_hidden` row refused |
| No `eval` | CONSTRAINT-02 | Code search; ESLint |
| No Server Actions | ADR-010 | Code search; ESLint |
| Secrets | NFR-006 | Gitleaks over the full history; env validation test |
| Data files | NFR-006 | Allow-list check |

## 8. Performance

**Device definition for NFR-009 (PRD NFR-009; v0.13).** The pass/fail profile is office Wi-Fi on a recent phone. It uses the Lighthouse mobile form factor at 360 × 800, with simulated throttling at `rttMs` 40, `throughputKbps` 10,240 and `cpuSlowdownMultiplier` 4. These values are PROPOSED by the product-manager. Slow 4G (`rttMs` 150, `throughputKbps` 1,638.4, `cpuSlowdownMultiplier` 4) runs nightly and is reported only. "Interactive" is measured as **LCP ≤ 2 s and Total Blocking Time ≤ 200 ms**, taking the median of 5 runs, because Lighthouse no longer scores Time to Interactive. The five key screens are queue, workspace, cost view, masters and assign, measured signed in on a production build. Section 10.2 gives the reference hardware, browser and settings. Every route's first load also has a JavaScript budget of 200 KB gzip, checked on every pull request (section 10.1). Numbers taken anywhere else, such as the laptop figures in the AQP-28 review, are relative evidence only.

| NFR | Scenario | Target | Tool | Where |
|-----|----------|--------|------|-------|
| NFR-008 | Recalculate `tree500`, 20 runs | p95 < 2 s | Timed integration test; record the machine | Nightly, staging |
| NFR-009 | Five key screens, Wi-Fi profile | LCP ≤ 2 s and TBT ≤ 200 ms, median of 5 | Lighthouse CI on the reference hardware (10.2) | Nightly; on demand before the G6 of a key-screen story; pre-release |
| NFR-009 | Five key screens, Slow 4G | Reported, not judged | Lighthouse CI (10.2) | Nightly |
| NFR-009 | Every route's first load | ≤ 200 KB gzip JavaScript | `scripts/check-js-budget.ts` (10.1) | Every pull request, step 11b |
| NFR-010 | 25 virtual users, mixed page-data and save | p95 ≤ 500 ms | Node load script (8.2) | Nightly on the CI runner; staging, before release |
| NFR-010 | Own-password change, one request at a time, 20 in series | p95 ≤ 1,000 ms | Node load script (8.2) | Nightly on the CI runner (reported); **the production host, before G8 (judged)** |
| NFR-010 | Export of 50 nodes with 50 images | p95 ≤ 10 s | Timed run of STORY-07.05 (AQP-335); no k6 | Staging, before release |
| NFR-010 | Page latency while a 500-node export runs | p95 ≤ 500 ms | Node load script (8.2) | Nightly on the CI runner, once 07.05 is merged; staging, before release |
| NFR-011 | 25 and 50 virtual users | No errors; targets hold at 25 | Node load script (8.2) | Nightly on the CI runner; staging, before release |
| NFR-011 | Master-data volume: 500 customers × 50 Process Master items, Customers list read and one-customer read at 25 virtual users; `/masters/customers` on the same data | p95 ≤ 500 ms per read, no errors; LCP ≤ 2 s and TBT ≤ 200 ms, median of 5 | Node script under `tests/perf/`, Lighthouse CI (8.1) | Nightly; on demand; pre-release (8.1) |
| NFR-033 (CR-03) | The revert at the NFR-011 volume (500 customers × 50 items, 200 materials, 50 treatments, open estimates of 500 nodes; ADR-022 Addendum 3 point 7e), 5 runs or more, production hash cost; and the revert preview | Revert p95 ≤ 5 s; preview p95 ≤ 2 s (the architect's budget) | `tests/perf/` run alone, `npm run test:perf` (8.3) | On demand: before C3-3a's and C3-3b's pull requests squash (a merge hold), on every later pull request that touches the revert path, at the C3-6a review and at the final full review; judged before any CR-03 release (8.3); **the judged reading for G8 on the production host or a staging VM of its size and processor class (DL-962 (5) (i))** |

The pre-design benchmark (architecture section 4.6, ADR-005, ADR-012) only shows feasibility. It does not replace these tests. Those numbers came from a laptop on Node 24, with no database.

### 8.1 Master-data volume check (NFR-011; PRD v0.23 ASSUMPTION-62; DL-178 (6); v0.36, 2026-11-12)

**What it proves.** On a database holding the PRD's planning volume, the two customer reads stay inside NFR-010 at 25 concurrent users, and the Customers list screen stays inside NFR-009. The figures are PROPOSED planning figures (ASSUMPTION-62), not limits the portal enforces. The real counts are OQ-PM-08.

| Line | Judged or reported | Target |
|------|--------------------|--------|
| (a) Customers list read, `GET /api/v1/customers` (the service call the SCR-12 page makes for its first paint) | Judged | p95 ≤ 500 ms over 1,000 samples at 25 virtual users; no response other than 200 |
| (b) One-customer read, `GET /api/v1/customers/{id}`, cycling through all 500 ids | Judged | The same |
| (c) `/masters/customers` on the same database, signed in as the Admin | Judged | NFR-009 Wi-Fi profile of 10.2: LCP ≤ 2,000 ms and TBT ≤ 200 ms, each the median of 5 runs |
| (d) p50 and maximum of (a) and (b); the list's response size, raw and gzip; the seeding time | Reported | PRF-02 estimated about 125 KB raw and 15 to 20 KB gzip for the list |
| (e) The same reads at 25 virtual users with no think time (saturation): requests per second and p95 | Reported | Shows the headroom; not a pass line, because 25 people do not re-read a list back to back |

**Seeding.** On the job's own throwaway database, never stage 12's shared one: 500 customers would change what the customers specs see and add E2E time (RISK-023). The data goes in through the public API as the invented Admin, in this order, because a new Process Master item adds one rate row to every existing customer (FR-012, FR-013):
1. 35 Process Master items (`POST /api/v1/process-items`), so that with the 15 seed items (D-38) there are 50.
2. 500 customers (`POST /api/v1/customers`), each given its 50 rates at their defaults by the service: 25,000 rate rows.
3. On every fifth customer (100 customers), 5 rates changed, so the list's "differs" count is not always 0.
4. 200 materials and 50 Treatment / Color entries (`POST /api/v1/materials`, `POST /api/v1/treatments`), so the database holds every count NFR-011 names. Only (a) to (c) are judged.

Names follow one invented pattern (`Volume customer 001` and so on). Every rate, price and contact field is an invented placeholder (NFR-006, ADR-014). Before the load starts, the script checks the counts: the list returns 500 rows, one customer returns 50 rates, and a read-only `SELECT count(*) FROM customer_rates` in the job returns 25,000. A wrong count fails the job before any figure is taken.

**Load model and measure.**
- **25 virtual users.** Each signs in once as the invented Admin through next-auth's credentials callback, so there are 25 sessions. Only failed sign-ins are rate-limited (architecture section 6), so this is allowed.
- **Closed loop with 1 s think time.** Each user sends a request, reads the whole body, then waits 1 s before the next one. That is the k6 convention for NFR-010's 25 virtual users, and it means about 20 to 25 requests per second in total.
- **Warm-up, then 1,000 samples per read.** The first 25 requests of each read are a warm-up and are dropped, because `next start` loads a route's module on its first request. Then each user makes 40 requests per read, giving 1,000 samples.
- **Latency** is the client's round trip on `localhost`: `performance.now()` from just before `fetch` until the body has been read. It includes all server time, so it is conservative.
- **The p95 is nearest-rank**, as in section 10.3.
- **Tool.** A Node 22 script under `tests/perf/`, run with `tsx` (already a dev dependency), using `fetch` only. No new dependency. Since v0.46 the full NFR-010 and NFR-011 load tests use the same pattern (8.2), and k6 is not used anywhere.
- **Line (c)** is a Lighthouse run with the 10.2 settings and the same `puppeteerScript` sign-in. It points at `/masters/customers` only, and only in this job, through a URL override. The main Lighthouse run's URL list and baseline do not change.

**Where and when.**
- **Nightly**, as its own job in `nightly.yml`, named `Master-data volume (NFR-011)`. It runs on the 10.2 reference runner (`ubuntu-24.04`, standard size) against the production build (`next start`), with a Postgres service, migrated, and the invented Admin made as the Lighthouse job makes it. Expected cost is about 4 to 6 minutes: build, about 1 minute of seeding, about 2 minutes of load and one Lighthouse collect (estimate).
- **On demand** (`workflow_dispatch`, which the nightly already has). reviewer-performance asks for it at the G6 of any story that changes the customers list or the one-customer read: `listCustomers` or `findCustomer` in `customer-repository.ts`, their routes or view schemas, or the `/masters/customers` page. The pull request links the run. The same applies to a story that changes how adding a Process Master item writes customer rates.
- **Pre-release**, at G8.
- **Not in the required pull-request job.** It would add minutes to every run (RISK-023, section 10.3), and the reads change rarely.

**A breach** fails that nightly job with a message naming the line and the figure, and never blocks a merge (as in section 10.3). The orchestrator raises it. A miss of (a), (b) or (c) at the planning figures goes to the product-manager as a scope-change proposal for paging and name search (PRD NFR-011; DL-178 (3)), not as a defect in the tests.

**Feasibility: confirmed, with no product code** (estimates, not measured).
- **(a) Customers list read.** The list read is one statement: customers left-joined to their rates and the items, grouped by customer. It runs as a hash join and aggregate over 25,000 rows. PRF-02 put that at 15 to 40 ms. Serialisation and the two schema passes over 500 rows add a few milliseconds. At about 25 requests per second, one Node process keeps well under saturation, so the expected p95 is well under 200 ms.
- **(b) One-customer read.** Two indexed reads (one customer, then its 50 rates), so the expected p95 is under 50 ms.
- **(c) The list screen** is the line with the least margin. It renders 500 rows on a 4× slowed processor, and its data travels as RSC payload, which the 200 KB JavaScript budget does not count (10.1). If it misses, that is the paging proposal above.
- **What it needs.**
  - The script under `tests/perf/`, from the qa-engineer, who also puts the check in the test plan.
  - The nightly job and the Lighthouse URL override, from the developer. This touches only `.github/workflows/nightly.yml` and `lighthouserc.cjs`, never `src/`.
  - No scope proposal is needed.
- **Precondition.** AQP-142 (PR #297) is merged, because the customer routes exist only there today.
- **Follow-up.** GitHub issue, `architecture` label (see the 0.36 change-log row). Due before G8.

### 8.2 Capacity, latency and the own-password line (STORY-10.09, AQP-371 A-1 and OQ-3; ruling 2026-11-19, v0.46)

**One tool: the Node script of 8.1, and no k6 (A-1 accepted and widened).** NFR-010 and NFR-011 are measured everywhere with the pattern of 8.1: a closed loop with 1 s think time, the first 25 requests of each read dropped as warm-up, the nearest-rank p95, `fetch` only, run with `tsx`. That covers the nightly job and the pre-release run on staging alike. k6 is installed nowhere, and architecture section 11 records it as not adopted.
- **Why:** the same script and the same p95 method in CI and before release, so the figures can be compared. No new binary on the Windows host or in the supply chain (k6 is a separate AGPL-3.0 program that would need pinning and checking). And 8.1 has already proved the model.
- **What is given up:** k6's arrival-rate models and reports. A closed loop of 25 to 50 users, which is what NFR-010 and NFR-011 describe, does not need them.
- **The script** reads its base URL from `LOAD_BASE_URL` (default `http://localhost:3000`) and the invented Admin's password from the environment, and never prints the password. It seeds through the public API as 8.1 does. Every name and value is an invented placeholder (ADR-014).

**Nightly (AC-9).** The job is "Capacity and latency (NFR-010, NFR-011)" in `nightly.yml`, with `workflow_dispatch`. It runs on the 10.2 reference runner against the production build (`next start`), with its own Postgres service and its own throwaway database, never stage 12's. A breach fails that job, naming the line and the figure. It never blocks a merge and is not part of the required check `Stages 1 to 11`. On the shared runner the figures judge only that job. The G8 evidence is the staging run below.

**Pre-release on staging (G8 evidence).** The same script runs from a PC on the same network as the staging VM, with the repository checked out and `npm ci` done, pointed at the VM through `LOAD_BASE_URL`. It is never installed into the portal's install root. The round trip then includes the network, so the figure is conservative. The record names the PC, the VM's size and processor, and the commit.

**The own-password line, p95 ≤ 1,000 ms (PRD NFR-010 v0.26; OQ-3).**
- **Feasible, by arithmetic.** At the current cost (`ARGON2_COST`: 64 MiB, 3 passes, 1 lane), a change runs two argon2id operations in series. They took about 515 ms on the development machine (AQP-81 PRF-01). The six short statements add about 20 to 50 ms (estimate). So the line holds while one operation takes **at most about 450 ms** on the host, about 1.7 times the development figure. A server processor core from recent years is normally inside that. A heavily shared or old virtual processor might not be, which is why the line is measured, not assumed.
- **Measured on the production host before G8.** The production server is the one that counts, before go-live, while it holds no real users or data. If it is not yet available, use a staging VM of the same size and processor class, and the record says which. The script's own-password mode runs from a PC on the same network. It uses an invented measurement user that the Admin creates on the Users screen and deactivates afterwards, never the Admin's own account. It makes 2 warm-up changes, then 20 in series, alternating between two invented passwords read from the environment, and takes each fresh cookie from the 204 (architecture section 8). The p95 of 20 (nearest rank, the 19th value) is judged against 1,000 ms. The delivery lead records the figure in the G8 evidence.
- **On the CI runner** (AC-2) the same mode runs nightly and is **reported against the line, not judged**: the runner is not the host.
- **If the host misses the line:** the argon2id cost is not lowered to fit. The delivery lead, who owns the PROPOSED figure, decides between moving the line to the measured p95 plus 100 ms, and setting `ARGON2_COST` for the host as the hasher's own rule allows (about 250 ms an operation on the host), **never below OWASP's minimum argon2id settings** (for example 19 MiB with 2 passes). Old hashes keep verifying either way (PHC format). Architecture section 7, NFR-010 row.

### 8.3 The CR-03 revert and its preview (NFR-033; ADR-022 Addendum 3 points 7d and 7e, Addendum 5; DL-960 C15 to C17 and C19; DL-962 (5), C34 and C35; v0.55, v0.56 and v0.58, 2026-12-23)

**Why the verdict runs alone.** At 500 customers x 50 items, a revert measured alone takes p95 2.6 to 3.1 s. When 14 database test files run at once, the same measure is above 5 s, which shows the runner and not the revert. `vitest.perf.config.ts` already holds the rule: the per-pull-request stages never run a timing, and `tests/perf/` runs one file at a time (`fileParallelism: false`). NFR-008 follows the same pattern (`tests/integration/calc/recalculate.test.ts` and `tests/perf/calc-500-nodes.test.ts`). NFR-033 is not weakened: its number, volume and method are unchanged, and only the place of the timed run moves.

| Line | Judged or reported | Target and rule |
|------|--------------------|-----------------|
| (a) `tests/perf/checkpoint-revert-volume.test.ts`: the revert at the NFR-011 volume with the seed of ADR-022 Addendum 3 point 7e, production password-hash cost | **Judged** | `P95_LIMIT_MS = 5_000`, 500 customers x 50 items, run alone with `npm run test:perf`, p95 index `Math.ceil(0.95 * n) - 1` (C16). **From the next head of #1203: `RUNS` 20, so the 19th of 20 is judged and the median is reported, and `VACUUM (ANALYZE)` runs before every run, outside the timer (DL-962 (5) (iii), (iv)).** Readings 1 (`bf7b7606`) and 2 (`3ca468ae`) were taken at 5 runs; they stand as misses and are never re-read under these rules |
| (b) The same for the revert preview (C3-3b) | **Judged** | p95 2 s or less, the same rules (Addendum 1 point 1; C16) |
| (c) `tests/integration/config/checkpoint-revert-volume.test.ts`, in the pull-request path | Regression bound, **not NFR-033** | It keeps every correctness assertion at the volume and prints its measure. It fails above 15 s. The 15 s is not widened without a master ruling (C16). The PR records its CI readings |

**The reading rule (C16), set before the first sample.** The first complete run on the head is the reading of record. A re-run counts only for a non-timing cause, such as a set-up error or the wrong-database guard. That cause is written in the record before the re-run. The record gives the commit, the machine, every duration and the p95.

**The load ceiling (DL-962 (5) (ii)), declared as C16's non-timing cause, from the next head of #1203.** The merge holds (C15, C17) and the review readings (C19) are read on the development PC, the only machine available while CLAUDE.md section 9 (4) freezes new tooling. An attempt is **of record** only if all three hold:

- **(A) Before:** no container runs but the test's PostgreSQL. The record lists the containers (`docker ps`). If (A) fails, the attempt is not started.
- **(B) Before:** a CPU sampler, started before the run, shows a mean of **15 % or less** of whole-machine processor time over the **60 s before the first run**. If (B) fails, the attempt is not started.
- **(C) During:** the same sampler, left running, shows **outside load** at a mean of **15 % or less over each timed run**. Outside load is whole-machine processor time less the vitest Node processes and the Docker VM process that hosts the test's PostgreSQL. If (C) fails in any run, the attempt is **void** for that cause, and the cause is written in the record before the next attempt.

**The sampler** takes 1 s samples of whole-machine processor time and of each process's processor time, read together at each sample from Windows' own processor accounting, for the whole attempt. Each process's time is read by its ID, and its parent ID is kept, so the vitest processes (the process tree of the test command) can be told from every other Node process, which counts as outside load. A process figure is a percentage of one logical processor, so outside load = total − (the excluded processes' sum ÷ the logical processor count). **The sampler must see processes that start after it, keep each process apart from others of the same name, and hold a 1 s cadence** (v0.61 and v0.62, from the way 1 dry run and the sampler-alone check). `typeperf` fixes its `\Process(*)` columns when it starts. `Get-Counter` on `\Process(*)` merges same-name processes and took 2.4 to 3.7 s a sample. The sampler is therefore the block of 8.3.1 step 4, and the measurement is 8.3.1 step 7's block. Both serve the merge-hold readings on the development PC as well as 8.3.1. Under DL-962 answer note 3: a run's outside mean is the mean of the samples that overlap it, each sample covering the 1 s interval ending at its time stamp, in UTC, and a run with no such sample voids the attempt; (B)'s 60 s are the 60 s before the test command starts; Defender and the sampler itself count as outside load. The sampler runs outside the test, and its output goes in the run log beside the test's output (see "What the verdict file changes" below).

**Every attempt is listed**, void or not, with its sampler figures (the pre-run mean and each run's outside mean) and its durations. **The first attempt that meets (A) to (C) throughout is the reading of record**, whatever its durations, and it is not re-run. The cause is fixed in advance and decided by the sampler, never by the durations, and the list of every attempt exposes any selection. So this is not a loosening.

**The record (C34)** gives the commit, the machine, the container list, the sampler's pre-run mean and per-run outside means, the seed counts (C27: customers, items, rate rows, materials, treatments, open, Approved and Quoted estimates, `estimate_nodes` rows), all 20 durations, the p95 and the median, and every void attempt with its cause. A later head that changes `src/`, `prisma/` or `tests/perf/` takes a new first reading under C15's empty-diff rule.

**The stall rule.** After three void attempts on one head, or if no window meets (B) within one working day of the head, the orchestrator brings the case to master, and the options go to the delivery lead (DL-962-Q2: lift the section 9 (4) freeze for one manually started CI job that runs this file alone, outside the required checks, or quiet the PC for a reading window).

**Why 20 runs, and why it is not a change made to fix a miss.** Neither miss would pass at 20 runs. The 19th of 20 estimates a higher quantile (about 0.90) than the maximum of 5 (about 0.83), so it is not more lenient, and it stops one run from deciding. 20 is also the count of the project's other p95 lines (NFR-008, and NFR-010's own-password line). **Why the vacuum:** production has autovacuum between reverts, while back-to-back runs carry tens of thousands of dead rows each. It changes none of the bound, the volume or the sample count.

**What the verdict file changes** (the developer, #1203, before that head's first sample):

- `RUNS = 20`, with the header comment and the `describe` title's "5 runs" changed to 20 (the `it` title reads `RUNS`). `P95_LIMIT_MS`, the seed, the hash cost and the p95 index do not change.
- **Before every run, including the first, after `disturb(run)` and before the base read and the clock:** `VACUUM (ANALYZE)` as the owner (`db.owner.query`, one statement, outside any transaction) of every table the disturbance and the revert write: `process_items`, `customer_rates`, `materials`, `treatments`, `exchange_rates`, `config_versions`, `config_checkpoints`, `master_snapshots` and `audit_log`.
- **The report** prints each run's start and end instants (UTC ISO 8601) beside its duration, so the sampler's per-run means can be matched to the runs, and it prints the seed counts that the first `it` reads (C27).
- **The test does not sample, read or judge machine load.** The sampler runs outside it, and the run log holds both outputs. The person taking the reading applies (A) to (C) from that log and writes any void cause before the next attempt. This keeps section 10's rule that tests do not depend on machine load (DL-057). It also keeps the verdict file free of host-specific code, and it is no new tooling enabler.
- Line (b), the preview's verdict (C3-3b), takes the same changes. The integration file, line (c), does not change.

**When a reading is required.**

- **C3-3a's pull request (#1203) does not squash** until its description records reading (a) at 5,000 ms or less (C15). The reading is taken on the head to be merged, or on a head whose `git diff` to it is empty under `src/`, `prisma/` and `tests/perf/`. C3-3b's pull request records (b) the same way.
- **The extra-reading rule (C17).** After #1203 merges, any later pull request whose diff touches the revert's apply or preview path records readings (a) and (b) before it squashes, under the same rule. The path is `src/server/services/config-checkpoint-service.ts`, the revert-preview service, `src/server/repositories/config-checkpoint-repository.ts`, `master-revert-repository.ts`, `master-snapshot-repository.ts`, `src/lib/config/revert-plan.ts`, or anything under `prisma/migrations/`.
- **The C3-6a combined review and the final full review before G8** each record readings (a) and (b) on their head (C19), under the load ceiling above.
- **The judged NFR-033 reading for G8 (DL-962 (5) (i))** is taken on the production host, or on a staging VM of the same size and processor class, before G8, and the record names which, as 8.2 does for the own-password line. The same file, seed, 20 runs, vacuum and record are used, with the sampler's figures for that host. The DL takes it, by 8.3.1 (C35), because agents do not touch hosted systems; if production is on Railway, it is taken by 8.3.1 way 2, in a throwaway Railway project of production's size. The C19 final-review reading does not replace it. A miss there is at least a Major against NFR-033 (below), fixed before any CR-03 release and not waived without the delivery lead's word. If neither host nor VM is available, the G8 record states the reading as outstanding, and only the delivery lead can accept G8 without it (DL-962-Q1).

**A miss** holds the merge. In a review, a miss is at least a Major finding against NFR-033, and it is fixed before any CR-03 release (CLAUDE.md §9 (3)). It is not waived without the delivery lead's word. The fix is in the apply or the preview (ADR-022 Decision 3), never in the bound, the volume or the number of runs.

**Accepted residual (DL-960 (6) (e)).** A later CR-03 pull request that does not touch the path above, but slows the revert to between 5 and 15 s, passes CI until the next review reading.

#### 8.3.1 The judged reading on the hosting machine: the DL's run procedure (DL-962 answer notes 1 and 2, C35 and C36; v0.58 to v0.60, 2026-12-23)

> **Way 1 dry-run on 2026-12-23** (a declared dry run on `073ed5c7`, Windows PowerShell 5.1, the development PC). Steps 1 to 3, step 5 (A), step 6 and step 8 work with the fixes of v0.61 (step numbers as in v0.61). The v0.58 to v0.60 sampler could not see processes that start after it (see the v0.61 change row), and the v0.61 sampler merged same-name processes and was slow (see the v0.62 change row). **Steps 4 and 7 as written in v0.62 were verified on the development PC on 2026-12-23** by the developer's sampler-alone check, with every block run unchanged in Windows PowerShell 5.1:
> - The span was 1.042 s on average, and 149 of 152 were under 1.2 s; the longest span in a 20 s busy window was 1.026 s.
> - The sampler cost about 1.5 to 1.7 points of the machine (13 % of one processor).
> - Two busy `node` processes showed as two rows, with their own IDs and terminal 1 as parent, and step 7 excluded both: 24.7 points, against 24.3 expected.
> - `vmmemWSL` had a row in every sample and was excluded; Defender had no row, so it stays in the machine total as outside load.
> - The `-load.txt` files were UTF-8, and both files were complete after the sampler was stopped.
>
> **Long spans are rare** (3 of 152, about 2 %, up to 3.04 s). A run whose window meets no sample voids the attempt under DL-962 answer note 3 (1), as written.
>
> **Not yet tested:**
> - Ctrl+C in terminal 2: the check stopped the sampler by its ID, in a hidden window;
> - the Docker VM starting after the sampler: the sampler finds it only if it is already running, which doing step 3 before step 4 ensures;
> - a stop in the middle of a write;
> - a real vitest run under the sampler.
>
> **Way 2 is not yet dry-run.** It can only be dry-run by the DL, on the platform, under amendment (iii) of DL-962 C36: the dry run is declared before it starts and is taken on a commit other than the one master names for G8. Until both are done, every command here is a draft: if a step fails, stop, note the step and the message, and send it back.

**Who and when.** The delivery lead (DL) runs this, because agents do not touch hosted systems. It is run before G8. It is NFR-033's judged reading for both verdicts: (a) the revert, p95 5,000 ms or less, and (b) the revert preview, p95 2,000 ms or less. Use the commit that master names for G8. There are two ways, depending on where the portal will be hosted (H1):

- **Way 1: a machine the DL controls.** Use this if the hosting machine is a server or VM, before it serves the live portal, or a machine of the same size and processor class. The record says which one was used.
- **Way 2: Railway Pro, a managed platform.** It has no machine to control: no VM to run Docker on, no services to stop and no whole-machine sampler. The reading is taken in a throwaway Railway project, created for the run and deleted after it. See "What way 2 can and cannot meet" for what this gives up.

**What neither way ever does.** It never uses the live portal's database or the hosted preview's database, project or environment, even to add a new database there. It never writes to any live system, and it needs no agent access. The tests create their own scratch database (`aqp_scratch_...`) inside a **throwaway PostgreSQL server** that is started for the run, and they drop it when they end. The tests' own guard (`tests/support/db-guard.ts`) refuses any database host other than the loopback names and the one host named in `STAGING_DB_HOST`. Way 1 leaves `STAGING_DB_HOST` unset. Way 2 sets it to the throwaway project's own database host, and to nothing else.

**Passwords.** Invent them for this run only, made of letters and digits, because they go inside a connection address (`openssl rand -hex 24` makes one). Keep them as environment variables in the DL's own terminal. They are named here, and their values are never written down or sent back:

- `NFR033_PG_SUPERUSER_PASSWORD`: the throwaway server's own superuser (way 1 only; on Railway the platform makes this one);
- `NFR033_OWNER_PASSWORD`: the throwaway server's `accucut_owner`;
- `NFR033_APP_PASSWORD`: the throwaway server's `accucut_app`.

##### Way 1: a machine the DL controls

**What you need.** Git, Node.js 22.12 or later, and either Docker or the PostgreSQL 17 programs (`initdb`, `pg_ctl`, `psql`). About 2 GB of free disk. The commands are for Windows PowerShell 5.1, the version the dry run used. A Linux machine follows the same steps; its lines are given where they differ. One full attempt takes about 2 minutes on the development PC: the revert file about 100 s and the preview file about 40 s. The tests have no short-run option.

**Three terminals.** Terminal 1 runs the tests. Terminal 2 runs the sampler. Terminal 3 is optional and only watches the log. All three are opened in the same folder.

1. **Open terminal 1**, which nothing else uses, and set the three passwords and the test settings in it:

   ```powershell
   $env:NFR033_PG_SUPERUSER_PASSWORD = '<invent>'; $env:NFR033_OWNER_PASSWORD = '<invent>'; $env:NFR033_APP_PASSWORD = '<invent>'
   $env:NODE_ENV = 'test'; $env:NO_COLOR = '1'
   Remove-Item Env:STAGING_DB_HOST -ErrorAction SilentlyContinue
   $env:MIGRATE_DATABASE_URL = "postgresql://accucut_owner:$($env:NFR033_OWNER_PASSWORD)@127.0.0.1:58633/accucut"
   $env:DATABASE_URL = "postgresql://accucut_app:$($env:NFR033_APP_PASSWORD)@127.0.0.1:58633/accucut"
   ```

   On Linux, use `export NAME='value'` for each line, and `unset STAGING_DB_HOST`.

2. **Get the code** into a new, empty folder at the commit to measure, and check that commit. Keep no `.env` file in the folder, because the tests read one if it is there.

   ```powershell
   git clone https://github.com/sankumar76/Accucut-Quotation.git nfr033-run; cd nfr033-run
   git checkout <commit>
   git rev-parse HEAD        # must print the full commit that master named; if it does not, stop
   npm ci
   npx prisma generate
   ```

3. **Start the throwaway PostgreSQL 17 server** on port 58633 of `127.0.0.1`. Nothing else uses that port, and this server is never the portal's own.
   - **With Docker:** the same pinned image as `compose.dev.yml`, in a container of its own.

     ```powershell
     $env:POSTGRES_PASSWORD = $env:NFR033_PG_SUPERUSER_PASSWORD; $env:DB_OWNER_PASSWORD = $env:NFR033_OWNER_PASSWORD; $env:DB_APP_PASSWORD = $env:NFR033_APP_PASSWORD
     docker run -d --name nfr033-pg -p 127.0.0.1:58633:5432 -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD -e POSTGRES_DB=accucut -e DB_OWNER_PASSWORD -e DB_APP_PASSWORD -e ROLES_SQL=/opt/accucut/db/create-roles.psql -v "${PWD}/docker/postgres-init:/docker-entrypoint-initdb.d:ro" -v "${PWD}/deploy/db:/opt/accucut/db:ro" postgres:17@sha256:3b0cda93be7c8dba2ed484d19393d93845dc3dafb88973e248ba8e6d99d784e1
     docker logs nfr033-pg
     ```

     `docker logs` shows "database system is ready to accept connections" **twice**: first for the short-lived server that runs the init scripts, then for the real one. Wait for the second. The start-up script creates the two roles from the same SQL file the install uses (`deploy/db/create-roles.psql`). It also gives the owner `CREATEDB`, which the scratch databases need (development and throwaway servers only).
   - **Without Docker:** a separate server in a new folder, run with the PostgreSQL 17 programs. Never use the data folder or the service of an installed portal.

     ```powershell
     $env:NFR033_PG_SUPERUSER_PASSWORD | Out-File -Encoding ascii -NoNewline "$env:TEMP\nfr033-pw.txt"
     initdb -D "$env:TEMP\nfr033-data" -U postgres --auth=scram-sha-256 --pwfile="$env:TEMP\nfr033-pw.txt"; Remove-Item "$env:TEMP\nfr033-pw.txt"
     pg_ctl -D "$env:TEMP\nfr033-data" -o "-p 58633 -c listen_addresses=127.0.0.1" -l "$env:TEMP\nfr033-pg.log" start
     $env:PGPASSWORD = $env:NFR033_PG_SUPERUSER_PASSWORD
     createdb -h 127.0.0.1 -p 58633 -U postgres accucut
     $env:DB_OWNER_PASSWORD = $env:NFR033_OWNER_PASSWORD; $env:DB_APP_PASSWORD = $env:NFR033_APP_PASSWORD; $env:POSTGRES_DB = 'accucut'; $env:DB_OWNER_CREATEDB = 'on'
     psql -h 127.0.0.1 -p 58633 -U postgres -d accucut -v ON_ERROR_STOP=1 -f deploy/db/create-roles.psql
     Remove-Item Env:PGPASSWORD
     ```

     On Linux, put the folder under `/tmp/nfr033-data`.

4. **Start the sampler in terminal 2** and leave it running for the whole attempt. First run `cd` to the `nfr033-run` folder, then paste the whole block:

   ```powershell
   # NFR-033 load sampler (test strategy 8.3.1, v0.62). Once a second it reads the machine total from the processor counter, each process's
   # processor time from Get-Process (processes that start later are included, each under its own ID), the Docker VM from its own counter,
   # and the parent of every new process. It writes nfr033-cpu.csv and nfr033-parents.csv, all times in UTC.
   $inv = [Globalization.CultureInfo]::InvariantCulture
   $cpuFile = Join-Path (Get-Location) 'nfr033-cpu.csv'; $parentFile = Join-Path (Get-Location) 'nfr033-parents.csv'
   'utc,span,instance,pid,cpu' | Out-File -Encoding ascii $cpuFile
   'seen,pid,parent,name' | Out-File -Encoding ascii $parentFile
   $machine = New-Object System.Diagnostics.PerformanceCounter('Processor', '% Processor Time', '_Total')
   $vms = @(Get-Process -Name 'vmmem*' -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{ Id = $_.Id; Name = $_.ProcessName; Counter = (New-Object System.Diagnostics.PerformanceCounter('Process', '% Processor Time', $_.ProcessName)) } })
   [void]$machine.NextValue(); foreach ($v in $vms) { [void]$v.Counter.NextValue() }
   $known = @{}; $last = @{}; $recent = @(); $baseline = $true; $prev = [DateTime]::UtcNow
   while ($true) {
     $wait = 1000 - ([DateTime]::UtcNow - $prev).TotalMilliseconds
     if ($wait -gt 0) { Start-Sleep -Milliseconds ([int]$wait) }
     $now = [DateTime]::UtcNow; $span = ($now - $prev).TotalSeconds; $prev = $now; $stamp = $now.ToString('o')
     $total = $machine.NextValue()
     $lines = New-Object System.Collections.Generic.List[string]
     $lines.Add([string]::Format($inv, '{0},{1:0.000},_machine,,{2:0.00}', $stamp, $span, $total))
     $alive = @{}; $newIds = New-Object System.Collections.Generic.List[int]
     foreach ($p in (Get-Process)) {
       $id = $p.Id; $alive[$id] = $true
       if (-not $known.ContainsKey($id)) { $known[$id] = $true; $newIds.Add($id) }
       if ($p.ProcessName -like 'vmmem*') { continue }
       $t = $p.TotalProcessorTime
       if ($null -eq $t) { continue }
       $sec = $t.TotalSeconds
       $d = if ($last.ContainsKey($id)) { $sec - $last[$id] } else { $sec }
       if ($d -lt 0) { $d = $sec }
       $last[$id] = $sec
       if (-not $baseline -and $d -gt 0) { $lines.Add([string]::Format($inv, '{0},{1:0.000},{2},{3},{4:0.00}', $stamp, $span, $p.ProcessName, $id, 100 * $d / $span)) }
     }
     foreach ($v in $vms) { $vmCpu = $v.Counter.NextValue(); if (-not $baseline) { $lines.Add([string]::Format($inv, '{0},{1:0.000},{2},{3},{4:0.00}', $stamp, $span, $v.Name, $v.Id, $vmCpu)) } }
     foreach ($id in @($known.Keys)) { if (-not $alive.ContainsKey($id)) { $known.Remove($id); $last.Remove($id) } }
     if ($newIds.Count -gt 0) {
       $found = if ($newIds.Count -gt 50) { Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name } else { Get-CimInstance Win32_Process -Filter ('ProcessId=' + ($newIds -join ' OR ProcessId=')) -Property ProcessId, ParentProcessId, Name }
       $parentLines = @($found | Where-Object { $newIds.Contains([int]$_.ProcessId) } | ForEach-Object { '{0},{1},{2},{3}' -f $stamp, $_.ProcessId, $_.ParentProcessId, $_.Name })
       if ($parentLines.Count -gt 0) { Add-Content -Path $parentFile -Value $parentLines -Encoding ascii }
     }
     if (-not $baseline) {
       Add-Content -Path $cpuFile -Value $lines -Encoding ascii
       $recent = @($recent | Where-Object { $_.t -gt $now.AddSeconds(-60) }) + @([pscustomobject]@{ t = $now; v = $total })
       Write-Host ('{0:HH:mm:ss} UTC   span {1:N2} s   machine {2,5:N1} %   mean of the last 60 s {3,5:N1} % ({4} samples)' -f $now, $span, $total, ($recent | Measure-Object -Property v -Average).Average, $recent.Count)
     }
     $baseline = $false
   }
   ```

   Why this form (v0.62, from the developer's sampler-alone check of v0.61). A `Get-Counter` call on `\Process(*)` took 2.4 to 3.7 s per sample on a busy machine and used about 42 % of one processor. It also merged processes of the same name, because its instance name drops the `#n`. This block reads each process's own processor time by its ID (`Get-Process`), so no two processes share a row. It reads the Docker VM (`vmmem`, `vmmemWSL`, which exist before the sampler starts) from its own counter. It looks up parents only for new IDs. Then it waits for the rest of the second, so the span column should stay close to 1 s.
   - **Expected cost: under 15 % of one processor, about 2 points or less on 8 logical processors.** This is untested; the check below measures it from the sampler's own `powershell` rows.
   - **Excluded processes have their own rows.** Each row's `cpu` is a percentage of one logical processor over that row's span. A process whose time Windows does not let this terminal read gets no row. Such processes are other accounts' protected processes, Defender among them. None of them is an excluded process, and their time is still in the `_machine` total, so they count as outside load, as 8.3 says they should. The excluded processes (the test's and the database's) are all readable.
   - The first sample after the start is the baseline and is not written.
   - A process that ends between two samples loses its last part-second.

   On Linux, run `pidstat -h -u -l 1 > nfr033-cpu-processes.log` and `sar -u 1 > nfr033-cpu-total.log` (package `sysstat`). `pidstat` lists every process that runs during each second, including the ones that start later.

   **Check the sampler alone before the first attempt on a machine**, without the perf test:
   - Leave it running for 2 minutes. The span column should stay under about 1.2 s, and the machine figure should agree roughly with Task Manager. Note the sampler's own `powershell` rows in `nfr033-cpu.csv`; that is its cost.
   - In terminal 1, write down its process ID (`$PID | Out-File -Encoding ascii nfr033-runner-pid.txt`), then create a dummy log: `"started $([DateTime]::UtcNow.ToString('o'))" | Out-File -Encoding ascii nfr033-dummy.log`.
   - Run `node -e "const t = Date.now() + 20000; while (Date.now() < t) {}"` twice at once, from two windows started from terminal 1 (`Start-Process node -ArgumentList '-e', '"const t = Date.now() + 20000; while (Date.now() < t) {}"'`, twice). Within two samples, two separate `node` rows with their own IDs appear, each at about 100, and they end after 20 s.
   - Step 7's block with `-Log .\nfr033-dummy.log` must count both as excluded, not outside.

   Send the check's result back with the first reading: the longest span, the sampler's cost and the two `node` rows.

5. **Check that the machine is quiet (the load ceiling, 8.3 (A) and (B)).**
   - **(A):** nothing else of ours may run: no other container (`docker ps` shows `nfr033-pg` alone, or nothing without Docker) and no other PostgreSQL server. If the portal is installed on this machine, stop its services for the run. That is allowed only while the portal is not yet live; once it is live, use a machine of its size instead. Write down the list of running services and containers.
   - **(B):** the sampler's line "mean of the last 60 s" must be **15 % or less** when the test is started. Write that figure down. If it is over, do not start; wait for a quieter time. Step 7 works the same figure out again from the file.

   Everything not on step 7's exclusion list counts as outside load. That includes Windows Defender (`MsMpEng`), which the dry run saw at about 143 % of one processor during the runs, the sampler itself, and any other Node process. Do not switch Defender off or add exclusions to it for the reading. If it keeps an attempt over the ceiling, the attempt is void and the stall rule applies.

6. **Run the two verdicts in terminal 1, one after the other.** First write down terminal 1's process ID, then run:

   ```powershell
   $PID | Out-File -Encoding ascii nfr033-runner-pid.txt
   "started $([DateTime]::UtcNow.ToString('o'))" | Out-File -Encoding ascii nfr033-revert.log
   cmd /c "npx vitest run --config vitest.perf.config.ts tests/perf/checkpoint-revert-volume.test.ts >> nfr033-revert.log 2>&1"
   "started $([DateTime]::UtcNow.ToString('o'))" | Out-File -Encoding ascii nfr033-preview.log
   cmd /c "npx vitest run --config vitest.perf.config.ts tests/perf/checkpoint-revert-preview-500x50.test.ts >> nfr033-preview.log 2>&1"
   ```

   Check (B) on the sampler's screen again before the second file starts. `npm run test:perf -- <file>` runs the same thing; the direct form is only a preference. `cmd /c` with `>>` keeps the output as the tests wrote it (UTF-8, without colour codes, because `NO_COLOR` is set and the output is not a screen). It also avoids Windows PowerShell 5.1 showing vitest's first warning line (a Vite configuration-loader notice) as a red `NativeCommandError` block; that line is harmless either way. Nothing appears on screen while a file runs. To watch it, use terminal 3: `Get-Content nfr033-revert.log -Wait -Tail 5`.

   Each file seeds the 7e volume in full and runs 20 reverts or previews, with a `VACUUM (ANALYZE)` before each one, outside the timer. It prints the seed counts, each run's start and end (UTC, ISO 8601) and duration, the p95 (the 19th of 20) and the median.

7. **Stop the sampler** (Ctrl+C in terminal 2), then measure the load in terminal 1. Paste this block once:

   ```powershell
   # NFR-033 load judgement (test strategy 8.3.1, v0.62). All times are UTC: the sampler writes UTC and the test prints UTC.
   function Measure-Nfr033 {
     param([Parameter(Mandatory)] [string] $Log, [Parameter(Mandatory)] [int] $RunnerPid, [string] $Cpu = '.\nfr033-cpu.csv', [string] $Parents = '.\nfr033-parents.csv')
     $n = [Environment]::ProcessorCount
     $entries = @{}
     foreach ($r in (Import-Csv $Parents)) {
       $id = [int]$r.pid
       if (-not $entries.ContainsKey($id)) { $entries[$id] = @() }
       $entries[$id] += [pscustomobject]@{ Seen = [DateTimeOffset]::Parse($r.seen).UtcDateTime; Parent = [int]$r.parent }
     }
     # Is process $id, as it was at time $t, in the process tree of terminal 1? A reused ID takes the entry seen last at or before $t.
     $inTree = {
       param([int] $id, [datetime] $t)
       $hops = 0
       while ($id -gt 0 -and $hops -lt 64) {
         if ($id -eq $RunnerPid) { return $true }
         if (-not $entries.ContainsKey($id)) { return $false }
         $e = $entries[$id][0]; foreach ($x in $entries[$id]) { if ($x.Seen -le $t) { $e = $x } }
         $id = $e.Parent; $hops++
       }
       return $false
     }
     $samples = foreach ($g in (Import-Csv $Cpu | Group-Object utc)) {
       $end = [DateTimeOffset]::Parse($g.Name).UtcDateTime
       $machine = $g.Group | Where-Object { $_.instance -eq '_machine' } | Select-Object -First 1
       $excluded = 0.0
       foreach ($r in $g.Group) {
         if ($r.instance -eq '_machine') { continue }
         if ($r.instance -like 'vmmem*' -or $r.instance -like 'postgres*' -or (& $inTree ([int]$r.pid) $end)) { $excluded += [double]$r.cpu }
       }
       [pscustomobject]@{ Start = $end.AddSeconds(-1); End = $end; Span = [double]$machine.span; Total = [double]$machine.cpu; Outside = [double]$machine.cpu - ($excluded / $n) }
     }
     $started = [DateTimeOffset]::Parse(((Select-String -Path $Log -Pattern '^started (\S+)' | Select-Object -First 1).Matches[0].Groups[1].Value)).UtcDateTime
     $before = @($samples | Where-Object { $_.End -gt $started.AddSeconds(-60) -and $_.End -le $started })
     '(B) whole-machine mean over the 60 s before the start: {0:N1} % ({1} samples)' -f ($before | Measure-Object Total -Average).Average, $before.Count
     $runs = foreach ($m in (Select-String -Path $Log -Pattern 'run (\d+): start (\S+), end (\S+), (\d+) ms')) {
       $g = $m.Matches[0].Groups
       $s = [DateTimeOffset]::Parse($g[2].Value).UtcDateTime; $e = [DateTimeOffset]::Parse($g[3].Value).UtcDateTime
       # A sample stands for the interval (time stamp - 1 s, time stamp]; it counts when that interval overlaps the run's window [start, end].
       $over = @($samples | Where-Object { $_.Start -lt $e -and $_.End -ge $s })
       [pscustomobject]@{ Run = [int]$g[1].Value; Ms = [int]$g[4].Value; Samples = $over.Count; OutsidePct = [math]::Round(($over | Measure-Object Outside -Average).Average, 1); LongestSpan = ($over | Measure-Object Span -Maximum).Maximum }
     }
     $runs | Format-Table -AutoSize | Out-String
     '(C) highest per-run outside mean: {0} %   runs with no sample: {1}   longest sample span in the runs: {2} s' -f ($runs | Measure-Object OutsidePct -Maximum).Maximum, @($runs | Where-Object { $_.Samples -eq 0 }).Count, ($runs | Measure-Object LongestSpan -Maximum).Maximum
   }
   $runner = [int](Get-Content .\nfr033-runner-pid.txt)
   Measure-Nfr033 -Log .\nfr033-revert.log -RunnerPid $runner | Out-File -Encoding utf8 .\nfr033-revert-load.txt; Get-Content .\nfr033-revert-load.txt
   Measure-Nfr033 -Log .\nfr033-preview.log -RunnerPid $runner | Out-File -Encoding utf8 .\nfr033-preview-load.txt; Get-Content .\nfr033-preview-load.txt
   ```

   - **Excluded processes:**
     - the test's process tree: every process whose chain of parents leads back to terminal 1, that is the `cmd`, `npx`, `node` and vitest worker processes;
     - the throwaway server: the Docker VM (`vmmem` or `vmmemWSL`), or the `postgres` processes without Docker.

     A process row is a percentage of one logical processor, so outside load = machine total − (the excluded processes' sum ÷ the logical processor count), as 8.3 says. The parents file lists every process the sampler saw start, so a parent that has already ended still links its children to the tree.
   - **Per run (8.3 (C); DL-962 answer note 3 (1)):** a run's outside-load mean is the mean of the samples that overlap the run. **Each 1 s sample covers the 1 s interval ending at its time stamp. It counts when that interval overlaps the run's start-to-end window, both in UTC. A run with no overlapping sample voids the attempt for that cause.** The block shows the samples per run and the longest span. With the sampler holding its 1 s cadence, a revert run (about 2.4 to 3.2 s on the PC) should have three or four samples and a preview run (about 0.8 to 1.0 s) one or two. This is untested until the developer's next check. If spans run well over 1 s, the attempt is not judged, and the text comes back to the solution-architect.
   - Each run's mean must be **15 % or less**. If any run is over, the attempt is **void**: write the cause down first, then go back to step 4 for a new attempt at that verdict. Keep every attempt's files. After three void attempts, or a day with no quiet window, stop and tell master; the G8 record then states the reading as outstanding (DL-962-Q1).
   - The `-load.txt` files are written as UTF-8. The logs are as the tests wrote them.

8. **Take everything down**, so that nothing of the run stays on the machine:

   ```powershell
   docker exec nfr033-pg psql -U postgres -d accucut -c "SELECT datname FROM pg_database WHERE datname LIKE 'aqp_scratch_%'"    # with Docker; a stopped run can leave one
   # for each name listed:  docker exec nfr033-pg psql -U postgres -d accucut -c 'DROP DATABASE "<name>" WITH (FORCE)'
   docker rm -f -v nfr033-pg                                 # -v also removes the container's data volume
   ```

   Without Docker, list and drop the same way with `psql "$env:MIGRATE_DATABASE_URL" -c "..."`, then run `pg_ctl -D "$env:TEMP\nfr033-data" stop; Remove-Item -Recurse -Force "$env:TEMP\nfr033-data"`. Then remove the folder, from inside it only:

   ```powershell
   if ((Split-Path -Leaf (Get-Location)) -ne 'nfr033-run') { throw 'Not in the nfr033-run folder: nothing removed.' }
   cd ..; Remove-Item -Recurse -Force nfr033-run
   ```

   First copy out the files to send back (see "What to send back"). Then close all three terminals, so that the passwords and settings go with them. On Linux, do the same with `rm -rf`.

**Reading of record (way 1):** the first attempt of each verdict that meets (A) to (C) throughout. It is not re-run.

##### Way 2: Railway Pro (managed)

**What way 2 can and cannot meet**

| Rule | Way 2 |
| --- | --- |
| Throwaway and separate | **Met.** A **new Railway project**, created for the run and deleted after it, is used rather than a new environment inside the hosted preview's project. A project is its own environment and private network, and Railway keeps private networks apart per project and per environment. The runner therefore cannot reach the preview's database by its private name, and the guard lets through only the new project's database host. Deleting the project cannot touch the preview. Inside the preview's project, one wrong choice of environment would deploy to the preview. |
| 7e seed in full, 20 runs, vacuum before each, the C34 durations and seed line | **Met.** The same two test files are used, unchanged. |
| (A) only the test's database runs | **Met inside the project** (two services: the database and the runner). **Not knowable on the host:** Railway runs services on shared hosts beside other customers' work, and it shows none of that. |
| (B) and (C), the load sampler | **Cannot be met.** There is no whole-machine sampler. The Metrics tab shows only each service's own CPU, in vCPU. The record says "no sampler on this platform (managed, shared hosts)", as C35 allows. |
| Processor class | **Not chosen by the DL.** The record gives the processor model and the count that each container reports. The reading is on the same platform as production, which a VM would not be. |
| Void for outside load | **Cannot be shown.** On way 2 only, C34's void-for-load rule is replaced by the visible-cause list in step 9 (DL-962 C36). Every cause on that list is fixed in advance and can be seen without looking at the durations, and every attempt is listed. A slow attempt with no such cause is a reading, not a void attempt. |
| Errors from a time limit | **A miss, never a void** (C36 (i)). This covers the revert's transaction budget, a `statement_timeout` (57014), a pool or connection wait, a lock wait and the test runner's own timeout. Those limits are part of what is measured. |
| Dry runs | **Declared before they start, on another commit** (C36 (iii)). Any attempt on the commit master names for G8 is of record or void under step 9, and is never relabelled a dry run afterwards. |
| Wrong project | **Guarded** (C36 (iv)). The run folder is made outside any folder already linked to another project, and `railway status` must show the throwaway project before each of steps 3, 5, 6, 8 and 11. If it shows any other project, the DL stops. |

**Judgement (solution-architect):** way 2 gives a **valid judged reading for a portal hosted on Railway**, with one limit, and it is a strict one. A pass stands. A miss cannot be blamed on neighbours, so it counts as a miss against NFR-033. This is the right measure, because production on Railway runs beside the same kind of neighbours: the reading measures what the customer's users will get. A VM of "the same size" would measure a machine that production never runs on. **Ruled (DL-962 answer note 2, C36):** accepted with amendments (i) to (iv). On way 2 only, the visible-cause list in step 9 replaces C34's void-for-load rule, and the first attempt with no visible cause is the reading of record. C34 is unchanged for the merge holds on the development PC and for way 1. Way 2 is used only for the G8 judged reading.

**"The same size" on a managed platform (DL-962 C36 (c)):** Railway sells no fixed machine sizes; each service has CPU and memory limits. Size the throwaway project as follows:

- the same plan (Pro), the same workspace and the same region as production;
- the runner service with the CPU and memory limits that the portal's app service will have;
- the database service on PostgreSQL 17, with the limits that production's database service will have.

Record each container's processor model and count (step 7). This meets the G8 rule's "a machine of the same size and processor class" as far as the platform allows. If H1 has not yet set the limits, use the ones the H1 sizing proposes, and record them. **If production's limits are later set lower than the run's limits, the reading is taken again before G8, at the lower limits.**

**What you need.** The DL's PC, with Git, PowerShell and the Railway CLI signed in to the Pro workspace (`railway login`), plus the Railway dashboard. The runner is billed by use for the time it runs.

1. **Set the two passwords and get the code** in a new terminal. No `npm ci` is needed on the PC, and every later command runs in the `nfr033-run` folder. Make that folder **outside any folder already linked to another Railway project** (C36 (iv)): before cloning, `railway status` in the parent folder must say that no project is linked.

   ```powershell
   $env:NFR033_OWNER_PASSWORD = '<invent>'; $env:NFR033_APP_PASSWORD = '<invent>'
   git clone https://github.com/sankumar76/Accucut-Quotation.git nfr033-run; cd nfr033-run
   git checkout <commit>
   ```

2. **Create the throwaway project**, linked to this folder only:

   ```powershell
   railway init --name nfr033-run    # choose the Pro workspace
   railway status                    # must show the project nfr033-run
   ```

   In the dashboard, set the project's region to production's region.

3. **Add its database.** First run `railway status`; it must show `nfr033-run`, and if it shows any other project, stop (C36 (iv)). Then run `railway add --database postgres`. In the dashboard, set this service's limits (see "The same size"). Check the version with `railway ssh --service Postgres -- postgres --version`. It must report 17. If it does not, stop and send that back.

4. **Create the two roles** in it, the way section 2, way A, of the [Railway preview guide](railway-preview-guide.md) does, but in this project, and with `CREATEDB` for the owner, which the scratch databases need. Run `railway ssh --service Postgres`, then in that shell:

   ```sh
   cat > /tmp/roles.psql        # paste deploy/db/create-roles.psql as it is at the commit, then press Ctrl-D
   read -rs DB_OWNER_PASSWORD; export DB_OWNER_PASSWORD     # paste the value of NFR033_OWNER_PASSWORD
   read -rs DB_APP_PASSWORD; export DB_APP_PASSWORD         # paste the value of NFR033_APP_PASSWORD
   export DB_OWNER_CREATEDB=on
   psql -v ON_ERROR_STOP=1 -f /tmp/roles.psql
   rm /tmp/roles.psql; unset DB_OWNER_PASSWORD DB_APP_PASSWORD; exit
   ```

   The container already holds the `PG*` connection variables and `POSTGRES_DB`.

5. **Add the runner.** First run `railway status`; it must show `nfr033-run`, or stop. Then run `railway add --service nfr033-runner`. In the dashboard, set its limits, give it no public domain and no health check, and set:
   - **Build command:** `npx prisma generate`. No Next.js build is needed.
   - **Start command:** `sleep infinity`. The service only waits; the tests run through `railway ssh`.

   In its **Variables** tab, type the following. Typing them in the dashboard keeps the passwords out of shell history; they are deleted with the project in step 11.

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `test` (the tests' guard refuses `production`) |
   | `DATABASE_URL` | `postgresql://accucut_app:<app password>@${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/${{Postgres.PGDATABASE}}` |
   | `MIGRATE_DATABASE_URL` | The same, with `accucut_owner:<owner password>` |
   | `STAGING_DB_HOST` | `${{Postgres.RAILWAY_PRIVATE_DOMAIN}}`: the one non-loopback host the guard then lets through |
   | `RAILPACK_NODE_VERSION` | `22` |
   | `RAILPACK_INSTALL_CMD` | `npx --yes npm@11.17.0 ci --include=dev` (the Railway preview guide, section 4: `vitest`, `prisma` and `tsx` are dev dependencies) |

6. **Deploy the commit once.** First run `railway status`; it must show `nfr033-run`, or stop. Then run `railway up --service nfr033-runner`. Wait until the deployment shows Active.

7. **Record the platform facts and check (A):**

   ```powershell
   railway ssh --service nfr033-runner -- sh -c "nproc; grep -m1 'model name' /proc/cpuinfo; node --version"
   railway ssh --service Postgres -- sh -c "nproc; grep -m1 'model name' /proc/cpuinfo"
   ```

   Then check that the dashboard shows exactly two services in `nfr033-run`, and that Railway's status page shows no incident.

8. **Run the two verdicts, one after the other, never both at once.** First run `railway status`; it must show `nfr033-run`, or stop. Then run `railway ssh --service nfr033-runner`, then in that shell:

   ```sh
   cd /app && ls package.json   # Railpack's app folder; if package.json is not there, find the folder with pwd and ls, and note it
   nohup npx vitest run --config vitest.perf.config.ts tests/perf/checkpoint-revert-volume.test.ts > /tmp/nfr033-revert.log 2>&1 &
   tail -f /tmp/nfr033-revert.log    # Ctrl+C stops only the tail once the test has printed its result; the test runs on if the connection drops
   nohup npx vitest run --config vitest.perf.config.ts tests/perf/checkpoint-revert-preview-500x50.test.ts > /tmp/nfr033-preview.log 2>&1 &
   tail -f /tmp/nfr033-preview.log
   ```

   Then copy both logs to the PC. `cmd /c` keeps the bytes as they are; a Windows PowerShell 5.1 `>` would rewrite them as UTF-16:

   ```powershell
   cmd /c "railway ssh --service nfr033-runner -- cat /tmp/nfr033-revert.log > nfr033-revert.log"
   cmd /c "railway ssh --service nfr033-runner -- cat /tmp/nfr033-preview.log > nfr033-preview.log"
   ```

   Take a screenshot of the Metrics tab's CPU graph for both services over the attempt. It is the only load view the platform gives.

9. **Void and repeat (DL-962 C36).** An attempt is void only for one of these causes, each of which can be seen without looking at the durations:
   - either service redeployed, restarted or crashed during it;
   - a Railway status incident that was posted for the run's window **and** names the run's region, or compute, networking or databases (C36 (ii)). Write its title and times in the record before the next attempt. An incident for another region, or for unrelated parts of the platform (the dashboard, builds, billing), voids nothing;
   - the run ended on an error with a non-timing cause, such as a set-up error or a guard refusal.

   **An error from a time limit is a miss, not a void** (C36 (i)): the revert's transaction budget, a `statement_timeout` (57014), a pool or connection wait, a lock wait, or the test runner's own timeout. For a void attempt, write the cause down first, then repeat step 8 for that verdict, keeping every attempt's logs.

   **Stall rule on way 2 (C36 (b)):** three void attempts on one commit, or the platform not usable for one working day. Stop and tell master. The G8 rule then applies: the record shows the reading as outstanding, and only the DL can accept G8 without it.

10. **What to keep from the dashboard:** both services' limits and the region.

11. **Take everything down.** First run `railway status`; it must show `nfr033-run`, or stop and delete nothing. Then, in the dashboard, open the project's Settings, then Danger, and delete the project `nfr033-run`. Type that name only when asked, and never delete any other project. This removes both services, the database and its volume, and the variables that hold the passwords. Check that the workspace's project list no longer shows it. Then delete the local folder (`cd ..; Remove-Item -Recurse -Force nfr033-run`) and close the terminal.

**Reading of record (way 2):** on the commit master names for G8, the first attempt of each verdict with no void cause from step 9 (DL-962 C36). It is not re-run, and it is never relabelled a dry run.

##### What to send back, either way

Send it to the orchestrator, for master and the G8 record. Include no password and no connection address.

- **The setup:**
  - the commit, and which way was used;
  - way 1: the machine, "the hosting machine" or "a machine of its size", with its processor model, logical processor count, memory and operating system;
  - way 2: the region, both services' limits, and step 7's lines.
- **Load:** way 1, the list of running services and containers from step 5; way 2, "no sampler on this platform (managed, shared hosts)" and the Metrics screenshots.
- **For each attempt of each verdict, void or not:**
  - way 1 only: the (B) figure written down at the start, and step 7's output (the (B) mean from the file, each run's outside mean and sample count, and the highest);
  - the seed line (C27);
  - all 20 durations, with their start and end times;
  - the p95 (the 19th of 20) and the median;
  - for a void attempt, its cause, as written before the next attempt.
- **The files**, as they are: `nfr033-revert.log` and `nfr033-preview.log`; on way 1 also `nfr033-cpu.csv`, `nfr033-parents.csv`, `nfr033-revert-load.txt`, `nfr033-preview-load.txt`, and the result of step 4's sampler-alone check (the first time on a machine).

## 9. Other Non-Functional Verification

| NFR | Method |
|-----|--------|
| NFR-012 | External monitor at 5-minute intervals; monthly reading. Health with a controlled clock: a heartbeat 2 min 59 s old gives 200, one 3 min 1 s old gives 503, and the database down gives 503, with the same body for both 503s (STORY-10.09). The prune removes only heartbeat rows older than 7 days, and the runtime role's direct `DELETE` on `job_runs` stays refused (architecture section 5.1, v0.56) |
| NFR-013 | Restore rehearsal on staging, including images, from an encrypted copy using the private key and the manifest; log time and result. **The Admin runs it, from the README alone**, as the person who will do it for real, with the IT person on hand and not helping unless it stops. The target is RPO ≤ 7 days under D-15, on a healthy server. With too little free space, `backup.sh` makes no copy, records a failed run and removes no copy. `backup-watch` alerts below 20 % free. Retention with controlled dates: a copy just under 2 years old stays, one just over goes, and a good copy is never removed by a failed run. `backup-watch` with a controlled clock: a good run 7 days ago raises nothing, none in 8 days logs `error` and writes one outbox row, and a re-run writes no second row |
| NFR-014 | Controlled clock with Mailpit: To and Cc correct, alerts OFF sends none, 11:00 IST digest, re-run sends 0, failures retried 3 times, catch-up after a restart, at most 25 claimed per run. Mail sign-in: each `SMTP_AUTH_MODE` builds the expected Nodemailer options; a local stub token endpoint gives a token, a renewal after a refused token, and an expired-secret failure that ends in `failed` with no secret in `last_error` or the log. **A real send through the actual mailbox is the only proof, and is needed before alerts go live** (OQ-ARCH-11): Mailpit cannot test XOAUTH2 |
| NFR-015 | Deadlines at 23:30 IST and at 03:00 IST (the previous date in UTC) show the right IST date; overdue flips at the right moment; year boundary for task IDs taken in IST |
| NFR-016 | Playwright at 360×800, 768×1024, 1024×768, 1366×768, 1920×1080, portrait and landscape: `scrollWidth ≤ clientWidth`; primary actions in view. The three test widths run on every PR in each story's spec; the manifest-wide sweep and the other sizes run nightly (10.9) |
| NFR-017 | Bounding box of every interactive control ≥ 44 px on touch projects |
| NFR-018 | axe with tags `wcag2a`, `wcag2aa`, `wcag21aa` and `wcag22aa` at 3 widths as the gate (2.2 AA is PROPOSED in PRD v0.6, and the delivery lead may revert it); manual keyboard run of key flows. The manifest-wide sweep and the five keyboard-only flows run nightly (10.9) |
| NFR-019 | Playwright chromium, firefox, webkit nightly (10.9); one real phone per release |
| NFR-020, 021 | Design checklist; search for raw colours; hash of the logo file; contrast checks |
| NFR-022 | Each route: title ≤ 60, description ≤ 160, Open Graph tags, `noindex` behind sign-in, no forbidden strings |
| NFR-023 | UX review |
| NFR-024 | Injected fault in a route and a job: logged with time, request ID and user ID, and no secret |
| NFR-025 | CI thresholds, section 11 |
| NFR-026 | Approve, change masters and configuration, compare screen data and export values |
| NFR-027 | SPEC §14.12 by read-back; manual open in Excel desktop per release |
| NFR-028 | Repository scan; Q-26 answer |
| NFR-029 | Inspection |
| NFR-030 | Timed walk-through on a clean Windows Server 2022 VM, from the release zip and `install.ps1` (ADR-015), by someone who did not write the README |

**Regression for FR-047:** paste, drag and file choice; the phone camera path once on a real device.

**Added at the UX reconciliation.**

| Requirement | Test |
|-------------|------|
| FR-062, A-12 | With BL of 100.004, a price of 100.00 is not an override, and 100.01 is. The override entry is written once |
| FR-065, ADR-007 | Approve, rename the material and treatment, delete an unused rate: screen and export values are unchanged |
| FR-058, UX-01 | Taking the operands printed on SCR-07, the worked line reproduces the printed result |
| FR-078 | Revert to a checkpoint, then revert to the version before it, which has no checkpoint |
| FR-029, Q-35 (b) | A parent's BG, BJ and BK in the Lead data are its own row's, equal to its row in the file. No Σ figure or item total exists in any response. The Engineer's data has none of these |
| UX spec §4 | A Lead's bell count equals their Overdue tab |
| NFR-018, UX-14 | At 360 px on SCR-05 and SCR-06, every field reached by Tab or Enter is fully visible above the action bar, also with the bar wrapped. Repeat on one real phone with the keyboard open |
| NFR-020, UX-13 | Every money value renders ₹ from a project font: check the glyph in each shipped font file |

**Added for SPEC v1.4.**

| Requirement | Test |
|-------------|------|
| FR-100, cleared figures | For each kind of input change (a number, Remarks, customer, image, add, delete, move, reorder): `/costs` returns no BL, BN or Tool Cost total and no calculated value on any row, and `/nodes/{id}/costs` returns the state alone. Inputs, H included, stay. Recalculate restores them |
| FR-100, no false clear | Autosave and a repeated PATCH with the same values, including `1.50` against `1.5`, do not bump `inputs_revision`. Change and change back stays cleared |
| FR-100, record kept | After clearing, the `calculations` row is unchanged, and the approved calculation is untouched by an unlock |
| FR-101, approval | Approve is refused with `NOT_CALCULATED` and `TOTALS_OUT_OF_DATE` by direct API call, not only from the screen. Two concurrent requests, an input save and an approve: the approve never succeeds on figures older than the save |
| FR-063, FR-100, unlock | Unlock with no input change keeps figures `current`, shows the earlier price labelled as approved earlier, and needs a Recalculate before approval |
| FR-069, FR-070, Q-37, A-32, export | `GET /export` is 409 `NOT_CALCULATED` at `none` and 409 `EXPORT_OUT_OF_DATE` at `out-of-date`, and `allowOutOfDate=true` changes nothing. At `current` the file downloads. A change between `export-summary` and `export` still gives the 409. While figures are not current, every other route works as usual: only the download is refused (AQP-1 comment 10560) |
| FR-069, D-16, export | Read-back: BL2, BN2, BO2 once, no per-item totals, and the footer value equals the sum of the node rows in BM. BM2 still holds the first node's own value. Inserting a field before BM moves the footer with the column |
| FR-103, reason | Reason is stored and audited on an override, absent without one, dropped when the price is not an override, and refused over 500 characters. Script text renders as text |
| FR-018, hidden | `GET /materials`, `GET /treatments`, search and Admin pages hold no such entry; "Other" stays on the Admin's list. `GET /options/*` returns it. `PATCH` and `DELETE` on the fixed ID return 404, the same as a random ID. Creating that name in any letter case gives 422 `NAME_RESERVED`. The rows exist after `prisma migrate deploy` on an empty database, with no seed |
| FR-018, scrap | With "Not applicable" and N above 0: O = 0, M = 0, AK = 0, and AO, AQ and AS still calculate from N, so labour counts. On SCR-07's data, F and I are blank with no material operands. The export shows the words in E and blank F and I |
| A-21, no change elsewhere | For generated rows with a real material, O equals `M - N` exactly, including N above M, and every other output matches its formula in SPEC §7.4 |
| FR-022, formula language | `ROLLUP` is not a function, so a formula using it is a validation error. `IF` accepts the six comparisons in its condition, and a comparison anywhere else is a validation error |

**Added at the UX v0.3 reconciliation (architecture section 16.9).**

| Requirement | Test |
|-------------|------|
| FR-100, Q-37 (a), single-piece product | CE-12 variant A, after an input change: `/costs` and `/nodes/{id}/costs` hold no calculated value, so the old total appears in no response. Variant C the same, on every row |
| FR-062, Q-37 (c), approved price | After an unlock, and after a later input change, `/costs` still gives the latest approved price. A new approval replaces it, and the earlier row stays on record. BO2 in a file holds the latest approved price |
| A-30, cancel and remove | As a Lead or an Engineer: 403 on both routes. Without the password or with a wrong one: 422 `STEP_UP_FAILED`. Remove before cancel: 409. A stale `approvalId`: 409 `APPROVAL_CHANGED`. Cancel on APPROVED gives DRAFT and reopens the task; on DRAFT or SUBMITTED the status stays. After cancel: `/costs` labels the price and BO2 is empty. After remove: no route returns the price, BO reads as not set, and a new approval works. One audit row each, in the same transaction, holding the price. The `calculations` row is unchanged. Direct SQL `UPDATE` of `approved_price` as the runtime role is refused |
| OQ-ARCH-06, rate notice | Change a rate used by a `current` SUBMITTED estimate: `/costs` gives `ratesChanged` with counts and no value, and approve still succeeds. A rate the calculation did not use gives nothing. An APPROVED estimate gives nothing. The Engineer's data holds nothing. `rate-diff` has one table test, used by `/unlock-preview` as well |
| OQ-ARCH-04, picture optional | Calculate succeeds with no picture on any part, and the completeness count ignores Part Model. The export has an empty cell for such a part |
| FR-105, Last backup line | With a controlled clock: a good run 7 days old shows its time with no notice; 9 days old adds "Backup late"; below 20 % free adds "Disk nearly full". Admin only: 403 for a Lead. The line has no control that starts, restores or deletes a backup |
| A-35, `restore.ps1` ~~through the JEA endpoint~~ **as a local administrator** (ADR-015; Amendment 3.4, v0.47: A-35 not met) | On staging. Each failure stops with a plain message and leaves the portal running on the old database: a changed copy (SHA-256), a newer PostgreSQL in the manifest, too little free space, a wrong key, a typed date that does not match, and a restore that fails half way. A good run swaps the database, passes `/api/health` and writes the host log line. The key and the decrypted dump are on no disk afterwards. **v0.47:** the Admin runs `restore.ps1` from Windows PowerShell opened with Run as administrator, from the README alone, and `restore.log` and the events name the Admin's own account. ~~The limited account can run `restore.sh`, and cannot read `.env` or use Docker~~ (A-35 not met) |
| DL-034, `clear-copies.ps1` (ADR-015) | With a controlled set of copies: it removes the oldest first, each with its manifest, never one of the newest 4, and only after the typed date matches. With 4 copies or fewer it removes nothing and says the disk is too small. It writes one `job_runs` row and a host log line, and the Last backup line reflects the new free space. The limited account can run it, and it takes no arguments, so it cannot be pointed at any other path. The weekly script still removes nothing under 2 years old |
| A-1, seed items | After `prisma migrate deploy` on an empty database, with no seed: 15 `process_items` rows with the IDs in `seed-ids.ts`, the names and units of SPEC §4.1 (D-38; `Plating-rate-per-sqin` and `Soft-Anodize-rate-per-sqin` per sq in) and 0, and "Other" in `treatments`, `is_system` true, `is_hidden` false. `ensure-seed-version` creates version 1 once. Run again, or with a changed seed module on a database that has a version, it changes nothing. If it fails, `migrate` exits non-zero. Placeholders update the 15 rows by ID and add none. Every `{{rate:<id>}}` in the seed exists in `process_items`, and no seed formula references `Plating-rate-per-sqin` (D-40). Every `{{mat:<key>}}` in the seed is one of `pricePerKg`, `specificGravity`, `scrapRate`, and AK reads `{{mat:scrapRate}}` (architecture section 4.5) |
| FR-029, FR-100, Lead data | Only at `current`, `/costs` gives H and own BG, BJ and BK by node, and `/export-summary` gives H, BG and BM by row with the total Tool Cost. At `none` and `out-of-date`, neither gives a row figure |
| FR-069, footer position | With 10 nodes in rows 2 to 11, row 12 is empty and row 13 holds the value in the Tool Cost column and the label in the cell to its left, in every file. Repeat with 1 node: the footer is row 4. With no Tool Cost, a `current` file shows 0 and BN2 is empty. Inserting a field before BM moves the value and label together |
| FR-103, reason | The reason appears in no cell of the exported file, in `/costs` and `/export-summary` for Lead and Admin, and in no Engineer response |
| FR-015, UX-37 | `POST` and `PATCH /materials` refuse Specific Gravity of 0 or below with 422. The hidden row stays at 0 |
| FR-063, FR-100 | `/costs` gives the unlock's who, when and reason, in Draft after unlock and in Unlocked and changed |
| FR-019, sender | A stubbed 5.7.60 refusal gives `SENDER_NOT_ALLOWED`, with no secret in the response or the log |

## 10. CI Pipeline Stages

No workflow exists yet; the scaffold story, STORY-10.01, adds `.github/workflows/ci.yml` with stages 1 to 11, and the story that first gives a stage something to run turns it on: stage 12 with the first page and the canary scan with the first Engineer route, stage 13 with the Dockerfile (architecture section 9.2, CR-11). The repository is public, so logs are public. CI holds no production secret, and fork pull requests get none.

| # | Stage | Command or tool | Blocks merge |
|---|-------|-----------------|--------------|
| 1 | Install | `npm ci` | Yes |
| 2 | Secret scan | Gitleaks, full history | Yes |
| 3 | Data-file check | Allow-list script | Yes |
| 4 | Lint | `npm run lint` | Yes |
| 5 | Type-check | `npm run typecheck` | Yes |
| 6 | Unit, with coverage of pure code | `npx vitest run tests/unit --coverage --coverage.include='src/lib/**/*.{ts,tsx}' --coverage.include='scripts/lib/**/*.ts'` | Yes |
| 7 | Dependency audit | `npm audit --omit=dev --audit-level=high` | Yes, at high or above |
| 8 | Licence check | Allow-list with the named exceptions (architecture section 11) | Yes |
| 9 | Build | `npm run build` | Yes |
| 10 | Migrations | `prisma migrate deploy` on an empty database; drift check | Yes |
| 11 | Integration, contract, security, acceptance, export, then the combined coverage gates | `npx vitest run tests/unit tests/integration tests/security tests/acceptance --coverage`; then, on a pull request, `npx tsx scripts/check-changed-coverage.ts --base "origin/${BASE_REF}"` | Yes |
| 11b | JS budget (NFR-009) | `npx next start` on the stage 9 build, then `npx tsx scripts/check-js-budget.ts` (section 10.1) | Yes |
| 12 | E2E | `npm run test:e2e` (Chromium, 3 widths, axe, canary scan; tests tagged `@one-width` run at 1366 px only, section 10.5) | Yes |
| 13 | Image | Docker build; run and check `/api/health` | Yes, on `master` |
| Nightly | Full browser matrix (the E2E sweep, section 10.9), Lighthouse on both profiles (section 10.2), 500-node timing, capacity and latency (section 8.2), CI feedback time (section 10.3) | Scheduled (`.github/workflows/nightly.yml`) | Reported. A Wi-Fi Lighthouse or timing failure raises a bug; a CI-time breach raises a `tech-debt` issue; a sweep failure is a Jira Bug named in the suite (10.9) |
| Pre-release | Load script on staging and the own-password line on the production host (section 8.2), restore rehearsal, manual Excel, one real mail send, Lighthouse Wi-Fi run on the release build | Manual | G8 evidence |

**The one check allowed to be red (the coordinator's decision of 2026-12-14, SQR-583-37; test strategy 0.51, moved here in 0.52).** While CLAUDE.md section 9 (4) is in force, the Nightly job `CI feedback time` (section 10.3, `scripts/check-ci-time.ts`) is the only check allowed to be red, on any pull request and on `master`, because it measures the CI-speed work that section 9 (4) froze until after G8, not the product; it is a **G8 known item** and excuses no other check, including the Nightly `Sweep, keyboard flows and browsers`.

**`/design-system` is absent from a production build (STORY-10.02 AC-7; G6 STD-05 of AQP-28; ruling on AQP-38, architecture v0.16).** Since AQP-38 every portal page asks who is signed in, so it is rendered per request, and the build writes no 404 record for `/design-system`. The proof therefore has two parts:
- Stage 9, `scripts/check-production-routes.ts`, fails if the route is prerendered with any status but 404, or if the build output has a shape it cannot read.
- Stage 12, `tests/e2e/production-routes.spec.ts`, is the proof. It asks the stage 9 build, served by `next start`, for the page as a signed-in Lead, and expects 404 with no design-system content. Signed out, the visitor is sent to the sign-in page.

Stage 12 runs inside the required job, so a failure blocks the merge. The gate reads `NODE_ENV`, which is `production` under `next start` and in the image, so staging is covered too. The image of STORY-10.04 runs the same `next build` of the same commit, and that story's review checks it does.

**Where the coverage gates sit (QLT-05).** Coverage runs twice from one Vitest configuration, and the stage order does not change. Stage 6 has no database, so it can only judge pure code. Stage 11 has the database, so it judges the whole package.

- **Stage 6** narrows `coverage.include` on the command line to `src/lib/**` and `scripts/lib/**`. Only unit tests count, so the 95 % gates cannot be met by engine lines a service happens to run. It fails fast, before the build.
- **Stage 11** runs the unit tests again with every other Vitest level, in one run and one coverage report, under the configuration's full `coverage.include`. So unit and integration lines count together for `src/server/**`. The changed-code check reads that report and moves here from stage 6.
- **Why one run, not a merge:** a single run gives one `lcov.info` with no reporter, artefact or merge step to maintain. The repeat of the unit tests costs about 13 seconds today (section 11 evidence).
- **What stays:** the job name `Stages 1 to 11`, which is the required check on `master`, and no new stage number. The story's AC-4 ("unit with coverage") and AC-8 hold as written. `quantity-cases-complete` stays a stage 6 unit test (section 5.6, control 4).
- `tests/acceptance` joins stage 11 because section 2 runs it on every PR and no stage named it.

**Vitest totals of record (v0.35; DL-150 (1) and (9)(d); DL-161 (1) and (7)(c)).** These are a reference for reading deltas, not a gate. Every ruling's counts are recomputed against the `master` push run that the pull request's merge ref takes.
- **`master` 2891457, push run 43053208506:** unit (stage 6) **2,922**, full Vitest (stage 11) **5,285**, E2E passed **778** (265 / 263 / 250), skipped **24**. That is b3403e3 plus #235 and #247: +8 unit and +48 full, 40 of which are #235's generated Engineer import cases (below). `master` 46f56d6 changed docs only since 2891457. DL-161 (7)(c) takes those four figures for 46f56d6 if its push run, 43132175656, reads the same.
- **PR #250 (AQP-237) at its fix head 57acbae, run 43056524392 (merge ref d928c6a, on 2891457):** unit **3,078**, full Vitest **5,441**, E2E **778**, skipped **24**. That is **+156 / +156 / +0 / +0**: round 1's 140, plus n_u 16 and n_s 0. The new tests are unit tests only, so they run in stage 6 and again in stage 11. DL-161 condition A adds k more to both unit and full Vitest (3 expected). The orchestrator posts the squash figure under DL-161 (7)(c): the merge-ref `master` push run + (156 + k) / (156 + k) / +0 / +0. `master` has since moved to 8ebe529, a Dependabot bump of `package.json` and the lockfile. Its push run is read for the update; it is not assumed to equal 2891457's.
- **Earlier record, `master` b3403e3, push run 43004280872:** unit (stage 6) **2,914**, full Vitest (stage 11) **5,237**.
- **With PR #235 (tech-debt #119) merged on b3403e3:** unit 2,914 (+0), full Vitest **5,277** (+40), as the plant runs on b3403e3 showed. The 40 are generated cases in `tests/security/engineer-import-rule.test.ts`: 20 for each new `blocked` repository file, `master-constraints` and `material-repository`.
- **What a new data-layer file adds, so a story can state its delta in advance.** A new repository file classed `blocked` adds 4 Engineer views × 2 import forms, plus 2 import forms × each Engineer page in the route manifest: 8 + 2 × 6 = **20** today. A new service file classed `blocked` adds **8** (pages are not checked against services). A new Engineer page in the manifest adds 2 per repository file. So AQP-142's planned `customer-repository.ts` and `customer-service.ts` add 28 to full Vitest, on top of its own tests (architecture v0.36 section 10, "Master-data storage").

**Time of the `audit.record` architecture test: a range with a host factor, not one figure (PRF-01 of AQP-237; DL-161 (5); v0.35).** The file is `tests/unit/audit-transaction-architecture.test.ts`. It builds one TypeScript program over the services in `beforeAll` (architecture section 6, "The two checks as built"). Vitest prints only the file time, which is the hook plus the cases. The program build is about 80 % of that, so the file time is an upper bound of the build. **Host factor:** the median, over the other files that took more than 1 s in the same stage of the same run, of their time against the same files in the reference `master` push run (reviewer-performance, AQP-237 round 2; the reference is 2891457, run 43053208506, which has no such test).

| Run (head) | Cases | Stage 6 / stage 11 file time | Host factor, stage 6 / 11 | Normalised to the reference host |
|---|---|---|---|---|
| 43027184210 (87465b6, round 1) | 29 | 5.2 / 4.1 s | 0.88 / 0.91 | 5.9 / 4.5 s |
| 43053441301 (merge 2c543cd, old test) | 29 | 4.4 / 3.4 s | 0.70 / 0.72 | 6.2 / 4.7 s |
| 43056524392 (fix head 57acbae, slow runner) | 45 | **10.5 / 10.6 s** | 1.13 / 1.07 | 9.3 / 9.9 s |
| 43056860151 (control B, same code, other host) | 45 | 7.7 s (stage 6 only) | 1.03 | 7.5 s |

- **The baseline is the range: 4.4 to 10.5 s observed in stage 6, or 4.5 to 9.9 s normalised.** A later G6 compares a new reading with this range and with its own run's host factor, never with one number. A reading inside the range is no finding.
- **Attribution (reviewer-performance's; I accept it):**
  - About half of the rise from 4.4 to 10.5 s is runner speed: the two hosts differ by about 1.6 times.
  - A residue of 1.2 to 1.5 times is not assigned to the diff. The build code is unchanged apart from a rename. The 41 fixtures and the 15-call check are about 2 % of the hook. A local A/B of the whole hook reads a median of 5.3 s before and 5.5 s after.
  - One schedule effect was seen on the fix head: the file ran last in stage 6 (it started 32 s in), where on the earlier heads it ran in the first wave. Its cause is not proved.
  - One run read twice in one job is not two samples.
- **AC-5's 10 s line is the program build (architecture section 6).** The developer reports when the stage 6 file time reads over 10 s, and the report gives the host factor. That reading is conservative, because the file time includes the cases. On the 10.5 s run the build was about 8 to 8.5 s (estimate), and the developer reported it (AQP-237 comment 11523).
- **PRF-03 trigger (DL-161 (4)).** If stage 6 reads over 8 s on **both** QA's G7 run and the first `master` push run after #250's squash, PRF-03 becomes a required item of #259: `types: ['node']` and a narrowed `lib` in `createServicesProgram`, with the plants run again. The orchestrator posts both readings on #259. Otherwise nothing changes.
- **Nothing here is a wall-clock limit in the test (DL-057).** The test keeps its 120 s hook limit and no per-test time.

Flaky test policy: quarantine with a ticket within a day; never delete to make a build pass. Retries are off in unit and integration tests. Playwright allows 1 retry and reports it. Canary and role-matrix tests are never quarantined, and neither is `tests/e2e/production-routes.spec.ts`, the only proof that `/design-system` is absent from a production build.

**An assertion removed or weakened in the scan or the security tests (the G12 review rule; master, AQP-57 G7, DL-114).** The quarantine gate (`tests/unit/canary-scan-gate.test.ts`) catches a test that is skipped, narrowed or dropped from the list. It cannot see an assertion taken out of a test that has several, or one made weaker. No static gate can, so this is a stated limit with a review rule, in the pattern of DL-107.
- **Scope:** `tests/e2e/canary-scan.spec.ts` (the scan spec), `tests/e2e/support/canary-scan.ts` (the scan helper), `tests/unit/canary-scan-gate.test.ts` (the scan gate test), every file under `tests/security/**`, and, since v0.34, two support files the security tests read their expectations from: `tests/support/spec-access.ts` (who may open each screen and call each route, written out from SPEC sections 3 and 9, which the role matrix compares the manifest with) and `tests/support/route-calls.ts` (the valid call for each implemented route, which the role matrix sends to every role). Dropping or narrowing an entry in either file weakens the role matrix as surely as an `expect` removed from it (QLT-13 of AQP-130, DL-144 (3) and DL-150 (6); reviewers treated them as in scope since DL-144). **Adding** a row for a new route or screen, as a story with a new route must, is not a weakening.
- **What counts as weakening:** removing an `expect`; widening a matcher (for example `toEqual` to `toContain`, an exact count to "at least"); lowering a count or a minimum the scan must see; dropping an entry from the forbidden list, a route from a recipe or a width from the scan; adding an exemption; or tagging any of these tests `@one-width`.
- **The rule.** A pull request that does any of this says so in its body, naming each assertion and the reason. At G6, reviewer-quality shows with a planted fault that the behaviour the assertion guarded still makes a test fail, and records the plant and the failing test in the review.
- **An unstated removal or weakening is a Major at G6.** A stated one without the planted-fault proof is not reviewed as complete.
- Moving an assertion to another test or file, unchanged, is not a weakening, but the body still says where it went, so reviewer-quality can check it.

**Tests do not depend on machine load (master's rule, DL-057, GitHub #24).**
- Heavy set-up warms up in its own `beforeAll` hook, with its own hook timeout, and never inside a test's time limit. Examples are the first ESLint run of the layer-rule tests and the creation of a scratch database.
- The hook timeout for the database levels is set once, in `vitest.config.ts` (`hookTimeout`), and not per file.
- A unit test carries no wall-clock limit. It counts the work instead (for example, the lookups made), and timing belongs to a performance check (section 8).
- Raising a per-test limit or quarantining the test is not the fix for a test that fails only under load.
- CI is the reference run. A timeout seen only on a loaded local machine is fixed under this rule and holds no gate.

### 10.1 JS budget check (NFR-009)

The PRD sets the budget and what it counts. This section says how the check counts it. The entry point is `scripts/check-js-budget.ts`, with its logic in `scripts/lib/js-budget.ts` so that stage 6 unit-tests it.

| Item | Rule |
|------|------|
| Routes | Every page route of the stage 9 build, served by `npx next start` on a free port. The list comes from the route manifest (STORY-01.02); until that exists, it comes from the build's app path list. A dynamic segment is filled with an id the script creates from invented data through `tests/support/builders`. Any other route that does not answer 200 fails the check: nothing is skipped silently. The not-found page is measured too. The script requests an unused path the same way as the other routes, expects status 404, and reports it as the row `not-found` against the default limit. Any other status fails that row |
| Sign-in | Each route is fetched as every role the route manifest allows on it, and the largest total counts. The CI users are created with `bootstrap-admin` and the user service from invented values set in the workflow. They are not secrets, because the database is thrown away after the run |
| What counts | The distinct URLs in the HTML's `<script src>` elements without a `nomodule` attribute, and in `<link rel="preload">` or `<link rel="modulepreload">` with `as="script"`. Each file is read from `.next/static`, not over HTTP, so the server's own compression does not matter. Each is compressed with Node's `zlib.gzipSync(buffer, { level: 9 })`, the same as the `gzip -9` of the AQP-28 review, and 1 KB is 1,000 bytes. Inline scripts (the RSC payload) and chunks requested after the first load do not count |
| Limit | 200,000 bytes per route. Per-route limits live in one table in `scripts/lib/js-budget.ts`. A raised limit names the product-manager decision (decision-log ID) and the Lighthouse run that met the targets. A lowered limit names the Lighthouse run that missed them |
| Output | One table row per route: file count, raw bytes, gzip bytes, limit and headroom, written to the job summary. The script exits 1 if any route is over its limit or cannot be measured |
| Calibration, once, when the check is added | Run the script against commit `6f66b97`, the build the AQP-28 review measured. It must report `/` at 184.6 KB and the not-found page at 135.1 KB, each within 1 KB. The developer records the result in the pull request. If either figure differs, the developer reports the difference and its cause to the solution-architect, who reports it to the product-manager before the check merges |
| Where | Step 11b of the required job, after stage 11, because sign-in needs the migrated database, and before stage 12. It blocks merge and should add under a minute |
| Tests | Unit tests: a `nomodule` script is excluded, a preload is counted, a duplicate counts once, plus the gzip sum and the limit table. Integration tests: a route over a lowered test limit fails, a route answering 500 fails, and the `not-found` row passes on 404 and fails on 200 |

**Expected headroom.** After the AQP-28 fix round adds `tailwind-merge`, `clsx` and `class-variance-authority` to the shell, `/` is expected near 194 KB (184.6 + 9.0 + 0.6; an estimate from a scratch bundle, see architecture section 11). The first key screen will probably need `next/dynamic` for its heavier parts, or a recorded decision for its route.

### 10.2 Lighthouse reference run (NFR-009)

| Item | Rule |
|------|------|
| Reference hardware | A GitHub-hosted `ubuntu-24.04` runner, standard size for a public repository (4 vCPU, 16 GB RAM). A run anywhere else is evidence only and is labelled with its `benchmarkIndex` |
| Browser | The Chromium that Playwright installs (1.65.0 on `master` 36b2f16, Chromium 158.0.0.0; 1.64.1 and Chromium 156 at the first baseline) (`npx playwright install chromium`), passed to Lighthouse as `chromePath`, so the browser changes only when Playwright is upgraded. Its version is recorded with each run |
| Tool | `@lhci/cli` 0.16.1, which runs Lighthouse 13.6.0, as an exact dev dependency (PR #455, DL-230; was 0.15.1 with Lighthouse 12.6.1). Configuration lives in `lighthouserc.cjs`. The settings in this table were checked in all 10 reports of run 44292597690 on Lighthouse 13 (architecture section 11). A Lighthouse major upgrade re-takes B0 |
| Server | `next start` on the CI production build, with the database migrated and invented data from `tests/support/builders`. Each screen is loaded signed in as the role it is for, through a `puppeteerScript` with `disableStorageReset` |
| Wi-Fi profile (pass/fail) | `formFactor: 'mobile'`, `screenEmulation: { mobile: true, width: 360, height: 800, deviceScaleFactor: 1.75, disabled: false }`, `throttlingMethod: 'simulate'`, `throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 4 }`, `onlyCategories: ['performance']`, `numberOfRuns: 5` |
| Assertions | `largest-contentful-paint` ≤ 2,000 ms and `total-blocking-time` ≤ 200 ms, each with `aggregationMethod: 'median'` (the median of the 5 runs). They apply to the five key screens as each comes into being: masters, assign, queue, workspace and cost view. Other routes, `/` included, are reported without assertions |
| Slow 4G profile (report only) | The same settings with `throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 }` and no assertions |
| `benchmarkIndex` | Each run's `environment.benchmarkIndex` goes into the summary with LCP and TBT. The baseline run records the median index as B0. A later run whose median index is more than 25 % away from B0 is marked "not comparable" and re-run. If that happens again, a new baseline is taken and noted in the summary |
| Results | Lighthouse reports are kept as a workflow artefact for 30 days (`upload.target: 'filesystem'`), and the summary table goes in the job summary. Nothing is uploaded to a public server |
| When | Nightly, on both profiles. On demand (`workflow_dispatch` on the branch) for the G6 of any story that builds or changes a key screen; its pull request links the run. Pre-release, at G8. Not in the required pull-request job, because of the CI time limit (10.3) |
| Pull-request trigger (AQP-169 A-2) | `nightly.yml` also has a `pull_request` trigger limited by `paths` to the files that define the run: `.github/workflows/nightly.yml`, `lighthouserc.cjs`, and the scripts and `scripts/lib` modules that the workflow calls. GitHub dispatches only workflows that are on the default branch, so this is how the baseline runs before STORY-10.10 merges. It stays after the merge, so any change to the measuring setup is measured on its own pull request. The trigger is `pull_request`, never `pull_request_target`. The token stays read-only and no secret is used, and a `concurrency` group cancels a superseded run. It is never a required check, so a red run reports and never blocks a merge |
| Results at the gates | At G6, reviewer-performance reads the on-demand run. A miss on the Wi-Fi profile is a finding against NFR-009. The product-manager then decides whether to lower that route's budget or record a decision. The targets change only by the delivery lead's decision (PRD NFR-009) |
| Baseline | The first reference run on the shell, `/`, which is what AQP-28 builds (`/design-system` is not in a production build). It decides RISK-020 and the review of the 200 KB budget. **First B0** (Lighthouse 12.6.1): 1993.5, run 41933808592 attempt 2. **Current B0** (Lighthouse 13.6.0, 2026-11-18): **2594.5**, run 44292597690 on `master` 36b2f16. That run measured `/` on Wi-Fi at LCP 191 ms and TBT 1 ms, and on Slow 4G at LCP 628 ms and TBT 0 ms. The delivery lead sets `LIGHTHOUSE_B0` (DL-087). The figures are in architecture section 11. The key screens are not yet in `KEY_SCREENS`, so their figures will be read from the run that adds them (#485) |

### 10.3 CI feedback time (NFR-009, PROPOSED)

The nightly workflow reads the GitHub API. It measures the duration of the required job, `Stages 1 to 11`, from start to finish, excluding queue wait. It uses first attempts of the last 20 pull-request runs and reports the p95 and the median. The target is a p95 of at most 10 minutes, with an early warning when the median passes 6 minutes. Both figures are PROPOSED, for Santhosh to confirm. A breach fails that nightly step with a message, and the orchestrator raises a `tech-debt` issue. A breach never blocks a merge. The nightly workflow has `contents: read` and `actions: read` only.

**The measure once jobs are split (AQP-208; ruling 2026-11-05, CR-46).** A run's duration is the time from the start of its first job to the end of the job named `Stages 1 to 11`, queue wait excluded. For a one-job run that is the same job, so runs from before and after AQP-208 are measured alike. Only runs whose `Stages 1 to 11` job succeeded count, and a re-run attempt is excluded.

**The line's wording from AQP-208 on (decided by master, DL-103; proposed by the solution-architect).** "Before AQP-199 merges" and "the shard step is due" both go stale once AQP-208 merges. The line states the fact and points to the current step, exactly: `p95 over 9 minutes (DL-095, DL-102): CI feedback is too slow; the next step is named in test strategy 10.5.` Section 10.5 keeps that step up to date. AQP-208 changes the text and its unit tests to match; the rest of the rule below is unchanged.

**The 9-minute line (DL-095; AQP-199 AC-7; ruling 2026-11-05, CR-42).** When the p95 is over 540 seconds, the step writes one line to the job summary, **whatever has been merged**: "p95 over 9 minutes (DL-095): before AQP-199 merges, stories that add E2E specs are held at G6; after it, the shard step of test strategy 10.5 is due." At exactly 540 seconds it writes nothing. The step does not try to detect a merge; master and the orchestrator know whether AQP-199 is in `master`. It fails nothing, and the 10-minute and 6-minute failures above are unchanged. **The step also reports which runs it used:** the count, and the start time and head commit of the oldest and the newest. A reader can then see whether a report covers only runs made after a given merge, such as AQP-199 AC-1.

**The window (v0.36, 2026-11-12; GitHub #328; DL-176).** This rule replaces "the last 20 pull-request runs" above. **Why.** The code read one API page of the newest 20 completed runs and then dropped the red ones (`ci-feedback-time.ts:224`, `:104-124`). On a day of plant and control PRs, that left 11 runs from one hour, and it counted green control runs as if they were story runs. A window is built as follows:

1. **Population: deliverable pull requests only.** A run counts only when it meets all three conditions:
   - it is a `pull_request` run of `ci.yml`;
   - its status is `completed`;
   - its head branch starts with `feat/`, `fix/`, `tech-debt/`, `docs/` or `dependabot/`. These are the naming rules of `CLAUDE.md` §7.3, plus the tech-debt branches in use and Dependabot's.

   Every other head is left out:
   - **Which heads.** `control/`, `ctl/`, `ci-control/`, `plant/`, the `chore/…-plants…` branches, and any prefix not on that list.
   - **Why.** These are throwaway PRs, closed unmerged. Some are red by design, and the green ones re-run a story head's code with a probe. Neither is the wait of a change that merges.
   - **Why an allow-list and not a deny-list.** A throwaway branch with a new prefix stays out by default. A new deliverable prefix comes in only by an edit here.
   - **Docs-only runs count.** CI has no `paths` filter, so a records PR waits for the full required check on the base's code. That wait is real NFR-009 feedback, and it reads the level of the suite on `master` itself.
2. **First attempts that succeeded.**
   - **Which runs qualify.** Only attempt 1 is read (`/attempts/1/jobs`). It qualifies when its `Stages 1 to 11` job concluded `success`.
   - **Skipped and replaced.** A first attempt that is red, cancelled (including by the concurrency group) or skipped is passed over, and an older run takes its place. It does not shrink the window.
   - **Re-run attempts never count**, not even when attempt 1 was cancelled. They are deliberate repeats of one commit, such as the medians of five.
   - **Cache misses.** A run with a cache `miss` or `fallback` is not replaced: a slow install is part of the feedback a person waits for. DL-128 (4) applies to medians of five, not to this window.
3. **Paging.**
   - **Order.** The runs API is read newest first, by creation time, 100 runs per page (`per_page=100&page=<n>`).
   - **When reading stops.** At the first of three limits:
     - 20 runs qualify;
     - a run was created more than **72 hours** before the reading;
     - **5 pages** have been read.
   - **API cost.** Jobs are fetched only for allow-listed runs, so a busy day costs about 30 to 60 calls. The worst case stays under the `GITHUB_TOKEN` hourly limit.
   - **Why 72 hours.** On a working day, 20 runs qualify within about six hours: 03:02Z to 08:28Z on 2026-11-12, item 12 of 10.5. Three days covers a weekend or a pause, and limits the window to about three days of merged code.
4. **The floor stays at 13.**
   - **Fewer than 13 runs.** If fewer than 13 qualify inside the limits, the report says that it is **not a reading**, with the count. It is not used for any CI-time decision (§10.5 item 9; RISK-023's fall-back).
   - **Why 13.** A median of 13 or more has a standard error under about 10 s at today's spread.
   - **Between 13 and 19 runs.** The report is a reading, and it states the count.
5. **Measure: unchanged.** A run lasts from the first job's start to the end of `Stages 1 to 11` in attempt 1. The median and the nearest-rank p95 are taken as above. The 6-, 9- and 10-minute lines do not change.
6. **What the report says.** It gives:
   - the count, and the oldest and newest run, as now;
   - the branch prefixes that were counted;
   - how many runs were passed over, and why: a throwaway branch, or red or cancelled;
   - which limit ended the window: 20 reached, 72 hours or 5 pages.

   A reader can then check the window without the API.

**Tests (the developer, #328 item 2; narrow route if only `scripts/` and `tests/` change).**
- **The window keeps its size.** A page of 20 runs with 9 red ones still gives 20 qualifying runs when older runs exist on page 2. A reviewer's control that reads one page only must turn this test red.
- **Excluded runs.**
  - A `control/` run and a `plant/` run are not counted, even when green.
  - An unlisted prefix is not counted.
  - A `docs/` run and a `dependabot/` run are counted.
- **Limits.**
  - A run created 72 hours and one second before the reading is not counted.
  - Reading stops after 5 pages.
  - With 12 qualifying runs, the report says "not a reading".
- **Attempts.** A cancelled attempt 1 followed by a green attempt 2 is not counted.

### 10.4 Who builds it, and by when

- **A new enabler story**, proposed as STORY-10.10 "NFR-009 guards: JS budget check and Lighthouse reference run", for the scrum-master to write (about 3 points, my estimate). It is carved out of STORY-10.09, which keeps NFR-010 to 012 and NFR-024. It covers sections 10.1 to 10.3, `@lhci/cli`, `lighthouserc.cjs`, `nightly.yml`, the calibration and the baseline.
- **Order:** it can start once 01.01 has given sign-in, and it uses the route manifest once 01.02 is merged. **It must be Done before 02.01 (AQP-113), the first of the five key screens, reaches G6.** It touches only `scripts/`, `.github/workflows/`, `lighthouserc.cjs` and tests, so it can run in a second stream beside 01.04 and 01.07.
- **The baseline** is taken at that story's G7 on `/`. That is the shell AQP-28 builds, measured on the reference hardware; AQP-28's own G7 has no reference run to use (master, DL-058).
- **Every key-screen story** (02.01 masters, 04.01 assign, 04.02 queue, the workspace stories of EPIC-05, 06.03 cost view) links an on-demand Wi-Fi run at its G6.

### 10.5 Stage 12 time (AQP-199, STORY-10.14; DL-095; RISK-023; ruling 2026-11-05; three shards, DL-116, ruling 2026-11-08; corrected for DL-117, 2026-11-09; trigger fired and two enablers, v0.27, 2026-11-09; three workers per shard and five shards, item 13, v0.48, 2026-12-08)

Stage 12 grew from about 1.5 to between 3.6 and 5.2 minutes in two days, and the median of the required job passed 6 minutes. **The approach is two changes inside the one required job.**

**1. Four workers in CI.** `workers` becomes 4 in CI and stays 2 on a developer's machine (`IN_CI ? 4 : 2`). The set-up project also warms each development-server route the specs use (`/`, `/queue`, `/design-system`) before the width projects start, so four workers do not compile the same page at once. A public repository's `ubuntu-latest` runner has 4 vCPU and 16 GB, which the developer confirms from the run log at T1. Four Chromium workers, two Next.js servers and PostgreSQL fit in that memory. CPU is the risk, and AQP-199 AC-5 is the control: if 4 workers give a flaky test, the developer tries 3 and reports. A timeout is never widened. **Superseded in CI by item 13 (v0.48, 2026-12-08): three workers per shard, five shards.**

**2. Tests that read no layout run at one width.** Such a test asserts only server behaviour (HTTP status, headers, cookies, redirects, throttle counts, message text) or the logic of a test helper, or a client rule whose result is the same at every width (for example, that no request is sent). It reads no size, position, viewport, breakpoint, focus order, touch input or responsive arrangement. "Focus order" means a sequence of Tab stops, which can change with the arrangement. A check that the code moved focus to one named element, such as the notice in `sign-in.spec.ts` AC-2, reads no layout, provided that element is the same at every width. It carries the Playwright tag `@one-width`. The `mobile` and `tablet` projects set `grepInvert: /@one-width/`, and `desktop` runs everything. Nothing is deleted or skipped: each test still runs once on every pull request.

| Spec | Ruling | Why |
|------|--------|-----|
| `production-routes.spec.ts` | Whole file at one width | HTTP 404 and a redirect |
| `axe-helper.spec.ts` | Whole file at one width | Tests the helper's wait for transitions; colours and timing do not change with width |
| `sign-in.spec.ts` | One width: "the form checks before it sends", AC-2, AC-3, AC-4, AC-5, AC-6, and AC-1's two landing tests. **Three widths:** "SCR-01 at this width (AC-8)" and AC-1's account-menu test | Messages, the lock-out count, the session, the cookie flags and the return address are server rules. The account menu and the AC-8 block read layout |
| `aqp-38-qa.spec.ts` | One width: "sessions and return addresses in the browser" (AC-4, AC-6). **Three widths:** the AC-8 keyboard and screen-reader block, and the locked and "could not be checked" states (they run axe, which is stated at every width) | Server rules, against keyboard order and axe per width |
| `scaffold-smoke`, `design-system`, `navigation`, `shell`, `shell-first-open`, `shell-lazy-load`, `button-pressed` | Three widths, no change | Breakpoints, the drawer against the side menu, focus, touch, sizes |
| `users-production.spec.ts` (AQP-65; ruling 2026-11-05) | Whole file at one width | HTTP 403 with the "no access" page, the API's fixed 403, and a redirect: all server rules |
| `users.spec.ts` (AQP-65; ruling 2026-11-05) | One width: "adds a person…", "refuses an e-mail that is already used…", "AC-3: a second Admin is refused…", "changes the name and the role…", "AC-4: the Admin cannot change their own role…", and both "own row cannot be…" tests. **Three widths:** "the list…" (scroll and axe), "AC-7: controls are at least 44 px…", "by keyboard: the dialog opens…", "refuses a wrong e-mail…" (the message under the field), "reset a password…" and "deactivate and activate…" (the dialogs) | Server rules and the disabled state with its name, against sizes, axe, the position of a message, and dialogs whose presentation changes with width |
| `aqp-65-qa.spec.ts` (QA, AQP-65 G7; ruling 2026-11-06, master 11045) | One width: the top-level test "[AQP-65 AC-1] edit with no change closes the dialog and sends no request". **Three widths:** "an off-screen failure notice is scrolled into view" (master's ruling) and every other test in the file | No PATCH is sent and the dialog is closed: a client rule with the same result at every width, as for "changes the name and the role…". The dialog's presentation is covered at three widths by `users.spec.ts`. Scrolling a notice into view depends on the viewport |
| `audit-production.spec.ts` (AQP-74; ruling 2026-11-06) | Whole file at one width | HTTP 403 and 401, the API's fixed 403, a redirect: server rules |
| `audit.spec.ts` (AQP-74; ruling 2026-11-06) | One width: the 405 test, the From-after-To message, whole days in IST, the empty kind with "Clear filters", the error with "Try again", and the broken answer. **Three widths:** both "Show more entries" tests, and every other test in the file | **Counting `[data-entry-id]:visible`** finds the table rows at 768 px and wider and the cards below that, so the test runs a different render path at each width. **Such a test stays at one width only when its subject is a rule the representation does not change:** a filter's result, a retry, an error state. The representations must also be covered at three widths by other tests; here "the list…", "a table from 768 px and cards below it…" and "filters by who and by event; the list, the cards and the total follow" do that. "Show more entries" is about how each representation adds and keeps entries, so it stays at three widths. The From-after-To test reads the message's text, `aria-invalid` and the request count, not where the message is |
| `canary-scan.spec.ts` (AQP-57 PRF-06; AQP-122; ruling 2026-11-08) | **Three widths, whole file, no tag.** Eight tests at b02955b (six when PRF-06 was raised) | **The open question was whether one width still sees every response once browser-fetched bodies are recorded. The answer is no, not as a guarantee.** The server gives the same answer at every width: no code in `src` branches on viewport or user agent (PRF-06). But the scan also records every response the browser itself fetches, and that set depends on client code at each width. Today `nav.tsx` uses `next/link`, which prefetches a link when it enters the viewport, so the desktop side menu prefetches routes that the phone's closed drawer does not. `app-shell.tsx` loads the drawer on first open, and #121 will load each masters tab panel and its data on first activation. Desktop probably sees a superset today, but nothing in the gate would notice the day a phone-only variant fetches something desktop does not. The browser recording is the net for calls the manifest recipes miss, so it is exactly the part that becomes width-dependent. The gain is small: about 16 runs and roughly 30 s of worker time, about 2 to 4 s of path at three shards (estimate from PRF-06 round 2). That does not buy a gap in the confidentiality gate. `canary-scan-gate.test.ts` keeps its three-width assertion. Revisit only if the scan exceeds 10 % of E2E worker time. The proposal would then keep the Engineer journey at three widths and move only tests that use `request` with no page (the AC-5 403s, the absent test-only route), under the review rule of section 10 |
| `process-master.spec.ts` (AQP-113 PRF-02; ruling 2026-11-08) | One width: "adds a rate, shows it in the list with the saved notice, and refuses a second one that differs only in letter case or reads as a column letter"; "changes the name and the default value; the saved notice names the new name; an edit that changes nothing closes without a request"; "filters by name ignoring letter case, says "No rate matches" with Clear filters, and Clear filters brings the list back and focuses the search". **Three widths:** every other test in the file (the list with scroll and axe, 44 px, the keyboard dialog, the empty form, both delete tests, both "deleted elsewhere" tests, the skeleton, "No rates yet", the error state) | Server rules (a name in any letter case, a column letter), message text and a client rule with the same result at every width (no request sent), as for the AQP-65 rulings. Each uses `[data-item-id]:visible`, but its subject is a result that the table and the cards do not change (one row for the name, the filter's result). The representations are covered at three widths by "the list…" and the 44 px test, which meets the AQP-74 condition. The search box is one component at every width (`master-search-box.tsx`), so the focus check names one element. The Edit dialog's presentation is covered at three widths by the "deleted elsewhere" Edit test, and the Add dialog's by the keyboard test |
| `materials.spec.ts` (AQP-122 PRF-03; ruling 2026-11-08) | One width: "an edit that changes nothing closes without a request" and "filters by Material in Drawing or Material Considered ignoring letter case, says "No material matches" with Clear filters, and Clear filters brings the list back and focuses the search". **Three widths:** every other test, including "state "Duplicate name"…" | The no-change edit is the AQP-65 client rule. The filter test is the same shape as the process-master filter test above; nobody proposed it, but it is ruled now so that the pin list changes once. "Duplicate name" stays because it runs axe on the error state, which is judged at every width. The representations are covered at three widths by "AC-1, AC-7: a tab bar…" and the 44 px test, and the Edit dialog's presentation by the keyboard Edit test |
| `account.spec.ts` (AQP-81 PRF-02; DL-191 F9; ruling 2026-11-12, read at c4517e6) | One width: "five wrong current passwords block the form for 15 minutes, and the person can still sign in" (AC-6). **Three widths:** the other three tests in the file: the change (it opens the account menu, whose presentation changes with width), "AC-2, AC-7: names every part of the rule…" (overflow, 44 px, axe, toggle), and "Set a new password" (the `aside` count, overflow, axe) | The block test asserts a throttle count, the message under Current password read by its id, the "Too many attempts." alert's text, and a sign-in that still works on its own key: server rules, as for `sign-in.spec.ts` AC-3. It reads no size, position, viewport, focus or axe, and it sends with Enter in the last field, so it presses no control whose place changes with width. The form is one component at every width (`change-password-form.tsx`); `account-screen.tsx` changes only the profile list's direction and gaps at `md:`, which this test does not read, so the message and the alert are the same elements at every width. The form's error state is judged at three widths by the AC-2/AC-7 test, which meets the AQP-74 condition. The blocked state's presentation is judged at no width at c4517e6, so the tag removes no layout check. Saving: about 16.8 s of test time and about 5 s of path (PRF-02, estimate). If the fix round changes this test, the ruling holds while it still reads no layout; a step that reads layout or runs axe returns it to three widths |
| `metadata.spec.ts` (AQP-308, STORY-10.03 AC-6; ruling 2026-11-18 on PR #492, read at be76c14, made after the change) | **Whole file at one width:** its three tests (every page signed in as the Admin with no sitemap or robots file; the 403 "no access" page; `/sign-in` signed out). The allow-list becomes thirteen files and 56 tests | Each test reads an HTTP status and the tags in the HTML that `page.request.get` returns from the built app; no page is rendered by the browser, and the sign-in uses the two API calls, not the form. No code in `src` branches on viewport or user agent (PRF-06 above), so the head is the same at every width. Unlike the canary scan, nothing is recorded from browser-fetched responses, so no width-dependent client fetch can hide. The story's Testing notes ask for "one width (no layout)". If a test of the file later loads a page in the browser, reads layout or runs axe, it returns to three widths |
| `customer-import-planner-guard.spec.ts` (AQP-583, STORY-14.02; SQR-583-06; the temporary row of 0.49 to 0.51; **removed in 0.52**, 2026-12-14) | **Removed.** The file no longer exists and is not on the allow-list, which is back to thirteen files and 56 tests | The planner story landed on PR #1106. c841d55f deleted the spec, `tests/support/planner-placeholder.ts` and `tests/unit/planner-placeholder-detection.test.ts`. 2015ac62 wired the real planner into the production composition, removed the 501 placeholder and took the entry out of `tests/unit/one-width-tag.test.ts`, which pins thirteen files and 56 tests again (read at d192681d). The spec went one commit before the placeholder, so it was never shown green on the PR as the 0.49 row asked. In its place, a read of `src/` at 2015ac62 and at d192681d finds neither `unplannedImport` nor `IMPORT_PLAN_NOT_BUILT`, which is what the guard checked. Its `retries: 0` went with it: no spec sets its own retries, and `retries: 1` holds for every test |

**Where these rulings are applied (2026-11-08).** The five new tests are tagged in **one test-only commit**, not in the three-shard story: its AC keeps the pins unchanged, and its measurement must not move with them. The commit changes three things together:
- the tags;
- `tests/unit/one-width-tag.test.ts`, which goes from 47 to 52 tests and from nine to eleven files, with the titles copied exactly;
- the header comments of both specs, so they point here (AQP-113 STD-10).

It goes in the next pull request that touches either spec after the three-shard story merges (AQP-123 expected; the scrum-master names it in that story's Dev Context). That PR's G6 path figure states that the commit is in it. The saving is about 2 to 3 s of path at three shards (estimate). It is taken because it costs nothing, not as an answer to CI time.

**Guard against silent loss.** `tests/unit/one-width-tag.test.ts` fails if `@one-width` appears in any file outside the thirteen named above (four from AQP-199, the two `users` specs of AQP-65, `aqp-65-qa.spec.ts` for its one ruled test, the two AQP-74 `audit` specs, `process-master.spec.ts` and `materials.spec.ts` from the ruling of 2026-11-08, `account.spec.ts` for its one ruled test from AQP-81, and `metadata.spec.ts` from AQP-308; never `canary-scan.spec.ts`), or if the tagged tests are not exactly the 56 it pins by title. Tagging a test in another file needs a ruling here first.

**How to read CI on PR #1106 (AQP-583): retired in 0.52.** The guard it described is gone (the removed row above), so #1106 is read like any other PR, under section 10's stage table and the rule on the Nightly `CI feedback time` job that follows it. The 0.49 to 0.51 rules are summarised in the change log (section 14), and their full text is at 4a2dfebc.

**Where the `account.spec.ts` ruling is applied (2026-11-12, DL-191 F9).** In AQP-81's fix round, only if this ruling is posted on AQP-81 before the developer's push; otherwise GitHub #346 carries it unchanged. One change, test-only:
- `{ tag: '@one-width' }` on that one test, nothing else in the file;
- `tests/unit/one-width-tag.test.ts` goes from eleven to twelve files and from 52 to 53 tests, with the title copied exactly: `account.spec.ts > the block (AC-6) > five wrong current passwords block the form for 15 minutes, and the person can still sign in`. The two Vitest titles that state the counts ("…except the eleven ruled…", "…exactly the 52 tests…") are renamed to the new counts. That is two renames, not lost tests: the Dev Record lists each old and new name, and the Vitest totals do not change;
- the header comment of `account.spec.ts` points here.
The E2E count is the "+13" of DL-191 (5): the mobile and tablet instances of this test are the two absent names. AQP-199's pull request lists the tests before and after by spec and project, from `npx playwright test --list`.

**Kept:** one job, still named `Stages 1 to 11`, so branch protection does not change. `retries` stays 1 and `forbidOnly` stays on. Section 10.3 measures the same job, unchanged.

**Rejected for now:** a job per width, and `--shard`. Each job repeats the install, build and database set-up (about 2 minutes, an estimate), which roughly doubles the runner minutes. It also needs care with the required check.

**Result of AQP-199 (PR #86, head 03ad852; developer, AQP-199 comment 11003; ruling 2026-11-05).**
- **Measured:** the required job went from 468 s to 411 s (6:51), down 12 %, and stage 12 from 313 s to 249 s, down 20 %, with 0 flaky tests. The runner has 4 vCPU and 16 GB.
- **Why the gain is small:** the time per test rose from 1.65 s at 2 workers to 2.80 s at 4, so throughput went from about 1.21 to 1.43 tests per second. One 4-vCPU runner is saturated.
- **Three workers:** not expected to beat four. The machine is CPU-bound, so throughput should land at or below 1.43 tests per second. Four stays, since it gave 0 flaky tests.
- **The p95 of 15:05:** it comes mostly from the apt stalls of section 10.6 (3 of 10 runs added 7 to 10 minutes), not from test time.

**Order from here:**
1. **AQP-199 merges as built.** The product-manager restates its targets.
2. **The DEF-015 fix (section 10.6, AQP-206, 2 points)** is next, because it removes the tail that sets the p95.
3. **Then the shard step, as its own story** (estimate 3 points). It comes after the DEF-015 fix so that its measurements are not distorted by stalls. Details:
   - Two shard jobs, each building for itself with no artefact passed between jobs, and each with 4 workers.
   - The shard count is one constant.
   - A fan-in job named `Stages 1 to 11`.
   - Section 10.3 measures from the first job's start to the fan-in job's end.

**Expected effect** (estimates, not measured):
- **Shards:** each pays about 2.5 minutes of set-up. Two shards bring the required path to about 4:40 today, and about 5:25 once AQP-65 adds its tests under the one-width ruling above. Runner minutes rise to about 1.7 times today's.
- **A third shard:** brings it back under 5:00, at about 2.2 times today's minutes. That is above AC-6's 2x guard, so it is the product-manager's call. **Corrected in v0.25** (see "Three shards" below): about 1.6 times raw and 1.9 times billed, from measured figures.
- **DEF-015 alone:** should bring the p95 down to about the slowest test-time runs, around 7 to 8 minutes.

**The shard step (AQP-208, STORY-10.15; ruling 2026-11-05, CR-44 to CR-46).**
- **Jobs and names.** The existing job is renamed `Stages 1 to 11b` and runs stages 1 to 11b as today. The shard jobs are one matrix job named `Stage 12: E2E (shard <i> of <N>)`. **There is no `needs` between the renamed job and the shards: they start together.** Each shard installs, builds with `next build`, migrates its own throwaway database, installs the browser and its system packages (section 10.6), and runs `npx playwright test --shard=<i>/<N>` with 4 workers. N is one constant, 2 to start. A final job **named `Stages 1 to 11`** has `needs` on the renamed job and every shard, runs with `if: always()`, and fails unless every needed job's result is `success`, so a failed, cancelled or skipped job fails it. The required check keeps its name, and the delivery lead changes no setting. Running the shards after the first job instead would put stages 1 to 11b and a shard in series, about 7:17 against today's 6:51 (product-owner's arithmetic), so they run alongside.
- **What runs where.** With `fullyParallel: true`, `--shard` divides the tests themselves, not the files. Project dependencies run in every shard that needs them, so the `setup` project runs **once per shard**, against that shard's own database. The union of the shards' lists of `mobile`, `tablet` and `desktop` tests equals the single-job list, with no test missing and none in two shards. `setup` is counted per shard and is outside that comparison.
- **If the pull request misses 6:00.** If the median required path of the head and its two re-runs is over 6:00 (AQP-208 AC-2), the developer sets N to 3 on the same pull request and measures the head again, plus two re-runs. The resource guard is then 2.5 times. If three shards also miss, the developer reports BLOCKED with the figures per job to the solution-architect, who reports to the product-manager. No test is dropped or moved to one width, and no timeout is widened.
- **The next step after this one** (named by the 9-minute line of section 10.3): three shards, pre-authorised by the product-manager (AQP-208 AC-1), as a one-line change of N. Beyond three shards the solution-architect proposes again. *Superseded on 2026-11-08 by "Three shards" below: N = 3 is taken now as its own story, and the next step after it is named there.*

**Three shards (the enabler story, presumed STORY-10.17, EPIC-10; DL-116; PRD v0.20 13.15; release plan v0.20 3.13; ruling 2026-11-08).**

*Why now.* The head `b02955b` of PR #120 ran 5:57, 6:17 and 5:05 on unchanged code. The margin to the 6:00 warning is therefore inside the spread between runs. Path also grows by about 33 s per story, because at two shards no slack is left (performance.md for AQP-122, PRF-02 and PRF-08). No NFR-009 limit is breached: the last 20 runs give a median of 5:13 and a p95 of 6:33. The runner cost is pre-authorised (AQP-208 AC-1). **Points: 2, confirmed.** AQP-208 built the constant, the matrix and the fan-in, so this story is the constant, two guard edits, the measure and the controls.

**1. The sharding rule.**
- **N = 3**, set in one place: `matrix.shard: [1, 2, 3]` in `ci.yml`, with nothing else in the job's `strategy` block but `fail-fast: false` (no `include`, `exclude` or `max-parallel`; DL-117). The command reads N from `strategy.job-total`, so nothing else changes. `fail-fast` stays off. Each shard still builds for itself, migrates its own throwaway database, runs stage 12a and uses 4 workers. The fan-in job keeps the name `Stages 1 to 11` and stays the only job with `needs`. The `ci.yml` comments that say "two" are updated. *(Superseded on `master`: four shards in item 12 (`[1, 2, 3, 4]`, AQP-276, `cce9ea47`), then five shards at three workers per shard in item 13 (`[1, 2, 3, 4, 5]`, AQP-575, `bfcb4089`).)*
- **How shards are assigned:** by Playwright's own `--shard=<i>/3`, unchanged. With `fullyParallel: true` it divides the listed `mobile`, `tablet` and `desktop` tests into three contiguous groups of near-equal count, in list order. `setup` runs in every shard as a dependency, against that shard's own database. In practice shard 1 is mostly `mobile`, shard 2 `tablet` and shard 3 `desktop`, which also holds the `@one-width` tests.
- **No custom split and no duration weighting** (#116, AQP-57 PRF-02): the gain is about 15 s (estimate), for a script someone would have to maintain. Shard 1 ran about 40 s longer at two shards, and the path target below takes that in. **Confirmed on PR #124 (AQP-227 PRF-02):** replaying five runs with every shard's test step set to the run's mean gains 17.5 s at best, about 10 to 12 s in practice, because `Stages 1 to 11b` caps it. A project-aware split is today's split. Revisit only if, after the set-up cut, the slowest shard ends more than 45 s after `Stages 1 to 11b` in a median of three. *Corrected in v0.30 (item 9): the split balances listed tests, not tests that run, and this revisit line is superseded by the shard excess over the mean, read on hit runs.*
- **Not in this story:** a shard change inside a feature PR. The earlier trigger proposed for DL-115 ruling 6 (a first attempt of 5:45 or more sets N = 3 in that PR) is met by this story and is withdrawn (DL-116: a CI change in a feature PR distorts its measures). Also out: any `@one-width` tag or pin change, any test dropped or moved to one width, and any timeout widened.

**2. The guards.**

| Guard | Change |
|-------|--------|
| `tests/unit/e2e-shards.test.ts` | **No existing assertion changes.** It reads N from the matrix, so it lists three shards and checks three things: the union of the width lists equals the whole list, none is in two shards, and `setup` is the same in each. **Add three assertions (AC-2; DL-117 (1); corrected in v0.26).** **The cause:** `playwright.config.ts` sets `fullyParallel: true`, read in this file (`one-width-tag.test.ts` is not touched). **The effect:** the shards' width-test counts differ by at most one (156 / 156 / 155 at the head of PR #124). A per-file split, made by switching `fullyParallel` off, gives 163 / 156 / 148 and fails it. A looser bound is acceptable only if it still fails that plant. If a later change, such as a serial group, makes the counts differ by more than one, the bound is not widened without a ruling here. **Ruling (v0.57, 2026-12-23, #1202 at `b78de50b`).** The premise "the groups differ by at most one test" is false for this suite, so the bound of one held only by chance. Playwright 1.65.0 keeps a test group whole and puts it in the shard where its first test falls (`filterForShard`). Multi-test groups are a `serial` or `default` describe (42 `mode: 'serial'` calls in 19 files), and the chunks of ceil(n / workers) tests that share `beforeAll` or `afterAll` outside a sequential describe (CI's 3 workers). #1202 added width tests elsewhere, which moved the 4/5 boundary onto the first test of the 3-test serial group `estimate-review.spec.ts:322-390` (desktop, unchanged by the branch), giving 678 / 678 / 678 / 680 / 676, reproduced from `--list` with `CI=1`. **The bound becomes 1 + 2 x (G - 1)**: each shard is its target, which differ by at most one, plus at most G - 1 spilled forward from its own end and less at most G - 1 spilled into it. **G is a named constant** (`MAX_GROUP_WIDTH_TESTS`), the width-test count in one project of the largest multi-test group today, computed by the developer from the specs at CI's worker count, with the group named in the comment. It is not parsed from source inside the test, because describe placement and the hook chunk size (which depends on workers) make that fragile. A later group larger than G can fail the guard: that is the signal to ask here, and G is raised only by a ruling here. **Kept:** the same PR shows once, from a local `--list` with `fullyParallel` switched off and not committed, that the per-file split at five shards fails the new bound, and writes those counts in the comment, as 163 / 156 / 148 was written. If it does not fail, the bound is not taken, and the case comes back here. The test's comment that the groups "differ by at most one test" is corrected. **This is not a weakening:** the old bound asserted something Playwright does not do. The new one is the exact worst case of Playwright's own rule for the groups the suite has, and it keeps the one purpose the bound had, failing a per-file split. The cause check (`fullyParallel: true`) and the 10 % backstop do not change. **Not chosen:** un-serialising the group (it changes what those tests prove, costs time, and only moves the trip to the next group); deriving G from the listing (`--list` does not show groups). **The backstop, as AC-2 asks:** each count is within 10 % of the mean over the shards. It catches a gross imbalance only, such as one large serial group. **It does not catch a per-file split on this suite:** 163 / 156 / 148 is 4.9 % from the mean and passes (the developer's measure, reproduced by reviewer-quality and by master). v0.25 said it did, which was wrong. It also counts listed tests, not executed ones: 157 / 157 / 141 passed at the head, because shard 3 holds 17 skipped tests. The test comments say what each assertion catches |
| `tests/unit/ci-workflow.test.ts`, the AC-1 test | From "two to start, three at most" to **exactly `[1, 2, 3]`**, **with the whole `strategy` block of the `e2e` job anchored** (DL-117 (2); added in v0.26): the test fails if `include`, `exclude` or `max-parallel` appears anywhere in that block. Without the anchor, `exclude: - shard: 3` ran two shards and `include: - shard: 4` added a fourth, with every guard test green (QLT-02). A silent return to two, or a silent fourth shard, then fails, and a fourth shard needs this section first. The assertions that no literal N appears in `--shard` or `SHARD_TOTAL` stay as they are *(Superseded on `master`: four shards in item 12 (`[1, 2, 3, 4]`, AQP-276, `cce9ea47`), then five shards at three workers per shard in item 13 (`[1, 2, 3, 4, 5]`, AQP-575, `bfcb4089`).)* |
| `tests/unit/ci-fan-in.test.ts` | **No change.** The matrix is one needed job: `needs.e2e.result` is `success` only when every shard succeeded, so the script still has two results. The proof at three shards is the live controls below |
| `scripts/lib/ci-feedback-time.ts` and its tests | **No change.** The measure takes the earliest job start of an attempt, whatever the number of jobs |
| `canary-scan-gate.test.ts`, `one-width-tag.test.ts` | Not touched. The scan stays in every shard's list at three widths |
| Branch protection | Read back with `gh api`, read-only: the required checks are exactly `Stages 1 to 11`. Shard job names change from "of 2" to "of 3", so a shard job required by name would hold every PR. Agents change no setting |

**Live controls** run on a throwaway pull request, closed unmerged, never as temporary commits on the story branch (DL-091, DL-105). They are the AQP-208 AC-4 controls with the fault placed in shard 3: a test that fails only in shard 3, and shard 3 cancelled while it runs. Each must turn the fan-in red, naming the job and the result.

**3. The measure.**
- **Span:** as in section 10.3. A run is timed from the start of the first job of the attempt to the end of `Stages 1 to 11` in that attempt, with queue wait excluded.
- **Samples: three full runs of the head commit.** That is attempt 1 of the push plus two "Re-run all jobs" attempts: master's "head plus two re-runs" (#116) and the AQP-208 method. "First-attempt runs" in PRD 13.15 item 6(b) is read this way, because one head cannot have three first attempts without extra commits. A "Re-run failed jobs" attempt is not a sample. The nightly of section 10.3 keeps counting first attempts only, over the same span.
- **Cache state:** stage 12a hit or miss is reported per shard. A run with a miss in any shard is reported and replaced by one more full re-run, at most twice. A miss is bounded by section 10.6, not by this story. **The same applies to the `node_modules` cache from AQP-243 on (DL-128 (4); v0.29):** a run whose summary or install steps show `miss` or `fallback` in any job is replaced by one more full re-run before it is read, for every reading against 5:30 (item 5's pull-request and fall-back readings, and DL-123 (d)'s first-attempt rule). See item 7.
- **Target: yes, the median of the three is at most 4:45, as the product-manager proposed.** Expected 4:05 to 4:30 (estimate): 6.5 to 7.4 minutes of test time over three shards, plus 1:45 of set-up and about 10 s of teardown. The first job, at 2:47 to 3:43, does not bind. The PR also gives the spread, the E2E instance count, each job's time and each job's queue wait.
- **Result (PR #124, AQP-227; added in v0.26).** Median **4:37** of 4:37, 4:26 and 4:39, so the target is met with 8 s to spare. The estimate described the average shard, and held (3:54 measured). The path is the **slowest** shard (mean 4:26 over five runs) plus about 7 s of start offset and fan-in. **Planning figures from here use the slowest shard, not the average.** `Stages 1 to 11b` took 2:47 to 4:08 (median 4:00 over five runs), so it no longer has the slack stated above. At N = 3 the path is steadier, not much shorter: a standard deviation of about 10 s against about 79 s at N = 2, over short windows. The base was too noisy to credit a 59 s saving (mean gain 46 s, AQP-227 PRF-05).
- **Base:** the same measure on the base commit at N = 2, using its `master` push run plus two full re-runs, or a first PR commit that changes nothing in the workflow. If a test-adding PR merges in between, both are measured again (the AQP-208 rule).
- **Flaky:** 0 flaky tests in five full runs of the head (the three samples plus two more), as Playwright reports them.
- **Balance:** the three new unit assertions of item 2 are pass or fail (`fullyParallel: true`, counts that differ by at most one, and the 10 % backstop). The time spread between shards is reported per shard and per project, and is not a pass line: the 4:45 median already prices an imbalance. A spread over 45 s with the median met is input to the next trigger. This changes PRD 13.15 item 6(d).
- **If the median misses 4:45:** the developer reports BLOCKED with the per-job figures to the solution-architect, who reports to the product-manager. No fourth shard is added in this story.

**4. The cost guard, with the 2.2 times estimate corrected.**
- **Correction.** The v0.18 figure of about 2.2 times assumed 2.5 minutes of set-up per shard and my 1.7 times for two shards. Measured set-up is 1:43 to 1:45 per shard. AQP-208 measured two shards at 1.36 times raw and 1.56 times billed against the one-job layout. reviewer-performance measured three shards at +15 % raw against two (14:05 to about 16:08) and +19 % billed (16 to 19 minutes; run 42506525720). **Three shards are therefore about 1.6 times raw and 1.9 times billed against the one-job figure (1.36 × 1.15; 1.56 × 1.19; estimate).** That is under the 2.5 times guard and under the original 2 times as well. The product-manager's "about 2.0" rested on my 1.7 and is replaced by these figures.
- **How the PR shows it.** The one-job layout no longer exists, so the guard is measured against the two-shard base. **The billed minutes of the head (median of the three) are at most 1.60 times the base's**, with raw minutes shown too. With AQP-208's measured 1.56 billed, that keeps three shards within 2.5 times the one-job figure (1.56 × 1.60 = 2.5). Expected about 1.19. The chain assumes the two-shard ratio has not grown since AQP-208. That is a conservative reading, since the fixed set-up becomes a smaller share as the tests grow.

**5. The next trigger, and what follows three shards.**
- **The trigger.** reviewer-performance applies it at each G6:
  - **Pull request:** a story's first-attempt path is 5:30 or more. The orchestrator re-runs the head twice (full re-runs), and if the median of the three is 5:30 or more, the next step is due. *Superseded in v0.30 (item 9, AC-5 of AQP-244): four full re-runs, and the median of five decides.*
  - **Nightly:** the median of the last 20 is over 5:30, read from the section 10.3 report. This is a reading rule; the nightly code does not change.
  - **When due:** the next step is its own EPIC-10 enabler story, through the DL-084 and DL-116 route, placed by the product-manager. No hold: 6:00 stays a warning (DL-102, DL-103).
- **Why 5:30.** Unchanged code varies by about 30 s, and at three shards a story that adds 45 E2E instances costs about 21 s (the product-manager's 0.47 s per instance). A line at 5:30 leaves about one standard deviation plus one story before 6:00, which is enough to build a 2-point enabler while one more story runs. DL-116's lesson is that a margin of 3 s is already inside the spread.
- **Headroom, corrected in v0.26 (AQP-227 PRF-01; DL-117).** v0.25 said that from about 4:15 the line was three to four such stories away. Measured, the median path is **4:37**, so the headroom to the 5:30 trigger (RISK-023) is **53 s**, or 46 s from the worst of five runs (4:44). That is **about two stories** of the size ahead, at about 21 s each (estimate). reviewer-performance's ledger, at 0.47 s of path per added instance (estimate): AQP-123 (02.04) lands at about 4:48 to 4:56, AQP-130 (02.05) at about 5:04 to 5:17, and AQP-142 (02.02) at about 5:32 to 5:59. **The trigger is therefore expected at or after AQP-142.** *Overtaken in v0.27: it fired at 7b1cf7f, before STORY-02.04 (AQP-123) merged; see item 6.* At half that slope the three stories end at about 5:03 to 5:17. One slow cache restore on a hit adds 40 to 47 s to a single run; the median of three absorbs it. AQP-123's G6 is measured against a fresh N = 3 base, not this 4:37 (DL-117 (8)).
- **What follows, in this order.**
  1. **Cut the set-up per shard.** The 1:45 is paid once on the path and N times in runner minutes. The story first times each set-up step from the job logs (install, build, roles and migrations, stage 12a), then cuts the largest; a cache of `node_modules` keyed on the lockfile is the first candidate (AQP-57). A 30 s cut takes 30 s off the path and 1:30 off runner time at three shards. Passing a build artefact between jobs stays rejected, because it puts the build in series. **Measured at N = 3 (PR #124, AQP-227 PRF-03):** `npm ci` plus `prisma generate` take 38 to 66 s in each of the four jobs, about a quarter of raw runner time. This is the only step that shortens `Stages 1 to 11b` and every shard at once. Halving the install is worth about 20 to 30 s of path and 1.5 to 2 runner minutes per run (estimate). The story first times `npm ci` against a restored `node_modules`. `npm ci` deletes `node_modules`, so a restore must replace the install step, not precede it. The same story adds to the job summary the slowest shard, its set-up and test split, and the gap to `Stages 1 to 11b` (PRF-04), so the trigger can be read without pulling the jobs by hand. It is Ready before AQP-142 starts (DL-117 (8)).
  2. **A fourth shard,** only if step 1 does not bring the median of three under 5:00 (*gate and cost limit restated in v0.30, item 9: a median of five on a `master` head and the next nightly median both over 5:00, and at most 1.30 times the base's minutes*). **Figures corrected in v0.26 (AQP-227 PRF-03; DL-117).** v0.25 estimated a shard of about 3:46 against a first job of 2:47 to 3:43, so a gain of 40 s at most. Measured at N = 3, `Stages 1 to 11b` takes 2:47 to 4:08 (median 4:00 over five runs) and ends within 7 to 36 s of the slowest shard in four of five, so it nearly binds already. The test step fits `f + W/N`, with `f` about 68 s per shard (the `setup` project, route warm-ups and the server, repeated in every shard) and `W` about 188 s of shared work: a mean of 162 s at N = 2 and 130 s at N = 3 (measured), about 115 s at N = 4 (estimate). **A fourth shard would save about 15 to 25 s of path, for about 22 % more runner time (3 to 4 runner minutes per run; estimate).** That is less than step 1 gives, at a higher cost. It needs a new guard figure here first, and the `ci-workflow` pin changes with it. **Beyond four shards, nothing:** `Stages 1 to 11b` binds, and the work moves to step 3.
  3. **The cost per test**, as standing practice reviewed at each G6 and not as a story. New specs plan the one-width split from the start, as in the rulings above. They make data through the API wherever the screen is not the subject.
- **Queue wait (the product-manager's question in 3.13).** At N = 3 a run holds four jobs at once (`Stages 1 to 11b` and three shards), then the fan-in. At N = 4 it would hold five. GitHub-hosted runners on the Free plan allow 20 concurrent jobs per account (documentation-based and not checked on this account, as for A-3), so about five runs can be under way before a job waits. Queue wait is excluded from the NFR-009 measure but is a real wait for the delivery lead. This PR records each job's queue wait. If a wait over 60 s appears in more than one of the five runs, the developer reports it. The cause of the 3,702 s run (42463553178) is not established.

**6. The trigger fired early (recorded in v0.27, 2026-11-09; AQP-1 comment 11259; DL-123 (d); PRD v0.21 13.16; release plan v0.21 3.14).**
- **The reading.** Head 7b1cf7f (PR #139, tech-debt #130, which added no E2E test), run 42733858791, three full attempts: **5:53, 4:53 and 6:14, median 5:53**, a spread of 81 s. That is over the 5:30 trigger, so the next step is due. Item 5 expected the trigger at or after AQP-142 (5:32 to 5:59). It fired before STORY-02.04 (AQP-123) and STORY-02.05 (AQP-130), the two stories the ledger placed ahead of AQP-142. Since the 4:37 base of PR #124, the E2E-adding merges were #120 (AQP-122, Material Master) and #135 (AQP-234 and AQP-235, with QA's 30 tests). No NFR-009 limit is breached, and 6:00 stays a warning.
- **What the run shows (read-only, `gh api …/attempts/<n>/jobs` and the job logs; the evidence for STORY-10.20 AC-1 to confirm, not to replace).**

| Attempt | Path | `Stages 1 to 11b` | Shard 1 | Shard 2 | Shard 3 | Shard 3 end after 11b | Shard 3 test step against the shard mean |
|---|---|---|---|---|---|---|---|
| 1 | 5:53 | 4:24 | 3:44 | 5:23 | 5:46 | 82 s | +45 s (232 s) |
| 2 | 4:53 | 3:44 | 3:39 | 3:38 | 4:48 | 64 s | +35 s (182 s) |
| 3 | 6:14 | 2:55 | 5:13 | 5:07 | 6:08 | 194 s | +29 s (234 s) |

  - **Host speed, outside the repository's control.** All sampled jobs ran the same image (`ubuntu-26.04`, version 20261101.186.1) with the same 1,242 packages. `npm ci` plus `prisma generate` still took 41 to 74 s, and `prisma generate` itself took 37 to 73 ms, in two clusters. Jobs in the fast cluster (37 to 46 ms) ran the same shard's tests 30 to 50 % faster than jobs in the slow cluster (69 to 73 ms): shard 1 128 against 196 s, shard 2 132 against 199 s, shard 3 182 against 232 to 234 s. Attempt 2 drew fast hosts for every shard, and that explains most of its 4:53.
  - **Shard imbalance, inside the repository's control.** Shard 3 (mostly `desktop`, which also holds the `@one-width` tests) ended last in all three attempts, 22 to 69 s after the next shard. Its test step was 29 to 45 s above the mean of the three shards in the same attempt. `Stages 1 to 11b` no longer caps the path at this head: shard 3 ended 64 to 194 s after it (median 82 s). That is over the 45 s line at which item 1 said a time-aware split would be revisited. On PR #124 the gain from balancing was 10 to 12 s, because the first job capped it. The same figure is now about 30 to 45 s (estimate from this run).
  - **Set-up before the first test step** (s, three attempts): `Stages 1 to 11b` 94, 86, 64; shard 1 89, 87, 113; shard 2 119, 82, 116; shard 3 111, 102, 128. Per-job medians: 86, 89, 116 and 111. The 1:45 per shard in item 5 is a mid value. Host speed moves one job's set-up by up to 37 s on the same commit.
- **RISK-023:** master re-scores it. The likelihood is no longer "expected at or after AQP-142". It has happened, and a single reading of three runs is partly a draw of hosts.

**7. STORY-10.19 (AQP-243): the set-up cut, confirmed (v0.27).**
- **Points: 3, confirmed.** The work covers the cache in two job definitions, the integrity fallback, the summary script with unit tests, two live controls, and the base and head measurements.
- **Mechanism (the architect's; the developer may propose a better one in AC-1 with figures).** Cache `node_modules` with `actions/cache/restore` and `actions/cache/save`, split so that the steps are explicit. **Key** (completed in v0.28, AQP-243 A-2): runner OS, architecture, `ImageOS`, Node version, the pinned npm version (`env.NPM_VERSION`) and `hashFiles('package-lock.json', 'package.json', '.npmrc')`. The npm version is in the key because npm 11.17 enforces the install-script allow-list, so a bump can change what `npm ci` builds; it costs one miss per bump. `package.json` and `.npmrc` are hashed because that allow-list (`allowScripts`, `strict-allow-scripts`) lives there and not in the lockfile: an approval or a revocation with no lockfile change must never restore a `node_modules` built under the old list. It costs a miss on the first run after any `package.json` edit. **No `restore-keys`**: only an exact match restores, so a changed lockfile is always a miss and installs exactly that lockfile (AC-3 (a) holds by construction, and the live control proves it). **On a miss:** `npm ci`, then save only if `npm ci` succeeded. Four jobs may race to save one key; a lost race is a warning in the log, never a failure. **On a hit:** no `npm ci`. An integrity check of at most 5 s, which the developer chooses and shows failing on the AC-3 (b) plant, must fail on a missing or truncated package. If it fails, the job deletes `node_modules` and runs `npm ci` with no save, and the summary marks the job as fallback. `prisma generate` still runs every time, because it writes to `src/generated`, outside `node_modules`. `setup-node`'s `cache: npm` stays in this story (*overtaken in v0.29: it is removed by a later story; see "AC-8 record", PRF-04*). Keys are immutable, so a corrupt entry falls back on every run until it is evicted or deleted. The summary makes that visible, and the orchestrator lists the key for the delivery lead (*corrected in v0.29: deleting a cache entry is irreversible, so it happens only on the delivery lead's explicit approval, DL-128 (5); raising N starts a new key without deleting anything*).
- **AC-2, confirmed with a definition.** "Install plus generate" means every step from the end of `Set up Node.js` to the start of the build: the restore, the integrity check, any `npm ci`, any save, and `prisma generate`. On a hit, its median in each of the four jobs is at most 50 % of that job's base median (per-job base medians from run 42733858791: 58, 46, 69 and 72 s). Expected about 10 to 20 s (estimate), about 25 % of base. That margin is wider than host noise, so the line stays per job.
- **AC-4, corrected.** "Set-up median at least 20 s lower **in each of the four jobs**" would pass or fail by host draw. A median of three per job moves by up to about 20 s on unchanged code (shard 2's set-up: 82 to 119 s). **Pass line:** the median set-up over the 12 job runs of the head (4 jobs times 3 runs) is at least 20 s lower than the same median over the base's 12, **and** every job's median is lower than its base median, by any amount. The path is reported, with the expected saving (20 to 30 s, estimate, unchanged) stated before the measure. A head path median more than 30 s above the base still goes to the architect.
- **AC-3 (c), confirmed (documentation-based).** GitHub scopes caches by ref. A run restores caches from its own ref, from the base branch of its pull request, and from the default branch. A `master` push run restores only caches written on `master`, and a cache written on `refs/pull/<n>/merge` is visible only to that pull request. A PR-written cache therefore cannot reach a `master` or release build. A fork's pull request is scoped the same way. The live controls do not need to prove this. The PR quotes the documentation page and its date.
- **AC-5, an addition for the scrum-master to place.** Each job writes one line to its own job summary: `nproc` and the CPU model from `/proc/cpuinfo`. The run summary does not have to collect it, because the API does not expose it. Without it, the host-speed cause in item 6 can only be inferred from `prisma generate` times. It needs no permission.
- **AC-5 mechanics.** The summary step runs in the fan-in job with `if: always()` and `actions: read` at job level only. The verdict step still decides the job's result. The script exits 0 on any API or data problem and prints "n/a". The fan-in job cannot read its own end, so "path" in the summary is up to the summary's own time, which runs a few seconds short. The summary says so.
- **AC-8, after the merge:** this section records the result and whether a fourth shard is still due (item 5 (2)).
- **AC-8 record, part 1: the G6 rulings (v0.29, 2026-11-10; DL-128 (7); PR #152 at c24fe22).** Written before the merge so that AQP-244 starts from them. Part 2 (the measured result on `master` and the fourth-shard question) follows the merge, before AQP-244's G6.
  - **The key's format number (STD-07 = QLT-05; accepted by master).** The key as built is `node-modules-v<N>-<runner OS>-<arch>-<ImageOS>-node<NODE_VERSION>-npm<NPM_VERSION>-<hash of package-lock.json, package.json, .npmrc>`, with N = 1 today. N is the format of the integrity record `node_modules/.ci-integrity`, which `scripts/ci/node-modules-integrity.sh record` writes inside the entry (a file count and one SHA-256 over the sorted list of every file and link with its size). **N is raised** (a) with any change to what `record` writes, or to how `check` compares, such that an entry written before the change would fail the new check (for example a new field, another hash, a changed listing rule or excluded path, or a renamed record file); (b) to start a new key when an entry is bad and is not deleted. **N is not raised** for a comment edit, or for a change that old records still pass (for example the 5 s limit). **If someone forgets,** it fails safe: every hit fails its check and falls back to a clean `npm ci` with no save, so the cost is time, never a stale install, and the summary shows `fallback` in every job. Each raise costs one miss per ref, which item 3's rule replaces before reading. N is written once in `ci.yml` (DL-128 (2), STD-05: one `env` entry; the resolved key string stays byte-identical) and the guard `ci-setup-cut.test.ts` pins it; a raise changes the pin in the same PR. Rejected: hashing the script into the key, which would miss after any edit, comments included.
  - **The AC-2 window (QLT-06): the definition changes to match what was measured; no pass line or code changes.** v0.27 said "every step from the end of `Set up Node.js` to the start of the build". That takes in `Use the pinned npm`, which the cut does not touch. The window is now named by its steps: in `verify` the `Stage 1: install, …` steps, and in each shard the `Shard: install, …` steps, that is the key, the restore, the check, the miss `npm ci`, the fallback `npm ci`, the save and `prisma generate` (`INSTALL_WINDOW_STEPS` in `scripts/lib/ci-run-summary.ts`). `Use the pinned npm` is left out **on both sides**: the base medians of item 7 (58, 46, 69 and 72 s, run 42733858791) were read from the base's one step `Stage 1: install (npm ci, prisma generate)`, which also left it out, so head and base are like for like. The result holds either way (head 10, 10, 11 and 10 s against 61, 75, 74 and 75 s). **Rule for later changes:** a new step inside the install window takes the `Stage 1: install, ` or `Shard: install, ` prefix and is added to `INSTALL_WINDOW_STEPS`, or the summary will not count it.
  - **`setup-node`'s `cache: npm` (PRF-04): removed, in a later story.** **Why:** on a hit nothing reads the npm cache, yet every job restores it: about 258 MiB per entry, 9 entries, about 2,310 MiB, 22 % of a repository cache already over its 10 GB, where least-recently-accessed entries are evicted first. Its key is the lockfile hash, so on a lockfile change it misses together with the `node_modules` key. It helps only on a miss caused by `package.json`, `.npmrc`, npm, Node, `ImageOS` or N, and on a fallback, and item 3 replaces those runs before reading. The v0.27 figure "about 4 s on a hit" is an estimate: `Set up Node.js` takes 3 to 5 s per job and the cache part cannot be timed apart from it. **Where:** its own small enabler story (1 point, estimate; GitHub tech-debt issue #156, placed by the product-manager through the DL-084 and DL-116 route), **after AQP-244 merges**. Not in AQP-244: its AC-3 compares head and base paths and its AC-1 attributes the spread, and a set-up change in the same PR would mix a second cause into both (the DL-116 lesson). Not in AQP-243: G6 scope, and the guard pins `cache: npm`. **The change:** drop `cache: npm` from `Set up Node.js` in both install jobs, and turn the `ci-setup-cut.test.ts` assertion that keeps it into one that forbids it, declared in the PR (G12). **Pass line:** over three full runs of the head and of the same-day base (12 job runs each), no job's median `Set up Node.js` time is higher than its base median, and no other step is slower by more than host noise (stated per job). The PR also gives the time of one miss `npm ci` without the npm cache, on a throwaway PR (DL-091, DL-105), for the record only: miss runs are not read against 5:30. **Exit:** if any job's `Set up Node.js` median rises, the line stays and the figures are recorded here.
  - **Miss and fallback runs (PRF-05; RISK-023 reading rule, DL-128 (4), effective 2026-11-10).** For the RISK-023 fall-back reading (median of three full runs on a `master` head at most 5:30) and for the DL-123 (d) first-attempt rule, a run whose summary or install steps show `miss` or `fallback` in any job is replaced by one more full re-run before it is read. A re-run of a miss run normally hits, because the miss run saved the entry once its `npm ci` and record succeeded. At most two replacements; if the third run still shows `miss` or `fallback`, the reading is reported with the states and the cause, and not counted. **Expected misses:** the first `master` run after AQP-243 merges (a PR's entry cannot reach `master`, and there are no `restore-keys`; that run read 5:23 as a miss, run 42761884488), the first run on any ref after a change to the lockfile, `package.json`, `.npmrc`, `NPM_VERSION`, `NODE_VERSION`, `ImageOS` or N, and any run after its entry was evicted. **A `fallback` in every job of two runs in a row** means a bad entry: the orchestrator lists its key for the delivery lead, or N is raised. **No `ci.yml` change follows from PRF-05:** the summary already shows each job's state, `restore-keys` stays out by AC-3 (a), and pre-warming `master` cannot help, because the first `master` run after a key change is the one that writes the entry. The PR-ref paths of PR #152 (median 4:53 of five) do not meet AQP-244 AC-3 for RISK-023's "falls to 3" rule; that rule reads AQP-244's own measurement or a nightly window (DL-128 (4)).

**8. STORY-10.20 (AQP-244): path variance, confirmed (v0.27).**
- **Points: 3, confirmed.** The attribution is read-only and is partly done in item 6. The likely cut (below) is a test-placement change, with its guards and five full runs. If the AC-4 exit is taken, the story is smaller.
- **AC-1, sharpened.** Besides what the AC lists, the PR gives each test's duration grouped by shard and project. **Source (corrected in v0.28):** `ci.yml` uploads no artifact and `playwright.config.ts` sets the reporters to `list` and `html`, so no JSON or blob report of a past run exists. For past runs the source is the `list` reporter's line per test in the raw job log (`gh api .../actions/jobs/<job_id>/logs`; each attempt's jobs have their own IDs and logs). That line carries the project in brackets, the file, line and title, and the test's duration; the shard comes from the job name. Three limits are stated in the PR: (1) a test's duration covers the test and its test-scoped hooks and fixtures, not worker start-up, the web server or worker-scoped fixtures, so the shard's test-step time times its four workers, minus the sum of its test durations, is reported as its own "not attributed" line; (2) with four workers, a shard's step time is not the sum of its tests, and the line has no worker index, so shards are compared by summed test time and by wall time; (3) logs are kept only for the repository's log-retention period, so they are read now. The developer confirms the format on one log before parsing the rest, and the throwaway-PR run of the base stays the fallback. Item 6 cannot say why shard 3's tests are slower: `desktop` per-test cost, the `@one-width` tests, or the tail of the list. It also splits the 76 s rise of the median since PR #124 (4:37 to 5:53) between tests added by #120 and #135 and host speed.
- **AC-2, the cut, named conditionally.** *Ruled in v0.30, item 9: the condition is not met on the hit runs, option (1) is withdrawn, and the cut is the own-width files listed in `desktop` only.* The ruling is still written here after AC-1. If AC-1 confirms that shard 3 carries 25 s or more above the shard mean in a median of the runs, **the cut is to even out the shards' time**. It is chosen from these, in this order:
  1. Move some whole `@one-width` files from `desktop` to `mobile` (the `grepInvert` and `grep` of the projects). By the section 10.5 definition, these tests read no layout, so the width that runs them does not matter. Each still runs once. The allow-list and `one-width-tag.test.ts` change with it, under the review rule of section 10.
  2. A time-aware assignment of tests to shards, rejected at PRF-02 only because the first job capped the gain. That is no longer true. The count-balance guard of item 2 (counts that differ by at most one) would then be replaced here by a time-balance guard before the build.
  3. A fourth shard, only through item 5 (2)'s gate.

  No test is dropped, skipped, retried or given a wider timeout (DL-057). If AC-1 shows that shard 3's excess is mostly host draw, the AC-4 exit applies.
- **AC-3, confirmed: median at most 5:00 and the slowest of five at most 5:30.** Arithmetic (estimate): from 5:53, the set-up cut gives 20 to 30 s and balancing gives 30 to 45 s, so a median of about 4:40 to 5:00. The slowest, a run where every shard draws a slow host (6:14 here), lands at about 5:00 to 5:25. Both are reachable without a fourth shard, but **only if the imbalance is the repository's**. The 5:30 slowest-run line is the part host speed can break. If it fails while the median passes and AC-1 shows host draw, that is the AC-4 exit for the slowest-run line alone, reported with the figures, not a failed story.
- **AC-5:** the reading rule is stated here after AC-1. On this run's figures, a median of three is decided mostly by how many fast hosts were drawn (attempt 2). The likely answer is a median of five, or a median of three read together with the host line of item 7. It is decided on AC-1's numbers, not now. *Decided in v0.30, item 9: the median of five full hit runs.*
- **AC-6, the cost guard restated against the current base.** The 2.5 times guard (AQP-208 AC-6) is against the one-job layout. Measured links: two shards 1.56 times billed against one job (AQP-208), and three shards 1.20 times billed against two (PR #124). Three shards are therefore about **1.87 times** the one-job figure. Against today's three-shard base, the guard is **billed minutes at most 1.30 times the same-day base** (2.5 / 1.87 = 1.34, rounded down), with raw minutes shown. Base figures from run 42733858791: raw 1,161, 952 and 1,165 job-seconds (median 19.4 minutes); billed 22, 18 and 23 minutes (median 22), counting each job rounded up to a whole minute (documentation-based). A fourth shard (about 22 % more raw time) fits inside 1.30. STORY-10.19's own AC-7 is stricter (not above base) and is unchanged. Runner minutes are not billed on a public repository (A-3). The guard is about resource discipline, not cost.

**9. STORY-10.20 (AQP-244): the stop-and-decide ruling and the reading rule (v0.30, 2026-11-10; developer's AC-1, AQP-244 comment 11338).** This replaces item 8's conditional AC-2 list and its AC-5 note.
- **What AC-1 found.**
  - **The largest cause of spread is host speed, in the shard test step, outside the repository.** On 7b1cf7f the same 235 tests in shard 3 ran 29 % slower on one attempt: 52 of the 81 s between 4:53 and 6:14. Most of the other 26 s was the install, which AQP-243 removed (set-up on a hit is 6 to 11 s). Queue wait was 2 to 3 s in every job.
  - **The path on unchanged code after AQP-243:** 8 hit runs, median 4:32, mean 4:37, standard deviation 26 s, range 4:03 to 5:09. The runs fall into two groups, five at 4:03 to 4:33 and three at 5:05 to 5:09. The pooled median fell 62 s from the no-cache era (5:34 over 10 runs), not the 20 to 30 s that item 5 estimated. So the 5:53 that fired the trigger read a true level of about 5:34, not only a draw.
  - **The imbalance is ours but small.** The count split balances *listed* tests (249 / 249 / 248), but 131 listed tests skip at run time. 108 of them come from two files that set their own widths and skip unless the project is `desktop`: `aqp-234-qa.spec.ts` and `masters-table-actions.spec.ts`. Shard 3's test step above the shard mean has a median of 28.7 s over 17 runs and 6 s over the 8 hit runs. The model gives 75 s of test work, about 19 s at four workers. An active test costs the same at every width (2.6 to 2.8 s).
  - **The 76 s rise since PR #124 is the added tests** (about 49 s from 279 added instances), not host speed: the tests common to both samples ran at 99.4 %.
- **The AC-2 condition is not met on the base the cut lands on.** It is read on the runs that share that base, the 8 hit runs, where the excess is 6 s, below 25 s; the model's 19 s is below it too. The 17-run figure of 28.7 s includes the no-cache era, whose install variance is gone. Item 8's ordered list therefore does not bind. **Its option (1) is withdrawn on the evidence:** moving `@one-width` tests from `desktop` to `mobile` or `tablet` makes the imbalance worse, at 104 to 126 s of test work against 75 s, because shard 3 keeps the whole `desktop` block and loses only cheap tests.
- **The cut (AC-2): the own-width files are listed in `desktop` only.**
  - **Mechanism.** `playwright.config.ts` gets one constant, `OWN_WIDTH_FILES`, naming the two files. `mobile` and `tablet` add it to their `testIgnore`, beside `**/auth.setup.ts`. `desktop` is unchanged. The `test.skip(testInfo.project.name !== 'desktop', …)` line in each file stays: it is the marker the guard reads, and it keeps the file at one project under any other configuration. *Sharpened in v0.32 (AQP-244 QLT-01, DL-137): the marker is a **file-level** skip, at the top level of the file and outside every `describe`. The guard accepts only that form, so a test added outside a `describe` cannot run in `desktop` alone while every guard stays green.*
  - **Not a width change.** Each of these tests runs once today, in `desktop`, at the widths it sets itself. After the cut it runs the same way. No test is dropped, skipped, retried, moved to another width or given a wider timeout (DL-057). The 108 entries leave the `mobile` and `tablet` lists, so the count split balances tests that run.
  - **Expected effect.** Summed test work per shard becomes 604 / 575 / 549 s, so max minus mean falls from 75 s to 28 s. That is about 12 s of path, in a range of 0 to 18 s (the upper bound uses the measured ratio of wall time to summed time, about 1.5). Runner minutes do not change. 12 s is below the standard error of a median of five (about 15 s), so time cannot show it; AC-3 (c) shows it by count instead.
  - **Why take a cut worth less than the noise.** It costs one constant and one guard, and uses public API only. It also fixes two guards that measure the wrong thing. Item 2's count-balance assertion counts listed tests, and every new own-width file would widen the gap between listed and run. Separately, a third file that skips by project name escapes the `@one-width` allow-list guard today, so it escapes the section 10 review rule.
  - **Guards, written first: red on a plant, then green.** In `tests/unit/e2e-shards.test.ts` or a sibling unit test:
    - (a) A source scan: every spec under `tests/e2e` that calls `test.skip` on `project.name` is in `OWN_WIDTH_FILES`, and every entry names such a file. A planted third file fails it.
    - (b) From `npx playwright test --list`, read as the union test already does: `mobile` and `tablet` list no test from those files, and `desktop` lists all of them.
    - (c) The union test (every test runs once) and item 2's count-balance assertions are unchanged, and they pass.
    
    A file is added to `OWN_WIDTH_FILES` only after a ruling here, as for the `@one-width` allow-list (section 10 review rule).
  - **Rejected:**
    - `PWTEST_SHARD_WEIGHTS=6:6:5`, because it is an internal variable (see the next point). Its weights would also compensate for the listing artefact that this cut removes, and they would need retuning whenever a spec is added.
    - A custom time-aware split (item 8 (2)). After this cut, 28 s of test work remains above the mean, about 7 s of path, which does not pay for a script plus a time guard.
    - A fourth shard now: its gate below is not met.
- **Internal Playwright variables are not acceptable** (architecture v0.34 section 8). CI and `playwright.config.ts` use documented Playwright options only. The `PWTEST_*` variables are Playwright's own test switches and carry no compatibility promise. The dependency is pinned exactly and Dependabot proposes bumps (1.65.0 is open as #149). Playwright ignores a removed or renamed variable without an error, so the gain would vanish on a bump that every check passes. The only exception route is TD-06's (architecture section 6, `forbidden()`): no public alternative, a ruling, a guard that fails when the behaviour changes, and a tech-debt issue. Here a public alternative exists.
- **AC-3: what the lines mean now.** The post-AQP-243 base already sits inside both lines (pooled median 4:32, slowest 5:09), so the lines can no longer show the cut. They stay as absolute ceilings that the head must not break, and as the reading behind RISK-023's fall to 3. **AC wording proposed for the product-owner** (I change no AC):
  - (a) **Head:** five full runs, each with `hit` in every job (DL-128 (4) replacements). The median is at most 5:00 and the slowest at most 5:30, as now.
  - (b) **Base:** five full runs on the same-day `master` head **after DEF-023 (AQP-268, PR #160) merges**, so that neither side carries DEF-023's retry on shard 3 (DL-132 (2)). The head-against-base difference is reported, not judged. The standard error of a difference between two medians of five is about 20 s, above the expected 12 s.
  - (c) **The cut's effect is shown by count and modelled time, not by wall time.** For each shard: the listed and active test counts, and the summed test seconds using AC-1's pooled medians, before and after the cut. Max minus mean must be at most 35 s of test work (the model gives 28 s).
  - (d) **A host-draw exit for the 5:00 line**, as AC-3 already has for the 5:30 line. If the head's median of five is over 5:00 but at most 5:15, and the same-day base's median of five is also over 5:00, that line takes the AC-4 exit, with the figures. Any other miss is reported BLOCKED to the architect. **Why:** three of the eight hit runs sit at 5:05 to 5:09, so even with a pooled median of 4:32, a median of five reads over 5:00 in 10 of the 56 five-run draws (18 %).
- **AC-4 is recorded and partly taken.** The largest cause, host speed in the test step, is outside the repository and no step removes it. That part takes the AC-4 exit, and the reading rule below is its answer. The part inside the repository is cut as above. The estimate stays at 3 points: the cut is small, but the ten measured runs and the guards remain.
- **AC-5: the reading rule** (effective once master records it).
  - **Is a median of three reliable against 5:30?** Against a false trigger at today's level, yes. At a standard deviation of 26 s and a pooled median of 4:32, 5:30 is about 2.2 standard deviations away, and none of the 56 triples from the 8 hit runs reads above 5:09. **Near a line, no.** A median of three has a standard error of about 19 to 30 s (standard deviation 26 to 42 s), so when the level is within about 30 s of a line, which hosts were drawn decides the reading. On 7b1cf7f one commit ran 4:53 to 6:14, and 29 % of triples read 5:00 or more against a median of 4:32. Both lines in use, 5:00 and 5:30, are within that reach of the level now, or will be as tests are added.
  - **The statistic is the median of five full runs of one commit, with `hit` in every job.** It applies to every single-commit reading against 5:00 or 5:30:
    - item 5's pull-request trigger: a first attempt of 5:30 or more starts it, with four full re-runs, not two;
    - DL-123 (d)'s first-attempt rule;
    - RISK-023's fall-back and fall-to-3 readings;
    - AQP-244 AC-3;
    - the fourth-shard gate below.
    
    Its standard error is about 15 to 24 s. "Full" means "Re-run all jobs". A `miss` or `fallback` run is replaced under DL-128 (4), with at most two replacements. Each reading posts the five paths, each run's slowest shard, and that shard's host line (the CPU model from AQP-243's job summary). The host line is posted for the record only; no run is excluded for its host.
  - **Not changed:** the nightly reading (the median of the last 20 first attempts, at least 13 runs, with a standard error under 10 s), the 6:00 warning, and the 9- and 10-minute lines of section 10.3.
  - **Cost:** two more full runs per reading, and only when a reading is due. Runner minutes are not billed on this public repository (A-3).
- **The RISK-023 trigger, as ruled.** The next CI-time step is due when (a) a median of five on a pull-request head or a `master` head is 5:30 or more, or (b) a nightly median is over 5:30. Master re-scores RISK-023 by the register's rules, reading "median of three" there as this median of five from now on. The fall to 6, read as 5:05 on run 42819300261 under the old rule, stands.
- **The fourth shard: gate and cost limit.** It is not due, because the post-AQP-243 level is 4:32. It becomes due only when, after AQP-244 merges, **both** of these hold, so that one draw of slow hosts cannot buy a lasting cost:
  - (a) a median of five full hit runs on a `master` head is over 5:00;
  - (b) the next nightly median, over at least 13 runs, is also over 5:00.
  
  It is then its own EPIC-10 enabler, by the DL-084 and DL-116 route, with the own-width cut already in place. Expected gain: about 35 to 50 s of path (modelled shard sums with the cut: 446 / 444 / 440 / 399 s). **Cost limit:** billed and raw runner minutes, each a median of five, at most **1.30 times** the same-day three-shard base. That keeps the 2.5 times one-job guard (1.87 × 1.30 = 2.43); the developer's estimate is +25 %. A run holds at most five jobs before the fan-in. The `ci-workflow` pin changes to exactly `[1, 2, 3, 4]` in the same PR. A fifth shard is not pre-ruled: item 5's "beyond four shards, nothing" rested on `Stages 1 to 11b` at 4:00, and its hit-era median is now 3:13, so the architect proposes again with figures if it is ever needed.
- **Corrections to earlier items.**
  - Item 1 says the count split gives near-equal groups. It balances listed tests, not tests that run: 131 listed tests skipped at run time at ce9c02c, and the own-width cut removes 108 of them.
  - Item 1's "revisit if the slowest shard ends more than 45 s after `Stages 1 to 11b`" is superseded. AQP-243 shortened that job, and the shards now end after it in nearly every run, so the gap no longer measures imbalance. The shard's excess over the shard mean, read on hit runs, does.
- **Order.**
  1. DEF-023 merges (PR #160).
  2. On `feat/AQP-244-ci-path-variance`, from that `master`: the guards, then the config change.
  3. The base's five runs on that `master` head, then the head's five.
  
  AQP-245 does not merge between the base and head runs (orchestrator). A test-adding merge in between restarts both (AC-3).
- **Result and the AC-3 (c) ruling (v0.31, 2026-11-10; PR #166 at 953b8ca, developer AQP-244 comment 11364).**
  - **Measured.** Each side has five full runs, hit in every job, with 0 flaky and 0 retries.
    - The base, `master` 322cd8e (run 42850365032), has a median of 4:41, a slowest run of 5:17 and an sd of 21 s.
    - The head (run 42852486467) has a median of 4:37, a slowest run of 4:52 and an sd of 16 s. Billed minutes are 0.95 times the base's.
    - Per shard, each figure the median of five runs, base then head:
      - Active tests went from 207 / 204 / 245 to 225 / 222 / 209.
      - Summed test seconds went from 671 / 673 / 597 to 598 / 562 / 588; max minus mean fell from 26 s to 16 s.
      - Test-step times went from 206 / 206 / 181 s to 180 / 172 / 185 s; max minus mean fell from 8 s to 6 s.
  - **Modelled.** The model re-run on today's 787-instance suite gives 20 s before the cut and 68 s after it (705 / 666 / 541). The cause is AQP-123's heavy tests, which landed in `mobile` and `tablet`.
  - **The measured reading governs AC-3 (c); the modelled figure is reported, not judged.** *Corrected in v0.32 (PRF-01, below): the model's premise was not refuted, its inputs were distorted by host draw, and no summed-seconds statistic carries a 35 s line.* The model was a stand-in for a split nobody had run yet. It assumes that a test's duration does not depend on its shard, its position in the list or the tests running beside it on four workers sharing 4 vCPU. The head's own step times refute it on this suite. For the model's 68 s to be real, shard 1's step would run about 17 s longer than the others. Measured, it is 180 s against 172 and 185 s. Even when the model is scaled to the head's faster hosts (× 0.91), it puts shard 3's summed work about 90 s below what was measured (495 s against 588 s). A model error of that size is above the 35 s line, so the model cannot judge a cut of this size.
  - **Limits of the measured reading, stated and accepted.** The head drew faster hosts (summed work 1,748 s against 1,941 s on the same tests), and a single shard's sum varies by 100 s or more between runs. The median of five per shard is what makes the reading usable. Both readings agree on one point: the cut's effect on wall time is below what this sample can resolve (path -4 s, as item 9 expected).
  - **The cut is kept.** The active-test counts now differ by at most 16, against 41 before (deterministic, from `--list` and the skip marks). The count guard of item 2 now balances tests that run. Guard (a) closes the blind spot of the section 10 review rule. Neither the path nor the step times show any harm. Dropping it would take AQP-244 to the AC-4 exit, keep a balancing guard that counts 108 tests that never run, and save nothing.
  - **For later cuts:** *superseded in v0.32 by "The balance reading after PRF-01" below.* A shard-balance change is judged on measured per-shard test-step times and summed test seconds, each the median of five, and never on modelled sums alone. A model may size an option before it is built; it carries an error of about 50 s of summed work (about 12 s of wall time). The fourth-shard estimate of 35 to 50 s above is a modelled figure and is read that way.
  - **AC-3 (c) wording, proposed for the product-owner:** "(c) The cut is shown by test count and measured time, not by the wall path: per shard, the listed and active test counts, the summed test seconds and the test-step time, each the median of the five runs, for the base and for the head. The largest shard's summed test seconds minus the shard mean is at most 35 s. The modelled sum from pooled per-test medians is reported, not judged (test strategy 10.5 item 9, v0.31)." PR #166 meets it (16 s; steps 180 / 172 / 185 s). *The 35 s line is withdrawn in v0.32 (below).*
- **The balance reading after PRF-01 (v0.32, 2026-11-10; DL-137; reviewer-performance PRF-01 and PRF-02, AQP-244 comment 11374, `docs/06-reviews/AQP-244/performance.md`).**
  - **The 35 s line does not stay as a reading line. It is withdrawn.** PRF-01 is right. A shard's summed test time has a standard deviation of 72 to 121 s per run, so a median of five has a standard error of about 40 to 70 s, above the line itself. The same ten head runs read 16 s on medians, 29 s on means, 46 s host-free and 68 s modelled. The base reads 26 s on medians and 62 s host-free. So the line passed before the cut and after it, and on a different statistic it fails both times. A line that cannot tell the two apart decides nothing.
  - **My v0.31 reason is corrected.** I wrote that the head's step times refuted the model's premise. PRF-01's fit says otherwise. It fits one host factor per job and one cost per test (30 jobs and 656 tests, ten observations each), and a test's cost does not depend on its shard to within a few percent. The 68 s came from host draw in the model's input: the base's shards 1 and 2 drew slower hosts. The measured 16 s was flattered the same way, because two of the head's shards drew factors of 0.92. Both statistics are dominated by hosts.
  - **What AQP-244 shows on balance, host-free (reviewer's estimate):** work above the mean fell from about 62 s to 46 s. That is about 4 s of path, below any measurable effect. **The cut is kept for its structural value** (PRF-02, DL-137): the listing now matches what runs, the count guard balances tests that run, and the review-rule blind spot is closed. **It is not credited with the path under 5:00.** AQP-243's cache and set-up cut, and the DEF-023 fix, did that: the base already met both ceilings.
  - **What a future balance reading uses.** Balance is reported, never a pass line of its own. A story is judged on the NFR-009 path (median of five, item 9) and its own deterministic guards. The report has three parts:
    - (1) **Counts, deterministic:** listed, skipped and active tests per shard, from the logs or from `--list` with the skip marks.
    - (2) **Wall time per shard:** the test-step time per shard and the number of runs in which each shard ends last, over five full hit runs. A median and a standard deviation are given for each step.
    - (3) **Work per shard, host-free:** PRF-01's fit, over at least five full runs per side, reported with the fit's residual. The raw median or mean of summed seconds is not used as the work figure, and neither is a model priced from pooled medians without host factors.
  - **When a balance change is worth a story.** Only when the host-free work of the heaviest shard is at least **80 s above the shard mean**. At four workers that is about 20 s of path, the standard error of a difference between two medians of five, so smaller gains cannot be shown. It must also be the shard that ends last in at least three of five runs. Today the figure is 46 s, so no further balance work is due. A proposal gives its expected gain from the host-free fit. Afterwards it is judged on the path ceilings and its counts, with the host-free before-and-after reported, not judged.
  - **AQP-244 is not re-measured and not held** (DL-137). Its AC-3 (c) was read under 11367 at G6. For the product-owner, AC-3 (c) is to become reported only: the listed and active counts, the test-step time per shard, and the host-free work per shard, before and after the cut, with no line. QA's G7 recomputes it on that basis. This applies from the next update of the AC and changes no result.

**10. AQP-130's own-width test in `treatments-focus.spec.ts` (v0.33, 2026-11-10; PR #195; orchestrator brief AQP-130 comment 11442; DL-137, DL-141, DL-144).**
- **What failed.** CI run 42951532964 on eb61fa0 (STD-15, titles only) failed in `Stages 1 to 11b` at `tests/unit/own-width-files.test.ts:80`. The scan found `treatments-focus.spec.ts` beside the two ruled files. The pull-request merge ref now holds AQP-244 (1d37902), which merged after #195's G6 runs. The code under test did not change; the guard is new to this PR's merge ref.
- **Which test it is (correcting the brief).** The skip at `treatments-focus.spec.ts:313` belongs to the test at line 312, *"(e) with the table forced wider than its region, a Tab from the last row's Rename lands on its Delete, which is not under the sticky column, and the page did not move sideways"*. That test sets its own viewport (1024 x 900) and runs once, in `desktop`. QLT-04's "latest read wins" test (line 214) has no skip and runs at all three widths, so it is not affected. The file's other tests run at three widths, except line 297, which skips below 768 px by the project's viewport (cards). That is a width gate, not the own-width marker.
- **Ruling: move the one test, unchanged, into `masters-table-actions.spec.ts`.** That file is already a ruled own-width file (item 9). Its subject is the same: the row actions of a masters table, with the table forced wider than its region, are not under the sticky column, at widths the test sets itself. Since STORY-02.05 it also covers the Treatment / Color tab at the eleven widths. The test then runs once, in `desktop`, as today. `mobile` and `tablet` stop listing it, so 2 skipped entries leave the list. `treatments-focus.spec.ts` no longer uses the marker, so the scan lists exactly the two ruled files again. No guard, pinned list or configuration changes.
- **Why this form, and not the others.**
  - **`PARTLY_DESKTOP_ONLY` (rejected).** It exempts the whole file from the scan, so a later own-width test added to `treatments-focus.spec.ts` would run in `desktop` alone with every guard green. That is the blind spot AQP-244 closed (QLT-01, DL-137). The list is for files whose desktop-only block is a width gate (`shell.spec.ts`: the side menu from 1024 px), not for a test that sets its own width. It would also keep 2 listed entries that never run, the artefact item 9 removed. And it edits `tests/unit/own-width-files.test.ts`, which is not on the AQP-130 branch. DL-144 (6)(c) forbids updating #195 from `master` until #216 merges.
  - **A new own-width file, added to `OWN_WIDTH_FILES` and `RULED_OWN_WIDTH_FILES` (rejected).** It is a correct form, but it is heavier: a new file, the config, the pinned list and its test titles. It also edits two files that the branch does not have. A ruled home for this subject already exists.
  - **`@one-width` (rejected).** Item 2 allows the tag only on a test that reads no layout. This test reads positions, the sticky column and a Tab stop.
  - **Gating on the project's viewport instead of its name (rejected).** The test would still set its own width, and only the spelling would change so that the scan no longer matches it. That is the evasion the guard exists to stop.
  - **Running it at the projects' own widths (rejected).** It would then run twice (768 and 1366, not 1024), which changes what G6 approved and adds work.
- **The developer's change (one test-only commit on `feat/AQP-130-treatment-color-list`; do not update from `master`, DL-144 (6)(c)).**
  1. `tests/e2e/support/treatments.ts`: move `actionsOf(page, name)` here from `treatments-focus.spec.ts`, verbatim, exported. Both files use it.
  2. `tests/e2e/treatments-focus.spec.ts`: delete the "(e)…" test (lines 312 to 333 at eb61fa0). Keep the describe block "the Actions column (ux-spec section 6.0, DL-122 condition B)" with its 768 px test. Import `actionsOf` from the support file. Drop the imports that become unused (`randomBytes`, `horizontalOverflow`). The header's "the table's own measures" stays, for the 768 px test.
  3. `tests/e2e/masters-table-actions.spec.ts`: after the `for (const screen of SCREENS)` loop, at the end of the file, add `test.describe('SCR-13 Treatment / Color: the Actions column (ux-spec section 6.0, DL-122 condition B)', …)`. It holds the moved test with its title and body unchanged, **including its `test.skip(testInfo.project.name !== 'desktop', …)` line**. Import `actionsOf`, `makeTreatment` and `openTreatments` from `./support/treatments`. Add one sentence to the header naming the test and STORY-02.05.
     - **Why the inline skip stays:** the branch's copy of this file still skips inside each describe block. The file-level hook arrives only with the update from `master`, so without the line a run on the branch alone would execute the test in all three projects. On the merge ref the line is redundant and harmless: guard (b) still finds the column-0 hook, and guard (a) reads the file as already listed.
     - **Why at the end of the file:** DL-144 (6)(d) relies on #195's hunks in this file lying in regions that `master` did not touch. `master`'s change is the hook above the loop, so a hunk at the end keeps that true. A hand-resolved conflict still goes back to master.
  4. **Nothing else changes:** `playwright.config.ts`, `own-width-files.test.ts`, `one-width-tag.test.ts` and `e2e-shards.test.ts`.
  5. **The PR body says where the test went** (section 10 rule: an assertion moved unchanged is not a weakening, but its new place is named).
- **Expected counts (deterministic).** The E2E **passed** total stays **778**, and every test runs once. The **(e)** test passes once, in `desktop`, under `masters-table-actions.spec.ts`. Only **skipped** entries fall: AQP-244's listing change, now in the merge ref, removes the two own-width files' `mobile` and `tablet` entries, and this move removes 2 more. Per-shard counts can move by an entry or two, because the count split shifts with the list (as DL-141 (4) allowed). They are reported, not judged. Vitest passed counts are 1f978b2's 2,894 and 5,111, plus the unit tests that 1d37902 added, read from its `master` push run against base run 42874256994. This commit adds no unit test.
- **CI time and shard balance.** No effect worth measuring. The test already ran in `desktop`, and 2 skipped entries cost nothing (an active test costs 2.6 to 2.8 s, item 9; a skipped one does no work). Balance is reported only (item 9, v0.32). No median of five is due for this commit, because what runs does not change (DL-137 reasoning). The RISK-023 reading of DL-144 (2) stands.
- **Review route.** **No review round.** Master reads the diff at G7 with the STD-15 commit, as DL-047 and DL-144 (3) set, and checks five things:
  - (a) the diff touches only the three files above;
  - (b) the moved test's title and body are identical to eb61fa0 (`git diff --color-moved` shows them as moved);
  - (c) `Stages 1 to 11b` is green, including `own-width-files.test.ts`, whose guard (d) proves from Playwright's own listing that the moved test is listed in `desktop` only;
  - (d) the passed totals match the counts above;
  - (e) the PR body names the move.
  
  If the diff reaches beyond those files or changes an assertion, it goes to reviewer-quality for a narrow re-review of the new diff only. QA's G7 report (DL-144 (5)) cites the test at its new place.
- **For later stories.** A test that sets its own width goes into a ruled own-width file whose subject fits: `masters-table-actions.spec.ts` for masters-table geometry. Where none fits, it goes into a new file ruled here under item 9. It never goes in as a per-test name skip in a three-width file. `PARTLY_DESKTOP_ONLY` stays for width-gated describe blocks only, and each entry is ruled here.
- **`PARTLY_DESKTOP_ONLY` files (DL-387 (3), master's ruling under item 9, 2026-11-25).** Two files are listed: `shell.spec.ts` and `tests/e2e/workspace-tree-width.spec.ts` (AQP-426, PR #721). In such a file, a desktop-only case skips with the canonical `testInfo.project.name !== 'desktop'`, and a phone-and-tablet case with `testInfo.project.name === 'desktop'`. **A skip on the configured width (`projectWidth(testInfo) < 1024`, or anything that reads `testInfo.project.use.viewport`) is not allowed**: it is the same condition, but `own-width-files.test.ts` matches only `project.name !== 'desktop'` and `!isDesktopProject(`, so the guard would not see it. Adding a file to `PARTLY_DESKTOP_ONLY` is a ruling here, with a comment in the guard naming the DL.

**11. The main job's slack, reported beside the path (v0.35, 2026-11-11; reviewer-performance's round-2 suggestion on AQP-237, `docs/06-reviews/AQP-237/performance.md`; DL-161 (5)).**
- **Definition.** Slack = the slowest `Stage 12: E2E (shard i of 3)` job's duration minus the `Stages 1 to 11b` job's duration, read from the jobs API. The jobs start together (no `needs`, item 1 of the shard step), so this is how long before the slowest shard the main job ends. Positive slack means a shard sets the path. Zero or less means the main job sets it.
- **Readings so far:**
  - **101 to 139 s on eight runs:** the five base attempts read at AQP-237 round 1, plus 87465b6 (+106 s), 2c543cd (+139 s) and `master` 2891457 (+123 s).
  - **+8 s on 43056524392** (57acbae). There, `Stages 1 to 11b` took 243 s on a slow runner (stages 4, 5, 6 and 11 all 1.2 to 1.6 times the other runs), while the shards drew fast hosts (209 to 251 s).
  - The path on that run, 4:22, is no gain from the PR.
- **Why it is reported.** The fourth-shard gate (item 9) and the RISK-023 trigger read the path, and both assume a shard sets it. Unit-heavy stories (AQP-237 added 156 Vitest tests and no E2E test) lengthen the main job, not the shards. When the slack reaches zero, a fourth shard buys nothing, so the day it happens should be seen before it does.
- **The rule.**
  - Every path figure posted for a G6, a G7 or a merge under DL-161 (7) gives the slack of the same run beside it.
  - Where a median of five is due (item 9), the five slacks are given with their median.
  - **It is reported, not a pass line.** One run's slack moves with host draw: the main job read 164 to 243 s on the runs above.
- **When it changes the next step.** If a median of five reads slack at 20 s or less (inside one standard deviation of the path, which item 9 measured at 16 to 26 s), the next CI-time proposal looks at the main job first, before a fourth shard: the stage 6 and stage 11 test files, and PRF-03-type program costs. RISK-023's trigger (5:30) is unchanged.

**12. The gate-(b) reading taken by hand, and the fourth shard applied (v0.36, 2026-11-12; DL-176 (4), DL-151 (3), DL-173 (4); GitHub #328; orchestrator brief AQP-1 11632).**
- **Why a reading by hand.** Nightly 43181928062 (6b1883f) counted only 11 runs, so it was a report, not a reading (DL-176). Until #328 merges, master ruled that a reading taken by hand under the window rule of section 10.3 counts as gate (b) of item 9.
- **How it was taken.**
  - **Source.** The Actions API through `gh api`, read-only. The runs list for `ci.yml` came from `event=pull_request&status=completed&per_page=100`, pages 1 to 3, and the jobs from each run's `/attempts/1/jobs`.
  - **Reading time.** 2026-11-12T08:50:00Z.
  - **Path.** Measured as in section 10.3: from the earliest `started_at` of any job in attempt 1 to the `completed_at` of `Stages 1 to 11`.
  - **Cross-checks.** The figures were checked against two paths already on record: 43170187169 reads 6:37, as in DL-173 (1), and 43157645758 reads 5:15, as in DL-167 (1).
  - **Cache.** In every job of all 20 runs, the `npm ci (cache miss)` and `(cache fallback)` steps were skipped, so every run is a hit.
- **The window.**
  - **Span.** 20 qualifying runs, from 03:02:35Z to 08:28:52Z on 2026-11-12.
  - **Passed over inside that span.** 11 allow-listed runs and 29 throwaway-branch runs:
    - of the 11 allow-listed runs, 4 were red, 6 were cancelled by the concurrency group, and 1 (43146266250) had attempt 1 cancelled before a green re-run;
    - of the 29 throwaway-branch runs, 24 were red and 5 green, by each run's latest result.
  - **Limit reached.** 20 runs, well inside 72 hours.

| # | Run | Created (UTC) | Head branch | Head | Path | Slowest shard | Slack (s, item 11) |
|---|-----|---------------|-------------|------|------|---------------|--------------------|
| 1 | 43183277581 | 08:28:52 | `docs/AQP-1-records-sprint1-j` | a11215b | 4:52 | 3 | 35 |
| 2 | 43181104468 | 08:12:52 | `docs/AQP-1-records-sprint1-j` | b0ac62a | 5:49 | 1 | 128 |
| 3 | 43179793942 | 08:03:00 | `fix/AQP-245-users-table-actions` | 6422ea4 | 4:24 | 3 | 11 |
| 4 | 43179008751 | 07:56:46 | `fix/AQP-274-saved-not-shown` | e6e1c14 | 5:23 | 1 | 69 |
| 5 | 43178048821 | 07:49:00 | `docs/AQP-1-records-sprint1-j` | 54d612f | 5:39 | 1 | 154 |
| 6 | 43176620135 | 07:37:21 | `docs/AQP-1-records-sprint1-j` | f61ce78 | 5:36 | 2 | 83 |
| 7 | 43175554097 | 07:28:48 | `docs/AQP-1-records-sprint1-j` | 17de043 | 5:50 | 1 | 121 |
| 8 | 43175448561 | 07:27:53 | `fix/AQP-245-users-table-actions` | 03e21f2 | 5:20 | 2 | 98 |
| 9 | 43173595283 | 07:12:52 | `fix/AQP-274-saved-not-shown` | 356e9d6 | 5:23 | 2 | 101 |
| 10 | 43170187169 | 06:43:53 | `feat/AQP-142-customers` | efcf768 | 6:37 | 2 | 132 |
| 11 | 43169604615 | 06:38:59 | `fix/AQP-245-users-table-actions` | d59e8ea | 4:42 | 1 | 78 |
| 12 | 43168169673 | 06:26:36 | `tech-debt/244-slow-read-tests` | ef36c28 | 5:35 | 3 | 116 |
| 13 | 43165419621 | 06:03:07 | `docs/AQP-1-records-sprint1-i` | 38e7c84 | 5:10 | 1 | 58 |
| 14 | 43164274656 | 05:52:38 | `docs/AQP-1-records-sprint1-i` | 740fac2 | 5:10 | 1 | 105 |
| 15 | 43157645758 | 04:52:51 | `feat/AQP-89-twelve-hour-session` | 12cadd9 | 5:15 | 2 | 103 |
| 16 | 43155701604 | 04:34:36 | `tech-debt/244-slow-read-tests` | 41e5fd4 | 5:38 | 2 | 117 |
| 17 | 43153303209 | 04:12:52 | `tech-debt/244-slow-read-tests` | 8829c53 | 5:11 | 3 | 83 |
| 18 | 43150655651 | 03:48:40 | `feat/AQP-89-twelve-hour-session` | cbbb61b | 4:37 | 3 | 36 |
| 19 | 43147801239 | 03:22:46 | `feat/AQP-237-audit-record-tx-checks` | 26eca57 | 5:12 | 1 | 80 |
| 20 | 43145482012 | 03:02:35 | `feat/AQP-237-audit-record-tx-checks` | 0af7efe | 5:01 | 3 | 126 |

- **Reading: n = 20, median 5:18, p95 5:50, mean 5:19.**
  - **Median.** The exact median is 5:17.5, the mean of 5:15 and 5:20; it is rounded here to 5:18.
  - **Spread.** The range is 4:24 to 6:37. With a standard deviation of about 30 s, the median's standard error is about 8 s, so 5:18 is about two standard errors over 5:00.
- **Sensitivity, so the rule's choices do not decide the result.** Every variant also reads over 5:00:
  - without `docs/` runs: median 5:16 (p95 6:37, 01:35Z to 08:03Z);
  - with every branch, throwaway runs included, but paged: median 5:29;
  - limited to 24 hours: the same 20 runs as the reading.
- **Gate (b) is met.**
  - **Gate (a)** has been met since DL-151: a median of five of 5:34 on `master` b3403e3.
  - **Gate (b).** This window's median, 5:18 over at least 13 runs, is over 5:00.
  - **Result.** Both halves of item 9's fourth-shard gate hold, **so the fourth-shard step is due.** RISK-023 stays at 8 (DL-151 (5)).
  - **AQP-142.** Its median of five on H1 (DL-173 (2)) is a separate trigger-(a) reading. It neither adds to this decision nor holds it.
- **Item 11 points to the shards, not the main job.** The window's slack has a median of 99.5 s (range 11 to 154 s), far above the 20 s at which the main job would be looked at first. A shard sets the path, so a fourth shard shortens it.
- **Expected effect, from these 20 runs (estimates, not measured).**
  - **Measured at N = 3 in this window.**
    - The shard test step has a median of 225.5 s (146 to 299 s).
    - The rest of a shard (set-up on a hit, build, migrations, stage 12a) has a median of 54 s.
    - The slowest shard has a median of 308 s, and the path is about the slowest shard plus 10 s.
    - `Stages 1 to 11b` has a median of 216 s.
  - **Modelled for N = 4.** With item 5's `f + W/N` (`f` about 68 s), `W` is about 472 s. At N = 4 the test step is about 186 s, about 39 s less per shard.
  - **Result.** The path should fall by about **30 to 45 s**, to about **4:35 to 4:50**, in line with item 9's modelled 35 to 50 s.
  - **Main job.** `Stages 1 to 11b`, at about 216 s, stays under the new slowest shard (about 270 s). Slack falls to about 50 to 60 s, so a shard still sets the path.
  - **Runner time.** Raw runner time rises by about 11 %. Billed minutes rise by about 5 to 25 %, depending on rounding up to whole minutes per job.
- **The fourth-shard rule, applied.** These are the contents of the EPIC-10 enabler. The product-manager places it with the scrum-master through the DL-084 and DL-116 route, and master recommends that it merges before the next E2E-adding story after AQP-142 (DL-173 (4)). **Points: 2** (estimate; the same shape as STORY-10.17).
  1. **The sharding rule.**
     - **The matrix.** `ci.yml` sets `matrix.shard: [1, 2, 3, 4]`. The `strategy` block holds nothing else but `fail-fast: false`: no `include`, `exclude` or `max-parallel`. *(Superseded on `master` by item 13: `[1, 2, 3, 4, 5]` at three workers per shard since AQP-575, `bfcb4089`.)*
     - **Unchanged.** The command still reads N from `strategy.job-total`. The fan-in keeps the name `Stages 1 to 11` and stays the only job with `needs`. Each shard still builds for itself, migrates its own throwaway database, runs stage 12a and uses 4 workers. Comments that say "three" are updated. *(Item 13: three workers per shard since `bfcb4089`.)*
     - **Not in this story.** No `PWTEST_*` variable and no custom or weighted split. No test is dropped, moved to one width, retried or given a wider timeout (DL-057). The `@one-width` allow-list, `OWN_WIDTH_FILES` and `PARTLY_DESKTOP_ONLY` are not edited.
  2. **Guards.**
     - **The `ci-workflow` pin.** `tests/unit/ci-workflow.test.ts` pins exactly `[1, 2, 3, 4]`, with the whole `strategy` block anchored as before. A silent return to three, or a silent fifth shard, fails it. *(Item 13: the pin is `[1, 2, 3, 4, 5]` since `bfcb4089`; `ci-workflow-shards.test.ts` anchors the same list, and `one-width-tag.test.ts` pins `CI_WORKERS = 3`.)*
     - **The shard-balance guard.** `tests/unit/e2e-shards.test.ts` reads N from the matrix, and none of its assertions changes. At four shards it shows four things:
       - the union of the shards equals the whole list;
       - no test is in two shards;
       - `setup` is the same in every shard;
       - `fullyParallel: true` holds, and the width-test counts differ by at most one, with the 10 % backstop.
     - **Unchanged.** `ci-fan-in.test.ts` and `own-width-files.test.ts` do not change. `ci-feedback-time.ts` measures any number of jobs, and #328 changes only its window.
     - **Branch protection.** It is read back with `gh api`, read-only. The required checks must be exactly `Stages 1 to 11`, because the shard jobs' names change from "of 3" to "of 4".
  3. **Live controls.** These run on a throwaway PR closed unmerged, on a `control/` branch so that section 10.3's window leaves them out. There are two controls, with the fault in shard 4:
     - a test that fails only in shard 4;
     - shard 4 cancelled while it runs.

     Each must turn the fan-in red, naming the job and the result.
  4. **The measure (the new guard figure).**
     - **Runs.** Five full hit runs of the head and five of a same-day `master` base at three shards, with DL-128 (4) replacements. No test-adding merge may land between the two sets; if one does, both are run again.
     - **Pass lines.** The head's **median of five is at most 5:00, and its slowest run at most 5:30.** These are AQP-244 AC-3 (a)'s ceilings, which the step exists to restore.
     - **Host-draw exit.** If the head's median is over 5:00 but at most 5:15, and the base's median of five is at least 20 s slower, the line takes the exit with the figures. 20 s is about the standard error of a difference between two medians of five. Any other miss is reported BLOCKED to the solution-architect, who reports to the product-manager.
     - **Reported, not judged.** The PR also gives:
       - the head-minus-base difference (expected 30 to 45 s);
       - for each shard, the listed and active counts and the test-step time;
       - the five slacks and their median (item 11);
       - each job's queue wait (five jobs before the fan-in);
       - each run's slowest shard and that shard's host line.
     - **Flaky tests.** None in the head's five runs.
  5. **The cost limit (item 9).** Billed and raw runner minutes, each a median of five, must be at most **1.30 times** the same-day three-shard base. Expected about 1.05 to 1.25 billed and about 1.11 raw.
  6. **Order and route.**
     - **Its own story,** never inside a feature PR (DL-116).
     - **Narrow review route.** reviewer-performance and reviewer-standards, because it changes only `.github/workflows/ci.yml`, `tests/unit/ci-workflow.test.ts` and comments.
     - **Afterwards.** RISK-023 falls to 4 under DL-151 (5): when a median of five on a `master` head reads 5:00 or less, or a nightly window of at least 13 runs, built by section 10.3's rule, reads a median of 5:00 or less.
- **What does not change.** The 5:30 trigger, the 6:00 warning, the 9- and 10-minute lines, the item 9 statistic, and "a fifth shard is not pre-ruled". *(v0.48: item 13 rules the fifth shard, with three workers per shard, on the delivery lead's (b) on DL-665.)*
- **Condition A of DL-185, for AQP-276's ten-run measure (v0.37, 2026-11-12; PRF-01 and PRF-02 of `docs/06-reviews/AQP-276/performance.md`; orchestrator brief AQP-276 11675).** This is written before the measure, so that no reading is chosen by its outcome (the DL-165 pattern). **No pass line moves.** The 5:00 median, the 5:30 slowest run, the 5:15 exit, the 20 s and the 1.30 times stay as in (4) and (5) above.
  - **(a) The suite the ten runs measure (deterministic).**
    - **AQP-142 adds 56 E2E instances, not 53.** H1's run of record reads 876 passed and 24 skipped, against 820 and 24 on 3f22672 (DL-184 (4)). The new instances are `customers.spec.ts` (9), `customers-focus.spec.ts` (4) and `canary-scan.spec.ts` (2) at three widths, plus 11 desktop cases in `masters-table-actions.spec.ts`. The 53 of DL-172 was efcf768 against an older base.
    - **Base set** (`master` after AQP-142, N = 3): **900 + Q + R listed, 876 + Q + R passed, 24 skipped.** When Q + R = 0, the shards list 300 / 300 / 300.
    - **Head set** (H_m, N = 4): **903 + Q + R listed, 879 + Q + R passed, 24 skipped.** When Q + R = 0, the shards list 226 / 226 / 226 / 225. The 3 extra entries are `setup`, which runs once per shard for each project (DL-185 (1)). Both sets hold **891 + Q + R real tests**.
    - **Q** is the E2E delta of AQP-142's G7 (a QA test file, DL-184 (8)(h)), named in #297's merge record. **R** is 2 if #334 (AQP-275: two desktop instances in `masters-table-actions.spec.ts`) merges before the window, and 0 if it merges after both sets (DL-185 (4)).
    - **How the counts are read.** For each set, the listed and active counts per shard are read with `npx playwright test --list --shard=<i>/<N>` on the commit, and from the logs (PRF-01's AC-7 addition). If the two sets' real-test totals differ, a test-adding merge landed between them, and both sets are run again (AC-4).
  - **(b) Expected figures (estimates, not measured).** These are for whoever reads AC-4. They are not pass lines.

| Set | Expected median of five | Expected slowest of five | Basis |
|---|---|---|---|
| Base: `master` after AQP-142, N = 3 | **5:40 to 6:00** (about 5:50) | about 6:00 to 6:30 | **Model:** the window's 5:18, plus 3 to 5 s for `master`'s +12 since 6b1883f, plus 19 to 28 s for AQP-142 (DL-173 (1)) = 5:40 to 5:51. **Measured on the same tests at N = 3:** H1's median of five was 5:57, slowest 6:30 (DL-184 (5)). 3f22672's push run read 5:40 (one run, 820 instances) |
| Head: H_m, N = 4 | **4:50 to 5:15** (about 5:00 to 5:05) | about 5:10 to 5:45 | **Model:** the expected effect above (4:35 to 4:50), plus 14 to 21 s for AQP-142 at four shards (three quarters of its N = 3 share), plus 3 to 5 s = 4:52 to 5:16. reviewer-performance's working range is 4:49 to 5:11 (PRF-01). **Cross-check:** the shared work `W` grows from about 472 s to about 540 to 570 s, so a shard's test step at N = 4 is about `W`/12 = 45 to 47 s shorter than at N = 3. The path gains about 35 to 50 s |
| Base minus head | **35 to 50 s** | | Item 12's 30 to 45 s was on the smaller suite. The gain grows with `W` |

  - **How to read it.**
    - The head's median is about as likely to read just over 5:00 as just under it.
    - A head of 5:00 to 5:15 with a gain of 35 to 50 s is the expected case: the fourth shard worked and the suite grew.
    - If the day's hosts are as slow as H1's (base 5:57 or more) and the gain is at its low end, the head can reach about 5:25. That is over 5:15, so it is BLOCKED under AC-4.
    - The one-run 4:12 on 0c8b898 was a fast draw on the smaller suite. It is not used.
    - The slowest-of-five column is the median plus about 1.2 standard deviations, using item 9's 16 to 26 s.
  - **(c) The comparator in the host-draw exit (PRF-02): the head's own median of five, from the same window.** The exit holds when both of these are true:
    - the head's median of five is over 5:00 and at most 5:15;
    - **the base's median of five minus the head's median of five is at least 20 s.**
    - **Why this comparator.** (4) gives the reason for 20 s as "the standard error of a difference between two medians of five", and only this difference fits that reason. The two sets alternate, one run at a time, on one day (DL-185 (4)), so they draw from the same hosts. A gain of 20 s or more shows that the fourth shard delivered beyond the noise. A head over 5:00 then reflects the day's level (host draw and the suite's size together, PRF-01), not a failed step.
    - **What still fails.** A gain under 20 s is BLOCKED, however close the head is to 5:00. A head over 5:15 is BLOCKED, whatever the gain.
    - **PRF-02 is right that this comparator is met whenever the step gains as modelled. That is intended.** The exit is for the case where the step works but the day's level sits over 5:00. It does not ease the line for a step that does not work. AC-4 still calls it the "host-draw exit"; read that as "same-day exit".
    - **Rejected:**
      - comparing the base with a fixed figure, such as the window's 5:18 or (b)'s 5:50. A modelled or older figure would then judge the result, which item 9 forbids, and 5:18 is on a smaller suite;
      - "the base's median is also over 5:00", the form in AQP-244 AC-3 (d). Every expected base reads 5:40 or more, so that test would decide nothing.
    - **The consequence is unchanged.** The exit is reported with both medians and the gain. It is not a reading of 5:00 or less, so RISK-023 stays at 8 and falls to 4 only under DL-151 (5).
  - **(d) What is replaced before a run is read.** These rules add to DL-128 (4) and share its budget.
    - **A slow host: not replaced.** Item 9's rule stands: each run's host line is posted for the record, and no run is excluded for its host. A median of five exists to absorb host draw. No host test fixed before the result has been validated here: the host line (CPU model) has never been shown to predict a slow run. A replacement for a slow host would in practice be chosen by the run's path. This applies to the slowest-of-five line too: a slow-host run over 5:30 counts. See proposal P-1.
    - **A queue wait over 20 s: replaced.** For each job of the attempt, the queue wait is `started_at` minus `created_at`, read from `/attempts/<n>/jobs`. If any job, the fan-in included, waited more than 20 s, the attempt is replaced.
      - **Why.** A shard that starts late is inside the path. But with one run at a time (DL-185 (4)), a wait comes from outside the run: other workflows on the account, or GitHub's runner capacity. It is not this commit's work or its host. The wait is read from the API before the path, so it cannot be chosen by outcome, and it applies to both sets alike (PRF-03 (a)).
      - **Why 20 s.** Every measured run so far waited 2 to 6 s per job: PR #336 2 to 4 s; AQP-142's fan-in 3 to 6 s (DL-184 (5)); 7b1cf7f 2 to 3 s (item 9). A wait of 20 s could flip (c)'s comparator by itself.
    - **A Next.js build cache that is not an exact hit: replaced, as a DL-128 (4) miss.** The `.next/cache` key hashes `src/**`, which H_m shares with `master`, because #336 changes no `src/` file. Once the post-merge push run has saved that key, both sets restore the same exact key. If any job's log shows the cache restored from the `restore-keys` prefix, or not found, the attempt is replaced (PRF-03 (c)).
    - **Samples.** Each set is five full re-run attempts ("Re-run all jobs"), taken inside the alternating window. Two runs come before the window opens and are not samples (DL-185 (4)):
      - attempt 1 of the post-merge push run, which writes the `.next/cache` key;
      - H_m's first run, which is S's check.
    - **Budget and order.**
      - Each set has at most two replacements, for all causes together.
      - A replacement is the next full re-run of the same run, taken in that set's next turn, so the alternation holds.
      - Each replaced attempt is named with its cause (DL-185 (5)).
      - If a set needs a third replacement, the set ends. It is reported with the causes and is not read, and the orchestrator asks master.
      - A replaced attempt is still read for failures and flaky tests, and these are reported. AC-6 judges the five samples.
  - **Proposal P-1, for master's ruling and the product-owner's AC-4 wording (not applied).** The slowest-of-five line gets the same same-day exit. It takes the exit, with the figures, when all three of these hold:
    - the head's slowest run is over 5:30 and at most 5:45;
    - the median line is met or takes its exit;
    - (c)'s gain is at least 20 s.

    **Why.** With the head's median near 5:00 and a run-to-run standard deviation of 16 to 26 s, the chance that one of five runs reads over 5:30 on host draw alone is roughly 15 to 45 % (estimate, from (b)). (d) replaces no slow host. AQP-244's AC-3 gave this line a host exit (item 8). **Timing.** P-1 binds only if it is ruled before T6's first sample. If it is not, it lapses and AC-4 stands as written, so it cannot be chosen by outcome. T6 does not wait for it.
  - **STD-03 (`[1, 2, 3]` in architecture §9.2 and in this section's three-shard text): updated with the AC-8 record**, in the first records PR after #336 merges (DL-185 (5)), and due by G8. It is not updated now because, until #336 merges, `master` runs `[1, 2, 3]`, and these sections describe `master`. In that record, architecture §9.2 is brought up to four shards. The `ci-workflow.test.ts` row of the three-shard guards table and the "N = 3" rule each get a pointer to item 12's `[1, 2, 3, 4]`. **Done in v0.49 (2026-12-10, QLT-10 records pass):** the "N = 3" rule and the `ci-workflow.test.ts` row of the three-shard guards table point to items 12 and 13; architecture §9.2 (v0.73) states the layout on `master`: five shards at three workers.

**13. Three workers per shard and five shards (v0.48, 2026-12-08; the delivery lead's option (b) on DL-665 (5), recorded by master in DL-666; RISK-051).** The delivery lead lifted the CLAUDE.md §9 (4) freeze on CI-speed changes **for this one change only**. This item supersedes item 1's four CI workers and item 12's `[1, 2, 3, 4]`. Every other rule of this section stands, and §9 (4) stays in force for every other CI-speed change.

- **The new values.**
  - **Workers: 3 per shard in CI** (was 4). A developer's machine keeps 2.
  - **Shards: 5** (was 4): `matrix.shard: [1, 2, 3, 4, 5]`.
  - Worker slots across stage 12 fall from 16 to 15.
- **Why: per-test load, not the number of shards.** Each shard runner (4 vCPU, 16 GB, item 1) carries the Chromium workers, the development server that compiles on demand, the production server and PostgreSQL. Item 1 named CPU as the risk, and AQP-199 measured one runner saturated at four workers (2.80 s per test, against 1.65 s at two). That load is now the common ground of **DEF-193, DEF-194** (a write sent and its answer not shown within the wait), **DEF-198, DEF-204, DEF-206** (182 readings over 25 s on 125 lines in 37 files, 75 over 30 s) and **DEF-207**. Two pull-request runs failed on both attempts on 2026-12-08 (48100470204 and 48107680278). Three workers leave about one vCPU for the servers and the database, which shortens each test's wait for a write answer, a navigation or a first compile. The fifth shard takes the work that the fourth worker did, so that each job stays inside its limit. `playwright.config.ts:66-69` named this lever in advance: "lower this to 3; never widen a timeout". The 2026-11-05 note in the AQP-199 result above ("three workers: not expected to beat four") was about throughput on a CPU-bound runner, and it still holds. The aim here is the time of each test, not throughput.
- **Invariants (the delivery lead's conditions).**
  - **No time-out, retry or assertion change.** `retries: 1`, `forbidOnly`, `expect.timeout` 15 s, Playwright's default 30 s test time-out (the configuration sets none), every wait and time-out inside the specs, and stage 12a's `timeout-minutes: 8` are unchanged. No `slow()` is added, and no test is dropped, moved to one width or quarantined (DL-057).
  - **The 50-minute job limit stays.** The `e2e` job's `timeout-minutes: 50` (DL-504) and its comment line are not touched.
  - **The required fan-in covers all 5 shards.** `Stages 1 to 11` keeps `needs: [verify, e2e]`, `if: ${{ always() }}` and its two results. The matrix is **one** needed job: `needs.e2e.result` is `success` only when every shard succeeded, so a failed, cancelled or skipped fifth shard turns the fan-in red with no change to the fan-in. This is the same proof that item 2's guards table and item 12 used at three and four shards; it does not depend on the count.
  - **Item 12 (1) otherwise holds:** a one-line matrix list; `fail-fast: false` and nothing else in the `strategy` block (no `include`, `exclude` or `max-parallel`); N read from `strategy.job-total`; each shard builds for itself, migrates its own throwaway database and runs stage 12a; no `PWTEST_*` variable and no custom or weighted split; the `@one-width` allow-list, `OWN_WIDTH_FILES` and `PARTLY_DESKTOP_ONLY` are not edited.
  - **Out of scope:** `playwright.sweep.config.ts` and `nightly.yml` (section 10.9) keep their four workers. No `src/` file changes.
- **Expected shard time (estimates, not measured).** Today's slowest shard is **37.9 minutes** (DL-665 (5)).
  - **Upper estimate, if the time per test does not fall at all:** a shard holds 4/5 of today's tests on 3/4 of today's workers, so it takes 16/15 of today's time: 37.9 × 16/15 = **about 40 minutes**. This is conservative, because the set-up part of a shard does not scale.
  - **Lower estimate, if the runner stays CPU-bound with throughput unchanged at three workers (AQP-199):** the test step falls to about 4/5 of today's, so the slowest shard reads **about 31 to 32 minutes**.
  - **Planning figure: about 40 minutes**, 10 minutes under the 50-minute limit. RISK-051's trigger, "a shard over 45 minutes", stays.
  - **Caveat.** `--shard` splits by count into contiguous groups (item 12 (1)), and the shards' times are already uneven at four (DL-637: 34.3 / 26.0 / 22.7 / 20.8 minutes on a clean push). A slow group does not divide exactly, so the slowest shard can land anywhere in the range above. The reading decides, not this model.
  - **Runner time and queue.** Runner time is about 15/16 of today's test work plus one more set-up per run. The repository is public (read back on 2026-12-08), so there is no runner cost. A run now holds six jobs at once (`Stages 1 to 11b` and five shards), then the fan-in. Under item 5's 20-job account limit (documentation-based), about three runs can be under way before a job waits. Queue wait is reported, not judged; with DL-641's update-then-run cycle it is worth watching.
- **How success is measured.**
  - **The change's own PR merges on its own fully green run**, by DL-641's squash procedure (update the branch on GitHub, a fully green run of that exact head, then the squash). That run is reported, not judged against a line other than the 50-minute limit: every shard's result, its listed and active counts, its duration and host line, and the slowest shard.
  - **QA re-reads DEF-204, DEF-206 and DEF-207 on the next two `master` pushes after the squash**, with the existing projection method (attempt-1 time divided by the shard's draw, as the test plan reads it today; DL-623's reading rule, DL-655 and DL-665 (4)'s tiers unchanged). A unit at or under 25 s projected drops out (DL-665 (5)). For DEF-206, QA also gives the count of readings over 25 s and over 30 s against today's 182 and 75, on the same rule. If the worker change moves the reference that the draw itself is read from, QA reports raw times beside the projected ones.
  - **Also reported on those two pushes:** occurrences of DEF-085, DEF-193, DEF-194 and DEF-198 (DL-666 (2)); any time-out-mode attempt-1 failure ("clean" as DL-364 (A3) defines it); and the slowest shard against the 40-minute planning figure and RISK-051's 45-minute trigger.
  - **Who decides.** No new pass line is set here; master rules on QA's reads. To master the same day (DL-666 (2)): a shard over 45 minutes, a both-attempts failure on a `master` push, a fan-in that reports success while a shard did not, or reads that show no fall. A revert, if ruled, is a new PR, never a rewrite of `master` (CLAUDE.md §8). No further CI-speed step (a sixth shard, two workers, or the production-build option (c) of DL-665 (5)) is taken without a new ruling here and the delivery lead's word. Item 12's measures (ten-run windows, live controls on `control/` branches) are not run: CLAUDE.md §9 (1) and (4) freeze them until G8, and the fan-in proof above does not depend on the count.
- **Implementation note for the developer.** One developer, one PR of its own, never inside a feature PR (DL-116), about half a day (DL-665 (5)). It squashes right after #1048, on DL-641's terms, after reviewer-quality's focused check of points (a) to (e) of DL-666 (2); a Blocker or Critical finding is fixed before the squash. Work test-first: change the three pins first (red), then the workflow and the configuration (green). Line numbers are on `master` `0a65d92b`.

| # | File and line(s) | Change |
|---|---|---|
| 1 | `.github/workflows/ci.yml:350` | `shard: [1, 2, 3, 4]` → `shard: [1, 2, 3, 4, 5]`. **The only functional line in this file.** It stays a one-line list at 8 spaces |
| 2 | `.github/workflows/ci.yml:13-14`, `:330-332`, `:537`, `:544` (comments only) | "four workers" → "three workers"; "(four since AQP-276, STORY-10.22)" → five since this change; `[1, 2, 3, 4]` → `[1, 2, 3, 4, 5]`; "test strategy section 10.5 item 12" → "item 13"; "A fifth shard needs section 10.5 first" → "A sixth shard needs section 10.5 first" |
| 3 | `playwright.config.ts:29` | `const CI_WORKERS = 4;` → `const CI_WORKERS = 3;`. Line 70 (`workers: IN_CI ? CI_WORKERS : LOCAL_WORKERS,`) is unchanged |
| 4 | `playwright.config.ts:66-69` (comment only) | Says three workers in CI (test strategy 10.5 item 13, the delivery lead's (b) on DL-665), two elsewhere; keeps "never widen a timeout"; the "lower this to 3" instruction is done and becomes "no further change without a ruling in 10.5" |
| 5 | `tests/unit/ci-workflow.test.ts:184-191` | Title and `expect(shards).toEqual([1, 2, 3, 4])` → `[1, 2, 3, 4, 5]`; the comment at `:188` says five, and a sixth shard needs 10.5 first. Lines 193-194 (no literal N in `--shard` or `SHARD_TOTAL`) stay |
| 6 | `tests/unit/ci-workflow-shards.test.ts:49` | The anchored block string ends `shard: [1, 2, 3, 4, 5]`. The comment at `:40-42` is reworded for five (the `exclude` and `include` example) |
| 7 | `tests/unit/one-width-tag.test.ts:224`, `:227` | Title "runs three workers in CI and two elsewhere"; `'const CI_WORKERS = 3;'`. This is the guard that pins the worker count, so it must change with row 3 or the PR is red; it is the only unit guard outside DL-666 (2)(a)'s shard-list list, and the PR body says so. The next test ("widens no timeout": `expect` 15 s and no test time-out) is not touched: it holds the first invariant |
| 8 | **Not in this PR** | Stale comments elsewhere: `tests/e2e/auth.setup.ts:36`, `tests/e2e/admin-handover.spec.ts:13`, `tests/support/customer-canary-loader.ts:8`, `tests/support/material-canary-loader.ts:8` ("four workers") and `tests/unit/sweep-config.test.ts:10` ("its four shards"). They are left, so that the diff stays inside DL-666 (2)(a)'s scope, and listed in the PR body for the hardening window. No behaviour depends on them |

  - **Checked, and independent of the count (do NOT change):**
    - **No `--shard=i/4` literal.** The command is `npx playwright test --shard="${SHARD_INDEX}/${SHARD_TOTAL}"` (`ci.yml:546`), with `SHARD_INDEX: ${{ matrix.shard }}` and `SHARD_TOTAL: ${{ strategy.job-total }}` (`:541-542`). `ci-workflow.test.ts:193-194` already forbids a literal, and `canary-scan-gate.test.ts:165` pins the command's exact text.
    - **The shard job's name** `"Stage 12: E2E (shard ${{ matrix.shard }} of ${{ strategy.job-total }})"` (`ci.yml:343`) reads "of 5" by itself.
    - **The fan-in's `needs` list** is `[verify, e2e]` (`ci.yml:557`), with `RESULT_E2E: ${{ needs.e2e.result }}` (`:570`). It names the matrix job, not shards, so it covers all five unchanged. `tests/unit/ci-fan-in.test.ts` does not change.
    - **Artifacts and report merging: there are none.** `ci.yml` uploads no artifact and has no blob-report or `merge-reports` step (item 8, v0.28); the `html` reporter stays on each runner. Nothing to change.
    - **The run summary and the CI-time measure.** `scripts/lib/ci-run-summary.ts:24` matches `of \d+`, and `scripts/lib/ci-feedback-time.ts` takes any number of jobs. Their test fixtures use three shards and stay.
    - **`tests/unit/e2e-shards.test.ts`** reads N from the matrix (`:24`). Its assertions (the union is the whole list, none in two shards, `setup` in each shard, `fullyParallel: true`, counts that differ by at most one, the 10 % backstop) apply at five unchanged. Since v0.57 the count bound is 1 + 2 x (G - 1), item 2's ruling.
    - **Also unchanged:** `ci.yml:345-346` (`timeout-minutes: 50` and its DL-504 comment), `:348` (`fail-fast: false`), the stage 12a step cap, the `verify` job, the `required` job's name, `if`, permissions and steps; in `playwright.config.ts`, `retries`, `forbidOnly`, `expect`, `LOCAL_WORKERS = 2`, line 33 (the `@one-width` file count, unrelated to workers), `OWN_WIDTH_FILES`, `projects` and `webServer`.
  - **The required-check name: no branch-protection change is needed.** Read back on 2026-12-08 with `gh api repos/<owner>/<repo>/branches/master/protection/required_status_checks` (read-only): `strict: true`, and the one required check is exactly **`Stages 1 to 11`**; the repository's branch rulesets for `master` are empty. The shard jobs' names change from "… of 4" to "… of 5", but no shard job is a required check, so nothing waits on an old name. The developer reads it back again in the PR (read-only) and reports. If it ever lists a shard job by name, only the delivery lead can change branch protection: the PR stops and the question goes to the delivery lead through the main session.
  - **The PR body** quotes the delivery lead's seven conditions and states, for each, where the diff meets it.
  - **After the squash:** architecture §9.2 and item 12's four-shard text get a pointer to this item in the first records commit after the squash (the STD-03 pattern: the documents describe `master`). **Done in v0.49 (2026-12-10):** #1054 (AQP-575) squashed as `bfcb4089` on 2026-12-08; its run of record 48204887923 read 22.0 / 14.8 / 18.9 / 26.3 / 22.2 minutes per shard, fan-in green (DL-670). Item 12's four-shard text and architecture §9.2 (v0.73) now point here.

### 10.6 Browser system packages (DEF-015; DL-100; ruling 2026-11-05)

**The fault.** `npx playwright install --with-deps chromium` runs `apt-get` against the runner's Ubuntu mirror on every run. The browser itself is cached already; its system packages are not. In run 42061753504 (attempt 3) the mirror served 20.5 MB at 35.9 kB/s, single packages stalled for up to 170 s, and stage 12 spent about 9.5 minutes installing, with no bound on how long that could take.

**The approach: cache the system packages, bound the download on a miss, and split the step.**

1. **Cache the downloaded `.deb` files** with the `actions/cache` already pinned in `ci.yml`.
   - **Key:** the runner image (`ImageOS`, `ImageVersion`, both set on GitHub-hosted runners) plus the installed Playwright version.
   - **On a hit,** `sudo dpkg -i` installs them with no network. On the same image version they are exactly the packages that were missing.
   - **On a miss** (a new runner image or a Playwright update, about weekly), `npx playwright install-deps chromium` runs normally. The `.deb` files it downloaded are then copied from `/var/cache/apt/archives` into the cached directory, which the runner user owns. If `dpkg -i` fails on a hit, the step falls back to the miss path, so a bad cache costs time, never a red run.
2. **Bound the download on a miss.** Before `install-deps`, a step writes `/etc/apt/apt.conf.d/99-ci-bounds` with `Acquire::http::Timeout "20";` and `Acquire::Retries "3";`, so a stalled package is retried after 20 s instead of waiting. The step has `timeout-minutes: 8`, so a mirror outage fails a named step quickly and a re-run is the remedy. It cannot use up the job's 30 minutes.
3. **Keep the browser cache, re-keyed** on the Playwright version rather than the whole lockfile, so an unrelated dependency change no longer downloads the browser again. This replaces the 2026-11-03 note that the cache would come out; master superseded that note (DL-100).
4. **Split the step** into "Stage 12a: Playwright browser and system packages" and "Stage 12: E2E", so the Actions API reports install time apart from test time. `tests/unit/ci-workflow.test.ts` follows.

**Supply chain.** The `.deb` files are checked by apt's signatures when downloaded. The cache is written only by runs on this repository: a pull request's cache is visible to that branch alone, so a branch cannot plant packages for `master`. That is the same trust as the existing browser and Next.js caches. No new action and no new dependency.

**Rejected:**
- **The Playwright container image, pinned by digest.** It is a cleaner supply-chain story, but as a job container it cannot run Docker for stage 13 (STORY-10.04). Run with `docker run` for stage 12 only, it pulls about 1 GB on every run (there is no layer cache on hosted runners), brings its own Node.js version against the Node 22 pin, and needs the servers and PostgreSQL wired across host networking.
- **A timeout alone.** It turns a slow mirror into a red run, and a re-run usually meets the same mirror. It is kept only as the bound on a miss (point 2).

**Follow-ups #93 and #99: one fix (ruling 2026-11-06; AQP-208 G6, master 11071; PRF-03 on PR #96).**
- **What happened.** On a cache miss, stage 12a can still lose up to 8 minutes. Run 42166426901, attempt 1, met a new runner image, and single packages took 90 to 160 s each. `Acquire::http::Timeout` bounds a connection, not a slow stream that is still alive, and apt has no minimum-speed setting. A pull request's own cache save is visible to that branch only, so after an image change every pull request misses, in each shard, until something on `master` saves the new key. `nightly.yml` still runs an unbounded `playwright install --with-deps` (#93).
- **Decision: both (c), in one fix, because #93 is the warming half of #99.**
  1. **Warm the keys on `master` (a).** `nightly.yml` gets a small job that runs only stage 12a: the same two cache steps, the same key formula and `scripts/ci/playwright-system-deps.sh`. It must run on the **same runner label as the CI jobs that run stage 12a** (`ubuntu-latest` today), because the key holds `ImageOS` and `ImageVersion`. A key warmed on another image would not match. The Lighthouse job stays on `ubuntu-24.04`, its reference image (section 10.2), and uses the same script and key formula, which gives it its own key. A scheduled run belongs to `master`, so what it saves every branch can read. A merge to `master` saves it as well. **The nightly job shares the CI key (the question in #93): yes, the same formula.**
  2. **Bound the download, not the connection (b).** On a miss the script reads the package list from `npx playwright install-deps --dry-run chromium` (a small parser, unit-tested) and downloads with `apt-get install --download-only`. Each try runs under `timeout` (`apt-get update` 45 s, the download 90 s; a healthy miss of about 22 MB needs a few seconds). A try that times out is safe to stop, because a download-only run changes no installed package, and a part-done download resumes. **If `apt-get update` fails or times out, that try ends at once and the next try starts, without spending 90 s downloading from a mirror that has already failed (AQP-216).** If the parser finds no install command in the dry-run output, the script warns and falls back to the bounded AQP-206 path (`npx playwright install-deps chromium` within the 8-minute cap). A Playwright update always causes a miss, because the key holds the Playwright version, so a change in the output format shows on the pull request that brings it, and that pull request is not turned red. The second and third tries switch the sources from the runner's mirror to `archive.ubuntu.com`. apt still checks the signed Release files, so changing mirror does not weaken integrity. Then `apt-get install --no-download` installs offline, and the new `.deb` files are cached as today. After three failed tries the step fails with a message naming the mirrors. The step keeps `timeout-minutes: 8` as the last bound; the tries fit inside it (about 6.75 minutes at worst).
- **What remains.** During a runner-image rollout a pull request can meet an image the nightly has not warmed yet. Point 2 bounds that miss.
- **A dead mirror must fail at `apt-get update` (QLT-95, master 11114; ruling 2026-11-06).** On the runner, `apt-get update` against a dead mirror exits 0 after 17 to 18 s. apt only warns, so the rule that a failed update ends the try never fired. **Adopted: `apt-get update --error-on=any`, but only against an apt view that holds nothing except the Ubuntu mirror being tried.** On the runner's full source list, the flag would also turn a transient failure of a third-party source carried by the image into a failed try, and then into a red run (master's concern).
  - **The isolated view.** Each try writes, in a temporary directory, a deb822 copy of the image's `ubuntu.sources` whose `URIs` is the mirror for that try: the runner's own on try 1, `archive.ubuntu.com` on tries 2 and 3. `Signed-By` is kept, so signatures are still checked. All three apt commands get the same options: `apt-get update --error-on=any`, `install --download-only` and `install --no-download`. The options are `-o Dir::Etc::SourceList=/dev/null -o Dir::Etc::SourceParts=<tmp>/sources.list.d -o Dir::State::Lists=<tmp>/lists`. Third-party sources are never read, and the runner's own source files and package lists are not changed. This replaces editing the system sources for the fallback. The `.deb` files still land in `/var/cache/apt/archives` and are cached as before. The playwright packages all come from Ubuntu's archive.
  - **Tests (`tests/unit/playwright-system-deps.test.ts`, with a stubbed `apt-get`):**
    1. An update that prints a `W:` warning and exits 0 does not end the try; the download runs.
    2. An update that exits non-zero ends the try at once. No download is attempted in that try, and the next try uses `archive.ubuntu.com`.
    3. `--error-on=any` is on the update only, and all three commands carry the same three `-o` options.
    4. The written source file names only the mirror of that try and keeps `Signed-By`.
    5. No file under the runner's `/etc/apt/sources.list.d` is changed.
    6. Three failed updates end with the message naming both mirrors.
  - **Evidence:** the mirror control on the throwaway pull request (AQP-216 AC-4, AC-7) shows try 1 ending at the update step in seconds, not after the download's 90 s.
- **Bounds and evidence (AQP-216 AC-3 to AC-8; DL-105; CR-49, CR-50; ruling 2026-11-06).**
  - **A healthy miss: stage 12a takes 90 s or less.** That is about 2 s for the dry run, 10 to 20 s for `apt-get update`, a few seconds for the download, 20 to 40 s for the offline install, and the copy (an estimate). **It assumes a browser-cache hit.** Raising `CACHE_EPOCH`, the way to force a miss on a throwaway pull request, changes only the `.deb` key. The browser key is the Playwright version, so a run with a browser miss as well is outside this figure.
  - **The fallback: 4 minutes or less, when the first mirror is unreachable or too slow.** A failed or timed-out `apt-get update` ends that try at once. **It assumes a healthy fallback mirror** (`archive.ubuntu.com`); if that mirror is slow too, the next bound applies.
  - **Three failed tries fail inside 8 minutes,** naming the mirrors: at most 45 s + 90 s per try, about 6.75 minutes, under the step's `timeout-minutes: 8`.
  - **Evidence (DL-105, DL-091).** On a throwaway pull request (closed unmerged) or by `workflow_dispatch`, never as temporary commits on the story branch: **(i)** a branch run saves under the key, then a second run hits it in every shard; **(ii)** a mirror control (an unreachable first mirror) stays within the bound and falls back or fails as designed. Stage 12a times for each go in the pull request. **The master-scope proof** (the first nightly warm-up after the merge saves the key, and the next pull request run restores it in every shard) is recorded by QA after the merge and **does not hold Done**. If it fails, QA raises a Sev-3 defect, fixed before G8, and RISK-023 is restated. A branch run cannot show master scope, because its cache is branch-scoped.
- **Estimate: 3 points for #93 and #99 together.** That covers:
  - the warm job;
  - #93's nightly step;
  - the script change and the parser test;
  - the workflow tests (`ci-workflow`, `nightly-workflow`);
  - evidence: a nightly or `workflow_dispatch` run on `master` that saves the key, then a pull request that hits it; and a negative control, never merged, with an unreachable first mirror, showing the fallback.

**Fits AQP-199's single job.** Every change is a step inside the one job named `Stages 1 to 11`, so the required check and branch protection do not change. **Estimate: 2 points.** That covers the steps and one small script (`scripts/ci/playwright-system-deps.sh`, a suggested name), the workflow test, and evidence: one miss run and two hit runs, with the times of steps 12a and 12. Expected on a hit: stage 12a in well under a minute (an estimate, not measured).

### 10.7 The E2E web servers' stdout (OBS-1; DL-167 (2); ruling v0.36, 2026-11-12)

**The question.** Playwright keeps a web server's stderr by default but drops its stdout unless the entry sets `stdout: 'pipe'`. pino writes to stdout (architecture section 9.4). So a run of record carries next-auth's own stderr lines, but none of the portal's log lines. Since #255, every "0 `JWT_SESSION_ERROR`" reading covered stderr only, and DL-167 needed a separate piped control (#292) to show what pino wrote.

**Ruling: both `webServer` entries in `playwright.config.ts` set `stdout: 'pipe'`, in every run, CI and local.** It is one form with no `IN_CI` branch, so a local run and a CI run show the same lines. stderr stays piped, which is already Playwright's default.

**The two sides, measured.** Three shard jobs of piped control #292 (run 43155026763) were compared with three of the unpiped run of record 43157645758. The two runs test nearly the same code: a12872d on cbbb61b, and 12cadd9.
- **Log volume (cost).**
  - Lines: 1,280, 1,399 and 1,208 per shard piped, against 1,154, 1,302 and 1,142 unpiped. That is +66 to +126 lines per shard.
  - Size: +20 to +31 KB per shard, or +9 to +14 %.
  - The added lines are 31 to 47 pino `warn` lines per shard (`route refused`, from tests that provoke 4xx on purpose), Next.js start-up lines, and no `info` or `error` line. The portal logs nothing per request at `info`: `with-route.ts` logs only refusals and failures, and `logger.ts` forbids per-row logging at `info`.
  - No job time is added that this sample can show.
- **Assertions it makes possible (value).** Without a special piped control:
  - Every run of record can then answer a log-line condition:
    - 0 `JWT_SESSION_ERROR` at `error`;
    - 0 `route failed` (pino level 50);
    - a probe or plant that writes to the log.
  - SEC-01 is the case in point. A `_log` relay that wrote through pino was visible only in piped plant #290 (6 level-50 lines).
  - A log condition on a G6 or G7 can be read on the run that is being judged.
- **Security.** The repository is public, so job logs are public (architecture section 8, TB-6).
  - The added lines pass through pino's redaction (`REDACTED_PATHS`: cookies, authorisation headers, credentials, e-mail, rates, `inputs` and `outputs`).
  - E2E data is invented (NFR-006).
  - next-auth's own stderr lines were already public.
  - No secret enters the log that was not reachable before.

The cost is small and the value is evidence on every run, so the pipe is ruled in.

**How the lines are read.**
- **Reported, not a pass line.** No CI step fails on a log line, because some tests provoke refusals or failures on purpose.
- **Who reads them.** reviewer-performance or QA quote the counts where a condition names them: `[WebServer]` lines at level 50, `JWT_SESSION_ERROR`, `[next-auth][`. An unexplained level-50 line in a green run is a finding to read, not a red.
- **DL-167's rule.** "A master condition that relies on pino lines names a piped run" is met by the run of record once this merges. Until then, a piped control is still named.

**The change (developer; GitHub follow-up issue, `tech-debt`; narrow route, reviewer-standards).**
- **The config.** In `playwright.config.ts`, add `stdout: 'pipe'` to both entries, with a one-line comment pointing here.
- **A unit guard.** It asserts that every `webServer` entry pipes stdout, beside the existing unit tests that read `playwright.config.ts`, so that a later edit cannot drop the evidence silently. A reviewer's plant that removes one entry's `stdout` must turn it red.
- **Evidence.** One CI run whose shard logs show `[WebServer]` pino lines.
- **Expected counts.** The E2E and Vitest counts move only by the new unit test.
- **Due.** Before G8. It holds no story.

### 10.8 Stage 13 on Windows (ADR-015; ruling 2026-11-13)

Stage 13 was always STORY-10.04's (it was the disabled image stage). Under ADR-015 it becomes **one job, `Stage 13: Windows package`, on `windows-latest`**. It is the test of 10.04, 10.05 and 10.11 on the target operating system, not a CI-speed or tooling enabler, so CLAUDE.md section 9 item 4 does not freeze it. No new story.

- **When it runs:** on pushes to `master`; on pull requests that touch `deploy/windows/**`, `package.json`, `package-lock.json`, `next.config.ts`, `prisma/**` or the worker; nightly; and by `workflow_dispatch`, which also attaches the zip and its SHA-256 to a GitHub release.
- **Not a required check.** It stays outside the fan-in `Stages 1 to 11`, so branch protection does not change and the NFR-009 path is not lengthened (it runs in parallel). Under section 9 item 1 the orchestrator treats it as must-be-green on any PR where it runs.
- **Steps:** set up Node 22 (the same pin as `ci.yml`), `npm ci`, `npm run build`, package the zip with its SHA-256; start the runner's own PostgreSQL 17 (`postgresql-x64-17` is installed but disabled on the image; set it to Manual and start it); fetch the pinned `age` and WinSW binaries and check their SHA-256; run `install.ps1` non-interactively with invented values generated per run (never committed); assert both services are Running, `/api/health` returns 200 and the sign-in page returns 200; then `Invoke-Pester deploy/windows/tests` (Pester 5, on the image).
- **Pester tests (prompts mocked):** `backup.ps1` writes an `.age` copy, a manifest and a `job_runs` row; the free-space check refuses a copy below a test threshold and records a failed run; `clear-copies.ps1` removes the oldest first, never one of the newest 4, and nothing if the typed date is wrong; `restore.ps1` restores from a per-run key made by `age-keygen`, and stops with the portal running on the old database for a changed SHA-256, a newer PostgreSQL in the manifest, a wrong key and a mismatched typed date; after each run, the key string is in no file under `C:\Accucut` or the temp folder; ~~the JEA endpoint registers and shows only the two commands~~. **v0.47 (ADR-015 Amendment 3.4, architecture 9.9 change spec S4 to S6):** the install is run without an endpoint, and `assert-install.ps1` asserts exact ACLs (five `Root` entries, three on `backups`, `backup.pgpass` and `backup-settings.json`, two on `restore.pgpass`). It also asserts that nothing of the JEA design exists: no group `AccucutAdminRunAs`, no session configuration `AccucutAdmin`, no "Accucut Admin" shortcut, no `jea` folders, and no `S-1-5-21-` SID on the two services. These hold after the install, the update and the rollback. `exercise-backup.ps1` runs the installed `restore.ps1` as an administrator up to the copy list (Enter stops it: event 1101, the account named, the services still running). `Jea.Tests.ps1` is removed.
- **Trust-flow tests (STORY-10.04, v0.40):** the 19 tests in ADR-015 Amendment 2 (e) are required, in `deploy/windows/tests` and as three extra stage 13 steps: a tampered module next to the true zip is never loaded, an update refuses a module that Users can write, and an existing root is refused. They use real ACLs where the runner allows and a mocked `Get-AccucutTrustSecurity` elsewhere. The install uses a Node 22 in `C:\Program Files\nodejs`, never the `hostedtoolcache` one.
- **Batch-logon right (STORY-10.05, ADR-015 Amendment 3.2, v0.41):**
  - A step before the install exports `USER_RIGHTS` with `secedit /export`. This is a read-only oracle, independent of the code under test.
  - `assert-install.ps1` requires `SeBatchLogonRight` to equal that snapshot plus AccucutBackup's SID exactly. Every other right must be unchanged, and the SID must appear under no other right.
  - The install's task run must show a new LastRunTime, result 0 and no Security 4625 for the account.
  - A last step calls `Remove-AccucutBackupAccount` and requires the snapshot back exactly, with no orphan SID.
  - The Pester cases are listed in Amendment 3.2. The domain GPO branch is mocked, because the runner is not in a domain.
- **Budget:** about 10 to 15 minutes (Windows `npm ci` and `next build` are slower), in parallel. Runner minutes are not billed on a public repository.
- **Not tested in CI:** a full restore through `restore.ps1` with a pasted key (the Admin's rehearsal, NFR-013, as a local administrator since v0.47; the JEA prompt check AC-8 failed and the JEA path is removed), NFR-030's timed walk-through, and a Windows Update reboot.

### 10.9 The heavy end-to-end suites (STORY-10.08, AQP-370 OQ-1 (a); ruling 2026-11-19, v0.46)

**Recommendation: a separate Playwright configuration and a nightly job that is not required. The required check `Stages 1 to 11`, stage 12 and its shards stay as they are.** This is the product-owner's reading of sections 2, 4, 9 and 10, which already put the full matrix nightly. Whether CLAUDE.md section 9 item 4 covers the story is for master and the orchestrator; this section rules only where the suites run.

- **What runs where.**
  - **Required check, stage 6:** only the guard `tests/unit/sweep-covers-manifest.test.ts` (AC-3), a pure unit test that reads the route manifest and the sweep's table. It adds well under a second.
  - **Nightly and on demand:** everything else, in `playwright.sweep.config.ts` with `testDir: './tests/e2e-sweep'`. That is the manifest-driven sweep with axe at 360, 768 and 1366 px (AC-1, AC-2), the five keyboard-only flows (AC-4), the other NFR-016 sizes (AC-5), and Firefox and WebKit (AC-6).
- **Why the sweep stays out of the required check at three widths too.** Every PR already runs each story's own spec with axe at three widths in stage 12. That is the NFR-018 gate in section 9, and it stays. The sweep's job is completeness across the whole manifest, so a page left uncovered is found within a night. In the required check, the sweep would repeat pages that stage 12 already visits, against the 10-minute p95 line and RISK-023 (section 10.3). Moving any part of it into the required check is a later ruling, made on a measured time and not before G8.
- **Kept apart from stage 12 by construction.** The sweep's files are `*.spec.ts` under `tests/e2e-sweep/`. Stage 12's config reads only `tests/e2e`, and Vitest includes only `*.test.ts`, so neither picks them up. The guards `one-width-tag.test.ts` and `own-width-files.test.ts` read only `tests/e2e/` and are not edited, and `OWN_WIDTH_FILES` and the shard split do not change. ESLint and `tsc` cover the new folder as they cover every `.ts` file. The sweep may import the helpers in `tests/e2e/support/`, but nothing under `tests/e2e/` may import from `tests/e2e-sweep/`.
- **The job.** "E2E sweep (NFR-016, NFR-018, NFR-019)" in `nightly.yml`. It has its own Postgres service and throwaway database, migrated and seeded as stage 12 seeds, never shared with another job, and `timeout-minutes: 45` (estimate: about 20 to 25 minutes, including the build and the browser installs). Its web server is the production build (`next start`), because the sweep judges what ships and the dev server adds its own overlay to the DOM that axe and the scroll check would read. If a helper needs the dev server, the pull request says which and why. The workers are the config's choice; the one retry is the only retry and is reported (AC-8).
- **Firefox and WebKit packages** are installed in this job only, with the bounds of 10.6: the apt timeout file, `timeout-minutes: 8` on the install step, and a package cache keyed by runner image, Playwright version and browser. `ci.yml`'s Chromium-only stage 12a is not touched.
- **Artefacts:** the HTML report and the traces of failures, kept 30 days (`retention-days: 30`), as the Lighthouse reports are. The repository is public, so the logs and the report hold invented data only.
- **On a pull request.** `nightly.yml`'s `paths` list gains `playwright.sweep.config.ts` and `tests/e2e-sweep/**`, so a change to the sweep is measured on its own pull request, the 10.2 rule. 10.08's own pull request edits `nightly.yml` and so triggers the run that AC-7 links. A `workflow_dispatch` input that chooses one job is optional.
- **A failure** fails that job and never blocks a merge. Under the product-owner's D-1, a fault the sweep finds is a Jira Bug, and a check that cannot pass until its fix lands is listed by name with the Bug number. Nothing is skipped in bulk.
- **Cost.** One more nightly job of about 20 to 25 minutes. Runner minutes are not billed on a public repository (10.8).

## 11. Coverage Targets

**Line gates.** Each target is checked once, at the stage named, against the lines named. The percentages are the coding standards' and NFR-025's; only where they are decided has changed.

| Scope | Target | Lines counted | Decided at | Source |
|-------|--------|---------------|------------|--------|
| Pure code: `src/lib/**`, `scripts/lib/**` | ≥ 80 % | Unit only | Stage 6, Vitest thresholds | Coding standards |
| `src/lib/formula/**` | ≥ 95 % | Unit only | Stage 6, Vitest thresholds | FR-022, NFR-025 |
| Quantity warnings: `src/lib/estimate/validation.ts` | ≥ 95 % | Unit only | Stage 6, Vitest thresholds | This strategy |
| `src/lib/estimate/figure-state.ts`, `src/lib/auth/password-rule.ts` | 100 % of branches | Unit only | Stage 6, Vitest thresholds | FR-098, 100, 101 |
| Whole package: the measured set below | ≥ 80 % | All Vitest levels together | Stage 11, Vitest thresholds | Coding standards |
| Changed code in a PR, lines of the measured set | ≥ 80 % | All Vitest levels together | Stage 11, `check-changed-coverage` | Coding standards |

The seed configuration is data with no lines to measure, so its 95 % target is dropped as a line gate. `quantity-in-one-formula` and `bl-is-sum-bg` hold it instead (section 5.4).

**How it is configured.** One `vitest.config.ts`. Its `thresholds` hold the global 80 % and one glob entry per row above, and the same numbers apply in both runs. Stage 6's narrower `include` makes the global 80 % mean pure code there and the whole package at stage 11. The glob entries can only rise at stage 11, because the same unit tests run again, so stage 6 is the run that decides them.

**The measured set.** `coverage.include`: `src/**/*.{ts,tsx}` and `scripts/lib/**/*.ts`. `coverage.exclude`, in full:

| Not measured | Why | What checks it instead |
|--------------|-----|------------------------|
| `src/app/**` | Thin route files with no logic (architecture section 10) | Role matrix, manifest completeness, E2E |
| `src/components/**`, including `ui` | Vitest runs in `node` with no component test library, so these files can only ever show 0 %. No business logic is allowed here (architecture section 10) | E2E, axe |
| `src/worker/main.ts` | A process entry point that starts cron. Job logic is in `src/server/jobs`, which is measured | Heartbeat in `/api/health`, image check |
| `src/worker/export-thread.ts` (STORY-07.01, AQP-331; v0.42) | The entry of the export's `worker_threads` thread, bundled to `.next/export-worker.mjs`. Code run by `new Worker()` is invisible to the coverage tool (below), so it would always show 0 %. It holds no logic: one call to `runExportThread` in `src/server/export/thread-protocol.ts`, which is measured. It lives in `src/worker`, outside `src/server`, so that excluding it does not breach the rule that `src/server/**` is never excluded | `thread.test.ts` starts a real thread from a real bundle (failed, exited, missing, timeout, busy); the protocol and build tests run in process |
| `src/generated/**`, `**/*.d.ts` | Generated code and types | Compiler |

**`src/server/**` is never excluded.** Adding to this table is a change to this strategy, made by the solution-architect. A helper with logic moves to `src/lib`, which is measured, and does not get an exclusion. `vitest.config.ts` and `check-changed-coverage` import one list, so they cannot drift.

**Code outside the test's own thread.** The v8 provider reads coverage through an inspector session in the Vitest worker, so code run by `new Worker()` or a child process is expected to show 0 %. The export thread's entry file therefore holds no logic, tests call the build functions in process, and STORY-07.01 added it to the table above (v0.42). The list itself is `scripts/lib/coverage-scope.ts`.

**Limit.** A threshold glob that matches no file passes in silence: `src/lib/formula/**` passes today with no such file. A rename can therefore drop a gate with no error. The story that adds one of these paths shows it in the coverage output in its Dev Record, and a move of one is a review item.

**Evidence, 2026-11-02, real configuration at head 11c57e6.** Stage 6's command: 153 of 153 tests, 8 files measured, `src/instrumentation.ts` out of scope, lines 99.33 %, exit 0, 11.95 s of Vitest time. The same tests with invented local database URLs set, as at stage 11: all passed, exit 0, 13 s elapsed. Two test files named on one command give one report holding the hits of both. **Not run:** a real service file covered only by an integration test, and a real worker thread, because the throwaway project for them was refused by the session's permission system. The developer's proof covers the first.

**Other targets.**

| Scope | Target | Source |
|-------|--------|--------|
| Route manifest | 100 % of routes in the role matrix | NFR-001 |
| Engineer-reachable routes | 100 % in the canary scan | NFR-002 |
| SPEC §14 items | 14 of 14 automated, except the Excel-desktop open | GOAL-03, 04 |

## 12. SPEC §14 Acceptance Map

| Item | Covered by |
|------|------------|
| 1 Engineer sees no cost | Section 6 |
| 2 Outputs match to 2 decimals | One unit test per formula; `acceptanceTree`; section 5 for BL. O is checked against the guarded seed formula (A-21) |
| 3 Sl. No renumbers | Unit (`lib/estimate/tree`), E2E |
| 4 Calculate validation | Integration, E2E |
| 5 Hidden treatment lines | View test, export read-back |
| 6 Insert after AX | Integration, property test, export read-back (R2) |
| 7 Delete referenced field | Integration (R2) |
| 8 Revert | Integration, including approved estimate unchanged (R2) |
| 9 Step-up, invalid formula | Integration (R2) |
| 10 Master sync | Integration (R1+) |
| 11 E-mails | Controlled-clock tests (R2) |
| 12 Export | Read-back; manual Excel. Read with the D-16 exception: one total only, with the total Tool Cost in the footer row |
| 13 No horizontal scroll | Playwright |
| 14 One Admin | Integration; direct SQL |

**Acceptance test 2 and BL.** BL is checked as `SUM(BG)` over all rows, the worksheet's formula, at any quantity (SPEC §14.2). An item's own row with values is asserted through CE-2 and CE-12, and the BL story cannot pass G7 with any case pending (section 5.6). FR-056's fit is tested with the item quantity at 1 and 2 (CE-9 covers H = 0).

## 13. CR-04: the customer master, import and download (ADR-023)

**Scope.** EPIC-14 (Jira AQP-581), stories 14.01 to 14.04 (AQP-582 to AQP-585) and the verification part of 14.05 (AQP-586). The design is [ADR-023](adr/ADR-023-customer-import-stateless-preview-and-confirm.md) and architecture sections 5.1, 6, 7, 8 and 10 (v0.74). Requirements: FR-123 to FR-140 (FR-136 Later, DL-748, not tested) and NFR-037 to NFR-041 of PRD v0.79. **Nothing here runs before the code exists, and nothing CR-04 merges before G8 (DL-734).** The qa-engineer's test plan takes this section in (consistency item CC4-08).

### 13.1 Test data: invented, generated at run time

- **Never the real workbook.** No agent opens, copies or reads the delivery lead's customer workbook; its format facts are DL-738 and DL-744's. No value from it appears in a test, a fixture, a log, CI output, Jira or GitHub.
- **No `.xlsx` is committed.** Every workbook is built at run time with ExcelJS from invented customers. The stage 3 data-file check fails the build if an `.xlsx` is added outside `docs/reference/` (row C4-9), which also guards against the real file being staged.
- **Invented values only:** Codes `EXPUMP`, `EXVALVE`, `EXOLD`, `EXNEW`; names such as "Example Pumps Pvt Ltd"; numbers of the form `00000 00000`; addresses under `example.invalid`.
- **One generator in `tests/support/`** (sub-task AQP-599, first commit of 14.02), with two shapes:
  - **record-shaped:** the exact format of record (ADR-023 decision 7); S.No as numbers; Pincode mostly number cells, some text; Mobile a mix of number cells (some formatted `#,##0`), text cells holding two numbers with a separator, and blanks; some Email cells as hyperlink cells; some GSTINs blank; one text field with a leading zero;
  - **the generated rehearsal file:** 186 rows shaped like the profile's counts (88 Mobile, 55 Email and 125 GSTIN filled; 45 digit-only Countries; 3 short GSTINs; one two-number Mobile cell), and a 2,000-row file for NFR-037. Both are counts-only copies of the profile, with invented values.
- **Hostile files are generated too:** a zip bomb whose directory lies; an archive with a `../` entry name and a sibling-prefix entry name (invented names); a non-zip renamed `.xlsx`; an `.xls`; a sheet with a missing, duplicated or unheaded column.

### 13.2 Levels

| Level | What (each with invented data) | Story |
|-------|--------------------------------|-------|
| **Unit** (Vitest) | `splitPhoneList` (each separator, order, repeats, empty pieces, number cells, over 10 entries, over 30 characters); cell reading for every ExcelJS value kind (string, number from its underlying value with no commas, `.0` or exponent, rich text, hyperlink text, formula with and without a result, date, boolean, error); leading zeros kept in text; the header rule (missing, extra, renamed, duplicated, the synonym alone and with `Customer Code`, an empty heading over data, any order, other sheets); a file with no styling or shuffled columns read like the styled one; P01 to P11 and W01 to W04, a row with several reasons, P09 with the `several` detail; matching (capitals, deleted, P05 for a capitals-only repeat in one file); the diff (change, clear, phones removed, no change, restore, a capitals-only Code change in both groups); the token (sign, verify, expiry at 30 minutes, wrong actor, tamper); the zip-directory pre-check; **the leading-part reader** (a preamble, a filename on the password part, the password not first, a part over 8 KiB and bytes that are not UTF-8 are each 400 with no attempt counted); the nine `details` names map to the nine SCR-16 words; a `master.created` without `via` and one with `via: 'import'` both parse; old `contact` entries still render | 14.01, 14.02, 14.03 |
| **Integration** (real PostgreSQL 17) | **Migration:** the five columns, `customer_phones` with its CHECKs, grants (`accucut_app` S/I/U/D and no TRUNCATE on phones, still no DELETE on customers), `idx_audit_log_object` with its exact columns, the SQL split equal to `splitPhoneList` on the same strings (mandatory, DL-624 (3) (a)), `phone` untouched, **the previous image's queries still run on the new schema**, and the rollback SQL with the `_prisma_migrations` step. **Origin line:** the latest-entry read on invented audit rows (import add, restore, hand edit, reset, import update, default propagation, none); no `EXPLAIN` assertion. **Confirm:** one transaction with a failure injected after each statement, every customer, phone, rate and audit row identical; P11 against a hand edit and a delete between preview and confirm; two concurrent confirms of one preview write once and the second answers `replayed: true`; a repeat after a lost answer writes nothing and reports no P11; acknowledged counts that differ are refused; a simulated writer that skips the `updated_at` bump makes the counts check refuse; the restore (row-count check, rates unchanged, P06 against an active and a deleted customer); a capitals-only Code change passes the unique index and later file names follow it; the lock order against a parallel Process Master add (no deadlock); 2,000 rows inside the 30 s budget, also through PgBouncer in transaction mode; rates of adds equal the defaults; a customer not in the file is unchanged. **Password first:** a wrong password cancels the stream, never verifies the token, never calls the thread runner, writes nothing, and raises the shared `stepup` count by one; after five failures every step-up action is blocked, the formula edit included; a right password passes the parser-agreement check. **Audit:** `master.restored`, `customer.import.confirmed` and `customer.list.downloaded` hold no value but the Code and the Name | 14.01, 14.03, 14.04 |
| **Security** | The role matrix and manifest for the three routes and three pages (Lead and Engineer 403, signed out 401, before the body is read); canaries for Type, Address, State, Pincode, Country, every phone, E-mail and GSTIN on every Engineer-reachable route and in the error log output; the Engineer import rule blocks the import and phone modules; strict schemas; `/options/customers` stays ID and name; **a canary password, wrong and right, absent from every log line, answer, audit row and error**; a forced unique violation leaves no value in the log or the answer; the download holds active customers only (a deleted invented customer's canary is absent) and is `no-store`; **DL-645 (5):** a static rule that no `src` file imports `unzipper` or uses `stream.xlsx.WorkbookReader`, and the `../` archive read or refused with no file written outside memory; the zip bomb ends the thread while the portal stays up; the CR-03 snapshot cross-test if CR-03 is on `master` when 14.01 merges (DL-624 (6)) | 14.01 to 14.04 |
| **E2E** (Playwright, 3 widths, in CI only) | Row click and keyboard open; `/masters/customers/new` opens the Add page, not a 404 from `[id]`; the pencil opens `[id]?edit=1`; edit with add, edit and remove of a phone; the Code-change dialog; upload, preview counts with clear and removal markers, problem rows and warnings, Cancel writes nothing; the tick box; the password step, with a wrong password giving the shared sentence while the preview stays; the "to restore" group and the restored list in the result; a Code spelling change in the preview; the expired-preview message; "Download the current list" on the list page and on the preview; the origin line after an import add, gone after a hand edit; axe on each state | 14.01 to 14.04 |
| **Export read-back and the round trip** (FR-140) | Import the record-shaped workbook, download, **read the file back with ExcelJS** and assert every point of the format of record: sheet name and the 11 headings in A to K; every width to full precision with a custom width; height 24.9 with a custom height on every written row; header and data styles on every cell A to K of every row, empty ones included (thin borders on four sides with no colour set, wrap off, data font `FF000000`); the autofilter; no merge, gridlines on, no frozen pane; no `<f>`, hyperlink or rich-text element; Pincode and Mobile as string cells; a cell beginning `=` a string cell. Then re-import unchanged: 0 to add, 0 to update, 0 to restore, 0 problems, 0 cleared, 0 removed. Then delete one customer by hand and re-import the earlier download: it shows under "to restore" and nothing else changes. `bestFit` is not asserted (DL-744) | 14.04 |
| **Both set-ups** | The web-host package job (`hosting-h1-dual-target.md`, "Web host package") runs one import of the generated 2,000-row file and one download through the 1 MB cap, the thread bundle and the streamed preview, behind PgBouncer. The Windows install check (stage 13) passes as on every PR. The generated 186-row file is imported on both set-ups | 14.05 AC-3 |

### 13.3 NFR-037: how the 10 s and 5 s are measured

The measure is ADR-023 decision 9, and it is the only one used.
- **The clock:** the route's time from the handler's start to the last byte of its answer, **minus the time spent waiting for request bytes** (the body readers add it up). The upload over the Admin's line is excluded; the password check at Confirm is included.
- **The evidence:** one timing line per request with the route, the row count and the milliseconds, and no value or file name.
- **Of record:** at the generated rehearsal on the Windows target, with the browser on the same network as the server, the 2,000-row and the 186-row files are each previewed and confirmed **three times; the slowest of the three** must be within 10 s and 5 s. The record holds counts and times only.
- **In CI:** the 2,000-row integration test and the web-host package job log the same line and **fail only above the 30 s transaction budget**. CI does not assert 10 s: shared runners vary too much, and a test re-run until it passes proves nothing.
- **On the web host:** the same smoke and the same rule, on an H1 database that holds no customer data, never the live one. Until one exists, NFR-037 is verified on the Windows target only, and the release note says so.

### 13.4 Risk-based depth

| Area | Impact | Likelihood | Depth |
|------|--------|-----------|-------|
| A wrong file clears fields or numbers for many customers (R-C4-1, RISK-047) | Critical | Medium | Header-rule unit cases; preview totals; the tick box and counts check; injected failures; the round trip as the way back |
| A partial confirm (R-C4-2) | Critical | Low | A failure injected after every statement; concurrent and repeated confirms |
| Personal data in a log, CI or an immutable table (R-C4-4, R-C4-6, RISK-048) | Critical | Medium | Canary values and password on every path; no `.xlsx`; generated workbooks; the CR-03 cross-test |
| Password first (R-C4-11) | High | Low | Crafted bodies against both parsers; the wrong-password integration test |
| A hostile archive (R-C4-3, DL-645 (5)) | High | Low | The zip bomb, the `../` entries, the static import rule, Stage 7 on the PR |
| The download differs from the format of record (R-C4-13) | Medium | Low | The full ExcelJS read-back |

### 13.5 CI, coverage and review

- **No new stage.** Stage 3 holds the no-`.xlsx` check; stage 6 the unit tests; stage 7 must be green **on the import PR's own run** (DL-645 (5)), and that PR's body shows `npm ls unzipper` at 0.12.4 or later on every path; stage 10 applies the migration to an empty database; stage 11 the integration, security and round-trip tests; stage 12 the E2E at three widths. Heavy browser runs and the 2,000-row runs are CI's, not the PC's (CLAUDE.md section 9 (5)).
- **Coverage.** The section 11 gates apply unchanged: `src/lib/masters/**` is pure code at 80 % or more at stage 6, and changed lines at 80 % or more at stage 11. The export thread's entry file stays free of logic, so the reader's and the writer's logic sits in measured files and is called in process by the tests.
- **A draft migration is never applied to a persistent database** (DL-746 (4)): it runs only on CI's and local throwaway databases. No rehearsal of record is taken from a draft.
- **Review.** Each critical story gets the combined security-and-quality review (CLAUDE.md section 9 (2)), which may run on the finished drafts before G8, 14.02 to 14.04 in one pass, plus the mandatory delta review at merge (DL-747).

### 13.6 Acceptance map

| Story | Covered by |
|-------|------------|
| 14.01 Customer record and page | Unit (rules, split, `details`), integration (migration, rollback, dual write, origin read), security (role matrix, canaries), E2E |
| 14.02 Import, read and preview | Unit (reader, header rule, checks, diff, token), integration (preview writes nothing), security (hostile archives, DL-645 (5)), E2E; NFR-037 timing line |
| 14.03 Import, password, confirm, result | Unit (leading-part reader), integration (transaction, idempotency, P11, counts, restore, password first), security (canary password), E2E; NFR-037 timing line |
| 14.04 Download of the current list | Round trip and read-back, security (Admin only, active only, `no-store`), E2E. **The audit entry (0.53; ADR-023 decision 12.3.1):** one entry, in the read's transaction, committed before the file is returned; a failure of the read, the build, the entry or the commit (the shared late-failure runner) leaves no entry and sends no file, and a failure of the entry or the commit is 503 with `Retry-After`. The architecture test of section 6 covers the call as for any other `record` |
| 14.05 Documents and both set-ups | The docs PR (AC-1); the release note and rollback runbook proven on an invented copy (AC-2); the web-host smoke and the Windows rehearsal of record for NFR-037 (AC-3); the GitHub issues (AC-4) |

## 14. Change Log

**Doubled version numbers (DL-944 (4)).** The records line (branch `docs/AQP-1-records-u`) and the master line (docs PRs on `master`) used the same numbers 0.48 to 0.50 for different content. Both rows of each doubled number are kept, records-line row first, and each is tagged with its line and its source: the records commit, or the master PR. Nothing is renumbered. **A doubled number cited in `src/` or `tests/` means the master line.**

| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-11-01 | First draft for G3 |
| 0.2 | 2026-11-01 | UX reconciliation: tests for one route one schema, uniform not-found, typed values in the canary scan, Admin guards, system fields, open redirect, reset page, override rounding, renames after approval, undo of a revert, printed workings, sticky offsets and the ₹ glyph. PRD reference and FR-056 note updated |
| 0.3 | 2026-11-01 | SPEC v1.4 and PRD v0.6. Section 5 rewritten for every level's quantity: CE-1 is now 30 (24 lids), CE-6 246, CE-7 BN 6; CE-2 pending Q-35; CE-9 to CE-11 added; own-quantity-once test; property tests compare at 2 decimals; rule-change rehearsal retired. Added tests for cleared totals, the export markers and footer, optional reason, hidden entries, Scrap Weight, password rule, session, backup retention and watch, mail sign-in modes. Accessibility gate moves to WCAG 2.2 AA with PRD v0.6 |
| 0.63 | 2026-12-23 | **[Records line, records-u.]** The developer re-checked the v0.62 sampler alone, running every block unchanged in Windows PowerShell 5.1, and it passed. 8.3.1's note records the results: mean span 1.042 s, 149 of 152 under 1.2 s, 1.026 s at most while busy; cost about 1.5 to 1.7 points; two same-name `node` rows excluded (24.7 points against 24.3 expected); `vmmemWSL` excluded; Defender in the total; UTF-8 load files; complete files after a stop. It adds the long-span line (about 2 %; a run with no overlapping sample voids under answer note 3 (1)) and the points not yet tested: Ctrl+C, the Docker VM starting after the sampler, a stop mid-write, a real vitest run. No other change |
| 0.62 | 2026-12-23 | **[Records line, records-u.]** The developer's sampler-alone check of v0.61, and DL-962 answer note 3 (`d9c41513`). (1) **Same-name processes merged:** `Get-Counter`'s instance name drops the `#n`, so same-name processes shared one entry (153 rows a sample, not 359), which would break the tree and overstate outside load. (2) **Cadence:** 2.4 to 3.7 s a sample, with the sampler at about 42 % of one processor, so 0.9 s preview runs would often meet no sample and void. **Decision: a lighter sampler, no rule change.** Step 4 now reads each process's processor time by ID with `Get-Process` (later processes included, no merging), the machine total and the Docker VM from their own counters, and parents of new IDs only (`Win32_Process`, into `nfr033-parents.csv`). It waits out the rest of each second and writes the span. Its expected cost is under 15 % of one processor (about 2 points of 8), untested. The sampler-alone check now starts two `node` processes at once and records the longest span and the sampler's cost. (3) **No blank IDs:** every row has its ID. A process this terminal cannot read gets no row, and its time stays in the machine total as outside load. (4) Step 7 uses the parents file with time-aware ID reuse, and an ended parent still links its children. It uses master's wording (each sample covers the 1 s interval ending at its time stamp, counted when that interval overlaps the run's window, UTC; a run with none voids). The code tests `Start < end` and `End >= start` for (time stamp − 1 s, time stamp]. It prints the samples and longest span per run, and writes the `-load.txt` files in UTF-8. (5) 8.3's sampler paragraph follows, and its "from the same source" (architect's wording, v0.56) becomes "read together at each sample from Windows' own processor accounting". **C34's meaning is unchanged**: the same exclusions, thresholds, windows and answer note 3 readings. If spans run well over 1 s on the check, the interval wording returns to master |
| 0.61 | 2026-12-23 | **[Records line, records-u.]** The developer's way 1 dry run of 8.3.1 (declared, on `073ed5c7`, Windows PowerShell 5.1; the figures are not a reading). (A) **Sampler replaced.** `typeperf` fixes its `\Process(*)` columns at start, so the test's processes, which start later, had none and outside load could not be computed. This hit the merge-hold readings on the PC too. Step 4 is now a `Get-Counter` loop that expands the wildcard at every sample and writes `nfr033-cpu.csv` in UTC (one row per process per sample, with ID and creating ID, plus the machine total), and it shows the 60 s mean live. On Linux, `pidstat -l` is used. A sampler-alone check with a 20 s busy `node` comes before the first reading on a machine. Step 7 is a measurement block that excludes the test's process tree (traced back to terminal 1's ID) and the Docker VM or `postgres`, and prints (B) and each run's outside mean. 8.3's sampler paragraph points to both. (B) **Per run:** the mean of the samples whose second overlaps the run (revert 3 to 4, preview 1 to 2); a run with none is void. (C) **UTC throughout:** the sampler writes UTC and the log starts with a UTC `started` line. (D) The 60 s mean is computed by both blocks. (E) **Defender counts as outside load** and is not switched off. (F) Tear-down uses `docker exec nfr033-pg psql`, and checks the folder before removing it. (G) Wait for the second "ready to accept connections". (H) The `npm run` claim is dropped; the direct `npx` form is a preference. (I) `cmd /c ... >> log 2>&1` with `NO_COLOR=1` gives UTF-8 without colour codes or a red `NativeCommandError`, and way 2's log copy uses `cmd /c` too. (J) `git rev-parse HEAD` is checked against the named commit. (K) An attempt takes about 2 minutes. (L) The note at the top records the dry run. **C34's meaning is unchanged**: the same counters, exclusions, thresholds and windows; v0.61 states the per-run overlap rule, the (B) window and that Defender and the sampler count, as readings of the existing text |
| 0.60 | 2026-12-23 | **[Records line, records-u.]** DL-962 answer note 2 and C36 (master, `1d7c45ee`): way 2 accepted with amendments. 8.3.1 now carries all of them. The visible-cause list replaces C34's void-for-load rule, on way 2 only. C34 stays for the PC merge holds and for way 1; (i) An error from a time limit is a miss, not a void: the transaction budget, 57014, a pool or connection wait, a lock wait or the runner's timeout. Only a redeploy, restart, crash or non-timing error voids; (ii) A status incident voids only if it was posted for the run's window and names the run's region, or compute, networking or databases. Its title and times go in the record before the next attempt; (iii) A dry run is declared before it starts, on a commit other than the G8 one, and an attempt on the G8 commit is never relabelled a dry run; (iv) The run folder sits outside any folder linked to another project, and `railway status` must show the throwaway project before steps 3, 5, 6, 8 and 11, or the DL stops; (b) The way-2 stall rule: three void attempts on one commit, or the platform not usable for one working day, sends the case to master, and the G8 rule applies; (c) "The same size" on a managed platform: the same plan, workspace and region, the runner at the app service's limits and the database at production's, with each container's processor model and count recorded. If production's limits are later set lower, the reading is retaken at the lower limits before G8; (d) The separate throwaway project is now required, not just recommended; the line "subject to master's confirmation" now reads "DL-962 C36", and the reading of record names the G8 commit |
| 0.59 | 2026-12-23 | **[Records line, records-u.]** Coordinator follow-up on C35. (1) The recommended host, Railway Pro, is managed, so 8.3.1 gains **way 2**: a new throwaway Railway project created for the run and deleted after it, never the hosted preview's project or environment (a project is its own environment and private network, and deleting it cannot reach the preview). It uses a PostgreSQL 17 database service with the two roles and owner `CREATEDB`, and a runner service built from the commit with `NODE_ENV=test`, `STAGING_DB_HOST` set to the project's own private database host, and the verdicts run through `railway ssh`. A table states what it meets: throwaway, the seed, 20 runs, the vacuum and (A) inside the project. It cannot meet the host-level (A), (B), (C) or a chosen processor class (shared hosts, no sampler; C35's "the record says it does not"). **Judgement: a valid reading for a Railway-hosted portal, strict in one direction** (a miss counts, because it cannot be voided for neighbours). It was chosen over the same-size-VM rule because a VM measures a machine production never runs on. "The same size" on Railway is the same workspace, region and per-service CPU and memory limits as production. **Open for master:** the visible-cause void list replaces the void-for-load rule on way 2. (2) The DL is referred to without pronouns in 8.3.1, the 0.58 row and 8.3's G8 line, and the G8 line names way 2 for a Railway production. (3) 8.3.1 is marked **not yet dry-run** (a developer dry-runs way 1 on the development PC under PowerShell). Way 1 fix: `docker rm -f -v`, so the container's data volume goes too |
| 0.58 | 2026-12-23 | **[Records line, records-u.]** C35 (DL-962 answer note: DL-962-Q1 "Decide after hosting"; the DL takes the judged reading). New 8.3.1: the DL's run procedure for NFR-033 (a) and (b) on the hosting machine, while it serves no live portal, or on a machine of its size and processor class. It uses a throwaway PostgreSQL 17 server on `127.0.0.1:58633` started for the run (Docker, or `initdb`/`pg_ctl` in a new folder), never the live portal's or the hosted preview's server. The tests make and drop their own scratch database, and their host guard stays on, with `STAGING_DB_HOST` unset. Three invented passwords are named environment variables only. It uses the full 7e seed, 20 runs, `VACUUM (ANALYZE)` before each, the load ceiling (A) to (C) with `typeperf` or `sar`/`pidstat` (or "no sampler on this platform"), every attempt listed, the stall rule, a tear-down that leaves nothing behind, and the C34 fields to send back |
| 0.57 | 2026-12-23 | **[Records line, records-u.]** Section 10.5 item 2, the architect's ruling on #1202 (AQP-675) at `b78de50b`, whose Stage 6 failed `e2e-shards.test.ts` check 2 at 678 / 678 / 678 / 680 / 676. Cause: Playwright 1.65.0 never splits a test group, and the 4/5 boundary fell on the first test of the 3-test serial group `estimate-review.spec.ts:322-390`. The bound becomes 1 + 2 x (G - 1), with G the pinned width-test count of the largest multi-test group; it must still fail the per-file plant at five shards, shown once in the PR; a group larger than G fails the guard and is ruled here. Not a weakening; the cause check and the 10 % backstop unchanged. Item 13's five-shard line follows |
| 0.56 | 2026-12-23 | **[Records line, records-u.]** DL-962 (5) and C34, for the next head of #1203 (AQP-671): section 8.3 gains the load ceiling declared as C16's non-timing cause, with (A) only the test's PostgreSQL container, (B) 15 % or less over the 60 s before and (C) outside load 15 % or less over each timed run; how the sampler counts outside load; void attempts listed with their causes; the first attempt that meets (A) to (C) is of record and is not re-run; the record of C34; the stall rule (three void attempts or one working day, then master, then the delivery lead, DL-962-Q2); `RUNS` 20 with the 19th value judged and the median reported; `VACUUM (ANALYZE)` before every run outside the timer; what the verdict file changes (the run count, the vacuum, run instants and seed counts in its report; the test never samples load); the judged G8 reading on the production host or a staging VM of its class (DL-962-Q1). Readings 1 and 2 stand. The section 8 row follows |
| 0.55 | 2026-12-23 | **[Records line, records-u.]** DL-960 C17: section 8 gains the NFR-033 row (the CR-03 revert at the NFR-011 volume, p95 5 s or less, and the preview's 2 s budget), and new section 8.3 sets out why the verdict runs alone in `tests/perf/`, the reading rule (C16), the merge hold on C3-3a's and C3-3b's pull requests (C15), the extra-reading rule for any later pull request that touches the revert path (C17), and the review readings (C19). The pull-request path keeps a 15 s regression bound, which is not NFR-033 |
| 0.54 | 2026-12-22 | **[Both lines, reconciled; DL-944.]** Master's ruling DL-944 (3), class R3, and (4). `test-strategy.md` is a union of the records line (records-u, 0.47a and 0.48 to 0.50, last at `f59698c7`) and the master line (`origin/master` `bf9b3a34`: #1100 for 0.48 to 0.53, with ADR-023 decision 12.3.1), on the true content base #714 (`ac4efd4f`). **Git's two real conflicts, as settled.** (1) The header: the Version cell keeps both chains, the records line's then the master line's, above the history they share from 0.47; the Date is 2026-12-22. (2) This change log: every row of both lines is kept, newest number first, and each doubled number (0.48 to 0.50) shows the records-line row, then the master-line row, each tagged with its line and source, with the note above the table. **Everything else merged clean on the true base and is kept from both lines as written:** from the master line, section 10's rule on the one check allowed to be red (0.51, 0.52), section 10.5's removed planner-guard row and its "Guard against silent loss" wording (0.49 to 0.52), and the new section 13 for CR-04, which moves this change log to section 14 (0.48, 0.53); from the records line, section 10.5 item 10's `PARTLY_DESKTOP_ONLY` line (0.47a), item 13 and the item-12 pointers (five shards at three workers, 0.48, 0.49) and section 4's golden-digest sentence (0.50). No statement of one line contradicts the other, so there is no clash to settle. Nothing is renumbered, and no rule changed |
| 0.53 | 2026-12-15 | **[Master line, #1100]** ADR-023 decision 12.3.1 (SQR-585-04, AQP-586): section 13.6, row 14.04. "Audit entry before streaming" becomes the entry in the read's transaction, committed before the file is returned, with no entry and no file when the read, the build, the entry or the commit fails, and 503 for the last two. No new test level or stage. Decisions 12.3.2 (no test: CI's application and database share a host) and 12.3.3 (planner unit tests, listed in ADR-023) add nothing here |
| 0.52 | 2026-12-14 | **[Master line, #1100]** AQP-583 (STORY-14.02): the planner landed on PR #1106. c841d55f deleted `customer-import-planner-guard.spec.ts`, `tests/support/planner-placeholder.ts` and `tests/unit/planner-placeholder-detection.test.ts`; 2015ac62 wired the real planner, removed the 501 placeholder and restored `tests/unit/one-width-tag.test.ts` to thirteen files and 56 tests (confirmed at d192681d; a read of `src/` there finds neither `unplannedImport` nor `IMPORT_PLAN_NOT_BUILT`). **Section 10.5:** the guard row is marked removed, with the allow-list back to thirteen files and 56 tests; the guard paragraph no longer names the file, and states the thirteen files and the 56 pinned tests; the #1106 CI-reading paragraph, its four bullets and the paragraph on the red check holding #1106 are retired, and #1106 is read like any other PR. **Section 10:** the SQR-583-37 ruling stays in force for every PR, in one sentence after the stage table: while CLAUDE.md section 9 (4) holds, the Nightly job `CI feedback time` is the only check allowed to be red, a G8 known item. The 0.49 to 0.51 rows stay as history |
| 0.51 | 2026-12-14 | **[Master line, #1100]** SQR-583-37, the coordinator's decision of 2026-12-14. **Section 10.5, the #1106 CI-reading paragraph gains one line:** the Nightly job `CI feedback time` (`scripts/check-ci-time.ts`) is the only other check allowed to be red while CLAUDE.md section 9 (4) is in force, because it measures the frozen CI-speed work, not the product (red on `master` in every scheduled run from 2026-12-10 to 2026-12-14, latest run 49324189426 on 92c7de1c, and on #1101 and #1106); it is a **G8 known item**. The rest of the rule is unchanged: exactly one failed test beginning `SQR-583-06`, and every other check green, including the Nightly `Sweep, keyboard flows and browsers` |
| 0.50 | 2026-12-15 | **[Records line, records-u `3af49ebe`]** SQR-583-72 (`docs/06-reviews/AQP-583/delta-8.md`, AQP-583, PR #1106). Section 4, after the fixtures table: one sentence that **review is the control** for the CR-04 golden-digest records. A change to a golden digest must be read in review against the base branch, because no test in the run remembers the old value; an automated base-branch CI check is a post-G8 follow-up (GitHub #1117). This records the coordinator's ruling in `project-state.md`; no test, stage or rule changes |
| 0.50 | 2026-12-14 | **[Master line, #1100]** SQR-583-24 (delta review 2 of PR #1106, AQP-583), approved by the coordinator 2026-12-14. **Section 10.5, the #1106 CI-reading paragraph is tightened:** the only acceptable failure is the guard's own, exactly one failed test whose message begins `SQR-583-06`; **any failure attributed to the guard spec under any other title**, such as "Content Security Policy violations" pinned on it by the automatic CSP fixtures of `tests/e2e/support/test.ts` from another spec's `beforeAll` page, **counts as a real failure**. The guard row and the rest of 10.5 are unchanged |
| 0.49 | 2026-12-10 | **[Records line, records-u `4a27156c`]** Records pass for STD-03 and the item-13 pointers (QLT-10 docs PR, before G8). AQP-575 (#1054) squashed as `bfcb4089` on 2026-12-08: five shards at three workers per shard are on `master`. Section 10.5: the "N = 3" rule and the `ci-workflow.test.ts` row of the three-shard guards table, item 12's matrix, workers and pin lines, and item 12's STD-03 bullet point to item 13; item 13's "After the squash" records the merge and its run of record (22.0 / 14.8 / 18.9 / 26.3 / 22.2 minutes, DL-670). Architecture §9.2 (v0.73) now states the layout on `master`. No rule or pass line changes |
| 0.49 | 2026-12-14 | **[Master line, #1100]** AQP-583 (STORY-14.02), PR #1106 at 951f63ff; the coordinator's deliberate red guard for SQR-583-06 and delta-1 SQR-583-19. **Section 10.5 item 2, new row `customer-import-planner-guard.spec.ts`: allowed at one width**, because it is a source check that renders nothing and calls no server, so other widths add nothing; **`retries: 0` for this file is intended**, so the red is never masked as flaky or passed on a retry; **temporary**, removed with `tests/support/planner-placeholder.ts`, its unit test and its allow-list entry by the planner story. The allow-list becomes fourteen files and 57 tests while it exists. The guard paragraph names the file. **New paragraph, how to read CI on #1106:** green means every check is green except this one named test; anything else is a real failure; no bypass, skip, `continue-on-error` or `test.fail()` |
| 0.48 | 2026-12-08 | **[Records line, records-u `42af611d`]** The delivery lead's option (b) on DL-665 (5), recorded in DL-666 (RISK-051), which lifts the §9 (4) freeze for this one change. New section 10.5 item 13: CI workers 4 → 3 per shard and shards 4 → 5 (`[1, 2, 3, 4, 5]`), because Stage 12's per-test load is the common cause of DEF-193, DEF-194, DEF-198, DEF-204, DEF-206 and DEF-207. Invariants: no time-out, retry or assertion change; the 50-minute job limit stays; the fan-in `Stages 1 to 11` covers all five shards through its one needed matrix job. Expected slowest shard about 40 minutes (31 to 40), against 37.9 today. Success is read by QA on DEF-204, DEF-206 and DEF-207 over the next two `master` pushes, with the existing projection. Implementation note: `ci.yml:350` and comments, `playwright.config.ts:29` and comment, three pinning unit tests; nothing else depends on the count; branch protection requires only `Stages 1 to 11` (read back), so it does not change. Items 1 and 12 get pointers |
| 0.48 | 2026-12-13 | **[Master line, #1100]** CR-04, story 14.05 AC-1 (Jira AQP-586, sub-task AQP-635), with ADR-023 and architecture 0.74; a draft that merges first after G8. **New section 13:** invented, generated test data and no committed `.xlsx` (13.1); the unit, integration, security, E2E, round-trip and both-set-up tests of the customer master, import and download, including the password-first reader, the DL-645 (5) reader condition and the full ExcelJS read-back of the format of record (13.2); **NFR-037 measured as server work only, the slowest of 3 runs on the Windows target of record, CI failing only above 30 s** (13.3); risk depth (13.4); CI stages, coverage and review (13.5); the acceptance map by story (13.6). The change log moves to section 14. FR-136 is Later (DL-748) and has no tests |
| 0.47a | 2026-11-25 | **[Records line, records-u `ecc63ad7`]** Patch, no version bump: section 10.5 item 10 gains the `PARTLY_DESKTOP_ONLY` line from DL-387 (3). `workspace-tree-width.spec.ts` is listed beside `shell.spec.ts`; desktop-only cases use the canonical `testInfo.project.name` skip; a skip on configured width is not allowed, because the guard's pattern does not see it |
| 0.47 | 2026-11-24 | ADR-015 Amendment 3.4 (the AQP-312 AC-8 kit failed; the delivery lead chose the full-administrator fallback). Section 10.8: the Pester bullet drops the endpoint. Stage 13 asserts exact ACLs and the absence of every JEA artefact after the install, the update and the rollback, and runs the installed `restore.ps1` as an administrator up to the copy list. "Not tested in CI" now names the full `restore.ps1` run with a pasted key (the NFR-013 rehearsal). Section 9, the A-35 row: as a local administrator, with the account named in the record. Architecture v0.66, change spec S4 to S6; DL-362 |
| 0.46 | 2026-11-19 | Rulings on the architecture questions of STORY-10.09 (AQP-371) and STORY-10.08 (AQP-370); product-owner consistency report 9.7, CR-55 and CR-56. **AQP-371 A-1:** accepted and widened: the Node script of 8.1 is the one tool for NFR-010 and NFR-011, nightly and before release, and k6 is not used (architecture v0.56 section 11). New section 8.2: the nightly job, the staging run from a PC on the network, and the script's environment inputs. The section 8 rows, section 2 and section 10's Pre-release row follow. The export timing row names 07.05's timed run. **AQP-371 OQ-3:** the own-password line of 1,000 ms is feasible while one argon2id operation takes at most about 450 ms on the host. It is measured on the production host (or a staging VM of the same class) before G8: 20 changes in series by an invented user, judged; on the CI runner it is reported only. A miss goes to the delivery lead, and the cost is never set below OWASP's minimum. **AQP-371 OQ-2:** the section 9 NFR-012 row adds the health and prune tests (architecture v0.56 section 5.1). **AQP-370 OQ-1 (a):** new section 10.9. A separate `playwright.sweep.config.ts` and `tests/e2e-sweep/`, and a nightly job that is not required. It runs on the production build with its own database, installs the Firefox and WebKit packages with the 10.6 bounds, and keeps its artefacts 30 days. Only the AC-3 guard runs in the required check (stage 6). Stage 12, its shards, `OWN_WIDTH_FILES` and the one-width guards are unchanged. Whether section 9 item 4 applies is left to master and the orchestrator. Sections 2, 9 and 10 point to it |
| 0.45 | 2026-11-18 | Rulings on STORY-09.01 (AQP-348) AC-9 and STORY-09.07 (AQP-354). Section 4, the CI row of the environments table: Mailpit, already this table's CI mail server and the architecture's tech-stack row since G3, is added by 09.01 as a pinned `services:` entry in the `verify` job only; no new job, no renamed job, the required check `Stages 1 to 11` unchanged. E2E shards get no Mailpit; the 09.07 browser test plants a token row. Whether CLAUDE.md section 9 item 4 covers it is master's call (the architect's reading: it does not, as this is planned test infrastructure of a product story, not a CI-speed or tooling enabler) |
| 0.44 | 2026-11-18 | AQP-308 (STORY-10.03), PR #492 at be76c14, ruled after the change was made. Section 10.5 item 2, new row `metadata.spec.ts`: its three tests run at one width; they read HTTP statuses and head tags from `page.request.get`, never a rendered page, so they read no layout. `tests/unit/one-width-tag.test.ts` pins thirteen files and 56 tests. Also accepted on the same PR: `tests/unit/export-page.test.ts` no longer pins the whole metadata object (the page now also has a description and Open Graph tags), and checks the exact title, no task code and no image; the customer-name and image rules are applied to this page's metadata by `tests/unit/metadata-coverage.test.ts` |
| 0.43 | 2026-11-18 | DL-230 (5)(c), after PR #455 (36b2f16). Section 10.2: the Tool row now names `@lhci/cli` 0.16.1 with Lighthouse 13.6.0, and says that a Lighthouse major upgrade re-takes B0. The Browser row names Playwright 1.65.0 and Chromium 158. The Baseline row records the first B0 (1993.5) and the current one (2594.5, run 44292597690), with `/` at LCP 191 ms and TBT 1 ms on Wi-Fi. It also points to #485, since no key screen is measured yet. No profile, threshold, assertion or comparability rule changes |
| 0.42 | 2026-11-16 | AQP-331 review (QS-01 items for the architect): section 11's "Not measured" table gains `src/worker/export-thread.ts`, the export thread's entry, with why it is not measured (code in a `new Worker()` thread shows 0 %; no logic in it), why it sits outside `src/server` (that tree is never excluded), and what checks it instead. The thread's limits are architecture v0.50 section 4.6 |
| 0.41 | 2026-11-15 | ADR-015 Amendment 3.2 (AQP-311, PR #417): section 10.8 gains the batch-logon right assertions: a `secedit /export` snapshot before the install, exact holders after it (snapshot plus the SID, every other right unchanged), the task run, and a final removal step that restores the snapshot exactly |
| 0.40 | 2026-11-14 | ADR-015 Amendment 2 (STORY-10.04, AQP-310, PR #396): section 10.8 points to the 19 required trust-flow tests, adds three stage 13 steps (a tampered module never loaded, a writable module refused by the update, an existing root refused), and requires Node 22 from `C:\Program Files\nodejs` in the install, never `hostedtoolcache` |
| 0.39 | 2026-11-13 | ADR-015: new section 10.8, stage 13 on `windows-latest` (install from the zip, health and sign-in, Pester tests of backup, clear and restore, JEA endpoint). Staging, NFR-030, A-35 and DL-034 rows read the Windows scripts |
| 0.38 | 2026-11-12 | DL-191 F9 (G6 of AQP-81, PR #341 at c4517e6; PRF-02; brief AQP-81 11706). Section 10.5 item 2, new row `account.spec.ts`: the AC-6 block test runs at one width. It reads a throttle count, message text, an alert's text and a sign-in; it reads no layout or axe, and it presses Enter, not a width-dependent control. The other three tests stay at three widths (the account menu, overflow, 44 px, axe, the `aside` count). The guard paragraph names the file. New paragraph "Where the `account.spec.ts` ruling is applied": in the fix round if this is posted before the push, else #346. The allow-list goes to twelve files and 53 tests, and the two count titles in `one-width-tag.test.ts` are renamed and listed in the Dev Record. No pass line, shard rule or other ruling changes |
| 0.37 | 2026-11-12 | DL-185 condition A (G6 of AQP-276, PR #336; PRF-01 and PRF-02; brief AQP-276 11675). **Section 10.5 item 12, new block "Condition A of DL-185". No pass line moves (5:00, 5:30, 5:15, 20 s, 1.30 times).**<br>• **(a) Suite:** AQP-142 adds 56 instances on H1, not 53. Base (N = 3): 900 + Q + R listed, 876 + Q + R passed. Head (N = 4): 903 + Q + R listed, 879 + Q + R passed. Both hold 891 + Q + R real tests. Q is AQP-142's QA delta; R is 2 if #334 merges first.<br>• **(b) Expected (estimates):** base median 5:40 to 6:00 (H1 measured 5:57); head median 4:50 to 5:15; gain 35 to 50 s; slowest of five about 6:00 to 6:30 and 5:10 to 5:45.<br>• **(c) Exit comparator:** the base's median of five minus the head's median of five is at least 20 s, from the same alternating window. PRF-02's point is accepted as intended. Rejected: a fixed figure; "base also over 5:00".<br>• **(d) Replacements:** a slow host is not replaced (item 9). A queue wait over 20 s on any job is replaced. A Next.js cache that is not an exact hit counts as a DL-128 (4) miss. Samples are five re-run attempts inside the window. At most two replacements per set; a replaced attempt is still read for flaky tests.<br>• **Proposal P-1 (not applied):** a same-day exit for the 5:30 line (up to 5:45, the median line met, gain at least 20 s). It binds only if ruled before T6's first sample.<br>• **STD-03:** goes with the AC-8 record, after #336 merges, by G8 |
| 0.36 | 2026-11-12 | DL-176, DL-178 (6) and DL-167 (2), routed by master (AQP-1 11630; brief 11632).<br>**Section 10.3, the nightly window rule (GitHub #328):**<br>• Only deliverable heads count (`feat/`, `fix/`, `tech-debt/`, `docs/`, `dependabot/`).<br>• Only attempt 1 counts, and only when `Stages 1 to 11` succeeded. A red or cancelled first attempt is replaced by an older run.<br>• The runs API is paged, 100 per page, until 20 runs qualify, with stops at 72 hours and 5 pages.<br>• The floor of 13 stays. Below it, the report is "not a reading".<br>• The report names the window and the runs passed over. The tests for the developer are listed.<br>**Section 10.5, new item 12: the gate-(b) reading taken by hand.**<br>• The reading is 20 runs from 03:02:35Z to 08:28:52Z, every run a cache hit: **median 5:18, p95 5:50**. The run list is in the item.<br>• Every variant also reads over 5:00 (5:16, 5:29).<br>• Both halves of the fourth-shard gate are met, so the rule is applied. Slack has a median of 99.5 s, so a shard sets the path.<br>• Expected gain 30 to 45 s, about 11 % more raw runner time (estimates).<br>• The enabler's contents: the matrix `[1, 2, 3, 4]`, the guards, the shard-4 controls, a median of five of 5:00 or less with a host-draw exit, the 1.30 times cost limit, the order and route, and 2 points.<br>**Section 8 and new section 8.1: the NFR-011 volume check.**<br>• 500 customers × 50 items, seeded through the API on the job's own database.<br>• Customers list read and one-customer read: p95 of 500 ms or less at 25 virtual users, 1 s think time, 1,000 samples. `/masters/customers` on the Wi-Fi profile.<br>• Runs nightly, on demand and at G8. It is not in the required job.<br>• Feasible with no product code. The follow-up is GitHub #330.<br>**New section 10.7, OBS-1:**<br>• Both web servers set `stdout: 'pipe'`. Measured cost: +9 to +14 % log size per shard, no `info` or `error` lines.<br>• The lines are reported, not a pass line. A unit guard is added.<br>• The follow-up is GitHub #331. |
| 0.35 | 2026-11-11 | DL-156 (8) and DL-161 condition D (G6 of AQP-237, PR #250 at 57acbae; brief: AQP-237 comment 11544). **Section 10, Vitest totals of record:** `master` 2891457 (push run 43053208506) reads 2,922 unit, 5,285 full, 778 E2E and 24 skipped. 46f56d6 changed docs only since then. PR #250's fix head (run 43056524392, merge ref d928c6a) reads 3,078 and 5,441, which is +156 / +156 / +0 / +0 (140 + n_u 16, n_s 0). Condition A adds k to both. The squash figure follows DL-161 (7)(c), and `master` 8ebe529 (a Dependabot bump) is read, not assumed. **Section 10, new paragraph: the architecture test's time is a range with a host factor (PRF-01).** It reads 5.2 / 4.1 s, 4.4 / 3.4 s, 10.5 / 10.6 s (slow runner) and 7.7 s (control B), which is 4.4 to 10.5 s observed in stage 6 and 4.5 to 9.9 s normalised. reviewer-performance's attribution is accepted: about half is host speed, a residue of 1.2 to 1.5 times is unassigned, the local A/B shows no change (5.3 against 5.5 s), and the file ran last in stage 6. AC-5's 10 s line means the program build, and CI's file time is its upper bound. The PRF-03 trigger is DL-161 (4). No wall-clock limit is added to the test. **Section 10.5, new item 11:** the main job's slack (slowest shard minus `Stages 1 to 11b`) is reported beside every posted path. It read 101 to 139 s on eight runs and 8 s on 43056524392. It is not a pass line. A median-of-five slack of 20 s or less sends the next CI-time proposal to the main job before a fourth shard. No gate, FR, NFR or dependency change |
| 0.34 | 2026-11-11 | Items routed to the architect by DL-150 (6) (G6 of tech-debt #119, PR #235; brief AQP-142 comment 11485). **Section 10, G12 scope (QLT-13 of AQP-130):** `tests/support/spec-access.ts` and `tests/support/route-calls.ts` join it, with a sentence that adding a row for a new route is not a weakening. DL-144 (3) set this "at the latest before the #119 PR's G6"; that point was missed, and DL-150 re-set it to the next change, at the latest before AQP-142's G6. Reviewers already treated both files as in scope, so no past review is reopened. **Section 10, Vitest totals of record:** 2,914 and 5,237 on `master` b3403e3 (push run 43004280872), and 5,277 with #235 (+40 generated `engineer-import-rule` cases). The total the #235 reviews quoted, 5,231 to 5,271, was on the PR's older base ffc280b; nothing in this document had quoted a current total, so no figure is replaced. The per-file formula (20 per blocked repository file, 8 per blocked service file, today) is added. **Not changed:** section 10.5 item 9. RISK-023 is 8 (DL-151) and the fourth-shard gate is half met (median of five on b3403e3, 5:34); the other half is the first nightly after b3403e3, and the architect applies item 9's rule only when that reading is posted. No guard, stage, configuration or count rule changes |
| 0.33 | 2026-11-10 | Section 10.5, new item 10, on CI run 42951532964 (eb61fa0 on PR #195 failed `own-width-files.test.ts:80` once AQP-244 was in the merge ref; brief AQP-130 comment 11442). **The flagged line is the "(e)" sticky-column test** (it sets 1024 px itself), not QLT-04's latest-read test, which runs at three widths. **Ruling:** move that one test, with its title and body unchanged, into `masters-table-actions.spec.ts`, the ruled own-width file for masters-table geometry, which already covers Treatment / Color. Move `actionsOf` to `support/treatments.ts`, keep the inline skip until #195 takes `master`, and add the test at the end of the file so that DL-144 (6)(d)'s separate-regions condition holds. No change to `OWN_WIDTH_FILES`, `RULED_OWN_WIDTH_FILES`, `PARTLY_DESKTOP_ONLY`, the `@one-width` list or the config. **Rejected:** `PARTLY_DESKTOP_ONLY` (whole-file exemption, QLT-01's blind spot, and a file not on the branch), a new ruled file (heavier, and it edits files the branch lacks), `@one-width` (the test reads layout), a viewport-width gate (evades the scan) and three-width runs (they change what G6 approved). **Counts:** E2E passed total 778; only skipped entries fall (2 from this change); per-shard counts are reported only. No CI-time effect and no median of five. **Route:** master reads the commit at G7 with no review round (DL-047), on five checks; anything beyond them goes to a narrow reviewer-quality re-review. No NFR, dependency or code change |
| 0.32 | 2026-11-10 | Section 10.5 item 9, on master's DL-137 and reviewer-performance's PRF-01 and PRF-02 (AQP-244 comments 11374 and 11376). **The 35 s balance line is withdrawn:** the standard error of its statistic is about 40 to 70 s, and the same runs read 16, 29, 46 or 68 s depending on the statistic. **Balance is reported, never a pass line,** in three parts: counts; per-shard step time with how often each shard ends last; and host-free work from a per-job host factor and per-test cost fit. **A balance story is worth it only** when the heaviest shard is at least 80 s of host-free work above the mean (about 20 s of path) and ends last in at least three of five runs; today it is 46 s. **Corrected:** v0.31 said the step times refuted the model's premise; PRF-01's fit shows the premise holds and host draw distorted the input. The cut is kept for its structural value and is not credited with the path under 5:00. The skip marker is file-level (QLT-01). AC-3 (c) is to become reported only, for the product-owner. No re-measure, NFR, dependency or code change |
| 0.31 | 2026-11-10 | Section 10.5 item 9, AQP-244's result and the AC-3 (c) ruling (PR #166 at 953b8ca; developer comment 11364). Five hit runs per side: the base median is 4:41 (slowest 5:17) and the head's 4:37 (slowest 4:52), with billed minutes 0.95 times the base's. Per shard, active tests went from 207 / 204 / 245 to 225 / 222 / 209. Summed test time max minus mean fell from 26 s to 16 s, and step times from 8 s to 6 s. The modelled sum on today's suite is 68 s. **The measured reading governs.** The model assumes a test's time is independent of its shard and position, which the head's step times refute, so it is reported, not judged. **The cut is kept.** Later shard-balance changes are judged on measured step times and summed seconds (medians of five). AC-3 (c) wording is proposed to the product-owner. No NFR, dependency or code change |
| 0.30 | 2026-11-10 | Section 10.5, new item 9, AQP-244's stop-and-decide ruling on the developer's AC-1 (comment 11338). **AC-2:** the condition is not met on the hit runs (6 s; model 19 s), and item 8's option (1) is withdrawn because it makes shard 3 worse. The cut is `OWN_WIDTH_FILES` (`aqp-234-qa.spec.ts`, `masters-table-actions.spec.ts`), added to `testIgnore` in `mobile` and `tablet`; each test still runs once in `desktop`. Expected about 12 s (0 to 18 s), with source-scan and list guards and a ruling needed to add a file. Rejected: `PWTEST_SHARD_WEIGHTS` (internal variable, refused; architecture v0.34 section 8), a custom time-aware split, and a fourth shard now. **AC-3:** 5:00 and 5:30 become absolute ceilings. AC wording is proposed to the product-owner: a base read after DEF-023 merges; the head-against-base difference reported, not judged; the cut shown by count and modelled time (at most 35 s); a host-draw exit for the 5:00 line. **AC-4:** host speed is recorded as outside the repository. **AC-5:** the median of five full hit runs for every single-commit reading against 5:00 or 5:30, with the nightly unchanged. **RISK-023:** the trigger restated. **Fourth shard:** due only on a median of five on `master` and a nightly median both over 5:00; at most 1.30 times billed and raw minutes; a fifth is not pre-ruled. Items 1, 5 and 8 carry pointers. No NFR, dependency or code change |
| 0.29 | 2026-11-10 | Section 10.5, G6 of AQP-243 (DL-128 (7)), AC-8 record part 1. Item 3: the miss rule of stage 12a extended to the `node_modules` cache (DL-128 (4)). Item 7: the key's `node-modules-v<N>` format number, when N is raised and why forgetting fails safe (STD-07, QLT-05, accepted); the AC-2 window named by its steps, without `Use the pinned npm` on both sides, matching the base it was measured against (QLT-06; no pass line or code change); `setup-node`'s `cache: npm` removed by its own story after AQP-244 merges, with the change, pass line and exit (PRF-04); the RISK-023 reading rule for `miss` and `fallback` runs, the expected misses and no `ci.yml` change (PRF-05); a bad entry is deleted only with the delivery lead's approval, or N is raised (DL-128 (5)). Part 2 (result and fourth shard) after the merge. No NFR or dependency change |
| 0.28 | 2026-11-09 | Section 10.5, two DoR follow-ups from the product-owner (AQP-243 11268, AQP-244 11270). Item 7 (AQP-243 A-2, default confirmed and extended): the `node_modules` cache key adds `NPM_VERSION` and hashes `package.json` and `.npmrc` with `package-lock.json`, because the install-script allow-list is outside the lockfile. Item 8 (AQP-244 AC-1, confirmed): past per-test durations come from the `list` reporter lines in the raw job logs, with three stated limits (not-attributed time, parallel workers, log retention); the throwaway-PR run stays the fallback. No AC, figure or estimate changes. Architecture v0.32 |
| 0.27 | 2026-11-09 | Section 10.5, items 6 to 8 (PRD v0.21 13.16, release plan v0.21 3.14, DL-123 (d)). The RISK-023 trigger fired early: run 42733858791 on 7b1cf7f gave 5:53, 4:53 and 6:14 (median 5:53), with per-job figures from `gh api` and the job logs. Host speed varies on one image (`npm ci` 41 to 74 s; the same shard 30 to 50 % slower on a slow host), and shard 3 ends last in 3 of 3, 29 to 45 s above the shard mean. STORY-10.19 (AQP-243): 3 points; the `node_modules` cache mechanism (exact key, no `restore-keys`, integrity fallback); AC-2 "install plus generate" defined; AC-4 corrected from "20 s in each job" to a pooled median of 12 job runs at least 20 s lower with no job worse; AC-3 (c) confirmed by GitHub's ref scoping; a per-job host line proposed for AC-5. STORY-10.20 (AQP-244): 3 points; median at most 5:00 and slowest at most 5:30 confirmed; per-test durations added to AC-1; the cut named conditionally (re-home `@one-width` files, then a time-aware split, then a fourth shard); the AC-5 reading rule deferred to AC-1's numbers; the 2.5 times guard restated as 1.30 times billed against the same-day three-shard base |
| 0.26 | 2026-11-09 | Section 10.5, G6 of AQP-227 (PR #124), DL-117 condition 7; AQP-227 QLT-01, QLT-02, STD-01, PRF-01 to PRF-05. **Balance guard corrected:** `e2e-shards.test.ts` asserts the cause (`fullyParallel: true`) and the effect (width-test counts differ by at most one, or a looser bound that still fails the 163 / 156 / 148 plant); the 10 % assertion stays as a gross-imbalance backstop, and v0.25's claim that it catches a per-file split is withdrawn (4.9 % passes). **AC-1 pin:** the whole `strategy` block is anchored, so `include`, `exclude` or `max-parallel` fails it. **Result:** median path 4:37; the path is the slowest shard (mean 4:26) plus about 7 s, so planning uses the slowest shard; steadier at N = 3 (about 10 s against 79 s), not 1:30 shorter. **Headroom:** 53 s to the 5:30 trigger (46 s from the worst run), about two stories, expected to fire at or after AQP-142, replacing "three to four stories from about 4:15". **Fourth shard:** `Stages 1 to 11b` at 2:47 to 4:08 (median 4:00) nearly binds; a fourth shard saves about 15 to 25 s for about 22 % more runner time, replacing "40 s at most"; the set-up cut stays first, with the install measured at 38 to 66 s per job and the PRF-04 job-summary line. Duration weighting confirmed not worth it (PRF-02). No NFR, AC or pin count changes |
| 0.25 | 2026-11-08 | Section 10.5, three shards for the enabler story, presumed STORY-10.17 (DL-116; PRD v0.20 13.15; release plan v0.20 3.13; AQP-122 PRF-02, PRF-08). **N = 3** in the matrix only, with Playwright's count split and no duration weighting. **Guards:** `e2e-shards` unchanged plus a count-balance assertion; the `ci-workflow` AC-1 pin goes to exactly `[1, 2, 3]`; `ci-fan-in` and the measure code unchanged; branch protection read back; live controls with the fault in shard 3. **Measure:** three full runs of the head (attempt 1 plus two full re-runs; "first-attempt" read this way), median at most 4:45, confirmed; expected 4:05 to 4:30. **Guard:** billed minutes at most 1.60 times the two-shard base (2.5 times the one-job figure); the 2.2 times estimate is corrected to about 1.6 times raw and 1.9 times billed. **Next trigger:** a first attempt of 5:30 or more confirmed by a median of three, or a nightly median over 5:30; then cut the set-up, then a fourth shard, then nothing more. **Points:** 2, confirmed; the DL-115 earlier trigger is withdrawn. **`@one-width` rulings:** `canary-scan.spec.ts` stays at three widths, because the browser-fetched set depends on width (#116 PRF-06); three `process-master.spec.ts` tests (AQP-113) and two `materials.spec.ts` tests (AQP-122 PRF-03, plus the filter test) go to one width, in one test-only commit after the shard story, with the pins going from 47 to 52 tests and from 9 to 11 files. **Section 10:** the G12 review rule (DL-114) |
| 0.24 | 2026-11-06 | Section 10.6 (QLT-95, master 11114): a dead mirror fails at `apt-get update`. `--error-on=any` is adopted only against an isolated apt view (a temporary sources directory with the one Ubuntu mirror being tried, `Signed-By` kept, a private lists directory), used by all three apt commands. Third-party sources are never read and the system sources are not edited. Six unit tests named |
| 0.23 | 2026-11-06 | Section 10.6 (CR-49, CR-50; AQP-216). A healthy miss in 90 s or less, assuming a browser-cache hit (`CACHE_EPOCH` forces only a `.deb` miss); the fallback in 4 minutes or less, assuming a healthy fallback mirror; three failed tries inside 8 minutes. Evidence per DL-105: a branch save then hit and a mirror control on a throwaway pull request; the master-scope proof recorded after the merge without holding Done |
| 0.22 | 2026-11-06 | Section 10.5 (AQP-74): `audit-production.spec.ts` at one width; six `audit.spec.ts` tests at one width, both "Show more entries" tests at three; a test counting `:visible` entries stays at one width only if its subject is a rule the representation does not change and the representations are covered at three widths elsewhere. Section 10.6 (AQP-216): a failed `apt-get update` ends the try at once; if the parser finds no command, fall back to the bounded AQP-206 path |
| 0.21 | 2026-11-06 | Section 10.6: follow-ups #93 and #99 (AQP-208 G6, master 11071). A nightly job on `master`, on the same runner label as CI, warms the stage 12a keys every branch can read; the Lighthouse job uses the same script and key formula on its own image. On a miss, the download is bounded with `timeout` on `apt-get install --download-only` (90 s; update 45 s), with up to three tries, the second and third on `archive.ubuntu.com`, then an offline install. One fix, 3 points |
| 0.20 | 2026-11-06 | Section 10.5: the one-width definition takes in a client rule with the same result at every width. `aqp-65-qa.spec.ts` joins the allow-list for one test, "[AQP-65 AC-1] edit with no change closes the dialog and sends no request"; the off-screen notice test stays at three widths (AQP-65 G7, master 11045) |
| 0.19 | 2026-11-05 | AQP-208 (CR-44 to CR-46). Section 10.3: a run is measured from its first job's start to the end of the job named `Stages 1 to 11`; the 9-minute line's lasting wording, as decided by master in DL-103. Section 10.5: the renamed job `Stages 1 to 11b` and the shards start together (no `needs`); the fan-in needs all and fails unless all succeeded; `setup` runs once per shard and the union check covers the width projects; three shards on the same pull request if its median misses 6:00, then BLOCKED; the next step after this one |
| 0.18 | 2026-11-05 | Section 10.5: AQP-199 result (job -12 %, stage 12 -20 %, CPU-bound at 4 workers; 3 workers not expected to do better). Order: AQP-199 merges as built with its targets restated, then the DEF-015 fix (the main p95 driver), then the shard step as its own story (3 points; two self-building shards; fan-in `Stages 1 to 11`). Estimated effects stated. `users-production.spec.ts` at one width and `users.spec.ts` split, for AQP-65 |
| 0.17 | 2026-11-05 | New section 10.6 (DEF-015, DL-100). The `.deb` system packages are cached by runner image and Playwright version and installed with `dpkg -i` on a hit. On a miss, apt is bounded (20 s timeout, 3 retries) and the step has `timeout-minutes: 8`. The browser cache is kept, keyed on the Playwright version, replacing the 2026-11-03 removal note. Stage 12a is split from stage 12. The container image and a timeout alone are rejected. One job, name unchanged; 2 points |
| 0.16 | 2026-11-05 | CR-43: section 10.3 quotes the AC-7 line exactly ("the shard step of test strategy 10.5"); the section 2 E2E row and the stage 12 row point to the `@one-width` exceptions of section 10.5. Section 10.3: the 9-minute line is written whenever the p95 is over 540 s, with no merge detection, and the step reports the oldest and newest runs it used (CR-42). Section 10.5: "focus order" defined; a programmatic focus move to one element reads no layout. New section 10.5 (AQP-199, DL-095, RISK-023). Stage 12 runs with 4 workers in CI, with dev-server routes warmed in set-up. Tests that read no layout are tagged `@one-width` and run in `desktop` only; the per-spec ruling covers four files, guarded by a unit test. One required job, name unchanged; section 10.3 unchanged. Shard jobs with a fan-in job named `Stages 1 to 11` are the next step if the p95 stays over 9 minutes |
| 0.15 | 2026-11-04 | Ruling on AQP-38 (PR #58; architecture v0.16). Section 10: the production check of `/design-system` moves to stage 12, `tests/e2e/production-routes.spec.ts`, with stage 9 kept for a wrong prerendered status or an unreadable build. That spec joins the canary and role-matrix tests as never quarantined |
| 0.14 | 2026-11-03 | Section 10: master's rule that tests do not depend on machine load (DL-057, GitHub #24): heavy set-up in its own hook, the hook timeout set once in `vitest.config.ts`, no wall-clock limit in a unit test, and CI as the reference run. Section 10.1: the not-found page is measured at an unused path, must answer 404 and is the row `not-found` (product-owner, AQP-169). Section 10.2: the path-limited `pull_request` trigger of `nightly.yml` (AQP-169 A-2). Section 10.4: the baseline at STORY-10.10's G7 (DL-058) |
| 0.13 | 2026-11-03 | PRD NFR-009 (AQP-1 comments 10712, 10713; GitHub #36; RISK-020). Section 8: the office Wi-Fi pass/fail profile, Slow 4G as report only, the median of 5 runs, and three NFR-009 rows. Section 2: the JS budget on every pull request. Section 10: step 11b (the JS budget), nightly and pre-release rows, and new sections 10.1 (JS budget check, with its calibration on `6f66b97`), 10.2 (the Lighthouse reference run: hardware, browser, settings, assertions, `benchmarkIndex`), 10.3 (CI feedback time, PROPOSED) and 10.4 (who builds it: proposed STORY-10.10, done before 02.01 reaches G6) |
| 0.12 | 2026-11-03 | SPEC v1.13, D-38 to D-40. Section 9, A-1 seed items: 15 rows with their units; `Plating-rate-per-sqin` referenced by no seed formula; the `{{mat:<key>}}` set checked. Section 6: the canary covers all 15 rates and Material-Scrap-Rate, and the forbidden list adds the two other `Material-*` operand names and `{{mat:`. No value recorded |
| 0.11 | 2026-11-02 | G6 of AQP-27, QLT-05. Stage 6 measures pure code on unit tests and keeps the 95 % and 100 % gates. Stage 11 runs every Vitest level with coverage in one run and decides the whole-package and changed-code gates. `src/server/**` stays measured. `src/components/**` and `src/worker/main.ts` join the exclusions, with what checks them. `tests/acceptance` joins stage 11. The seed configuration's line target goes, and `src/lib/estimate/validation` is named as `validation.ts` |
| 0.10 | 2026-11-02 | G4 attempt 1, remediations 5, 6, 8. Engineer on a Lead or Admin route: 403, not "403 or 404"; the cancel and remove row follows. `clear-copies.sh` and the seed items added to section 9 |
| 0.9 | 2026-11-02 | AQP-1 comments 10559, 10560. The Admin runs the restore rehearsal from the README alone. `restore.sh` failure paths and the limited account added. The export test also shows only the download is refused |
| 0.8 | 2026-11-02 | AQP-1 comments 10546 to 10554. Export refused at `none` as well. Tests added for cancel and remove, the rate notice, picture optional and the Last backup line. NFR-013: free-space check, a named restorer, and stated as holding on a healthy server only. Step-up: six actions |
| 0.7 | 2026-11-02 | The quantity rule (AQP-26), Q-35 (b) and Q-41. Section 5 rewritten: H is typed for the whole order, BL is `SUM(BG)`, and a parent shows only its own row. CE-1 typed 2, 6, 24 gives 30. CE-2 is their 840, with 316 on three levels and 660 as a mistyped count. CE-9: a 0 affects only its own row and every 0 warns, with one code. CE-11: a move leaves BL alone. CE-12 keeps 15, 5, 17 and 1000. The other cases are retyped as whole-order counts. The quantity-step tests, `own-quantity-once`, `no-rollup-of-rollup`, `export-reads-outputs`, `no-recursion` and the closed-form oracle are retired; `quantity-in-one-formula`, `bl-is-sum-bg` and `no-rolled-up-figure` are new. Section 5.6: the Q-39 controls go. Section 9 follows: no Σ figure or item total; for Q-37, every calculated value clears, the download is refused while cleared, and the approved price stays. Values re-run through a throwaway script on 2026-11-02 |
| 0.6 | 2026-11-02 | Q-38 "Yes" (AQP-15 comment 10527): CE-9 covers every 0, variants E and F now warn with `QTY_ZERO_NO_PARTS_BELOW`, variant G added, the open point removed. A top-level item's own 0 warns (A-27). **Correction to v0.5 (DL-024):** CE-2 no longer says "Confirmed by Q-35 (a)", and only CE-12 variants A, B and D carry their number. ASSUMPTION-51 is retired (D-21), so no case cites it. **Q-39 unresolved (660, then a count of 12 brackets; rupee total being confirmed):** the rule is frozen, and CE-1 and CE-2 are marked unconfirmed with 30 and 316 kept. Section 5.6: control 1 met for CE-12 only, control 1a for Q-39, a `basis` on CE-1 and CE-2, G7 refuses them while unconfirmed, and a list of the cases that hang on the same answer. Section 10 names STORY-10.01 (CR-11). Values re-run through a throwaway script on 2026-11-02 |
| 0.5 | 2026-11-01 | The delivery lead's answers. CE-9 rewritten for Warn (AQP-15 comment 10511), with six tree variants and levels for the acknowledgement, a stale acknowledgement, what is recorded and what the Lead sees; the DL-013 block is gone. Warning path added to the canary scan (section 6). Variants E and F pin a part with nothing below it, which stays unanswered. Q-35 (a) answered 1000 (AQP-14 comment 10510): ASSUMPTION-51 confirmed, CE-2 asserted at 316, CE-12 at 15, 5 and 17, with new variant D carrying their example at 1000. The other reading is now a named wrong answer. Section 5.6 control 1 met. Values re-run through a throwaway script on 2026-11-01 |
| 0.4 | 2026-11-01 | G3 condition 14. CE-12 added: a childless top-level item at quantity above 1. CE-9 rewritten for DL-013: never pending, block as fallback. CE-2 no longer `it.todo`; new section 5.6 and test `quantity-cases-complete` stop it, or CE-12, staying pending at G7. Tests added from the UX v0.3 reconciliation: single-piece product while cleared, Lead data by state, footer and notice row by number, reason in no cell, Specific Gravity on the server, sender refusal. PRD v0.7: temporary password, four step-up actions, sign-in `noindex`. BM added to the system fields |
