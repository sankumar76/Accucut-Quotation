# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 6

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the sixth delta review: a combined security-and-quality delta (CLAUDE.md §9 (2)) of the fixes to combined review 2 |
| Review round | 8 (delta 6) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md` (at `3899948c`), `delta-1.md` to `delta-5.md` (last at `ca593122`), `combined-security-quality-2.md` (at `f192030d`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `f192030d..7f4c3805`, 3 commits. `15931bde` fixes SQR-583-43, 44, 46, 47 and 48 (a) to (c). `48bb1c4f` fixes SQR-583-48 (d), 49, 50, 51 and 52. `7f4c3805` fixes SQR-583-45 |
| Delta size | 10 files, +720 / -71: 4 source files (`customer-import-preview-texts.ts`, `customer-import-preview-view.tsx`, `use-customer-import.ts`, `customer-import-plan.ts`) and 6 test files, one of them new (`tests/security/customer-import-log-canaries.test.ts`). No workflow, `package.json`, lockfile, Playwright configuration or route change |
| Design of record | ux-spec 0.58, section 0.11.17 (records commit `ac7341ac`), and 0.53 to 0.57, UXA-6, UXA-13, UXA-15, the SCR-28 Update row, Responsive and Interactions; mock-up `SCR-28.html`, `screens.css` (`.upd`, `.upd.has-clear`, `.val-old`, `.row-note`, the `max-width: 767px` block) and generator `s6.cjs` (`changeCards`, `addTable`); Jira AQP-583 AC-6, AC-9 and AC-10 (as the epic file `EPIC-14-customer-master.md` holds them); PRD NFR-037; ADR-023 decision 9 and test strategy (`origin/docs/AQP-586-cr04-adr-023` at `c2889fcf`); DL-229 (4)(b) and DL-231 |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** (code). CI on `7f4c3805` was still running when I read it, so it is not judged here |

## Summary

**All ten findings in scope are closed: SQR-583-43 to 52.** The Critical and the three Majors are fixed, and each has tests that fail on the old code.

- **SQR-583-43.** The preview now opens by the AC-6 rule. The rule is computed from the rows, not from the totals.
- **SQR-583-44.** Old values are struck through. `Will be cleared` and `Will be removed` are amber, with icons. The header always says `Removes N phone numbers`.
- **SQR-583-45.** The canary test runs a canary workbook through the real route, reader, planner and service. It watches every logger level and writes out each `Error` in full before it searches.
- **SQR-583-46.** The preview E2E now renders update and restore cards at three widths. It checks the markers, the edge, the filter, its announcement and axe.
- **SQR-583-47.** `losesData` is the one rule behind the edge, the filter, the box's enabled state and the opening tab. The box always shows on To update, and it is disabled with its reason when no row loses data.
- **SQR-583-48 to 52** are closed too. Section 1 gives the evidence for each.

I find no security regression. No new route or answer field is added. The only new log-related code is the test. The removed hook test is justified (section 3.2). The 30 s ceiling matches every source that sets a bound (section 3.1).

**New findings: five Minors and four Infos.** None of them is a regression of behaviour or a security gap in the product.

- **SQR-583-58 (Minor).** The card header and the Add-table note still differ from `changeCards` and `addTable` in six small ways. One unit test pins one of them: `No field is cleared` beside a spelling badge.
- **SQR-583-59 (Minor, needs the ux-expert at 360 px).** The update and restore tables keep three columns with headings that do not wrap. By my estimate they need about 416 px and 506 px, in a card about 296 px wide. At 360 px the After column, which holds `Will be cleared`, is then off to the right inside the table's own scroll region. The E2E checks only the page's scroll, so it cannot see this. The mock-up stacks these rows below 768 px, while the spec text says they stay three columns. The ux-expert has to settle that clash.
- **SQR-583-60 (Minor).** The canary test drops every value of six characters or fewer from its list. That removes all the file's phone numbers and the Country canary, so a log of an add row's `phones` would pass.
- **SQR-583-61 (Minor).** `test.slow()` was added with no measured reason in the PR body, which DL-229 (4)(b) requires.
- **SQR-583-62 (Minor).** The 2,000-row test keeps its time only in its failure message. ADR-023 decision 9 (4), NFR-037 and AC-10 say that CI records the timing line.
- **SQR-583-63 to 66 (Info).** The timer's small lag and its untested `Math.max(0, …)` guard; three small test notes; the placement of `losesData` (accepted) and a UXA-6 wording gap; praise.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 5 (new: SQR-583-58 to 62) |
| Info | 4 new (SQR-583-63 to 66) |

**Closed in this delta:** SQR-583-43 (Critical), 44, 45 and 46 (Major), and 47 to 52 (Minor). SQR-583-53 and 54 are deferred to 14.03 as briefed. SQR-583-55 is DEF-213 and SQR-583-56 is a process item, so neither is in scope. Earlier deferrals (SQR-583-07 to 09, 12 to 17, 36, 39, 41) are unchanged and not counted above.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git log` and `git diff --stat f192030d..7f4c3805`; `git diff` of every source and test file in the range; `git show 7f4c3805:<file>` for the new canary test in full, `customer-import-hook.test.ts` (the preview block and `previewOf`), `customer-import-reader.test.ts` (header and 2,000-row case), the route, `customer-details.ts` (`phonesRemoved`), `customer-import-token.ts` (expiry), `badge.tsx`, `card.tsx`, `table.tsx`, `icon.tsx`, `cn.ts`, `globals.css` (tokens), `tests/e2e/support/customers.ts` (`makeCustomerWith`) and `design-system.ts` (`horizontalOverflow`); `git show -s` of the three commits and of `ea614e78`. I did not check out, stage or change anything there, and I left `zz-size.mjs` alone | Every file in the delta was read |
| Design of record | Records worktree: `git show ac7341ac` and `ux-spec.md` 0.11.17, UXA-6, UXA-13, UXA-15, the Update row (`:575`), Interactions (`:645`) and Responsive (`:647`); `screens.css:201, 296, 322-324, 720-724, 733-742`; `generator/s6.cjs:220` (`addTable`) and `:225-250` (`changeCards`) | Section 4 has the comparison |
| Bounds (coordinator check 1) | `prd.md` NFR-037 (`:818`); `EPIC-14-customer-master.md:76, 138`; `git show origin/docs/AQP-586-cr04-adr-023:docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md` (`:31, 91, 121, 194-208, 395`) | Section 3.1 |
| Expiry (coordinator check 2) | The removed test at `git show f192030d:tests/unit/customer-import-hook.test.ts:136-142`; the new hook tests; `customer-import-token.ts:53-61, 90`; `customer-import-token.test.ts:27-30, 67-70` | Section 3.2 |
| `test.slow()` rule | `decision-log.md` DL-229 (4)(b) and DL-231 (at `7f4c3805`); `gh pr view 1106 --json body,headRefOid` (read only), searched for a timing reason | None is recorded (SQR-583-61) |
| CI | `gh run list --branch feat/AQP-583-customer-import-preview --limit 4` | CI, Nightly and Windows package on `7f4c3805` are `in_progress`. As briefed, I did not wait, and the orchestrator reports the result. **No test result is claimed in this report** |
| Unit, security, integration and E2E tests, locally | not run | **Not run.** The brief asks for a read-only review, and no browser of any kind is allowed. Every plant check below is reasoned from the code, not executed |

