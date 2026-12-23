# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 10, at the merge head

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the combined security-and-quality delta review at merge under DL-747 (5) and DL-940 (2) (c), following `delta-9.md` |
| Review round | 12 (delta 10) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1106 (head `d38f60df`; still draft, label `do-not-merge`) |
| Delta reviewed | `9aa2bf38..d38f60df` on `origin/feat/AQP-583-customer-import-preview`: one commit, `d38f60df` (parent `9aa2bf38`), "P04 keeps a line break as a space so lone surrogates cannot join (SQR-583-78)". No merge, no rewrite |
| Merge of `master` | None in this delta. The merge base is still `5a9f32f1` |
| Migration | Unchanged: the delta touches nothing under `prisma` |
| Delta size | 2 files, +13 / -2. `src/lib/masters/customer-import-checks.ts` (one character and the comment); `tests/unit/customer-import-checks.test.ts` (one new test) |
| CI | **Run 51151234860 (CI, `pull_request`) on `d38f60df` was PENDING when read** (2026-12-22T19:38Z, read once, no wait loop): all six jobs (Stages 1 to 11b, E2E shards 1 to 5) were queued. Nightly 51151234808 was in progress, with "CI feedback time" still running; when it is red, that is the accepted non-required red (DL-762 (b)). Run 51147854184 on `9aa2bf38` is superseded by this head |
| Date | 2026-12-22 |
| **Verdict** | **APPROVE WITH COMMENTS**, on the condition that run 51151234860 goes fully green. 0 Blocker, 0 Critical, 0 Major, 0 Minor open. SQR-583-78 and SQR-583-79 are closed |

## 1. SQR-583-78: closed

- **The fix.** `customer-import-checks.ts:38` now reads `stored.replace(/[\r\n]/g, ' ')`, the first fix that `delta-9.md` proposed.
  - A space is neither a control nor a format character.
  - It is a BMP character that cannot pair with a surrogate.
  - So every other code point of the string is read just as `customerDetailProblem`'s `HIDDEN_OR_CONTROL_BESIDES_LINE_BREAKS` reads it. The two rules now give the same answer for every string, not just for every single code point.
- **The comment** (`:30-35`) no longer says "the same set". It says "gives the same answer", and it explains why a space is used and not nothing. That is accurate.
- **My check.** I ran a `node -e` comparison with no project code loaded. It compared the form's address rule with the new rule over all 177,156 strings of length 0 to 5 built from 11 tokens: both halves of two surrogate pairs, `\n`, `\r`, a letter, a space, U+200B, U+0007 and U+E0001. **0 differences.** Before the fix, the same kind of strings differed (delta 9, section 2). This agrees with the developer's report.
- **The test** is `customer-import-checks.test.ts:102-109`:
  - a lone high surrogate, a line break and a lone low surrogate in an Address give no reason, for `\n`, `\r\n` and `\r`;
  - the real pair U+E0001 gives P04 on Address, so the test cannot pass by accepting everything.

  The developer reports it red before the fix and green after. I did not rerun it; CI Stage 6 is the evidence. The existing P04 and line-break cases (`:87-100`) are unchanged.
- **Security:** no change to the route, the token, the reader, the limits or NFR-002. Nothing becomes more permissive than the form.

## 2. SQR-583-79: closed (PR body read with `gh pr view 1106`, read only)

The body now covers each item listed in `delta-9.md` section 6:

- **The update from master.** `f311b73a`, `a59b1455`, `9aa2bf38` and `d38f60df` are recorded with the right facts: master's migration taken byte for byte with no 14.02 migration, the four 14.01 files, the P04 move, the dropped refactor with no change in behaviour, and `min-w-64`.
- **The 2026-12-15 commits** are listed with their findings.
- **The developer's local checks** are recorded.
- **Stale text.** The top line no longer says do-not-merge. The 14.01 banner is marked as history. The checklist and the Gates boxes are ticked, and "Open findings" points to `delta-9.md`.

Two small points remain. Neither keeps the finding open:

- The 2026-12-15 list leaves out `cd0bc60a` (SQR-583-67). That commit appears only in the "Commit note" line further down. A one-line addition would fix it.
- The Gates box names delta 9 as the review at merge. With this head, delta 10 is that review, and the green run 51151234860 still has to be added. Both belong in the orchestrator's merge-time edit, together with the run.

## 3. Findings

No new Blocker, Critical, Major or Minor finding.

| ID | Severity | Status at `d38f60df` |
|---|---|---|
| SQR-583-78 | Minor | **Closed** (section 1) |
| SQR-583-79 | Minor | **Closed** (section 2) |
| SQR-583-69 (b), 70, 76, 80, 81, 82, 83 | Info | Unchanged from `delta-9.md` |

## 4. What is needed before merge

1. **Run 51151234860 fully green on `d38f60df`.** That means Stages 1 to 11b, changed-code coverage at or above 80 %, all five E2E shards and the required "Stages 1 to 11". "CI feedback time" is the only accepted red (DL-762 (b)). If the head changes, it needs a new delta read.
2. **At merge (orchestrator):**
   - add the green run and "delta 10" to the body;
   - clear the draft state and the `do-not-merge` label (G8 is GO, DL-939);
   - squash.

   If `master` moves first, use GitHub's update-branch only, as in `delta-9.md` section 7 item 4.
3. **Stacked branches.** 14.03 (#1112) and 14.04 (#1110) need the fix-up described in `delta-9.md` section 7. That fix-up must now also take this P04 line (the space) from `master`.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-10.md`
- Jira / GitHub updates: none. Read only:
  - `gh pr view 1106` (head, draft, labels, body)
  - `gh run list --commit d38f60df`; `gh run view 51151234860` (CI, pending); `gh run view 51151234808` (Nightly, in progress)
- Open questions: none
- Risks raised: none
- Recommended next agent: orchestrator, to squash once run 51151234860 is fully green
- Verdict: **APPROVE WITH COMMENTS**, on the condition that run 51151234860 goes fully green.
  - Closed: SQR-583-78, 79.
  - Open: Blocker 0, Critical 0, Major 0, Minor 0, Info 7 (69 (b), 70, 76, 80 to 83).
