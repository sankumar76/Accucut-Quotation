# DEF-160: `estimate-cleared.spec.ts:155` [desktop] (AC-9 loading) failed both attempts: `getByText('Calculating. This takes a moment.')` matches two live regions (strict mode violation) on `master` `1509f45b`; timing-dependent; provisional Sev-3, product not excluded (two polite regions, the same words) (Jira AQP-522, GitHub #883)

| Field | Value |
|-------|-------|
| Story / AC | AQP-488 / #811 (DEF-131 stage 2T) put the Lead's tree on the review page; `tests/e2e/estimate-cleared.spec.ts` "AC-9: loading > while the request is under way the button is busy, a line says so and each tile shows a skeleton in place of its figure" (`:155` at `1509f45b`; `:153` before a line shift; one of DEF-140's pair cases) |
| Severity | **Sev-3 Moderate, provisional.** The page works; the failure is a locator that finds two elements. Product is not excluded for a11y (below) |
| Priority | P3; hardening window; until it is fixed a CR-02 follow-up PR run may go red on this case at desktop (master's re-run terms apply) |
| Type | **Test (an ambiguous locator) with a product question (two live regions with the same words); product not excluded** |
| Status | **Open, 2026-11-30 (filed on the orchestrator's request after search-before-create)** |
| Jira / GitHub | [AQP-522](https://sankumar76.atlassian.net/browse/AQP-522) / [#883](https://github.com/sankumar76/Accucut-Quotation/issues/883) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-160, agent-qa-engineer, hardening-window, product-not-ruled-out, a11y). Relates to AQP-488 (#811), AQP-497 (DEF-140, the same case family), AQP-515 (DEF-159) and DL-519 (`keyboard-flows:154`, the same strict-mode family). Searched first: JQL on `aiid-DEF-160`, 'This takes a moment', 'strict mode violation' and 'estimate-cleared', and a GitHub search: nothing covers it |
| Found by / date | CI (`master` push `1509f45b`, shard 3), found by qa-engineer while reading the post-split pushes for DEF-159, 2026-11-30 |
| Build / commit | `master` `1509f45b` (AQP-518, CR-02 item 3). **The failure is not 1509f45b's diff:** that push changes `src/server/export/*`, `calculation-repository.ts` and `export-service.ts` only. Both texts exist on `master` since #811 (`ff7837d5`) |
| Environment | CI run 46447302027, shard 3 of 4 (22.5 min, 671 passed, 1 failed), [desktop] 1366, draw 1.43, `next dev` |

## What failed
`estimate-cleared.spec.ts:155` [desktop] failed **both attempts**, fast (16.1 s and 18.0 s, no time-out): after the Recalculate press and `aria-busy="true"` (line 165), line 166 `await expect(page.getByText('Calculating. This takes a moment.')).toBeVisible()` stopped with `strict mode violation: getByText(...) resolved to 2 elements`:
1. `<p id="parts-tree-changing" class="text-body text-ink-2">Calculating. This takes a moment.</p>` (the parts tree's changing line), and
2. `<p aria-live="polite" class="text-label text-ink-2">Calculating. This takes a moment.</p>` inside `getByRole('group', { name: 'Actions', exact: true })` (the review's calculating line).
[mobile] (14.7 s) and [tablet] (22.1 s) passed attempt 1 on the same push. The push before it (`78d900de`) was green.

## Why it is timing-dependent
`CALCULATING_LINE` and `TREE_CALCULATING` in `src/components/features/estimate-review/review-texts.ts` (lines 76 and 206 at `1509f45b`) are the same string, 'Calculating. This takes a moment.', and both have been on `master` since #811. The case passes whenever only one of the two is on screen at the moment the locator is evaluated. #879's run of record 46459182069 (head `24bb115a`, which includes `1509f45b`) was green in every shard, so `:155` [desktop] passed there. Both lines are drawn together only in some windows (the orchestrator's reading; QA has not diagnosed which windows).

## Second occurrence: `master` push `ea14f694` (#879; CI 46465639814, red; read 2026-11-30)
Shard 1 [mobile] (draw 0.91, 27.1 min job): `estimate-cleared:155` **failed both attempts again, with the same `strict mode violation`** (14.6 s and 15.8 s), the same two elements (`#parts-tree-changing` and the Actions group's polite `<p>`). **So it is not rare: two of the last two `master` pushes that ran the case failed it on both attempts (at [desktop] on `1509f45b`, at [mobile] on `ea14f694`), and #879's own run of record passed it.** The same push's shard 2 [tablet] (draw 1.57, 30.0 min job) had `:155` flaky: attempt 1 at **30.4 s** (a 30 s test time-out; the 15 s `toHaveCount(2)` of the rupee figures in the Totals region received 0, the pair's own signature), the retry passed in 23.4 s. **The timing-dependent reading stands, but the exposure is wider than one window: until the locator is scoped (or one region goes quiet) any PR or push may go red on this case.** Priority: the test fix first (it is a one-line scope), with the product question to the ux-expert.

## Third occurrence: `master` push 22 `dd72fcad` (#888; CI 46490670793, red; test plan 0.3.202)
Shard 1 [mobile] (draw 0.71): `estimate-cleared:155` **failed both attempts** (10.5 s and 8.4 s) with the same `strict mode violation` on 'Calculating. This takes a moment.'; and **attempt 1 failed the same way at [tablet] (15.7 s) and [desktop] (14.5 s)**, passing on retry (24.0 s and 25.9 s). So **the violation now fails attempt 1 at all three widths on one push**, and it is the only reason that push is red. Over the last six pushes that ran the case after the DEF-160 filing it failed on `1509f45b`, `ea14f694` and `dd72fcad`, and passed on `588d0274`, `9f5083bc`, `ebaca009` and `e8e579f6`. **The fix, #886 (head `befb7c61`, branch `fix/AQP-522-cleared-locator`), is not merged**; its PR run 46538926361 (attempt 2 running when read) has shards 1 to 3 green.

## The product question (a11y)
Two polite live regions (`aria-live`) saying the same words at the same moment could make a screen reader announce 'Calculating. This takes a moment.' twice. **Whether one of the two regions should go quiet while the other speaks is the ux-expert's and the developer's question; it is not decided.** Until it is, the grade is provisional and the product is not excluded.

## Fix route
1. **Test (likely):** scope the locator to the Actions group (`getByRole('group', { name: 'Actions', exact: true })`), or to the parts-tree region (`#parts-tree-changing`) that the case means. No assertion removed; no time-out or retry change (DL-404).
2. **Product:** the ux-expert states whether both regions may speak at once; if not, the developer silences one (for example, only the Actions line is live while a Calculate is under way).
**Proof:** the case passes attempt 1 at three widths on the fix PR's run and on the next two `master` pushes; if the product part is changed, an a11y case checks that one announcement is made.

## Records
Jira AQP-522 and GitHub #883 created 2026-11-30 and cross-linked; test plan 0.3.198. CI logs read: run 46447302027 (shard job for shard 3), run 46441422488 (`78d900de`, green). Source read at `ff7837d5`, `78d900de` and `1509f45b`.
