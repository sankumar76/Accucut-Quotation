# Tree width: minimum 300 px on touch from 1024 px, implementation route (2026-12-17)

| Item | Value |
|---|---|
| Decision implemented | The delivery lead's F-1, 2026-12-17, "Min 300 px on touch" (DL-819; UX ruling `docs/03-ux/rulings/scr06-tree-look-2026-12-16.md`, A5.12 to A5.16) |
| UX requirement it must meet | A5.16: on touch from 1024 px no control shows or announces a number below 300. `aria-valuemin`, `aria-valuenow` and `aria-valuetext` follow the floor. Home sets 300 and Left stops at 300. Narrow keeps its name and is 300 on touch, 256 with a mouse. A stored 240 to 299 is shown as 300 and not rewritten. Touch is `(width >= 1024px) and (not (pointer: fine))`, the test of the 12 px mix. The ceiling wins over the floor. |
| Screens | SCR-05 (Engineer, `estimate-workspace.tsx`) and SCR-06 (Lead and Admin, `review-tree-column.tsx`), both on `/estimates/[code]`. SCR-07 has no `useTreeWidth` and stays at the fixed 320 px, so the floor does not reach it (A5.13). |
| Budget | RISK-060: `/estimates/[code]` first-load JS at most 197,000 B gzip. Now 196,963 B (37 B of room, about ±30 B of build noise). |
| Source read | `origin/master` 41aa1e20. Nothing was built or measured: every byte figure below is an **estimate**. |
| Author | solution-architect |

## 1. What the code does today (origin/master)

| File | First load of `/estimates/[code]`? | Role |
|---|---|---|
| `src/lib/ui/tree-width.ts` | **Yes** (imported by `use-tree-width.ts`) | `TREE_WIDTH_MIN = 240`, `treeWidthCeiling`, `clampTreeWidth`, `parseStoredTreeWidth` (accepts 240 to 400), storage |
| `src/components/features/estimate-workspace/use-tree-width.ts` | **Yes** (imported statically by `estimate-workspace.tsx`) | Reads the stored width, clamps it, writes `--tree-w` **inline** on the workspace element (Engineer) or on `[data-review-columns]` (review). Holds `width` and `ceiling`. |
| `src/components/features/estimate-workspace/tree-resize-handle.tsx` | **No.** It is a bare `import()` in `tree-resize-slots.tsx`, fetched once the form has shown (DEF-085, ADR-016). | `aria-valuemin={TREE_WIDTH_MIN}`, `aria-valuenow={width}`, keys, drag |
| `src/components/features/estimate-workspace/tree-width-menu.tsx` | **No** (same bare `import()`) | Narrow 256, Standard 320, Wide 400 |
| `src/lib/ui/tree-width-gestures.ts` | **No.** Its only importers are the handle and the menu (`tree-width-texts.ts` imports a type only). | Home = `TREE_WIDTH_MIN`, arrows, drag clamp, presets, `presetOfWidth` |

The CSS readers of `--tree-w` all have an existing stable hook:

| Reader | Where | Existing selector |
|---|---|---|
| Review grid track: `min-[1024px]:grid-cols-[var(--tree-w)_minmax(0,1fr)]` | `TREE_COLUMN_LAYOUT`, `estimate-review.tsx` | `[data-review-columns]` |
| Engineer column: `lg:w-(--tree-w) lg:shrink-0` (with `min-w-0`) | `TreeColumn` default `desktopClassName` | `#parts-tree-column` (`TREE_COLUMN_ID`) |
| Drawing region cap: `lg:max-w-[calc(100%_-_var(--tree-w)_-_14.5rem_-_2*var(--s-4))]` | `estimate-workspace.tsx` `DRAWING_REGION` | `[data-drawing-region]` |

**No pointer hook ships in the client bundle today.** `useViewport` (`src/components/shared/use-viewport.ts`) reads width only. The other `matchMedia` callers (`phone-stages.tsx`, `part-fields.tsx`, `use-close-drawer-on-desktop.ts`) are one-off width queries. `fine-wide`, `compact-fine` and `pointer-coarse:` exist only as CSS variants. So the "reuse an existing hook for about 0 B" route of the brief does not exist. Any JS pointer read is new code, and whether it costs first-load bytes depends only on **which chunk it goes in**.

Stage 11b (`scripts/lib/js-budget.ts`) counts only the scripts named in the page's HTML (`<script src>`, and `preload` or `modulepreload` with `as="script"`). A chunk reached by a bare `import()` after hydration is not counted.