## 1. Each finding in scope

| ID | Sev. | Status | Evidence at `7f4c3805` | Can the test fail? |
|---|---|---|---|---|
| SQR-583-43 | Critical | **Closed** | `customer-import-preview-texts.ts:96-104`: To update if any **update** row `losesData`, then To restore, Problems, To add, To update, No change. This is AC-6 and UXA-13 word for word. It is computed from the rows, so totals alone cannot fake it. The view calls `firstTab(preview)` (`view.tsx`, `CustomerImportPreviewView`) | **Yes.** Eight unit cases (`texts.test.ts:179-209`), one per branch. The first passes a clearing update with `TOTALS.clearedFields = 0` and `toRestore: 1`, so the old rule (which gives `'add'`), a totals-based rule and a restore-first order would each go red. E2E: `To update 4` is selected in the first file, `To update 2` in the second, and `Problems 2` in the Cancel test (2 adds and 2 problems), which the old rule gave as To add. One gap: SQR-583-64 (a) |
| SQR-583-44 | Major | **Closed** | (a) `Old` (`view.tsx:129-131`): `text-ink-2 line-through decoration-1` plus wrapping, used for a cleared `before` and for a removed number. That is `.val-old`. (b) `Will be cleared` uses `warn` with `TriangleAlert`, and `Will be removed` uses `warn` with `Minus`. (c) `New` uses `info` with `Plus`. (d) `cardBadges` (`texts.ts:285-292`) always says `Removes N phone numbers`. The After cell keeps `All phone numbers will be removed` | **Yes.** `iconBadge` (`view.test.ts`) needs the tone class (`bg-accent-soft` or `bg-info-soft`), an `svg` directly inside the badge, and then the exact words. The old red, icon-less badges fail it. `struck()` needs a `line-through` span around the exact value, and the kept number is asserted **not** struck. `not.toMatch(/bg-danger-soft/)` guards against red. E2E: `toHaveCSS('text-decoration-line', 'line-through')` on the old e-mail and on the removed number (`ONE`), plus `Removes 2 phone numbers` and `Will be removed` ×2 |
| SQR-583-45 | Major | **Closed** (one test gap: SQR-583-60) | `tests/security/customer-import-log-canaries.test.ts`. The real `POST` runs with the real `withRoute`, the real service, `inProcessBuilder` (the real reader, in process) and the real planner over canary portal customers. Only the session and the composition root are mocked, and `logger.debug`, `info`, `warn` and `error` are spied. There are five cases: every row kind, a whole-file refusal, an unopenable file, a planner `Error` with a canary message and cause, and a failing read. `everythingLogged()` writes out an `Error`'s name, message, stack and cause, which `JSON.stringify` alone would turn into `{}` | **Yes**, judged in section 2.3 |
| SQR-583-46 | Major | **Closed** (the 360 px region caveat is SQR-583-59) | The preview E2E (`customer-import.spec.ts:439-561`) seeds six customers through the API, each with a random part. It checks at three widths: the opening tab, the badges, strike-through, `No field is cleared`, `Same numbers, new order`, the edge on exactly the two damaging cards, the filter by keyboard (Space) with `Showing 2 of 4 rows.`, hidden and restored cards, the restore card's column `Held for the deleted customer`, `Will be cleared` and the rates foot, no filter on To restore, and a second file whose disabled box has its accessible description. It also runs `horizontalOverflow` and axe in each state | **Yes**, judged in section 2.4 |
| SQR-583-47 | Minor | **Closed** (ux-spec 0.58) | `losesData` (`texts.ts:34`) is used for the edge (`view.tsx:319-321`), the filter (`:552-553`), the box's `disabled` and its `aria-describedby` (`:563-577`), and `firstTab`. The box shows whenever To update has rows. The disabled reason is `No row here clears or removes data.`, with an `id` the box points to. To restore gets no box. The label is `Show only rows that clear or remove data`. **Placement:** 0.11.17 part 5 puts the helper "beside the preview types", but `customer-import-preview.ts` builds zod. The texts module is the zod-free module that the lazy chunk already loads, and `customer-import-client-graph.test.ts` guards it. Placing it there keeps one rule and keeps the chunk free of zod, so **I accept the deviation** (SQR-583-65) | **Yes.** Every 0.11.17 part 5 unit case is present (`texts.test.ts:129-144`; `view.test.ts` "the filter on To update"). On the old code, the "only removes" case finds no box and the "reorders, adds, respells" case finds no disabled box, so both go red. `isDisabled` reads the native ` disabled=""` and not the `disabled:` utility class. The E2E covers file 1 and file 2 of part 5 |
| SQR-583-48 | Minor | **Closed**, with smaller deviations left (SQR-583-58) | (a) `No field is cleared` is in the header (`view.tsx:336`), but under a wider condition than drawn (58 (a)). (b) The spelling and restore badges are `info` with `Pencil` and `Undo2`. (c) `border-accent-line shadow-[inset_4px_0_0_var(--accent)]`. `cn` drops `shadow-card` in favour of the inset, exactly as `.upd.has-clear` overrides `.card`'s `box-shadow` in the mock-up. (d) The Add table has a full-width note row (`:195-202`), with a different layout from the mock-up (58 (e)) | Unit tests for each: the edge class, `iconBadge` for the four header badges, and the note row's `colSpan="6"` with the count of notes. E2E `hasEdge` reads the computed `box-shadow` for `inset` |
| SQR-583-49 | Minor | **Closed** | `tableOf` slices the `<table>…</table>` out of the panel. Both Add-table tests now assert inside it. A new test reads every `td` of a full row: `['2', 'EXADD2', 'Example Add 2 Ltd OEM', '00000 00001 sales@example.invalid', 'Example State, 123456', 'Not entered']` | **Yes.** The plant from combined review 2 (`placesOf(row.fields)` → `row.fields.state`) now turns cell 5 into `Example State` and fails `toEqual`. A dropped column fails the length |
| SQR-583-50 | Minor | **Closed** | `use-customer-import.ts:62-72`: `life = max(0, expiresAt − previewedAt)`, timed from when the effect runs on the arriving preview. `Date.now()` is no longer used. The dependencies are the two strings | **Yes.** At 30 min − 1 ms the step is still `preview`, and 2 ms later it is `expired`, so an early expiry (a delay of 0, or `previewedAt` misused) fails. In the clock test, a browser **2 h fast** keeps the preview for the full 30 min (the old code expired it at once), and a browser **2 h slow** expires it at 30 min + 1 ms (the old code waited 3 h). Both would be red on the old code. Section 3.2 covers the removed test |
| SQR-583-51 | Minor | **Closed** | `customer-import-plan.ts:122-128`: `removed = phonesRemoved(before, after)` feeds `entries` and `removedCount`. `phonesRemoved` is `before.filter((n) => !new Set(after).has(n))`, the same rule as the old inline code, so behaviour is unchanged and the planner tests still pin it. The "list changed" test (`same`) is still local. That half of the suggestion was optional | `customer-details-lib.test.ts:278-281` pins `phonesRemoved`, and the 31 planner tests pin its use |
| SQR-583-52 | Minor | **Closed** | `customer-import-reader.test.ts:154`: `< 30_000`, with the measured time in the message | Section 3.1, and SQR-583-62 for what is still missing |

