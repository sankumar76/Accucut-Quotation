# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 5

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), fifth delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 6 (delta 5) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md` (at `3899948c`), `delta-1.md` (at `9ea81c7b`), `delta-2.md` (at `951f63ff`), `delta-3.md` (at `9c16e86b`), `delta-4.md` (at `c1f588c3`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `c1f588c3..ca593122`. `944b41b6` fixes SQR-583-31, 32, 33 and 35. `771650fe` fixes SQR-583-37: the sweep's SCR-12 row, the same one-line change as `315c1ffe` on #1101. `ca593122` fixes SQR-583-34 under ux-spec 0.56 |
| Delta size | 5 files, +74 / -21: 2 source files (`customer-import-screen.tsx`, `heading-chip.tsx`) and 3 test files (`customer-import.spec.ts`, `heading-chip.test.ts`, `tests/e2e-sweep/screens-table.ts`). No workflow, `package.json`, lockfile or Playwright configuration change |
| Design of record | ux-spec 0.55 and 0.56, section 0.11.15 (records commit `772276b3`); mock-up `docs/03-ux/screens/SCR-28.html` and `screens.css` (`.dropzone`, `.dropzone.is-chosen`, `.dropzone.is-error`, `.dropzone .dz-text`, `.thumb`, `.field-error`) |
| CI rule | Test strategy 0.51, section 10.5, the #1106 CI-reading paragraph (`docs/AQP-586-cr04-adr-023` at `4a2dfebc`, `test-strategy.md:653-657`) |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** (code). **CI on `ca593122` does not yet meet the 10.5 rule.** The cause is not this story's code (section 7) |

## Summary

All six findings in scope are closed: **SQR-583-31, 32, 33, 34, 35 and 37.** The drop zone now matches the mock-up in all three states, and the thumb is a 64 px frame. The problem message uses the portal's field-error look. `HeadingChip` has `BREAK_LONG_NAMES` exactly as 0.56 asks, and nothing else was added. The padding E2E test is gone. In its place is a real test of the unnamed-column refusal, which had no E2E test before. The E2E test count is still 19, so the shard guard passes with no new padding. The Nightly Sweep is green again.

- **The 0.56 unit test was written together with the fix, so it was never seen failing first.** It would fail without the class: the chip text holds no `[overflow-wrap:anywhere]`, so both `toContain` checks fail. The 360 px E2E would also fail without the class, independently (section 3).
- **CI on `ca593122` breaks the 10.5 rule in two places:**
  - Shard 5 has a second failed test, `estimate-tree-width.spec.ts:520`, red on both attempts.
  - The Nightly `Lighthouse reference run` is red: total blocking time 249 ms against 200 ms on the cost page.
- **Neither failure can be traced to 14.02.** The code they exercise does not load any module that 14.02 changed. The same tree-width failure, with the same signature, occurred on a branch with no CR-04 code. The same Lighthouse assertion has failed on `master` and on the 14.01 branch, which does not hold 14.02. Section 7 gives the evidence.
- **The coordinator's next step is a re-run** of shard 5 and of the Nightly workflow. This is the normal handling for a flake, and the rule allows it ("flaky tests elsewhere are read as on any other PR").

**New findings:** one Minor and four Infos. None is a regression of behaviour.

- **SQR-583-38 (Minor):** in the problem state, an empty title `span` sits above the alert. The mock-up does not draw it, and it adds 4 px of gap.
- **SQR-583-39 (Info):** the text column of the drop zone is `flex-1` in a wrapping row. The mock-up's `.dz-text` is `flex: 1 1 200px` in a row that does not wrap. This is for the ux-expert to check at 360 px.
- **SQR-583-40 (Info):** the new drop-zone E2E pins border style, fill and thumb size. It does not pin the border colour or width.
- **SQR-583-41 (Info):** the field-error markup now exists in five copies. A shared `FieldError` is a follow-up for after G8.
- **SQR-583-42 (Info):** CI on `ca593122` does not yet meet 10.5. The evidence for the coordinator is in section 7.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 1 (new: SQR-583-38) |
| Info | 5 (SQR-583-36, carried; new: SQR-583-39, 40, 41, 42) |

Closed in this delta: **SQR-583-31, 32, 33, 34, 35 and 37.** Minors SQR-583-07, 08 and 09 and Infos SQR-583-12 to 17 are still deferred, as recorded in the first report. They are not counted above. SQR-583-36 is unchanged: it is a follow-up for the solution-architect after G8.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git diff --stat c1f588c3..ca593122` and `git show` of `944b41b6`, `771650fe` and `ca593122`. At `ca593122`, `git show` of `customer-import-screen.tsx` (lines 110 to 320), `heading-chip.tsx`, `break-long-names.ts`, `icon.tsx`, `design-tokens.ts` (`ICON_SIZE`), `form-field.tsx`, `globals.css` (radius and colour tokens), `heading-chip.test.ts`, `customer-import.spec.ts`, `tests/support/customer-workbook.ts`, `tests/e2e/support/design-system.ts` (`horizontalOverflow`, `tokenColour`) and `customer-import-texts.ts`. I compared the patches of `771650fe` and `315c1ffe`. Nothing was checked out, staged or changed there, and `zz-size.mjs` was left alone | I read the whole delta |
| Design of record | `git show 772276b3` (ux-spec 0.56) in records-u; `screens.css:249-250, 275-277, 718-719`; `SCR-28.html:54-58` (the drop-zone markup of each state) | The comparison is in section 2 |
| Test strategy 0.51, 10.5 | `git -C <cr04-adr worktree> show 4a2dfebc:docs/04-architecture/test-strategy.md`, lines 653 to 657 | Applied in section 7 |
| CI on `ca593122` | Saved logs in the session scratchpad (read only): `run-49390935700-full.log`, `run-49390935700.log` and `run-49390935624.log`. Also `gh run view 49390935624 --json jobs` and `gh pr checks 1106` | See section 7 |
| CI history (item 4) | `gh run list --workflow CI --limit 60` and `--workflow Nightly --limit 40`. Logs of 29 CI runs read with `--log-failed`, and 29 with the full `--log` (54 runs in all, 4 of them read both ways), filtered for `estimate-tree-width` retries and numbered failures. The Lighthouse job's conclusion and assertion read for 31 Nightly runs. `git fetch origin feat/AQP-582-customer-record-page` in the main checkout, which updates only the remote-tracking ref, and then `git merge-base --is-ancestor` for `16969121` and `951f63ff` | See section 7 |
| Unit, security and E2E tests, locally | not run | **Not run.** As briefed: no checkout of `ca593122` and no browser of any kind. I cite every test result from CI run 49390935700 |

