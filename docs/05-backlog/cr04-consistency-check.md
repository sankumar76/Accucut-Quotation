# CR-04 Consistency Check: PRD v0.78, UX 0.46, catalogue v1.21 and sizing r7 (second pass; first pass: PRD v0.76, UX 0.44, catalogue v1.20, sizing r6)

| Field | Value |
|-------|-------|
| Owner | product-owner |
| Date | 2026-12-12 (first pass `a6c1083a`; second pass after the architect, ux-expert, product-manager and business-analyst answers) |
| Asked by | orchestrator (prepare CR-04's backlog for Ready, Jira AQP-1) |
| Compared | Second pass: `docs/02-product/prd.md` v0.78 (6.8, 6.8.7), `docs/02-product/release-plan.md` (5.14), `docs/03-ux/ux-spec.md` 0.46 (0.11, SCR-16), `docs/01-discovery/requirements-catalog.md` v1.21, `docs/04-architecture/cr04-customer-master-sizing.md` r7, `docs/00-governance/decision-log.md` DL-622, DL-624, DL-734 to DL-748. First pass: PRD v0.76 (`b4271a98`), release plan 0.71, ux-spec 0.44, catalogue v1.20 (`4bce4b4c`), sizing r6 (`f6d94b06`) |
| Method | Reading and searching the documents, and the three source files `src/lib/auth/step-up.ts`, `src/lib/auth/change-password.ts` (the lockout is 15 minutes, as the screens say) and `prisma/schema.prisma` (CR-03's snapshot table is not in this checkout). No build, no test run, no Jira story read (none exists yet). The PRD was re-read after the product-manager's message that v0.76 was committed |
| Result (third pass, 2026-12-12) | **0 Critical, 0 Major open. 1 Minor open: CC4-09 (Q-50 only, the delivery lead's answer). Closed: CC4-01 to CC4-08, CC4-10 to CC4-15.** First pass was 3 Major (CC4-03, 04, 05) and 10 Minor open; the second pass left 5 Minor open (CC4-08, 09, 10, 12, 13); CC4-08 and CC4-10 closed in this pass, CC4-12 and CC4-13 by the scrum-master. Nothing blocks the UX confirmation (DL-737). The stories are READY except DoR item 18 (see the epic file Part C and the Jira comments of 2026-12-12) |
| Second-pass sources | sizing r7 `125e6abb`; ux-spec 0.45 `8f55d4bd`, 0.46 `5ec4249f`, `7f3f2680`; PRD v0.77 `85209801`, v0.78 `9a8ed26d`; catalogue v1.21 `c905ce32`; decision log DL-745 to DL-748 (`358765c1`, `fc1ec797`). Each closure was verified in the new text |

## 1. The seven checks

| # | Check | Result | Issues |
|---|-------|--------|--------|
| 1 | Every Must FR covered by an epic | **Pass.** FR-123 to FR-135 and FR-137 to FR-140 (17 Must) are all in EPIC-14 (AQP-581) and in a story; FR-136 is Later (DL-748), kept only as the marked candidate 14.06. PRD v0.76 adopted FR-137 to FR-140 as Must and FR-134 as an unconditional Must; v0.77 has 17 Must and no Should | CC4-01, CC4-02 |
| 2 | Every user-facing FR has a UX screen | **Pass.** ux-spec 0.11.9 covers FR-123 to FR-135; FR-137 to FR-140 are on SCR-28 (password dialog, To restore, spelling row) and FR-134, FR-140 on SCR-12 and SCR-28; SCR-16 "Customer entries" now covers the audit entries (0.45); FR-136 has no screen and needs none (Later). First-pass gaps CC4-03 to CC4-06 are closed | none open |
| 3 | Every FR and NFR in the architecture coverage | **Pass for the design, which now lists FR-123 to FR-140 and NFR-037 to NFR-041 in sizing section 8 (r7); the architecture document itself is deferred by design.** `architecture.md` has no CR-04 section and no ADR-023 until story 14.05 AC-1, a docs PR that must merge before the first CR-04 code PR (sizing 9, r7). Nothing CR-04 merges before G8 | CC4-07 and CC4-08 closed |
| 4 | Terminology consistent | **Minor differences only.** "Short name" on screens, "Customer Code" as the Excel heading and "Code (the Short name)" in the PRD and the catalogue agree; Q-50 is open (A drawn) | CC4-09 |
| 5 | UX and architecture agree | **Agree on every rule re-checked** (list in section 3), and now on the Add page and routes (CC4-11), the origin line and its source (CC4-04), the error answers (CC4-06) and the nine audit field words (CC4-03). The preview's life now reads the same in the PRD (v0.79), the catalogue and the build | none open (CC4-10 closed) |
| 6 | Sequencing | **Pass.** S1 (migration, rules, service, page) before S2 before S3; S3 stacked on S2; the DL-737 gate before any code; the shared-migration order is an epic dependency (DL-746); the ADR-023 docs PR before the first CR-04 code PR (r7). One shape issue: S2 as one story is too big (split 14.02 and 14.03); rows C4-10 to C4-12 are not stories | CC4-12 closed (adopted by the scrum-master) |
| 7 | NFRs allocated | **Pass.** NFR-037 to NFR-041 and NFR-002, 013, 017, 019 are allocated to story ACs (the table "NFR allocation" in the epic file); NFR-037's measure is in 14.02 AC-10, 14.03 AC-4 and 14.05 AC-3 | CC4-08 closed |

## 2. The FR to story map (check 1 and check 2)

| FR (UR) | Story | UX screen and state | Architecture rows and sections |
|---------|-------|---------------------|-------------------------------|
| FR-123 (UR-057) | 14.01 AC-1, AC-2 | SCR-27 new, only required fields, warnings | C4-1, C4-2, C4-3, C4-4; 2.1, 2.2, 3.4, 4.1 |
| FR-124 (UR-058) | 14.01 AC-3 | SCR-12 "List from H1" | C4-3, C4-4; 4.1 |
| FR-125 (UR-059) | 14.01 AC-3, AC-4 | SCR-12 row link | C4-4; 4.2 |
| FR-126 (UR-060) | 14.01 AC-4 | SCR-27 read-only | C4-3, C4-4; 4.1, 4.2 |
| FR-127 (UR-061) | 14.01 AC-5, AC-6 | SCR-27 edit, Short name change | C4-3, C4-4 |
| FR-128 (UR-062) | 14.01 AC-5, AC-8 | SCR-27 phone numbers edited | C4-1 to C4-4; 2.2, 2.3 |
| FR-129 (UR-063) | 14.02 AC-1 to AC-5 | SCR-28 choose file, rejections | C4-5; 3.1 to 3.4 |
| FR-130 (UR-064) | 14.02 AC-5 to AC-8; 14.03 AC-1 (tick box) | SCR-28 preview tabs, summary, action bar | C4-6, C4-8; 3.4 |
| FR-131 (UR-065) | 14.03 AC-3 to AC-8 | SCR-28 password, importing, results | C4-7, C4-8; 3.6 |
| FR-132 (UR-066) | 14.02 AC-10 | SCR-28 nothing to import | C4-6; 3.4 |
| FR-133 (UR-067) | 14.01 AC-7; 14.03 AC-9; 14.04 AC-3 | SCR-16 "Customer entries" (0.45) | C4-3, C4-7, C4-13; 3.7 |
| FR-134 (UR-068) | 14.04 AC-1 to AC-6, AC-8 | SCR-12 download states; SCR-28 card | C4-13; 3.3.2, 3.9 |
| FR-135 (UR-069) | 14.01 AC-9; 14.02 AC-1; 14.04 AC-2 | SCR-26; Admin only | C4-9; 4.3 |
| FR-136 (UR-070) | 14.06 (**Later, DL-748: not built now**) | none: the controls are removed from SCR-28 in ux-spec 0.46 | 6.3 optional, not in the size |
| FR-137 (UR-071) | 14.03 AC-1, AC-2 | SCR-28 tick box, password dialog | C4-7, C4-8; 3.6.1 |
| FR-138 (UR-072) | 14.02 AC-7; 14.03 AC-5, AC-8, AC-9 | SCR-28 To restore, restored list | C4-3, C4-6, C4-7, C4-8; 3.4, 3.6, 3.7 |
| FR-139 (UR-073) | 14.02 AC-5, AC-7; 14.03 AC-5 | SCR-28 spelling row; SCR-27 capitals-only dialog | C4-6, C4-7; 3.10 |
| FR-140 (UR-074) | 14.04 AC-7 | (no screen: the preview shows zero changes) | C4-13; 3.3.2 (d) |

No FR is without a story and no story is without an FR. FR-140 has no screen of its own: its evidence is the preview of SCR-28 with 0 changes, so it is not a gap.

## 3. What agrees (checked, no action)

- **Format of record.** Catalogue AC-CR04-21 and BR-104, sizing 3.3.2, PRD 6.8.7 and DL-744 agree on every point: the 11 widths to full precision, row height 24.9 on every written row (header included), the data font `FF000000`, the header font `FFFFFFFF` on fill `FF4A7085`, thin automatic borders on four sides, wrap off, the autofilter `A1:K<n+1>`, Pincode and Mobile as text, `bestFit` not an exact point.
- **Limits.** 1 MB, 2,000 rows, 10 phone entries, 30 characters per entry and the field limits (Code 10, Name 100, Type 40, Address 500, State 60, Pincode 10, Country 60, E-mail 254, GSTIN 20) are the same in ASSUMPTION-87 and ASSUMPTION-82, sizing 2.1, 2.2 and 3.2, UX 0.11.7 and 0.11.8, and PRD NFR-038.
- **Password first.** BR-102, sizing 3.1 and 3.6.1, UX 0.11.8 (the dialog's words, "Neither message ... says anything about the file") and DL-739 agree. The lockout is 15 minutes in `change-password.ts`, as the screen says.
- **Tick box.** DL-743, BR-105, sizing 3.5 (acknowledged counts checked after the password, 409 `IMPORT_PREVIEW_CHANGED`) and UX UXA-5 agree. The "counts differ" refusal is for an **increase** only; UX states this (closes the architect's I-9, see CC4-14).
- **Audit values.** BR-097, sizing 3.7, DL-742 and PRD v0.76 FR-133 and NFR-041 agree: the Code and the Name are the only values an entry keeps.
- **Restore, spelling, one e-mail, active-only download.** BR-101, BR-081, P09, BR-098 against sizing 3.4, 3.9, 3.10 and UX "To restore", "Update row", P09, "Download states".
- **Admin only.** BR-094, sizing 3.1 and 4.3, UX D-CR04-9 row and PRD NFR-040.
- **No real data.** Every figure is invented in every document read; no document records the workbook's location.

## 4. Gaps, with status, severity and owner

**Second pass (2026-12-12, after the architect's r7, the ux-expert's 0.45 and 0.46, the product-manager's v0.77 and v0.78, the business-analyst's v1.21 and master's DL-745 to DL-748).** Each closure below was checked by reading the new text of the document named, not taken from the message that announced it. First-pass wording is kept in the Gap column; the Status column is new.

| ID | Sev | Gap (first pass) | Owner | Status, 2026-12-12 |
|----|-----|------------------|-------|--------------------|
| CC4-01 | Minor | PRD v0.76 cited AC-CR04-19 to 29; the catalogue runs to AC-CR04-33 | product-manager | **Closed.** PRD v0.77 (`85209801`), kept in v0.78: FR-123 cites AC-CR04-30; FR-129 AC-CR04-30 to 32; FR-130 and FR-131 AC-CR04-33. AC-CR04-06 sits inside the cited range 05 to 07; 08, 09, 12 and 14 are not cited by number in the PRD but are carried by the epic file (Part B) and the catalogue, so no story is affected |
| CC4-02 | Minor | The PRD did not carry the Jira key of EPIC-14 | product-manager | **Closed.** PRD v0.77: "EPIC-14 (Jira AQP-581, label aiid-EPIC-CR04)" in the epic row and the version line |
| CC4-03 | Major | SCR-16 had no words for the new audit entries or field names | ux-expert | **Closed.** ux-spec 0.45 (`8f55d4bd`), section SCR-16 "Customer entries", mock-up `SCR-16.html#state=cr04`: the import summary (Event `Customer import`), the restore and the Code spelling change (Event `Master data edit`), the download (Event `Customer download`), the closed list of nine field words, the Event filter gains the two kinds, the phone cards. The nine words match the architect's `details` list one to one (sizing 3.7, r7) |
| CC4-04 | Major | No data source for the "Added / Brought back by an import" notice, and no lifetime | solution-architect, ux-expert | **Closed.** ux-spec 0.45 (section 0.11.4): the line stays until the customer's next audit entry; the rates sentence stays while no rate differs. Sizing r7 `125e6abb` section 4.4 **confirms it, with no new column and one index `idx_audit_log_object` in S1's migration** (still expand-only), and `via: 'import'` on the import add. +0.25 day in C4-4. Stories: 14.01 AC-4, AC-8; 14.03 AC-10. One residue for the ux-expert, **sizing I-15** (a Process Master default change that moves a rate also hides the line; the ux-spec may say so). Not a gap in the stories, which test it. The lifetime is still a recommendation the delivery lead may change in the DL-737 review (only the rule in 4.4 would change, no column) |
| CC4-05 | Major | The mock-ups drew "Download problem rows" and "Download skipped rows" but FR-136 was Should and unsized | product-manager, ux-expert | **Closed.** The delivery lead answered "Not now" (**DL-748**, `fc1ec797`). ux-spec 0.46 (`5ec4249f`, `7f3f2680`) removes both controls, the second sheet's line and their marks, keeps the Problems list as the way to fix rows (UXA-7 withdrawn). PRD v0.77 moves FR-136 to Later (17 Must, no Should); catalogue v1.21 defers UR-070 and the second half of UR-065. No size change. Story 14.06 is Later (this pass) |
| CC4-06 | Minor | Error answers without a screen | ux-expert | **Closed.** ux-spec 0.45: the table "What each answer of the server shows". `IMPORT_PREVIEW_CHANGED`, `IMPORT_FILE_CHANGED` and `IMPORT_CONFLICT` show "Preview out of date" (not "Import failed"); `MALFORMED_UPLOAD` at Preview shows the new "Upload not readable"; 503 at Preview shows the new "Portal busy"; 503 at Confirm shows "Import failed" ("try again in a moment"); 503 on the download shows the new `cr04dlbusy` state on SCR-12. In the stories: 14.02 AC-2, 14.03 AC-3 and AC-4, 14.04 AC-3 and AC-8 |
| CC4-07 | Minor | No CR-04 section in `architecture.md`, ADR-023 unwritten | solution-architect | **Closed as a backlog item, work moved into 14.05 AC-1.** Sizing r7 confirms the deferral with no stub (section 9) and a **binding order: the docs PR with ADR-023, the architecture and test-strategy sections must merge before the first CR-04 code PR merges**, and each code PR names it as a dependency (CLAUDE.md section 8). Section 8 of the sizing now lists FR-136 to FR-140 and NFR-037 to NFR-041. `architecture.md` and `test-strategy.md` still have no CR-04 text today, by design; nothing CR-04 merges before G8, so there is no time cost |
| CC4-08 | Minor | NFR-037 to NFR-041 were PM proposals; the 10 s and 5 s unconfirmed; the test plan had no CR-04 section | solution-architect, product-manager, qa-engineer | **Closed.** The architect confirms the figures and defines the measure (sizing r7, 5.1: server time, upload excluded, slowest of three at the Windows rehearsal, CI fails only above 30 s). PRD v0.78 (`9a8ed26d`) NFR-037 states exactly that (I-16). **`docs/07-qa/test-plan.md` section 18A (`fb398369`) now holds the CR-04 plan and takes the same measure** (checked: the section says server time only, figure of record the slowest of 3 at the Windows rehearsal, H1 smoke on a database with no customer data, and cites 14.05 AC-3, 14.02 AC-10 and 14.03 AC-4). The stories carry the measure |
| CC4-09 | Minor | Wording differences; Q-50 | ux-expert, business-analyst | **Narrowed, still open on Q-50 only.** The "problem rows" / "skipped rows" pair now names two moments (the Problems tab before saving, the Skipped rows list after it) and both download labels are gone (0.46). ux-spec 0.45 states the rule "brought back before saving, restored in the log after" and keeps both on purpose. **Still open: Q-50** (the label "Short name" on screens against the heading "Customer Code" in Excel; answer A drawn, and if the delivery lead answers B every exact message in the ACs changes) |
| CC4-10 | Minor | The life of a preview: "30 minutes without action" against a fixed 30 minutes | business-analyst, product-manager | **Closed.** Catalogue v1.21 (`c905ce32`): ASSUMPTION-84, BR-082 and DR-018 say "30 minutes from the preview" (a fixed life), as sizing 3.5 and ux-spec build it. **PRD v0.79 (`827471fc`): NFR-041 now says the token stops working 30 minutes after the preview is made, "a fixed time from the moment of the preview, not from the last action"** (checked in the PRD text). The stories already said "from the preview" |
| CC4-11 | Minor | Add customer: dialog or page | solution-architect | **Closed.** Sizing r7 section 3.1: Add is a page at `/masters/customers/new`, the pencil opens `[id]?edit=1`, `new` cannot clash with `[id]` (customer IDs are UUIDs; the manifest gets two page entries, both `ADMIN_ONLY`), row C4-4 is renamed, no size change. 14.01 AC-1 and AC-3 |
| CC4-12 | Minor | Story shape: S2 split into 14.02 and 14.03; the enabler 14.05; row C4-10 is a review, not a task | scrum-master | **Closed 2026-12-12 (scrum-master): adopted.** S2 is two stories (14.02, 14.03) and 14.05 is an enabler story; the reasons and four conditions (one release unit, the seam committed first, screens split by file, docs part merges first) are in `docs/05-backlog/cr04-build-plan.md` section 2. Row C4-10 is not a story: it is the "Review gate" sub-task of each critical story. Jira: AQP-582 to AQP-586 |
| CC4-13 | Minor | Sizing I-5: CR-03's snapshot story must carry the explicit column list and the cross-test | scrum-master | **Closed 2026-12-12 (scrum-master): CR-03 is not on `origin/master` (`4f1be5cd`) today** (no CR-03 commit, no `master_snapshots` table, newest migration `20261204100000`), and no CR-03 story exists in Jira yet. Which of the two merges second is not fixed, so the rule is recorded and checked at merge: whichever merges second adds the cross-test (DL-624 (6)); 14.01-T10 (AQP-596) is the check at CR-04's merge; the AC text for CR-03's snapshot story is in `docs/05-backlog/cr04-build-plan.md` section 2. Sizing I-5 is satisfied for the scrum-master's half; the owner who cuts CR-03's stories carries the text |

**Count after the third pass: 0 Critical, 0 Major open. Minor open: CC4-09 (Q-50 only). Closed: CC4-01 to CC4-08, CC4-10 to CC4-13, and (first pass) CC4-14, CC4-15.** None blocks the DL-737 confirmation by the delivery lead. The three first-pass Majors are closed.

**Update 2026-12-12 (scrum-master, after the stories were created):** CC4-12 and CC4-13 are closed (rows above). CC4-10 was closed by PRD v0.79 (`827471fc`) and sizing I-15 by ux-spec 0.47 (`41d12ecf`). **Update 2026-12-12 (product-owner, third pass):** CC4-08 and CC4-10 are closed (rows above, each checked in the new text); the stories AQP-582 to AQP-586 were validated against the DoR in Jira (READY except item 18 for 14.01 to 14.04; READY for 14.05). The Result line at the top is current.

**Closed in the first pass.**
- **CC4-14 (Info).** The architect's I-9 (the screens' wording for "counts differ" and for a replayed result) is satisfied by ux-spec 0.44 ("Preview out of date" for an increase only; "Result shown again"); I-8 (size for the PRD) is satisfied by PRD v0.76 and release plan 5.14. Owner: solution-architect.
- **CC4-15 (was Major while the PRD was at v0.75).** The PRD had no FR-137 to FR-140, FR-134 was a Must "only on the planned recovery path", FR-133 and NFR-041 said "no values" without the Code and Name exception of DL-742, and the epic row named FR-123 to FR-136. PRD v0.76 (`b4271a98`) fixes all four.

**New observations in the second pass (not gaps).**
- **UXQ-1 is still unanswered** (master found no answer, DL-748): the customer page opens read-only with an Edit customer button (UXA-1) unless the delivery lead changes it in the DL-737 review. The ACs follow the drawn answer.
- **The size moved to r7: 18.0 to 27.75 developer-days, likely 21.75** (+0.25 for the origin line, +0.25 to 0.5 for the delta review). PRD v0.78 and release plan carry it. DL-745's band (about 39 to 58 developer-days after G8) is unchanged.
- **DL-746 and DL-747 change two process lines in the epic** (the draft migration is never applied to a persistent database and is re-stamped at merge; the review may run early on a finished draft, with a mandatory delta review). Both are in the epic's Dependencies.

## 5. Sizing items addressed to the product-owner

| Item | Status |
|------|--------|
| **I-12** (ACs that r5 makes testable) | **Closed** (first pass). The ACs are in the epic file Part B |
| **I-17 (r7)** (ACs for the origin line, the `audit_log` index, the Add page, the nine SCR-16 words, and 14.03 AC-10) | **Closed here.** 14.01 AC-1 (Add page), AC-3 (pencil, `?edit=1`), AC-4 (origin line from the latest entry, rates sentence), AC-7 (the nine words), AC-8 (the index, no new column); 14.03 AC-10 (the import add writes `via: 'import'`; the line shows after an import add or a restore and goes after the next entry, a default change included). The architect may mark I-17 closed |
| I-13 (ux-expert) | Closed by the ux-expert (`8ea477b2`) |
| I-15 (ux-expert) | Closed by ux-spec 0.47 (`41d12ecf`): one sentence under SCR-27 says that a Process Master default change that moves a rate also hides the origin line. The stories already tested it (14.01 AC-4, 14.03 AC-10) |
| I-16 (product-manager) | Closed by PRD v0.78 (`9a8ed26d`) |
| I-5 (scrum-master) | Open for the scrum-master (CC4-13) |
| I-9, I-8 | Closed (CC4-14) |

## 6. Issues for other roles (summary, after the second pass)

- **product-manager:** none open (CC4-10 closed by PRD v0.79).
- **ux-expert:** none open (I-15 closed by ux-spec 0.47). UXQ-1 and the DL-737 review with the delivery lead (the build must match the confirmed screens).
- **qa-engineer:** none open (CC4-08 closed: `docs/07-qa/test-plan.md` section 18A).
- **business-analyst and delivery lead:** Q-50 (the label "Short name" or "Customer Code"; CC4-09).
- **solution-architect:** mark I-17 closed; write ADR-023 and the architecture and test-strategy sections in the 14.05 docs PR before the first CR-04 code PR.
- **scrum-master:** done 2026-12-12: CC4-12 and CC4-13 decided; Jira stories AQP-582 to AQP-586 with 53 sub-tasks created from the epic file Part B (none for 14.06, which is Later); plan in `docs/05-backlog/cr04-build-plan.md`. The stories stay To Do until the product-owner posts `READY` and DL-737 is recorded.
- **whoever cuts CR-03's snapshot story (product-owner, scrum-master):** carry the cross-test AC text of the build plan, section 2 (sizing I-5).
- **delivery lead (main session):** the UX confirmation in their own words (DL-737); UXQ-1; OQ-PM-32 at G8.