## 2. Can the tests fail? (item 2 of the brief)

### 2.1 Preview texts (`customer-import-preview-texts.test.ts`)

- **`losesData`, 7 cases.** A rule that read `clearedFields` alone fails case 2, which only removes. A rule that read `phones.changed` fails the "added number" and "new order" cases, which must be false. A rule that read `entries` for `new` fails the swap. **Not a tautology:** the inputs are literal objects, not built with the function under test.
- **`firstTab`, 8 cases.** See SQR-583-43. Every branch has its own case, and the fixture's `TOTALS` carries `clearedFields: 0`, so a totals-based rule cannot pass the first case.
- **`cardBadges`.** It now expects `Removes 2 phone numbers` for `allRemoved: true`, so the old `Removes all phone numbers` would fail. It does not pin the badge order or icons. The view test pins the icons and tones, and nothing pins the order (SQR-583-58 (b)).

### 2.2 Preview view (`customer-import-preview-view.test.ts`)

- **Markers.** They are judged in SQR-583-44 and fail on the old code. The regexes match the real markup structure: `Badge` renders `<span data-slot="badge" class=…>`, `Icon` renders the lucide `svg` directly (`shared/icon.tsx:17-19`), and static markup has no newlines for `.` to miss.
- **Filter.** The checks are scoped to the one `role="checkbox"` button. `aria-describedby` is read from the box and then looked up as an `id` on the sentence, so a describedby pointing at nothing fails. `To restore has no filter` and `the old label is gone` are real negatives.
- **Add table.** Judged in SQR-583-49. The note-row test asserts `colSpan="6"`, the note text inside that cell, and exactly one note for the two rows. A missing note row, or a note under every row, fails it.
- **No field is cleared.** It can fail, but it pins a rule the mock-up does not draw. `quietUpdate` keeps `update`'s `spellingChange`, so the test asserts the label **beside** a `Short name spelling changes` badge, where `changeCards` shows the label only when the header has no badge at all (SQR-583-58 (a)).
- **No assertion targets a mock of the thing under test.** `PreviewPanel` is rendered for real with `renderToStaticMarkup`.

