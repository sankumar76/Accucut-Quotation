# CR-04 Build Plan: stories 14.01 to 14.05 in Jira, the two lanes, the rules for branches and resources, CC4-12 and CC4-13

| Field | Value |
|-------|-------|
| Owner | scrum-master |
| Date | 2026-12-12 |
| Epic | EPIC-14, Jira AQP-581 (`docs/05-backlog/epics/EPIC-14-customer-master.md`, ACs in Part B) |
| Sources | `docs/04-architecture/cr04-customer-master-sizing.md` r7 (rows C4-1 to C4-13, 6.1, 6.2, 2.6, 5.1, I-5); `docs/05-backlog/cr04-consistency-check.md` (second pass); `docs/00-governance/decision-log.md` DL-734 to DL-748; `docs/standards/definition-of-ready.md`; CLAUDE.md sections 8 and 9 |
| Status | Stories created in Jira as To Do (Draft) on 2026-12-12. **Ready for Dev, 13 Dec 2026** (AQP-582 to AQP-586): item 18 is met by the delivery lead's confirmation of the UX in their own words on 13 Dec (DL-737 confirmation, 13 Dec; DL number to follow). Q-50 Option A (label "Short name" reads from "Customer Code"; ASSUMPTION-93), Q-49 (1 MB / 2,000 rows), UXQ-1 (read-only page with "Edit customer") and Add as a full page at `/masters/customers/new` are accepted as drawn. Draft PRs only; nothing merges before G8 (DL-734) |
| Data rule | Invented data only. The customer's real workbook and its location are not opened or recorded anywhere in this note or in the Jira texts |

## 1. What exists in Jira

| Story | Jira | Sub-tasks | Points (relative; the points field is not configured) | Days (architect, r7) | Labels |
|-------|------|-----------|------------------|------|--------|
| 14.01 Customer record and page (S1) | AQP-582 | 12 (AQP-587 to AQP-598) | 8 | 5.25 to 8.0 + share of C4-9 | `ai-delivery`, `aiid-STORY-14.01`, `agent-scrum-master`, `sprint-01`, `cr-04`, `critical-review` |
| 14.02 Import, read and preview (S2a) | AQP-583 | 13 (AQP-599 to AQP-611) | 8 | 4.25 to 6.5 + share | same pattern, `aiid-STORY-14.02` |
| 14.03 Import, password, confirm, result (S2b) | AQP-584 | 13 (AQP-612 to AQP-624) | 5 | 3.25 to 5.25 + share | `aiid-STORY-14.03` |
| 14.04 Download of the current list (S3) | AQP-585 | 10 (AQP-625 to AQP-634) | 3 | 1.75 to 2.5 + share | `aiid-STORY-14.04` |
| 14.05 Documentation and both-set-up verification (enabler) | AQP-586 | 5 (AQP-635 to AQP-639) | 2 | 1.0 to 2.0 | `aiid-STORY-14.05`, `cr-04`, `enabler` (no `critical-review`) |
| 14.06 Skipped-rows download | none | none | none | none | **Later (DL-748): no Jira story** |

Totals: 5 stories, 53 sub-tasks (each sub-task carries its AC IDs and its C4 row in the summary; sub-tasks are about half a day to one day; the steps are in each description). Share of C4-9 (1.0 to 1.25 days, one row in the sizing) is split 0.4, 0.3, 0.3, 0.2 across 14.01 to 14.04: my split, the architect's total is unchanged. Sub-tasks named "Review gate" (label `review-gate`; 14.01-T12 AQP-598, 14.02-T13 AQP-611, 14.03-T13 AQP-624, 14.04-T10 AQP-634) are the section 9 (2) review of row C4-10; the reviewers and the orchestrator own them, not a developer.

