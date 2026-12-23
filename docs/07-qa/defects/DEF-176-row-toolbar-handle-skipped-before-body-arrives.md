# DEF-176: A Tab from a row's field before the lazy toolbar body arrives skips the row's move handle (#939, G8-C-FIRSTLOAD-194; AQP-448 TB-5; WCAG 2.2 SC 2.4.3, Level A); `estimate-tree.spec.ts:484` fails on `master` push 47360647937 (`18121a2f`)

> Logged 2026-12-04 by qa-engineer on master's DL-551 (1): Sev-2 provisional, type Product (the mechanism is in #939's product change), bound to G8-C-FIRSTLOAD-194 and AQP-540. Read only: nothing was run or re-run, no local browser (DL-233).

| Field | Value |
|-------|-------|
| Story / AC | AQP-448 TB-5 ("Tab from a row's field reaches its handle"; the row toolbar, TS-1 to TS-17 reserved height and order); the lazy `RowActions` trim, G8-C-FIRSTLOAD-194 (#939). Conformance: WCAG 2.2 SC 2.4.3 Focus Order (Level A) |
| Severity | **Sev-2 Major, provisional** (DL-551 (2)): an AC fails with a workaround (Tab again after the body arrives, or Shift+Tab), and the order of focus is broken for that moment. Rarity weighs in the lane, not the grade (DL-537 (3)) |
| Priority | P2. **Master is RED on this (DL-293 merge freeze, DL-551 (3))**: nothing squashes until the fix or a revert has landed and its push run has been read |
| Type | **Product** (DL-551 (1)) |
| Status | **Verified and CLOSED in CI (5 Dec 2026): fix B, #948, squashed as `74d1a475`; `:488` (was `:484`) passed attempt 1 at three widths on its `master` push 47529033886; Stage 11b `/estimates/[code]` 193,121 B; the DL-562 L2 terms were met and the freeze lifted (test plan 0.3.239). Jira AQP-542 is Done. The Slow-4G hand check row below stays blank.** Record brought up to date 10 Dec 2026 by qa-engineer. The time-box text that follows is the 4 Dec state: Open (4 Dec 2026). Fix forward, option B (a focusable handle stand-in in the shell that hands focus to the real handle on arrival), time-boxed to **04:30Z Sat 5 Dec (10:00 local)**; if no fix PR has a green run of record by then, or Stage 11b `/estimates/[code]` goes above 193,500 B, or the review finds a Blocker or Critical, a revert PR of #939 (`git revert` of `18121a2f`) merges instead (DL-551 (2)). **G8-C-FIRSTLOAD-194 is NOT closed**; it closes on the fix's green `master` push |
| Found by / date | CI, read by qa-engineer, 2026-12-04, on the first `master` push after #939's squash |
| Build / commit | `master` `18121a2f` (#939 on `904011e9`), push run 47360647937 |
| Environment | GitHub-hosted runner, Stage 12 E2E shard 2 (job 145136920793, 19.4 min, a normal shard) at [tablet]; shard 1 (job 145136920620, 20.3 min) at [mobile] |
| Jira / GitHub | Jira **AQP-542** (priority High) / GitHub **#947**. Labels: Jira `ai-delivery`, `aiid-DEF-176`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-2`, `final-review`, `product`; GitHub `bug`, `sev-2`, `ai-delivery`, `final-review`. Jira: relates to **AQP-540** (DEF-174) and AQP-541 (DEF-175). Bound to G8-C-FIRSTLOAD-194 |

## Steps to Reproduce
1. Open an estimate's parts tree (the Engineer's SCR-05 tree, the Lead's review tree, or the phone drawer) so that its rows mount, for example straight after a reload; the toolbar body of each row is fetched when the row mounts (`useLazyComponent`).
2. At once, focus a row's field (`part(page, '1').focus()`) and press Tab, before the body chunk has arrived.
3. Until the body arrives, the group holds an `aria-hidden` box with no control in it, so Tab skips the row's toolbar and lands on the next focusable element. Nothing moves the focus back when the body arrives.

## Expected Result
A Tab (or Shift+Tab) from a row's field reaches that row's move handle whether or not the toolbar body has arrived (AQP-448 TB-5). A press on whatever stands in for the handle before the arrival does nothing harmful and loses no focus; when the body arrives, focus on the stand-in moves to the real handle (DL-551 (2), fix behaviour).

## Actual Result
`[tablet] tests/e2e/estimate-tree.spec.ts:484` failed on **both** attempts in `master` push run 47360647937 (shard 2, 19.4 min): at `:532`, `expect(handleOf(page, '1')).toBeFocused()` ("Received: inactive") for the whole 15 s, with the handle resolved in the Parts tree navigation (31 and 32 polls: `button[data-move-handle]`, `aria-label="Move 1 Main Assembly"`). `[mobile]` was **flaky** on the same case in shard 1 (attempt 1 failed, the retry passed). The step comes right after `page.reload()` and `showTree()`.

## Evidence
- Run 47360647937 (`push`, `18121a2f`): shard 2 `1 failed`, 679 passed (19.4 min); `[tablet] estimate-tree.spec.ts:484` failed at 15:37:24Z (attempt 1) and 15:38:09Z (retry); shard 1 `1 flaky`: `[mobile] estimate-tree.spec.ts:484`, 680 passed (20.3 min). Failure text identical on both tablet attempts (line 532, "Expected: focused, Received: inactive", 15 s).
- The same case **passed at all three widths** on #939's run of record 47352322773 and on `master` pushes 47337464294 and 47330019337 (and `904011e9`). On `master`, `18121a2f` differs from `904011e9` by #939 only.
- Shard 2 ran 19.4 min against 20.2 min on the earlier `master` push 47337464294, so this is not a slow-shard reading.
- Master's code read of `row-actions.tsx` on `18121a2f` (DL-551 (1)): until the body chunk arrives the group holds an `aria-hidden` box with no control in it, so a Tab from the row's field before the arrival skips the row's toolbar; after a reload the rows mount when the tree is shown and each starts the fetch then, so the test's immediate Tab can beat the arrival. It applies wherever `RowActions` is drawn: the Engineer's SCR-05 tree, the Lead's review tree and the phone drawer.
- QLT-02 of #939's review (deferred by DL-549 (5), pulled into this fix by DL-551): the missing case, a browser test that holds the body chunk back.

## Occurrence 2 (5 Dec UTC, QA read in the shard log; nothing run, no re-run)
- **`master` push run 47466576165, head `7d256244` (#955, cross-spawn 7.1.0 to 7.1.1, `package-lock.json` only), shard 2, job 145504767490** (`678 passed`, `2 flaky`, 19 skipped; Playwright 29.2 min, job 31.2 min). `[tablet] tests/e2e/estimate-tree.spec.ts:484` **failed attempt 1 and passed the retry** (**FLAKY**). Attempt 1 failed after 40.2 s at `:532`, `expect(handleOf(page, '1')).toBeFocused()` ("Expected: focused, Received: inactive", 15 s; locator `getByRole('navigation', { name: 'Parts tree' }).getByRole('button', { name: /^Move 1 / })`), finished 02:43:02Z: the same assertion and text as occurrence 1. The retry passed in 47.1 s.
- **Reading:** same signature as occurrence 1 (`:532`, `toBeFocused` on the "Move 1" handle), on a push whose diff is a lock file only. The mechanism in this record (a Tab before the lazy toolbar body arrives) is still in `master`, because the fix (#948) is not merged. Occurrence 1 failed [tablet] on both attempts and [mobile] flaky; this one failed [tablet] attempt 1 only. **DEF-176 stays open, Sev-2 provisional, Product.** The `master` occurrence list is now two pushes: 47360647937 (`18121a2f`) and 47466576165 (`7d256244`). A QA observation only; the grade and the fix path are DL-551's.
- **Same job, second flake:** `[tablet] estimate-tree.spec.ts:915` (AQP-405 AC-4, the W-915 case) failed attempt 1 at 19.3 s and passed the retry (7.2 s): DEF-177, its fourth occurrence.

## Suspected Area
`src/components/features/estimate-workspace/row-actions.tsx` (the shell: the `aria-hidden` box until the body arrives) and `row-actions-body.tsx`; `useLazyComponent`. **Fix (DL-551 (2); the developer designs the mechanism):** a focusable handle stand-in in the shell, with the focus handed to the real handle on arrival; nothing else in the toolbar's order, reveal rule, reserved height (TS-1 to TS-17) or delete path changes. **Proof, test-first:** a browser test that holds the body chunk back (route interception) and checks the Tab from a row's field to the handle, **red on `18121a2f` at three widths and failing by the mechanism, not by a time-out elsewhere**, green with the fix; then the released chunk replaces the stand-in with no row moving; `:484` passes on attempt 1 at three widths on the run of record. Stage 11b `/estimates/[code]` at or below 193,500 B. The reviewer of #939 re-reads the fix diff (narrow §9 (2): delete stays behind its dialog, no focus trap, no shift). A test-only wait before the first Tab (option A) is rejected: it would hide a real keyboard effect (DL-404).

## Hand check (DL-551 (5))
In the A1 hand session after the fix: open an estimate with the browser's network throttled ("Slow 4G"), Tab from a row's field at once, and confirm the handle takes the focus. To be listed with the by-hand items in `g8-regression-summary.md`.

## Verified on the `master` push of the fix (qa-engineer, 5 Dec 2026; test plan 0.3.239; read only, DL-233)
**CLOSED in CI on DL-562 L2 and DL-566.** #948 (fix B, the focusable handle stand-in) squashed as `74d1a475` at 14:10:40Z; its `master` push run 47529033886 is green on attempt 1 (all six jobs). The case that failed on occurrences 1 and 2, AQP-448 TB-5, now reads `estimate-tree.spec.ts:488` (#948 added four lines above it): **attempt 1 at three widths** ([mobile] 26.4 s, [tablet] 27.9 s, [desktop] 22.9 s), no retry. The held-chunk cases (QLT-02 `:1362`, `:1392`, DL-559 (i) `:1434`, (iii) `:1482`, and (ii) `:1461`, (iv) `:1504` at [desktop], where they run), the handle drags, `estimate-review-tree.spec.ts:64` and `estimate-first-load.spec.ts` pass on attempt 1; over 183 entries of `estimate-tree*`, `estimate-review-tree` and `estimate-first-load`: 144 passed, 39 skipped by design, 0 failed, 0 flaky. **Stage 11b `/estimates/[code]` 193,121 B**, 379 B under 193,500 B, read by hand. The merge freeze lifts on this record. G8-C-FIRSTLOAD-194 (size and first load) closes. **Still owed, not a CI term:** the "Slow 4G" hand check in the A1 session (DL-551 (5), test plan section 14.9). Watch from here: the case is `:488`; a failure on any attempt comes to master the same day (DL-562 L4).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found by CI: `estimate-tree.spec.ts:484` [tablet] both attempts, [mobile] flaky, on `master` push 47360647937 | CI, read by qa-engineer | 2026-12-04 | run 47360647937 |
| Graded Sev-2 provisional, Product; fix B time-boxed to 04:30Z Sat 5 Dec; merge freeze | master | 2026-12-04 | DL-551 |
| Held-back-chunk test, red on `18121a2f` at three widths | developer | | |
| Fixed (handle stand-in) | developer | | |
| Reviewer's re-read of the fix diff | reviewer of #939 | | |
| Verified on the fix's `master` push (`:484` three widths on attempt 1, TS and TB read, Stage 11b at or below 193,500 B); G8-C-FIRSTLOAD-194 closed | qa-engineer | 2026-12-05 | run 47529033886 (`74d1a475`): `:488` (was `:484`) attempt 1 at three widths; 11b 193,121 B |
| Hand check with "Slow 4G" in the A1 session | delivery lead with QA | | |
