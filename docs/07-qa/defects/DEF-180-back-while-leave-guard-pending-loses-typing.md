# DEF-180: Back while the estimate's leave guard is pending or stalled leaves with unsaved typing and no question (STORY-05.08 AC-4, AC-5; split from DEF-178 by DL-563)

> Logged 2026-12-05 by qa-engineer under master's **DL-563** (the ruling on the round 1 combined review of PR #952, finding **QLT-01**). **Sev-1 PROVISIONAL, type Product**, worked at Sev-1 priority. Read only: nothing was run, no local browser (CLAUDE.md section 9 (5)). The finding is a code read by the reviewer and by master (DL-563 (1)); QA re-read the cited lines of `leave-guard.ts` and `leave-registry.ts` on `origin/master` `7d256244`. **It is CONFIRMED Sev-1 when a red-first E2E shows the typed value lost with no question on `master`'s code (guard held, unsaved value, `page.goBack()`); if the red run cannot show it, QA regrades the same day and it goes back to master (as DL-555 (2) for DEF-178).**

| Field | Value |
|-------|-------|
| Story / AC | **STORY-05.08** (Jira AQP-316) AC-4 (the AC names the Back button: while anything is unsaved the person is asked first) and AC-5 (the unsaved-changes warning). Related: DEF-178 (part A, the same outcome by the other ways out), DEF-149 and DEF-152 (the guard's history handling, DL-476, DL-482), DEF-179 |
| Severity | **Sev-1 Critical, PROVISIONAL** (DL-563 (1): graded by outcome, DL-489 and DL-555 (1); "data loss" on the test plan scale; rarity weighs in the lane, not the grade, DL-537 (3)) |
| Priority | **P1 (Jira Highest).** Worked at Sev-1 priority now |
| Type | **Product** |
| Status | **New / Open (5 Dec 2026). Sev-1 provisional; joins the G8 blocking list.** Route (DL-563 (2)): the developer may put the fix in #952 ONLY if it is green on the same run of record as the link fix, at or below **194,100 B** on `/estimates/[code]`, and costs #952 no extra review round; otherwise #952 merges without it (part A, with links, must not wait) and Back follows in its own PR with the §9 (2) combined review, T3 read by hand and master's merge ruling. **Deadline: a green run of record by the end of Wed 9 Dec (T8c).** If it misses, master puts the Sev-1 to the delivery lead that day with options; a Sev-1 at G8 needs their written word (§9 (3)). **Closes on QA's F3 of the `master` push of the fix** |
| Found by / date | The reviewer's QLT-01 (`docs/06-reviews/AQP-544/combined.md`, `29335749`); master's code read and grade (DL-563); logged by qa-engineer, 2026-12-05 |
| Build / commit | `master` `7d256244` (the tip on 5 Dec); #952 head `5f51252d` (the fallback does not cover Back). Lines below are QA's re-read on `origin/master` |
| Environment | Code read only. No browser run, no CI probe |
| Jira / GitHub | Jira **AQP-546** (priority Highest) / GitHub **#958**. Labels: Jira `ai-delivery`, `aiid-DEF-180`, `agent-qa-engineer`, `bug`, `final-review`, `hardening-window`, `product`, `sev-1`; GitHub `bug`, `sev-1`, `ai-delivery`, `final-review`. Jira: relates to **AQP-544** (DEF-178) and **AQP-316** (STORY-05.08). Related: DEF-178 (#951), DEF-179 (AQP-545, #954), DEF-176 (AQP-542), GitHub #950 and #952 |

## Relation to DEF-178 and #952
- **DEF-178 (AQP-544, #951) is part A: the leave guard's chunk pending or stalled while the fields have arrived.** Its fix, PR #952, adds a first-load fallback (`src/lib/estimates/first-load-leave.ts`) that covers choosing another part and Sign out (through the registry), reload and tab close (`beforeunload`), and, by DL-563 (1)(a), in-portal links (a capture-phase click hold, required before the squash).
- **The fallback adds no `popstate` or history handling** (master's read, DL-563 (1): "it adds no `click` or `popstate` listener" at the PR head `5f51252d`). **Back is therefore the one way out of the page still silent in the window.** DL-563 split it out as this DEF instead of accepting it as a residual: a data-loss outcome cannot be waived by master (§9 (3)).
- **DEF-178 closes on #952's `master` push (F3) with links included; Back is no longer part of it** (DL-563 (2)). This DEF has its own route, deadline and close.

## Steps to Reproduce (by code read; each step is a file and line; no run)
1. Load an estimate part (`/estimates/[code]`) on a slow or partly failing network, so that the part fields' chunk (`part-form.tsx:76`, `useLazyComponent(loadFields, true)`) arrives before the guard's chunk (`estimate-workspace.tsx:123`, `useLazyComponent(loadGuard, true)`) is registered: the guard is pending or stalled.
2. Type into a field so that the form holds a value the server does not hold (a save on blur that failed or was refused, or the focused field's text).
3. Press the browser's Back button. The previous history entry is another portal page (for example the estimate list, or another estimate), which is the usual case: the person opened the estimate from a list.
4. **No guard has registered**, so nothing has put the extra history entry on the stack. The real guard does that only while something is unsaved (`leave-guard.ts`, header, "The back button": "a browser does not let a page cancel it, so while something is unsaved the guard puts one extra entry of the same address on top of the history. Back then lands on the page's own entry and the guard asks"). Without it, Back is a plain `popstate` to the previous entry, which Next.js's router answers by drawing that page. `beforeunload` does not fire for a soft navigation (and the fallback's `beforeunload` covers only full loads). The workspace unmounts; the unsaved value is dropped; **no question is asked**.

## Expected Result
Back behaves as the guard's own outcome for Back (DL-563 (2)): **while something is unsaved, Back asks** (the same question as the guard's: "Keep editing" or Escape stays on the part with the typed value still in the field; "Leave without saving" goes, and the server's value is the saved one); **with nothing unsaved, one press goes** (no dead press, no second Back). This holds whether the guard's chunk has arrived, is pending, or has failed. **No change to the guard's history handling** (DL-487, DL-488, DL-489), and **nothing that stays after the guard registers** (no double question, no extra history entry left behind).

## Actual Result (by code read)
A typed value that the server does not hold is lost with no question when Back is pressed while the guard is pending or stalled and the fields are present. It is the same outcome as DEF-178 part A by another way out. Nothing in the page says the protection is absent (only `guard.failed` draws a Notice, `estimate-workspace.tsx:153` to `:158`; a pending or stalled guard draws nothing).

## Evidence
- **Reviewer, QLT-01** (`docs/06-reviews/AQP-544/combined.md`, finding row QLT-01, and the AC conformance row "'No way out proceeds silently': in-portal links, Back: not covered, Gap: QLT-01"): the fallback covers only the registry (another part, Sign out) and `beforeunload`; the real guard also catches in-portal link clicks and Back (`leave-guard.ts:9-18`). The reviewer's option (a) left "Back stays a recorded residual"; master rejected that (DL-563 (1)).
- **Master's read (DL-563 (1))**: `first-load-leave.ts` on the PR head scopes the fallback to "the three ways out that do not need the guard's dialog" and adds no `click` or `popstate` listener; `leave-guard.ts` on `master` handles Back with an extra history entry. "While the guard is pending or stalled, a soft navigation ... or Back unmounts the workspace with no question and the unsaved value is lost."
- **QA re-read on `origin/master` `7d256244`**: `src/lib/estimates/leave-guard.ts` header (lines 9 to 18: the link and the Back handling), the `popstate` handler (`onPopState`, about `:525`), `armedFor` and the extra entry (`:312` to `:325`); `src/lib/estimates/leave-registry.ts` (`askToLeave`: `if (ask === null) request.proceed();`, and the header comment "the guard's code not here yet ... there is nothing unsaved to protect and the answer is yes at once"), which is a registry for the page's own ways out and has no Back path at all; the guard is the only place a Back is intercepted.
- **Narrowing by code read.** The window is the time the guard is not registered while a value is unsaved. If the previous history entry is a different document (the person arrived from another site, or a new tab), Back is a full unload and #952's `beforeunload` fallback warns; the loss is for the usual case, a soft Back to a portal page. A jump over several entries from the browser's history menu cannot be intercepted by any page (the guard says so, `leave-guard.ts:24`); it is not part of this DEF.
- **Not shown by a run.** No red run exists yet. The grade is provisional until one does.

## Suspected Area
`src/components/features/estimate-workspace/estimate-workspace.tsx` and `src/lib/estimates/first-load-leave.ts` (the fallback #952 adds), and possibly `src/lib/estimates/leave-guard.ts` only to share the extra-entry helper. **DL-563 (2) constraints:** no change to the guard's history handling (DL-487, DL-488, DL-489); nothing that stays after the guard registers; T3 at or below **194,100 B** (measured by hand, never estimated); the developer designs the mechanism (the outcome is stated above, not the means). Note for the developer: the guard's own Back design is delicate (DL-476, DL-482; DEF-149 and DEF-152 are both about the extra entry and the page's own entry's address), so a first-load version that pushes an entry must withdraw it, without leaving a dead press, in the same commit in which the guard registers.

## Proof, test-first (DL-563 (2); the developer's PR, QA reads it)
1. **Red-first E2E on `master`** (the confirming run): the guard's chunk held back (route interception, `ChunkGate` as in `tests/e2e/estimate-leave-loading.spec.ts`), an unsaved value typed (its save refused, the "not saved" alert shown, as in the existing set-up), **`page.goBack()`** to the page opened from (for example the estimate list): on `master` the page is left with **no dialog and the value gone: red at three widths**, shown by assertion and not by time-out. The red case also asserts the outcome (the typed value is lost, or the page is no longer the part), so that no caveat like DEF-178's remains. Printed with its plant (DL-117); no retry, wait or time-out change (DL-404).
2. **Green proof asserts the protection AND the outcome** (as DL-560 (3)): Back with the guard held and an unsaved value asks; "Keep editing" (or Escape) leaves the person on the part with the typed value still in the field; "Leave without saving" goes and the server holds the saved value; with nothing unsaved one press goes (one Back, not two).
3. **Hand-over and no double question:** the guard held, an unsaved value typed, the guard released and registered, then Back: the guard's own dialog, no second question, no extra history entry left behind.
4. Untouched in this change: the existing leave-guard (`leave-guard*`, `leave-guard-history`), autosave, Save draft and estimate-workspace suites stay green at three widths; Stage 11b `/estimates/[code]` at or below 194,100 B (read by hand).
5. Every new instance passes on attempt 1 at three widths on the run of record.

## F3 for the close
On the first `master` push after the fix's squash QA re-reads, at three widths, the leave-warning (`leave-guard*`, `leave-guard-history`), autosave, Save draft and workspace suites, the new Back cases on attempt 1, the Stage 11b figure and the watches (W-915, W-939, DEF-158, DEF-144, G8-C-DEF053). No regression or rehearsal repeat (a client-side change on one screen), as DL-555 (5). **Grade confirmation:** the red-first run is the confirmation (Sev-1 CONFIRMED when it shows the loss on `master`'s code; otherwise QA regrades the same day and it goes back to master).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found by the round 1 combined review of #952 (QLT-01) | reviewer | 2026-12-05 | `docs/06-reviews/AQP-544/combined.md` (`29335749`) |
| Graded Sev-1 provisional, Product; split from DEF-178; route and deadline | master | 2026-12-05 | DL-563 (`e717403f`) |
| Logged (Jira AQP-546, GitHub #958); lines re-read on `origin/master` `7d256244` | qa-engineer | 2026-12-05 | this record |
| Red-first E2E (guard held, unsaved value, `page.goBack()`), red on `master` at three widths: CONFIRMS the grade | developer | | |
| Fixed (in #952 only on DL-563 (2)'s terms; otherwise its own PR) | developer | | |
| §9 (2) combined review | reviewer | | |
| Verified on the `master` push (F3 above); Sev-1 confirmed or regraded | qa-engineer | | |