## 1. Each finding in scope

| ID | Sev. | Status | Evidence at `ca593122` | Tests (CI run 49390935700) |
|---|---|---|---|---|
| SQR-583-31 | Minor | **Closed** | `customer-import-screen.tsx:114` has the one-line doc comment for `ChipGroup` (`:115`), in the words delta 4 suggested. The `RefusalPage` block now sits directly above `function RefusalPage` (`:130-134`) | n/a |
| SQR-583-32 | Minor | **Closed** | `:242-243`: `flex items-start gap-s-1 text-label font-semibold text-danger`, with `Icon icon={CircleAlert} size="hint" className="mt-px shrink-0"`. That is the same class list and icon as `form-field.tsx:73-74`, and it matches the mock-up's `.field-error` (12 px, weight 600, gap `--s-1`, a 14 px `alertc` icon). The mock-up has `margin-top: 0` and the build has `mt-px`. That follows the portal's own `FormField` and is not counted as a deviation | E2E `customer-import.spec.ts:265-266`: the alert's computed size is `12px`, its weight is `600`, and its `svg` has `width="14"`. All three would fail on the old code (16 px, 400, 18). Green at three widths |
| SQR-583-33 | Minor | **Closed** | Section 2 compares the three states and the thumb, token by token. One small deviation remains next to it: SQR-583-38 | E2E `:245-262`: border style, fill (compared with `tokenColour`) and thumb width in each state. Green at three widths |
| SQR-583-34 | Minor | **Closed** (ux-spec 0.56) | `heading-chip.tsx:13`: `cva(cn('... whitespace-normal', BREAK_LONG_NAMES), ...)`. That is the 0.56 row word for word, and nothing else was added: no `max-w-*`, `min-w-0`, `truncate`, `title`, `break-all` or `break-words`, and nothing on the `li`. The doc comment gives the reason. Section 3 judges the tests | Unit `heading-chip.test.ts:32-38`. E2E `customer-import.spec.ts:172-195` (60-letter word). Green |
| SQR-583-35 (a) | Minor | **Closed** | `:197-211` replaces the padding test with the unnamed-column refusal. It checks the `h3` `Columns without a heading that hold data (1)`, the `Column L` chip, the note, the note's place before the template `h3`, and that no chip carries `(missing` or `(repeated`. This case had only unit tests before. The lone synonym's E2E coverage is still at `:213-232`, which asserts the full text `exact: true` | Green at three widths. Section 4 covers the test count |
| SQR-583-35 (b) | Minor | **Closed** | `:243`: `has()` splits the class list on white space and compares whole tokens. `lucide-file` can no longer pass for `lucide-file-spreadsheet`. The same check is used for `lucide-upload` and `lucide-x` | Green |
| SQR-583-37 | Info | **Closed** | `tests/e2e-sweep/screens-table.ts:72`: `{ kind: 'link', name: 'Add customer' }`. The patch is the same one-line change as `315c1ffe`. Only the diff context differs, because 14.02 adds the SCR-28 row below it. When #1106 is restacked on #1101, the commit becomes empty and is dropped | Nightly run 49390935624: `Sweep, keyboard flows and browsers` is **success**, for the first time since `3899948c` |

