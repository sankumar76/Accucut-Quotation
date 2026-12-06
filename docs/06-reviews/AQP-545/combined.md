# Review Report — AQP-545 (DEF-179, the autosave's script retries once, then the notice) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security and quality, §9 (2)) |
| PR | #956 `fix/AQP-545-autosave-retry-notice` (draft). Red proof: draft #957, run 47470087859 |
| Rulings applied | DL-555 (3) (B) and (4); DL-560 (2) to (4); DL-563 (3) (QLT-06 to hardening); DL-575 (194,800 B) |
| Round 1 | head `fcc89ea9`, 0 behind `master` `739ee091` — https://github.com/sankumar76/Accucut-Quotation/pull/956#pullrequestreview-6209155652 — **REQUEST CHANGES** (0 Blocker, 0 Critical, 1 Major, 3 Minor, 3 Info) |
| Label | `review:quality-changes-requested` |
| Date | 2026-12-06 |

Finding IDs continue from the DEF-178 and DEF-180 reviews (`docs/06-reviews/AQP-544/combined.md`, `docs/06-reviews/AQP-546/combined.md`, QLT-01 to QLT-20). The same files and the same `ChunkGate` are involved, so the numbers stay unique across the family.

---

# Round 1 (head `fcc89ea9`)

## Summary
The hook gains `gaveUp`, which is set when the second try fails too. The effect stops on it, and "Try again" clears it. The autosave is now fetched with `needed = true`, and the danger notice is drawn from `gaveUp && editable`, never from `failed`. The behaviour matches DL-555 (B): one retry, no notice while the second try is in flight, the notice after it fails, and no loop. Typed values stay protected by the leave guard, the save on blur and Save draft.

The merge resolutions are correct. #967 (QLT-06) is implemented, and every check on run 47614535166 is green on attempt 1.

**The one Major is the page size.** Stage 11b reads 194,871 B, 71 B over DL-575's 194,800 B (QLT-21). Most of the 93 B the PR adds is the notice's sentence, which has to be on the first load. A trim of the PR's own code lines cannot recover 71 B, so this needs shorter words from the ux-expert or master's ruling on the ceiling. The code findings are only Minor or Info.