## 2. Options

### (i) Pointer-aware minimum in JS, in the first-load clamp

A `matchMedia` subscription (`useSyncExternalStore`) in `use-tree-width.ts`, with a `min` passed through `clampTreeWidth` and `treeWidthCeiling`. The handle and the menu read the minimum from `TreeWidth`.

| Question | Answer |
|---|---|
| `aria-valuemin`, Home, Narrow | All consistent: 300 on touch, 240 with a mouse. Narrow 256 becomes 300 on touch. |
| Stored 240 on touch | Clamped to 300 in JS, and `--tree-w` is written as 300. The stored number is unchanged, because the clamp never stores. |
| Reuse | Nothing to reuse (section 1). Extending `useViewport` with a pointer value would touch every caller and is also first load. |
| JS delta | **About +90 to +130 B gzip, all on `/estimates/[code]` first load.** That covers the subscription, the query string, a second constant and the `min` threaded through the two first-load functions. It agrees with the ux-expert's figure of about 100 B. |
| Fits 37 B? | **No.** It needs about 60 to 100 B of recovery, and the only known one (moving the icons out of `system-page.tsx`) is on HOLD. |

### (ii) CSS floor only (A5.14 alternative)

The floor goes on the three readers in `globals.css`. No JS change.

| Question | Answer |
|---|---|
| `aria-valuemin`, Home, Narrow | **Inconsistent.** `aria-valuemin` says 240 and `aria-valuenow` says the stored 240 while 300 is shown. Home and Narrow (256) ask for widths under 300, so on touch they seem to do nothing. **Fails A5.16.** |
| Stored 240 on touch | Shown as 300 and not rewritten. This part is right. |
| JS delta | 0 B |

### (iii) Hybrid: CSS floor for the shown width, pointer logic only in the lazy controls (RECOMMENDED)

