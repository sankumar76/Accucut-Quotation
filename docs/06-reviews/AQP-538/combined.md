# Review Report — AQP-538 (DEF-172) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): sign-in is a critical area, DL-547 (b)) |
| Review round | 3 (delta `96dd67dd..c1e018cf`); rounds 2 and 1 are kept below. Later passes: confirmation `5ec668bf`, and test-only `73b3aba5` (2026-12-06, APPROVE WITH COMMENTS) |
| Base…branch | `master...fix/AQP-538-session-ended-tab` (PR #937, Refs #932) |
| Commit reviewed | Round 3: `c1e018cf` (0 behind `904011e9`; it will be updated onto `18121a2f`, which holds #939). Round 2: `96dd67dd`. Round 1: `c3885ea5` |
| Date | 2026-12-04 |
| **Verdict (round 3)** | **APPROVE WITH COMMENTS**: 0 Blocker, Critical or Major open. All of the PR's new E2E instances (12 of 12) pass on attempt 1 at three widths. The verdict holds for the run of record after the update onto `18121a2f`, on these conditions: that run is green on attempt 1, the 12 new instances pass at three widths, every route rises by 600 B or less, and `/estimates/[code]` is at or below 194,100 B (DL-549, read by master). |

## Test-only read — `73b3aba5` (2026-12-06), DL-580 note (2) term (iii), review [6208631713](https://github.com/sankumar76/Accucut-Quotation/pull/937#pullrequestreview-6208631713)
**Verdict: APPROVE WITH COMMENTS.** 0 Blocker, 0 Critical, 0 Major. 3 Minor findings, all for the hardening window, and 2 Info. The change meets DL-580 note (2) terms (i) and (iii), and no finding can let outcome (a) pass without a failure. Scope: `git diff ac58abdf 73b3aba5`. The read was of code only, with no local Playwright and no build. Run 47610746088 on this head was still in progress at the read, and reading it is master's job under DL-580 (ii).

| # | Check | Result |
|---|---|---|
| 1 | Only `tests/e2e/approve-override.spec.ts` changes | **Yes.** 1 file, +36 −1, no product file. A first read that is not blank returns exactly what it returned before. |
| 2 | A blank first read prints ONE line, pass or fail: the busy elements (tag, id, `data-action`, name), the BL `textContent` and `visibility`, and the ms until nothing is busy | **Yes.** `process.stdout.write` runs before either `throw`. The line's form matches `[AQP-387 timing]` (`rates-changed.spec.ts:216`). See QLT-12 and QLT-15. |
| 3 | FAILS, naming the elements, if anything is still busy at 1,000 ms | **Yes.** The `waitForFunction` 1,000 ms timeout leads to `null` and then a `throw` that names the busy list. See QLT-13. |
| 4 | Cannot pass with a wrong figure (the re-read matches `RUPEES`; the callers apply `plain()`) | **In effect yes.** The re-read is required to be non-empty. The locator only resolves text that matches `RUPEES`, and the callers' later assertions (`calculatedBl` against the stored value at :240 and :257, and the AC-1 difference sentence) fail on a wrong figure. See QLT-14. |
| 5 | Scanning `main` instead of the review: false-fail risk | **Low, and any error fails rather than passes.** On the Lead's SCR-06, `main` holds only `EstimateReview`. The portal layout adds nothing busy inside `main`. The menu button (`app-shell.tsx:60`), the account menu and the drawer are outside `main`, and dialogs portal to `body`. A wider scan can only wait longer or fail. It can never pass while the review is busy. |

| ID | Severity | Where | Issue | Disposition |
|---|---|---|---|---|
| QLT-12 | Minor | `approve-override.spec.ts:121,127` | The busy list and `visibility` are read one or two round trips after the blank `innerText()`, so a momentary busy state can be recorded as "none / visible". The evidence is weaker, but the gate still holds. Fix: take the first read, the busy list and the visibility in one `figure.evaluate`. | **Hardening window.** Fixing it now costs a new head and a new run of record, with 22 B of Stage 11b room. |
| QLT-13 | Minor | `:120,129` | The 1,000 ms limit starts after those round trips, while the printed ms counts from `started`, so a pass can print `nothing busy after 1,0xx ms`. Master reads that as (a) under DL-580 (ii), so the line is the safe side, but the test and the line can disagree. Fix: start the clock before the first read, with `timeout: Math.max(0, BUSY_LIMIT_MS - (Date.now() - started))`. | **Hardening window** (same reason). |
| QLT-14 | Minor | `:139` | The re-read is checked only as non-empty. Fix: `expect(again).toMatch(RUPEES)` before `return again`. | **Hardening window** (same reason). |
| QLT-15 | Info | `:123` | `name` is the `aria-label`, or else the first 60 characters of `textContent`, which is not the accessible name (the part form is named by `aria-labelledby`). Line breaks in it would split the ONE-line record. Suggestion: `.replace(/\s+/g, ' ')`. | Info |
| QLT-16 | Info | `:121,129` | The scan is on `main`, while the doc comment and DL-580 say "the review". The two are the same on this page today. `.group\/review [aria-busy="true"]` would match the wording. | Info |

Also noted, not a finding: `.catch(() => null)` also turns a closed page or a navigation into `STILL BUSY`. The case still fails. The squash still depends on DL-580 (ii): run 47610746088 at attempt 1, fully green with its flaky entries read, `/estimates/[code]` at or below 194,800 B read by hand, and master reading the `[AQP-538 blank BL figure]` line if it fires.

## Confirmation pass — `5ec668bf` (2026-12-05), run of record 47534412343
**The review verdict stands: APPROVE WITH COMMENTS. The DL-549 byte term is not met:** `/estimates/[code]` reads **194,538 B**, which is **438 B over 194,100 B**. Merging is master's ruling.

| Check | Result |
|---|---|
| Merge exact | The merges `4927a896` (`18121a2f`, #939) and `5ec668bf` (`21466bd7`, #948 and #952) are plain merges. `git diff 904011e9 c1e018cf` and `git diff 21466bd7 5ec668bf` are **byte-identical**, with the same sha256 including the `index` lines: 13 files, +468 −17. 0 behind `master`. |
| Overlap with #939, #948, #952 | **None.** No file is shared. `tests/unit/first-load-leave.test.ts` and `row-actions-lazy.test.ts` reference no #937 file, and `master`'s side touched none of #937's files. |
| Jobs (`pull_request`, attempt 1) | **All green**: Stages 1 to 11b, E2E shards 1 to 4 and the fan-in "Stages 1 to 11". The run concluded `success`, and `mergeStateStatus` is CLEAN. |
| Vitest | 591 / 12,844 and 770 / 18,748, against the `master` push of `21466bd7` (run 47533854328) at 589 / 12,797 and 768 / 18,701: +2 files and +47 tests. `tab-session` 39 ✓, `session-ended-gate` 8 ✓, `first-load-leave` 25 ✓, `row-actions-lazy` 10 ✓. |
| Stage 11b | Every route rises by **at most +518 B** (DL-549 allows 600 B: ✓). `/estimates/[code]` 194,020 → **194,538 B** (over DL-541's 194,100 B by 438 B: ✗). `/queue` 194,251 → 194,769 B. sign-in +494, forgot-password +487, not-found +487, reset-password +475. All rows are under 198,000 B and 200,000 B. |
| E2E | 689 + 689 + 689 + 702 = **2,769 passed, 0 flaky, 0 failed**, skipped 21 / 21 / 20 / 8, against base 2,757 passed and the same 70 skipped: +12. The DEF-172 cases `:67` ×2, `:77` and `:107` pass at [mobile] (shard 2), [tablet] (shard 3) and [desktop] (shard 4) on attempt 1. The existing `:45`, `:121` and `:167` pass at all three widths. `estimate-calculate:139` (QLT-11) passed. |

# Round 3 — `c1e018cf` (delta only)

## Summary (round 3)
The gate moved into the existing client module `focus-main-heading.tsx`, and the card holds it. `SystemPageCard` wraps itself only when `kind === 'session-ended'` and a `signInPath` is given. The error boundary passes none, so it never gets a gate. The writer `markTabSignedIn` moved to `tab-session-mark.ts`, which only the sign-in form imports. `tab-session.ts` keeps only what SCR-26 reads.

The gate's logic is unchanged from round 2: the same `useSyncExternalStore` snapshot, the same allow-list, fail-open, and `location.replace`. The CSP is unchanged from round 2. The session, the cookie, the Auth.js options, `return-path.ts`, the API 401 path and `proxy.ts` are still untouched. QLT-07, QLT-08, QLT-03 and QLT-09 are closed.

| Severity (open after round 3) | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Info | 4 (QLT-05, QLT-06, QLT-10, QLT-11) |

## Prior findings, re-checked
| ID | Round 2 | Round 3 status | Evidence |
|----|---------|----------------|----------|
| QLT-07 | Major | **Resolved** | Stage 11b on run 47358410131, compared with the `master` push run 47337464294: **+518 B on 18 portal routes** (sign-in +494, forgot-password +487, reset-password +475). `/estimates/[code]` 194,553 B and `/queue` 194,769 B on this pre-#939 base. The largest rise, 518 B, is within DL-549's 600 B. The developer measured +522 B locally. The size claim is judged below. |
| QLT-08 | Major | **Fixed** | Line 95 now opens `/account` and expects `callbackUrl=%2Faccount`. `signInPathFor` is untouched. `:77` passes at [mobile], [tablet] and [desktop] on attempt 1. |
| QLT-03 | Minor | **Fixed** | Line 17 now reads "The test of SCR-01 also asks …". |
| QLT-09 | Info | **Fixed** | New `tests/unit/session-ended-gate.test.ts` (8 tests). With the hooks stood in for, it checks: a marked tab shows the card and goes nowhere; the server and first-render snapshot (`null`) shows the card; a fresh tab renders `null` and calls `replace` once with the given address; 5 hostile addresses (absolute, `//`, `/queue`, `/sign-in\t`, `/\t/…`) show the card and do not navigate. |
| QLT-05, QLT-06 | Info | Unchanged | Optional after G8. |

## The developer's claim: the gate "must sit in the shell" (DL-549)
**My verdict: the claim holds in substance for every design inside DL-547 (3).**
1. **Why the code lands on every page.** The "Session ended" page is the root `unauthorized.tsx`. The client modules that a root boundary renders are part of the root entry, so every route loads them. The runs show it:
   - Round 2, a separate client module: +4,681 B everywhere. The developer's reading is that a new chunk group repeated the icon and link code.
   - Round 3, the same code inside the one existing module: +518 B.
   The gate must decide in the first client render (before the card paints) for a fresh tab never to see the card. So its code has to be present when the boundary renders, which means in that module.
2. **Lazy-loading the decision (`import()` or `useLazyComponent`) was considered and is not recommended.** Only the reading part could move out (`tabWasSignedIn` and the regex). The shell would keep the wrapper component, a "not decided yet" state, an error fallback that shows the card, and the import stub. That is the same order of bytes as what moves, so I estimate the net saving **below 200 B**. I have not measured it: no builds, as briefed. In exchange it costs an extra request on SCR-26, a blank frame for the signed-in tab until the chunk arrives, and a new failure path on a sign-in screen.
3. **One design outside DL-547's scope would save almost all of the 518 B.** The server would always redirect an ended session to `/sign-in`, and the sign-in page, which already has a "Session ended" state (SCR-01, AC-4), would show the notice only for a marked tab. But that replaces SCR-26 itself: the 401 page at the address asked for, its "Sign in again" action, and AC-3 and AC-6 with the `:45` and `:167` tests. That is a requirement change, not one this PR may make (DL-547 (3) lets existing auth tests change only where they encode the old message choice). **I record it so master can judge whether it counts under DL-549. I do not treat it as a design the developer failed to adopt.**
4. **Trims within the current design** (the hooks, the regex) would be a few tens of bytes. I found none at 200 B.

## New findings (round 3)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-10 | Info | commits `b126c325`, `c1e018cf` | coding-standards §9; CLAUDE.md §7.3 | The two commits are titled `wip: …`. | None if the squash message is written to convention (T6 and T7, the orchestrator's). Cross-reference: reviewer-standards. | The squash message follows `fix(auth): … [AQP-538]` with "Refs #932" and no closing keyword. |
| QLT-11 | Info | run 47358410131, shard 3 | DL-233; DEF-140; test plan near-budget watches | `estimate-calculate.spec.ts:139` [desktop] failed on attempt and retry: the 30 s test time-out hit at `page.waitForResponse(isCalculate)` (line 83, from 146). It passed at [mobile] and [tablet] on this run, and at all widths on base and round 2. It has run close to the 30 s budget before: DEF-140 records `estimate-calculate:139` [desktop] flaky at 30.2 s on `master` push `6da36170` (CI 46307538848, a slow shard-3 draw), and the test plan records [tablet] at 29.2 s. The last 7 `master` pushes were green, so it is rare, but it is not new. **Could the gate affect hydration or the click on the estimate page? No.**
- At import, `focus-main-heading.tsx` only declares: two React hook imports, `tab-session.ts` (two string constants and one regex literal), a no-op `subscribe` and two function components. It does not touch `sessionStorage`, register a listener, set a global or add an effect.
- `SessionEndedGate` renders only inside `SystemPageCard` with `kind === 'session-ended'` and a `signInPath`, which never happens on `/estimates/[code]`. So none of its hooks run there, and `#calculate-button`'s handler and the calculate POST are untouched.
- The only effect on that page is 518 B more of the shared chunk to fetch and parse, which is microseconds against a 30 s budget.
- The failure is after `waitUntilHydrated` succeeded, and the click did not produce the POST within the remaining test time, on both attempts. That matches the slow-shard pattern in DEF-140, not a change in the page. | This run is not green, but it is not the run of record either: #937 updates onto `18121a2f` and takes a new one. | QA names it against the watch. If it fails again on the run of record, it goes to master under T2 (no re-run, DL-233). |

## Run read (round 3): run 47358410131, `pull_request`, attempt 1, head `c1e018cf`: not green (QLT-11), and not the run of record
| Job | Result |
|-----|--------|
| Stages 1 to 11b | success. Vitest 587 / 12,801 and 766 / 18,705, versus base 585 / 12,754 and 764 / 18,658: +2 files and +47 tests (`tab-session.test.ts` 39, `session-ended-gate.test.ts` 8). Stage 11b: see QLT-07 above. |
| E2E shard 1 | success: 684 passed, 0 flaky. |
| E2E shard 2 [mobile] | success: 683 passed, 0 flaky. All 7 `session-ended` cases ✓. |
| E2E shard 3 [tablet] | failure: 693 passed, 1 failed (`estimate-calculate:139` [desktop], QLT-11), 0 flaky. All 7 `session-ended` cases ✓. |
| E2E shard 4 [desktop] | success: 682 passed, 0 flaky. All 7 `session-ended` cases ✓. |
| New instances | `:67` ×2, `:77` and `:107`: **12 / 12 ✓ on attempt 1** (no retry line for `session-ended`). The existing `:45`, `:121` and `:167` ✓ at three widths. |
| Totals vs base | 2,742 passed + 1 failed + 0 flaky = 2,743 = 2,731 + 12. Skipped 19 / 19 / 8 / 20 (the same set as base). |

## Hand-off notes (round 3)
- Label: `review:quality-approved` (replaces `review:quality-changes-requested`).
- On the run of record after the update onto `18121a2f`:
  - master reads by hand: every route rises by 600 B or less, and `/estimates/[code]` is at or below 194,100 B (DL-549);
  - the 12 new instances pass on attempt 1 at three widths;
  - QA names any flaky case, and `estimate-calculate:139` is watched (QLT-11).
- If the update brings any change to #937's own files, I re-read that change.

---

# Round 2 — `96dd67dd`

| Field | Value |
|-------|-------|
| **Verdict (round 2)** | **REQUEST CHANGES** on `96dd67dd`: 2 Major. The security points all pass, and QLT-01 and QLT-02 are fixed. QLT-07: +4,681 B of first-load JavaScript on every portal route. QLT-08: an E2E expectation that contradicts the unchanged return-path rule, which turned the run red. |

# Round 2 — `96dd67dd` (delta only)

## Summary (round 2)
**The gate now works, and it is safe.** It is a client component (`session-ended-gate.tsx`) that wraps the card.

- **How it decides.** It reads the marker with `useSyncExternalStore`: the server snapshot shows the card, and the client snapshot reads `sessionStorage`. It then goes by `window.location.replace` only to an address that passes the new allow-list `isSignInAddress`.
- **Fresh tab.** Next mounts the `__next_error__` shell with `createRoot` (CSR without hydration, `node_modules/next/dist/client/app-index.js:277`), so the first client render already uses the client snapshot. A fresh tab renders `null`, so no card is painted and nothing can be acted on, and there is no hydration to mismatch.
- **Signed-in tab.** It shows the card, as before.
- **Blocked storage.** `tabWasSignedIn` returns `true`, so the card shows (fail-open, no loop).
- **CSP.** The gate's inline script and its hash are gone. No `SESSION_ENDED_GATE` or `data-sign-in` is left in `src` or `tests`. `script-src` is pinned to nonce, `strict-dynamic`, the early-tap hash and the marker hash, with no `unsafe-inline`.

The run of record 47349617019 **failed on one new case** (QLT-08). The product is right there; the test is wrong. Separately, Stage 11b shows the client gate cost +4,681 B on 19 routes (QLT-07).

| Severity (open after round 2) | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 2 (QLT-07, QLT-08) |
| Minor | 1 (QLT-03, part open) |
| Info | 3 (QLT-05, QLT-06, QLT-09) |

## Prior findings, re-checked
| ID | Round 1 | Round 2 status | Evidence |
|----|---------|----------------|----------|
| QLT-01 | Critical | **Fixed** | On attempt 1, `:67` (`expired-token`), `:67` (`old-sign-in`) and the new `:106` pass at [mobile], [tablet] and [desktop]. A fresh tab reaches plain sign-in with `callbackUrl` kept, and the signed-in tab keeps the notice. |
| QLT-02 | Minor | **Fixed** | `tab-session.ts`: `^\/sign-in(?:\?[!-\[\]-~]*)?$`, which is the exact path plus printable ASCII without space, backslash or DEL. It is unit-tested with tab, LF, CR, NUL and DEL in four positions, plus `/sign-inx`, `/sign-in/x`, `#`, `//`, `/\` and `javascript:`. My probe: every accepted value (for example `/sign-in?//evil`, `/sign-in?x@evil.test`) resolves to `https://<portal>/sign-in?…`, and U+2028, `é`, `\` and tab are refused. |
| QLT-03 | Minor | **Part fixed** | The count is now "Seven tests … (21 entries)", which is correct (`:45`, `:67` ×2, `:77`, `:106`, `:120`, `:166`). But the next line still says "The second test also asks the real server …", which now means `:120`, the 6th test. Drop the ordinal. |
| QLT-04 | Info | **Resolved** | In CSR a fresh tab renders `null` (see the summary), so the card never paints. |
| QLT-05 | Info | Unchanged | The marker is still not cleared on sign-out. Optional after G8. |
| QLT-06 | Info | Unchanged | `tab-session-scripts.ts` now holds only the marker script. There is still no `server-only` guard; it is constants only. |

## New findings (round 2)
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-07 | **Major** | `src/components/features/system-pages/session-ended-gate.tsx:1`; `src/app/unauthorized.tsx:31` | DL-547 (3) "prefer a design that adds no first-load bytes"; PRF-01 (the system-page card keeps client code out of the shell); NFR-009; DL-541; RISK-020 | Stage 11b on run 47349617019, compared with the `master` push run 47337464294: **+4,681 B gzip on 19 portal routes** (sign-in +4,223, forgot-password +283). Round 1 (`c3885ea5`) read 194,035 B on `/estimates/[code]`, so the cause is this delta. The `'use client'` gate referenced by the root `unauthorized.tsx` lands in JavaScript every page loads. 4.7 KB is far more than the gate and `tab-session.ts`, so something else is pulled in with it. | `/estimates/[code]` **198,716 B**: over DL-541's 194,100 B and RISK-020's 198,000 B trigger. `/queue` **198,932 B**: over 198,000 B. Every user pays it on every page for a screen almost nobody sees. | The developer should find the cause by comparing the root layout entry's client chunks between `c3885ea5` and `96dd67dd`. Then keep the gate out of the shared chunk: load it on demand (`next/dynamic` or the project's `useLazyComponent`), or slim its imports. Proof: Stage 11b `/estimates/[code]` and `/queue` back at their `master` figures (+ at most a few bytes). The orchestrator has sent this to the developer. |
| QLT-08 | **Major** | `tests/e2e/session-ended.spec.ts:95` | Test correctness; `return-path.ts` `signInPathFor` (out of scope, unchanged) | The second tab asks for `/queue` and the test expects `/sign-in?callbackUrl=%2Fqueue`. But `signInPathFor` drops the return address when it is the home page (`target === HOME_PATH ? SIGN_IN_PATH : …`, and `HOME_PATH = '/queue'`). The CI log shows the gate did its job: `navigated to "http://localhost:3101/sign-in"`. | `:77` ✘ at all three widths on attempt and retry, so the run of record is red. The product behaviour is correct; the assertion is wrong. | Line 95: expect `/\/sign-in$/`. Or keep the `callbackUrl` check by opening a non-home page in the second tab (for example `/masters/materials`, as `:67` does). Do not change `signInPathFor`: it is on DL-547's out-of-scope list. |
| QLT-09 | Info | `tests/unit/tab-session.test.ts` "the gate around the card" | Test adequacy | The gate's leave or stay decision is tested at function level (`tabWasSignedIn`, `isSignInAddress`), but the component itself only by source-text checks. Its behaviour is proven by E2E (`:67`, `:106`). The composition `signedIn === false && isSignInAddress(...)` is trivial. | Low. | Optional: a jsdom render test of the gate (marker, no marker, blocked storage, a hostile path), if the project has a DOM test setup. |

**Correction to round 1, check 4:** "No JS: the card is unchanged" was wrong. For an `unauthorized()` interrupt, Next serves the empty `__next_error__` shell, so without JavaScript SCR-26 is a blank page. That is the same on `master`, so this is not a regression.

## Run of record (round 2): run 47349617019, `pull_request`, attempt 1, head `96dd67dd`. **FAILED (void).**
| Job | Result |
|-----|--------|
| Stages 1 to 11b | success. Vitest 586 / 12,793 and 765 / 18,697, versus base 585 / 12,754 and 764 / 18,658: +1 file and +39 tests (`tab-session.test.ts` 39 ✓, `security-headers.test.ts` 44 ✓). Stage 11b: see QLT-07. |
| E2E shard 1 | success: 683 passed, 1 flaky (`estimate-tree-names.spec.ts:425` [mobile], TS-9 axe). |
| E2E shard 2 [mobile] | failure: 681 passed, `:77` ✘ (line 95, attempt and retry), 1 flaky (`estimate-review-tree.spec.ts:161` [tablet], ED-37 axe). |
| E2E shard 3 [tablet] | failure: 690 passed, `:77` ✘, 3 flaky (`leave-guard-history.spec.ts:165`, `:204` and `:219` [tablet]). |
| E2E shard 4 [desktop] | failure: 681 passed, `:77` ✘. |
| New instances (12 = 4 cases × 3 widths) | `:67` ×2 and `:106`: 9 / 9 ✓ on attempt 1. `:77`: 3 / 3 ✘ (QLT-08). Existing `:45`, `:120` and `:166` ✓ at three widths. |
| Totals vs base | 2,735 passed + 5 flaky + 3 failed = 2,743 = 2,731 (base) + 12 new. Skipped 19 / 19 / 8 / 20 (base 19 / 19 / 20 / 8 by shard; the same set). None of the 5 flaky cases touch the session code; QA names them against the watches (DL-233). |

## Hand-off notes (round 2)
- Not mergeable on `96dd67dd`: the run is red (T2), and there are 2 Majors (T5). The label stays `review:quality-changes-requested`.
- Next head: I will re-read only the delta. The checks are QLT-07 (Stage 11b `/estimates/[code]` and `/queue` back to base, by hand), QLT-08 (`:77` green at three widths on attempt 1) and QLT-03 (the ordinal). The security points must stay as round 2 found them.

---

# Round 1 — `c3885ea5`

## Summary
The design meets DL-547 (3) on paper, and its security posture is sound.

- **Marker.** A tab that has been signed in writes a constant marker (`aqp-tab-signed-in` = `1`) into its own `sessionStorage`. It does this through a hashed inline script in the portal frame, and through the sign-in form just before `router.replace`.
- **Gate.** SCR-26 carries a hashed gate script. With no marker, the gate sends the tab to the plain sign-in screen. The address is the one `signInPathFor` already gives the card's "Sign in again" action.
- **Scope.** Nothing on DL-547's out-of-scope list is touched. That covers the 12 hours, the cookie, the Auth.js options, `session.ts`, `resolve-session-user.ts`, `readSessionState`, the API 401 path and `return-path.ts`.
- **CSP.** The hashes come from the exported constants, and there is no `unsafe-inline`.

**However, the run of record failed, and the cause is in the design, not in flakiness (QLT-01, Critical).** On `c3885ea5`, E2E shard 4 [desktop] failed the 3 new DEF-172 cases on the first try and on retry #1, with the same assertion as the red proof. The URL stays at `/masters/materials` (and at `/queue` for the second tab) for the full 15 s. The gate script never ran.

The reason is how the framework renders this page. `unauthorized()` is thrown by `(portal)/layout.tsx`, and there is no `loading.tsx` or Suspense boundary above it, so the interrupt escapes the Fizz shell. Next 16.4.5 then serves the empty `<html id="__next_error__">` shell, and the browser draws SCR-26 from the RSC payload after hydration. This is also why the response is 401. A `<script>` that React inserts on the client never executes. So the gate is never parsed as HTML, and the CSP hash, the address format and timing all play no part.

The unit tests passed because `renderToStaticMarkup(await Unauthorized())` is not what Next serves for an interrupt.

Other findings: a Minor security-hygiene gap in the gate's own address check (QLT-02), a Minor stale test comment (QLT-03), and three Info notes.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 1 |
| Major | 0 |
| Minor | 2 |
| Info | 3 |

## Checks Run (read only: no local build, test, Playwright or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Diff and scope | `git diff --stat origin/master...c3885ea5` | 9 files, +323 −10: `src/app/(portal)/layout.tsx`, `src/app/unauthorized.tsx`, `src/components/features/auth/sign-in-form.tsx`, new `src/lib/auth/tab-session.ts` and `tab-session-scripts.ts`, `src/lib/security/csp.ts`, `tests/e2e/session-ended.spec.ts`, `tests/unit/security-headers.test.ts`, new `tests/unit/tab-session.test.ts`. All inside DL-547 (3). The merge `c3885ea5` brings only `master`'s docs. |
| Out-of-scope files untouched | same diff | `src/server/auth/session.ts`, `resolve-session-user.ts`, `src/lib/auth/return-path.ts`, the Auth.js config, `src/proxy.ts`, API helpers, `playwright.config.*`, `tests/security/**`: **not in the diff**. |
| Red-first proof (T1) | run 47335731445, head `7b914d4b`, attempt 1, failure | 8 unit cases (`security-headers` exact `script-src`, plus 7 in `tab-session.test.ts`). E2E `session-ended.spec.ts:67` ×2 and `:77` ✘ at [mobile], [tablet] and [desktop], first try and retry #1. `git diff 75939e4e ec8c4a47` is empty, so the restore is exact. **Note:** the red failure is the same assertion the green head now fails (`toHaveURL` sign-in at `:70` and `:95`). The red proof was real, but no green has ever been shown. |
| **Run of record (T2)** | run 47341213229, head `c3885ea5`, `pull_request`, attempt 1 | **FAILED: void.** "Stages 1 to 11b" success. Shard 4 failure: `:67` (`expired-token`), `:67` (`old-sign-in`) and `:77` ✘ [desktop], first try and retry #1. `Expected pattern: /\/sign-in\?callbackUrl=%2Fmasters%2Fmaterials$/`, `Received string: "http://localhost:3101/masters/materials"` (34 polls in 15 s). `:77` fails at line 95 (the second tab), after its first-tab assertions passed. The same 3 cases fail at [tablet] (shard 3: 688 passed, 2 flaky `approve.spec.ts:312` and `:349` [desktop] (DEF-144 watch, not this PR), 8 skipped) and at [mobile] (shard 2: 680 passed, 19 skipped). Shard 1 passed. So the result is 9 of 9 new instances red at three widths. The existing `:45`, `:106` and `:152` passed. |
| Unit and bytes on the run | "Stages 1 to 11b" log | Vitest 586 / 12,780 and 765 / 18,684, versus the `master` push of `904011e9` (run 47337464294) at 585 / 12,754 and 764 / 18,658: +1 file and +26 tests, which is `tab-session.test.ts`. `security-headers.test.ts` 44 ✓. Stage 11b `/estimates/[code]` gzip **194,035 B**, the same as base (0 B added, ≤ 194,100 B, DL-541). |
| Base E2E for comparison | run 47337464294 | 681 + 680 + 679 + 691 = 2,731 passed, skipped 19 / 19 / 20 / 8. A green PR run should show 2,740 (+9). |
| Gate address check, probed | Node probe on the real script text from `c3885ea5` (scratchpad, no repo change) | Refused: `//evil.test/x`, `/\evil.test`, ` //evil.test`, absolute URLs, `javascript:`. Same-origin (safe): `/%2F%2Fevil.test`, `/%5Cevil.test`. **Accepted and leave the origin:** `"/\t/evil.test"`, `"/\n/evil.test"`, `"/\r/evil.test"` → `https://evil.test/` (QLT-02). |
| How Next serves an interrupt | `node_modules/next/dist/server/app-render/app-render.js` (16.4.5) `getErrorRSCPayload` (about line 1284) and the error-recovery branch (about line 2493) | A shell error that is an HTTP access fallback sets `res.statusCode` (401) and renders `errorShell = <html id="__next_error__"><head/><body/></html>`, plus the RSC payload. The tree has no `loading.tsx` (`git ls-tree`: only `not-found`, `forbidden` and `unauthorized` boundaries). |
| Inline-HTML sinks in `src` | `git grep dangerouslySetInnerHTML\|innerHTML` | 4, all constant text: the nonce bootstrap, early-tap, marker and gate. No user data. |

## Security checks
| # | Check | Result | Evidence |
|---|-------|--------|----------|
| 1 | Session not weakened | PASS | No server file on the auth path is in the diff. `requireUserOrRedirect` → `unauthorized()` is unchanged, and SCR-26 still answers 401 with nothing from the asked page (`:45` ✓ on the run). The marker is never read on the server and grants nothing: it only chooses between two signed-out screens. The API 401 test `:106` is unchanged and ✓. |
| 2a | Return path encoded and validated as before | PASS | `unauthorized.tsx:28` computes `signInPathFor(asked)` once, and the same value feeds the action `href` and `data-sign-in`. The output is always `/sign-in` or `/sign-in?callbackUrl=<encodeURIComponent(safeReturnPath(…))>`. The unit test checks `%3Fq%3Dsteel` and that hostile recorded addresses come out as bare `/sign-in`. `safeReturnPath` runs again on sign-in (`sign-in-form.tsx:102`). |
| 2b | Gate's own check | PASS today, hygiene gap | The only writer is the server, so no open redirect is reachable. The client check is a deny-list that misses `/<TAB\|LF\|CR>/host` (QLT-02). |
| 3a | CSP hashes from the exact text | PASS (moot while QLT-01 stands) | `csp.ts:48-53` uses `hashSource()` over the constants, as for `EARLY_INTENT_SCRIPT_SOURCE` (DL-091). Unit tests re-derive the hashes and pin the exact `script-src` with no `'unsafe-inline'`. The marker script in the portal frame is SSR'd normally, so its hash is live. The gate's hash is never exercised, because the gate never reaches the HTML parser. |
| 3b | Injection into the hashed script | PASS | The body is a compile-time constant (`JSON.stringify` of two constants). `data-sign-in` is outside the hashed text, escaped by React, read with `getAttribute`, and passed only to `location.replace`. There is no `</script` in either text (unit). |
| 4 | Fail-open, nothing leaks | PASS | No JS, `getItem` throwing, or no element or attribute: the card stays (unit). Storage errors are swallowed. The marker is a constant with nothing personal. Neither script reads a cookie or sends a request. Today the failure mode is itself fail-open: every tab sees the card, which is `master`'s behaviour. |

## Behaviour checks
| Check | Result | Evidence |
|---|---|---|
| Signed-in tab keeps the notice | PASS (trivially) | `:45`, `:152` and the first half of `:77` ✓, but only because the gate never runs. |
| New tab and new browser get plain sign-in | **FAIL** | `:67` ×2 and `:77` line 95 ✘ (QLT-01). |
| Sign-in form marks before `router.replace` | PASS | `sign-in-form.tsx:100` comes before `:102`. Unit source-order check. Behaviourally this is needed, because React does not execute an inline script it inserts on a client-side move. The same mechanism is what defeats the gate. |
| Client-side navigation | PASS (by design) | A soft move to SCR-26 happens only in a tab that rendered a portal page, and that tab carries the marker. |

## Tests
The unit tests are thorough at their layer: the marker, the gate in `vm` with 7 hostile addresses and blocked storage, the hashes, the rendered text and the page markup. But they test `renderToStaticMarkup` of the page component, and **Next never serves that HTML for an `unauthorized()` interrupt**. So 26 green unit tests could not see that the gate never reaches the parser. The E2E cases are the true proof, and they are well written: no change to `playwright.config`, retries, time-outs or waits; auto-waiting `toHaveURL` with defaults; and the existing cases changed only by a setup line and one title, as listed in the PR body. Gap: no case with a tab, LF or CR in the address (QLT-02).

## Scope and data
PASS. Inside DL-547 (3) (T4). No secrets, and no real paths, names or addresses (T9). "Refs #932" (T6). 0 B added to `/estimates/[code]` on Stage 11b.

## Findings
| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| QLT-01 | **Critical** | `src/app/unauthorized.tsx:31`; `src/lib/auth/tab-session-scripts.ts:24` | DEF-172; DL-547 (3) MUST; STORY-01.06 AC-3 | The gate is an inline `<script>` in a page that Next never sends as HTML. `unauthorized()` thrown in `(portal)/layout.tsx` escapes the shell, because nothing in between is a Suspense or `loading` boundary. Next 16.4.5 then serves the empty `__next_error__` shell with status 401, and SCR-26 is drawn on the client from the RSC payload. React does not execute `dangerouslySetInnerHTML` scripts it creates on the client, so the gate never runs. Run 47341213229: `:67` ×2 and `:77` ✘ [desktop] on attempt and retry, with URL unchanged for 15 s. | DEF-172 is not fixed: a new tab or browser still sees "Your session ended". The run of record is void (T2). Fail-open, so there is no security effect. | It is the developer's design, but one option that keeps every security property: move the gate into the card's own client code. A small `'use client'` gate rendered by `unauthorized.tsx` with the server-computed `signIn` as a prop reads `sessionStorage` in `useLayoutEffect` (before the card paints) and calls `window.location.replace(signIn)` after the allow-list check (QLT-02). Fail-open stays: no JS or a storage error leaves the card. Then drop `SESSION_ENDED_GATE_SCRIPT` and its CSP hash, since no inline script is needed, and check the chunk lands on SCR-26 only (Stage 11b `/estimates/[code]` unchanged). Keep the marker script and `markTabSignedIn` as they are. Tests: the existing E2E `:67` ×2 and `:77` are the proof. Replace the `renderToStaticMarkup` "script before the card" unit case with a test of the client gate (marker, no marker, blocked storage, hostile `href`). Before the run of record, the developer should confirm the served HTML of a 401 (for example `curl` on a CI step, or a one-off E2E `response.text()` check that `__next_error__` is the body) so the mechanism is evidenced. |
| QLT-02 | Minor | `src/lib/auth/tab-session-scripts.ts:24` (doc `:21`); `tests/unit/tab-session.test.ts:112` | coding-standards §5 ("use allow-lists"); DL-547 (3) "no open redirect" | The gate's address check is a deny-list on the second character. It accepts `"/\t/evil.test"`, `"/\n/…"` and `"/\r/…"`. The URL parser strips tab, LF and CR, so `location.replace` goes to `https://evil.test/` (probed on the real text). The doc comment ("only if it is a path of this portal") overstates the check. | **Not reachable today:** the only writer is `signInPathFor`, which always starts with `/sign-in`. But a hash-allowed script, or a client gate taking an `href`, is reusable by anyone able to inject markup or props, so it would become an open-redirect gadget. | Allow-list the sign-in path from the constant: `t === SIGN_IN_PATH \|\| t.startsWith(SIGN_IN_PATH + '?')` (in the inline text, via `JSON.stringify`, so the hash follows). Add `'/\t/evil.example'`, `'/\n/evil.example'`, `'/sign-inx'` and `'/queue'` to the hostile cases. All four are gone to by today's check, so they fail red-first. Fix it together with QLT-01, since the head must change anyway. |
| QLT-03 | Minor | `tests/e2e/session-ended.spec.ts:15-17` | coding-standards §8 | The header still says "Three tests, each at all three widths (nine entries)" and "The second test …". There are now 6 tests (18 entries). | It misleads QA's instance count under T2 and T8. | Update the count and drop the ordinal. Cross-reference: reviewer-standards. Fix with QLT-01. |
| QLT-04 | Info | `src/app/unauthorized.tsx:31-32` | — | With any gate (inline or client), the card may paint or be announced for a moment before the redirect. A `useLayoutEffect` gate runs before paint, which removes this. | Cosmetic. No page data is in the card. | Covered by the QLT-01 option. |
| QLT-05 | Info | `src/lib/auth/tab-session.ts:11` | DL-547 (3) | The marker is never cleared (for example on sign-out), and it is copied into a duplicated tab or a `window.open` with an opener. A tab that signed out and was later left with another session's dead cookie still shows the notice. | Both screens are signed out; only the words differ. | Optional after G8: clear it on sign-out. |
| QLT-06 | Info | `src/lib/auth/tab-session-scripts.ts:1` | — | "Server only" is stated but not enforced (`import 'server-only'`). | None: constants only. | Optional after G8. |

## Hand-off notes for master's merge ruling
- **Not mergeable on `c3885ea5`:** the run of record failed (T2) and QLT-01 is Critical (T5). Label: `review:quality-changes-requested`.
- On a new head: re-read the delta only. Check that QLT-01 is fixed (with green `:67` ×2 and `:77` at three widths on attempt 1 of a new run of record), that QLT-02 and QLT-03 are fixed, and that the out-of-scope list is still untouched. If the gate becomes client code, confirm the Stage 11b `/estimates/[code]` row stays at or below 194,100 B and that the CSP change removes only the gate's hash.
- The red proof stays valid for T1: the same 3 cases at three widths are red on `7b914d4b`. A new red run is not needed unless the tests change; if they do, it is master's call.