### 2.3 The canary test (`tests/security/customer-import-log-canaries.test.ts`)

- **The canaries really flow.** Case 1 first asserts that the answer **does** hold `A_NAME`, `UPDATED.name` and the heading canary, that the rows include `add`, `update`, `restore` and `problem`, and that the reasons include P03, P05, P06 and P09. So a run in which nothing reached the code under test cannot pass silently. `logged() >= 2` proves that the summary and timing lines were written.
- **Would a leak be caught?**
  - **Yes** for `logger.info({ preview })`, a logged row, a logged file name, a refusal logged with its heading, or an error logged with its message, stack or cause.
  - Every canary except the digit ones contains the run-time `TAG`, and `TAG` itself is on the list. So any text fragment of a name, Code, e-mail, address, Pincode, GSTIN, heading, file name or extra cell is found.
  - `/\.xlsx/` catches a file name without its canary.
  - The error cases go through the real `withRoute` error path. Their `expect(mocks.error).toHaveBeenCalled()` proves that the path logged.
- **Gap: digit canaries (SQR-583-60).**
  - `digits()` gives `'000093'` and similar, six characters, and line 98 keeps only values longer than six.
  - So the file's numbers `000093` and `000094` and its Country `000097` are not on the list one by one. The combined `"000093, 000094"` is on it, but a leaked array never matches that string.
  - The portal's `000091` and `000092` are listed, through `...one.phones`, which has no length filter.
  - A future `logger.info({ phones: row.phones })` for an add row would therefore pass. That is narrow, but phone numbers are personal data under NFR-041.
- **Outside its reach, by design:**
  - `console.*` is not spied. The product logs only through `logger`.
  - The test cannot see what Next.js itself prints. That is the ADR's runtime-logging concern, not this story's.

### 2.4 The extended preview E2E (`customer-import.spec.ts:439-561`)

- **Scoped selectors.**
  - Each card is `getByRole('group', { name })`, named by a customer name that holds a random part, so an assertion cannot pass on another card.
  - The filter is found by its accessible name.
  - The status line is filtered by its exact text.
- **It fails on regressions:**
  - A totals-based or clears-only filter hides the Mobile card, so `toBeVisible` fails.
  - A missing edge fails `hasEdge`. `shadow-card` has no `inset`, so the check is real.
  - Red badges keep the words, so the E2E alone would not catch them. The unit test does.
  - A disabled box without its description fails `toHaveAccessibleDescription`.
  - A box missing on file 2 fails `toBeDisabled`.
- **It cannot see one thing:** an element scrolled out of view **inside** a table region. Playwright's `toBeVisible` is true for it, and `horizontalOverflow` measures the page only. That is SQR-583-59.
- **Is the data deterministic?** `makeCustomerWith` posts only `name`, `shortName` and the extras, so the `emptyRow` cells clear exactly what the test means: one e-mail, two numbers, or none. The counts `2 to add, 4 to update, 1 to restore, 2 problem rows` therefore do not depend on other specs. Customers not in the file are absent from a preview (AC-5), and a preview writes nothing.
- **Shared E2E database.**
  - Codes are `CL`, `EM`, `PN`, `OR`, `Sp` and `GN` plus 6 hex characters, and names carry the same random part.
  - That is 24 bits per run, so a clash in the shared database is negligible. A clash would show as a 201-check failure, never a false pass.
  - It does not add the project and retry parts that `newCustomerName` uses (SQR-583-64 (c)).
  - The run leaves six customers per width and attempt, one of them deleted. Other specs already leave customers behind. I found no spec that counts every customer.
- **`test.slow()`** (`:440`). One test now does six API writes, two uploads and six axe scans at each width. Marking it slow is reasonable, and it keeps the shard guard's test count unchanged, because the test is extended rather than added. But DL-229 (4)(b) allows a per-test time change "only with a measured reason in the PR body", and DL-231 applied that to `test.slow()`. Neither the PR body nor the commit says how long the test takes (SQR-583-61).

## 3. The coordinator's two checks

### 3.1 SQR-583-52: is the 30 s ceiling looser than any bound?

**Conclusion: no. 30 s is the ceiling every source sets for CI. It is a CI-noise ceiling, not the target, and no test is looser than a stated bound.**

| Source | What it says | 30 s in CI is |
|---|---|---|
| PRD NFR-037 (`prd.md:818`) | 2,000 rows within 10 s and 186 rows within 5 s. Figure of record: the slowest of 3 runs on the Windows rehearsal. "**CI** records the same timing line ... and fails only above the 30 s transaction budget, because shared runners vary too much for a 10 s assertion" | **What it requires** |
| Epic, 14.02 AC-10 (`EPIC-14-customer-master.md:138`) and the NFR table (`:76`) | The preview of 2,000 rows within 10 s, measured as server time. "CI records the same line and fails only above the 30 s budget" | **What it requires** |
| ADR-023 decision 9 (`:200-208`), item 4 | "The 2,000-row integration test ... and the web-host package job log the same timing line and **fail only above the 30 s transaction budget**" | **What it requires** |
| ADR-023, thread and transaction limits (`:91, 121, 194-198`) | Parse thread timeout 30 s. Confirm transaction `timeout` and statement timeout 30 s. Route `maxDuration` 60 s | Equal to the parse limit, below the route limit |
| Test strategy | No tighter CI bound for this case. The 10 s and 5 s figures are measured at 14.05 AC-3 on the Windows target | Consistent |