## AC conformance
| AC (PR body, DL-555 (B)) | Code | Test | Result |
|---|---|---|---|
| B1: asked for again once after a failed fetch, then the hook gives up | `use-lazy-component.ts:26`, `:33`; `estimate-workspace.tsx:133` (`needed` true) | `tests/unit/use-lazy-component-retry.test.ts` (2 asks, 3 under Strict Mode, never a loop, "Try again" asks once more) | Met |
| B2: no notice while the second try is in flight | `estimate-workspace.tsx:53`, `:171` (from `gaveUp`, never `failed`) | E2E `estimate-autosave-retry.spec.ts:30` (`:38`), plus a unit case (`failed` true, `gaveUp` false) | Met |
| B3: the notice after the second try fails; Save draft still there; no loop; one request after a refusal | same | E2E `:30` (`:43`, `:45`, the no-loop `toPass` at `:52`) | Met. On `master` it was red at the notice (`:41` in #957) at three widths, by mechanism. |
| B4: the second try comes, so there is no notice | same | E2E `:57` | Met in code, but the test is weak: it was **green on `master`** in #957 (QLT-24) |
| A read-only page shows no notice | `autosaveFailedNoticeDue` | `tests/unit/estimate-workspace-autosave-notice.test.ts` | Met |

## Checks run (round 1)
| Check | Result |
|-------|--------|
| Red proof, run 47470087859 (#957 = `master` plus the two E2E files) | `:29` red at [mobile], [tablet] and [desktop] on both attempts, at the missing notice (`:41`, "element(s) not found"): **red by mechanism**. `:55` (B4) was **green** at three widths (QLT-24). One flaky entry, `estimate-tree.spec.ts:484` [desktop] (DEF-176, not caused by this PR). |
| Hook unit test red on `master`'s hook | As reported in the PR body (the 3 give-up cases failed on `gaveUp`). Not re-run here (read only). |
| Run 47614535166 on `fcc89ea9`, attempt 1 | **SUCCESS, all six jobs green.** Unit: 13,026 and 18,946 tests passed. Shards: 701, 701, 714 and 700 passed. |
| New and touched E2E | `estimate-autosave-retry.spec.ts:30` and `:57` passed on attempt 1 at [mobile], [tablet] and [desktop]. All ten `estimate-leave-loading.spec.ts` cases passed on attempt 1 at three widths, with #967's `attempts >= 1` polls. |
| Flaky entries | 1: `estimate-review-tree.spec.ts:161` [desktop], ED-37, axe `document-title` on `html`. This is **DEF-161 finding 2** (known family), not caused by this PR. |
| Request log (`:30` [mobile]) | #1 the page's first try (refused); #2 the bundler's own repeat (refused, not counted); #3 the page's second try (held, then refused); #4 the bundler's repeat. The count of one request after a refusal holds. |
| Stage 11b `/estimates/[code]` | **194,871 B**, 71 B over DL-575's 194,800 B. `master` `739ee091` reads 194,778 B (run 47614095554), so the PR adds 93 B (QLT-21). |
| Merge resolutions (`eb342caa`) | `chunk-gate.ts`: #956's superset is kept and `isGuardChunk = '[data-part-form]'` is #966's. That literal exists only in `src/lib/estimates/leave-guard.ts:109` (`ROW_FORM_SELECTOR`). `hold` stays the default plan and `release()` still defaults to `pass`, so the leave-loading spec works unchanged. `estimate-texts.ts`: master's `LEAVE_GUARD_FAILED_TITLE` and `LEAVE_FIRST_LOAD_MESSAGE` are untouched, and only `AUTOSAVE_FAILED_TITLE` is added. `estimate-workspace.tsx`: one import line. **Correct.** |
| History handling (DL-487 to DL-489) | `leave-guard.ts`, `first-load-leave.ts`, `leave-entry-mark.ts` and `leave-registry.ts` are not in the diff. **No change.** |
| Security, NFR-002 | No secrets, no personal data; fixtures are invented. The notice carries no figure. Nothing reaches the server: client-only. |

## Findings (round 1)
| ID | Severity | File:line | Rule | Issue | Smallest fix |
|----|----------|-----------|------|-------|--------------|
| QLT-21 | **Major** (merge term; master's) | `src/components/features/estimate-workspace/estimate-texts.ts:105`; Stage 11b | DL-575 (194,800 B) | `/estimates/[code]` reads 194,871 B, 71 B over. The PR adds 93 B to the first load. Most of it is the 116-character sentence, which must be on the first load because it is shown when a chunk has failed. Inlining `autosaveFailedNoticeDue` or folding `gaveUp` would save a few bytes, not 71. | Shorter words from the ux-expert that stay true (DL-555 (3)), or master's ceiling ruling. Measure on the next run of record. |
| QLT-22 | Minor | `src/components/features/estimate-workspace/use-lazy-component.ts:26` | Preserve existing behaviour (CLAUDE.md §3); DL-555 (3) scope | `state.gaveUp` stops the hook for good. On `master`, a caller whose `needed` flips was asked again each time `needed` turned true. Two callers lose that: the blocked-parts summary (`estimate-workspace.tsx:127`, `review-tree-editor.tsx:106`, `needed = blocked !== null`). After two failures, no later blocked Calculate fetches the list until a reload. The server's sentence still shows, so nothing is lost, but the list's part links are gone. The delete dialog (`tree-panel.tsx:91`) is unaffected, because `tree.deleting` never returns to `null`. No unit case covers a `needed` that flips after giving up. | Let a new need try once more: `useEffect(() => { if (!needed) setState((s) => (s.gaveUp ? { ...s, gaveUp: false } : s)); }, [needed]);`, plus a unit case (needed, gives up, not needed, needed again: one more ask, then gives up again). The autosave's `needed` is always true, so its behaviour is unchanged. |
| QLT-23 | Minor | `src/components/features/estimate-workspace/estimate-workspace.tsx:171` (and the comment at `:49` to `:53`) | DL-555 (3) (B): the words are "true in every case" | The notice says "Press Save draft". Save draft is in the Calculate bar's own lazy chunk (`calculate-bar.tsx:6`, `:50`). A network fault that fails the autosave's script will often fail the bar's too. The page then shows "Press Save draft…" with no Save draft button, next to "The Calculate button could not be loaded. Reload the page to try again." The comment's claim that the button "is drawn only for an editable page" ignores that it can be missing. Values already save on blur, so the risk is the focused field's text, not a new loss path. | Ask the ux-expert for the both-failed case (one notice, or wording that does not name the button), and pass `Bar !== null` into the predicate. Add a unit row. |
| QLT-24 | Minor | `tests/e2e/estimate-autosave-retry.spec.ts:57` (and `:39`, `:72`) | DL-560 (3) (assert the outcome); test adequacy | B4 ("the second try comes, no notice") **passed on `master`** in #957 at three widths, so it proves nothing about the fix. On `master` the autosave never mounts and the case still passes. The `askedAgain === 1` counts were met on `master` too: in development the autosave shares the page's script with other lazy parts, and their own retries made the second request. B2 and B3 are proved by the notice (`gaveUp` needs two failures of the autosave's own fetch); B4 is not. | After `release('pass')`, show that the autosave is live. For example, type a value and keep focus, make the tab hidden (`visibilityState` hidden plus a `visibilitychange` event), and expect the part's save request (`flush('leave')`). It is red on `master`, where nothing is sent. |
| QLT-25 | Info | `tests/e2e/support/chunk-gate.ts:75` | Test stability | `install()` turns on CDP `Debugger.enable` with 32-deep async stacks for every gate, including the `hold` gates of the ten leave-loading cases. Only `refuse-first-try` needs the caller's stack. This adds overhead, and a `debugger;` statement in any page script would pause the page with nobody to resume it. All green today. | Turn on Debugger only when `plan.kind === 'refuse-first-try'`. |
| QLT-26 | Info | `estimate-workspace.tsx:167`, `:214` | Consistency | The guard's and the bar's failure notices are still drawn from `failed`, which is true while their second try is in flight: the premature state this PR avoids for the autosave. Out of scope (#950). | Switch them to `gaveUp` with #950. |
| QLT-27 | Info | PR body | Records | The body does not reference #967, which this head implements. The merge note about #952's add/add conflict is stale (#952 and #966 have merged and the conflict is resolved). The PR is still a draft. | Add "Closes #967", update the note, and mark it ready when master allows. |

## Judged as asked
1. **Correctness against DL-555:** one retry; the notice only after the retry fails (`gaveUp`); no loop, including under Strict Mode (3 asks). **No double save:** the autosave mounts once and asks the part forms through `gate.flush`, and the form sends a text already on its way only once (`use-part-form.ts:404`). **No silent loss:** a failed autosave is announced, and the leave guard, the save on blur and Save draft stay (but see QLT-23).
2. **Races:**
   - **A retry and a newer edit:** a value typed before the late autosave mounts stays dirty in the gate and goes on the first tick (`use-autosave.ts:58` checks `gate.isDirty()`). A tab hide during the retry window is not caught by the autosave, but the leave guard's `beforeunload` still is. That window is inherent and short.
   - **A retry and the leave guard:** the chunks are independent; the notice touches neither the registry nor history.
   - **A retry and "Try again":** `retry()` restarts cleanly. The `live` flag drops a stale answer.
3. **The merge resolutions** are right; `isGuardChunk` matches only the guard's chunk.
4. **Test adequacy:**
   - B3 is red by mechanism on `master`, green on the fix.
   - B4 is weak (QLT-24).
   - QLT-06 holds: both hand-over places (`:222` and `guardTakesOver` `:266`) poll `attempts >= 1` before `release()`. The ten leave-loading cases are green at three widths.
5. **Security and NFR-002:** clean.
6. **Bytes:** 194,871 B (QLT-21).