## 2. The drop zone against the mock-up (SQR-583-33)

| Mock-up (`screens.css`) | Build (`customer-import-screen.tsx`) | Match |
|---|---|---|
| `.dropzone`: `display: flex; align-items: center; gap: var(--s-3); min-height: 88px; padding: var(--s-3); border: 2px dashed var(--border-strong); border-radius: var(--radius); background: #fff` (`:275`) | `:224-225`, empty: `flex min-h-[88px] flex-wrap items-center gap-s-3 rounded-md border-2 p-s-3` + `border-dashed border-border-strong bg-surface`. `rounded-md` maps to `--radius` (8 px, `globals.css:232`), and `--surface` is #FFFFFF | Yes. The text column and `flex-wrap`: SQR-583-39 |
| `.dropzone.is-chosen`: `border-style: solid; background: var(--surface-2)`, border colour unchanged (`:718`) | `border-solid border-border-strong bg-surface-2` when `showChosen` | Yes |
| `.dropzone.is-error`: `border-color: var(--danger); background: var(--danger-soft); border-style: solid` (`:276`), on `badfile`, `toobig` and `malformed` | `border-solid border-danger bg-danger-soft` when `problem !== null`. `uploadProblem` (`:163-168`) is non-null exactly for the client refusal, 413 and the malformed upload. Those are the mock-up's three `is-error` states. `failed` and `busy` keep the chosen look, as in the mock-up's `chosen reading busy error` row (`SCR-28.html:55`) | Yes |
| `.thumb`: 64 x 64, `--radius`, 1 px `--border`, `--surface-2`, flex-centred, `flex: none`, `overflow: hidden` (`:277`), with a 28 px glyph | `:229-230`: `flex size-[64px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-2 text-ink-2`, and `Icon size="state"` (28 px). The glyph colour `ink-2` is the mock-up's `.dropzone { color: var(--ink-2) }` | Yes |
| `.field-error` | As SQR-583-32 | Yes |
| The `dz-text` of the error states holds only the field error and the short hint (`SCR-28.html:56-58`) | `:240` also draws an empty `<span className="font-semibold">` above the alert | **No** (SQR-583-38) |