- **Where the real figure is recorded.**
  - The `ea614e78` commit message records a local run: "2,000 rows against 2,000 customers took about 1.0 s".
  - Combined review 2 (S5) records CI: "the integration file's five tests took 2,085 ms together in CI stage 11".
  - The test's own comment states the budget, not the figure. On a green run, CI prints no figure, because the time is only in the failure message.
  - So the figure survives in the records, but CI does not "record the timing line" as NFR-037, AC-10 and ADR-023 decision 9 (4) say it must. That gap was there before this delta, and the coordinator's check brought it into view. I raise it as **SQR-583-62 (Minor)**.
  - The bound itself is right, so no severity is needed for the bound.
- **What the test measures.** It times `service.preview` (reader in process plus planner), not the route from handler start to last byte. That is a lower bound of the route's figure, so a test that passes cannot hide a route over 30 s that the service alone would show. The route's own timing line is written in production (`route.ts`, `onLastByte`). Measuring the route is 14.05 AC-3's job.
- **Not checked:** ADR-023 decision 9 (4) says the integration test also runs "through PgBouncer in transaction mode". I did not check the CI database set-up for that. It was not changed in this delta.

### 3.2 SQR-583-50: does removing "already past its time on arrival" lose a guarantee?

**Conclusion: no real guarantee is lost.** The removed test (`f192030d:customer-import-hook.test.ts:136-142`) set the browser clock to 11:00, received a preview from the server for 10:00 to 10:30, and asserted immediate expiry. **That is the defect SQR-583-50 (a) named:** a browser clock that is 30 minutes fast discards every preview on arrival.

- The same scenario, with the clock 2 h fast, is now asserted **the other way**, in the new clock test (`:146-160`): the preview stays its full 30 minutes. Keeping the old test would have pinned the bug.
- **Where the real guarantee lives.** The guarantee is that a preview cannot be confirmed after 30 minutes of server time. That is the server's token check, not the screen's timer:
  - `customer-import-token.ts:61` sets `expiresAt = previewedAt + 30 min`, fixed.
  - `:90` refuses `now >= expiresAt`.
  - `customer-import-token.test.ts:27-30` pins the fixed 30 minutes.
  - `:67-70` pins "good up to the last moment and expired from the 30th minute".
  - 14.03 enforces it at Confirm.
- **The screen's 30-minute expiry** is asserted by the "past its time" case (30 min + 1 ms) and by the new ±1 ms case. So the behaviour "the preview is dropped and `This preview has expired.` shows" is still covered.
- **What is not covered:**
  - A preview whose own `expiresAt` is not after its `previewedAt`. The `Math.max(0, …)` in `use-customer-import.ts:66` expires it at once, but no test drives that branch. The server never issues one (the claims are fixed at +30 min and the token test pins it), so this is defensive code, not a lost guarantee.
  - The timer starts when the answer is shown, while `previewedAt` is taken before the read. So the screen may keep a preview up to the request's own duration (seconds; at most the route's 60 s) past the server's expiry. Confirm then answers "expired" from the server.
  - Both points are SQR-583-63 (Info).

## 4. Build against the design (ux-spec 0.53 to 0.58, SCR-28 source)

| Drawn (`s6.cjs`, `screens.css`) | Build at `7f4c3805` | Match |
|---|---|---|
| `.upd.has-clear`: `box-shadow: inset 4px 0 0 var(--accent); border-color: var(--accent-line)` | `border-accent-line shadow-[inset_4px_0_0_var(--accent)]`, which replaces the card shadow just as the mock-up's rule does | Yes |
| `.val-old`: `--ink-2`, line-through, 1 px | `Old`: `text-ink-2 line-through decoration-1` | Yes |
| `Will be cleared`: `badge-warn` + `alert`. `Will be removed`: `badge-warn` + `minus`. `New`: `badge-info` + `plus` | The same | Yes |
| `All phone numbers will be removed`: `badge-warn` + **`alert`** | `warn` + **`Minus`** | **No** (58 (c)) |
| Header badges in the order: restore (`undo`), spelling (`edit`), cleared (`alert`), removes (`minus`) | Order: restore, cleared, removes, spelling | **Order differs** (58 (b)) |
| `<span class="spacer">` before the badges, so they sit at the right of the header | No spacer. The badges follow `Excel row N` | **No** (58 (f), before this delta) |
| `No field is cleared` only when the header has **no** badge (`risk \|\| '…'`) | Whenever `!losesData`, so also beside `Deleted customer, comes back` or `Short name spelling changes` | **No** (58 (a)) |
| Spelling cell: `Capital letters only` as `badge-info` with `edit` | `<Badge tone="neutral">Capital letters only</Badge>`, with no icon | **No** (58 (d), before this delta) |
| Add-table note: one `tr.row-note` per warning, an empty first `td`, then `colspan="5"`, `padding-top: 0` | One row for all of a row's warnings, `colSpan={6}` from the Row column, full `py-s-3` | **No** (58 (e)) |
| Filter label `Show only rows that clear or remove data`, always drawn (0.58) | As drawn. The disabled form follows 0.11.17 part 3 (it is specified there, not drawn) | Yes |
| Below 768 px, `.upd .table` becomes stacked rows (`screens.css:733-742`, with the comment "The update table becomes stacked rows on a phone") | Three columns at every width, headings `whitespace-nowrap` and upper case | **No**, but the spec text (`ux-spec.md:647`) says "the update table stays three columns". The design contradicts itself here (SQR-583-59) |
| Opening tab: UXA-13 and AC-6 | As UXA-13. UXA-6 (`ux-spec.md:344`) leaves out To restore. The build follows UXA-13 and AC-6, which agree | Yes (SQR-583-65 asks the ux-expert to align UXA-6) |

