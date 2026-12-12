# CR-04 Consistency Check: PRD v0.76, UX 0.44, catalogue v1.20 and sizing r6

| Field | Value |
|-------|-------|
| Owner | product-owner |
| Date | 2026-12-12 |
| Asked by | orchestrator (prepare CR-04's backlog for Ready, Jira AQP-1) |
| Compared | `docs/02-product/prd.md` v0.76 (6.8, 6.8.7; commit `b4271a98`), `docs/02-product/release-plan.md` 0.71 (5.14), `docs/03-ux/ux-spec.md` 0.44 (0.11), `docs/01-discovery/requirements-catalog.md` v1.20 (commit `4bce4b4c`), `docs/04-architecture/cr04-customer-master-sizing.md` r6 (commit `f6d94b06`), `docs/00-governance/decision-log.md` DL-622, DL-624, DL-734 to DL-744 |
| Method | Reading and searching the documents, and the three source files `src/lib/auth/step-up.ts`, `src/lib/auth/change-password.ts` (the lockout is 15 minutes, as the screens say) and `prisma/schema.prisma` (CR-03's snapshot table is not in this checkout). No build, no test run, no Jira story read (none exists yet). The PRD was re-read after the product-manager's message that v0.76 was committed |
| Result | **0 Critical. 3 Major open (CC4-03, CC4-04, CC4-05). 10 Minor open (CC4-01, 02, 06 to 13). 2 closed during the check (CC4-14, CC4-15).** None blocks the UX confirmation (DL-737); two of the Majors keep 14.03 and 14.04 from Ready (DoR item 12), and CC4-05 must be settled **before** the delivery lead confirms the screens |

## 1. The seven checks

| # | Check | Result | Issues |
|---|-------|--------|--------|
| 1 | Every Must FR covered by an epic | **Pass.** FR-123 to FR-135 and FR-137 to FR-140 (17 Must) are all in EPIC-14 (AQP-581) and in a story; FR-136 (Should) is in the candidate story 14.06. PRD v0.76 adopts FR-137 to FR-140 as Must and FR-134 as an unconditional Must | CC4-01, CC4-02 |
| 2 | Every user-facing FR has a UX screen | **Pass with gaps.** ux-spec 0.11.9 covers FR-123 to FR-135; FR-137 to FR-140 are on SCR-28 (password dialog, To restore, spelling row) and FR-134, FR-140 on SCR-12 and SCR-28. Gaps below | CC4-03, CC4-04, CC4-05, CC4-06 |
| 3 | Every FR and NFR in the architecture coverage | **Pass for the design; gap for the architecture document.** Sizing section 8 covers FR-123 to FR-135 and the DL rows. `architecture.md` has no CR-04 section and no ADR-023 yet, by the architect's decision (sizing section 9), so its coverage matrix lacks FR-123 to FR-140 and NFR-037 to NFR-041 | CC4-07, CC4-08 |
| 4 | Terminology consistent | **Minor differences only.** "Short name" on screens, "Customer Code" as the Excel heading and "Code (the Short name)" in the PRD and the catalogue agree; Q-50 is open (A drawn) | CC4-09 |
| 5 | UX and architecture agree | **Agree on every rule re-checked** (list in section 3). Differences: the Add form, the preview's life, and some error states | CC4-06, CC4-10, CC4-11 |
| 6 | Sequencing | **Pass.** S1 (migration, rules, service, page) before S2 before S3; S3 stacked on S2; the DL-737 gate before any code; the shared-migration order is an epic dependency. One shape issue: S2 as one story is too big; rows C4-10 to C4-12 are not stories | CC4-12 |
| 7 | NFRs allocated | **Pass.** NFR-037 to NFR-041 and NFR-002, 013, 017, 019 are allocated to story ACs (the table "NFR allocation" in the epic file) | CC4-08 |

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
| FR-133 (UR-067) | 14.01 AC-7; 14.03 AC-9; 14.04 AC-3 | SCR-16 (gap CC4-03) | C4-3, C4-7, C4-13; 3.7 |
| FR-134 (UR-068) | 14.04 AC-1 to AC-6, AC-8 | SCR-12 download states; SCR-28 card | C4-13; 3.3.2, 3.9 |
| FR-135 (UR-069) | 14.01 AC-9; 14.02 AC-1; 14.04 AC-2 | SCR-26; Admin only | C4-9; 4.3 |
| FR-136 (UR-070) | 14.06 (candidate, Should) | SCR-28 "Download problem rows" (gap CC4-05) | 6.3 optional |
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

## 4. Gaps, with severity and owner

| ID | Sev | Gap | Owner | Needed before |
|----|-----|-----|-------|---------------|
| CC4-01 | Minor | **PRD v0.76 cites AC-CR04-19 to 29; the catalogue v1.20 runs to AC-CR04-33** (the product-manager wrote while v1.20 was uncommitted). By number the PRD cites 01 to 05, 07, 10, 11, 13, 15 to 20, 22 to 29 and the range 19 to 24; **not cited: AC-CR04-06, 08, 09, 12, 14 and the four new ones 30 to 33.** AC-CR04-30 (two e-mail addresses, P09) belongs to FR-123 and FR-129; AC-CR04-31 (number reading) and AC-CR04-32 (a file that lost its styling is not refused) to FR-129; AC-CR04-33 (the tick box) to FR-130 and FR-131. The epic's ACs already carry all 33 | product-manager | G4 of CR-04; no effect on the stories |
| CC4-02 | Minor | The epic key: the PRD calls it EPIC-14 ("the number is the product-owner's"), the orchestrator asked for the label `aiid-EPIC-CR04`. **Settled here:** EPIC-14 is Jira AQP-581 with the label `aiid-EPIC-CR04`; stories use `aiid-STORY-14.NN`. The PRD epic table should carry AQP-581 | product-manager | G4 |
| **CC4-03** | **Major** | **SCR-16 (the audit screen) has no words for the three new event kinds or for the new field names.** The sizing gives `master.restored` "its SCR-16 words (row C4-3)", `customer.import.confirmed` (with a file name and counts) and `customer.list.downloaded` (a count, no customer), and extends `details` with `customerType`, `state`, `pincode`, `country`, `gstin`, `phones`. ux-spec 0.44 names SCR-16 only as "the audit screen" (0.11.9) and says "restored by import" in a card. The Event filter list, the Object column, the Before to after wording and the description of SCR-16 for these kinds are not drawn. The build-must-match-design rule makes a developer's invention a defect | ux-expert | 14.03 and 14.04 Ready (DoR item 12); small |
| **CC4-04** | **Major** | **The "Added by an import on ..." and "Brought back by an import on ..." notices on SCR-27 (UXA-16) have no data source in the architecture.** No column marks a customer as imported (sizing 2.1 adds five columns only); the add entry has no `via`, only the restore entry does (3.7); the page reads by an explicit select (4.1). The UX also does not say how long the notice stays (until the next edit, for ever, or for a period). Either the page reads the latest audit entry, or a column is added to the S1 migration; the choice changes S1's migration (expand-only) and its confidentiality tests | solution-architect (source), ux-expert (lifetime of the notice) | 14.01 migration design is frozen; 14.03 AC-10 |
| **CC4-05** | **Major** | **The mock-ups draw a "Download problem rows" and a "Download skipped rows" control (SCR-28 Problems panel and "Result, some skipped"; UXA-7: a second sheet "Problems"), but FR-136 is Should and is not in the size (optional, +0.5 to 0.75 day, sizing 6.3).** The delivery lead is about to confirm these screens (DL-737). If they confirm a control that is not built, the build deviates from a confirmed design, which is a defect. Decide before the confirmation: **promote FR-136 to the build** (story 14.06 becomes Ready, +0.5 to 0.75 day), **or** the ux-expert removes or marks the control and the line about the second sheet on the screens shown to the delivery lead | product-manager (scope), ux-expert (screens) | **The delivery lead's UX confirmation (DL-737)** |
| CC4-06 | Minor | Error states without a screen. The architecture refuses with 409 `IMPORT_CONFLICT` ("Something changed while importing. Preview the file again."), 409 `IMPORT_FILE_CHANGED`, 400 `MALFORMED_UPLOAD` and 503 with `Retry-After` (a busy pool; also on the download). The UX has "Preview out of date" (its title covers "the file or the data changed"), "Import failed" (says "try again", which is the wrong advice after a conflict) and "Could not check". Say which state each answer uses, or add wording | ux-expert | 14.03 Ready |
| CC4-07 | Minor | `architecture.md` has no CR-04 section, ADR-023 is reserved but not written, and the coverage matrix lacks FR-123 to FR-140 and NFR-037 to NFR-041. By design (sizing section 9: not before the delivery lead's answers and the UX confirmation). The stories cite the sizing note as the architecture of record; row C4-11 (story 14.05) writes ADR-023 and the sections | solution-architect | 14.05; the first CR-04 merge |
| CC4-08 | Minor | NFR-037 to NFR-041 are the product-manager's proposals ("the architect confirms"): the 10 s and 5 s of NFR-037 are proposed figures (the architect's budget is 30 s transaction, 60 s route). The test strategy and test plan carry no CR-04 section | solution-architect (confirm), qa-engineer (plan) | Before merge |
| CC4-09 | Minor | Wording differences: "problem rows" (tab, `Download problem rows`) against "skipped rows" (result, `Download skipped rows`); "To restore" (group) against "brought back" (prose); "restored by import" (card) against the audit label (CC4-03). "Short name" against "Customer Code" waits on Q-50 (A drawn); if the delivery lead answers B, every exact message in the ACs changes | ux-expert; business-analyst (Q-50) | UX confirmation |
| CC4-10 | Minor | **The life of a preview.** ASSUMPTION-84 says "30 minutes without action"; PRD NFR-041 says "discarded 30 minutes after the last action"; sizing 3.5 signs `expiresAt = previewedAt + 30 minutes` (fixed) and ux-spec says "kept for 30 minutes". The ACs use "30 minutes from the preview" (the build). Align the two documents with it, or the architect says that a sliding expiry is wanted | business-analyst, product-manager | G4 of CR-04 |
| CC4-11 | Minor | **Add customer: dialog or page.** Sizing row C4-4 reads "Customer page and Add dialog" and the built Add is a dialog (`customer-form-dialog.tsx`); UXA-3 and SCR-27 "New customer" make Add a **page**, `/masters/customers/new`, and the pencil opens the page in edit mode. UX calls its routes "a sketch" (0.11.4) and sizing 3.1 lists only the import page. The architect confirms the routes (`/new`, the edit state) and that `new` cannot clash with `[id]`, and renames the row | solution-architect | 14.01 Ready (not blocking: the AC follows the UX) |
| CC4-12 | Minor | **Story shape.** (a) S2 as one story has about 20 ACs and 7.5 to 11.75 developer-days and fails DoR items 5 and 16; I split it by workflow step into 14.02 and 14.03. (b) Rows C4-11 and C4-12 are not user stories; I propose the enabler 14.05 (justified in the epic). (c) Row C4-10, the section 9 (2) review, is each story's pre-merge review, not a task of the developer; S2 and S3 share one pass | scrum-master (adopt or change) | Jira creation |
| CC4-13 | Minor | Sizing I-5 (open for the scrum-master): the CR-03 snapshot story's ACs must carry the explicit column list and the cross-test (DL-624 (6)). CR-03's table is not in this checkout, so whether CR-03 is on `master` when CR-04 merges is unknown here; 14.01 AC-9 adds the cross-test if it is | scrum-master | CR-03 story Ready |

**Closed during the check.**
- **CC4-14 (Info).** The architect's I-9 (the screens' wording for "counts differ" and for a replayed result) is satisfied by ux-spec 0.44 ("Preview out of date" for an increase only; "Result shown again"); I-8 (size for the PRD) is satisfied by PRD v0.76 and release plan 5.14. The architect marks both closed in the sizing. Owner: solution-architect.
- **CC4-15 (was Major while the PRD was at v0.75).** The PRD had no FR-137 to FR-140, FR-134 was a Must "only on the planned recovery path", FR-133 and NFR-041 said "no values" without the Code and Name exception of DL-742, and the epic row named FR-123 to FR-136. PRD v0.76 (`b4271a98`) fixes all four. Not counted above.

## 5. Sizing items addressed to the product-owner

| Item | Status |
|------|--------|
| **I-12** (ACs that r5 makes testable: S3 round trip, format read-back, active only, audit entry with no value; S2 password first with the shared lockout, the to-restore group, the restore entry and restored list, case-only P05, a spelling change in both groups, P09; merge order S2 and S3 back to back) | **Closed.** The ACs are in the epic file Part B (14.04 AC-1, 3, 5, 7; 14.03 AC-2, 8, 9; 14.02 AC-5, 7, 8); the merge order is epic AC E-AC-10 |
| I-13 (ux-expert) | Closed by the ux-expert (`8ea477b2`); nothing for me |
| I-5 (scrum-master) | Open for the scrum-master (CC4-13) |
| I-9, I-8 | Closed here as information (CC4-14) |

## 6. Issues for other roles (summary)

- **product-manager:** CC4-01, CC4-02, CC4-05 (scope decision on FR-136 before the UX confirmation), CC4-10, CC4-08.
- **ux-expert:** CC4-03, CC4-05, CC4-06, CC4-09, the notice's lifetime in CC4-04.
- **solution-architect:** CC4-04 (source of the import notices), CC4-07, CC4-08, CC4-11, CC4-14.
- **business-analyst:** CC4-10 (ASSUMPTION-84 wording), Q-50.
- **scrum-master:** CC4-12, CC4-13; create the Jira stories from the epic file Part B.
- **delivery lead (main session):** the UX confirmation in their own words (DL-737), after CC4-05 is settled.
