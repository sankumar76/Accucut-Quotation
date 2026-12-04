# DEF-178: Typed input on the estimate page can be lost with no warning when the leave guard's chunk is pending or stalled (A) or when the autosave chunk fails (B) (STORY-05.08 AC-4, AC-5; STORY-05.10 AC-7a to AC-7f; the lazy-chunk family of DEF-176 and #950)

> Logged 2026-12-04 by qa-engineer under master's DL-554 (3) (the reviewer's audit finding, code read on `master` `18121a2f`) and graded by master's **DL-555**: **Sev-1 PROVISIONAL, type Product**, worked at Sev-1 priority now. Read only: nothing was run, no local browser (CLAUDE.md section 9 (5)); the finding is a code read by the reviewer and by master, and QA re-read every cited line at `18121a2f`. **It is CONFIRMED Sev-1 when the fix PR's red-first test shows a typed value lost with no warning on `master`'s code (as DEF-148 under DL-472); if a part cannot show a loss, QA regrades that part the same day and it goes back to master (DL-555 (2)).**

| Field | Value |
|-------|-------|
| Story / AC | **STORY-05.08** (Jira AQP-316) AC-4 and AC-5: another part, or a new one, takes the form, so while anything is unsaved the person is asked first; the unsaved-changes warning. **STORY-05.10** (Jira AQP-367) AC-7a to AC-7f: the save every 30 seconds and the save when the tab is hidden or the page left. Related: DEF-148 (the earlier leave-guard data-loss defect, DL-472) and the lazy-chunk items DEF-176 (AQP-542) and #950 |
| Severity | **Sev-1 Critical, PROVISIONAL (DL-555)** and **"for master" until confirmed**: test plan section 6 names "data loss" in its Sev-1 row; the guard answers "nothing to protect" before it has loaded, which fails open, and DL-489 grades such a path by outcome, not likelihood. Rarity (a partial network fault, or a page loaded across a redeploy) weighs in the lane, not the grade (DL-537 (3)) |
| Priority | **P1 (Jira Highest).** Worked at Sev-1 priority now (DL-555 (1)) |
| Type | **Product** |
| Status | **Open (4 Dec 2026).** Joins the G8 blocking list. **Fixed BEFORE G8** under F1 (an end-review finding), in its own PR with the §9 (2) combined review, merging next after the TB-5 fix (DEF-176) if it is ready, otherwise the customer fixes go first and it takes the next free slot; T8c: if it cannot fit 194,100 B or cannot reach its run of record by the end of Wed 9 Dec, the delivery lead is told, and a Sev-1 at G8 needs their written word (CLAUDE.md section 9 (3), DL-555 (6)). **Closes on QA's F3 of its `master` push** |
| Found by / date | The reviewer's audit (DL-554 (3)); master's code read (DL-555); QA's re-read at `18121a2f`, 2026-12-04 |
| Build / commit | `master` `18121a2f` (the tip on which master read it). The files and lines below are QA's re-read at that commit |
| Environment | Code read only. No browser run, no CI probe |
| Jira / GitHub | Jira **AQP-544** (priority Highest) / GitHub **#951**. Labels: Jira `ai-delivery`, `aiid-DEF-178`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-1`, `final-review`, `product`; GitHub `bug`, `sev-1`, `final-review`, `ai-delivery`. Jira: relates to **AQP-316** (STORY-05.08) and **AQP-367** (STORY-05.10); cross-linked to GitHub **#950** (the lazy-chunk item; the guard and autosave are removed from #950's scope, since they are fixed here, DL-555 (7)). Also relates to DEF-148, DEF-176 (AQP-542) |

## Steps to Reproduce (by code read; each step is a file and line; no run)
**Part A: the leave guard's chunk is pending or stalled while the fields have arrived.**
1. `estimate-workspace.tsx:123` fetches the guard with `useLazyComponent(loadGuard, true)`; the part fields are fetched separately by `part-form.tsx:76` (`useLazyComponent(loadFields, true)`, a different `import()`). Load the page on a slow or partly failing network so that the fields arrive before the guard.
2. Type into a field, so the form holds a value the server does not hold (a save on blur that failed or was refused, or the focused field's text).
3. Choose another part (`estimate-workspace.tsx:131`, `guarded()`: it asks `askToLeave` only when `saves.isDirty()`), or Sign out (`mayLeave`), or reload, or close the tab.
4. `askToLeave` (`lib/estimates/leave-registry.ts:32` to `:35`): `if (ask === null) request.proceed();`, that is, **the person goes with no question when no guard has registered.** The file's own comment says "the guard's code not here yet ... there is nothing unsaved to protect and the answer is yes at once", which is false once the fields' chunk has arrived before the guard's. `beforeunload` is installed only by the guard (`lib/estimates/leave-guard.ts:637`, `win.addEventListener('beforeunload', onBeforeUnload)`), so a reload or a tab close is also silent. While the guard is pending nothing is drawn; only `guard.failed` draws the danger Notice (`estimate-workspace.tsx:153` to `:158`, SQR-05), and a stalled fetch is neither pending-with-a-message nor failed.
5. The typed value is dropped, with no warning.

**Part B: the autosave chunk fails silently.**
1. `estimate-workspace.tsx:125`: `useLazyComponent(loadAutosave, false)`; the autosave is drawn only when `Autosave !== null` (`:151`), and with `needed` false a failed fetch is not asked for again (`use-lazy-component.ts` asks again once, and only when `needed` is true). Nothing is drawn for a failure.
2. With the autosave chunk failed, the 30-second tick and the save on `visibilitychange` and `pagehide` (`use-autosave.ts`, STORY-05.10 AC-7a to AC-7f) are silently absent.
3. On desktop the guard (if it loaded) still warns on `beforeunload`; on a phone or tablet `beforeunload` is unreliable (iOS Safari ignores it) and a background tab can be discarded, so the focused field's text, which nothing else saved, can be lost with no warning.

## Expected Result
No way out of the page proceeds silently while the estimate's save gate holds anything not yet saved, whether the guard's chunk has arrived, is pending, or has failed: choosing another part and Sign out ask first (after the saves in flight settle), and a reload or a tab close triggers the browser's own leave warning (DL-555 (3), part A; two acceptable designs, the developer's choice). The autosave is fetched with a second try (`needed` true), and if it still fails the page says so with a short danger Notice, as the guard's failure already does (part B).