## 5. Security (item 3)

| # | Check | Result |
|---|---|---|
| S1 | Route exposure | **Unchanged.** No route, manifest, `withRoute` or schema file is in the diff. The test reaches the route only by importing its `POST` |
| S2 | Values in logs | **Unchanged in product code, now proven by the canary test** (section 2.3), with the digit gap SQR-583-60. The two log lines are the timing and summary lines, and both hold numbers and code names only |
| S3 | Answer and client | No new field. `losesData` and `firstTab` read counts already in the answer. The hook no longer reads `Date.now()`, so a wrong clock cannot drop a preview early or keep it hours late. The server's token check is unchanged |
| S4 | Test data | Invented only: `example.invalid` e-mails, `+99 555 …` and `0000 9…` numbers, `EX*`, `CY*` and random-hex Codes, and the canaries joined at run time, so no whole canary or secret-like string sits in a file. The canary secret is joined from parts. I opened no workbook |
| S5 | Error handling | Unchanged. The canary test now proves that a planner or read failure is a 500 whose body and log hold neither the message nor its cause |

## 6. Regressions, accessibility and 360 px (item 5)

- **Behaviour.**
  - `phoneListOf` is behaviour-identical (SQR-583-51).
  - `cardBadges` now has the `CardBadge` type with an icon, and its only caller is the view.
  - The tone `neutral` is gone from `cardBadges`. That is intended (48 (b)).
  - `firstTab`'s new signature has one caller.
  - No other screen imports the changed modules.
- **Accessibility.**
  - Each new badge has an icon and words. The icons are lucide, so they are `aria-hidden`.
  - Strike-through is backed by the words `Will be cleared` and `Will be removed`, so the meaning is not carried by style alone.
  - The disabled box is a native `disabled` Radix button. It leaves the tab order, and its reason is plain text in reading order and also its `aria-describedby`, as 0.11.17 part 3 asks.
  - The label stays `for` the box, so the visible label is the accessible name.
  - The `role="status"` line is in the page from the start.
  - Axe runs in five more states at three widths.
- **360 px.**
  - `All phone numbers will be removed` now wraps: `WRAP_BADGE` overrides `h-s-5` and `whitespace-nowrap`, which `cn` merges correctly because the spacing tokens are registered.
  - The header badges (`flex-wrap`) wrap between badges, and the longest, `Deleted customer, comes back` (about 200 px), fits the header.
  - `Will be cleared`, `Will be removed`, `New` and `Capital letters only` keep `whitespace-nowrap`. They are short, but with the non-wrapping upper-case headings they set the table's minimum width (SQR-583-59).
- **`test.slow()` and the shared E2E database.** Covered in section 2.4. The open item is SQR-583-61.

## 7. Findings

### SQR-583-58: Minor (new): the card header and the Add-table note still differ from `changeCards` and `addTable` in six small ways

- **Where:**
  - `src/components/features/masters/customer-import-preview-view.tsx:336` (the label), `:330-335` (badges, no spacer), `:290-292` (icon), `:359` (`Capital letters only`) and `:195-202` (note row).
  - `customer-import-preview-texts.ts:285-292` (order).
  - The test that pins (a): `tests/unit/customer-import-preview-view.test.ts:400-401`.
- **Issue** (compared with `s6.cjs:220, 225-250` and `screens.css:724`):
  - **(a)** `No field is cleared` shows whenever the row loses nothing. The mock-up shows it only when the header has no badge, so not beside `Deleted customer, comes back` or `Short name spelling changes`. The unit test's `quietUpdate` inherits `update`'s spelling change, so it pins the label beside the spelling badge.
  - **(b)** The badge order is restore, cleared, removes, spelling. The drawn order is restore, spelling, cleared, removes.
  - **(c)** `All phone numbers will be removed` uses `Minus`. The drawn icon is `alert`.
  - **(d)** `Capital letters only` is `neutral` with no icon. The drawn badge is `badge-info` with `edit` (UXA-15).
  - **(e)** The Add-table note is one row for all warnings, `colSpan={6}` starting under the Row column, with full top padding. The drawn note is one `tr.row-note` per warning, with an empty first cell and `colspan="5"`, and `padding-top: 0`.
  - **(f)** The header has no spacer, so the badges sit after `Excel row N`, not at the right edge.
  - (d) and (f) were in the build before this delta and were missed by combined review 2.
- **Impact:** small visual deviations. Under "build must match design" they are defects, though cheap ones. No fact is lost.
- **Fix:**
  - (a) `{cardBadges(row).length === 0 ? <span …>{NO_FIELD_CLEARED}</span> : null}`.
  - (b) Push spelling second in `cardBadges`.
  - (c) Use `TriangleAlert` on the After badge.
  - (d) `<Badge tone="info"><Icon icon={Pencil} size="hint" />Capital letters only</Badge>`.
  - (e) Map each warning to its own `<TableRow><TableCell /><TableCell colSpan={5} className="pt-0">…`.
  - (f) Add `<span className="flex-1" aria-hidden />` before the badges.
