# DEF-208: `settings.spec.ts:78` [desktop] (AC-7, axe right after `openSettings`) failed attempt 1 on an axe `color-contrast` violation (serious) on `.border-transparent`, on #1048's run: the submit button, drawn disabled until hydration, fades its colours for 200 ms when released; type Test (product not excluded), Sev-3, P2, due before G8

> **Logged 2026-12-08 by qa-engineer on master's DL-669 (2)** (decision-log, commit `29c521c4`). Read only: the CI job log of run 48195336561 read with `gh`, saved under the scratchpad as `r20d/`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)). The cause below is **master's reading** of the code at `4764161e`; QA has read the three code lines it cites and the failure in the log, and has not reproduced it. **Master may regrade or close.**

| Field | Value |
|-------|-------|
| Story / AC | Settings page, AC-7 ("no sideways scroll of the page, and axe finds 0 violations"). Introduced by #1048 (DEF-205, AQP-572), squashed as `00a83fe6`. **No AC is shown to fail in the steady state:** the retry passed |
| Severity / Priority | **Sev-3 Moderate / P2** (Jira High), master DL-669 (2): due before the G8 recommendation; the final regression must not carry it. Assertion mode, so it does not break "clean" (DL-660) |
| Type | **Test; product NOT excluded.** The grey-to-colour flash on every page load is a visible change of the held look, which is ux-expert's to judge under UX F-2 |
| Status | **New / Open (2026-12-08).** Route below, red-first |
| Owner | **The DEF-205 developer, before DEF-207** (master): the developer knows the code and the fix is small |
| Jira / GitHub | [AQP-576](https://sankumar76.atlassian.net/browse/AQP-576) (Bug; labels `ai-delivery`, `aiid-DEF-208`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; relates to AQP-572 and AQP-1) / [#1055](https://github.com/sankumar76/Accucut-Quotation/issues/1055) (labels `bug`, `sev-3`, `ai-delivery`, `final-review`), cross-linked |

## Evidence
- **Run 48195336561** (#1048, head `4764161e`), shard 4 of 4, job 147933520630. Shard first completed test 00:23:09Z. `settings.spec.ts:78` [desktop] ("the Admin > AC-7: no sideways scroll of the page, and axe finds 0 violations") **failed attempt 1 at 00:43:52Z (test 602, 3.0 s)**, 20.7 minutes after the first completed test (master reads 20.9 minutes from the shard's start); **the retry passed at 00:43:56Z (test 608, 2.2 s)**. Shard result 1 flaky, 33 skipped, 717 passed (23.9 min). Draw [desktop] on this shard 1.262 (the median per-test ratio against run 47597107820, `leave-guard-history` excluded; shard contents matched by test name).
- **The error:** `expect(summary).toEqual([])` at `tests/e2e/support/design-system.ts:114` (`expectNoAxeViolations`, called from `settings.spec.ts:81`, the line after `horizontalOverflow`). Received one violation: `id "color-contrast"`, `impact "serious"`, `nodes [".border-transparent"]`, `neighbours [".border-transparent"]`. No other rule fired.
- **The code (read at `4764161e`):** `src/components/ui/button.tsx:27` carries `border border-transparent ... transition-colors duration-200 ease-out active:transition-none`; `alerts-card.tsx` draws its form with `GuardedForm` (`:141`) and its button with `SubmitButton` (`:219`), both added by #1048. The held (disabled) look is `bg-surface-2` / `text-ink-3`; at release the colours change to the variant's.
- **Earlier failures of this case:** none on record. No other axe line failed on this run.

## Cause (master's reading, DL-669 (2))
#1048 draws the settings page's submit button disabled until hydration. At release its colours fade for 200 ms from the disabled look to the variant's colours, and an axe scan inside that window reads a mid-fade contrast. The steady state is correct: once the fade ends the released button has its normal contrast (the retry, and every earlier run of the case, passed).

## Scope
Every page that axe scans right after opening and that has a server-rendered `SubmitButton`: settings, sign-in, account, customer edit, checkpoints, assign and reassign. The final regression must not carry it.

## Placement rule until it lands (master)
An axe `color-contrast` failure on a submit button (`.border-transparent`, the `Button` root) on a page with a `GuardedForm` is recorded here, **not on DEF-161** (DEF-161's finding 1 is `.bg-danger` inside an alertdialog).

## Route (master, red-first)
1. **An E2E case that scans axe at once after hydration on `/settings` and `/sign-in`**, red on `master` (the pre-fix code) before any fix.
2. **Then one of:**
   - **(a) Preferred:** the release does not animate (no colour transition on the held-to-released change, for example `transition-none` while a held form is released). It also removes the grey-to-colour flash. **ux-expert confirms (a) against UX F-2 in a line on the PR.** A `src` change gets a short reviewer-quality check of its diff (the section 9 (2) review of #1048 already covered the pattern).
   - **(b)** the shared axe helper (`support/design-system.ts`) waits until no `[data-guarded-form]` button is mid-transition. A wait change, allowed here because every axe rule and assertion stays and **no time-out changes**.
3. QA reads the first `master` push after the fix for the case at all three widths, and for any axe line on a `GuardedForm` page.

## Second sighting, at [tablet], on the `master` push of `00a83fe6` (CI 48204842333) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.311; CI job logs of run 48204842333 read with `gh`, saved under the scratchpad as `r21/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
`settings.spec.ts:78` **[tablet]** (shard 3, job 147966002940, draw [tablet] 1.058, test 277, 01:36:34Z, 8.8 minutes after the shard's first completed test, **attempt 1, 2.2 s**) failed on **the same axe finding**: `color-contrast`, impact serious, `.border-transparent` (`design-system.ts:114`); **the retry passed (test 282, 01:36:38Z)**. **The first sighting on a `master` push, and a second width** (the first was [desktop] on #1048's PR run), two sightings on two runs, both on the first runs after #1048's code: the flake is now **in `master`**. Assertion mode, so the push stays clean under DL-660, and no other axe line failed on it. The route is unchanged; it is the only red-looking line on the push, so the final regression will carry it until it lands.

## Third sighting: `settings-alerts.spec.ts:115` [tablet], on #1054's PR run 48204887923 (9 Dec 2026 UTC; qa-engineer; test plan 0.3.312; master DL-670 (2); CI job logs of #1054's run 48204887923 (PR run, head `490601c9`, five shards at 3 workers) read with `gh`, saved under the scratchpad as `r22/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
**Placed here by master (DL-670 (2)).** Shard 3 of 5, job 147966159738, draw [tablet] 0.722 (low; 3 workers per shard), test 561, 01:45:04Z, **16.7 minutes after the shard's first completed test (master: 17), attempt 1, 2.8 s** ("STORY-09.06 AC-8: an e-mail that failed for good shows the warning 'E-mails not sent'..."): the same axe finding, `color-contrast`, impact serious, node `.border-transparent` (the same error shape as `settings:78`); **the retry passed (test 565, 2.6 s)**. **A second case on the settings page and the third sighting overall** (`settings:78` [desktop] on #1048's run; `settings:78` [tablet] on the `00a83fe6` push). Assertion mode; the run is `success`. #1056 is the route (DL-670 (3)): its six new cases and `settings:78` and `settings-alerts:263` at three widths.
