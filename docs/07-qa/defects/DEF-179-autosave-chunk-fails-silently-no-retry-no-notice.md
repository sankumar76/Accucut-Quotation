# DEF-179: The autosave's script fails to load and the page neither asks for it again nor says so, so the 30-second save and the save on tab hide or leave are silently absent (STORY-05.10 AC-7a to AC-7f; split from DEF-178 part B by master's DL-560)

> Logged 2026-12-04 by qa-engineer on master's **DL-560 (2)**: part B of DEF-178 (Jira AQP-544) moves to its own DEF so that DEF-178 stays Sev-1 for part A only and closes on A's fix (the DL-537 (9) pattern, as DEF-169 was split from DEF-168). **Sev-2 Major, provisional (confirmed provisional by master), type Product.** Read only: nothing was run by QA; the evidence is the red-first run read in the shard logs and the code read below.

| Field | Value |
|-------|-------|
| Story / AC | **STORY-05.10** (Jira AQP-367) AC-7a to AC-7f: the save every 30 seconds and the save when the tab is hidden or the page left (`use-autosave.ts`). Related: DEF-178 (part A, the leave guard; AQP-544), DEF-176 (a lazy chunk that fails leaves the person with nothing) and #950 |
| Severity | **Sev-2 Major, PROVISIONAL (master, DL-560 (2))**: on the test plan scale an AC fails (the autosave silently absent) with a workaround (the field's own save when it is left, and Save draft); no value is lost in the proved case. The phone text-loss path (an unreliable `beforeunload`, a discarded background tab) is real by code read but unshown, so it does not lift the grade (DL-560 (3)). Regraded from DEF-178's Sev-1-provisional part B |
| Priority | P2 (Jira High). Fixed before G8 (DL-560 (4)) |
| Type | **Product** |
| Status | **Open (4 Dec 2026).** **Deadline: a green run of record by the end of Wed 9 Dec** (T8c's day, DL-548 (4)); if it misses, master puts a Sev-2 waiver question to the delivery lead that day (CLAUDE.md section 9 (3)), with the Notice-only fallback as option A (DL-560 (5)). **Closes on QA's F3 of its `master` push.** Must not hold DEF-178 part A: if B is not green with A on the same run of record, A merges alone and B follows in its own PR on the same terms (DL-560 (4)) |
| Found by / date | The reviewer's audit (DL-554 (3)); red-first run read by QA, 2026-12-04 |
| Build / commit | `master` `18121a2f` (the tip master read); red run 47419686431 (throwaway PR #953 = `18121a2f` plus only the new E2E files) |
| Environment | CI shard logs read (Chromium at [mobile], [tablet] and [desktop]); code read |
| Jira / GitHub | Jira **AQP-545** (priority High) / GitHub **#954**. Labels: Jira `ai-delivery`, `aiid-DEF-179`, `agent-qa-engineer`, `hardening-window`, `bug`, `sev-2`, `final-review`, `product`; GitHub `bug`, `sev-2`, `ai-delivery`, `final-review`. Jira: relates to **AQP-544** (DEF-178) and **AQP-367** (STORY-05.10). Also relates to DEF-176 (AQP-542) and #950 |

## Steps to Reproduce
1. Open the Engineer's estimate page on a network where the autosave's script (`estimate-workspace.tsx:125`, `useLazyComponent(loadAutosave, false)`) cannot be fetched (the red case fails every request for it).
2. The page opens and works; the autosave is not drawn, and with `needed` false a failed fetch is not asked for again (`use-lazy-component.ts` asks again once, and only when `needed` is true). Nothing in the page says the protection is absent (the guard's own failure, by contrast, draws a danger Notice, `estimate-workspace.tsx:153` to `:158`).

## Expected Result
The autosave is fetched with a second try (`needed` true), and if it still fails the page says so with a short danger Notice, as the guard's failure already does: "Automatic saving is not working on this page. Press Save draft to keep your work, then reload the page to try again." (the ux-expert's words, DL-555 (3)); Save draft is still there (the button it names is not in the failed script).

## Actual Result
**On `master` the autosave's script is asked for the two requests of the mount only (React Strict Mode runs the mount's effect twice, so the first try is two requests), with no second try and no Notice.** The 30-second tick and the save on tab hide or leave (STORY-05.10 AC-7a to AC-7f) are silently absent. On a phone or tablet, where `beforeunload` is unreliable (iOS Safari ignores it) and a background tab can be discarded, the focused field's text, which nothing else saved, can be lost with no warning: real by code read, **not shown** by the red case.

## Evidence
- **Red-first run 47419686431** (throwaway PR #953, head `83a3fb1d`, base `master` `18121a2f`; only `estimate-leave-loading.spec.ts` and `support/chunk-gate.ts` added): **`:112` failed on both attempts at [mobile], [tablet] and [desktop]** (shards 1, 2 and 4) at the missing Notice: `getByRole('alert')` with the sentence above "element(s) not found" after 15 s, with the gate's own line **"The autosave's script was asked for 2 time(s); the gate looked at 37 (mobile), 39 (tablet) and 42 (desktop) scripts"**: the gate recognised the script, so the failure is the missing second try and Notice, not a setup problem. No value is typed or lost in this case.
- Code (QA re-read at `18121a2f`): `estimate-workspace.tsx:125` (`autosave = useLazyComponent(loadAutosave, false)`), `:151` (`Autosave` drawn only when loaded, nothing for a failure), `:153` to `:158` (the guard's failure Notice only); `use-autosave.ts` (the 30 s `setInterval` tick and the `visibilitychange` and `pagehide` saves).
- Master's re-read and grade: DL-555 (1), DL-560 (2), (3).
- **The fix PR #952's run 47419613791 is red on B** at [tablet] and [mobile] (relayed by the orchestrator via DL-560); QA has not read it.

## Suspected Area
`src/components/features/estimate-workspace/estimate-workspace.tsx` (`:125`, `:151` to `:158`) and `use-lazy-component.ts` (the retry rule), plus the ux-expert's text constant for the Notice. **Scope:** no change to the autosave's own logic or the save routes (DL-555 (3)).

## Proof, test-first (DL-560 (4))
The fix PR's case asserts the protection and the outcome: the autosave chunk failing on every request draws the Notice, **and the chunk was asked for twice beyond the Strict Mode mounts** (the count is read against the double mount, not as a raw 2: on `master` it is 2, with the fix 3 when the second try is one request, as `estimate-leave-loading.spec.ts:112` expects), and Save draft is still there. Every new instance passes on attempt 1 at three widths on the run of record (a flake on a new case is PR-caused, DL-138). The red proof stands as read (run 47419686431).

## F3 for the close
On the first `master` push after the squash QA re-reads, at three widths, the autosave suites (`estimate-autosave`), the leave-warning and Save draft suites, the new case on attempt 1, the Stage 11b figure at or below 194,100 B and the watches. No regression or rehearsal repeat.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Found by the reviewer's audit (part B of DEF-178) | reviewer | 2026-12-04 | DL-554 (3) |
| Red proof read (`:112` at three widths): a silent failure, no value lost | qa-engineer | 2026-12-04 | run 47419686431 |
| Split from DEF-178; graded Sev-2 provisional, Product | master | 2026-12-04 | DL-560 (2) |
| Logged | qa-engineer | 2026-12-04 | this record |
| Fixed (a second try and the Notice); green case at three widths on attempt 1 | developer | | PR #952 (B red at [tablet] and [mobile], relayed), or its own PR |
| Verified on the `master` push (F3 above) | qa-engineer | | |
| Deadline: a green run of record by the end of Wed 9 Dec, else the Sev-2 waiver question to the delivery lead | master | | DL-560 (4), (5) |