- **Tests:**
  - Give `quietUpdate` `spellingChange: null`. Add a case where a spelling-only card and a no-change restore have **no** `No field is cleared`.
  - Pin the badge order with `cardBadges(...).map((b) => b.text)` for a restore with a spelling change, a clear and a removal.
  - Match the note row with `/<td[^>]*><\/td><td[^>]*colSpan="5"/`.

### SQR-583-59: Minor (new; needs the ux-expert's check at 360 px): at 360 px, the update and restore tables keep three columns that cannot shrink to the card, so the After column scrolls sideways inside its region

- **Where:**
  - `customer-import-preview-view.tsx`, the `ChangeCard` table (`TableHead` is `whitespace-nowrap … uppercase tracking-wider`, `src/components/ui/table.tsx:66-77`). The badges are nowrap too.
  - Compare `screens.css:733-742` (the `max-width: 767px` block that turns `.upd .table` into stacked rows) with `ux-spec.md:647` ("the update table stays three columns with values wrapping anywhere").
- **Issue (an estimate from the CSS; no browser was allowed):**
  - The headings `FIELD`, `IN THE PORTAL NOW` and `AFTER THE IMPORT` do not wrap. With 32 px of cell padding each, they need about 416 px. A restore card's `HELD FOR THE DELETED CUSTOMER` raises that to about 506 px.
  - The card content at 360 px is about 296 px.
  - `Table` scrolls sideways inside its own region (`overflow-x-auto`), so the page does not scroll and `horizontalOverflow(page)` stays 0. But the After column, which holds `Will be cleared` and `All phone numbers will be removed`, starts off-screen to the right.
  - Playwright's `toBeVisible` is true for an element scrolled out of view inside a container, so the new E2E cannot see this.
- **Impact:**
  - On a phone, the Admin reads `1 field cleared` in the header but must scroll each card sideways to see which value goes. That is the R-C4-1 view.
  - The mock-up stacks these rows below 768 px exactly to avoid this, but the spec text says three columns. The design contradicts itself, so I do not rate this higher before the ux-expert rules.
- **Recommendation:**
  - The ux-expert checks a running build at 360 px (release plan step 4a) and rules between the mock-up's stacked rows and the spec's three columns.
  - If the stacked rows stand, the developer applies them below `md`, as `TableAndCards` does for Add: the `thead` hidden from sight only, and each `td` given its `data-label` as a visible label.
  - Either way, the E2E should assert that the region does not scroll: `expect(await card.getByRole('region').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)` at 360.
  - If the ux-expert confirms the sideways scroll and rules for the mock-up, treat it as a defect to fix before merge.

### SQR-583-60: Minor (new, security test adequacy): the canary test drops the file's phone numbers and Country from its list