## Actual Result (by code read)
A typed value that the server does not hold is lost with no question when the guard's chunk is pending or stalled and the fields are present (A), or when the autosave chunk has failed and the focused text is the only copy (B), most readily on a phone or tablet. Nothing in the page says the protection is absent.

## Evidence
- QA re-read at `18121a2f`: `estimate-workspace.tsx:123` (`guard = useLazyComponent(loadGuard, true)`), `:125` (`autosave = useLazyComponent(loadAutosave, false)`), `:131` (`guarded`: `saves.isDirty() ? askToLeave(...) : go()`), `:151` (Autosave drawn only when loaded), `:153` to `:158` (the guard's failure Notice, nothing for pending or for the autosave); `lib/estimates/leave-registry.ts:31` to `:35` (`askToLeave`: `ask === null` calls `proceed()`), and its header comment; `lib/estimates/leave-guard.ts:637` (`beforeunload` only in the guard); `part-form.tsx:76` (the fields' own chunk); `use-autosave.ts` (the tick and the `visibilitychange` and `pagehide` saves).
- Master's re-read (DL-555 (1)) agrees and adds: DL-554 (3)'s count is corrected (3 of the 13 `useLazyComponent` calls handle a failed load, not 2: `part-form.tsx:76` shows a Notice with Try again).
- The same family as DEF-176 (a lazy chunk that is late or fails leaves the person with nothing) and #950; unlike them, the loss here is of typed work.

## Suspected Area
`src/components/features/estimate-workspace/estimate-workspace.tsx` (`:123`, `:125`, `:131`, `:151` to `:158`), `src/lib/estimates/leave-registry.ts` (`:32` to `:35` and the comment), and at most the part form for design (i); the ux-expert's text constant for part B. **The Lead's edit page** (DL-555 (3)): the reviewer states, before the PR opens, whether `review-edit-shell.tsx:18` and `review-tree-editor.tsx` have the same shape; if so it is part A2 of this same DEF and PR. **Scope:** no change to the guard's own dialogs, the save routes or the autosave logic. **Two acceptable designs for A:** (i) the fields are not editable until the guard has registered or has failed with its existing Notice drawn; or (ii) a first-load fallback in the workspace (a plain confirm after the saves settle, plus a `beforeunload` while dirty and no guard is registered), withdrawn when the guard registers (about 150 B, measured at the merge, never estimated).

## Proof, test-first (DL-555 (4); the developer's PR, QA reads it)
1. A browser test that **holds the guard's chunk back** (route interception), types a value whose save is refused or held, then (a) chooses another part and (b) reloads: **on `master` the value is gone with no question (red at three widths)**; with the fix the person is asked (or, for design (i), cannot type until the guard is there, and the test asserts that).
2. A test that **fails the autosave chunk twice**: on `master` no Notice (red); with the fix the Notice is drawn and the chunk was asked for twice.
3. Each red is printed with its plant (DL-117); no retry, wait or time-out change (DL-404). The existing leave-guard, autosave and Save draft suites stay green at three widths. Stage 11b `/estimates/[code]` at or below 194,100 B (measured).

## F3 for the close (DL-555 (5))
On the first `master` push after the squash QA re-reads, at three widths, the leave-warning (`leave-guard*`, `leave-guard-history`), autosave (`estimate-autosave`), Save draft and workspace suites, the two new cases on attempt 1, the Stage 11b figure and the watches (W-915, W-939, DEF-158, DEF-144, G8-C-DEF053). No regression or rehearsal repeat. **Grade confirmation:** if the red-first run shows a loss on `master`'s code, DEF-178 is CONFIRMED Sev-1 (as DEF-148 under DL-472); if a part cannot show a loss (for example the save on blur always holds the value first), QA regrades that part on the scale the same day and it comes back to master.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found by the reviewer's audit (code read on `18121a2f`) | reviewer | 2026-12-04 | DL-554 (3) |
| Graded Sev-1 provisional, Product; route and fix behaviour | master | 2026-12-04 | DL-555 |
| Logged, lines re-read at `18121a2f` | qa-engineer | 2026-12-04 | this record |
| The Lead's edit page stated (same shape or not) | reviewer | | before the PR opens |
| Red-first tests (held-back guard chunk; autosave chunk failed twice), red on `master` at three widths: CONFIRMS the grade | developer | | |
| Fixed | developer | | |
| §9 (2) combined review | reviewer | | |
| Verified on the `master` push (F3 above); Sev-1 confirmed or regraded per part | qa-engineer | | |
