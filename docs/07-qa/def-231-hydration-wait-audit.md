# DEF-231 audit: every E2E test that sets a stored tree width and then measures SCR-05, SCR-06 or SCR-07 (the hydration wait, the width assertion, the rows-found assertion)

| Field | Value |
|---|---|
| Date / author | 2026-12-19, qa-engineer, on the coordinator's ruling 4 (2026-12-19), task 2 |
| Head read | N-prime `cc89d87b897cfa78baed8f049d9aa19ebb89f38d` (`origin/master`). Records worktree branch `docs/AQP-1-records-u`. All `file:line` below are at `cc89d87b` (read with `git show cc89d87b:<path>`) |
| Method | Read only. `git grep` over `tests/` and `src/` for the storage key and its helpers, then a read of every hit; the job logs of the five E2E shards of N-prime push run 50266603012 (jobs 155038122790, 155038122450, 155038122236, 155038122256, 155038122451), each streamed into a new scratch folder, colour codes stripped, treated as untrusted. **Nothing was built, run or re-run; no browser of any kind. No test was changed.** No `.env*` file was opened. |
| Result | **One test is vacuous as to the stored width: `estimate-tree-deep-rows.spec.ts:533` (the SCR-06 baseline). It is DEF-231** ([AQP-658](https://sankumar76.atlassian.net/browse/AQP-658) / [#1151](https://github.com/sankumar76/Accucut-Quotation/issues/1151)). **No other test is vacuous, and no sibling defect is needed.** Four weaker points (N-1 to N-4) are listed in section 6 (recommendations; none can pass without the page being hydrated). |

## 1. What a "good" wait is (the baseline)

The stored width is applied after hydration: `useTreeWidth` reads the person's number with `useSyncExternalStore` whose **server snapshot is `null`** (so the server's first paint is the 320 px default), and writes `--tree-w` on the workspace in a layout effect (`src/components/features/estimate-workspace/use-tree-width.ts:56`, `:74-76`). SCR-05 uses it in `estimate-workspace.tsx:109`, SCR-06 in `review-tree-column.tsx:19`; SCR-07 does not use it (its tree is the CSS default, 320 px). The spec's own comment names the gap: "the server's first paint at 320 px and the island" (`estimate-review-tree-area.spec.ts:236`). A read taken before hydration therefore sees 320 px whatever was stored.

The three gates the coordinator named, and what each proves:

| Gate | Where | What it proves |
|---|---|---|
| SCR-05 `waitForForm(page, 'MAIN_ASSEMBLY')` | `support/part-form.ts:96-102` | The part form is visible and its Description and materials controls are **enabled**: that happens only after the client has hydrated and fetched. The width hook sits in the parent workspace, so it has run. Indirect. |
| SCR-06 `leadView.open` | `estimate-tree-width-touch.spec.ts:70-77` | `[data-review-tree-reserve]` count 0 (the island's toolbar code has replaced the server's placeholders), `columnReady`, and **the resize handle visible**. The handle is drawn only once mounted (`useMounted`, `use-tree-width.ts:19`) and is in the same commit as the stored width. Direct enough. |
| `[data-review-tree-reserve]` wait | `estimate-review-tree-area.spec.ts:41-44` (`islandUp`), the look cases at `estimate-tree-deep-rows.spec.ts:221-222` | The island is up. (The reserve is drawn only when the Lead can edit; for the Lead of these specs it is, so the wait is real. The handle wait is the sure gate.) |

A test is **vacuous as to the stored width** when it can pass with the layout of the server's first paint (320 px): no gate, no assertion of the width, and expectations that the 320 px layout meets. A test that cannot discriminate only at the one iteration whose stored width equals the default (320) is not vacuous: that iteration is the default by construction.

## 2. Search and scope

Searched `tests/e2e/**` and `tests/support/**` at `cc89d87b` for `localStorage`, `storageKey`, `store(`, `stored(`, `loadWith`, `openAtWidth`, `addInitScript`, `aqp.ui.`, `setItem`, `treeWidth`, `--tree-w`. The key `aqp.ui.treeWidth.<person>` is written in four spec files only (via `support/tree-width.ts:20-22`); the product's single definition is `src/lib/ui/tree-width.ts:47`. There is no other E2E folder (`e2e/` at the root does not exist) and no script that sets it. The tests that **read** the width after a gesture (arrow keys, drag, the Tree width menu) and then reload are included (section 4, R-1), since they share the failure mode.

## 3. The verdict table (every test that stores a width, set directly)

"After goto" is what the test waits for between `page.goto` or `reload` and its first measurement. "Width asserted" means an assertion or a print that shows the applied width. "Rows > 0" means the rows read are asserted to exist (a count, `rowOf`, which throws when a row is missing, or a `toHaveCount`). "Vacuous?" is as defined in section 1. CI is N-prime push run 50266603012 (all passed on attempt 1; the shard 5 log has no `retry #` line).

| # | Test (file:line, project) | Screen | Stores at | After goto | Width asserted? | Rows > 0? | Prints? | Vacuous? |
|---|---|---|---|---|---|---|---|---|
| D-1 | `estimate-tree-deep-rows.spec.ts:342` (A5.26, 13 widths 248 to 400), [desktop] | SCR-05 | `:337` via `openAtWidth` (`:334-340`) | `waitForForm('MAIN_ASSEMBLY')` (`:339`), then `showEngineerTree`: rows `toHaveCount(11)` | Not by an assertion on the width; every expectation is width-specific (wrap rule below 300 / 265 px, link height by lines, line limits by width); CI prints show the columns track the width | Yes: count 11; `face === undefined` is a failure | Yes, `[A5.26] SCR-05 <w> px <row>: ...` | **No.** Only the 320 iteration equals the default |
| D-2 | `:394` (A5.26 (b), level 5 row, 248 to 320), [desktop] | SCR-05 | `:337` via `openAtWidth` | `waitForForm`, `showTree`, `toHaveCount(12)` | Width-specific heights (100 / 80 / 58 px) and the print of the column | Yes: 12 | Yes, `[A5.26] SCR-05 level 5 <w> px ...`: name column 52 / 60 / 68 / 84 / 96 px at 248 / 256 / 264 / 280 / 292 | **No** |
| D-3 | `:463` (A5.26 triangle, A5.27, 248 to 400), [desktop] | SCR-05 | `:337` via `openAtWidth` | `waitForForm`, then `waitUntilHydrated('#calculate-button','onClick')` (a second, stronger hydration gate), a press, `toHaveCount(14)` | Per-width table of box, column, lines and link height (`TRIANGLE_ROWS`), asserted +/-2 | Yes: 14, the link "Missing inputs" visible | Yes, `[A5.27] SCR-05 triangle <w> px ...` (21 lines): column 28 / 36 / 44 px at 248 / 256 / 264 | **No** |
| **D-4** | **`:533` (A5.26 baseline), [desktop]** | **SCR-06** | **`:545` (own code, `:543-545`)** | **`columnReady` (`:547`) which waits for nothing at 1024 px; `showReviewTree` (`:548`): the tree visible. No island wait, no handle wait** | **No** | **No: a `for` over the filtered rows (`:549-554`) passes with zero iterations** | **No** (`[A5.26] SCR-06` occurs 0 times in the 5 logs) | **YES. Its terms (56 +/-2 px, at most 2 / 5 lines, scroll 0) hold at 320 px. This is DEF-231.** |
| T-1 | `estimate-tree-width-touch.spec.ts:206` (E-1 to E-5, E-7, A5.13, finger), [desktop] | SCR-05 | `:90` via `loadWith` (`:86-91`), many calls | `view.open` (`:55-68` for SCR-05, `:70-77` for SCR-06): `waitForForm` and **handle visible** | **Yes**: `expectHandle` / `expectWidth` (aria-valuenow and the column's width) after each load in `touchFloor`; the A5.13 part reads name widths 63.0 / 44.0 px (width-specific) | Yes: `showEngineerTree` count 11; `rowOf` throws | Yes: `[E-7] SCR-05 ...: tree 300.0 px` | **No** |
| T-2 | `:229` (E-1 to E-5, E-7, A5.13, C4, finger), [desktop] | SCR-06 | `:90` via `loadWith` | `leadView.open` (`:70-77`): reserve 0, `columnReady`, **handle visible** | **Yes** as T-1; the C4 part asserts `open.selected`, 63.0 / 44.0 px, and the figures' hang | Yes: `rowOf` throws; `open.selected` | Yes: `[E-7] SCR-06 ...: tree 300.0 px` | **No** |
| T-3 | `:265` (E-6, DEF-227 (b), mouse), [desktop] | SCR-05 and SCR-06 | `:90` | `view.open` as above (handle visible) | **Yes** in the first part (`expectHandle` at stored 240 / 247 / 248 / 249 and none; Home, Left, Narrow with `expectWidth`). **Not in `expectRoomForTheMouse` (`:355-364`)**: two loads (stored 248 and 256) with no width assertion; see N-1 | Not asserted in `expectRoomForTheMouse` (`sidewaysScroll` and `expectTreeIntact` need the tree to exist) | Yes: `[DEF-227] SCR-06 ... (client 198, scroll 202)` at 248 and `(client 206 ...)` at 256 | **No** (hydration gated; weak, see N-1) |
| T-4 | `:309` (DEF-227 (a), A5.21, mouse), [desktop] | SCR-06 | `:90` via `loadWith(lead, value)` at `:320` | `leadView.open` (handle visible) | Not by `expectWidth`; the case asserts width-specific lines (count at level 3 is 2 lines below 250 px, at level 4 below 285 px) and room (`value - 238`, `value - 203`); CI print: client 198 and 206 | Yes: `rowOf` throws; `row.count` and `row.figure` not null | Yes: `[DEF-227] SCR-06 with a mouse at <w> px: ...` | **No** (at 290 px the line terms equal the default's; the 248, 256 and 280 loads discriminate); see N-2 |
| W-1 | `estimate-tree-width.spec.ts:104` (AC-11, AC-15: 400 stored, phone and tablet), [tablet] [mobile] | SCR-05 | `:108` | `reload` (`:109`), `waitForForm` (`:110`), `showTree` | Negative by design: separator count 0, no Tree width button, the stored 400 is **kept** (`stored(...)` equals `'400'`), the panel is the container's width (tablet) or the drawer 288 px (phone) | `showTree` waits for the tree | n/a | **No.** The stored number is ignored below 1024 px, so "not applied" is the expected result; the absence checks run after `waitForForm`. The positive control is W-2 |
| W-2 | `:411` (AC-8: 400 stored, another person's key 280), [desktop] | SCR-05 | `:417-418` | `reload`, `waitForForm`, handle visible (`:421`) | **Yes**: `expectWidth(page, MAXIMUM)` (`:422`) | The handle exists | n/a (no print needed) | **No** |
| W-3 | `:425` (AC-8: stored `abc` gives 320, no message), [desktop] | SCR-05 | `:428` | `reload`, `waitForForm`, handle visible | `expectWidth(page, DEFAULT_WIDTH)` (`:432`), no text alerts | The handle exists | n/a | **No in the F-2 sense, but see N-3:** it expects the default, so "bad value ignored" and "value never read" look the same here; the gate and W-2 (the same file, the same key, 400) make the second reading unlikely |
| W-4 | `:498` (DEF-085, DL-391: controls' code held, 400 stored), [desktop] | SCR-05 | `:504` | `reload`, `waitForForm` | **Yes**: `columnWidth(page)` equals `MAXIMUM` (`:513`), one read, not polled | The slot and the form exist | n/a | **No** (400 is not the default; the case says the eager part applies it) |
| W-5 | `:520` (DEF-085: the controls appear in place), [desktop] | SCR-05 | `:526` | `reload`, `waitForForm`, release, handle and button visible | **Yes**: `expectWidth(page, MAXIMUM)` (`:537`) | n/a | n/a | **No** |
| W-6 | `:545` (DEF-085: code refused, width is the stored one), [desktop] | SCR-05 | `:550` | `reload`, `waitForForm`, the 503 seen | **Yes**: `columnWidth(page)` equals `MAXIMUM` (`:558`), one read | n/a | n/a | **No** |

## 4. Tests that reach a stored width by a gesture and then reload (the same risk, no direct `store`)

| # | Test | After the reload | Width asserted? | Vacuous? |
|---|---|---|---|---|
| R-1 | `estimate-review-tree-area.spec.ts:192` (LT-6, SCR-06 card, 320 / resize / reset / stored 256 and back), [desktop] | `reload` (`:237`), `islandUp` (`:238`: reserve 0 and `columnReady`), `expectWidth(page, 256)` (`:239`), `layout` | **Yes**; the width is not the default | **No.** CI: ✓ 534 [desktop] (10.2 s), job 155038122256 |
| R-2 | `estimate-tree-width.spec.ts:340` (AC-7, AC-13, AC-6: a choice that does not fit, a stored 400 on a narrow workspace) and `:249`, `:436`, `:457` (the width reached by keys, the menu or a drag), [desktop] | each `expectWidth(...)` after the gesture or the reload (`:364`, `:384`, `:405`, `:282`, `:305`, `:447`, `:476`) | **Yes**, many, non-default | **No** |

## 5. Tests that measure SCR-05, SCR-06 or SCR-07 and do **not** store a width (out of the ruling's scope; listed so the audit is complete)

| Test | Width | Gate | Note |
|---|---|---|---|
| `estimate-tree-deep-rows.spec.ts:251, :255, :259, :269` (the four look cases: A at 360 and 320 px, M, U), SCR-05, SCR-06, SCR-07 | the default 320 px (the first paint's value too) | SCR-05 `openedByTheEngineer` (`waitForForm`) and `showEngineerTree` (11 rows); SCR-06 reserve 0 (`:221`), `columnReady`, `showReviewTree`; SCR-07 `showCostTree` (11 rows) | A pre-hydration read would equal the post-hydration one for the width; they do not need a width wait. They are width-blind by design, not vacuous |
| `estimate-layout.spec.ts:114`, `:141` (tree 320 px) | the default | none about the width | Expects the default; cannot discriminate between "applied" and "first paint". By design: it checks the default layout |
| `cost-details.spec.ts:246`, `:269` (tree box equals `--tree-w`, equals 320, SCR-07 at 1024 px and wider) | the CSS default (SCR-07 does not use `useTreeWidth`) | `showCostTree`-style waits | Not a stored-width test |

## 6. Weaker points (recommendations; each is **not vacuous**, since the gate is the hydrated form or handle)

- **N-1 (T-3, `expectRoomForTheMouse`, `estimate-tree-width-touch.spec.ts:355-364`).** The loads at stored 248 and 256 assert no width; the terms (no sideways scroll, boxes intact) are met by a wider tree too. The print for SCR-06 (client 198 and 206) shows the width was applied in this run; for SCR-05 the print shows `text boxes 0` only. *Recommendation:* `expectWidth(page, Number(value))` after each `loadWith` there. It is a one-line addition and does not change a ruling number.
- **N-2 (T-4, DEF-227 (a), `:309`).** No `expectWidth`; the width-specific line counts and `room` terms carry it at 248, 256 and 280. At 290 px the line terms equal the default's (one line each), so that iteration rests on the strict figure terms alone. *Recommendation:* the same `expectWidth` after `loadWith`.
- **N-3 (W-3, `estimate-tree-width.spec.ts:425`).** Expects the default after a bad stored value, so it cannot tell "ignored" from "not read". Covered by the unit tests of the parser (`tests/unit/tree-width.test.ts`, named in the case's own title) and by test W-2 in the same file. No action.
- **N-4 (the `loadWith` helper, `estimate-tree-width-touch.spec.ts:86-91`).** It returns once the handle is visible but asserts nothing about the width, so each caller must; two of them (N-1, N-2) do not. *Recommendation:* let `loadWith` take the width the handle must show, or assert `aria-valuenow` equals the shown value inside it (the clamps make the shown value differ from the stored one at 240 to 247 and under 300 with a finger, so the caller passes the expected one). Not needed if N-1 and N-2 are done.

## 7. The vacuous tests (the list the coordinator asked for)

| # | Test | Why | Goes into |
|---|---|---|---|
| 1 | `tests/e2e/estimate-tree-deep-rows.spec.ts:533-559` (A5.26 baseline, SCR-06, [desktop]) | No island or handle wait after `goto` (`:546-548`); no width assertion; no rows-found assertion (the loop at `:549-554` can run zero times); no print. Its terms hold at the 320 px default | **DEF-231** (AQP-658 / #1151) |

**No sibling defect.** The historical print-only case of `ec9fb15b` (`names and icon (print only): SCR-06`, run 50195800493) had the same wait pattern, but it is no longer in the tree at `cc89d87b` (replaced by #1146's four A5.26 cases); its `[B name] SCR-06` prints (56.0 px at 248 to 320 px) are the source of DL-829 (5), and DEF-231 says they are not a reading at the stored width.

## 8. What CI shows, and what it does not

- **The Lead's tree does apply the stored width when a case waits for it:** `[E-7] SCR-06 at 1024 px: ... tree 300.0 px` and `at 1366 px: ... tree 300.0 px`; `[DEF-227] SCR-06 with a mouse at 248 px: ... (client 198, scroll 202)`, `at 256 px (client 206, scroll 210)` (client = tree width less 50 px), and `[]` at 280 and 290 px (job 155038122451, lines 1236-1253).
- **The Engineer's tree applies it too:** the name columns of the SCR-05 prints track the width (section 3, D-1 to D-3).
- **Nothing in CI shows the SCR-06 level 4 name column at a stored width** (D-4 prints nothing; the `ec9fb15b` prints used the same wait pattern). F-2 stays open for the fixed case to settle.
- The D-4 case ran 36.5 s in [desktop] on attempt 1 (job 155038122451, line 1194). Its [tablet] and [mobile] copies skip (`OWN_WIDTH`).

## 9. Limits

Read only: nothing was run. That the handle being visible implies the stored width is applied rests on reading `use-tree-width.ts` (both `useMounted` and the stored width come from `useSyncExternalStore` snapshots that change after hydration, and `--tree-w` is written in a layout effect of that commit); CI's `tree 300.0` and `client 198 / 206` prints agree with it, but QA has not watched a hydration. Line numbers in the earlier `nprime-evidence-qa.md` section 1 for the baseline case (`store` `:547`, `goto` `:548`, `columnReady` `:549`, `readRows` `:550`) are three lines high; the true lines at `cc89d87b` are `:545`, `:546`, `:547`, `:548` (corrected there too).

## Issues for other roles

- **developer** (the coming F-2 fix PR): fix D-4 as in DEF-231; optionally add the N-1 and N-2 width assertions (section 6).
- **ux-expert / master:** F-2 and DL-829 (5) are open until the fixed D-4 prints the SCR-06 level 4 name column at 248 to 320 px.
