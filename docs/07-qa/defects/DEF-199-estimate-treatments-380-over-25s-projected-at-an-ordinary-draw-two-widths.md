# DEF-199: `estimate-treatments.spec.ts:380` ("AC-2: with every treatment chosen the trigger shows every name as text and the page still does not scroll sideways") projects over 25 s at a draw of 0.9 or more on two runs (26.3 s [desktop] on #1012's PR run; 26.1 s [tablet] on the `cbd917bf` push), passing attempt 1 each time; type Test (budget, DEF-184 class), Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-652 (5)** ("the same as DL-623's fallback trigger"). Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).
>
> **One correction to the relay, for the record:** DL-652 (5) reads the two readings as `:380` [tablet]. From the logs, #1012's PR run read **[desktop] 26.3 s** (20.7 s raw at draw 1.297) and **[tablet] 31.4 s at draw 0.836** (a low-draw cell, neither way); the `cbd917bf` push read **[tablet] 26.1 s** (21.0 s raw at 1.329). The two over-25 s readings at an ordinary draw are therefore at two widths. The DEF covers the case at every width; nothing in the route depends on the width.

| Field | Value |
|-------|-------|
| Story / AC | STORY-05.06 (AQP-314, Surface Treatments and Treatment / Color): AC-2 (every treatment chosen shows every name as text, no sideways scroll). **No AC is shown to fail:** every reading passed attempt 1 |
| Severity | **Sev-3 Moderate** (master, DL-652 (5)). Passes attempt 1; a budget item, not a failure |
| Priority | **P2** (Jira High; raised from P3 by master's DL-655: a budget DEF projecting over 30 s at a draw of 0.9 or more is P2). Hardening-window item, next free lane |
| Type | **Test (budget, DEF-184 class).** It is outside DEF-187's two fixed groups (`:165` and `:220`); it was `:315` before #1012 and #1012 did not change it |
| Status | **New / Open (2026-12-08).** Route per DL-637 (1) |
| Environment | GitHub-hosted runner, `next dev`, 4 workers, test time-out 30 s, expect 15 s, one retry; invented data only |
| Jira / GitHub | [AQP-566](https://sankumar76.atlassian.net/browse/AQP-566) / [#1032](https://github.com/sankumar76/Accucut-Quotation/issues/1032), cross-linked (relates to AQP-314, AQP-553 (DEF-187, closed) and AQP-1; labels `ai-delivery`, `aiid-DEF-199`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Readings (raw s; projected = raw x 1.65 / draw, DL-599 (4))
| Run | [mobile] | [tablet] | [desktop] |
|---|---|---|---|
| #1012's PR run 47971599630 (draws 0.641 / 0.836 / 1.297) | 36.3 projected (low draw) | 31.4 projected (low draw) | **20.7 raw, 26.3 projected** |
| `master` push `cbd917bf`, CI 47976224332 (draws 0.784 / 1.329 / 0.967) | 15.3 raw, 32.2 projected (low draw) | **21.0 raw, 26.1 projected** | 11.4 raw, 19.5 projected |
Earlier: `:315` (the same case before #1012) read 13.8 / 21.2 / 12.4 s raw on `f12403c7` and 11.8 / 17.3 / 15.8 s on `1e2b5adf`.

## Route (DL-637 (1)'s terms, exactly as DEF-187's)
Cause step first: phase stamps (DL-631 (b)), splitting set-up from case. Then a set-up cut, a hook pattern or an assertion-keeping split, **each unit at or under 25 s projected at three widths** (a draw under 0.9 counts neither way, DL-623). No time-out, `slow()`, retry, wait or assertion change; fully green CI with projections in the PR. **Close:** the first `master` push on which every unit of the case is at or under 25 s projected at three widths on attempt 1. An attempt-1 failure on a `master` push at a draw of 1.10 or less comes to master the same day. Hardening window, next free lane.

## The `master` push of `c27f61f4` (CI 48055665447) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.299; job logs read with `gh`, nothing run or re-run, no local browser, DL-233)
`estimate-treatments.spec.ts:380` passed attempt 1 at all three widths: **20.5 s [mobile] (draw 1.000), 13.9 s [tablet] (0.871, low), 16.3 s [desktop] (1.588)** raw; projected **33.8** / 26.3 (neither way) / 16.9 s. **A third reading over 25 s projected at an ordinary draw: [mobile] at draw 1.000** (with 26.3 s [desktop] on #1012's PR run and 26.1 s [tablet] on the `cbd917bf` push). The route is unchanged (DL-637 (1)); the DEF supports the case as a budget item at all three widths.

## Master DL-655 (8 Dec 2026 UTC; recorded by qa-engineer): raised to P2
A budget DEF whose case projects over 30 s at a draw of 0.9 or more is P2 (standing rule); this DEF meets it. Jira AQP-566 priority set to High and the summary updated. Route unchanged (DL-637 (1)).

## Master's DL-656: DEF-199 now follows DEF-195 in lane-def158's queue (8 Dec 2026 UTC; recorded by qa-engineer, test plan 0.3.301)
After #1034 and DEF-195's PR. Priority stays P2 (DL-655); route unchanged (DL-637 (1)).

## The `master` push of `23301f3d` (CI 48067759681) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.303)
`estimate-treatments.spec.ts:380` passed attempt 1 at all three widths: **19.1 s [mobile] (draw 0.829, low), 16.2 s [tablet] (1.284), 17.0 s [desktop] (1.417)** raw; projected 38.0 (low draw, neither way) / 20.8 / 19.8 s. No failure.

## The `master` push of `bfa0a3fd` (CI 48074554732) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.304)
`estimate-treatments.spec.ts:380` passed attempt 1 at all three widths: **11.9 s [mobile] (draw 0.672, low), 21.4 s [tablet] (1.300), 18.2 s [desktop] (1.277)** raw; projected 29.2 (low draw) / 27.2 / 24.3 s. No failure.

## The `master` push of `11173c74` (CI 48084570631) (8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
`estimate-treatments.spec.ts:380` passed attempt 1 at three widths: **12.4 s [mobile] (draw 0.640, low), 23.9 s [tablet] (1.358), 17.7 s [desktop] (1.191)** raw; projected 32.0 (low) / 29.0 / 24.5 s. No failure. lane-def158 queue position 3 (DL-659 (3)).

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
`estimate-treatments.spec.ts:380` passed attempt 1: 13.3 s [mobile] (24.5, low), **17.9 s [tablet] (28.7)**, 13.1 s [desktop] (19.7). Under 30 s at a draw of 0.9 or more; budget item stays P3 as set.

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
`estimate-treatments.spec.ts:380` passed attempt 1: 15.5 s [mobile] (35.4, low), **21.5 s [tablet] (30.9)**, 11.1 s [desktop] (17.8). Over 30 s on [tablet] at an ordinary draw (P2 holds, DL-655; #1045 is the route).

---
## First reading of the phase stamps on `master`: the push of `33983d23` (CI 48251872339; batch 1, #1045's lines) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.322; CI job logs read with `gh`, saved as `r38/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`[AQP-566 phases]` lines print on `master` now (15 per width). The case passed attempt 1 at three widths. **Phases (raw s): [mobile] hook 5.3, case 6.4 (total 11.8); [tablet] hook 4.9, case 6.3 (11.3); [desktop] hook 4.6, case 6.5 (11.2).** The eight toggles run 0.4 to 1.3 s each (for example [tablet] Soft Anodize 1.1 s, Plating 1.3 s, Hot Dip Galvanizing 1.3 s). **All three draws were low (shard 1 [mobile] 0.742, shard 3 [tablet] 0.811, shard 5 [desktop] 0.833), so the readings count neither way for a budget; none is near 25 s raw.** No failure. The cause step has a first set of readings; the closing rule stays as written above.
