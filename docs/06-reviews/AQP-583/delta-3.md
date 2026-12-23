# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 3

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), third delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 4 (delta 3) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md` (at `3899948c`), `delta-1.md` (at `9ea81c7b`), `delta-2.md` (at `951f63ff`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `951f63ff..9c16e86b`: `1e59f96f` (rename guess, chip labels, the pair named once, plural headings, file help texts, SQR-583-23), `cfc2628d` (refusal page, `Choose another file`, icons, `aria-describedby`, 300 ms spinner, `FileLayoutHelp` for AC-11), `3f9d249b` (comments only, SQR-583-24 and the one-width pointer), `9c16e86b` (the DL-153 fix, new `src/components/shared/use-delayed-spinner.ts`) |
| Delta size | 16 files, +726 / -156 (7 source files, 9 test files). No workflow, `package.json`, lockfile or Playwright configuration change |
| Design of record | ux-spec 0.53 and 0.54, section 0.11.14 parts 1 to 8, and the SCR-28 "File rejected" rows of 0.11.8 (at `3130b0aa`); mock-up `docs/03-ux/screens/SCR-28.html` (at `3130b0aa`); Jira AQP-583 AC-3, AC-10 and AC-11 (read 2026-12-14) |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary

The ux-spec 0.53 and 0.54 batch is built, and it is built well. **SQR-583-05, 11, 21, 22 and 23 are closed. The developer's part of SQR-583-24 is closed.** AC-11 is met. CI is green apart from the intended guard.

- **SQR-583-05 (rest) is closed.** `renameGuesses` follows the 0.11.14 part 1 rule exactly. It squashes headings to letters and digits, accepts only a trailing `no` or `number`, takes the missing headings in template order, and gives no guess when there are two candidates. The server's `extra` list keeps one entry per column, so "two columns with the same text are two candidates" holds end to end. The nine tests of the spec are there, plus the loop over the 11 headings and a case for two identical columns. The words for one guess and for two guesses are exact.
- **SQR-583-11 is closed.** The spinner shows from 300 ms. `aria-busy` is set for the whole check: by the screen before 300 ms, and by `Button`'s `loading` after that. The props are spread after `aria-busy` in `button.tsx:99-101`, so the hand-off leaves no gap.
- **SQR-583-21 is closed.** Every group label is the 0.11.14 part 2 text and is an `h3`.
- **SQR-583-22 is closed by design.** `Choose another file` no longer opens the file dialog. It returns to Choose with focus on `Choose file`. This is checked end to end at three widths.
- **SQR-583-23 is closed** (`customer-import-preview.ts:226`).
- **The DL-153 fix keeps the rule's intent** (section 3). None of the six list-body patterns appears in any import file or in the import hook. The rule and its test are unchanged.

**New findings:** three Minors and three Infos. All three Minors are differences from the mock-up. By the "build must match design" rule they are defects, and none is a regression of behaviour.

- **SQR-583-25:** the rename guess paragraph comes after `The 11 headings, in the template`. The mock-up and 0.11.8 put it before that list.
- **SQR-583-26:** the help's `summary` is `display: flex`, which removes the native open/closed marker.
- **SQR-583-27:** earlier mock-up differences in the Choose card and in the chips were not covered by part 6. They are found now and listed in one finding.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 3 (new: SQR-583-25, 26, 27) |
| Info | 4 (SQR-583-24, the architect's part only; new: SQR-583-28, 29, 30) |

Closed in this delta: **SQR-583-05, 11, 21, 22 and 23, and the developer's part of 24.** Minors SQR-583-07, 08 and 09 and Infos SQR-583-12 to 17 are still deferred, as recorded in the first report. They are not counted above. SQR-583-11 was on that deferred list and is now closed.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git diff 951f63ff..9c16e86b`, `git show 9c16e86b` and `git show 9c16e86b:<file>` | The whole diff was read. At the head I also read `customer-import-headings.ts` (`decideHeader`, `renameGuesses`), `customer-import-client.ts` (`previewRefusalOf`), `use-customer-import.ts`, `button.tsx`, `card.tsx`, `notice.tsx`, `badge.tsx`, `table.tsx`, `use-after-delay.ts`, and `tests/unit/customers-source-rules.test.ts`. I ran a `git grep` of `useAfterDelay(` and of the delay constants under `src/`. I applied the six `LIST_BODY_PIECES` patterns to every `customer-import-*` file and to `use-customer-import.ts`, and none matched. Nothing was checked out, staged or changed in that worktree |
| Design of record | ux-spec 0.11.14 parts 1 to 8; 0.11.8 rows "File rejected: heading missing" and "heading twice"; SCR-28.html: the file card, `details`, footer, reading button, "What does not match" for the three header refusals and for sheet missing, and the button rows; `screens.css` `.heading-chips` | Read. The comparison is in sections 2 and 4 |
| Jira | `getJiraIssue AQP-583` (description) | AC-11 and the AC-3/AC-10 wording were read. Nothing was written |
| CI | `gh run view 49366786079` (jobs), and `--log` saved to the session scratchpad and read for Stages 1 to 11b and the five E2E shards | See section 6 |
| Unit, security and E2E tests, locally | not run | **Not run.** As briefed, there was no checkout of `9c16e86b` and no browser tests, because memory is short. Every test of this delta ran in CI run 49366786079, and I cite that run |

