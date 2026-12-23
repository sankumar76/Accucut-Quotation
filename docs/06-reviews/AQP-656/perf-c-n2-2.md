# C-N2-2: the 500-row drag of the Lead's tree, read from the Chrome traces (DL-850 (7)(iii), DL-900 (4), DL-901 (b))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-performance |
| Date | 2026-12-19 |
| Jira | AQP-1 (AQP-656 folder) |
| Build traced | N-double-prime `9b230d3b`: the Lead's SCR-06 Draft estimate with exactly 500 rows, 1366 x 768, mouse, recorded by the ux-expert on a laptop (Intel Core i7-10510U 1.80 GHz, 8 logical cores, 23.76 GB), headless Chromium, unthrottled and at 4x CPU throttle |
| Files read | From the session temporary folder (`n2`): the valid set `-r3` (the six files in section 2, the set the grade rests on), the N-prime baseline `-base-` (six files, section 9) and the 100-row set `-n2-100-` (six files, section 10). The earlier sets (`-r2` and the unlabelled one) are void and I did not use them |
| Method | Read-only file analysis: a small Node script, kept in a separate folder of my own, run on the trace JSON with the paths passed as arguments; the traces are treated as untrusted data and nothing in them was executed. No browser, no build, no server, no container. I computed every figure below from the raw events; I did not adopt the ux-expert's summary |
| Status | **All three sets read: `-r3` (500 rows), `-base-` (N-prime, section 9) and `-n2-100-` (section 10). The drag is a pre-existing Major, not an A5.29 regression** |
| **Verdict** | **MAJOR, on the pre-set term (DL-850 (7)(iii)): the median frame of the drag at 4x CPU is 2,050 ms against the 100 ms Major line (20 times over, and 41 times the 50 ms line). Unthrottled it is 301 ms, also over 100 ms.** The grade holds on every definition of "frame" I tried (section 5). It goes to the coordinator. **Named cause: style recalculation of the whole document on every frame (67.5 % of the main-thread rendering and script time unthrottled, 83.7 % at 4x), not script, not React, not paint.** Whether A5.29 caused it or it is older cannot be told from these traces; the baseline decides (section 9) |

## 1. Definitions used

- **Drag window:** from the `pointerdown` event on the handle to the end of the `pointerup` event (both are `EventDispatch` events on the renderer main thread).
- **Frame time (primary):** the interval between consecutive `DrawFrame` events of the compositor inside the window (up to 250 ms after pointer-up, so the last queued frame counts). This is the time the user waits between two pictures of the drag. Cross-checks in section 5: the interval between presented frames (`PipelineReporter`), and the main thread's own frame production time (`BeginMainThreadFrame` to the end of `Commit`).
- **Long task:** a top-level `RunTask` of 50 ms or more on the renderer main thread (`CrRendererMain`).
- **Median and p95:** median is the middle value (mean of the two middle values for an even count); p95 is the nearest rank, `ceil(0.95 n)`. With 5 to 23 intervals, **p95 is effectively the maximum** and is only a description.

## 2. Files and sizes read

| File | Bytes | Pointer-up after pointer-down (ms) |
|---|---:|---:|
| `trace-unthrottled-r3-drag1.json` | 3,629,638 | 3,333 |
| `trace-unthrottled-r3-drag2.json` | 3,519,717 | 2,641 |
| `trace-unthrottled-r3-drag3.json` | 3,437,549 | 2,540 |
| `trace-cpu4x-r3-drag1.json` | 5,013,362 | 4,293 |
| `trace-cpu4x-r3-drag2.json` | 4,490,056 | 5,764 |
| `trace-cpu4x-r3-drag3.json` | 4,736,020 | 6,015 |

