# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 4

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), fourth delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 5 (delta 4) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md` (at `3899948c`), `delta-1.md` (at `9ea81c7b`), `delta-2.md` (at `951f63ff`), `delta-3.md` (at `9c16e86b`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `9c16e86b..c1f588c3`: `d7b15dfe` (source and unit tests: SQR-583-25, 26, 27, 28 and 30; new `src/components/shared/heading-chip.tsx` and the `--chip-h` token) and `c1f588c3` (E2E only: six new tests in `customer-import.spec.ts`, SQR-583-29, and two lines added to the AC-11 test) |
| Delta size | 9 files, +294 / -45 (6 source files, 3 test files). No workflow, `package.json`, lockfile or Playwright configuration change |
| Design of record | ux-spec 0.55, section 0.11.15 parts 1 to 3 (commit `495adc40`), with 0.11.14 and the SCR-28 "File rejected" rows of 0.11.8; mock-up `docs/03-ux/screens/SCR-28.html` and `screens.css` (`.heading-chips`, `.dropzone`, `.thumb`, `.field-error`) at `495adc40` |
| Date | 2026-12-14 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary

Every finding of delta 3 is closed. **SQR-583-25, 26, 27 (a) to (e), 28, 29 (a) to (c) and 30 are closed, and SQR-583-24 is closed in full** now that test strategy 0.50 carries the architect's part. The three 0.55 rulings are built as written. `HeadingChip` has the spec's class list word for word, the `--chip-h` token is where the spec puts it, and the contrast holds. CI run 49381459749 meets the SQR-583-24 reading rule exactly.

- **SQR-583-25:** `RefusalDetail` has its own `template` member, drawn after the paragraph. An E2E test checks the document order at three widths.
- **SQR-583-26:** the `details` has no class, and the `summary` is `display: list-item`, so the native marker is back. E2E checks a border width of 0 and `list-item`.
- **SQR-583-27:** the thumb glyph follows the state, the problem message has an alert icon, `Choose a file first.` follows the button, both cards are named regions, and the chips are `HeadingChip`.
- **SQR-583-28:** a file with only `Customer Short Name`, twice, now reads `Customer Code (repeated as Customer Short Name)`. A unit test covers each row of the 0.11.15 part 1 table, and an E2E test covers the lone synonym.
- **SQR-583-29:** the rename guess and its place, the spinner wiring and the comment on the dialog check are all in.
- **SQR-583-30:** `SPINNER_DELAY_MS` is now `SKELETON_DELAY_MS`.

**New findings:** five Minors and two Infos. None is a regression of behaviour.

- **SQR-583-31:** `RefusalPage`'s doc comment now sits on `ChipGroup`.
- **SQR-583-32:** the new problem-message icon is 18 px, and the text is body size and regular weight. The mock-up's `.field-error` and the shared `FormField` error use 14 px, the label size and semibold.
- **SQR-583-33:** an earlier deviation, found now: the drop zone and its thumb are not drawn as in the mock-up.
- **SQR-583-34:** `HeadingChip` wraps only at spaces. A long heading with no spaces from the Admin's own file can push the page sideways at 360 px.
- **SQR-583-35:** one of the two split E2E tests is a strict subset of another test, so it is padding. One icon assertion is a substring match that the old icon would also pass.
- **SQR-583-36 (Info):** the shard-balance rule makes a story's test count matter. This is a follow-up for after G8.
- **SQR-583-37 (Info):** the Nightly workflow's checks on the PR have been red on every head since `3899948c`. This was not noted before.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 5 (new: SQR-583-31, 32, 33, 34, 35) |
| Info | 2 (new: SQR-583-36, 37) |

Closed in this delta: **SQR-583-24 (the architect's part), 25, 26, 27, 28, 29 and 30.** Minors SQR-583-07, 08 and 09 and Infos SQR-583-12 to 17 are still deferred, as recorded in the first report. They are not counted above.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git diff 9c16e86b..c1f588c3`, `git show d7b15dfe`, `git show c1f588c3`, and `git show c1f588c3:<file>` | I read the whole diff. At the head I also read `customer-import-screen.tsx` (lines 95 to 300), `card.tsx`, `icon.tsx`, `column-tag.tsx`, `badge.tsx`, `states.tsx`, `form-field.tsx`, `break-long-names.ts`, `design-tokens.ts` (`ICON_SIZE`), `globals.css` (tokens and `--spacing-*: initial`), `customer-import-headings.ts` (`decideHeader`, how the `headings` list of a repeated heading is built), the refusal schema in `customer-import-preview.ts`, `tests/unit/e2e-shards.test.ts`, `playwright.config.ts` (widths) and `tests/e2e-sweep/screens-table.ts:72`. I also ran `git grep` for the serial groups in `tests/e2e`. Nothing was checked out, staged or changed there, and `zz-size.mjs` was left alone |
| Design of record | ux-spec 0.11.15 (records-u at `495adc40`); `git show 495adc40` (SCR-28.html and `s6.cjs`); `screens.css` rules `.heading-chips`, `.dropzone`, `.dropzone.is-chosen`, `.dropzone.is-error`, `.thumb` and `.field-error`; the drop-zone markup of each state in `s6.cjs:345-356` | Read. The comparison is in sections 2 to 4 |
| Test strategy 0.50, section 10.5 | `git fetch origin` in the main checkout (this updates the remote-tracking refs only), then `git grep` and `git show` of `docs/04-architecture/test-strategy.md` on `origin/docs/AQP-586-cr04-adr-023` | The SQR-583-24 paragraph (lines 653 to 656) and change-log row 0.50 are there |
| CI | `gh run view 49381459749` (jobs), the full log saved in the session scratchpad (read only), `gh pr checks 1106`, `gh run view 49381459560 --log-failed` (Nightly on `c1f588c3`), `gh run list --workflow Nightly` for the PR head branch, and `--log-failed` of Nightly runs 49366785861 (`9c16e86b`) and 49325724275 (`3899948c`) | See section 7 |
| Contrast | Worked by hand from the sRGB values in `globals.css` | `--danger-ink` #8f1c13 on `--danger-soft` #fcedeb is 7.9:1. `--border-strong` #85888f on white is 3.5:1. Both match the spec |
| Unit, security and E2E tests, locally | not run | **Not run.** As briefed, there was no checkout of `c1f588c3` and no browser tests. Every test of this delta ran in CI run 49381459749, and I cite that run. The claim that 4 or 5 new tests fail the shard guard comes from the brief. I did not reproduce it, because that would need a changed checkout |