- **Where:** `tests/security/customer-import-log-canaries.test.ts:38` (`digits` gives six characters) and `:98` (`value.length > 6`).
- **Issue:**
  - `000093` and `000094` (each row's Mobile) and `000097` (Country) are not on the list one by one.
  - Only the joined `"000093, 000094"` is on it, and a logged array or a single number never contains that.
  - The portal's numbers are listed, through `...one.phones`. These carry no `TAG`, so `TAG` does not cover them.
- **Impact:** a later `logger.info({ phones })` for an add row, or a warning logged with its Country, would pass. Phone numbers are personal data under NFR-041. The product code does not log them today.
- **Fix:**
  - Make each digit canary longer and unique per run, for example `['0000', '9', runDigits, tail].join('')`, where `runDigits` comes from the run's random part as digits. Keep it under the phone length limit.
  - List each number of every row explicitly (`row.mobile.split(', ')`, `row.country`), and drop the length filter in favour of an explicit list.
- **Plant check (described, not run):** add `logger.info({ phones: preview.rows.flatMap((r) => r.kind === 'add' ? r.phones : []) })` to the route. Today the test stays green. With the fix it goes red.

### SQR-583-61: Minor (new, process): `test.slow()` with no measured reason

- **Where:** `tests/e2e/customer-import.spec.ts:440`.
- **Issue:** DL-229 (4)(b) says "a timeout change for one step is acceptable only with a measured reason in the PR body", and DL-231 applied that rule to `test.slow()`. The PR #1106 body at `7f4c3805` says nothing about it, and neither do the commit messages.
- **Impact:** a 3× budget (90 s) that nobody can later check is still needed. The hardening review re-checks every such mark.
- **Fix:**
  - Once CI on `7f4c3805` finishes, read this test's duration at each width from the report.
  - Put the figures and the reason in the PR body: six API writes, two uploads and six axe scans per width.
  - If the slowest is well under 30 s, remove `test.slow()`. If it is near 30 s, `test.setTimeout(60_000)` is the narrower change.

### SQR-583-62: Minor (new; there before this delta, surfaced by the coordinator's check): the 2,000-row integration test does not record its time on a green run

- **Where:** `tests/integration/masters/customer-import-reader.test.ts:149-155`.
- **Issue:** NFR-037, AC-10 ("CI records the same line") and ADR-023 decision 9 (4) ("the 2,000-row integration test ... log the same timing line") ask CI to record the figure on every run. The test puts the milliseconds only in the failure message. The measured figure (about 1.0 s locally, `ea614e78`) is kept in the records, not in CI.
- **Impact:** there is no trend line for the one CI measure of NFR-037. A slow drift from 1 s towards 30 s would go unseen until it fails.
- **Fix:** after the measure, write one line with the route name, the row count and the time, and no value or file name. For example, `console.info(JSON.stringify({ route: '/api/v1/customers/import/preview', rows: 2_000, ms }))`, or the shared timing helper if one exists. Keep the `< 30_000` assertion. A test that the line is printed is not needed.

### SQR-583-63: Info (new): the timer's small lag, and the untested `Math.max(0, …)` guard

- **Where:** `src/components/features/masters/use-customer-import.ts:62-72`.
- **Issue:**
  - (a) The 30 minutes count from when the screen shows the answer, but `previewedAt` is taken before the read. So the screen keeps a preview up to the request's duration (seconds; at most 60 s) past the server's expiry.
  - (b) No test drives `expiresAt <= previewedAt`. The server never issues that.
- **Impact:** none for data. Confirm checks the token on the server (14.03), and in that window it would answer "expired".
- **Recommendation:** none needed in 14.02. The 14.03 reviewer confirms that Confirm with an expired token is tested end to end, and that the screen's "expired" answer at Confirm reads like the timer's notice.

### SQR-583-64: Info (new): three small test notes

- **(a)** `texts.test.ts`: no case has a **restore** row that clears data with To update empty. If the `row.kind === 'update'` guard in `firstTab` were dropped, such a file would open on an empty To update tab, and no test would fail. Add `firstTab({ totals: { ...ZERO, toRestore: 1 }, rows: [restoreThatClears] })` and expect `'restore'`.
- **(b)** `customer-import.spec.ts:465`: the comment says the inset sits "beside the card's own drop shadow". In fact the inset **replaces** `shadow-card`: `cn` merges the two, and the mock-up's `.upd.has-clear` does the same. Only the comment is wrong. The check (`includes('inset')`) is right.
- **(c)** `customer-import.spec.ts:397`: the random part does not include the project and retry, as `newCustomerName` does. At 24 bits a clash is negligible and would fail loudly, never pass falsely. No change needed.

### SQR-583-65: Info (new): the placement of `losesData` is accepted, and UXA-6 should name To restore

- **Where:** `customer-import-preview-texts.ts:30-34`; `ux-spec.md:344` (UXA-6) and 0.11.17 part 5.
- **Issue:**
  - 0.11.17 part 5 puts `losesData` "beside the preview types". The developer put it in the zod-free texts module, because the types module builds zod and the lazy chunk must not load it. That keeps one rule and the chunk guard, so the intent of 0.11.17 (one rule, used everywhere) is met.
  - Separately, UXA-6 still reads "To update (when a row clears or removes), Problems, To add, To update, No change", without To restore. UXA-13 and AC-6 include it, and the build follows them.
- **Recommendation:**
  - The ux-expert aligns UXA-6 with UXA-13, and words 0.11.17 part 5 as "in a zod-free module the preview view loads".
  - The product-owner amends AC-6 to the 0.58 label, as 0.11.17 part 2 asks.

### SQR-583-66: Info (new): praise

- The fixes are test-first in shape. Each new test is written as the spec words it, uses literal fixtures, and fails on the old code.
- The canary test checks that the canaries reach the answer before it checks that the logs lack them. It writes out each `Error` in full before it searches.
- The E2E seeds its own world with random parts. It clears exactly the fields it means to, and tests the filter by keyboard.
- `losesData` puts the rule for the edge, the filter, the box and the opening tab in one place.

## Issues for other roles

- **developer:** SQR-583-58, 60, 61 and 62 are cheap and can land together. SQR-583-59 waits for the ux-expert. SQR-583-64 (a) is one test case.
- **ux-expert:**
  - SQR-583-59: check the update and restore cards at 360 px in a running build, and rule between the mock-up's stacked rows (`screens.css:733-742`) and the spec's "stays three columns" (`ux-spec.md:647`).
  - SQR-583-58: confirm that the six deviations are to be fixed as drawn.
  - SQR-583-65: align UXA-6 and the wording of 0.11.17 part 5.
- **product-owner:** amend AC-6 to `Show only rows that clear or remove data` (ux-spec 0.11.17 part 2).
- **orchestrator:**
  - Report CI on `7f4c3805`. None of this delta's new tests has a CI result yet.
  - SQR-583-61 needs the per-width duration of the preview test from that run.
- **reviewer for 14.03:** SQR-583-63 (an expired token at Confirm, tested end to end). SQR-583-53 and 54 are still deferred there.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-6.md`
- Jira / GitHub updates: none, as briefed; the orchestrator relays. Read only: `gh pr view 1106 --json body,headRefOid`; `gh run list --branch feat/AQP-583-customer-import-preview --limit 4`
- Open questions: the ux-expert's ruling on SQR-583-59 (stacked rows or three columns at 360 px)
- Risks raised: none new. R-C4-1 is behind SQR-583-59. NFR-041 is behind SQR-583-60
- Recommended next agent: ux-expert, for SQR-583-59 and 58, then the developer for SQR-583-58 and 60 to 62 together, followed by a short delta review. The orchestrator reports CI on `7f4c3805`
- Verdict: **APPROVE WITH COMMENTS** (code). Open: Blocker 0, Critical 0, Major 0, Minor 5 (SQR-583-58 to 62), Info 4 new (SQR-583-63 to 66). Closed in this delta: SQR-583-43, 44, 45, 46, 47, 48, 49, 50, 51 and 52