All six sizes equal the sizes the ux-expert sent. Each file is one Chrome trace (`traceEvents` plus `metadata`), one renderer process, one `CrRendererMain` thread. In each, the page received 120 mouse-move input events (the script's moves) but dispatched only 2 to 8 `pointermove` events to the page, because the main thread was busy (section 6).

## 3. Frame times, per file and pooled (ms)

| File | Frames in the window | Intervals between frames (ms) | Median | p95 (= max) |
|---|---:|---|---:|---:|
| unthrottled drag1 | 8 | 681 / 586 / 457 / 719 / 592 / 300 / 235 | 586 | 719 |
| unthrottled drag2 | 8 | 268 / 247 / 270 / 335 / 522 / 509 / 304 | 304 | 522 |
| unthrottled drag3 | 10 | 274 / 266 / 300 / 315 / 294 / 301 / 304 / 277 / 227 | 294 | 315 |
| **unthrottled pooled** | 26 | 23 intervals, minimum 227 | **301** | **681** (max 719) |
| 4x drag1 | 2 | 2,205 | 2,205 | 2,205 |
| 4x drag2 | 3 | 2,050 / 1,971 | 2,011 | 2,050 |
| 4x drag3 | 3 | 2,248 / 2,042 | 2,145 | 2,248 |
| **4x pooled** | 8 | 5 intervals: 1,971 / 2,042 / 2,050 / 2,205 / 2,248 | **2,050** | **2,248** (n = 5, so p95 is the maximum) |

At 4x drag1 has a press frame drawn at the instant of the pointer-down, then the first drag frame 2,076 ms later (a lead interval, not counted in the table). The slowest single frame in the 4x set is 2,248 ms, the fastest 1,971 ms: **no frame of the 4x drag is under 1.9 s.** Frame rate: unthrottled 2.4 to 3.9 frames a second; at 4x about 0.5 a second.

### Long tasks

| File | Long tasks (>= 50 ms) in the whole trace | Of which start at or after pointer-down | Their durations (ms) | Longest in the drag |
|---|---:|---:|---|---:|
| unthrottled drag1 | 8 | 7 | 642 / 567 / 457 / 726 / 584 / 300 / 224 | 726 |
| unthrottled drag2 | 10 | 9 | 178 / 240 / 252 / 264 / 332 / 530 / 502 / 303 / 286 | 530 |
| unthrottled drag3 | 11 | 10 | 200 / 251 / 272 / 291 / 315 / 293 / 307 / 296 / 277 / 218 | 315 |
| **unthrottled total** | **29** | 26 | median long task 295 | **726** |
| 4x drag1 | 7 | 5 | 2,006 / 61 / 2,206 / 1,732 / 2,139 | 2,206 |
| 4x drag2 | 6 | 4 | 1,677 / 63 / 2,047 / 1,964 / 1,585 | 2,047 |
| 4x drag3 | 7 | 5 | 1,660 / 63 / 2,241 / 2,034 / 1,624 | 2,241 |
| **4x total** | **20** | 14 | median long task 1,705 | **2,241** |

The main thread is busy 87 to 103 % of every unthrottled window and 94 to 99 % of every 4x window (the sum of its `RunTask` durations over the window length; above 100 % where the last task runs past the pointer-up). Blocking time above the 50 ms line, summed over the three drags: unthrottled 7,808 ms, 4x 20,265 ms.

### Differences from the ux-expert's figures (flagged)

| Figure | ux-expert | Mine | Note |
|---|---|---|---|
| Unthrottled median frame | 315 ms | **301 ms** | Same data; I count `DrawFrame` intervals (23). 315 is the largest value of drag3, so the ux-expert's median probably came from another selection of frames. Both are far over 100 ms |
| Unthrottled p95 | 719 ms | **681 ms** (max 719) | 719 is the maximum; nearest-rank p95 of 23 values is the 22nd |
| Unthrottled long tasks, longest | 29, 726 ms | 29, **726 ms** | Equal |
| 4x median frame | 2,050 ms | **2,050 ms** | Equal (5 intervals) |
| 4x p95 | 2,248 ms | **2,248 ms** | Equal (the maximum of 5) |
| 4x long tasks | 20 | **20** | Equal |
| 4x longest long task | 3,443 ms | **2,241 ms in the drag** | **The 3,443 ms task starts 3.5 s BEFORE the pointer-down in drag1** (page set-up), so it is not a drag frame. The longest task that starts at or after the press is 2,241 ms (drag3) |
| Frames drawn per drag | 6 to 8 unthrottled, 2 to 3 at 4x | **8 / 8 / 10** unthrottled, **2 / 3 / 3** at 4x | `DrawFrame` events in the window (the press frame excluded) |

## 4. Where the time goes (main thread, summed over the three drags of each set)

Events start inside the window (up to 250 ms after pointer-up); nested events (`FunctionCall` inside `EventDispatch`, the `V8.*` ones) are not added twice.

| Work | Unthrottled (ms, share) | 4x (ms, share) | Notes |
|---|---:|---:|---|
| **`UpdateLayoutTree` (style recalculation)** | **6,181 (67.5 %)** | **17,355 (83.7 %)** | 26 big calls unthrottled and 11 at 4x, each over **20,750 to 21,930 elements** |
| `Layout` | 1,852 (20.2 %) | 1,594 (7.7 %) | 6 dirty objects of about 24,526 each time (a full pass over the tree) |
| `PrePaint` | 747 (8.2 %) | 1,130 (5.4 %) | |
| `Paint` | 209 (2.3 %) | 431 (2.1 %) | |
| `Commit` and `Layerize` | 79 (0.9 %) | 70 (0.3 %) | |
| Script (`FunctionCall`) | 58 (0.6 %) | 131 (0.6 %) | |
| Hit test, GC | 30 | 25 | |
| Share of the denominator | 9,156 ms | 20,736 ms | the sum of the rows above |

- **One style recalculation a frame, over almost the whole document.** In every drag the `UpdateLayoutTree` calls read `elementCount` 20,750 (each frame during the drag) and 21,930 (the first, after the press, and the last, after the release). A Lead page of 500 rows has about 24.5 thousand layout objects. So every frame restyles about 85 % of the page, though only the tree column's width changed.
- **Per call:** unthrottled drag1 597 / 438 / 338 / 328 / 257 / 214 / 205 ms (the first is the press); drag2 162 to 248 ms (median 207); drag3 180 to 215 ms (median 200). **At 4x: 1,436 to 1,887 ms (median about 1,550 ms).** That is about 10 microseconds an element unthrottled and about 75 at 4x. The laptop's throttle costs 6.8 times at the frame (2,050 / 301), more than the nominal 4.
- **Layout is the second item**, two heavy passes in some drags (238 to 333 ms unthrottled in drags 1 and 2; 295 to 341 ms at 4x), with a tail of 40 to 75 ms ones.
- **The press and the release each cost a whole-document recalculation as well** (`html[data-tree-resizing] *`, `globals.css` lines 361 to 365, present since AQP-426 and unchanged by A5.29): 162 to 597 ms at the press and 199 to 248 ms at the release unthrottled, 1.5 to 1.9 s each at 4x.

### The JavaScript profile

The page's sampling profile covers the whole window. **(program), the native work above, is 98.5 to 99.5 % of every window.** The JavaScript that shows is a few milliseconds each: `querySelectorAll` 7 to 17 ms a drag, `requestAnimationFrame` 2 to 3 ms, `focus` up to 8 ms, `setProperty` under 1 ms, then bundled functions under 4 ms each (`t`, `tB`, `rg`, `cn`, `schedule`, `onPointerDown`, `getBoundingClientRect`). One 20 ms major GC in one 4x drag. **React render work is not visible**: no function of the app's bundle exceeds 4 ms in any window, and script is 0.6 % of the work. The drag does not go through React (`use-tree-width.ts`: a drag writes `--tree-w` in an animation frame); the traces agree.

## 5. Grade against the pre-set term (DL-850 (7)(iii))

| Reading | Median frame | Line | Grade |
|---|---:|---|---|
| **4x CPU (the reading the term is graded on, DL-901 (b))** | **2,050 ms** | 50 ms Minor, 100 ms Major | **MAJOR (20.5 times the Major line)** |
| Unthrottled (reported) | 301 ms | same | Over 100 ms: Major by the same words |

The grade does not depend on the definition of "frame". Cross-checks, each of them over 100 ms by a wide margin:

| Definition | Unthrottled median | 4x median |
|---|---:|---:|
| `DrawFrame` interval (primary) | 301 ms | 2,050 ms |
| Presented-frame interval (`PipelineReporter`, the press frame included) | 302 ms | 2,064 ms |
| Main-thread frame (`BeginMainThreadFrame` to end of `Commit`, frames over 5 ms) | 293 ms | 1,999 ms |
| Median long task | 295 ms | 1,705 ms |
| Median `UpdateLayoutTree` call alone | about 207 ms | about 1,550 ms |

**Per DL-904 (the question "do the traces measure a frame time?"):** yes, on this evidence. Per drag the trace holds 8 to 10 `DrawFrame` events unthrottled and 2 to 3 at 4x, each preceded by one main-thread frame of the same length (4x drag2: frames drawn 2,050 and 1,971 ms apart, main-thread frame production 2,046 and 1,964 ms), and the page's main thread is busy 87 to 103 % of the window, so the interval is the frame production time, not an idle gap. The honest weakness is the **sample size at 4x: five intervals** in total, so the 4x p95 is the maximum and I do not offer it as a percentile. It does not change the grade: the fastest 4x interval, 1,971 ms, is 19 times the Major line, and the unthrottled set (23 intervals) is already over it.

**Limits of the reading.** The machine is a 15 W laptop CPU, the browser is a headless shell, and the drag is a script of 120 mouse moves, of which the page saw 2 to 8: the frame time is independent of how many moves arrive, because each frame costs one whole-document recalculation. A faster desktop would shrink every figure, but it would need to be about 3 times faster (unthrottled) or 20 times faster (4x) to be under 100 ms.

## 6. The cause

**Named cause: style recalculation of the whole document, once a frame**, 67.5 % of the main-thread work unthrottled and 83.7 % at 4x, with layout the second (20 % and 8 %). Script, React and paint are below 1 %, 1 % and 3 %.

**What triggers it, and what I can and cannot say from the traces:**

1. **Why it is the whole document.** `use-tree-width.ts` writes `--tree-w` in an animation frame on the page's column grid (`review-tree-column.tsx` finds `[data-review-columns]`); a custom property is inherited, so changing it makes every descendant restyle: 20,750 elements. The press and the release do the same by toggling `data-tree-resizing` on `<html>` (`html[data-tree-resizing] *`), 21,930 elements. These are the mechanisms of the AQP-426 handle that the Engineer's tree uses too.
2. **Is it the A5.29 container queries?** The evidence points away from them as the main cause, but does not prove it. (a) A container-query restyle is local to the rows whose answer changed (the children of a few rows at a time), while the traces show the whole document restyled on **every** frame, with the same 20,750 elements, whether or not any row crosses a threshold. (b) As relayed, the ux-expert switched `container-type` off in the browser and it did not help; the controls without tracing read 300 / 550 ms and 1,717 / 2,167 ms, close to the traced figures. (c) The two Layout passes of 240 to 340 ms with only 6 dirty objects could include container work (the trace does not label style work done inside layout), so I do not rule out a share. **Only the baseline can say whether the drag was already this slow before A5.29**; that is what section 9 will show.
3. The per-element cost (10 microseconds unthrottled, 75 at 4x) is high for a recalculation, which would fit a stylesheet with many rules to test per element (the sheet is about 33 KB of source); I cannot attribute it to a selector from these traces, which carry no selector statistics.

## 7. The cheapest CSS-only mitigations (analysis only; nothing changed or built)

The candidates, judged from the trace, not from a run. **None is measured.**

| Option | Expected effect, from the trace | CSS bytes | `/estimates/[code]` first-load JS |
|---|---|---|---|
| **A. `[data-review-row] { content-visibility: auto; contain-intrinsic-block-size: auto 58px; }`** (the row's own box, not the `li`, whose box holds the children) | **The only CSS-only option that removes work.** Rows off screen skip style recalculation, layout and paint. Of about 20,750 restyled elements, about 29 sit under each of 500 rows (14.5 thousand); if about 25 rows are near the view, the restyled set falls to about 4,000 (the `li`, row and list wrappers, the page chrome, the rows near the view): **about 80 % less style work, about 70 to 80 % less layout work.** Estimate: **4x frame from 2,050 ms to roughly 400 to 550 ms; unthrottled from 301 ms to roughly 60 to 100 ms.** **That is a large gain, but still over the 100 ms Major line at 4x** | 81 bytes minified; **about 40 to 50 B gzip** in the sheet (estimate) | **0 B** if the rule is written in `globals.css` (Stage 11b counts script, not the sheet). A Tailwind class on the row in a `.tsx` file would count: the last class addition of this range (three classes, about 65 characters, in `review-row-line.tsx`) moved the route by +1 B, so it might fit, but with 36 B of headroom it is not worth the risk. **Write it in `globals.css`** |
| **B. `contain: layout style` on the row** | **About 0.** `container-type: inline-size` on the row already gives layout and style containment, and the ux-expert's control (container-type off) showed no change. Style containment does not stop a custom property being inherited, so the whole-document restyle remains; layout is already contained | 44 bytes; no gain to count | 0 B |
| **C. `contain: strict` / `content-visibility: hidden` on parts of the page** | Not usable: it would hide or fix the size of content the Lead must see | | |
| **D. `@property --tree-w { syntax: '<length>'; inherits: false; initial-value: 320px }`** | Would stop the inheritance, so mid-drag recalculation would shrink to the elements that read the property. **It is not CSS-only in effect:** the readers of `--tree-w` (the tree column, the drawing region and the form's track, `globals.css` around lines 490 to 512) are descendants of the element that sets it and would no longer see it, so each would have to set it itself (a markup or script change). Listed because the trace points at the inheritance; **recommended only for the developer's analysis, not as a quick fix** | about 81 bytes plus the re-pointing | would change `.tsx` or script: size not estimated |

**Look and behaviour of option A** (read from the CSS and the markup; none verified in a browser, which only the ux-expert may drive):

| Area | Effect |
|---|---|
| Sticky elements | The row holds no sticky or `z-index` (DL-850 (1)(d)); the tree card's head and the action bar are outside the rows. Layout containment makes the row the containing block of its absolutely positioned content (the two `sr-only` spans, already contained by `container-type`). **No effect expected** |
| **Focus ring** | **`content-visibility: auto` includes paint containment, which clips what is painted outside the row's box.** The focus ring is 3 px with a 2 px offset (`globals.css`, `:focus-visible`), outside the link; if the link touches the row's edge the ring is cut. DL-850 (1)(d) relied on "no paint containment" for exactly this. **This is the main risk**; it needs the ux-expert's look at every row edge, level and width |
| Focus scroll | A link in a skipped row is rendered when it gains focus, and the page scrolls to it; the scroll target comes from the placeholder height (58 px) until the row has been shown once (the `auto` keyword then keeps the real height). Wrapped rows are 58, 80, 100, 122 or 144 px (A5.29), so the first scroll to an unseen row can land tens of pixels off, and the scrollbar's length changes as rows render. Scroll anchoring limits it; **not verified** |
| Find in page | Content in an `auto` row is still found and is shown on a match in Chromium. No effect expected; not verified |
| The A2.12 model | A2.12 models the **action bar** rows (115 px settled at 1366), not the tree rows; the bar is outside the rows, so **no conflict**. The tree rows are not fixed in height (58 to 144 px), so the placeholder is an estimate, as above |
| The E2E geometry tests | The A5.29 tests read the boxes of rows (`getBoundingClientRect`); an off-screen row would report 58 px until it has been shown. The specs that read rows they have not scrolled to would read placeholders: **a real cost to the test suite, to be checked before any try** |
| CLS | No shift at load (the skipped rows are below the fold); shifts when rows render during scrolling are counted by real users, not by the Lighthouse load |
| Upside | The load of the 500-row page would also skip the style and layout of the off-screen rows: the 500-row TBT (329 to 344 ms) would fall; **an estimate, not measured** |

**Correction after the 100-row read (section 10).** Option A's estimate above assumes that the frame cost follows the restyled element count. The 100- and 500-row traces show a fixed part of about 1,250 ms a frame at 4x that does not follow the rows (about 60 ms unthrottled). Skipping off-screen rows can remove only the row-dependent part (about 1.6 ms a row at 4x: of 2,050 ms, about 800 ms), so **option A would be expected to bring the 4x median from about 2,050 ms to about 1,250 ms, not to the hundreds of milliseconds estimated above; it would not bring it under 100 ms.** Two points fit a line only loosely, so this is a low-confidence estimate; the cause of the fixed part is not identified.

**My recommendation for the decision (not a finding of mine to make):** nothing CSS-only I can name brings the 4x frame under 100 ms by itself; **A is the cheapest real gain** (about 5 times) and costs 0 B of JavaScript, but it has the focus-ring and test-geometry risks above and still leaves the 4x frame in the hundreds of milliseconds. A fix that removes the whole-document restyle (D, or writing the width on the tree's own column) is a code change and needs the developer. Whether either is worth doing before G8, for a page that holds more rows than DL-721 expects (all estimates under about 250 rows), is the coordinator's and the delivery lead's decision.

## 8. Findings

| ID | Severity | Where | NFR | Issue | Evidence | Suggested route |
|----|----------|-------|-----|-------|----------|-----------------|
| **PRF-N2-08 (graded)** | **Major by the pre-set term** (DL-850 (7)(iii): median frame over 100 ms at 4x), **to the coordinator** | The Lead's tree drag with 500 rows: `use-tree-width.ts` (the `--tree-w` write), `globals.css:361-365` (`html[data-tree-resizing] *`) and `:524-547` (A5.29) | NFR-011 (500 rows), PRF-G8-05 | Median frame **2,050 ms at 4x** (301 ms unthrottled); the tree is unusable while it is dragged at 500 rows: about 0.5 frame a second at 4x, 2.4 to 3.9 unthrottled | **Traces** (section 3): 5 intervals at 4x, all 1,971 to 2,248 ms; 23 unthrottled; the main thread busy 87 to 103 % of the window; 67.5 % to 83.7 % of the work is whole-document style recalculation | **Not caused by A5.29** (section 9: N-prime restyles the same 20,747 elements a frame; its median is 381 ms unthrottled and 2,702 ms at 4x), so a pre-existing Major, no delta regression. **Also Major at 100 rows** (section 10), so it is not only a 500-row limit. If the baseline reads the same, the drag cost is old and joins PRF-G8-05 (500 rows, a known limit); if it is much faster, A5.29 caused a regression and the cheapest first try is the A5.29 block's own cost. Options in section 7 |

PRF-N2-08 was Info (evidence owed) in `performance-lead-page.md`; this reading supplies the evidence and **replaces that grade with Major**. My estimate there (15 to 50 ms a frame) was wrong by an order of magnitude: I assumed the cost was the rows' own layout, and did not suspect a whole-document restyle per frame. The estimate's error is the reason I do not trust any other estimate of mine in this report beyond what it says.

## 9. Baseline at N-prime `cc89d87b` (the `-base-` set)

Files read (same session temporary folder; all parse as complete traces; N-prime `cc89d87b`, before A5.29; the same 500-row Draft SCR-06 drag):

| File | Bytes |
|---|---:|
| `trace-unthrottled-base-drag1.json` | 3,461,305 |
| `trace-unthrottled-base-drag2.json` | 3,308,496 |
| `trace-unthrottled-base-drag3.json` | 3,575,448 |
| `trace-cpu4x-base-drag1.json` | 5,759,968 |
| `trace-cpu4x-base-drag2.json` | 6,056,336 |
| `trace-cpu4x-base-drag3.json` | 5,284,060 |

(I found these files in the folder and read them before the sizes were sent; the sizes above are the files' own. Two of the 4x files were still being written when I first listed the folder; I read them after their sizes had stopped changing.)

### 9.1 Baseline against `-r3` (9b230d3b, with A5.29), 500 rows, computed the same way

| | N-prime unthrottled | 9b230d3b unthrottled (`-r3`) | N-prime 4x | 9b230d3b 4x (`-r3`) |
|---|---|---|---|---|
| Frames drawn per drag | 9 / 5 / 9 | 8 / 8 / 10 | 3 / 3 / 3 | 2 / 3 / 3 |
| Frame intervals (`DrawFrame`) | n = 20, **median 381 ms**, p95 671, max 913, min 215 | n = 23, **median 301**, p95 681, max 719 | n = 6: 2,117 / 2,126 / 2,635 / 2,769 / 2,925 / 3,988; **median 2,702**, p95 3,988 | n = 5: 1,971 to 2,248; **median 2,050**, p95 2,248 |
| Median per file | 382 / 660 / 307 | 586 / 304 / 294 | 2,521 / 3,378 / 2,380 | 2,205 / 2,011 / 2,145 |
| Long tasks (>= 50 ms), whole trace / in the drag | 26 / 23; longest 898 | 29; longest 726 | 20 / 14; longest 3,990 | 20 / 14; longest 2,241 |
| `UpdateLayoutTree` elements per frame, mid-drag | **20,747** | **20,750** | **20,747** | **20,750** |
| `UpdateLayoutTree` elements at press and release | 21,927 | 21,930 | 21,927 | 21,930 |
| `UpdateLayoutTree` duration per frame (median of the calls over 1,000 elements) | **260 ms** (n = 23; 155 to 572) | **209 ms** (n = 26) | **1,889 ms** (n = 12; 1,410 to 2,684) | **1,550 ms** (n = 11) |
| `Layout` per pass (6 dirty objects of 24,526) | median 68 ms | median 47 ms | median 397 ms | median 310 ms |
| Share of main-thread work | style 79 %, layout 17 %, PrePaint 12 %, paint 3 % (overlaps; busy time 8.3 s) | style 67.5 %, layout 20.2 %, PrePaint 8.2 %, paint 2.3 % | style 105 % of busy time (events overlap; busy time 21.6 s), layout 14 %, PrePaint 10 %, paint 3 % | style 83.7 %, layout 7.7 %, PrePaint 5.4 %, paint 2.1 % |
| Script (`FunctionCall`) | 77 ms in all | under 1 % | 182 ms in all | under 1 % |

### 9.2 Reading: the A5.29 question

**A5.29 did not cause the slow drag, and it did not make it worse.** The baseline before A5.29 restyles **the same elements per frame (20,747 against 20,750; three more elements in 9b230d3b)**, over the same 24,526 layout objects, and its frame, style call and layout pass are **all the same size or larger** than in `-r3`: frame 381 against 301 ms unthrottled and 2,702 against 2,050 ms at 4x; style call 260 against 209 ms and 1,889 against 1,550 ms. The baseline is also Major on the same term (median over 100 ms at 4x, and over 100 ms unthrottled).

- The **cost per frame is a whole-document style recalculation in both builds**. The mechanism is old: `html[data-tree-resizing] *` (`globals.css:361-365`, since AQP-426) and the `--tree-w` write on `[data-review-columns]` are both in `cc89d87b`. A5.29's rules add 18 `@container` blocks and `container-type: inline-size` on each row; they add no measurable per-frame cost in these traces.
- **The `-r3` set reads lower than the baseline. I do not claim that A5.29 sped the drag up.** With three drags a set, the unthrottled per-file medians overlap (baseline 307 to 660, `-r3` 294 to 586). The 4x ranges separate (baseline 2,117 to 3,988, `-r3` 1,971 to 2,248) on 6 and 5 intervals; the two sets were recorded at different times on the same laptop, and a difference in the machine's state between them cannot be excluded. What the data support is **no regression**, and not an improvement.
- The three extra elements in 9b230d3b are too few to be a cost; I did not identify them.

**Consequence for the finding.** PRF-N2-08 is a **pre-existing** Major, not an N-prime-to-N-double-prime regression. On the delta `cc89d87b` to `9b230d3b` there is **no new performance finding from the drag**. It joins PRF-G8-05 as a measured, pre-existing cost, and (section 10) it is not only a 500-row limit: it is Major at 100 rows too.

### 9.3 Confidence

- **High** that A5.29 adds no restyled elements (20,747 and 20,750, identical layout-object count) and no per-frame cost large enough to see.
- **High** that the baseline is itself Major at 4x (all six intervals over 2,100 ms; 21 times the 100 ms line is not a borderline).
- **Low** on the size of any difference between the two builds: three drags a set, two to four intervals a drag at 4x.

## 10. Scaling from 100 rows (the `-n2-100-` set)

Files read (the folder named in section 2; all parse as complete traces; same `9b230d3b`, Lead's SCR-06 Draft, exactly 100 rows, 1366 x 768, mouse):

| File | Bytes |
|---|---:|
| `trace-unthrottled-n2-100-drag1.json` | 4,353,313 |
| `trace-unthrottled-n2-100-drag2.json` | 4,152,443 |
| `trace-unthrottled-n2-100-drag3.json` | 4,431,889 |
| `trace-cpu4x-n2-100-drag1.json` | 4,949,786 |
| `trace-cpu4x-n2-100-drag2.json` | 3,906,382 |
| `trace-cpu4x-n2-100-drag3.json` | 4,212,131 |

(I found the files in the folder and read them before the sizes were sent; the sizes above are the files' own.)

### 10.1 Figures at 100 rows, computed as in sections 3 and 4

| | Unthrottled | 4x CPU |
|---|---|---|
| Frames drawn per drag | 23 / 18 / 22 | 4 / 4 / 4 |
| Frame intervals (`DrawFrame`) | n = 60, **median 108 ms**, p95 167, max 226, min 72 | n = 9: 1,029 / 1,050 / 1,058 / 1,133 / 1,409 / 1,473 / 1,513 / 1,522 / 1,582; **median 1,409 ms**, p95 1,582 (the maximum) |
| Median per file | 102 / 127 / 104 | 1,473 / 1,133 / 1,513 |
| Frames a second | about 8 to 10 | about 0.8 |
| Long tasks (>= 50 ms), whole trace / in the drag | 64 / 62; longest 223 ms; median 105 ms | 25 / 18; longest 1,587 ms; median 1,022 ms |
| Main thread busy | 99 to 102 % of the window | 97 to 105 % |
| `UpdateLayoutTree` per frame (big calls) | 62 calls, **median 71 ms**, 51 to 137 ms, **4,364 elements** (4,744 at press and release) | 15 calls, **median 755 ms**, 693 to 933 ms, 4,364 elements |
| `Layout` per frame (6 dirty objects of 5,386) | median 15 ms, up to 90 | median 226 ms, up to 602 (two passes of 568 to 602 ms in drags 1 and 3) |
| Share of main-thread work | style 68 %, layout 18 %, PrePaint 9 %, paint 8 %, script 1 % | style 79 %, layout 22 %, PrePaint 8 %, paint 6 %, script 1 % (shares of main-thread busy time; they sum to over 100 % because some layout time is nested inside style calls, so read them as orders of size and not against section 4 to the point) |
| Pointermoves the page saw (of 120 sent) | 17 to 21 | 3 to 5 |

At 100 rows the drag is **also over the Major line**: 108 ms unthrottled and **1,409 ms at 4x** (28 times the 50 ms line; 14 times the 100 ms line). The cause is the same as at 500 rows: a whole-document style recalculation per frame (4,364 elements this time, the whole page).

### 10.2 What 100 to 500 rows shows (per frame, medians)

| | 100 rows | 500 rows | Ratio | Rows ratio |
|---|---:|---:|---:|---:|
| Elements restyled per frame | 4,364 | 20,750 | 4.76 | 5 |
| `UpdateLayoutTree` per call, unthrottled / 4x | 71 / 755 ms | 209 / 1,550 ms | 2.9 / 2.1 | 5 |
| `Layout` per pass, unthrottled / 4x | 15 / 226 ms | 47 / 310 ms | 3.1 / 1.4 | 5 |
| **Frame interval, unthrottled / 4x** | **108 / 1,409 ms** | **301 / 2,050 ms** | **2.8 / 1.5** | 5 |

The **element count is linear in rows**: about 41 elements a row, intercept about 264 (page chrome). The **time is not**: five times the rows costs 2.8 times the frame unthrottled and only 1.45 times at 4x. The style call costs 16 microseconds an element unthrottled and 173 at 4x at 100 rows, and 10 and 75 at 500. So each frame carries a **large fixed cost that does not depend on the row count.**

### 10.3 The row count at which the 4x median crosses 50 ms and 100 ms

**Model.** Two points fix a straight line, `frame = a + b x rows`; I assumed that and nothing else.

| | a (fixed cost) | b (per row) | Crosses 50 ms | Crosses 100 ms |
|---|---:|---:|---|---|
| **4x** | **1,249 ms** | 1.60 ms a row | **never**: at 0 rows the line is already 1,249 ms (it would cross at -750 and -717 rows) | **never** |
| Unthrottled (for reference) | 60 ms | 0.48 ms a row | never (the fixed cost alone is 60 ms) | about **83 rows** |
| Style recalculation alone, per call, 4x | about 540 ms | 0.049 ms an element | never | never |
| Style recalculation alone, per call, unthrottled | about 34 ms | 0.0084 ms an element | never | about 8,000 elements, which is about 190 rows |

**Reading.** On this build, **no row count brings the 4x median under 50 ms or under 100 ms**: even a nearly empty page costs over a second a frame at 4x by this line, and 100 rows already read 1,409 ms. Reducing the rows does not fix the drag; the fixed per-frame cost has to go.

**The alternative model, proportional to rows** (a line through the origin, which the elements follow) would put the crossings at about 3.5 and 7 rows (from the 100-row point) or 12 and 24 rows (from the 500-row point). **The data reject it**: 5 times the rows costs 1.45 times, not 5 times, at 4x. I show it only so that nobody uses it.

**Confidence.**
- **High** that the drag is over the Major line at 100 and at 500 rows, at 4x and unthrottled; and that style recalculation dominates (68 to 84 % of the work in both sets).
- **High** that the frame has a large fixed part: it is the difference between two sets of three drags each, and it shows in all three measures (frame, style call, layout pass).
- **Low** for the intercept and for any crossing: it is an extrapolation from two row counts (100 and 500) down to 0 or up from 100, over a range with no measurement below 100 rows; the 4x set has only 9 and 5 intervals; the 4x throttle is not a clean factor of 4 on this laptop (the 4x to unthrottled ratio is 13 at 100 rows and 6.8 at 500). I did not see the cause of the fixed part (it is not elements, and not script); **the first step to find it is a trace of the same drag at about 10 and 30 rows**, which would also show where, if anywhere, the frame falls under 100 ms.
- The page at the Lighthouse gate sizes (1 and 53 rows) has no drag trace; its load figures are in `performance-lead-page.md`.

**What this adds to the decision.** DL-721 says all estimates are under about 250 rows. At **100 rows** the drag is already Major. So the drag cost is not a 500-row limit that PRF-G8-05 could carry; it appears at normal estimate sizes. Whether the same holds at N-prime is what section 9 will show.

## 11. Housekeeping

- The traces are read-only inputs in the session temporary folder; I did not copy or alter them. The scripts and result files are in new folders of mine in the same place; nothing from them is in the repo.
- **I did not commit.** The standing brief for my reports is that the requester commits; please commit this file by path.

## Hand-off
- Status: COMPLETE (the `-r3`, baseline and 100-row reads are done)
- Verdict: **PRF-N2-08 graded MAJOR by DL-850 (7)(iii): median frame 2,050 ms at 4x (301 ms unthrottled), to the coordinator.** Cause: whole-document style recalculation every frame (67.5 % unthrottled, 83.7 % at 4x of main-thread work); script and React under 1 %. **At 100 rows it is Major too (4x median 1,409 ms, unthrottled 108 ms); on a two-point line no row count brings the 4x median under 50 or 100 ms (fixed cost about 1,250 ms), section 10**. **A5.29 is not the cause: N-prime restyles the same 20,747 elements a frame and is no faster (4x median 2,702 ms, unthrottled 381 ms); a pre-existing Major, section 9**
- Figures: unthrottled 23 intervals, median 301, p95 681 (max 719), 29 long tasks, longest 726; 4x 5 intervals, median 2,050, p95 2,248, 20 long tasks (14 in the drags), longest in a drag 2,241 (the 3,443 ms task is before the press). Differences from the ux-expert: unthrottled median 301 against 315, p95 681 against 719, the 3,443 ms task is outside the drag; the rest equal
- Artefacts written/updated: `docs/06-reviews/AQP-656/perf-c-n2-2.md` (edited in place: sections 9 and 10 filled; **not committed**)
- Jira / GitHub updates: none
- Open questions: for the coordinator, whether to act on option A, or on a code change that removes the whole-document restyle, before G8, or to record the drag as a known limit
- Risks raised: the drag of the tree is unusable at 500 rows (about 0.5 frame a second at 4x) and slow at 100 rows (about 0.8 a second at 4x); a Major under the pre-set term, pre-existing at N-prime (baseline 4x median 2,702 ms)
- Recommended next agent: coordinator for the Major (pre-existing, joins PRF-G8-05; Major at 100 rows too)