## 1. Each open finding of delta 2

| ID | Sev. | Status | Evidence at `9c16e86b` | Tests (CI run 49366786079) |
|---|---|---|---|---|
| SQR-583-05 (rest) | Minor | **Closed** | `customer-import-headings.ts:52-81` (`squashHeading`, `renameGuesses`). The rule matches part 1 word for word: `/[^\p{L}\p{N}]+/gu`, equal or followed by exactly `no`/`number`, template order, one candidate or none. `decideHeader` pushes one `extra` entry per column (`:139`), so duplicates reach the screen. `renameGuessSentence` (`customer-import-texts.ts:149-154`) gives the one-guess and the several-guess words exactly. The guess comes first in the paragraph, then the note unchanged (`:168`) | `customer-import-rename-guess.test.ts` has 24 tests: the 9 rows of the spec (three for row 2), two identical columns, the loop over 11 headings, and accents. `customer-import-client.test.ts` checks one and two guesses and no guess in the note. All are green in Stages 6 and 11. Placement on the page: see SQR-583-25 |
| SQR-583-11 | Minor (deferred in round 1) | **Closed** | `customer-import-screen.tsx:169` uses `useDelayedSpinner(reading)`, and `:265` sets `loading={checkingSlow}`. Before 300 ms the button is disabled and has `aria-busy`, with no icon. From 300 ms `Button` draws `LoaderCircle` and sets `aria-busy`. That matches the mock-up's reading button (the loader arc) and AC-10, "spinner from 300 ms" | `checking-spinner-delay.test.ts` (4 tests, fake timers): off at once, on at 300 ms, never shown for an answer inside 300 ms, no timer left after an unmount. The screen's wiring is not tested (SQR-583-29 (c)) |
| SQR-583-21 | Minor | **Closed** | `customer-import-texts.ts:159-190`: `The 11 headings, in the template`, `Columns without a heading that hold data (n)`, `Headings that appear more than once (n)` (n counts headings), and the pair label. Each is an `h3` (`customer-import-screen.tsx:131`, `text-body font-semibold`, the mock-up's `t-body t-strong`) | Unit tests for every refusal's labels. E2E `customer-import.spec.ts:91` (`h3` "The 11 headings, in the template") and `:165` (`h3` "Headings that appear more than once (2)"), at three widths |
| SQR-583-22 | Info | **Closed (by design, 0.11.14 part 3)** | `customer-import-screen.tsx:275-278`: the click sets `focusChoose` and calls `remove()`, and does not call `input.click()`. The effect at `:176-182` focuses `Choose file` when the Choose state returns. `remove()` always sets a new phase object, so the effect runs | E2E `customer-import.spec.ts:140-156` at three widths: focus is on `Choose file`, Preview import is disabled, `Choose a file first.` shows, `How this import works` is back, and no file-chooser event fires. See SQR-583-29 (b) on how much that last assertion can prove |
| SQR-583-23 | Info | **Closed** | `customer-import-preview.ts:226` now says that a synonym standing alone is named as it is, and that the pair is named once and flagged | Contract test unchanged and green |
| SQR-583-24 | Info | **Developer's part closed; the architect's part is open** | `customer-import-planner-guard.spec.ts:21-27` states the three things the guard depends on, the held-CSP route, and how to tell its failure apart (it always begins `SQR-583-06`). The "exactly one error" line for test strategy 10.5 is not yet on `origin/docs/AQP-586-cr04-adr-023` or `origin/docs/AQP-1-records-u` (`git grep` of test-strategy.md) | On this run the guard has **one** error, the traces assertion at `:37`. None of the 18 `[CSP-violations]` lines names it (section 6) |

## 2. ux-spec 0.53 and 0.54 build fixes, and AC-11

The nine 0.53 build fixes are listed in the ux-spec's "Added in 0.53" line for the developer, with parts 4, 5 (b) and 6 of 0.11.14.

| # | Ruling | Build at `9c16e86b` | Test | Status |
|---|---|---|---|---|
| 1 | Rename guess by its rule and the nine tests (part 1) | As in section 1 | Unit (24) | **Met**. Placement: SQR-583-25 |
| 2 | Chip-group labels (part 2) | As in section 1 | Unit, E2E | **Met** |
| 3 | No file box and no `How this import works` on a whole-file refusal (part 3) | `customer-import-screen.tsx:194-279`: `refusedFile !== null` renders only `RefusalPage` under the notice. That covers all seven whole-file refusals, because `previewRefusalOf` gives kind `file` to every parsed `ImportRefusal` except the 413 | E2E `:93-95` (no `Choose the file` heading, no `How this import works`, no download button) | **Met** |
| 4 | The chosen file is dropped when the refusal arrives (part 3) | `use-customer-import.ts:76-78` adds `kind === 'file'` to the clear | Hook unit test (no customers, heading missing) | **Met** |
| 5 | `Choose another file` is primary, has the folder icon, sits in the card foot for the three header refusals and in a row for the others, returns to Choose with focus on `Choose file`, and opens no dialog (part 3) | `:102`, `:104-111`, `:119`, `:143-144`, `:176-182` | E2E `:140-156` | **Met** |
| 6 | The template list under all three header refusals (part 2) | `templateGroup` at `customer-import-texts.ts:138-140`, used at `:166`, `:181` and `:189` (none in red for an unnamed column) | Unit | **Met**. Order: SQR-583-25. Words: SQR-583-28 |
| 7 | `no column headed` for one name, `no columns headed` for two or more | `customer-import-texts.ts:95` | Unit (one, two, three) | **Met** |
| 8 | Labels are `h3` | `customer-import-screen.tsx:131` | E2E | **Met** |
| 9 | Could not check keeps the file and Preview import enabled (part 5 (a)) | `failed` and kind `other` do not clear the file (`use-customer-import.ts:76-79`) | Hook unit test; E2E `:170-180` | **Met** |
| part 4 | The pair plus another heading: the generic form, the pair as one entry `Customer Code or Customer Short Name` in the chips, the sentence and the count, and the pair note | `repeatedHeadings` (`customer-import-texts.ts:76-78`), the sentence at `:99`, the chips and note at `:171-184` | Unit, contract test, E2E `:158-168` | **Met** |
| part 5 (b) | No "chosen just now" on the file line | The file line shows the name and `fileSizeText` only | E2E `:178-179` | **Met** |
| part 6 | Icons on the buttons, `aria-describedby` from the disabled Preview import to `Choose a file first.`, the spinner | Icons: `Folder` (Choose file, Choose another file), `X` (Remove file), `Search` (Preview import), the same glyphs as the mock-up. `aria-describedby` only while there is no file (`:265`) | E2E `:182-191` (describedby and the two icons). Spinner: section 1 | **Met** |
| 0.54 (a) | 14.02 builds no download control, placeholder or gap on a refusal page | No such control is rendered. `RefusalPage` has no slot | E2E `:95` | **Met** |
| 0.54 (b), AC-11 | The static help | Below | Below | **Met** |

**AC-11 conformance.**

| AC-11 clause | Code | Test | Status |
|---|---|---|---|
| A closed native `details` in the file box card, with the summary `What the file must look like` | `customer-import-file-help.tsx:18-19`, placed in the file card at `customer-import-screen.tsx:253` (where the mock-up has it, after the drop zone) | E2E `:194-198` (not open, then Enter opens it) | Met. The open/closed marker: SQR-583-26 |
| The paragraph and the table `The 11 headings of the file` (Heading, What it holds, Value required) in the mock-up's words | `customer-import-texts.ts:209-247` (`FILE_HELP_*`, `FILE_HELP_HOLDS`, `fileLayoutRows`). I checked every word against SCR-28.html, the paragraph and all 11 rows. The sheet name is in bold, as drawn | `customer-import-file-help.test.ts` (5) pins every string; E2E checks the paragraph, the column headers and 12 rows | Met |
| Rows from `CUSTOMER_IMPORT_HEADINGS`, in A to K order; a word for every key | `fileLayoutRows()` maps the constant. `FILE_HELP_HOLDS` is a `Record<ImportColumnKey, string>`, so a missing key fails the type check | Unit (order, all 11 words) | Met |
| Value required is Yes only for Customer Code and Customer Name | `VALUE_REQUIRED = ['shortName', 'name']` | Unit; E2E for the Customer Code and Mobile rows | Met |
| The Email row sentence | `customer-import-texts.ts:231` | Unit; E2E | Met |
| Keyboard-operable; the table region is named and scrolls by keyboard; no sideways page scroll at 360 px | Native `details`. The shared `Table` gives `role="region"`, `aria-label` "..., scrollable", `tabIndex=0` and an `sr-only` caption, the same as the mock-up's `table-wrap` | E2E at three widths: opened by Enter, region focused, `horizontalOverflow` 0 with the help open, axe clean | Met |
| No download control and no "also the template" line | `children` is not passed | Unit and E2E | Met |

## 3. The DL-153 fix: does it keep the rule's intent, and does it hide a list-body copy?

**The rule.** `customers-source-rules.test.ts` holds that no Customers file keeps the pieces of a list body: rows state, read-status state, the delayed skeleton (`useAfterDelay`), `SKELETON_DELAY_MS`, a newest-read counter, or its own `listCustomers()`. It reads every `customer-*` file. At `3f9d249b` it failed because the import screen called `useAfterDelay` for the button's spinner.

**The fix.** The screen now calls `useDelayedSpinner(reading)`, a 4-line shared hook over the same `useAfterDelay` with `SPINNER_DELAY_MS = 300`. The rule and its test are unchanged (the diff stat confirms this, and the file shows 26 tests green in Stage 6).

**Does it hide a list-body copy? No.** I applied all six patterns to `customer-import-screen.tsx`, `customer-import-texts.ts`, `customer-import-file-help.tsx`, `customer-import-link.tsx` and `use-customer-import.ts`. Nothing matched. The import hook's state is `phase`, `file` and a `running` ref. It reads no list, has no rows and keeps no read counter. The spinner is a button's delay, which is not what DL-153 is about ("no story copies a list hook"). So the fix keeps the intent.

**Is it only a way round the text match?** Partly, and that is acceptable. The shared hook is a fair abstraction: `use-pending-open.ts:17` already delays a button's pending look with `useAfterDelay` outside the Customers files. A spinner delay is a different idea from a skeleton delay. The residual risk is SQR-583-30 (Info): a future Customers hook could use `useDelayedSpinner` as its skeleton and pass the "delayed skeleton" pattern. Such a hook would still need rows state or its own read, and those patterns still catch it.

## 4. Accessibility

| Item | Result |
|---|---|
| `details` / `summary` | Native, so Enter and Space work with no script (E2E). The `summary` meets the 44 px target. **Its `display: flex` removes the disclosure marker**, so sighted users cannot see whether it is open (SQR-583-26). Assistive technology still gets expanded or collapsed from the native element |
| Region name and focus | The help table's region is named `The 11 headings of the file, scrollable` and is focusable (E2E). The refusal notice takes focus (`focusId`, `tabIndex=-1`) once per answer. After `Choose another file`, focus goes to `Choose file`. The mock-up's cards are `<section aria-labelledby>`, so they are named regions. The build's `Card` is a `div`, so `What does not match` is not a region, and the `aria-labelledby` on the file card (`customer-import-screen.tsx:203`) names nothing. Both `h2`s exist for heading navigation (SQR-583-27 (e)) |
| `aria-describedby` | Present only while the button is disabled for want of a file. It points at the visible `Choose a file first.` (E2E checks the id and the text) |
| `aria-busy` | On the button for the whole check, before and after 300 ms, and on the checking wrapper. It is not left set after the answer |
| Marking without colour | The missing and repeated template chips carry words, `(missing)` and `(repeated)`, as SQR-583-20 asked. Those words are not in the spec or the mock-up yet (SQR-583-28). The red chips in the first group are explained by their `h3` label. The file box's problem message is text in `role="alert"`, but the mock-up's alert icon is missing (SQR-583-27 (b)) |
| Axe | Green at three widths on the heading-missing refusal and with the help open |

## 5. Findings

### SQR-583-25: Minor (new): the rename guess paragraph is drawn after the template list, but the mock-up and 0.11.8 put it before

- **Where:** `src/components/features/masters/customer-import-screen.tsx:129-141`: all groups are rendered, then `detail.note`. In `src/components/features/masters/customer-import-texts.ts:159-169`, `:171-184` and `:186-191`, the template group is the last group, and the note is separate.
- **Issue:** SCR-28.html draws, for heading missing, the first chip group, then the second chip group, then the paragraph ("Mobile No." may be ... + the note), and **then** `The 11 headings, in the template`. Heading twice and unnamed column have the same order: the group, the note, then the template list. The 0.11.8 row "File rejected: heading missing" lists the parts in that order too. The build puts the paragraph under all 11 template chips.
- **Impact:** on a phone, the guess sentence, which is the one line that tells the Admin how to fix the file, sits below a wrap of 11 chips. It is out of reading order with the chips it explains. This is a mock-up deviation, so it is a defect under the "build must match design" rule.
- **Fix:** give `RefusalDetail` a separate `template` member, or render the note before the last group when that group is the template list. For example:
  ```tsx
  {detail.groups.map(renderGroup)}
  {detail.note === null ? null : <p>{detail.note}</p>}
  {detail.template === null ? null : renderGroup(detail.template)}
  ```
- **Test:** add an extra `Mobile No.` column to the E2E heading-missing workbook. Assert that the guess sentence is visible, and that it comes before the `h3` `The 11 headings, in the template` in document order (`compareDocumentPosition`, or the index of the two in `main`'s text). That also closes SQR-583-29 (a).

### SQR-583-26: Minor (new): the help's `summary` is `display: flex`, so the open or closed marker is gone

- **Where:** `src/components/features/masters/customer-import-file-help.tsx:18-19`.
- **Issue:** Chromium and Firefox draw the disclosure triangle as the `::marker` of a `summary` whose display is `list-item`. The Tailwind `flex` class replaces that display, and no chevron is added: the `group` class on `details` has no `group-open:` user. The mock-up's `summary` keeps the default display, so its marker shows. The build also draws a rounded border box around the `details`, and the mock-up has none.
- **Impact:** a sighted user sees a bold line with no sign that it opens, or whether it is open. The state is still exposed to assistive technology. The mock-up is not met.
- **Fix:** keep the native marker by dropping `flex items-center` (use `list-item`, and get the 44 px height with padding), or add a `ChevronDown` icon with `group-open:rotate-180`, as the mock-up's `.stage > summary .chev` does elsewhere. The ux-expert confirms whether the border box stays.
- **Test:** an E2E check that the summary's computed `display` is `list-item`, or that the summary holds a chevron `svg` whose transform changes when it opens.

### SQR-583-27: Minor (new, earlier deviations found now): mock-up differences in the Choose card and the chips that part 6 did not list

These were not introduced by this delta. I found them while comparing the build with SCR-28.html as briefed. Part 6 of 0.11.14 ruled only on the **button** icons.

- **Where and what:**
  - (a) `customer-import-screen.tsx:209`: the drop-zone thumb is `FileSpreadsheet` in every state. The mock-up draws an upload arrow when empty, a file icon when chosen, and an `X` in the error forms.
  - (b) `:220`: the problem message has no icon. The mock-up's `field-error` starts with an alert-circle icon.
  - (c) `:260-265`: `Choose a file first.` comes before the Preview import button. The mock-up puts it after the button (`#why-pv` follows the button in the card foot).
  - (d) `:135`: the chips are the shadcn `Badge` (a full-radius pill, sans, 20 px). The mock-up's `.heading-chips li` is mono, 28 px high and has a small radius.
  - (e) `:124` and `:203`: the cards are `div`s. The mock-up's `section aria-labelledby` makes `Choose the file` and `What does not match` named regions. In the build, the file card's `aria-labelledby` names nothing, and the refusal card has none.
- **Impact:** the drawn states are not what the delivery lead confirmed (DL-737, E-AC-9). (a) and (b) also lose the non-colour cue that the mock-up gives the error form.
- **Fix:** the developer aligns (a), (b), (c) and (e). For (e), render `Card` as a `section` with `aria-labelledby` where the mock-up has one. For (d), the ux-expert rules on whether the `Badge` stands in for `.heading-chips` or a chip variant is added, and checks the running build as usual.
- **Test:** E2E: each drop-zone state has its icon (`svg` count, or a `data-icon`); the problem message has an icon; `getByRole('region', { name: 'What does not match' })` is visible on a header refusal.

### SQR-583-28: Info (new): the words `(missing)` and `(repeated)` on the template chips are not in the spec or the mock-up

- **Where:** `customer-import-texts.ts:138-140`, `:166` and `:181`.
- **Issue:** the build marks faulty template chips in words, as SQR-583-20 asked. 0.53 and 0.54 still say only "in red", and the mock-up marks them by colour alone (`li.is-bad`). That breaks principle 4 and WCAG 1.4.1. When the file has `Customer Short Name` twice and no `Customer Code`, the build shows `Customer Code (repeated)`, but `Customer Code` is not in the file.
- **Recommendation:** the ux-expert confirms `(missing)` and `(repeated)`, or gives other words. The ux-expert also words the synonym-alone case, and updates the mock-up so that it does not show colour alone. No code change until then.

### SQR-583-29: Info (new): test adequacy of the new cases

- (a) No E2E shows the rename guess on the screen. The heading-missing workbooks omit `Mobile` and add no extra column, so there is no guess. The unit tests cover the words. See SQR-583-25 for one case that covers both the guess and its place.
- (b) `customer-import.spec.ts:146-155`: "does not open the file dialog" cannot fail for the old code. On the refusal page the hidden input is unmounted, so the old `input.current?.click()` would do nothing there. The check still guards against a future effect that opens the chooser. Optional: say so in a comment.
- (c) The spinner's wiring into the screen (`loading={checkingSlow}` and the `aria-busy` spread at `customer-import-screen.tsx:265`) has no test. Only the hook has one. A route that holds its answer for more than 300 ms in the busy-style E2E, with a check for the `LoaderCircle` and `aria-busy`, would cover it cheaply.

### SQR-583-30: Info (new): the DL-153 rule cannot see `useDelayedSpinner`, and there are two 300 ms constants

- **Where:** `src/components/shared/use-delayed-spinner.ts:4` and `:10-11`; `src/components/shared/states.tsx:13`; `tests/unit/customers-source-rules.test.ts` (`LIST_BODY_PIECES`).
- **Issue:** see section 3. `SPINNER_DELAY_MS` and `SKELETON_DELAY_MS` are both 300 for the one rule of ux-spec 6.0. `use-customer-import.ts` is outside the rule's file pattern, which accepts `customer-*` and the two named hooks. That is not a change of this delta, and the hook holds no piece of a list body.
- **Recommendation:** optional. Derive one constant from the other, or note in `use-delayed-spinner.ts` that they are the same 6.0 rule. If DL-153 is ever extended, a pattern for `useDelayedSpinner(status` would close the gap.

## 6. CI result

CI run 49366786079 on `9c16e86b` (`pull_request`), read with `gh run view` and the full log (read only):

- **"Stages 1 to 11b": success.** Stage 6: 642 of 642 files pass. The new `customer-import-rename-guess.test.ts` (24), `customer-import-file-help.test.ts` (5) and `checking-spinner-delay.test.ts` (4) pass, and so does the unchanged `customers-source-rules.test.ts` (26), which the DL-153 fix needed. Stage 11: 827 of 827 files pass. Changed-code coverage is **97.1 %** (643 of 662 executable added lines, threshold 80 %). JS budget: `PASS /masters/customers/import gzip 179,332 (179.3 KB) limit 200,000 headroom 20,668`. That is 2,016 bytes more than at `951f63ff`, for the help table, the guess and the refusal page.
- **Stage 12 E2E:** shards 1, 2, 3 and 5 are `success`. Shard 4 is `failure` with **exactly one failed test**, `[desktop] › tests/e2e/customer-import-planner-guard.spec.ts:32:1 › SQR-583-06: ...`. It failed on the traces assertion (`:37`). The message begins `SQR-583-06:` and lists the same three traces as before: the composition, and the service twice. It has one error and one attempt. No `[CSP-violations]` line names it.
- **Every `customer-import.spec.ts` test passed at all three widths:** 14 tests, 42 runs, none flaky. That includes the five new cases and the AC-11 case.
- **Two flaky tests, outside this delta:** `[tablet] customers.spec.ts:677` (14.01's SQR-29 edit mode, on the stacked branch) in shard 2, and `[mobile] account.spec.ts:319` in shard 1. Each passed on retry. Neither file nor anything it uses changed in `951f63ff..9c16e86b`. They are noted for the developer and QA to watch, not counted as findings here.
- **Totals:** 605 + 622 + 597 + 604 + 608 = **3,036 passed**; 22 + 5 + 31 + 22 + 19 = **99 skipped**; **1 failed** (the guard); **2 flaky**.
- **Aggregate "Stages 1 to 11": failure**, because `RESULT_E2E` is not `success`. That is the intended block on merging (DL-734, DL-735). By the 10.5 reading rule the run reads as green.

## 7. Regressions and new issues in the changed files

- **Refusal order.** Unchanged. `previewRefusalOf` still maps the 413, then `MALFORMED_UPLOAD`, then `EXPORT_BUSY`, then a parsed refusal (`file`), then `other`. On the page the notice still comes before the details. The 413 and 400 keep the file box with the inline problem, as in 0.11.8. Busy, Could not check and `other` keep the file and the box.
- **The hook's clearing of the file.** Only `kind === 'file'` was added to the cleared kinds (`use-customer-import.ts:78`). `remove()` is unchanged. `running` is still reset in `finally`. A refusal page can only appear after an answer, so `Choose another file` cannot race a running check. The hook tests cover both kinds that clear and the kind that keeps the file.
- **Focus.** The effect still focuses the notice once per answer. The new branch runs only when the `focusChoose` flag is set and the phase is `choose`, and it clears the flag. The flag cannot stay set, because `remove()` always produces a new `choose` phase.
- **The heading rule and the server.** No change to `decideHeader`'s decisions, the reader, the zip check, the token, the routes or the logs. `renameGuesses` is words only: it is used by the texts module and never by `decideHeader`. The refusal schema is unchanged and strict.
- **First-load code (NFR-009).** `customer-import-texts.ts` imports `renameGuesses` and the `ImportColumnKey` type from `customer-import-headings.ts`, which imports the preview module as a type only. Zod is still not reached, and Stage 11b passes with 20.7 KB to spare.
- **`FileLayoutHelp`'s `children` slot** (`customer-import-file-help.tsx:23`, `:54`) is there for 14.04. It renders nothing in this story, so there is no placeholder or gap, as 0.54 (a) requires. This is a small forward hook, not a finding.
- No test was weakened. The changed expectations are the ruled changes: the labels, the pair entry, a whole-file refusal clearing the file, and Could not check keeping it.

## Issues for other roles

- **ux-expert:**
  - SQR-583-28: confirm the words `(missing)` and `(repeated)`, word the `Customer Short Name`-alone case, and update SCR-28.html so the template chips are not marked by colour alone.
  - SQR-583-27 (d): `Badge` or `.heading-chips`.
  - SQR-583-26: the border box around the help.
  - Check SQR-583-25 and 27 when you check the running build.
- **solution-architect:** SQR-583-24, still open. Add "exactly one error, the traces assertion, and no `[CSP-violations]` line naming the guard" to the 10.5 rule for reading CI on PR #1106.
- **developer:** SQR-583-25, 26 and 27 (a), (b), (c) and (e), with the tests named in each. SQR-583-29 (a) and (c) are cheap to add in the same batch.
- **qa-engineer:** watch the two flaky tests of section 6 (`customers.spec.ts:677` tablet, `account.spec.ts:319` mobile).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-3.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `getJiraIssue AQP-583`, `gh run view 49366786079` (jobs and full log)
- Open questions: none new. The ux-expert's words for the template chip marks (SQR-583-28)
- Risks raised: none new
- Recommended next agent: developer, for SQR-583-25, 26 and 27 (with the ux-expert's rulings on 27 (d) and 28), then delta review 4 on that batch
- Verdict: **APPROVE WITH COMMENTS**. Open: Blocker 0, Critical 0, Major 0, Minor 3 (SQR-583-25, 26, 27), Info 4 (SQR-583-24, the architect's part; 28, 29, 30). Closed in this delta: SQR-583-05, 11, 21, 22 and 23, and the developer's part of 24
