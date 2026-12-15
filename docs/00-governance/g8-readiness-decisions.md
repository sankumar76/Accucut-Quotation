# G8 readiness: the freeze and the delivery lead's decisions

| Field | Value |
|---|---|
| Owner | master |
| Date | 2026-12-03 (Thu) |
| Read against | `origin/master` **e2483eb6** (#910, 3 Dec); records-u at d72111d0 (decision log to DL-531, risk register, project state, release plan 0.62, test plan 0.3.212); GitHub open PRs and issue states (`gh`, read only); Jira AQP-1 latest comments (13857 is the brief), AQP-530 |
| Record | **DL-532** (decision log) |
| Purpose | (1) The freeze state, with a ruling on every open PR. (2) The delivery lead's decisions before G8, written so that the coordinator can ask them **one at a time**. |
| Dates | Install rehearsal Fri 4 Dec. End review and full regression from Thu 3 Dec. G8 recommendation about Mon 7 Dec (range 6 to 9 Dec). |

---

## Part 1. Freeze state (DL-532)

### 1.1 #727 and the cut-off

- **#727 (AQP-426, the resizable parts tree re-land) merged on 25 Nov 2026 at 12:13Z as `0244e930`** (checked with `gh pr view 727`). The delivery lead chose "merge now" (DL-397). The Thu 3 Dec one-PR exception of DL-395 lapsed with that choice, and every PR had the end-of-Wed-2-Dec cut-off (DL-370 (E)).
- **#904, #905 and #907 merged on 2 Dec**, inside the cut-off (DL-528 C6, DL-529 C6).
- **#910 (AQP-530, DEF-164) merged on Thu 3 Dec at 15:11Z as `e2483eb6`, after the cut-off, with no master ruling on record.** It fixes a logged, customer-visible defect (DEF-164, Sev-3, filed the same morning on the delivery lead's report), its required CI was fully green, and the orchestrator's Jira note (AQP-530 13855) says the canary-scan change was reviewed and not weakened. **Master admits it after the fact under the freeze rule below (rule F1, a logged defect fix).** It is not a precedent for skipping the ruling. Two things are owed on it: QA verifies AC-A to AC-J in the regression, and reviewer-performance confirms that the Nightly Lighthouse change in #910 (the reported page moved from `/` to `/about`) neither removes a key screen nor raises a threshold.

**The frozen head is `e2483eb6`.** The end review, the full regression and the Fri 4 Dec rehearsal all run on it.

### 1.2 The freeze rule now in force

Until the delivery lead signs G8:

| # | Rule |
|---|---|
| F1 | **Nothing new merges into `master` unless it fixes a finding or a defect raised in the end review, the full regression or the install rehearsal.** A defect that is already open and blocks a G8 condition's evidence counts too (for example DEF-165, section 1.4). |
| F2 | The PR's diff holds only that fix. Its required CI is fully green at 0 behind, and it is squashed with `--match-head-commit` (DL-361). Critical areas (sign-in and passwords, NFR-002 cost visibility, approvals and step-up, anything that can lose or corrupt data) also get the §9 item 2 combined review before the squash. |
| F3 | **A fix PR comes to master before it merges**, and master rules the same day whether the regression, the rehearsal or both are repeated on the new head (DL-408 (b)). This is pre-ruled for one case: a diff with no path under `src/`, `prisma/`, `deploy/`, `package.json`, `package-lock.json` or `next.config.*` does not repeat either one. Its own run of record and the first `master` push after it are enough. |
| F4 | Docs-only PRs (`docs/**` only) may still merge under docs-auto, because they do not change the build. That includes records-u and the G8-C-UX05 hand-over. |
| F5 | **Not allowed before G8:** Dependabot PRs (part 2, decision 3), new scope, Minor polish, follow-ups, and CI-speed or tooling changes (§9 item 4), unless the delivery lead says otherwise in writing. |
| F6 | A Sev-3 or Sev-4 found in the regression is fixed before G8 only if master marks it "fix before G8". Otherwise it is listed at G8 and goes to the first update. |

### 1.3 Rulings on the open non-Dependabot PRs

| PR | Ruling | Rule | What is needed |
|---|---|---|---|
| **#836** AQP-441, DEF-085, the Engineer's form seeded as server props (draft, head 817fbd3f, last CI cancelled or red) | **Park until after G8. Do not merge or run CI before G8.** | DL-485 ("do not merge before G8"); F1 (it fixes no end-review finding; DEF-085 is a Sev-3 Test that the delivery lead already accepted for G8, DL-395 and DL-397) | After G8: redesign the Engineer seed so that it meets DL-469 (d) (the first row press at 53 rows no slower than `master`, and TBT no higher), rebase on `master`, a fresh run of record, the combined review delta, and lane 3's timed proof. **G8-C-ENGGHOST is not met.** It goes to G8 as open and named (the Engineer's first wait shows bare bars, UX-DEV-1), with no new decision needed (DL-474 (c)). It is listed in decision 5. |
| **#801** G-MD-1, the first-use row in the Windows install guide (draft, `deploy/windows/README.md` plus one unit test, green on 27 Nov, now behind) | **Merge before G8. Aim to merge before the Fri 4 Dec rehearsal, but it does not block the rehearsal.** | F1: it fixes a recorded gap. G-MD-1 was due before the freeze (PRD 13.30 item 2, after DL-431 parked FR-114), and KG-8's workaround points to this README step. Without it the install guide does not say that a rate left at 0 prices at 0. F3: `deploy/` is touched, but only a README and a test, so the regression and the rehearsal are not repeated for it. | Update the branch to `master`. Get a fully green run at 0 behind. Check that the files are exactly the two, and that the test still rejects every digit except the allowed ones (no rate or price in a public repository, DL-008). Mark it ready, then squash. If it lands after the rehearsal's package is built, the rehearsal operator follows the row's text from the PR. It is a manual Admin step, so the rehearsal is not repeated. |
| **#794** AQP-383, DEF-053 step 1 diagnostic: timing lines in `users.spec.ts` (draft, "not the fix") | **Close unmerged and keep the branch.** | F1: a diagnostic is not a fix. DEF-053 was closed on its proof on 27 Nov (DL-444 (C)), so its cause step is finished. | The orchestrator closes it with a link to DL-444 and this entry. G8-C-DEF053's final-regression rule stays (DL-369). The branch can be reopened after G8 if that rule ever fires. |
| **#632** Next 16.4.6 and Vitest 5.1 (supersedes #476) | **Park until after G8. Do not merge.** | Already decided: T3's fallback, which the delivery lead agreed (DL-320 (6), DL-344). The release ships on Next 16.4.5 and Vitest 5.0.5. 16.4.6 has no security fix (DL-320 (1), and `g8-c-nextadv.md`). F5. | After G8, in the first update, one batch: #632 on a fresh fully green run (DEF-074's tablet `estimate-form:188` reading checked again), then #476 closed as superseded, and #893 folded in (part 2, decision 3). No delivery-lead question is needed for #632 itself. |

### 1.4 The in-flight DEF-165 harness PR (AQP-531, GitHub #911): allowed under F1

DEF-165 (Sev-2, provisional, type Test, product not excluded for the 422) has kept the Nightly "Capacity and latency" and "Lighthouse reference run" jobs red since 1 Dec. While it lasts there is **no NFR-009, NFR-010 or NFR-011 reading at the frozen head**, and G8-C-NFR9 and G8-C-PRF811-NFR9 need exactly those readings. Fixing it is therefore allowed, on these terms:

1. **Scope:** the harness only. That means `lighthouserc.cjs` (the fifth key screen must point at a Part row of `Q-2099-0002` that has cost details), `scripts/seed-lighthouse-data.ts`, the load script, and their unit tests (`tests/unit/lighthouserc.test.ts`, `tests/unit/lighthouse-data.test.ts`). **If the 422 (CALCULATE_BLOCKED) turns out to need a `src/` change, the PR stops and comes to master first.** That would be a product fix under F2 and F3, and it would touch the calculation chain, so the combined review applies.
2. **Nothing loosened** (DEF-165 AC-D): no job, step or check removed, no threshold raised, no `continue-on-error` or `if:` added, and the required checks unchanged. The Calculate rule and the load run's expectation of 200 are not weakened.
3. **Proof:** a Nightly on `master` (workflow_dispatch or the next scheduled night) with both jobs green and their figures printed (AC-A). QA records the figures in the regression summary, with the run ID and head (AC-E).
4. **F3 applies as pre-ruled:** a harness-only diff does not repeat the regression or the rehearsal.
5. **Timing:** the readings feed decision 4. If no green Nightly exists by the end of **Sat 5 Dec**, trigger T5 fires (part 2).

---

## Part 2. Decisions for the delivery lead before G8

**How to ask:** one question at a time, in this order. Each option gives its cost. The coordinator does not supply pre-written reply text. Master records each answer as a DL entry and checks it against the session log (DL-007).

| # | Question, in plain words | Options (**recommended** in bold) | Reference | Needed by |
|---|---|---|---|---|
| **1** | **CR-02 assumptions.** The five changes the customer asked for on 30 Nov were built on nine working assumptions (A1, A1b, A2, A2b, A3, A4, A4b, A5, A5b) and three notes. One note matters most: **the "With formulas" Excel tab shows rates, exchange rates and material figures to anyone the file is forwarded to** (QLT-14). Will you get the customer's confirmation before G8? | **A: Yes. Send the customer the list now and record their reply before G8. If they correct an assumption, master rules whether it is a defect fix (F1) or a change after G8.** B: No. G8 goes ahead with them unconfirmed. The recommendation names each one as the build's basis, beside RISK-040 (CR-02's minimal testing). | OQ-PM-19 (PRD 6.6); DL-520 (4); RISK-040 | Ask **now**, because the customer needs time. Reply by **Sat 5 Dec**. |
| **2** | **The one real iPhone or iPad check.** The fix that stops typed text being lost after a row link and Back (DEF-152) is proven in desktop browsers and in Safari's engine on the PC, but not yet on a real iPhone or iPad. QA has written two short steps (E1, E2, about 15 minutes, invented data only). Will you run them? | **A: Yes. You run E1 and E2 on a real iPhone or iPad in Safari by Sat 5 Dec, then QA reads the result and you sign the line. The Railway preview (e4d7e6dd) or the local demo is fine: the leave guard has not changed since then.** B: No. G8 goes without it. DEF-152 stays open, and you accept in writing that iPhone and iPad Safari are unproven for this guard. Master advises against B, because a failure would be a Sev-1 (typed text lost). *(Clarified 15 Dec, DL-795: ONE device, an iPhone or an iPad, passing E1 and E2 meets it; a second device is extra evidence; a FAIL on any device that is run binds G8. DL-713's "iPhone and iPad" was a description, not a wider condition.)* | G8-C-DEF152-IOS; DL-482 (4)(c), DL-487, DL-495; NFR-019; test plan §D | **Sat 5 Dec** |
| **3** | **The dependency update PRs.** Eight automatic or library update PRs are open. None fixes a defect or a security flaw in this release, and merging any of them now would invalidate the final tests. What should happen to them? | **A: Accept master's recommendation for each one (table below): none before G8, close #892 and #893, the rest in the first update after G8.** B: Decide them one by one. | DL-119, DL-127, DL-163, DL-344, DL-360; F5 | **Fri 4 Dec** (before the regression's run of record) |
| **4** | **NOT FIRED, FINAL. Not asked (DL-719 (2), 10 Dec).** The reference-runner reading at H1 (`e441cb92`, run 48479708495), Prepared, median of 5: 1 row LCP 281 ms / TBT 28 ms, 53 rows LCP 305 ms / TBT 8 ms. Every run is within the limits (worst TBT 104 ms). The validity check passes (records `2873c7c2`), and the five key screens pass at H1 (run 48479424231). The earlier forecast that it would fire came from the PC readings (DL-515), which the reference runner does not confirm. The wording below is kept as it was asked for the record. *(Was: ask when the reading arrives, expected Sat 5 Dec after DEF-165's fix; expected to fire.)* **Speed of the Lead's review page.** On the agreed phone speed profile, the Lead's review page is measured as busy for longer than the 200 ms target (NFR-009). The cause is the editor you accepted on 28 Nov (master's own 53-row reading was 2,096 ms, DL-515). The planned fix (#831: the editor loads once the page is idle) is already the first item after G8. Do you accept this for Release 1? | **A: Accept it in writing for R1. #831 is the first item after G8, with the product-manager's date.** B: Hold G8 and build #831 now. That lifts the freeze, needs a combined review and a new regression, and moves G8 by about 2 to 4 working days (master's estimate, not sized). The same question covers any other key screen that misses NFR-009 at the frozen head (G8-C-NFR9). | G8-C-PRF811-NFR9, G8-C-831, G8-C-NFR9; DL-251, DL-478, DL-480, DL-515; PRF-811-04 | Before the G8 recommendation (**Sun 6 Dec**) |
| **5** | *(Ask at the G8 sign-off, with master's final list.)* **Written acceptance of the known limits.** Release 1 goes live with the limits below, each already decided or chosen by you earlier. Do you accept them in writing as part of the sign-off? | **A: Accept all, as listed in master's G8 recommendation.** B: Name any you do not accept. Each one named becomes a hold item with its own option. | DL-286, DL-298 (6), DL-362, DL-365, DL-395, DL-397, DL-417 (2)(b), DL-446, DL-474 (c), DL-478, DL-485, DL-378 | **G8 sign-off** (about Mon 7 Dec) |

**Decision 3, per PR (master's recommendation):**

| PR | Change | Recommendation | Why |
|---|---|---|---|
| #892 | postgres 17 → 19 (`compose.dev.yml`; red at Stages 1 to 11) | **Close** and ignore this major version | The PostgreSQL major changes only through an architect's ADR (DL-127, the same as 18 on #145). Production is native PostgreSQL 17 (ADR-015), and DEF-087 was proven on 17. |
| #893 | @vitest/coverage-v8 5.0.5 → 5.1.2 (red on every job) | **Close** | It must move together with vitest. The same as #147 (DL-163). It comes back in #632's batch after G8. |
| #894 | lucide-react 1.73 → 1.83 (runtime) | **After G8** | Icons redrawn, and first-load bytes on `/estimates/[code]` with about 58 B of headroom (DL-360, the same as #678). |
| #674 | mailpit v1.33 → v1.34 (`compose.dev.yml`; red) | **After G8** | The `ci.yml` pin must move with it (DL-360). |
| #676 | tailwind-merge 3.7.0 → 3.7.1 (runtime) | **After G8** | It changes how class conflicts settle, which moves layout on delivered screens (DL-360). |
| #677 | @playwright/test 1.65.0 → 1.65.1 | **After G8** | Test runner. The regression and its readings are on 1.65.0 (DL-360). |
| #476 | next 16.4.5 → 16.4.6 (Dependabot) | **After G8: close when #632 merges** | Superseded by #632 (DL-344, DL-320 (6)). |
| #632 | Next 16.4.6 and Vitest 5.1 | **After G8** (already decided) | T3's fallback (DL-344). No security fix (DL-320 (1)). |

**Decision 5, the list as it stands today** (master's G8 recommendation carries the final version):
- **G8-C-CI:** the CI feedback-time target is not met (p95 about 31 min against 10 min). Rebalance after G8 (PG-CI-1, #865, G8-C-CI-JOB-40).
- **G8-C-R018:** RISK-018 at 10. The Admin has full Windows administrator rights, and A-35 is not met (KG-3, UP-3). G8-C-AC8 was closed by your fallback choice, not met by a pass.
- **STD-F-03 (#577), a waived Major:** 196 functions are over the 40-line rule at the final review (154 at the waiver, 175 at the CR-01 review; `docs/06-reviews/final-g8/consolidated.md:18`). Reviewer-standards recounts on N, and the recommendation says "recounted on N: <n>" (DL-796 (b)). The split is after G8.
- ~~**PRF-811-04, a Major accepted on your 28 Nov choice:** the Lead's review page TBT (with decision 4).~~ **Removed 15 Dec (DL-796 (f)):** the reference-runner reading at H1 was within the limits and decision 4 did not fire (DL-719 (2)), so nothing remains to accept. It returns only if N's Lighthouse read misses on `/estimates/[code]` (DL-780 (a4)).
- **DEF-171 (AQP-537, #929), an open Sev-2 accepted in writing on your 4 Dec answers (DL-544, DL-545):** keyboard focus can go to the top of the page when the estimate changes in another window while a box is open. List A: Cancel approval, Remove price and Mark as quoted, when the estimate is marked Ignored. List B: Approve and lock after a lost answer plus an ignore, send-back or edit; Mark as quoted after a lost answer plus an unlock or approval-cancel; Remove price while the estimate is recalculated and re-approved. Nothing is lost and one Tab gets back. Fixed in the first update after G8 (the Fri 11 Dec date lapsed: no product fix may merge before G8, DL-780 (c) (iv); read out at sign-off, not re-asked, DL-796 (a)); release-notes known-issue line as worded in DL-545 (4), with no date.
- **Test limitations:** DEF-053 (KG-4) and DEF-085 (KG-6). Also RISK-031 (intermittent test time-outs under CI load), **if it is still open at G8** (DL-485).
- **Design deviations open at the freeze, one line each** (DL-417 (2)(b)): UX-DEV-1 (the Engineer's first wait shows three bars, not the SCR-05 cards; G8-C-ENGGHOST); G8-C-SCR07FIG (SCR-07 tree rows show no count or figure; the Lead reads them on SCR-06, DEF-136); and any other line QA lists in the regression summary.
- **G8-C-PRF811-PRESS53**, for information: master accepted in writing that the first row press on a 53-row estimate is +29 ms (DL-515).
- **PRF-G8-05 (Minor, DL-721):** the Lead's and Admin's estimate review page is slow above about 250 rows (parts and sub-parts together). At 500 rows it is busy for 360 to 415 ms on the phone profile (H1), against the 200 ms target (NFR-009). The 250-row crossing is a straight-line estimate. At 1 and 53 rows it is within the target. You said on 10 Dec that all estimates stay under about 250 rows. The portal still accepts up to 500 (NFR-011). product-manager writes the release-notes known-limit line.
- **RISK-016 (16, red):** the whole-order count is typed by hand on every row, and the portal cannot check it.
- **G8-C-AUDIT-UNZIPPER / KG-11 (DL-756, DL-758):** the 10 Dec frozen version's Windows package holds unzipper 0.12.4, which security notice GHSA-2756-j7rr-9464 (updated 11 Dec) lists as affected. Not reachable; fixed on `master` by `92c7de1c` (0.12.5). You accept that (i) that package, and anything else built from `4a9b59d3`, is never installed or deployed for anyone, and (ii) the first package or deployment for any environment after 13 Dec comes from a head with 0.12.5 or later and the security check (Stage 7) green. **(15 Dec, DL-796 (e): KG-11 drops for the release when master rules N the frozen head, because N contains `92c7de1c`; DL-780 (b3).)**
- **KG-2 (DL-755 (2) (d); aligned 15 Dec, DL-796 (c)):** "E-mail is not proven by a real send at G8; it stays off on every environment until MAIL-1 to MAIL-4 pass on the web portal." *(Was: DL-522's conditional rehearsal wording, superseded by DL-753 and DL-755.)*
- **KG-12 (DL-753 (c3) (i) as restated by DL-780 (b3); added 15 Dec, DL-796 (d)):** the Windows install package has not been installed on a PC. R1 to R4 PASS and R5 FAIL (environment) were run on the 10 Dec package `b5136464`, which is void; the package of record has not been installed. The install test is deferred with the local install (DL-753), together with H-4, H-5 and H-8 (DL-794 (2)), and the Windows package is not installed for a customer before it passes.

### Ask only if a trigger fires (not asked otherwise)

| # | Trigger | Question and recommendation | Reference |
|---|---|---|---|
| T1 | In the regression, a DEF-085 case fails on both attempts, or a red shows DEF-085's signature next to any other failure | Release decision the same day. Master gives a reading, and there is no re-run. | DL-395 (6), DL-397 |
| T2 | DEF-053's case is red on the run of record and on its one re-run, and DL-369's (a) to (c) do not all hold | The same-day decision. Master makes no G8 recommendation on that run. | DL-365, DL-369 |
| T3 | The rehearsal restore fails (DEF-087), or any rehearsal step is Sev-1 or Sev-2 | **A: fix, then re-run the step (recommended).** B: accept it in writing. | DL-398, DL-408 (2) |
| T4 | The 500-node export at the rehearsal takes over 67 s, fails or times out | Master rules first. Then A: fix, or B: accept a new limit in writing. | DL-407, G8-C-NFR10 (b) |
| T5 | No green Nightly with NFR-009, NFR-010 and NFR-011 figures by the end of Sat 5 Dec (DEF-165) | **A: G8 waits for the readings (recommended).** B: G8 goes without a reading at the frozen head, on your own-word waiver (DL-251). | DEF-165; G8-C-NFR9 |
| T6 | A new npm advisory (high or critical) on a production dependency fails Stage 7, or applies to `next` 16.4.5 (STD-N-04, RISK-041) | A: ship with written acceptance and fix after G8. B: bump now under F1, with the regression repeated as master rules. | DL-474 (d), DL-526 |
| T7 | An end-review Blocker, Critical or Major, or a Sev-1 or Sev-2, cannot be fixed in the hardening window | A waiver needs your word (§9 item 3). Master gives options and a date effect. | CLAUDE.md §9 (3) |

### After G8 (do not ask before G8)
- **CR-03 C5:** does the customer's sign-off that opens Hosting release H1 include the CR-03 acceptance step? The orchestrator asks after G8 (DL-531 C5).

---

## Part 3. Every G8 condition and its status

Status key: **Met**; **Open (team)**, meaning a team owner closes it with no decision; **Delivery lead**, meaning it needs their written acceptance or action (the decision number is given); **Post-G8 item**, meaning it is named in the recommendation only; **Closed**.

| Condition | Status | Evidence, or what closes it |
|---|---|---|
| G8-C-581 | Install-day condition; go-live waits (DL-602 note (3)) | C1 to C10 cannot run on the delivery PC (no reverse proxy or trusted certificate), so they run on Accucut's server on install day (DL-311 (4) check list). Reviewer-standards confirms STD-F-02 (#576) on those results. PRF-F-04 (#575): reviewer-performance confirms it with G8-C-NFR10 (b). PRF-F-06 (#410) is closed. The G8 recommendation names this as not met at G8. |
| G8-C-831 | Post-G8 item | #831 is the first item after G8. The product-manager dates it in the release plan by the G8 records pass (DL-478). |
| G8-C-AC8 | Closed (by the fallback, not by a PASS) | DL-362. The recommendation says so in those words. |
| G8-C-ADMFB | Met | #681 merged as 9e3111c0 (and #699). The regression (§14.8) read it. The rehearsal read-back runs in the reduced rehearsal (DL-602 note (2)). |
| G8-C-AUDIT-CROSS-SPAWN | Met | #895 merged as 58a81e5c, so the frozen head has cross-spawn 7.1.0. QA confirms Stage 7 is green on e2483eb6 (DL-526). |
| G8-C-AUDIT-UNZIPPER | **Closed on `master` 13 Dec (DL-758).** For the frozen head: **Delivery lead (5)**, a known limit (KG-11) for written acceptance at sign-off | Was Met (DL-648) on #1017 (`f12403c7`, unzipper 0.12.4); re-opened 13 Dec (DL-756) when the advisory's range widened on 11 Dec to 0.12.4 and below (first patched 0.12.5). Not reachable (DL-756 (1)); not a defect. **The delivery lead chose option A, "Pin the fix" (pick at 2026-12-14T01:15:27Z, DL-758 (1)).** **On `master`: closed** by #1102, squashed as `92c7de1c` (two files: the `exceljs` override to `"unzipper": "0.12.5"` and unzipper's three lockfile lines), on its own green run (CI 49155270912 and Windows package 49155270938, head `81f465df`), with Stage 7 green on the next `master` push (CI 49190621342). **For the frozen head `4a9b59d3`** (not moved; its package of record `b5136464` holds 0.12.4, and its Stage 7 would fail today): carried to the sign-off as known limit KG-11 (release plan 5.5), on DL-756 (2)'s terms, read out in full with decision 5: (i) the package of record, and anything else built from `4a9b59d3`, is never installed or deployed for anyone; (ii) the first package or deployment for any environment after 13 Dec (the website, a preview, a re-opened Windows rehearsal or a later Windows package) comes from a head with unzipper 0.12.5 or later and Stage 7 green. G8 is recommended on `4a9b59d3` only with that acceptance; if it is declined, the route is a re-freeze (DL-756 option B). |
| G8-C-CI | Delivery lead (5) | Written acceptance at sign-off (DL-286). |
| G8-C-CI-JOB-40 | Post-G8 item | #865 (DL-504). **DL-633 (7 Dec):** the limit is 50 minutes until G8. At the first timing review after G8 it goes back to 40, then #865's question (30, or rebalance by measured duration) is answered. |
| G8-C-DEF053 | Met (DEF-053 closed 27 Nov), with a regression rule | The DL-369 branch applies in the regression. Listed under 5 (KG-4). T2 if it fires. |
| G8-C-DEF069 | Met | DL-335. |
| G8-C-DEF084 | Met | DEF-084 closed on its proof on 25 Nov (QA). |
| G8-C-DEF085 | Accepted by the delivery lead (DL-395, DL-397), with a regression rule | Listed under 5 (KG-6). T1 if it fires. #836 is parked (section 1.3). |
| G8-C-DEF087 | Open; the delivery lead runs R17 and R18 after #938 (DL-602 note (4)) | Stage 13 has been green on every push since #730. It closes when the restore succeeds in the reduced rehearsal (P6, U11). R17 (both runs) is required; R19 alone does not close it (DL-602 note (3) (2)). T3 if it does not. Route agreed 7 Dec (DL-602 note (2), option A): the reduced rehearsal on the release package after the last merge. |
| G8-C-DEF145CLS | Open (team) | Reviewer-performance's CLS readings in the end review (DL-473). |
| G8-C-DEF150-PROD | Open (team) | QA runs case C on a production build at 360 and 1366 px in the regression window (DL-486). |
| G8-C-DEF152-IOS | Delivery lead (2) | A real iPhone or iPad, E1 and E2, and the delivery lead signs the line. **One device passing meets it; a second is extra evidence; a FAIL on any device run binds (DL-795).** H-1 done on the hosted preview at `4ccfe42c` or later counts for N (DL-793). |
| G8-C-ENGGHOST | Not met. Goes to G8 open and named, with no new decision | #836 missed the 2 Dec cut-off (DL-474 (c)). Listed under 5 as UX-DEV-1. |
| G8-C-FIRSTLOAD-194 | Post-G8 item | The toolbar trim, merged by the end of Fri 11 Dec (DL-468). Before that, LEADVALUES cannot start. |
| G8-C-FR064 | Open (team): built, proof owed | (a) #800, (b) #805 (RISK-038 closed, DL-445), (c) #806 and #811 are on `master`. QA's Row E verification of DEF-131 in the regression closes it. |
| G8-C-LEADVALUES | Post-G8 item | The product-manager adds the release-plan line (DL-474 (a)). |
| G8-C-MAILOFF | Open (team), with the outcome pre-ruled | (e) and (h): the delivery lead runs R7 and R10, and an agent runs R9 (DL-602 note (4)). MAIL-1 to MAIL-4 (R32) are not run, so e-mail is **off** at go-live. #715 is merged (G-1 option B). E-mail is **off** at go-live unless MAIL-1 to MAIL-4 run and pass (DL-534). They need a mailbox the delivery lead controls, so if nobody runs them, e-mail stays off and (g) KG-2 goes under 5. |
| G8-C-NEXTADV | Met | `docs/06-reviews/final-cr01/g8-c-nextadv.md`: no advisory applies to 16.4.5. Reviewer-standards repeats the two-command check on e2483eb6 in the end review (STD-N-04). T6 if anything changes. |
| G8-C-NFR10 | (a) Met (DL-407). (b) Open (team): an agent runs R21 after the delivery lead's install (DL-602 note (4)) | The 50-part export timing in the reduced rehearsal, on a quiet PC, on the release package. T4 if it fires. Route agreed 7 Dec (DL-602 note (2), option A): the reduced rehearsal on the release package after the last merge. |
| G8-C-NFR9 | Open (team). Blocked by DEF-165 | Five key screens, median of 5, at the frozen head. A miss goes to decision 4 (DL-251). T5 if there is no reading. |
| G8-C-OQ15 | Lapsed: met in substance | KG-1 is published only if FR-116 is not on `master`. FR-116 is merged (#806, #811), so KG-1 drops out of the notes, and its Prepared sentence with it. Master checks at G8 that the notes have no KG-1. |
| G8-C-PICNAME | Met, with one line to confirm | (b-i) #843. (b-ii) #811's run of record 46336314952 was green on every job, attempt 1 (DL-513 (A)). Master confirms the PF-21c case line in that log at G8. If the case is not there, (b-ii) is open, not met. |
| G8-C-PRF811-NFR9 | ~~Delivery lead (4), expected to fire~~ **Met at H1; decision 4 not fired (DL-719 (2)); re-read at N only through DL-780 (a4) (DL-796 (f))** | A reading at the frozen head, after DEF-165's fix. |
| G8-C-PRF811-PRESS53 | Met: accepted by master in writing (DL-515) | Named residual. A post-G8 profile item for lane 2. |
| G8-C-R018 | Delivery lead (5) | Written acceptance at sign-off. Master checks KG-3 and UP-3 against DL-362 (4)(b). |
| G8-C-SCR07FIG | Delivery lead (5) | One line in the sign-off (DL-446, DEF-136 Sev-4). |
| G8-C-UX05 | Open (team) | The CR-01 UX session's SCR-05 and ux-spec edits for the DEF-081 items. They are uncommitted in the main checkout (`docs/AQP-1-cr01-customer-ux`) and may merge as docs-only (F4). Master reads the merged docs at G8. |

**Also closing in the reduced rehearsal (DL-602 note (2)):** DEF-163 (Sev-2: P3a, P4b, P4c) and DEF-173's update check (an update applies its migration, both services start, one backup and restore). Owner (DL-602 note (4)): the delivery lead runs the administrator rows (R1 to R7, R10 to R19); agents run R8, R9 and R21; QA records the results. Due: after the last merge, before the G8 recommendation.

**Also at G8, not delivery-lead questions:** DEF-140 and DEF-144 (Sev-3 Test, load). They close on their re-read, or master accepts them in writing (DL-479). The rest are DEF-131 Row E (QA), DEF-162 (watch), DEF-164's AC-A to AC-J (QA, on #910), the DL-312 Minor list, PRF-F-03 (#574, Minor with a watch), the risk-register review (RISK-034, RISK-035, RISK-036 and RISK-043 post-G8), and DL-529 C7 (the PM and BA notes before G8).

**Update, 13 Dec (DL-753, DL-755): the delivery lead answered DL-753 (c7). These statuses override the rows above where they differ.**
- **G8-C-DEF087, DEF-173's update check, DEF-163's Windows proof (P3a, P4b, P4c), G8-C-NFR10 (b) and G8-C-ADMFB's rehearsal read-back:** "deferred with the local install, not run" (option A). The fixes are merged and Windows CI Stage 13 is green on the package of record. The Sev-2s are listed as "fix merged and CI-proven; real-hardware proof deferred", not waived. They return with a re-opened rehearsal, and the Windows package is not installed for a customer before then. **G8-C-581** stays an install-day condition, dormant with the local route.
- **G8-C-MAILOFF:** moved by the delivery lead's word, not passed. "Real e-mail not sent at G8. The delivery lead tests it (MAIL-1 to MAIL-4) on the web portal after G8, together with the CR-04 check (DL-755). G8 is not a go-live, and no environment has e-mail on." It does not hold G8. **KG-2** reads: "E-mail is not proven by a real send at G8; it stays off on every environment until MAIL-1 to MAIL-4 pass on the web portal."
- **Hosted-route proofs** (DEF-163 on the web host's release job, NFR-010 timing, a real send from the H1 host with SPF, DKIM and DMARC passing, and the NFR-013 counterpart) are H1 release items (DL-753 (c4) (3)). The web-portal e-mail test does not replace H1's own send.

**Update, 15 Dec (DL-791 to DL-800). These statuses override the rows above where they differ.**
- **Hand checks on N.** H-1 and H-2 done on the hosted preview at `4ccfe42c` or later count for N; #1115 does not affect them (DL-793), unless a named geometry case fails on N. **H-1** needs one device, iPhone or iPad (DL-795). **H-3** needs no evidence: it was waived by the delivery lead (DL-714 (a)). **H-7** may be done on a new download from the hosted preview at `4ccfe42c` or later, by the delivery lead in desktop Excel (DL-794 (1)). **H-8** goes with the deferred install test, beside H-4 and H-5 (DL-794 (2)).
- **N's regression of record.** "Clean" is DL-660's definition: an assertion-mode DEF-161 flake leaves it clean (DL-799). A DEF-085 head-of-shard time-out (now including `estimate-calculate.spec.ts`, which absorbs DEF-215) is read under DL-798 (2): one re-run of that shard job with a person's word; if the re-run is clean, the regression reads clean with the occurrence named, and RISK-051 reopens at 9 without holding G8.
- **#1115:** Nightly clearance at `b10bd933` only, once its CI is green (DL-791). L7-3 is measured after any reserved scrollbar (DL-792).
- **Mandatory G8 items:** release notes by the product-manager, rollback statement for the Windows install by the solution-architect, both checked by master at the recommendation (DL-800).

### 3.1 CR-04 release unit: items for its G8-or-later record (added 2026-12-15)

CR-04 does not merge before G8 (DL-734), so nothing here is a condition of this G8. These items belong to the CR-04 release unit's record at G8 or later (the unit composed under #1114). Wording is the reviewer's, verbatim, by the coordinator's ruling of 2026-12-15.

| Item | Status | Evidence, or what closes it |
|---|---|---|
| CR04-AQP-584-AC4-POOLER (STORY-14.03, AQP-584, AC-4's pooler clause) | **"met by manual evidence; CI job #1118 after G8"** | Source: reviewer-quality, AQP-584 delta-3 (`docs/06-reviews/AQP-584/delta-3.md`, section 6, line 111; SQR-584-15 closed). Evidence: three runs of the 2,000-row confirm test through PgBouncer 1.26.1 in transaction mode (2,447 / 1,604 / 2,251 ms; #1112 body). AC-4 is not fully automated: the direct-connection half runs in CI, the pooler half is manual until #1118. Cross-references: RISK-057 and DL-782 (the pooler configuration), and #1114, where it is recorded as a composition condition. |
| DEF-214 (customer-import retry flakes; AQP-641, #1120) | **Close terms met (DL-797); QA closes it Verified and drops `product-not-excluded`** | Runs 49549677135 (14.02), 49549694663 (14.03), 49549708109 (14.04): no failed or retried import test at three widths; the designed 503 with `Retry-After 10` seen twice and recovered by the fix. At composition (#1114): the whole `customer-import.spec.ts` becomes one blob, and the `-1 ms` capture column is fixed test-only. Reopen trigger in DL-797. |

---

## Part 4. Answers so far (3 Dec), and the mail ruling

Recorded in **DL-533** (decisions 1 to 3, the DEF-165 call) and **DL-534** (the mail ruling). Each answer was checked in the main-session log.

**Update, 5 Dec (DL-570): decision 1 is complete except point 2.** The customer's reply to the 17-point list (the 15 points plus lines 16 and 17) was given by the delivery lead point by point in the main session, 14:56Z to 15:02Z (selections checked in the log; the customer's own words were not seen). **Yes, as written:** points 1 and 3 to 17. This includes **point 16** (QLT-14's second part: an exact rule boundary can differ in the last digit after Excel recalculates the "With formulas" tab) and **point 17** (A1b's Calculate rule: an Assembly's kept fields must be filled before Calculate; DEF-165's product question). **Not answered yet:** point 2 ("calculations and totals for parts are exactly as before"). No point asked for a change, so there is no F1 or after-G8 ruling to make. Point 2 stays the build's basis and is named at G8 as unconfirmed, beside RISK-040, unless the customer answers before then. If they answer "change it", master rules the same day as in row 1 below.

**Update, 7 Dec (DL-602, DL-602 note (1)): point 2 is closed by the delivery lead, so decision 1 is complete.** In their words: the customer "is still testing and have not reported any issue. Close this as well for now ... We shall open a new defect or CR if they report anything". It is **not** a customer confirmation. At G8 it is listed as "closed by the delivery lead (customer still testing, nothing reported)", not as unconfirmed. Anything the customer reports later is a new defect or CR, and point 2 does not reopen. RISK-040 stays at 12. **Also on 7 Dec:** the 6 Dec install rehearsal is closed on the delivery lead's word, not reported as run. The Part 3 conditions that close on the rehearsal (G8-C-DEF087, G8-C-581, G8-C-NFR10 (b), G8-C-MAILOFF, G8-C-ADMFB's rehearsal read) and DEF-163 and DEF-173 wait on one question (DL-602 note (1)). Under DL-534, e-mail is off at go-live unless the mail checks run and pass.

| # | Answer | What happens now | Owner, due |
|---|---|---|---|
| **1** | (a) QLT-14's forwarding point: **the customer accepts it** and will delete the "With formulas" tab before forwarding the file (the delivery lead's own words; the customer's were not seen). (b) **Option A:** the plain list "Please confirm by Sat 5 Dec" (15 items) goes to the customer. | Two gaps, outside the list and the acceptance: QLT-14's second part (an exact IF boundary can differ in the last digit after an Excel recalculation) and A1b's Calculate rule (an assembly's kept fields must be filled before Calculate; DEF-165's product question). The product-manager writes two more plain lines, and the delivery lead sends them. "All fine" confirms every item sent. A "change it" is ruled by master the same day: an F1 fix if the build misreads the 30 Nov request, otherwise a change after G8. No reply: the items stay the build's basis, named at G8 beside RISK-040. **7 Dec: point 2 is closed by the delivery lead (DL-602); it is not a customer confirmation.** | Product-manager (two lines, now); delivery lead (send, relay reply); reply by **Sat 5 Dec** |
| **2** | **Option A:** the delivery lead runs the steps in Safari on a real iPhone or iPad, on the Railway preview, by Sat 5 Dec. | `e4d7e6dd` contains `e67ec7ee` and has no leave-guard change against `e2483eb6`, so the result stands for the frozen head. The condition is E1 and E2. c1 and c3 were sent too: they are extra evidence, and a FAIL in any step is graded by QA (typed text lost is Sev-1). Record the device, iOS and Safari versions, date, head, and pass or fail per step. | Delivery lead (run); QA (read, close DEF-152 on a pass); **Sat 5 Dec** |
| **3** | **Option A**, per PR. | #892 and #893 are **closed** (15:42Z, comments cite DL-532). #894, #674, #676, #677 and #632 stay unmerged until the first update after G8; #476 closes when #632 merges. | Orchestrator, after G8 |
| 4 | Not asked yet (when the reading arrives). | Unchanged. DEF-165's harness PR is **#912** (DL-532 called it #911, which is the issue). The coordinator chose the harness fix, and master concurs (DL-533 (5)). | Coordinator |
| 5 | Not asked yet (at sign-off). | KG-2 in the list above now depends on DL-534 (4). | Master's G8 recommendation |

**The mail rule (DL-534), not a delivery-lead question.** The delivery lead chose on 30 Nov: "If it works, e-mail is on at go-live." So DL-522 wins over DL-378 if the rehearsal check passes, and DL-378 becomes the fall-back.
- **Rehearsal check fails or cannot run:** e-mail is **off** at go-live (the installer's default), KG-2 applies, and G8-C-MAILOFF (a), (b), (f) and (g) apply as written.
- **Rehearsal check passes:** e-mail is **on** at go-live, but `FEATURE_EMAIL=on` is set on the go-live server only after one Send test e-mail **from that server** reaches the inbox (DL-371 (5)). If that send fails, e-mail stays off and KG-2 applies, with no new decision. On a pass, the README's row 6 is restated (solution-architect, README only, after the result), KG-2 is withdrawn, and AQP-355 closes.
- **Order at the rehearsal:** first P5, P8 and P9 on the default install. Then MAIL-1 to MAIL-3 with `FEATURE_EMAIL` still off (the test button works either way). Then switch on for MAIL-4's assignment e-mail and reset by e-mail, writing down the time of the switch.
- **Fix before Fri 4 Dec:** the SMTP values go in `C:\Accucut\config\.env`, not "in Settings". The test e-mail goes only to the signed-in Admin's own address, so the rehearsal Admin's address is the customer's test mailbox. It is typed at the PC only and never recorded.
