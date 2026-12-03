# Review Report: end review before G8 (whole product at `e2483eb6`): Quality

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (functional correctness against the ACs, design, maintainability, edge cases, error paths, concurrency, data integrity, test adequacy, and security correctness: NFR-002, auth, step-up and approvals) |
| Review round | 1 (the one full end review, CLAUDE.md §9 (3); orchestrator brief of 3 Dec 2026) |
| Base…head | `1fe1581b` (the CR-01 delta review, `docs/06-reviews/final-cr01/quality.md`) … **`e2483eb6`** (`master` after #910) |
| Scope read | `git diff 1fe1581b e2483eb6`: 250 `src` files, +8,385 −1,492, plus `prisma`, `scripts`, `deploy` and `.github`. I read every server, route, schema and `lib` change in full, and the client changes in the §9 (2) areas. Read in the read-only worktree `.claude/worktrees/final-review` (HEAD not changed, nothing built or run) |
| Date | 2026-12-03 |
| **Verdict** | **REQUEST CHANGES (one Major).** No Blocker and no Critical. The one Major is a test-adequacy gap: QLT-G-01, #913, the permanent tests for Send back to Engineer that DL-523 requires are not in. Every Blocker, Critical and Major from my earlier end reviews and from the CR-02 combined review is fixed or closed by decision |

## Summary

The product holds together at `e2483eb6`. This delta brought in a lot: CR-02, DEF-131 (a Lead or an Admin edits the inputs and the tree on the review), the Admin's server password reset, the DEF-163 migration rules, Send back, the time field, leading-dot decimals, the Excel brand style and the `/` redirect. In all of it, the disciplines I checked at `242c21f7` and `1fe1581b` still hold:

- **One lock, one transaction, one audit entry.** The writes in this delta all take `lockEstimate` first and let the state machine decide under that lock: a Lead's inputs save, picture and tree writes, Send back, and the Admin server reset. The last one locks the Admin rows `FOR UPDATE` in ID order and judges them again. Each write records its audit entry in the same transaction. If the entry cannot be written, the write rolls back (`input-change-audit.ts`, `estimate-status-service.ts:154-177`, `user-service.ts:279-311`). A Lead's or an Admin's write with no audit context is refused before anything is read (`traceFor`).
- **Figures are cleared by the read rule, never by a side path.** Send back, and a Lead's edit of a Prepared estimate, both raise `inputs_revision` in the write's own transaction. Every figure reader still goes through `figureState` / `readFiguresWhenCurrent`.
- **NFR-002 holds.** The changes that could reach an Engineer carry no figure:
  - the tree's new `label` (the typed Description or Part No.);
  - the form's `nameKey` and units;
  - the `/` redirect.

  The two Excel tabs, cost details, Send back and the Lead's server-props seed are still Lead/Admin only, by the manifest and by the service. `review-page.tsx` and `part-form-seed.ts` are reached only through the Lead/Admin branch's dynamic `import()`. The canary scan's positive control proves that tab 2 is read (QLT-12 of CR-02, fixed).
- **CR-02 item 1 is consistently scoped.** Saves refuse out-of-scope fields. Reads (`partDetailOf` → `visibleInputsOf(..., scopeOf)`) and the record (`keep`) hold only the eight. The totals skip `keep` rows. The export blanks a new-record assembly on both tabs.

**The one Major** is about tests, not product code. DL-523 shipped Send back as a quick fix "with unit tests only", and made "the permanent version (E2E, UX spec and mock-ups, docs, a full review)" a hardening-window item. Nothing yet runs the button, the dialog or its request in a browser, and no unit test renders them. The server half is well tested. The client half (`review-actions.tsx:285-290`, `unlock-dialog.tsx:227-293`, `unlock-client.ts:46`) could break with every required check green. Send back is an approval-path action, so this should land before G8.

| Severity | Count (new) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (QLT-G-01, #913) |
| Minor | 1 |
| Info | 4 |

## Checks Run

| Check | Command / source | Result |
|-------|---------|--------|
| Code reading at `e2483eb6` | `git -C <final-review> diff 1fe1581b e2483eb6`, `git show <commit>`, Read and Grep in the read-only worktree | Done (areas below). The worktree's HEAD is `e2483eb6`, unchanged |
| Combined reviews on record (evidence, not redone) | `final-cr01/pr-{669,683,699,715,730,734,787,789,799,800,805,806,811,819,827,833,836,839,841,845,855}-combined.md`, `pr-833-quality.md`, `AQP-527/combined.md`, `cr02/combined.md` (#873, #874, #876, #878, #879, #884, #887, #888, #889, #890) | Read. Each ends with **no open Blocker, Critical or Major in quality**. Not quality's: PRF-811-04 (to G8, DL-478 B) is reviewer-performance's. I read only what changed after each review, plus the changes that had no review |
| Changes with no combined review, read in full | #910 (AQP-530 `/` redirect), #907 (AQP-529 Excel brand style), #904 (AQP-528 SCR-21 notice), #782 (SCR-17 `lookup`), #756 (DEF-089/090 tree names), #786 (units in the seed), #709 (file CSP), #795 (queue tab order), #727 (tree width, `localStorage` guarded) | No finding above Info |
| CI | `gh run list --commit <sha>` | `371cf89e` (#907): CI **success** (46930289288), Windows package **success**. **`e2483eb6` (#910): CI 47135508456 and Windows package 47135508200 were still in progress when I wrote this**, so they are not read here. Nightly is red since 1 Dec on two jobs: DEF-165, #911, already filed by QA (cross-reference below) |
| Suites run locally | none | Not run: the brief forbids builds, tests, Docker and browsers. The results above come from reading code, plus CI's earlier runs |
| Open-issue de-duplication | `gh issue list --state open --limit 200`; `gh issue list --search "AQP-521"` / `"send back E2E"` | Done. QLT-G-01 is new (#913). The carried items name their existing issues |

## Findings (new)

| ID | Severity | File:line (`e2483eb6`) | Rule / FR / AC | Issue | Why it matters | Suggested fix and the test that would catch it |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-G-01 | **Major** (#913) | `src/components/features/estimate-review/review-actions.tsx:285-290`; `src/components/features/estimate-unlock/unlock-button.tsx:37`; `src/components/features/estimate-unlock/unlock-dialog.tsx:227-293` (`SendBackFormHost`), `:301`; `src/lib/estimates/unlock-client.ts:38`, `:46`; `tests/e2e/` (none) | DL-523 (permanent version in the hardening window), DL-525 (same for AQP-523 and AQP-524); CLAUDE.md §9 (2) (approval actions); coding standards §6 (a test for each AC, with negative paths) | **Send back to Engineer has no E2E and no client test.** `grep -rln "Send back\|send-back" tests/e2e` finds nothing. No unit test renders the button or `SendBackFormHost`. The server half is covered well: `tests/unit/estimate-send-back.test.ts`, `tests/integration/estimates/send-back.test.ts`, the ignored-refusal and audit-database maps, and the cost scan's Engineer-refused list. `docs/project-state.md` plans "the permanent versions of AQP-521, AQP-523 and AQP-524" at the freeze, and they have not landed. AQP-523 (`.5`) also has no E2E, but unit and integration tests cover it on both sides. AQP-524's time field is typed through by `assign-task` and `reassign-task` | Every required check passes today whatever the client does. The checks would stay green if, for example: the button were shown on the wrong status; `props.sendBack` stopped selecting the send-back form (the Lead would then get Unlock's dialog, whose POST is a 409 `NOT_APPROVED` on a Prepared estimate); `sendBackPath` were wrong; or the refused and unconfirmed branches stopped calling `onStale`. The person affected is the Lead, at the one moment they hand work back. No data is at risk, because the server refuses anything wrong. But the feature can be quietly broken | (1) Add `tests/e2e/estimate-send-back.spec.ts` at three widths. A Lead on a Prepared estimate sees **Send back to Engineer**, and does not see it on Draft, Approved or Quoted. An empty reason gives the error under the field. A valid reason gives: the badge Draft, figures shown as cleared, and the task in the Engineer's Open queue. Then as the Engineer: the form is editable. Add one race case: an Approve in a second context lands first, and the dialog shows the 409's words and refreshes. Add an axe scan of the open dialog. (2) Add a component unit test of `SendBackFormHost`: the reason rule; 422 under `reason` back to editing; the refused notice and `onStale`; the unconfirmed notice; `onUnlocked` on success. Also a `sendBackEstimate` test that pins the URL and body. (3) Optional: one E2E that types `.5` into a part-form number and into the approve dialog and reads back `0.50`. **Waiver candidate only if the delivery lead amends DL-523 / DL-525.** The server path is fully tested, so the residual risk is UI-only |
| QLT-G-02 | Minor | `src/app/(portal)/estimates/[code]/engineer-ghost.tsx:18` (no importer); `src/server/services/estimate-inputs.ts:120`, `:265-267` (`visibleInputs`, no caller) | Coding standards §1 (no dead code); CR-02 item 1 (an assembly sends back only its eight) | **Two pieces of dead code, and one of them is a trap.** `engineerGhost` is imported nowhere (`page.tsx:62` explains the Engineer's first wait has no ghost, DL-471). `EstimateInputs.visibleInputs(estimateId, inputs)` has no caller since `partDetailOf` moved to `visibleInputsOf(..., scopeOf(record))`. It builds the values **without the row's scope** | If someone later reaches for `visibleInputs`, it sends an assembly's out-of-scope stored values back to the browser. CR-02 item 1 (A1) says those values are hidden. They are typed inputs, not figures, so NFR-002 is not at stake | Delete `engineer-ghost.tsx`, and delete `visibleInputs` from the interface and the implementation (or make it take the scope). **Test:** none needed. `tsc` and lint confirm nothing calls them |
| QLT-G-03 | Info (product question) | `src/server/services/estimate-status-service.ts:154-177`; `src/components/features/estimate-workspace/estimate-workspace.tsx` | DL-523 (3) ("an audit entry records ... the reason"; "No mail is sent") | **The Engineer is never told why the estimate came back.** The reason is stored only in the `estimate.returned` audit entry, and the audit screen is Admin-only. The Engineer sees an ordinary Draft. This matches DL-523 as written, so it is not a defect | The Lead must also tell the Engineer the reason some other way. Otherwise the Engineer re-reads the whole estimate | Product-manager or ux-expert: confirm, or add a small notice on the Engineer's Draft. The notice would hold "Sent back on <date> by <name>: <reason>", the reason being words the Lead typed and never a figure. It is a candidate for the customer list |
| QLT-G-04 | Info (maintainability) | `src/lib/estimates/leave-guard.ts:479`; `src/lib/estimates/review-tree-edit.ts:29-39`; `package.json:31` (`"next": "16.4.5"`, exact) | DL-482 / DL-487 / DL-496 (leave guard design); #513 (planned Next upgrade) | **The leave guard and the review island rely on unpublished Next.js router behaviour.** Examples: the patched `replaceState` passes a call that carries `__NA` straight to the browser, and a pending queued refresh is dropped on a navigation. Next is pinned exactly, which is right | A Next patch release (#513, or a Dependabot bump) could change that behaviour. The typing-loss defects of #845 (DEF-149 / DEF-152) would then come back with no code change of ours | Keep the exact pin. Gate any `next` bump on `leave-guard-history.spec.ts`, `estimate-review-refresh-race`, and the island's row-link and Back cases at three widths, all on attempt 1. Note this in #513 |
| QLT-G-05 | Info (good practice) | `src/server/export/workbook-style.ts`; `src/server/services/user-service.ts:279-311`; `src/server/services/input-change-audit.ts:163-167`; `src/app/(portal)/page.tsx:13-17` | — | **Well done, with nothing to fix.** (a) The Excel brand style is frozen, shared constants applied after the values. It changes no value, format, width or address, and `headerLines` is a pure function with a unit table. (b) The Admin server reset hashes before the transaction. It judges the Admin rows again under `FOR UPDATE` in ID order, refuses `ADMIN_CHANGED` if the confirmed account is no longer the one active Admin, and clears the three throttle keys inside the transaction. (c) `traceFor` refuses a Lead's or an Admin's write that has no audit context, before anything is read. (d) `/` still runs `authorizePage('/')` before it redirects, so a signed-out visitor and a must-change-password person are handled first | n/a | n/a |

## Re-check of every finding of the earlier end reviews, against `e2483eb6`

### First full review (`docs/06-reviews/final/quality.md`, at `242c21f7`)

| Finding | Severity | At `e2483eb6` | Evidence |
|---|---|---|---|
| QLT-F-01 (#578) assignment rows never expire | Major | **Fixed** (fixed at `1fe1581b`; unchanged since) | `task-mail.ts` `sendBefore` + 24 h; `withdrawUnsent` on reassign; #578 closed |
| QLT-F-02 (#684) digest has no cap | Minor | **Still open**; under DL-312 | `daily-digest.ts:127` caps only the Cc list. No row cap |
| QLT-F-03 (#685) a failed 11:00 digest is not retried | Minor | **Still open**; under DL-312 | The catch-up still runs only at start-up (`daily-digest.ts:27`, `:192-201`) |
| QLT-F-04 the 503 `EXPORT_BUSY` title is lost | Minor | **Fixed** (#722, 01cf56f0) | `download-client.ts:63-73` treats 503 `EXPORT_BUSY` as a refusal with its own words |
| QLT-F-05 autosave idle while the tab is hidden | Minor | **Fixed** (#734, fa227b90; AQP-367) | `use-autosave.ts:78-83` saves on `visibilitychange` → hidden and on `pagehide`. #735 tracks the follow-up |
| QLT-F-06 (#688) a role change leaves open tasks with a non-Engineer | Minor | **Still open**; under DL-312 | `overdue-repository.ts` still joins on `is_active` with no role check. `user-service.ts` gives no warning |
| QLT-F-07 (#689) the queue filter has active Engineers only | Minor | **Still open**; under DL-312 | `queue/page.tsx` still takes `getAssignContext().engineers` |
| QLT-F-08 no test of `inputMode="decimal"` | Minor | **Fixed** (#717, b50d4547) | `tests/unit/field-renderer-input-mode.test.ts` |
| QLT-F-I1 FR traceability by ID | Info | Unchanged | QA's G8 trace table |
| QLT-F-I2 good practice in the mail jobs | Info | Unchanged | — |
| #382 residue (SQR-03, -04, -06, -07) | Minor / Info | **Still open** (#382) | `calculation-service.ts:243` `nodes: z.array(` still has no `.min(1)`. The only caller builds the nodes from the stored tree |

### CR-01 delta review (`docs/06-reviews/final-cr01/quality.md`, at `1fe1581b`)

| Finding | Severity | At `e2483eb6` | Evidence |
|---|---|---|---|
| QLT-C-01 SCR-10 has no state for an ignored estimate | Minor | **Fixed** (#669, 9697d6a5) | `export/page.tsx:38`, `:46-53` catches the 409 `ESTIMATE_IGNORED` and draws `EstimateExportIgnored` |
| QLT-C-02 "Approved and locked." on a Quoted estimate | Minor | **Fixed** (#669) | `estimate-texts.ts:88-91` `lockedNoticeTitle`; `estimate-workspace.tsx:181` |
| QLT-C-03 an unlock entry does not keep the status it left | Minor | **Fixed** (#669) | `audit-events.ts:197-208`: `status` is in `unlockedBeforeState`, with a legacy read defaulting to APPROVED |
| QLT-C-04 a download in flight while the estimate is ignored | Info | Unchanged (product question) | `export-service.ts` `insertDownload` still does not check the layer again |
| QLT-C-05 Restore does not re-arm the overdue e-mail | Info | Unchanged (product question) | — |
| QLT-C-06 `engineerSeesIgnored` is half wired | Info | **Still present** | `lib/tasks/queue.ts:26` is still the constant `true`. `task-service.ts:354`, `:375` ask it. `getWorkspace` does not |
| QLT-C-07 D7 issues and the `final-review` label | Info (process) | **Done** | #684, #685, #688 and #689 are open for F-02, -03, -06 and -07. The `final-review` label exists |
| QLT-C-08 good practice | Info | — | — |
| AQP-403 QLT-01: the move's refusal order is not pinned | Minor | **Still open** | `tests/integration/estimates/reorder.test.ts` still has no case that sends a stale revision **and** another parent |
| AQP-403 QLT-04: rollback notes lack the `_prisma_migrations` step | Minor | **Closed by rule** | Architecture §5.6 has the general rule (v0.62, `architecture.md:1240-1243`). Since #901, applied migrations are frozen, so the old files are not edited |
| AQP-405 QLT-05 (#696): `treeActionsOffered` has no screen caller | Minor | **Fixed in code** (#696 is still open; close it) | `review-page.tsx:88` and `estimate-review.tsx:140` call it |
| AQP-402 QLT-06 (#626): the SCR-10 chip does not update | Minor | **Still open**, deferral accepted | #626 open |
| AQP-390 QLT-05 / QLT-08 | process | As recorded | #606, #607 |

### CR-02 combined review (`docs/06-reviews/cr02/combined.md`)

| Finding | Severity | At `e2483eb6` | Evidence |
|---|---|---|---|
| QLT-01 the depth cap | Major | **Fixed** | `MAX_TREE_DEPTH = 10`; `estimate-service.ts:291` gives 422 `TREE_TOO_DEEP` before any write |
| QLT-02 Qty multiplies down the chain | Major | **Closed by decision (DL-521)** | — |
| QLT-03 the stale four-levels comment | Minor | **Fixed** (#885, 22f92ce0) | `parts-tree-list.tsx:54-58` |
| QLT-04 the Sub-Assembly hint | Minor | **Fixed** (#885) | `add-node-menu-panel.tsx:19` "A group of sub-assemblies, parts and fasteners" |
| QLT-05 `firstAllowedChild` / the docs nesting table | Info | Open (docs) | — |
| QLT-06 E2E rupee counts | Blocker | **Fixed** (8c07502f) | — |
| QLT-07 a markup-bound assertion | Minor | **Fixed** | — |
| QLT-08 "Price per Tool Cost" in the SCR-06 mock-up | Info | **Fixed** | No "Price per Tool Cost" left in `docs/03-ux/screens/SCR-06.html` or `ux-spec.md` |
| QLT-09 the test title "short month" | Minor | **Fixed** (#880, c40ce860) | `time-ist.test.ts:11` |
| QLT-10 README step 7 on Excel dates | Minor | **Fixed** (#880) | `deploy/windows/README.md:50` |
| QLT-11 hyphens in the file-name date | Info | Customer list | — |
| QLT-12 the canary scan proves tab 2 | Major | **Fixed** | — |
| QLT-13 the formula tab is not in the perf test | Minor | **Fixed** (#881, 8b3f52fb) | `tests/perf/export-memory.test.ts` builds `formulaSheet` |
| QLT-14 double precision at an `IF` boundary; the rate card in tab 2 | Info | Customer list | — |
| QLT-15 assembly row not blank in Excel | Critical | **Fixed** | — |
| QLT-16 totals read the evaluated assembly row | Major | **Fixed** | — |
| QLT-17 the kind is read from `nodes` | Minor | Rebuttal accepted | — |
| QLT-18 no E2E on the real Main Assembly shape | Minor | **Fixed** (#882, a6464f2b) | — |
| QLT-19 an older record keeps its assembly figures (A1b) | Info | Customer list | — |
| QLT-20 broken integration fixtures | Blocker | **Fixed** | — |
| QLT-21 blanking older records | Major | **Fixed** | — |
| QLT-22 an older assembly row in the cleared state | Info | Open (cosmetic) | — |
| QLT-23 cost details also run `findReviewFigures` | Minor | **Still open** | `cost-details-service.ts:82-84`. Under DL-312 |
| QLT-24 time field: no Home / End | Minor | **Still open** | `time-field.tsx` handles no Home, End, PageUp or PageDown. Under DL-312 |
| QLT-25 Enter with one minute digit | Info | As designed | — |
| QLT-26 the approve price has no `.trim()` before the transform | Info | Unchanged, consistent | — |
| QLT-27 the time-field ring is lost in forced-colors mode | Minor | **Still open** | No `forced-colors` rule in `time-field.tsx`. Under DL-312 |
| QLT-28 `sendBack` guards with `assertMayMarkQuoted` | Info | **Still present** | `estimate-status-service.ts:155` |
| QLT-29 no real-database scenario for `estimate.returned` | Blocker | **Fixed** | `tests/integration/estimates/send-back.test.ts`, mapped in `audit-database` |

**Not re-raised (accepted or waived in writing):** the DL-312 Minor list (every Minor above that is still open goes on it); STD-F-03 (#577, waived Major, DL-298 (6)); G8-C-CI. The decision record DL-521 covers QLT-02.

**Carried items in other lanes (cross-reference only, not counted here):**
- **DEF-165 (#911, Sev-2, provisional):** the Nightly's load and Lighthouse runs fail since 1 Dec. The causes are a 422 `CALCULATE_BLOCKED` in the load seed, and `costs/1` being a 404, because row 1 is now a new-record Main Assembly (#884). Both are CR-02 item 1 meeting test data, not a product fault I could find. But until it is fixed, no NFR-009, NFR-010 or NFR-011 reading exists for the current build.
- **DEF-131 (#798, Sev-2):** row V is open for QA's final regression.
- **DEF-152 (#848):** fixed on master by #845, and open until G8-C-DEF152-IOS's real-device steps pass.
- **DEF-087 (#729, Sev-2):** open for the DL-398 proof.
- **PRF-811-04:** reviewer-performance's, to G8, DL-478 B.

## AC / FR conformance (features new since `1fe1581b`)

| Story / rule | AC / point | Implemented in (`e2483eb6`) | Tested by | Result |
|---|---|---|---|---|
| AQP-521 Send back (DL-523) | Lead/Admin only; reason as Unlock; PREPARED only, refused on an ignored estimate; figures cleared, status and audit entry in one transaction; a race with Approve has one winner; no figure in the answer | `estimate-status-service.ts:154-177`; route `send-back/route.ts`; manifest `ADMIN_AND_LEAD`; `state-machine.ts` `RETURN` | `estimate-send-back.test.ts`; `send-back.test.ts` (real database); `ignored-estimate-refusals`; route-calls / spec-access | **Server met.** Client path untested (**QLT-G-01**) |
| DEF-131 stages 1, 2 and 2T (Lead/Admin view and edit inputs and the tree; FR-116) | an audit entry per write, in the write's transaction; no entry for an Engineer; no value of a deleted row; no ID or figure | `estimate-inputs.ts:216-262`; `input-change-audit.ts`; `estimate-service.ts:474-538`; `image-service.ts` | `tests/integration/estimates/input-audit.test.ts` (23 cases, real PostgreSQL); the combined reviews of #805, #806 and #811 | Met. #798 waits on QA's row V |
| AQP-428 / STORY-01.10 Admin server password reset | AC-2, AC-3, AC-5, AC-6; QLT-715-01 | `user-service.ts:273-311`; `user-repository.ts` `listAdminAccounts(tx)`; `scripts/lib/admin-password-reset-cli.ts` | pr-715 combined review; `tests/security/admin-password-reset-no-web-route.test.ts` | Met |
| CR-02 items 1 to 5 | A1 to A5 (DL-520, DL-521) | see `cr02/combined.md` | see `cr02/combined.md` | Met (every Blocker, Critical and Major in that record is closed) |
| AQP-523 leading-dot decimals | the server normalises before it validates on every path; malformed input still refused; precision unchanged | `master-rules.ts:40` `withLeadingZero`, shared by client and server | `leading-dot-decimals.test.ts`; the calculation suite | Met. No E2E (part of QLT-G-01) |
| AQP-524 time field | 12/24-hour edges; a half-typed time never sends | `lib/time-field.ts`; `components/ui/time-field.tsx` | `time-field.test.ts`; `assign-task` and `reassign-task` E2E through `fillDeadlineTime` | Met. QLT-24 and QLT-27 are Minors |
| AQP-529 Excel brand style (DL-529) | looks only; both tabs | `workbook-style.ts`; `build-workbook.ts:142-178` | `tests/unit/export/build-workbook-style.test.ts` | Met |
| AQP-530 `/` redirect (DEF-164) | checks the person first, then the landing page | `(portal)/page.tsx`; manifest row with no `nav` | `home-redirect.test.ts`, `home-redirect.spec.ts`, role matrix | Met |
| AQP-527 / DEF-163 migration rule, frozen migrations, deploy lock | T1 to T6 | `AccucutOps.psm1`, `tests/unit/migration-transactions.test.ts` | AQP-527 combined review (round 2 APPROVE WITH COMMENTS), Pester | Met |

## Areas covered

- **Server, in full:**
  - `estimate-inputs.ts`, `input-change-audit.ts`, `estimate-service.ts` (`viewReaders`, `partDetailOf`, add, move and delete with traces, `placeForAdd` depth cap), `image-service.ts`;
  - `estimate-status-service.ts` (`sendBack`), `user-service.ts` and `user-repository.ts` (server reset), `throttle-repository.ts` (`clear(tx)`);
  - `cost-details-service.ts`, `config-read-service.ts` (`lookupOf`);
  - `export-service.ts`, `rows.ts`, `formula-cells.ts`, `build-workbook.ts`, `workbook-style.ts`;
  - `route-manifest.ts`, `send-back/route.ts`, `file-response.ts`, `csp.ts`, and the new and changed schemas.
- **§9 (2) areas, including unchanged callees:**
  - Engineer cost visibility: `page.tsx`'s role switch, `review-page.tsx`, `part-form-seed.ts`, the tree `label`;
  - approval: Send back against Approve and Unlock, all under `lockEstimate`;
  - auth: the server reset, the `/` redirect;
  - data integrity: the Lead's save (conditional on revision, keys written back untouched, hidden-field rule), and tree writes with their audit in the same transaction.
- **Client (logic, not layout):**
  - `unlock-dialog.tsx` (`SendBackFormHost`), `review-actions.tsx`;
  - `review-save-gate.ts`, `review-tree-edit.ts`;
  - `tree-width.ts` (`localStorage` guarded in try/catch);
  - `lib/masters/master-rules.ts`.
- **Earlier findings:** every line of the three records above, checked in the code at `e2483eb6`.

## Areas not covered (or only lightly)

- **The leave guard (`leave-guard.ts`, +555) and the review island:** I read them only for how they interact with the rest. They had 36+ findings over many rounds in the #845, #855 and #811 combined reviews, all closed or accepted. QLT-G-04 records the dependency risk.
- **The PowerShell install, update and restore scripts:** not re-read. The #681, #699, #715, #730 and AQP-527 combined reviews covered them, and the Windows package run was green at `371cf89e`.
- **CSS, layout and conformance (DEF-095 to DEF-138), responsive design, accessibility, and first-load bytes:** these belong to the other reviewers and to QA.
- **No suites were run.** CI on `e2483eb6` was in progress at writing. Its result is evidence for master, not for this report.

## Issues for other roles

- **developer (hardening window):** QLT-G-01, #913: the E2E and the client test of Send back, before G8. QLT-G-02: delete the dead code. Also close #696 (fixed in code).
- **product-manager / ux-expert:** QLT-G-03: should the Engineer see the send-back reason?
- **qa-engineer:** DEF-165 (#911). The nightly needs a load seed and a Lighthouse row that suit CR-02 item 1 (type into a Part under the Main Assembly, and measure `costs/1.1`). Without them, NFR-009, NFR-010 and NFR-011 have no reading at G8.
- **orchestrator:** add QLT-G-02, QLT-23, QLT-24, QLT-27 and AQP-403 QLT-01 to the DL-312 list, each with an issue.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/quality.md` (records-u worktree; not committed, the orchestrator commits)
- Jira / GitHub updates: GitHub #913 (QLT-G-01, Major, labels `ai-delivery`, `tech-debt`, `final-review`); one summary comment on AQP-1
- Open questions: QLT-G-03 (product-manager: show the send-back reason to the Engineer?). QLT-C-04 and QLT-C-05 are still with the product-manager
- Risks raised: none new. DEF-165 (#911) means G8 has no current NFR-009, NFR-010 or NFR-011 reading until it is fixed (QA's issue)
- Recommended next agent: developer, for #913 in the hardening window (the E2E and the dialog unit test). Then master, to read the CI result of `e2483eb6` and take this report into the G8 inputs