**Sprint label.** The project has one sprint label in use, `sprint-01` (CR-01's stories, `cr-01`, carry it; no `sprint-02` exists), and `critical-review` marks a section 9 critical story. I used `sprint-01`, `cr-04` and `critical-review`. The points field is blank on AQP (CLAUDE.md 1a), so the points live in each description. If a Jira rule assigns by sprint label, tell me before it moves these stories into a closed sprint; they merge after G8 whatever the label says.

## 2. Decisions

### CC4-12: the split of S2 and the enabler 14.05 (scrum-master): ADOPTED, with four conditions

**Adopted:** S2 is two stories, 14.02 (read and preview, C4-5, C4-6, preview half of C4-8) and 14.03 (password, confirm, result, C4-7, confirm half of C4-8); 14.05 is a story for C4-11 and C4-12.

**Why S2 is split.** One S2 carries about 20 acceptance criteria (the DoR allows 3 to 10, item 5) and 7.5 to 11.75 developer-days (item 16, one sprint). The seam is a real one: the preview writes nothing, and it ends at a signed token and an agreed answer schema; the confirm starts at that token. The two halves have different risk (input that can corrupt data; the bulk write and the password-first reader), so each gets its own review focus. The split also lets the second developer start the confirm screens as soon as the answer schema is committed, which is the parallelism the architect's critical path needs.

**Why 14.05 is a story and not folded into 14.04.** It is an enabler that builds no feature: ADR-023 and the architecture text span S1 to S3; the NFR-037 and NFR-039 evidence can exist only after S3; the release note and rollback runbook cover the migration (S1) and the import (S2) together. Folding it into 14.04 would take that story from 1.75 to 2.5 days to up to 4.5 and would put a docs PR that must merge **first** inside the story that is built **last**, which is a cycle. In Jira it is two parts: the docs sub-task (AQP-635, a merge gate) and the verification sub-tasks (AQP-636 to AQP-639).

**Row C4-10 is not a story.** It is the per-story combined review of section 9 (2). It appears as one "Review gate" sub-task in each critical story and is not a developer task.

**Conditions.**
1. **14.02, 14.03 and 14.04 are one release unit**: one review pass (DL-747 (2)), merged back to back, no release between (DL-735). 14.02 is never released alone.
2. **The seam is committed first.** 14.02's first commit holds the preview's answer schema and the token shape (AQP-599), so the screens of 14.03 and 14.04 can proceed in parallel.
3. **The screens are split by file, not by line.** Preview components belong to 14.02 and the confirm bar, password dialog and result components belong to 14.03 (C4-8 is one screen in two stories); a shared file is changed append-only to keep the stacked branches rebasable.
4. **14.05's docs part merges first** (section 4). 14.05 needs no UX confirmation by item 18 (no screen), but its docs sub-task waits for DL-737 by choice, so the ADR describes a confirmed design.

### CC4-13: is CR-03 on `master` when CR-04 merges (sizing I-5): CR-03 IS NOT ON `master` TODAY; the rule is recorded; the check is a step in 14.01

**Evidence (2026-12-12).** `git fetch -q origin && git log origin/master --oneline | grep -i "CR-03"` returns one line, `db578b35 docs(ux): ux-spec 0.42 ... SCR-03/04/05/22 mock-ups [AQP-539] (#943)`. That is a false hit ("SCR-03" matches "CR-03" case-insensitively); no CR-03 commit exists. `origin/master` is at `4f1be5cd`; its `prisma/schema.prisma` has no `master_snapshots` table; the newest migration is `20261204100000_task_folder_path_free_text`. The release plan (5.11, 5.12, 5.14.5) says nothing of CR-03 is built before G8, CR-03 merges about Mon 21 Dec (range Fri 18 to Wed 30 Dec), and the written lane order puts CR-04 behind CR-03. No CR-03 epic or story exists in Jira yet (a search by label and text found none), so the "CR-03 snapshot story" of sizing I-5 does not exist to be edited.

**Which merges second is not fixed.** CR-04 has a pre-G8 head start and could be review-ready before CR-03 is built, so the order on the day is open. So the rule is binding on both sides and checked at the moment of merging, not assumed now:

1. **Whichever of CR-03 and CR-04 merges second adds the cross-test** (DL-624 (6) (b), sizing 2.6): no `customers` column except the ID, and no `customer_phones` data, reaches `master_snapshots`. It is part of the second one's section 9 (2) review (2.6 (c)).
2. **If CR-04 merges second:** 14.01-T10 (AQP-596) is the check. When 14.01 is ready to merge, look in `origin/master` for `master_snapshots` in `prisma/schema.prisma`. Present: add the cross-test in 14.01 (its AC-9 already says so) against CR-03's builder. The delta review at merge reads CR-03's builder as one of the code CR-04 calls (DL-747 (5) (d)).
3. **If CR-04 merges first** (14.01 is on `master` and CR-03's builder is not): the PR says so in one line, and the cross-test is CR-03's. It must be an acceptance criterion of CR-03's snapshot story when that story is cut. Text for that story (I-5, closes the scrum-master's half; the owner who cuts the story adds it):
   > *Given* CR-03's snapshot builder. *Then* it lists its columns for every table it reads and never selects `*`, and it stores customers by ID and rates only (DL-624 (6) (a)). *And, if CR-04's migration (the five new `customers` columns and `customer_phones`) is on `master` when this story merges,* a cross-test shows that no `customers` column except the ID and no `customer_phones` data reaches `master_snapshots`; it is reviewed in this story's section 9 (2) review (DL-624 (6) (b), (c)). If CR-04 merges later, the cross-test is CR-04's (AQP-582 AC-9).
   The product-manager's allowance for this is 0.25 developer-day on CR-03 if CR-04 merges first (release plan 5.14.5); it is not in either figure.
4. **Whoever finds the answer is not what the PR says** (a builder using `*`, a snapshot holding a customer column) raises it as a Blocker in the review: the table is immutable and cannot be erased (R-C4-6).

## 3. Dependencies: what blocks start and what blocks merge

Jira uses the link "is blocked by". One link type cannot say both things, so the story or sub-task link carries a comment and the two kinds sit on different issues:

| Kind | Expressed as | Meaning |
|------|--------------|---------|
| **Blocks start** | A link from a **sub-task** (or the gate) to the blocked story | The work named in the sub-task must be on the earlier branch before the blocked story's dependent work starts |
| **Blocks merge** | A link between **stories**, or from the docs sub-task AQP-635, with "MERGE gate only" in the link comment | The earlier PR must merge first; it does not stop work on a branch |
| **Human gate** | DoR item 18, DL-737 (no Jira link) | Nothing starts, C4-1 included |

| Link (blocked story is blocked by) | Kind | Why |
|------|------|-----|
| AQP-583 (14.02) is blocked by AQP-587 (14.01-T1, migration, C4-1) and AQP-589 (14.01-T3, lib rules, C4-2) | start | 14.02's database work and checks use them; its reader, generator and pure checks may start sooner |
| AQP-583 is blocked by AQP-582 (14.01) | merge, stacked branch | 14.01 merges first |
| AQP-584 (14.03) is blocked by AQP-599 (14.02-T1, answer schema and token shape) | start | the confirm and its screens need the token and schema |
| AQP-584 is blocked by AQP-583 | merge, stacked branch | back to back |
| AQP-585 (14.04) is blocked by AQP-584 | merge, stacked branch | the round-trip test needs the import; the preview card needs the preview. Its pure part (AQP-625 constant and writer, AQP-628 read-back) has no such dependency |
| AQP-586 (14.05) is blocked by AQP-585 | start of the verification part only | rows C4-12 and the proofs need the import and the download |
| **AQP-582, AQP-583, AQP-584, AQP-585 are each blocked by AQP-635 (14.05-T1, the ADR-023 docs PR)** | **merge only** | the docs PR must merge before the first CR-04 code PR merges (sizing r7 section 9; CLAUDE.md section 8). It does not delay any start. It is a link to the sub-task, not to 14.05, so Jira shows no cycle with 14.05's own dependency on 14.04 |

Every code PR names the merged docs PR in its description. A PR that does not is refused at merge (14.05 AC-1).

**Nothing merges before G8 (DL-734 (1)).** Every CR-04 PR is a **draft** PR until then. A draft migration PR does not count as "open" (DL-746 (1)) and is never applied to a persistent database (DL-746 (4)): it runs only on CI's and local throwaway databases; it is re-stamped later than the newest migration on `master` before it is marked ready and again just before merge (DL-746 (3)). The owner of the shared migrations (DL-530 (4) (c)) decides when CR-04's migration PR is marked ready, one at a time; if it stops being expand-only the owner is told first (DL-746 (6)). The section 9 (2) review may run on the finished drafts before G8, 14.02 to 14.04 in one pass; the delta review at merge is mandatory (DL-747).

## 4. Order of merge after G8

1. The ADR-023 docs PR (AQP-635), docs-only, `docs-auto` policy.
2. 14.01 (AQP-582), carrying the migration; the owner re-stamps it; the CR-03 check of CC4-13 runs now.
3. 14.02, 14.03 and 14.04 (AQP-583, 584, 585), back to back, after the one review pass and its delta review.
4. The verification part of 14.05 (AQP-636 to AQP-639).
A bad merge is undone by a new PR, never by rewriting `master` (CLAUDE.md section 8).

## 5. The two-developer lane split

Basis: sizing r7 6.1. Critical path **C4-1, C4-2, C4-5, C4-6, C4-7, then the review**, about 9.5 to 14.0 days; second developer **C4-3, C4-4, C4-8, C4-9 and C4-13**, 7.5 to 11.75 days, then C4-11 and C4-12. Two developers need about 10.25 to 15.0 working days from the UX confirmation, likely about 12.25.

| Lane | Work, in order | Sub-tasks |
|------|----------------|-----------|
| **A: critical path** | C4-1 migration, C4-2 shared rules | AQP-587, AQP-588, AQP-589 (14.01-T1 to T3) |
| | then, on 14.02's branch stacked on 14.01: seam commit, reader, header and cells, checks, matching, diff, token | AQP-599 (answer schema and token shape; first), AQP-600, 601, 602, 603, 604, 605, 606, 609 (security tests) |
| | then, on 14.03's branch: leading-part reader, confirm route, checks, transaction, re-plan and replay, audit, failure matrix | AQP-612 to AQP-618, 622 (security tests) |
| | then the review gate, fixes, the delta review | AQP-611, AQP-624, AQP-634, AQP-598 |
| **B: second developer** | first 2 to 3 days (while A does C4-1 and C4-2): the pure parts that need nothing of A: 14.04's format constant, writer and read-back; 14.02's invented workbook generator; the form screens against the API contract of sizing 4.1 with a stub, not merged | AQP-625, AQP-628, the generator half of AQP-599 |
| | then C4-3 and C4-4 on 14.01's branch once AQP-587 and AQP-589 are committed: repository and service, API, list, Add page, page, edit mode, confidentiality tests, E2E | AQP-590 to AQP-597 |
| | then C4-8 against the committed answer schema: import and preview screens, confirm UI, result, page notices | AQP-607, 608, 610 (E2E), 619, 620, 621, 623 (E2E) |
| | then C4-13 on 14.04's branch stacked on 14.03: route, audit, round trip, controls, security, E2E | AQP-626, 627, 629, 630, 631, 632, 633 |
| | then 14.05 (C4-11, C4-12) | AQP-636 to AQP-639 |
| **Docs** | the ADR-023 docs PR, from the solution-architect, after DL-737, finalised against the drafts | AQP-635 |
| **Rehearsal lane** | not CR-04's, but it counts in the cap (section 6) | n/a |

Hand-offs between lanes are commit hashes posted on the story: A tells B when AQP-587 and AQP-589 are on 14.01's branch; A tells B when the answer schema is committed (AQP-599). Hot files, shared by both lanes, are changed append-only and rebased after every push: `src/server/services/audit-events.ts`, `src/server/http/route-manifest.ts`, `src/server/repositories/customer-repository.ts`, `src/components/features/masters/customer-list.tsx`. The review does not start until a draft is finished: every AC built, the Dev Record in the PR description, CI fully green on the draft head (DL-747 (2)).

## 6. Branches, worktrees and resource rules (DL-734 (2), (c); CLAUDE.md section 9)

- **Branch names:** `feat/<KEY>-<slug>`: `feat/AQP-582-customer-record-page`, `feat/AQP-583-customer-import-preview`, `feat/AQP-584-customer-import-confirm`, `feat/AQP-585-customer-list-download`, `feat/AQP-586-cr04-verification`; the docs PR is `docs/AQP-586-cr04-adr-023`. Commits `feat(scope): summary [AQP-582]` with the story key.
- **PRs:** all **draft** until G8. Stacked: each story's PR is based on the previous story's branch (so its diff is its own); at merge, in order, each is rebased onto `master` and retargeted. The DL-747 delta review reads the range-diff of those rebases.
- **Worktrees:** only under `.claude/worktrees/`, one per branch, named `<KEY>-<slug>` (for example `.claude/worktrees/AQP-582-customer-record-page`). **Remove each when its PR is merged, closed or no longer needed:** `git worktree remove <path>` (never with uncommitted work in it; commit or push first), then `git worktree prune`. This plan creates none and removes none of the existing ones.
- **Disk floor: at least 20 GB free on C: at all times.** Check before each new worktree and before each `npm ci`. Measured today: about 26 GB free, so about 6 GB of headroom. A worktree with `node_modules` and a build output is not small, and this checkout already has about a dozen worktrees listed by `git worktree list` that are not CR-04's. So: create the first CR-04 worktree, measure its size after install, and only then create the second; if a new worktree would take C: below 20 GB, stop and report to the orchestrator; do not remove another agent's worktree without the delivery lead's word.
- **Pause local builds during timed rehearsal rows.** No local build, test, install or browser run on the PC while a timed or measured row of the rehearsal is in progress (DL-734 (c); R21 asks that the PC is quiet). The orchestrator pauses CR-04's local work for those rows; the review agent reads diffs and CI results only (DL-747 (3)).
- **The cap is 3 agents in total, the rehearsal lane included.** Two CR-04 developer lanes plus the rehearsal lane is the cap. The review agent and the docs author take a slot only when one is free, and yield to any G8 item. A CR-04 agent that takes a lane from a G8 item is a RISK-046 trigger (DL-745 (4)).
- **Heavy browser tests run in CI only.** Local runs are unit and integration tests the PC can carry; Playwright at three widths and the 2,000-row runs go to CI (CLAUDE.md section 9 (5)).
- **Invented data only**; never open the real workbook; no `.xlsx` committed; no real value or user-folder path in a test, fixture, log, document, Jira or GitHub text.
- **Lint, type-check and unit tests** locally are run through the project's commands (`npm run lint`, `npx tsc --noEmit`, `npm test`); the project runs build tools directly because of the global ask rule.

## 7. Start condition and Ready

**No developer starts, C4-1 included, until the delivery lead has confirmed the UX in their own words and it is recorded as a decision-log entry (DL-737).** Until then, no story leaves To Do. UXQ-1 (the page opens read-only with `Edit customer`) follows the drawn answer UXA-1 unless the delivery lead changes it in that review; any change they ask for is made and re-shown first, and the ACs of 14.01 to 14.03 are re-checked against the new mock-ups.

| DoR item | 14.01 | 14.02 | 14.03 | 14.04 | 14.05 |
|----------|-------|-------|-------|-------|-------|
| 1 to 16 (product-owner pre-check, Part C of the epic file; re-read against the stories as created) | met | met | met | met | met (10, 13, 14, 15 N/A) |
| 17 Tasks and sub-tasks | **met** (12 sub-tasks) | **met** (13) | **met** (13) | **met** (10) | **met** (5) |
| 18 UX confirmed by the delivery lead (DL-737) | **met, 13 Dec 2026** | **met, 13 Dec 2026** | **met, 13 Dec 2026** | **met, 13 Dec 2026** | N/A (no screen); its docs sub-task waited by choice, now clear |
| Product-owner verdict | READY except item 18 | READY except item 18 | READY except item 18 | READY except item 18 | READY |
| Jira status | **Ready for Dev, 13 Dec** | **Ready for Dev, 13 Dec** | **Ready for Dev, 13 Dec** | **Ready for Dev, 13 Dec** | **Ready for Dev, 13 Dec** |

**Transition rule.** I move a story to Ready for Dev only when the product-owner's verdict stands and DL-737 is recorded. **Done on 13 Dec 2026:** the delivery lead confirmed the UX in their own words in chat ("The screen design for customer details looks good" and the answer that "Short Name" reads from "Customer Code"); the delivery lead's confirmation is recorded as "DL-737 confirmation, 13 Dec (DL number to follow)", and this note is updated with the number when master records it. AQP-582 to AQP-586 were moved to Ready for Dev and each carries the comment "DoR item 18 met: DL-737 UX confirmed by the delivery lead 13 Dec; Ready for Dev. Draft PRs only, no merge to master before G8 (DL-734)." The sub-tasks (AQP-587 to AQP-639) were not transitioned; the developer moves them as the work starts.

**Build order from 13 Dec.** (1) 14.05's docs PR (AQP-635, ADR-023, branch `docs/AQP-586-cr04-adr-023`) first, from the solution-architect, finalised against the drafts. (2) 14.01 (migration AQP-587 and shared rules AQP-589 first) and 14.02 (stacked on 14.01's branch; first commit AQP-599) in parallel. 14.02's reader, generator, header rule, cell reading and token need nothing of 14.01; its phone split, limits, check kinds and everything that touches the database wait for AQP-587 and AQP-589 on 14.01's branch (section 5). Then 14.03, 14.04, and the verification part of 14.05. Nothing merges before G8.

## 8. Facts read while preparing the stories (for the reviewers)

- Closed since the epic file was written: **CC4-10** (PRD v0.79, `827471fc`: NFR-041 now says 30 minutes from the preview) and **sizing I-15** (ux-spec 0.47, `41d12ecf`: a Process Master default change also hides the origin line). 14.02 AC-9 and 14.01 AC-4 are worded to match; the epic file's text still lists CC4-10 as open (the product-owner's file, not edited here).
- Still open and not blocking: CC4-08 (the qa-engineer's test plan section), CC4-09 (Q-50), Q-45, UXQ-1, OQ-PM-32.
- Code paths were verified in the worktree and on `origin/master` (`4f1be5cd`); the sizing's line numbers are at that commit, so stories cite symbols by name. New files are proposed names; the developer may choose better ones inside the same folders.