The insight is that every place that **shows or announces** a number (the handle's ARIA, Home, the arrows, the drag and the menu) is already in lazy chunks. The first-load code only has to put the right width on screen, and CSS can do that with selectors that already exist. So the pointer read goes into the lazy chunk, and nothing on the first-load path changes.

**Part A: CSS, in `src/app/globals.css` (0 B of JS).** Put it inside the same look-M media block the A5 change adds, `@media (width >= 1024px) and (not (pointer: fine))`, so "touch" is one test for the mix and the floor:

```css
/* F-1 (DL-819): on touch from 1024 px the tree is at least 300 px, unless the workspace has no room for 300 + 16 + 232 (the ceiling wins, A5.16 (3)). */
[data-review-columns] { grid-template-columns: max(min(300px, 100% - 248px), var(--tree-w)) minmax(0, 1fr); }
#parts-tree-column { min-width: min(300px, 100% - 248px); }
[data-drawing-region] { max-width: calc(100% - max(min(300px, 100% - 248px), var(--tree-w)) - 14.5rem - 2 * var(--s-4)); }
```

- `248px` is `TREE_FORM_GAP + FORM_MIN_WIDTH` (16 + 232), the same sum `treeWidthCeiling` uses. `100%` is the workspace's content box in both places: the review grid for the track, and the Engineer's flex container for the column's `min-width`. That box is the one `ResizeObserver` measures. So `min(300px, 100% - 248px)` is the CSS form of the JS floor below, and the ceiling wins in both.
- In the review, `#parts-tree-column` is a grid item, so its `100%` is the already-floored track. The `min-width` is then smaller than the track and does nothing there. No scoping is needed.
- The rules must beat the Tailwind utilities (`min-w-0`, `grid-cols-[...]`), which sit in `@layer utilities`. Write them **unlayered**, like the existing `@media (min-width: 1024px) and (pointer: fine) { :root { ... } }` block, never in `@layer base`. The E2E box measurements in section 3 prove it.
- The handle's hit area is `left-full` of `#parts-tree-column`, so it follows the floored edge.
- Below 1024 px, and with a fine pointer, nothing matches, so mouse layouts are byte-for-byte unchanged.

**Part B: JS, only in modules reached by the bare `import()` (0 B first load).**

1. `src/lib/ui/tree-width-gestures.ts` (lazy-only, pure):
   - Add `TREE_WIDTH_MIN_TOUCH = 300`.
   - Add `TREE_WIDTH_TOUCH_QUERY = '(width >= 1024px) and (not (pointer: fine))'`.
   - Add `treeWidthFloor(touch, workspaceWidth)`, which returns `touch ? Math.min(TREE_WIDTH_MIN_TOUCH, treeWidthCeiling(workspaceWidth)) : TREE_WIDTH_MIN`.
   - Add `shownTreeWidth(width, floor)`, which returns `Math.max(width, floor)`.
   - Give `treeWidthForKey`, `dragMove`, `presetFits` and `presetOfWidth` a trailing `floor = TREE_WIDTH_MIN` parameter. Arrows and drag become `Math.max(floor, clampTreeWidth(...))`, Home returns `floor`, and a preset's width is `Math.max(preset.width, floor)`. With the default, every mouse call and every existing test is unchanged.
2. A new lazy-only file, `src/components/features/estimate-workspace/use-tree-width-floor.ts` (`'use client'`). It exposes `useTreeWidthFloor(workspaceWidth)`, built on `useSyncExternalStore` over `matchMedia(TREE_WIDTH_TOUCH_QUERY)` with a `change` listener, and returns `treeWidthFloor(...)`. The server snapshot is "not touch", which is never used because the handle and menu render only after mount. Only the handle and the menu import it. They share it the same way they share `tree-width-gestures.ts`, so the bundler should place it in the same async chunk and create no new chunk.
3. `tree-resize-handle.tsx`:
   - Set `floor = useTreeWidthFloor(workspaceWidth)` and `shown = shownTreeWidth(width, floor)`.
   - The ARIA becomes `aria-valuemin={floor}`, `aria-valuenow={shown}`, `aria-valuetext={treeWidthValueText(shown)}` and `aria-valuemax={ceiling}` (always at least the floor, by construction). `data-preset` becomes `presetOfWidth(shown, floor)?.id`.
   - The drag starts from `shown`, and `dragMove` receives `floor`.
   - Keys call `treeWidthForKey(shown, event, workspaceWidth, floor)`.
   - **No store when only the floor moved:** `if (!outcome.reset && outcome.width === shown && shown !== width) return;`. Then Home or Left at the touch floor with a stored 240 rewrites nothing (A5.16 (1)). `shown !== width` is only ever true on touch, so mouse behaviour is unchanged.
   - In `cancelDrag` and the no-store branch of `onPointerUp`, call `preview(width)` (the hook's own value) instead of `preview(back.width)`, and keep `showValue(shown)`. Otherwise an inline 300 could stay on the element after the device switches back to a mouse. For a mouse, `back.width === width`, so nothing changes.
4. `tree-width-menu.tsx`:
   - Use the same `floor` and `shown`.
   - The label becomes `treeWidthChoiceLabel(id, Math.max(preset.width, floor))`, so "Narrow (300 px)" on touch.
   - `choose` commits `Math.max(floor, clampTreeWidth(preset.width, workspaceWidth))` and announces that true number ("Parts tree width: narrow, 300 pixels.").
   - The radio value becomes `presetOfWidth(shown, floor)`, and `presetFits` receives `floor`.
   - An explicit choice stores, as today, so Narrow on touch stores 300.
5. **Unchanged:** `tree-width.ts` (`TREE_WIDTH_MIN` stays 240, and `parseStoredTreeWidth` still accepts 240 to 400), `use-tree-width.ts`, `tree-column.tsx`, `tree-column-panel.ts`, `estimate-workspace.tsx`, `estimate-review.tsx` and `review-tree-column.tsx`. No texts change (A5.16 (4)).

| Question | Answer |
|---|---|
| `aria-valuemin`, Home, Narrow | Consistent with A5.16. On touch they give 300, 300 and 300 (named Narrow). With a mouse they give 240, 240 and 256. A pointer change mid-session updates both CSS and JS, because both read the same query. |
| Stored 240 on touch | The CSS floor shows 300 from the first frame the hook writes `--tree-w`. The handle and the menu (once loaded) say 300. Storage keeps 240, and a mouse shows 240 again. |
| JS delta, first load | **About 0 B, by construction**, because no first-load module changes. The only possible first-load effect is the webpack runtime's async-chunk hash map: the lazy chunk's content hash changes but keeps its length, so about 0 to 2 B. If the bundler did split the new hook into a chunk of its own, add one map entry, about 15 to 25 B. That would still be within the 37 B room, and the developer should check that the chunk count is unchanged. |
| JS delta, lazy | About 250 to 350 B gzip in the handle and menu chunk. It is not counted by Stage 11b, and it loads after the form has shown (DEF-085 order kept). |
| Gap before the controls load | Between first paint and the arrival of the lazy controls, the handle is not drawn at all (DEF-085 by design). So no wrong number is shown or announced at any time. |

### Ceiling against floor at real widths (A5.16 (3))

From 1024 px, the app shell gives the main region `1024 - 248` (menu) `- 2 x 32` (`lg:p-s-6`) = about 712 px, or about 697 px with a classic 15 px scrollbar. The ceiling is then `min(400, 712 - 248)` = 400, or 449 before the 400 cap. The floor needs a workspace of at least 548 px. So **no window from 1024 px reaches the case where the ceiling wins**, with a margin of about 150 px. This is arithmetic, not a measurement. The `min(300px, 100% - 248px)` and `Math.min(300, ceiling)` guards keep the rule true anyway, and the developer confirms it with the E2E measurement in section 3 and states it in the PR, as A5.16 (3) asks.

## 3. Tests the developer must write (test-first)

**Unit (Vitest), `tests/unit/tree-width-gestures.test.ts` and new files where noted**

| ID | Test |
|---|---|
| U-1 | `treeWidthFloor(true, null)` = 300. `treeWidthFloor(true, 1000)` = 300. `treeWidthFloor(false, any)` = 240. `treeWidthFloor(true, 500)` = 252 (ceiling 252 wins). `treeWidthFloor(true, 400)` = 240 (ceiling floor). |
| U-2 | `shownTreeWidth`: touch floor 300 with 299 gives 300, 300 gives 300, 301 gives 301, 240 gives 300, 400 gives 400. Mouse floor 240 with 239 gives 240 (through `clampTreeWidth`), 240 gives 240, 241 gives 241. |
| U-3 | `treeWidthForKey` with floor 300: Home gives 300. Left from 316 gives 300, from 300 gives 300, from 310 gives 300. Shift+Left from 340 gives 300. Right, End and Enter are as before (Enter 320 with reset). With the default floor every existing case still passes unchanged (Home 240). |
| U-4 | `dragMove` with floor 300 stops at 300 when dragged far left. With the default it stops at 240. `dragCancel` returns the start width. |
| U-5 | Presets: with floor 300, Narrow is 300, Standard 320 and Wide 400. `presetOfWidth(300, 300)` is narrow, `presetOfWidth(256, 300)` is null, `presetOfWidth(256)` is narrow, and `presetFits(narrow, ws, 300)` uses 300. |
| U-6 | New `tests/unit/tree-width-touch-floor.test.ts`. `globals.css` contains `TREE_WIDTH_TOUCH_QUERY` verbatim and the three floor rules with `300px` and `248px`. `300 === TREE_WIDTH_MIN_TOUCH` and `248 === TREE_FORM_GAP + FORM_MIN_WIDTH`, which ties CSS to JS in the way `compact-layout.test.ts` already reads the CSS. |
| U-7 | Lazy-only guard, extending `tests/unit/tree-controls-ready.test.ts` or alongside it: no first-load module (`use-tree-width.ts`, `tree-width.ts`, `tree-column.tsx`, `tree-resize-slots.tsx`, `estimate-workspace.tsx`, `review-tree-column.tsx`) imports `use-tree-width-floor` or `tree-width-gestures` other than as `import type`. |
| U-8 | `tests/unit/tree-resize-handle.test.ts`, with `matchMedia` stubbed per pointer. Touch with `width` 240 renders `aria-valuemin` 300, `aria-valuenow` 300 and valuetext "Parts tree 300 pixels wide". Mouse with 240 renders 240, 240 and 240. Touch with Home, and with Left at a stored 240, calls **no** `commit`. Touch with Home at 350 commits 300. Mouse with Left at 240 commits 240, as today (unchanged). A `matchMedia` `change` event re-renders `aria-valuemin`. |
| U-9 | Menu, with `matchMedia` stubbed. Touch shows "Narrow (300 px)", choosing it commits 300 and announces "Parts tree width: narrow, 300 pixels.", and the radio shows Narrow checked when the shown width is 300 (stored 240). Mouse shows "Narrow (256 px)", commits 256, and the announcement says 256. |

**E2E (Playwright, run in CI, not locally).** Use the existing touch pattern `test.use({ hasTouch: true, viewport: ... })` from `compact-layout.spec.ts`, and `tests/e2e/support/tree-width.ts` (add `TOUCH_MINIMUM = 300`). Run every touch case on **SCR-05** (Engineer workspace) and **SCR-06** (Lead review, an editable Draft) at **1024 x 768** and **1366 x 768**.

| ID | Test (touch context unless stated) |
|---|---|
| E-1 | Stored 299 shows a `#parts-tree-column` width of 300 ±1. Stored 300 shows 300. Stored 301 shows 301. **Stored 240 shows 300**, and localStorage still reads "240" afterwards. |
| E-2 | Handle: `aria-valuemin` = 300 and `aria-valuenow` = 300 with stored 240, and `aria-valuetext` says "300 pixels". `aria-valuemax` = 400 at both widths. |
| E-3 | Home with stored 320 gives a width of 300 and stores "300". Home with stored 240 leaves the width at 300 and storage at "240". Left at 300 leaves the width at 300, with no announcement in the live region. |
| E-4 | Drag far left stops at 300 ±1. Escape during a drag goes back to the start width. |
| E-5 | "Tree width" lists Narrow as "Narrow (300 px)". Choosing it gives a width of 300 and stores "300", the live region says "Parts tree width: narrow, 300 pixels.", and Narrow is checked when the stored width is 240. |
| E-6 | Mouse context (default projects, `hasTouch` off) at 1024 and 1366: stored 239 is ignored and shows the default 320 (an existing parse rule; 239 is outside 240 to 400). Stored 240 shows 240, stored 241 shows 241, `aria-valuemin` is 240, Home gives 240, and Narrow is "Narrow (256 px)". **All existing tree-width specs pass unchanged.** |
| E-7 | Floor against ceiling: on touch at 1024 x 768 and 1366 x 768, measure the workspace content width. Assert width − 248 ≥ 300, so the floor never meets the ceiling. Assert the form area (`[data-form-area]` for SCR-05, the inputs column for SCR-06) is at least 232 px with the tree at 300. Record the measured workspace widths in the PR (A5.16 (3)). |
| E-8 | Below 1024 px (tablet 768, touch) nothing changes: no handle, and the panel or drawer is as today. |

Note on E-6: the ux-expert's A5.15 row "Mouse 239 → 240" reads 239 as a **requested** width (drag or keys), which the existing `clampTreeWidth` raises to 240 (U-2 covers it). A **stored** 239 is rejected by `parseStoredTreeWidth` and gives 320, as today. Both are existing behaviour and stay unchanged.

## 4. Byte recovery

**None needed for this route.** The estimated first-load delta is about 0 B, because no first-load module changes. The only exposure is CI's normal ±30 B noise on a reading that is already 37 B under the ceiling.

**Watch item for the same PR.** The PR also carries the A5 look-M change. CSS in `globals.css` costs no JS. **A Tailwind class added to a first-load `.ts` or `.tsx` string does cost JS** (for example a new `[@media...]:` or `pointer-coarse:` variant on the parts-tree rows). If Stage 11b reads over 197,000 B:

- **R-1 (no behaviour change):** move any such look-M class additions on first-load files into `globals.css`. Key them to the existing hooks (`[data-review-columns]`, `#parts-tree-column`, `[data-tree-...]` attributes) inside the same look-M media block. Each moved class string is worth about 5 to 20 B gzip, estimated. This is the recovery to use first.
- **R-2:** if the over-run is within noise (at most 30 B) and the diff to first-load files is zero, re-run Stage 11b once before recovering anything. A repeat reading under the ceiling is the measurement.

I found no other concrete, behaviour-free first-load saving of 30 B or more in the files this change touches, and I do not invent one. The held icon move (`system-page.tsx`) is not proposed.

## 5. Outcome

**The route meets the steer within the budget (estimated).** Option (iii) keeps `aria-valuemin`, `aria-valuenow`, the Home key and the Narrow preset consistent with the 300 px touch floor, satisfying A5.16 in full. It puts all new JS in the lazy handle and menu chunk, so the first-load delta on `/estimates/[code]` is about 0 B against 37 B of room. The shown width is floored by CSS keyed to existing selectors. The only caveat is that these are estimates: Stage 11b in CI is the measurement, and R-1 is the recovery if the A5 look's class strings push the figure over.

## Issues for other roles

- **ux-expert:** none blocking. A5.16 is met as written. Two points to note. The CSS floor reuses the look-M media query verbatim (U-6 enforces it). SCR-07 stays at 320 px, as A5.13 records.
- **developer:** first-load files must not change, apart from what the A5 look requires. U-7 enforces this for the tree-width modules. State the measured workspace widths (E-7) and the Stage 11b figure in the PR.