## 1. Each open finding of delta 3

| ID | Sev. | Status | Evidence at `c1f588c3` | Tests (CI run 49381459749) |
|---|---|---|---|---|
| SQR-583-24 | Info | **Closed** (architect's part) | Test strategy 0.50, section 10.5 (`origin/docs/AQP-586-cr04-adr-023`, `test-strategy.md:653-656`): "exactly one failed test in the whole run, whose failure message begins `SQR-583-06`". Any failure that is attributed to the guard spec under another title or message is a real failure, and CSP is named as the example. Change-log row 0.50 | The run meets it (section 7) |
| SQR-583-25 | Minor | **Closed** | `customer-import-texts.ts`: `RefusalDetail.template` is a separate member, documented as "drawn last, after the paragraph". All three header refusals move `templateGroup(...)` out of `groups`, and sheet missing gives `template: null`. `customer-import-screen.tsx:146-151` draws the groups, then `detail.note`, then `detail.template`. That is the mock-up's order for heading missing, heading twice and unnamed column | Unit: `customer-import-client.test.ts` reads `detail.template` in every header case, and `toBeNull()` for sheet missing. E2E `customer-import.spec.ts:172-186`: the guess `"Mobile No." may be the "Mobile" column renamed.` is visible, and `compareDocumentPosition` puts it before the `h3` `The 11 headings, in the template`, at three widths. Green |
| SQR-583-26 | Minor | **Closed** | `customer-import-file-help.tsx:18-20`: a bare `<details>`, and `summary` = `min-h-(--control-h) cursor-pointer list-inside py-s-3 font-semibold text-ink`, so there is no `flex`, no side padding, and the 44 px minimum stays. The content is `flex flex-col gap-s-3 pt-s-3`, exactly as 0.11.15 part 3 gives it. Tailwind's preflight keeps `summary { display: list-item }`, so the marker is drawn. `list-inside` restates the browser default and is harmless | E2E `:305-307`: the computed `border-top-width` of `details` is `0px`, and the `summary` display is `list-item`. Unit `heading-chip.test.ts` "FileLayoutHelp": no border, radius or padding on `details`; no `flex`, `grid` or `block` on `summary`. Green |
| SQR-583-27 (a) | Minor | **Closed** (glyph) | `customer-import-screen.tsx:220`: `File` when chosen, `Upload` when empty, `X` when there is a problem. That is the mock-up's `upload`, `file` and `x` for the `upload`, `chosen` and `badfile/toobig/malformed` states. The frame of the thumb is not built: SQR-583-33 | E2E `:217-236` (see SQR-583-35 (b) on the `lucide-file` check) |
| SQR-583-27 (b) | Minor | **Closed** (icon present); size and type: SQR-583-32 | `:231-233`: a `CircleAlert` before the text, in the `role="alert"` span. It is hidden from assistive technology (lucide sets `aria-hidden` when there is no label), so the alert still reads only the message | E2E `:234-235`: the alert holds one `svg` |
| SQR-583-27 (c) | Minor | **Closed** | `:272-281`: the button comes first, then `Choose a file first.`, as `#why-pv` follows the button in the mock-up's card foot. `aria-describedby` is unchanged | E2E `:238-244`: document order |
| SQR-583-27 (d) | Minor | **Closed by the 0.55 ruling** | The chips are `HeadingChip` (section 3). `Badge` is no longer imported by the screen and is unchanged | Unit and E2E (section 3) |
| SQR-583-27 (e) | Minor | **Closed** | `:141` and `:213`: `Card role="region" aria-labelledby`, with the `CardTitle` `id` (`useId()` for the refusal card, `import-file-title` for the file card). `Card` spreads its props onto the `div`, and a `div` with `role="region"` and a name is the same landmark as the mock-up's `section aria-labelledby`. The empty `aria-labelledby` of delta 3 now names its card | E2E: `getByRole('region', { name: 'What does not match' })` at `:185`, and `{ name: 'Choose the file' }` at `:219` |
| SQR-583-28 | Info | **Closed** | `customer-import-texts.ts`: `templateGroup(marks)` takes a map from heading to word. `repeatedMarks` maps `Customer Short Name` to `Customer Code` with the words `repeated as Customer Short Name`, and maps every other heading to `repeated`. That is the spec's build rule ("`headings` holds `Customer Short Name` and not `Customer Code`"). The map cannot get both names: `decideHeader` pushes one entry per key into `twice` (`customer-import-headings.ts:161-164`), and the synonym name only when every column of the group is the synonym | Unit: one test per row of the 0.11.15 part 1 table. They are `Mobile (missing)`; `Mobile (repeated)` and `Email (repeated)`; the pair `Customer Code (repeated)`; the lone synonym; the lone synonym with `Mobile`; and the unnamed column with no marks. E2E `:188-194` and `:196-215` |
| SQR-583-29 (a) | Info | **Closed** | As SQR-583-25 | E2E `:172-186` |
| SQR-583-29 (b) | Info | **Closed** | `customer-import.spec.ts:155-156`: a comment says the dialog check guards the future, and that the old code could not open a dialog on the refusal page either | n/a |
| SQR-583-29 (c) | Info | **Closed** | E2E `:246-261`: the route holds its answer for 1.5 s. The button `Checking the file` is disabled, has `aria-busy="true"` and holds one `svg.animate-spin`. When the busy answer arrives, Preview import is enabled again. The `animate-spin` check is the one that proves the wiring (`loading={checkingSlow}`), because `aria-busy` is also set before 300 ms. The title says "only when the answer takes longer than 300 ms", but only the slow case is tested here. The fast case is the hook's unit test. That is acceptable, and noted here only | Green at three widths |
| SQR-583-30 | Info | **Closed** | `use-delayed-spinner.ts`: `SPINNER_DELAY_MS = SKELETON_DELAY_MS`, imported from `./states`. There is no cycle, because `states.tsx` does not import the hook. The DL-153 rule and its test are unchanged (26 green) | `checking-spinner-delay.test.ts` green |

## 2. The 0.55 rulings, against the build

| 0.11.15 | Ruling | Build at `c1f588c3` | Status |
|---|---|---|---|
| Part 1 | Words on the template chips: `(missing)`, `(repeated)`, and `Customer Code (repeated as Customer Short Name)`. The words are part of the chip's text and not `sr-only`. The unnamed column has no marks | As SQR-583-28. The words are in the chip's own text and colour | **Met** |
| Part 1, tests | One unit test per row, and an E2E test for the lone synonym | As SQR-583-28 | **Met** |
| Part 2 | A shared `HeadingChip` in `src/components/shared/heading-chip.tsx`, built like `ColumnTag` (`cva`, one `tone` variant). It renders a `span` inside a plain `li`; `ul` is `flex flex-wrap gap-s-2`; `Badge` is not used and not changed | Section 3 | **Met**. Long unbroken headings: SQR-583-34 |
| Part 2, tests | E2E at 360, 768 and 1280 (the build's desktop project): mono `font-family`, a 4 px radius, a height of at least 28 px, and no sideways scroll with the longest entry | E2E `:196-215` checks all four, and also the 12 px font size, on the longest chip and on a plain one | **Met** |
| Part 3 | No box on `details`; the native marker; `font-semibold text-ink`, a pointer cursor, no side padding and at least 44 px on `summary`; the content `flex flex-col gap-s-3 pt-s-3`; the shared focus ring, not clipped | As SQR-583-26. `Card` has no `overflow-hidden` (`card.tsx:7`), so the global `:focus-visible` outline (`globals.css:340`) is not clipped | **Met** |
| Part 3, test | A border width of 0 on `details`, and `display: list-item` on `summary` | E2E `:305-307` | **Met** |

## 3. `HeadingChip` and the `--chip-h` token

- **Shared and reusable.** It lives in `src/components/shared/`, has the same shape as `ColumnTag` (a `cva` with one variant, a small props interface and a `span`), and has no feature imports. The screen uses it through one `ChipGroup` component for all groups, so each chip list is written once. Stories 14.03 and 14.04, which show the same headings, can import it as it is.
- **Class list.** `inline-flex min-h-(--chip-h) items-center rounded-sm border px-s-2 font-mono text-label font-medium whitespace-normal` is the 0.11.15 part 2 base plus the layout row's `whitespace-normal`. Tone `neutral` is `border-border-strong bg-surface text-ink`. Tone `danger` is `border-danger bg-danger-soft text-danger-ink`, so it is `border-danger` and not `-line`, as the spec stresses. Each utility resolves to a token in `globals.css`: `--radius-sm` is 4 px; `--text-label` is 12 px on a 16 px line; `--font-mono` is the Plex Mono stack; `--color-border-strong` and the three danger colours exist. There is no fixed `h-*`. Unit `heading-chip.test.ts` pins each class and the absence of any `h-*` and any pill radius.
- **The token.** `--chip-h: 28px` sits next to `--control-h` (`globals.css:44-45`), with a comment that gives the reason (#395, `--spacing-*: initial` at `:203`). A unit test pins the value.
- **Contrast.** The danger text is 7.9:1 and the neutral text 17.7:1, which is the spec's figure, and the neutral border is 3.5:1 on white. All three pass AA. The danger chips do not rely on colour, because their words are in the text.
- **Wrapping at 360 px.** The longest entry, `Customer Code (repeated as Customer Short Name)`, is about 356 px wide on one line in 12 px mono. That is wider than a 360 px card body, so it must wrap at its spaces. In CI it wraps with `horizontalOverflow` 0 at 360 (E2E `:214`). A heading **without** spaces from the Admin's own file cannot wrap: SQR-583-34.

## 4. Accessibility

| Item | Result |
|---|---|
| Named regions | `Choose the file` and `What does not match` are now regions named by their `h2` (SQR-583-27 (e)), as in the mock-up. There are exactly two landmarks, and only one shows at a time. The refusal card is a region only when it has a title, so the bare refusals add no empty landmark |
| Icons | Every new icon (`Upload`, `File`, `X`, `CircleAlert`) goes through the shared `Icon`. lucide sets `aria-hidden="true"` on an `svg` with no label (`Icon.mjs` `hasA11yProp`), so assistive technology reads only the words beside the icon. None of these icons stands alone |
| Native `details` marker | Restored (`display: list-item`). Sighted users see the state from the marker, and assistive technology gets it from the native expanded state. Enter and Space still work with no script (the AC-11 E2E) |
| `aria-describedby` | Unchanged. It is present only while there is no file, and it points at `Choose a file first.`, which now follows the button |
| Alert | The problem message is still one `role="alert"` with the icon hidden, so it is announced once, as text |
| Axe | Green at three widths on the heading-missing refusal page (`:98`), which now has the `HeadingChip`s and the region, and with the help open (`:309`) |

## 5. Test splitting and the shard guard

**What the guard does.** `tests/unit/e2e-shards.test.ts:107-110` requires the five shards' mobile, tablet and desktop counts to differ by at most one. Playwright keeps a `test.describe.configure({ mode: 'serial' })` group together as one unit, and the suite has ten of them (for example `approve.spec.ts:305`, `:373`, `:441`, `:523` and `:570`). So whether a shard boundary falls inside a serial group depends on the suite's total, and adding *n* tests to a file can fail the bound for some values of *n* and pass it for others. The comment at `:104-106` calls a serial group breaking the bound "a deliberate signal to ask the solution-architect". For a story that only adds independent tests, it is not a signal about anything that story did. As briefed, 4 or 5 new tests failed it and 6 pass. I did not reproduce that.

**Each half, judged on its own:**

| Split | Halves | Real test? |
|---|---|---|
| Choose card | `:217-236` (thumb glyph per state, the alert icon, the file card region) and `:238-244` (`Choose a file first.` after the button) | **Yes, both.** They cover different clauses, 27 (a), (b) and (e) against 27 (c), and they can fail separately. `:238` adds the order. `:275` already checks the `aria-describedby` link but not the order |
| Lone synonym | `:188-194` (`Customer Code (repeated as Customer Short Name)` is visible) and `:196-215` (chip style and wrapping) | **No, not the first half.** `:196` builds the same workbook (the same `rename` and `duplicate` options), clicks the same button, and asserts `getByText('Customer Code (repeated as Customer Short Name)', { exact: true })` `toBeVisible()`. That is a stricter version of `:188`'s only assertion. `:188` cannot fail unless `:196` fails too. It costs three browser runs and adds no coverage |

**Ruling.** Splitting one test into two is acceptable when each half checks something the other does not. That holds for the Choose card split. It does not hold for the lone-synonym split. `:188` is padding that adds no coverage. It is harmless, but it should not be kept in that form, and choosing a test count to get round a guard should not become a pattern. The cheap fix keeps the count at six and turns the padding into coverage: give `:188` a case with no E2E yet (SQR-583-35). The root cause is the guard's bound, not the developer, so it is logged for the solution-architect as a follow-up (SQR-583-36). CLAUDE.md §9 (4) freezes CI and tooling enablers until after G8, so the rule is not changed in this PR.

## 6. Findings

### SQR-583-31: Minor (new): `RefusalPage`'s doc comment now sits on `ChipGroup`

- **Where:** `src/components/features/masters/customer-import-screen.tsx:114-118` and `:133`.
- **Issue:** `ChipGroup` was inserted between the comment "The page of a whole-file refusal below the notice: ... `Choose another file` as the primary button ..." and `function RefusalPage`. So the comment documents `ChipGroup`, and `RefusalPage` has none. An editor's hover on `ChipGroup` shows the wrong text.
- **Impact:** a small loss of clarity for the next reader, in the file where 14.03 and 14.04 will work. No behaviour changes.
- **Fix:** move the block to just above `function RefusalPage` and give `ChipGroup` one line, for example `/** One labelled chip list: an h3 and its HeadingChips (0.11.14 part 2, 0.11.15 part 2). */`.
- **Test:** none needed. This overlaps reviewer-standards' area and is noted here because the delta introduced it.

### SQR-583-32: Minor (new): the problem message's icon and text are not the mock-up's `.field-error`

- **Where:** `src/components/features/masters/customer-import-screen.tsx:231-233`. Compare `src/components/shared/form-field.tsx:73-74` and `customer-phone-editor.tsx:105-106`.
- **Issue:** the mock-up's `.field-error` (`screens.css:249`, used in `s6.cjs:350-352`) is the label size (12 px), weight 600 and gap `--s-1`, with a 14 px `alertc` icon. The build uses `gap-s-2`, body size and regular weight, and draws the icon at the default 18 px with `mt-s-1`. Every other field error in the portal uses `flex items-start gap-s-1 text-label font-semibold text-danger` with `Icon size="hint"` (14 px) and `mt-px`. The body size was already there before this delta. The 18 px icon is new.
- **Impact:** the error form of the file box does not look like the drawn state or like every other field error in the portal. This is a mock-up deviation, so it is a defect under the "build must match design" rule.
- **Fix:** use the shared field-error look:
  ```tsx
  <span id={hintId} role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
    <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
    <span className="[overflow-wrap:anywhere]">{problem}</span>
  </span>
  ```
  This is optional, but it is the reuse the user's rules ask for. If a fourth copy of these two lines appears, take them out into a small shared `FieldError`.
- **Test:** in the E2E at `:217-236`, check that the alert's computed `font-size` is `12px` and that its `svg` has `width="14"`.

### SQR-583-33: Minor (new, earlier deviation found now): the drop zone and its thumb are not drawn as in the mock-up

- **Where:** `src/components/features/masters/customer-import-screen.tsx:218-220`.
- **Issue:** this is not introduced by this delta. I found it while checking 27 (a), which ruled only on the glyph. In `screens.css`, `.dropzone` (`:275`), `.dropzone.is-chosen` (`:718`), `.dropzone.is-error` (`:276`) and `.thumb` (`:277`) draw the box like this:
  - **Empty:** a 2 px dashed `--border-strong` border, `--radius`, `--s-3` padding and gap, and at least 88 px high.
  - **Chosen:** a solid border on `--surface-2`.
  - **Error** (`badfile`, `toobig`, `malformed` all carry `is-error`): a solid `--danger` border on `--danger-soft`.
  - **The thumb:** a 64 px framed square (1 px `--border`, `--surface-2`, `--radius`) with a 28 px glyph.

  The build draws a 1 px dashed `border-border` box with `p-s-4` and `gap-s-4` in every state. On a problem only the colour of the dashed border changes. The thumb is a bare 18 px glyph. `ICON_SIZE.state` (28) already exists for this.
- **Impact:** the three drawn states that the delivery lead confirmed (DL-737, E-AC-9) are not told apart by fill and border style as drawn. The filled error box is part of the mock-up's non-colour cue for the error form.
- **Fix:** match the three states and the thumb frame. `part-picture.tsx:235` draws a second drop zone for SCR-05, so a shared `DropZone` (a `cva` with `state: empty | chosen | error`) would follow the user's reuse rule. That is optional. The ux-expert checks the running build as usual.
- **Test:** E2E: in each state, the group's computed `border-style` and `background-color` are as drawn (`dashed`/white, `solid`/`--surface-2`, `solid`/`--danger-soft`, compared with `tokenColour`), and the thumb's box is 64 px.

### SQR-583-34: Minor (new): `HeadingChip` wraps only at spaces, so a long heading with no spaces can scroll the page sideways at 360 px

- **Where:** `src/components/shared/heading-chip.tsx:11`. The chips that print the Admin's own text are `customer-import-texts.ts`, the `extra` group of heading missing and `sheetNames` of sheet missing.
- **Issue:** the chip has `whitespace-normal` but no `overflow-wrap`. The heading text in the refusal is `z.string()` with no length cap (`customer-import-preview.ts:46`), and a header cell in Excel can hold a very long string. A single 45-character word in 12 px mono is about 324 px. Add 18 px for the padding and border, and it is wider than the card body at 360 px. The `li` cannot shrink below the word, so the page scrolls sideways. Sheet names are safe, because Excel limits them to 31 characters. Column headings are not. Section 6.0 "Names wrap" asks for `overflow-wrap: anywhere` "however long the value is", and the portal has one shared class for it, `BREAK_LONG_NAMES` (`src/components/shared/break-long-names.ts:7`). The old `Badge` was `whitespace-nowrap`, which was worse, so this is not a regression. But `HeadingChip` is the new shared component, and it should be right from the start.
- **Impact:** a sideways scroll at 360 px (WCAG 1.4.10) on the refusal page, for a file with a long, unspaced extra heading such as `CustomerAlternateReferenceNumberForLegacySystem`. That is plausible in an exported sheet.
- **Fix:** add `BREAK_LONG_NAMES` to the base: `cva(cn('inline-flex ... whitespace-normal', BREAK_LONG_NAMES), ...)`, or write `[overflow-wrap:anywhere]` in the list. `anywhere`, unlike `break-word`, also lowers the min-content width, so the `li` can shrink. This goes beyond the 0.11.15 class list, so the ux-expert confirms it. It matches that part's own words, "never cut, hidden or put on one line", and section 6.0.
- **Test:** E2E at 360 px: a heading-missing workbook with an extra column headed by a 60-character word gives `horizontalOverflow` 0, and the chip's `getBoundingClientRect().right` is no larger than the card's.

### SQR-583-35: Minor (new): one split E2E test is a subset of another, and one icon check is a substring match

- **Where:** `tests/e2e/customer-import.spec.ts:188-194` and `:229`.
- **Issue:**
  - (a) `:188` "`Customer Short Name` twice and no `Customer Code` ..." has one assertion, the chip text is visible. `:196` builds the same workbook and asserts the same text with `exact: true` (section 5). `:188` adds no coverage.
  - (b) `:229` `expect(await drawing()).toContain('lucide-file')` also passes for `lucide-file-spreadsheet`, the icon this delta replaced, and for `lucide-file-text` and others. The test still fails for the old code, but only at the empty state's `lucide-upload` check. The chosen state itself is not pinned.
- **Impact:** (a) three browser runs per CI run that guard nothing new, kept to satisfy a count. (b) a later change of the chosen glyph to the wrong file icon would pass.
- **Fix:**
  - (a) Keep six tests, and give `:188` a case that has no E2E today. The unnamed-column refusal is the natural one. It is a whole-file refusal that only unit tests cover: `Columns without a heading that hold data (1)` with a `Column L` chip, the note before the template list, and no chip in the template list carrying a word. Alternatively, `:188` can also check the lone synonym's notice sentence and first group, and `:196` can drop its text check.
  - (b) Match the class token exactly, for example `expect(await drawing()).toMatch(/(^|\s)lucide-file(\s|$)/)`. Do the same for `lucide-upload` and `lucide-x`.
- **Test:** this finding is about the tests themselves.

### SQR-583-36: Info (new, follow-up for the solution-architect after G8): the shard-balance bound makes a story's test count matter

- **Where:** `tests/unit/e2e-shards.test.ts:104-110`, and the serial groups listed in section 5.
- **Issue:** with serial groups in the suite, "differ by at most one" passes or fails depending on the suite's total. A story that adds only independent tests can fail it at 4 or 5 tests and pass at 6, so the developer is pushed to tune the count (section 5). The comment's "deliberate signal" does not tell that case apart from a real imbalance.
- **Recommendation:** after G8 (CLAUDE.md §9 (4)), restate check 2 in units rather than tests. For example, allow a spread of at most the largest serial group's width-test count, or compute the expected split from Playwright's own grouping. Keep check 1 (`fullyParallel`) and check 3 (10 % of the mean) as they are. Until then, if a story trips the bound, the developer asks the solution-architect instead of reshaping tests. Record this as a `follow-up` GitHub issue (orchestrator) linked to PR #1106.

### SQR-583-37: Info (new, outside this delta): the Nightly workflow's checks on PR #1106 have been red on every head since `3899948c`

- **Where:** Nightly run 49381459560 on `c1f588c3` (`gh pr checks 1106`); `tests/e2e-sweep/screens-table.ts:72`; `src/components/features/masters/customer-add-link.tsx:9`.
- **Issue:** two of the PR's checks are red.
  - **Sweep, keyboard flows and browsers.** This fails on `screens.spec.ts > SCR-12 Customers, /masters/customers, as ADMIN` at 360, 768 and 1366, with retries: `button "Add customer" is on the page ... element(s) not found`. The sweep's table expects `{ kind: 'button', name: 'Add customer' }`, but 14.01 (AQP-593) made `Add customer` a link to the New customer page. That is stacked 14.01 code, not this story's.
  - **CI feedback time.** The p95 of `Stages 1 to 11` is 34 m 18 s on six runs, against the 10-minute target. That is the CI-speed measure frozen by §9 (4).

  The same two jobs failed on the Nightly runs for `9c16e86b` (where Lighthouse failed too) and `3899948c`, so this delta did not cause them. My delta-3 report read only the CI workflow's run and did not mention them.
- **Why it matters here:** the first bullet of 10.5 for #1106 asks that "every other check on the PR is green". CI run 49381459749 meets the rule (section 7), but the PR as a whole does not until the sweep row is fixed.
- **Recommendation:** the 14.01 developer changes the sweep row to `{ kind: 'link', name: 'Add customer' }` on the 14.01 branch, and the fix stacks up into #1106. The orchestrator or the solution-architect states whether the Nightly `CI feedback time` job counts under 10.5's "every other check" while §9 (4) freezes CI-speed work.

## 7. CI result, and the SQR-583-24 rule

CI run 49381459749 on `c1f588c3` (`pull_request`). I read it with `gh run view` and the full log, read only.

- **"Stages 1 to 11b": success.**
  - Stage 6: 643 of 643 files pass. The new `heading-chip.test.ts` (8) passes, as do `customer-import-client.test.ts` (30) and the unchanged `customers-source-rules.test.ts` (26) and `e2e-shards.test.ts` (6).
  - Stage 11: 828 of 828 files pass.
  - Changed-code coverage is **97.1 %** (643 of 662 executable added lines, threshold 80 %).
  - JS budget: `PASS /masters/customers/import gzip 179,990 (180.0 KB) limit 200,000 headroom 20,010`. That is 658 bytes more than at `9c16e86b`, for `HeadingChip`, three lucide glyphs and the `template` member.
- **Stage 12 E2E.**
  - Shards 1, 2, 3 and 5 are `success`, with 610, 626, 600 and 612 passed. Shard 4 is `failure`, with 608 passed, 22 skipped and 1 failed. In total: **3,056 passed, 99 skipped, 1 failed, 0 flaky.**
  - **`customer-import.spec.ts`:** all 20 tests pass at all three widths, 60 runs with none failed and none flaky. That includes the six new tests and the two new AC-11 assertions.
- **The SQR-583-24 rule** (test strategy 0.50, 10.5):

| Clause | This run | Met? |
|---|---|---|
| `Stages 1 to 11b` is green | `success` | Yes |
| Every E2E shard but one is green | Shards 1, 2, 3 and 5 are `success` | Yes |
| Exactly one failed test in the whole run | One: `[desktop] › tests/e2e/customer-import-planner-guard.spec.ts:32:1 › SQR-583-06: the placeholder planner (501 IMPORT_PLAN_NOT_BUILT) is not in src/ (red on purpose; remove when the planner story lands)`. It has one `✘` and no retry line | Yes |
| In `desktop`, failing on its traces assertion | `:37:40`, `expect(traces, guardMessage(traces)).toEqual([])`, with the three traces as before: `composition.ts` once and `customer-import-service.ts` twice | Yes |
| The message begins `SQR-583-06` | `Error: SQR-583-06: the 501 placeholder planner is still in src/ ...` (one `Error:` block) | Yes |
| Nothing else attributed to the guard spec, for example CSP | 18 `[CSP-violations]` lines in the log, and none names the guard spec | Yes |
| Every other check on the PR is green | The CI workflow's checks are as above. **Nightly's `Sweep` and `CI feedback time` are red**, as on every head since `3899948c` | **No, outside this delta** (SQR-583-37) |

- **Aggregate "Stages 1 to 11": failure**, because `RESULT_E2E` is `failure`. That is the intended block on merging (DL-734, DL-735). **The run meets the SQR-583-24 rule exactly. The PR's other checks do not, for a reason outside this story.**

## 8. Regressions and new issues in the changed files

- **The refusal page.** Only the order changed: the groups, then the note, then the template list. Sheet missing has `template: null` and draws what it drew before. The bare refusals (no rows, too many, unreadable) still give `NO_DETAIL` and no card. The button's place (in the card foot for the three header refusals, in a row for the others) is unchanged.
- **Keys.** `ChipGroup` is keyed by `group.label`, which is unique within a detail, and the template is rendered outside the map. The chips keep the `position-text` key.
- **The file box.** `showChosen` and `problem` are unchanged, so the thumb follows the same state as the text. In the 413 and 400 cases the file is kept but `problem` is set, so the box shows the `X` and the error, as in the mock-up's `toobig` and `malformed` states.
- **`aria-busy` and `loading`.** Unchanged, except that the button now comes before the `Choose a file first.` span. The `useId` for `whyDisabledId` is unchanged.
- **The DL-153 rule.** `use-delayed-spinner.ts` is outside the rule's `customer-*` file pattern, and importing `SKELETON_DELAY_MS` there does not bring any list-body piece into a Customers file. The rule's test is unchanged and green.
- **First-load code.** `heading-chip.tsx` pulls in only `cva`, which `Button` and `Badge` already use, and `cn`. Zod is still not reached, and Stage 11b passes with 20.0 KB to spare.
- No test was weakened. The changed unit expectations are the ruled changes: `template` is now its own member, and the lone synonym's words changed.

## Issues for other roles

- **ux-expert:**
  - SQR-583-34: confirm adding `overflow-wrap: anywhere` (`BREAK_LONG_NAMES`) to the `HeadingChip` base.
  - SQR-583-33: check the drop zone's three states and the thumb frame when you check the running build.
  - SQR-583-32: check the problem message's size.
- **developer:** SQR-583-31, 32, 33 and 35, with the tests named in each, and SQR-583-34 after the ux-expert's word.
- **developer (14.01, AQP-593):** SQR-583-37. Change the sweep row `tests/e2e-sweep/screens-table.ts:72` to a link. I also noticed `min-h-11` in `customer-phone-editor.tsx:47` (14.01 code, not in this delta). Under `--spacing-*: initial` this probably draws nothing (#395, the same reason as `--chip-h`). Please check it there.
- **solution-architect:** SQR-583-36, after G8. Also state whether the Nightly `CI feedback time` job counts under 10.5's "every other check" while §9 (4) is in force (SQR-583-37).
- **orchestrator:** record SQR-583-36 as a `follow-up` issue linked to PR #1106.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-4.md`
- Jira / GitHub updates: none (as briefed, the orchestrator relays). Read only: `gh run view 49381459749` (jobs and the saved full log), `gh pr checks 1106`, `gh run view 49381459560 / 49366785861 / 49325724275 --log-failed`, `gh run list --workflow Nightly`. `git fetch origin` in the main checkout, to read test strategy 0.50
- Open questions: none new. The ux-expert's word on SQR-583-34
- Risks raised: none new. SQR-583-36 is a process follow-up
- Recommended next agent: developer, for SQR-583-31, 32, 33 and 35 (and 34 after the ux-expert), then delta review 5 on that batch. Separately, the 14.01 developer for the sweep row (SQR-583-37)
- Verdict: **APPROVE WITH COMMENTS**. Open: Blocker 0, Critical 0, Major 0, Minor 5 (SQR-583-31, 32, 33, 34, 35), Info 2 (SQR-583-36, 37). Closed in this delta: SQR-583-24 (the architect's part), 25, 26, 27 (a) to (e), 28, 29 (a) to (c) and 30
