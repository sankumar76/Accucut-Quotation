# C-27: SCR-04 target size, axe `target-size` read from CI (2026-12-16)

Author: qa-engineer. Records only; no browser, no build, no test run (all evidence is read from CI logs). For DL-810 C-27 and `docs/03-ux/conformance-run-N-2026-12-16.md` row C-27.

## Verdict: HOLDS (C-27 stays Sev-4)

axe's `target-size` rule PASSES on SCR-04 in CI at 360, 768 and 1366, for the Lead and for the Admin, on the frozen head N (`eadb32e0`) and on the later master push `b3483ecf`. The WCAG 2.2 SC 2.5.8 spacing exception holds for the one small target, so there is no Sev-2 under DL-094 and nothing joins the G8 fix set. Three gaps in what CI covers are listed in section 5; none changes the verdict.

## 1. What CI checks

- SCR-04 is "Assign task" (ux-spec: Lead and Admin; route `/assign`; edit mode is `/assign?task=<id>`). An Engineer gets SCR-26 (403).
- The E2E helper `expectNoAxeViolations` (`tests/e2e/support/design-system.ts`) runs axe with `AXE_TAGS = wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`. Nothing is disabled.
- `target-size` carries the tag `wcag22aa` in axe-core 4.14.0 (read with `getRules()`; the rule is `enabled: false` by default). axe's `ruleShouldRun` runs a rule that matches a `runOnly` tag whether or not it is on by default, so the helper does run it. The suite's own history agrees: `part-form.ts` explains target-size failures that the helper reported, and `docs/07-qa/final-review-cr01.md` section 4 reads "axe `target-size` finds nothing" on this basis.
- Specs that render SCR-04 and call the helper (the three Playwright projects run each at 360x800, 768x1024 and 1366x768, signed in as the E2E Lead):
  - `tests/e2e/assign-task.spec.ts` line 64, "AC-7: ... axe 0 violations" (default state, whole page).
  - `tests/e2e/assign-task.spec.ts` line 172, "AC-6: with the notice showing axe finds 0 violations".
  - `tests/e2e/assign-task.spec.ts` line 228, "AC-3: an empty form is refused ..." (error summary; the axe call is in the body).
  - `tests/e2e/reassign-task.spec.ts` line 69, "AC-2, AC-10 ..." (edit mode, three axe calls).
- Admin: `tests/e2e-sweep/screens.spec.ts` (Nightly job "Sweep, keyboard flows and browsers") opens `/assign` as ADMIN and as LEAD at 360, 768 and 1366 with the same helper.

## 2. Evidence

All runs and jobs are on `sankumar76/Accucut-Quotation`. Logs were read as data, per job, with ANSI codes stripped.

| Head | Run | Job | Cases (test number, project) | Result |
|---|---|---|---|---|
| N `eadb32e0` | CI push 49601252772 (success) | E2E shard 1 `152744888760` | 83, 86, 97 `[mobile]` (360) | pass |
| N `eadb32e0` | same | E2E shard 2 `152744889149` | 434, 438, 450 `[tablet]` (768) | pass |
| N `eadb32e0` | same | E2E shard 4 `152744889059` | 219, 224, 237 `[desktop]` (1366) | pass |
| N `eadb32e0` | same | shards 2, 3, 5 (`152744889149`, `152744888721`, `152744888982`) | reassign AC-2/AC-10: 165 mobile, 516 tablet, 391 desktop | pass |
| N `eadb32e0` | Nightly 49795408604 (the run is red only on "CI feedback time"; the sweep job is green) | `153413429260` | SCR-04 as ADMIN and as LEAD: 15/16 `[chromium-360]`, 45/46 `[chromium-768]`, 99/100 `[chromium-1366]`; 165 passed | pass |
| `b3483ecf` | CI push 49952772243 (success) | E2E shards 1, 2, 4 (`153968501507`, `153968501057`, `153968501482`) | the same three assign cases at 360, 768, 1366 (mobile 83, 86, 96; tablet 434, 437, 449; desktop 219, 224, 236) | pass |
| `b3483ecf` | same | shards 2, 3, 5 (`153968501057`, `153968501541`, `153968501423`) | reassign AC-2/AC-10: 164 mobile, 515 tablet, 391 desktop | pass |

- No assign or reassign case failed in any of these jobs. The one flaky case in `b3483ecf` shard 1 (`estimate-review-tree-area.spec.ts`:486, mobile) is another screen and passed on retry.
- Not read: the PR runs 49965126650 and 49963912347 (green; their diffs do not touch SCR-04). The push run for `66ac0d69` (CI 49974039370) was still in progress when read; its `globals.css` change is small and `b3483ecf` and N already answer the question. N-prime's regression of record will cover it again.
- Neither `b3483ecf` (queue folder block) nor `66ac0d69` (spacing-scale classes) touches `assign-screen.tsx` or the shared `folder-path.tsx`.

## 3. SCR-04's small targets, judged against SC 2.5.8

From the conformance run (row C-27 and the capture rule "targets under 24 px" on every default and error capture), SCR-04 has one target under 24 px:

| Target | Measured | 24 x 24 minimum | Spacing exception | Result |
|---|---|---|---|---|
| Breadcrumb link "Task queue" (`assign-screen.tsx:58`, a flex item of the `nav`, so not an inline link in a sentence) | 71 x 22 px (1024, 1366, mouse) | Fails by 2 px in height | Holds: a 24 px circle centred on the box reaches 1 px above and 1 px below it and stays inside its width. Its neighbours are the aria-hidden "/" and the current-page label, neither of which is a target, and no control sits within 1 px above or below | Passes 2.5.8 by the spacing exception; axe agrees |

- The other half of the C-27 row, "folder-path links in the queues, 22 px high", is on SCR-03 (`SCR-03_eng_open_360_build`), not on SCR-04. The folder path is exempt under NFR-017. On SCR-04 the same kind of link appears only in the success notice (see section 5, gap 2).
- All form controls and buttons on SCR-04 are 44 px (assertion in the AC-7 case); the date and time pickers are browser controls.

## 4. Verdict detail

- C-27 stays **Sev-4** (observation under 2.5.8, not an NFR-017 failure, as graded in DL-810 (2)).
- No new defect, no change to the G8 fix set.

## 5. Gaps in CI coverage (stated, not defects)

1. **1024 px is not scanned by axe.** CI scans at 360, 768 and 1366; the Nightly "other sizes" check at 1024 is overflow only. The conformance run measured 71 x 22 px at 1024. The 24 px circle argument in section 3 does not depend on width, so the verdict stands; the proposed case below closes the gap.
2. **The success notice** (folder-path link, 22 px, beside "Copy path" at 44 px) has no axe scan: the assign flow case (AC-1, AC-4) has none. NFR-017 exempts the folder path, and the circle at the centre of a path link clears the neighbouring button for any real path. Closing the gap needs a flow that creates a task; not proposed here.
3. **Admin is scanned only by the Nightly sweep**, not by the push CI. The page has no role-specific markup (`assign-screen.tsx` does not read the role) and the sweep passed for ADMIN at the three widths.

## 6. Optional case (not needed for the verdict)

Not added to this branch. The orchestrator may add it to a PR if the delivery lead wants gaps 1 and 3 closed in push CI. It was **not run** (no local browser); a dry run in CI is the first check. It follows the pattern of `account-trigger-name.spec.ts` (`withRules`) and `users.spec.ts` (`ADMIN_STATE`). `tests/e2e/assign-target-size.spec.ts`:

```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { waitForAnimationsToFinish, waitUntilHydrated } from './support/design-system';
import { ADMIN_STATE } from './support/servers';

/**
 * C-27 (DL-810): axe's `target-size` rule alone on SCR-04 "Assign task", at the project's width (360, 768, 1366) as the Lead and as the Admin, and at 1024 in the
 * desktop project. `AXE_TAGS` already includes `wcag22aa`, so the whole-page scans run this rule too; this case names it, runs it alone and checks that it applied.
 */
const RULE = 'target-size';

async function openAssign(page: Page): Promise<void> {
  await page.goto('/assign');
  await expect(page.getByRole('heading', { level: 1, name: 'Assign task' })).toBeVisible();
  await waitUntilHydrated(page, 'main form', 'onSubmit');
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function expectTargetSizePasses(page: Page, where: string): Promise<void> {
  await waitForAnimationsToFinish(page);
  const results = await new AxeBuilder({ page }).withRules([RULE]).analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => node.target.join(' ')),
      neighbours: violation.nodes.flatMap((node) => node.any.flatMap((check) => (check.relatedNodes ?? []).map((related) => related.target.join(' ')))),
    })),
    `${RULE} violations on ${where}`,
  ).toEqual([]);
  expect(results.passes.map((pass) => pass.id), `${RULE} was applied on ${where}`).toContain(RULE);
}

test.describe('C-27: SCR-04 target size (SC 2.5.8)', () => {
  test('the Lead: target-size passes at the project width', async ({ page }) => {
    await openAssign(page);
    await expectTargetSizePasses(page, `/assign as Lead at ${page.viewportSize()?.width ?? 0}`);
  });

  test.describe('the Admin', () => {
    test.use({ storageState: ADMIN_STATE });
    test('target-size passes at the project width', async ({ page }) => {
      await openAssign(page);
      await expectTargetSizePasses(page, `/assign as Admin at ${page.viewportSize()?.width ?? 0}`);
    });
  });

  // 1024 is not one of the three projects: the case runs once, in the desktop project, and sets the width itself (the page is loaded again at that width).
  test('the Lead at 1024 x 768: target-size passes', { tag: '@one-width' }, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await openAssign(page);
    await expectTargetSizePasses(page, '/assign as Lead at 1024');
  });
});
```

Before adding it, the developer should check that `@one-width` is the tag name `playwright.config.ts` filters on (`ONE_WIDTH`); it is used that way in `axe-helper.spec.ts`.

## Hand-off
- Status: COMPLETE
- Artefacts: `docs/07-qa/c27-scr04-target-size-2026-12-16.md`
- Jira / GitHub updates: none
- Open questions: none
- Risks raised: none (gaps in section 5 stated)
- Recommended next agent: orchestrator, to carry "C-27 holds, Sev-4" into the DL-810 follow-up and decide whether to add the optional case