The mock-up's thumb `span` has `aria-hidden="true"`. The build's span has none. That makes no difference: the span's only content is an icon, which lucide hides from assistive technology. The literal `88px` and `64px` copy the mock-up's own literals, because the spacing scale is replaced (#395). That is a matter for reviewer-standards, not a quality finding.

## 3. SQR-583-34: is the 0.56 test real?

The developer notes that the unit test was written together with the fix, so it was never seen failing. Judged by what it asserts:

- **Unit, `heading-chip.test.ts:32-38`.** The chip is rendered with the text `Mobile (missing)`. Without the class, nothing in the markup contains `[overflow-wrap:anywhere]`, so both `toContain(BREAK_LONG_NAMES)` and `toContain('[overflow-wrap:anywhere]')` would fail. Importing the constant also ties the test to the shared rule: if `BREAK_LONG_NAMES` ever changed, the first check would follow it. The literal check keeps the 0.56 value pinned. The refused list (`max-w-`, `min-w-0`, `truncate`, `break-all`, `break-words`, `text-ellipsis`, `overflow-hidden`, `title=`) guards against the wrong fixes. It passes with or without the class, and is meant to. **Verdict: the test fails without the fix. Not having seen it red first is a lapse against the test-first rule of §9 (1), but it does not weaken the test.**
- **E2E, `customer-import.spec.ts:172-195`.** The word is 60 letters long, as 0.56 requires (`CustomerAlternateReferenceNumberForLegacySystem` plus 13 `X`). In 12 px mono that is about 432 px, plus 18 px of padding and border. The card body is about 328 px wide at 360. Without `anywhere`, the `li` cannot shrink below the word. Then either the page scrolls (`horizontalOverflow` is not 0) or, if a parent clipped it, the chip's right edge passes the card's. Both are asserted, so **the 360 px run would fail without the class.** At 768 and 1280 the word fits on one line, so those two runs pass either way. 0.56 asks for three widths, and 360 is the one that bites.
- `toHaveText(longWord)` on a locator already found by `getByText(longWord, { exact: true })` adds nothing. CSS truncation leaves the DOM text whole, so no DOM-text check can catch it. The unit test's refused list covers truncation. The test is still exactly what 0.56 prescribes, so this is not a finding.
- The long heading sits in the `extra` group of the heading-missing refusal, which is real refusal data. The rename guess for `Mobile No.` still shows, and its order check is kept (`:179-185`).

## 4. SQR-583-35: the replacement test and the shard guard

- **Is the replacement real?** Yes. Before this delta, only unit tests covered the unnamed-column refusal. `:197-211` builds a workbook with one extra column that has data and no heading, through the generator's `heading: null` path (`customer-workbook.ts:42, 116-117`). It then checks the group `h3` and the count, the column letter (`L`, after the 11 template columns A to K), the note text, the note's place before the template list (`compareDocumentPosition`), and the 0.11.15 part 1 rule that the unnamed column marks no template chip. Each of these can fail on its own.
- **No new padding.** There are 19 top-level `test(` calls before and after (`git show c1f588c3:` and `ca593122:`). `944b41b6` swaps one test for another, and `ca593122` only adds assertions to an existing test. The shard balance is unchanged: `e2e-shards.test.ts` passes (6 of 6) in both Stage 6 and Stage 11 of run 49390935700.
- **Runs.** All 20 entries of `customer-import.spec.ts` (19 tests plus the AC-11 group) pass at mobile, tablet and desktop. That is 60 passes, with no failure and no retry.

## 5. Accessibility

| Item | Result |
|---|---|
| Error state | The fill and the solid red border are back as the non-colour cue beside the text, as drawn. The alert is still one `role="alert"` with its icon hidden, so it is announced once, as text |
| Thumb | Decorative. The icon is hidden by lucide, and the frame has no text |
| Long headings | The whole heading stays in the DOM and is read in full. Nothing is hidden behind hover or focus (0.56) |
| Axe | Green at three widths on the refusal page (`:98`) and with the help open, as before |

## 6. Findings

### SQR-583-38: Minor (new; the line predates this delta, and fixing SQR-583-33 brought it into view): an empty title `span` above the field error in the problem state

- **Where:** `src/components/features/masters/customer-import-screen.tsx:240`.
- **Issue:** `<span className="font-semibold">{problem === null ? DROP_TITLE : null}</span>` renders whenever no file is shown, including the problem state, where it is empty. In the error states, the mock-up's `dz-text` holds only the field error and the short hint (`SCR-28.html:56-58`). The empty span is an extra flex item, so `gap-s-1` puts 4 px above the alert that the mock-up does not have. With `items-center`, the text block also sits 2 px off its drawn place.
- **Impact:** a small visual deviation from the drawn `badfile`, `toobig` and `malformed` states. Under "build must match design" that is a defect, though a tiny one. It also leaves an empty node in the DOM. No behaviour changes.
- **Fix:**
  ```tsx
  {problem === null ? <span className="font-semibold">{DROP_TITLE}</span> : (
    <span id={hintId} role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">…</span>
  )}
  ```
- **Test:** in the E2E at `:234`, in the problem state, assert that the alert is the group's text column's first element child (`message.evaluate((el) => el.parentElement?.firstElementChild === el)`).

### SQR-583-39: Info (new, for the ux-expert's check at 360 px): the drop zone's text column is sized differently from the mock-up's `.dz-text`

- **Where:** `customer-import-screen.tsx:224` (`flex-wrap`) and `:232` (`min-w-0 flex-1`). Compare `screens.css:275` (no `flex-wrap`) and `:719` (`.dropzone .dz-text { flex: 1 1 200px; min-width: 0 }`).
- **Issue:** the mock-up gives the text a 200 px basis in a row that does not wrap, so the text and the button share the shrink. The build gives the text a basis of 0, so the button keeps its full width and the text takes what is left. At 1280 and 768 the two look the same. At 360 the build's text column is likely narrower than drawn. I estimate about 80 px for the build against roughly 110 to 130 px for the mock-up. I could not measure it, because no browser was allowed.
- **Recommendation:** the ux-expert checks the 360 px Choose card in the running build (release plan 0.78 step 4a). If it differs, use `basis-[200px]` (or the mock-up's `flex: 1 1 200px`) and drop `flex-wrap`, or rule that the build's layout stands.

### SQR-583-40: Info (new): the drop-zone E2E does not pin the border colour or width

- **Where:** `tests/e2e/customer-import.spec.ts:245-250`.
- **Issue:** `frame()` reads `borderTopStyle`, `backgroundColor` and the thumb width. It does not read `borderTopColor` (`--border-strong` against `--danger`) or `borderTopWidth` (2 px). A change that left the error box with a grey border, or dropped `border-2`, would pass.
- **Recommendation:** add `colour: computed.borderTopColor, width: computed.borderTopWidth` to `frame()`. Compare the colour with `tokenColour(page, '--border-strong')` in the empty and chosen states and with `'--danger'` in the error state, and compare the width with `'2px'`. This is cheap, but not required for this story.

### SQR-583-41: Info (new, follow-up after G8): the field-error markup now exists in five copies

- **Where:** `form-field.tsx:73-74`, `checkpoints-screen.tsx:130`, `insert-field-output-fields.tsx:195`, `customer-phone-editor.tsx:105` and `customer-import-screen.tsx:242-243`.
- **Issue:** each copy repeats `flex items-start gap-s-1 text-label font-semibold text-danger` and the 14 px `CircleAlert`. Delta 4 counted three copies, but there were already four, and this delta adds the fifth. That is the trigger delta 4 named for a shared `FieldError`. Moving the copies on the config screens is outside this story's scope.
- **Recommendation:** after G8, add `src/components/shared/field-error.tsx` (`{ id?, role?, children }`) and use it in all five places. The orchestrator records this as a `follow-up` issue linked to PR #1106.

### SQR-583-42: Info (new, CI evidence for the coordinator): CI on `ca593122` does not yet meet test strategy 0.51, 10.5

- **Where:** CI run 49390935700, shard 5 (`tests/e2e/estimate-tree-width.spec.ts:520`), and Nightly run 49390935624 (`Lighthouse reference run`).
- **Issue and evidence:** section 7.
- **Recommendation:** re-run the failed jobs of both workflows on `ca593122`. If either fails again, raise it as a real failure: a defect for that spec or page, with the trace attached. Do not read a second red as acceptable under 10.5.

## 7. CI result, the 10.5 rule, and item 4

### 7.1 The run

CI run 49390935700 (`pull_request`, `ca593122`):

- **"Stages 1 to 11b": success.** Stage 6: 643 of 643 files pass, including `heading-chip.test.ts` (9, one more than at delta 4), `customer-import-client.test.ts` (30) and `e2e-shards.test.ts` (6). Stage 11: 828 of 828 files pass. Changed-code coverage is **97.1 %** (643 of 662 executable added lines, threshold 80 %). JS budget: `PASS /masters/customers/import gzip 180,074 (180.1 KB) limit 200,000 headroom 19,926`. That is 84 bytes more than at `c1f588c3`.
- **Stage 12 E2E:**

  | Shard | Passed | Skipped | Failed | Flaky | Did not run | Result |
  |---|---|---|---|---|---|---|
  | 1 | 610 | 22 | 0 | 0 | 0 | success |
  | 2 | 626 | 5 | 0 | 0 | 0 | success |
  | 3 | 600 | 31 | 0 | 0 | 0 | success |
  | 4 | 608 | 22 | 1 | 0 | 0 | failure |
  | 5 | 609 | 19 | 1 | 1 | 1 | failure |

  In total: 3,053 passed, 99 skipped, 2 failed, 1 flaky and 1 did not run. That is 3,156 tests, the same as at delta 4. The test that did not run is `:545`, the next test in the serial group after `:520`.
- **Shard 4** is the guard alone: `[desktop] › customer-import-planner-guard.spec.ts:32:1 › SQR-583-06: ...`, failing at `:37:40` on its traces assertion. The message begins `Error: SQR-583-06:` and lists the same three traces as before. No CSP line names the guard spec.
- **Shard 5:**
  - `[desktop] › estimate-tree-width.spec.ts:520:1` ("and when the code of the controls arrives ...") timed out on both attempts at `:527`: `page.reload: Target page, context or browser has been closed`, waiting for navigation until `"load"`, after 30 s.
  - `:498` failed the same way at `:505`, then passed on retry, so it is flaky.
- **Nightly run 49390935624:**
  - `Sweep`, `Capacity and latency` and `Warm the Playwright cache` are success.
  - `CI feedback time` failed, which is allowed (p95 34 m 18 s).
  - `Lighthouse reference run` failed: `total-blocking-time` on `/estimates/Q-2099-0002/costs/1.1.1`, median 249.3 ms against at most 200. The five values were 227.8, 249.3, 266.0, 155 and 251.0. Every other URL and assertion passed.
- **Windows package:** success.

| 10.5 clause | This run | Met? |
|---|---|---|
| `Stages 1 to 11b` is green | success | Yes |
| Every E2E shard but one is green | Shards 4 **and 5** are red | **No** |
| Exactly one failed test in the whole run, beginning `SQR-583-06` | Two failed: the guard, and `estimate-tree-width.spec.ts:520` | **No** |
| The guard fails on its traces assertion, in `desktop` | Yes | Yes |
| No other failure is attributed to the guard spec, CSP included | None | Yes |
| Every other check green, except Nightly `CI feedback time` | `Lighthouse reference run` is red | **No** |
| Nightly `Sweep` is green | success | Yes (SQR-583-37 closed) |

**As it stands, the run does not meet the rule.** The rule says "a second failed test in any shard ... or other check" is a real failure, "fixed as on any PR", and "flaky tests elsewhere are read as on any other PR". On any other PR, a failure that is shown not to come from the change and that matches a known flake is re-run. 7.2 gives that evidence.

### 7.2 Item 4: could 14.02's code cause either failure?

**What 14.02 changes that a page outside the import screen could load.** I listed every source file of the `AQP-583` commits from the branch base `92c7de1c` to `ca593122`, and also `951f63ff^..ca593122`.

- **`globals.css`:** the only net change from the branch base is the 2-line `--chip-h: 28px` token and its comment. Only `heading-chip.tsx` uses it. It is CSS, and the tree-width hold only catches `.js` chunks (`tests/e2e/support/tree-width.ts:87`).
- **`heading-chip.tsx` and `use-delayed-spinner.ts`:** each is imported only by `customer-import-screen.tsx`, which belongs to `/masters/customers/import` alone (`git grep`).
- **`SKELETON_DELAY_MS`:** `states.tsx` is not changed in the branch. `use-delayed-spinner.ts` only imports the constant from it, which changes nothing for the other users of `states.tsx`.
- **`src/lib/errors.ts`:** a type-only import, which is erased, and a ten-line `ImportRefusedError` class. Even if that module were in the cost page's bundle, a few hundred bytes cannot add tens of milliseconds of blocking time.
- **The rest:** server code (`with-route`, `problem`, `upload`, `streamed-json`, `composition`, the export thread files) and files used only by the import screen. Server changes cannot add main-thread blocking time in the browser, and they cannot decide when a script chunk is requested.
- **The stacked 14.01 shared changes** (`app-shell.tsx`: closing the drawer on a route change; `form-field`, `notice`, `error-summary`) are AQP-582 and AQP-593 commits, not 14.02. None of them changes how a chunk is split or when it is loaded.
- **Between delta 4 and this delta** (`c1f588c3..ca593122`), only the import screen, `HeadingChip`, the sweep table and tests changed. At `c1f588c3`, shard 5 was green (612 passed) and the Nightly Lighthouse job was green (run 49381459560).

**The tree-width failure (`:498` flaky, `:520` failed twice).**

- **Mechanism.** `holdControlsCode` holds any `/_next/static/chunks/*.js` whose body contains `data-tree-hit` or `data-tree-width-button` (`controls-route-handler.ts`, `CONTROLS_MARKERS`). The test then calls `page.reload()`, which waits for `"load"`. If hydration has already asked for the controls' lazy chunk before the window's load event, the browser counts that request towards load. Load then waits for the held chunk, and the 30 s test timeout fires. This is a timing race between hydration and the load event on a busy runner. Nothing in 14.02 is in that page's module graph.
- **History.** Run 49155270912 (2026-12-13, `fix/AQP-1-unzipper-0125` at `81f465df`, master plus a dependency pin, **no CR-04 code**) has `:498` flaky in shard 5 with the **same signature**: `Test timeout of 30000ms exceeded`, `page.reload: Target page, context or browser has been closed`, `waiting for navigation until "load"`. The comment above it (`:519`) records an earlier slow-window failure on master push `6085f71e` (DL-419 (B), AQP-444, DEF-088), so this case has a history of timing trouble. I found no other tree-width retry or failure in the logs of the 54 CI runs I scanned, from 2026-12-10 to 2026-12-14, `master` pushes included.
- **What is new.** `:520` failing on **both** attempts has not been seen in that window. Before this, the race had cost a retry, not a red shard.

**The Lighthouse TBT failure.** The same assertion on the same URL also failed here:

| Run | Head | Branch | TBT on `/estimates/Q-2099-0002/costs/1.1.1` |
|---|---|---|---|
| 48053862788 (scheduled, 2026-12-08) | `cbd917bf` | **`master`**, before any CR-04 work | 206.8 ms |
| 49148550927 | `cdc21837` | `feat/AQP-582` (14.01, **no 14.02 code**: `16969121` and `951f63ff` are not its ancestors) | 210.8 ms |
| 49173438061 | `1abbef7f` | `feat/AQP-582` (no 14.02 code) | 221.3 ms |
| 49309731469 | `b45cb68e` | `feat/AQP-583` | 210.8 ms (and `/masters/customers` 244.3 ms) |
| 49390935624 | `ca593122` | `feat/AQP-583` | 249.3 ms |

The budget is 200 ms, and the cost page sits close to it. It failed on `master` and on a branch without 14.02, and passed on the next run of the same code. Within this one run the five samples range from 155 to 266 ms, which is runner noise. 249 ms is the highest median recorded for this URL in the window. The page loads no 14.02 module, and the Nightly run on `c1f588c3`, with the same 14.02 code apart from this delta's import-screen-only change, was green.

**Conclusion for item 4.**

- **Shard-5 `estimate-tree-width` failure: not attributable to 14.02.** It is a known timing flake of the "code held" cases, with the same signature seen on a branch without CR-04 code. The double failure of `:520` is new, but a heavier runner explains it, not this diff.
- **Lighthouse TBT on the cost page: not attributable to 14.02.** It is a known intermittent miss of the 200 ms budget, seen on `master` and on the 14.01 branch, on a page that loads none of 14.02's code.
- **What the coordinator should do:** re-run both jobs. The run meets 10.5 only after the re-runs are green. If `:520` fails again, or TBT stays over 200 ms on a second run of `ca593122`, treat it as a real failure under 10.5, even though nothing points at 14.02.

## 8. Regressions and new issues in the changed files

- **State logic.** `showChosen`, `problem` and `uploadProblem` are unchanged. The new classes read the same two values, so the box's look always follows the same state as its text and glyph.
- **`HeadingChip`.** The only change is one extra class in the base. Every caller and every variant is unchanged. A heading that fits draws exactly as before, because `anywhere` only breaks when a word does not fit.
- **The sweep row.** It changes only the kind of control expected. The Nightly sweep is green again.
- **Tests.** No test was weakened. One assertion was removed, the `not.toContain('lucide-upload')` in the chosen state. The exact `lucide-file` token check now pins the chosen glyph instead, which is stronger. The `:172` test gains assertions and loses none.
- **First-load code.** +84 bytes gzip on the import route, from the class strings. 19.9 KB of headroom remains.

## Issues for other roles

- **developer:** SQR-583-38 (one line, with its test). SQR-583-40 is optional.
- **ux-expert:** SQR-583-39. Check the Choose card at 360 px in the running build against the mock-up's `.dz-text` (release plan 0.78 step 4a).
- **orchestrator / coordinator:** SQR-583-42. Re-run CI shard 5 and the Nightly workflow on `ca593122`, and read the result against 10.5 again. Record SQR-583-41 as a `follow-up` issue linked to PR #1106 (after G8), next to SQR-583-36.
- **solution-architect (after G8):** SQR-583-36 is unchanged. If the "code held" cases keep timing out, it may be worth having `holdControlsCode` reload with `waitUntil: 'domcontentloaded'`, so the hold cannot block the load event. That belongs to the tree-width spec's owner and is not part of this story.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-5.md`
- Jira / GitHub updates: none (as briefed, the orchestrator relays). Read only: `gh run list --workflow CI` and `--workflow Nightly`; `gh run view` (`--log`, `--log-failed`, `--json jobs`) on the runs named in section 7; `gh pr checks 1106`. `git fetch origin feat/AQP-582-customer-record-page` in the main checkout (remote-tracking ref only)
- Open questions: none new. The ux-expert's word on SQR-583-39
- Risks raised: none new. SQR-583-42 is a CI re-run for the coordinator
- Recommended next agent: orchestrator. Re-run the failed CI and Nightly jobs on `ca593122` (SQR-583-42), then hand SQR-583-38 to the developer and SQR-583-39 to the ux-expert
- Verdict: **APPROVE WITH COMMENTS** (code). CI does not yet meet 10.5, for reasons not attributable to 14.02. Open: Blocker 0, Critical 0, Major 0, Minor 1 (SQR-583-38), Info 5 (SQR-583-36, 39, 40, 41, 42). Closed in this delta: SQR-583-31, 32, 33, 34, 35 (a) and (b), and 37
