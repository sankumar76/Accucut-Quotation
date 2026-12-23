# DEF-185: Stored tree width applied after the first paint (LT-6, SCR-05 "Remembered"), on SCR-05 and SCR-06

> **Logged 2026-12-06 by qa-engineer on master's DL-594 note (2) (b); fix terms from DL-594 note (3).** Read only: nothing was run by QA, no local browser (DL-233). The facts below are master's (a `git grep` read of `master`, DL-594 note (2) (1)) and the ux-expert's; QA did not re-read the code.

| Field | Value |
|-------|-------|
| Story / AC | ux-spec **LT-6** and SCR-05 "Remembered" (the tree width a user chose is the width of the first paint). Related: DEF-174 slice 3b (#938, AQP-540), which puts the same width control on SCR-06 |
| Severity | **Sev-3 Moderate.** A visual jump once per load, only for users with a stored width other than 320, only at 1024 px and wider; focus is not lost; no data risk |
| Priority | P3 (Jira Medium; labels `sev-3`, `ui`, `hardening-window`, `final-review`) |
| Type | **UI** (a deviation from the design's no-jump intent). Per the rule that a deviation from the design is a defect to fix, not a question |
| Status | **New / Open (2026-12-06).** Hardening window, as **its own PR after #938 merges, not inside #938** (DL-594 note (3) (3)). Not a 3b blocker (DL-594 note (2) (a)) |
| Found by / date | The ux-expert, ruled by master (DL-594 note (2)); filed by qa-engineer, 2026-12-06 |
| Build / commit | `master` `f607cc73` and later (SCR-05 already); SCR-06 from the merge of #938 |
| Environment | Any browser at 1024 px and wider, with a stored tree width of 256 (Narrow) or 400 (Wide) |
| Jira / GitHub | Jira **AQP-551** (priority Medium, relates to AQP-540) / GitHub **#976**. Labels: Jira `ai-delivery`, `aiid-DEF-185`, `agent-qa-engineer`, `bug`, `sev-3`, `ui`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`. Related: RISK-020, RISK-044 |

## Steps to Reproduce (by reading; not run)
1. As a user with a stored tree width of Narrow (256) or Wide (400), open an estimate at 1024 px or wider: the Engineer's page (SCR-05), or, once #938 is on `master`, the Lead's page (SCR-06).
2. Watch the first paint, then hydration (or, on SCR-06, the arrival of the editing island's chunk).

## Expected Result
The tree card is the stored width from the first paint, and the form column's left edge does not move after hydration (the ux-spec's no-jump intent). The spec wording stays as written (DL-594 note (2) (d)); the ux-expert's fallback wording is used only if the delivery lead refuses the bytes, and that would be recorded as a decision.

## Actual Result
The first paint shows the 320 px reserve and the stored width is applied afterwards:
- **SCR-05, on `master` today:** `src/components/features/estimate-workspace/use-tree-width.ts:56` reads the width with `useSyncExternalStore(subscribeNever, () => readStoredTreeWidth(userId), () => null)`. The server snapshot is `null`, so the stored width is applied at hydration, after the first paint.
- **SCR-06, after #938 (slice 3b):** the width is applied when the editing island's chunk arrives, after the 320 px server first paint.

Effect: the tree card jumps 64 px (Narrow, 256) or 80 px (Wide, 400) once per load and the form column reflows. Focus is not lost. #938 must not make it worse than this (the 320 px reserve holds until the width is applied and the form does not move twice; reviewer-quality confirms in round 1, DL-594 note (2) (2) (a)).

## Evidence
Master's read of `master` (DL-594 note (2) (1)) and the ux-expert's analysis. No CI run reproduces it, because no test measures the first-paint width.

## Fix route (master, DL-594 note (3); recorded by QA)
**Its own hardening PR after #938 merges** (a normal §9 PR, fully green CI; not a §9 (2) critical story). One shared first-paint step for both pages:
- **One constant inline script**, like `EARLY_INTENT_SCRIPT` (`src/app/(portal)/layout.tsx:47`). **No value is interpolated into the script text.** It reads the user id from a `data-` attribute on its host element (React escapes the value), through `document.currentScript`.
- It keeps `parseStoredTreeWidth`'s rule: `^\d{1,4}$`, 240 to 400, otherwise nothing; it runs in try/catch, sets only `--tree-w` on its host, makes no network call, and uses the same CSP and nonce path as `EARLY_INTENT_SCRIPT`.
- SCR-05 is touched only by the host attribute and the script element; **`use-tree-width.ts` stays the owner after hydration, with no hydration warning.** The Engineer's suites, `tree-node-markup.test.ts` and the geometry guard stay green and untouched.
- **Size:** 0 B on Stage 11b's figure for `/estimates/[code]` (the `SCRIPT_OR_LINK` scan skips inline script bodies); about 0.2 KB of gzipped inline HTML per load, negligible for NFR-009. The PR body states the inline size and that 11b does not count it. The delivery lead's single 3b page-size question carries one information line about it (DL-594 note (2) (c), note (3) (4)).

### Expected result of the fix, as acceptance tests (each shown red first)
1. At **1366 px**, with a stored width of **256** and of **400**, the tree's measured width at first paint equals the stored width while the island's chunk is blocked.
2. The form's left edge does not move after hydration.
3. Stored values `abc` and `9999` give 320.
4. A unit test checks that the script text is constant.

## Suspected Area
`src/components/features/estimate-workspace/use-tree-width.ts:56`; the SCR-06 editing island (#938); the portal layout's inline-script path (`src/app/(portal)/layout.tsx:47`).

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Logged on DL-594 note (2) (b); fix terms from note (3) | qa-engineer | 2026-12-06 | this record; AQP-551, #976 |
| Fix PR (after #938 merges), red-first tests 1 to 4 above | developer | | |
| Verified on a `master` push: the four tests pass on attempt 1 at three widths where they apply; Stage 11b unchanged | qa-engineer | | |
