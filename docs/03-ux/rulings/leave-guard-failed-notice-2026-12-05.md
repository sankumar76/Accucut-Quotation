# UX ruling: the "leave warning could not be loaded" notice, after the first-load fallback (QLT-03, PR #952)

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-05 |
| Asked by | The coordinator, for master's DL-563 (2), QLT-03 "conditional" |
| Applies to | `LEAVE_GUARD_FAILED_TITLE` in `src/components/features/estimate-workspace/estimate-texts.ts` (line 98 on `fix/AQP-544-leave-guard-autosave`), shown by `estimate-workspace.tsx` as a danger `Notice` when the guard's chunk failed |
| Read from | `docs/06-reviews/AQP-544/combined.md` (QLT-03), DL-563, the constant and `first-load-leave.ts` on the PR branch, the ux-spec content rules (plain words, British English, no blame, true in every case it can appear in) |
| Code touched by me | None. The developer changes the string and its comment |

## 1. The fault

The current words are `The warning before leaving could not be loaded, so leaving this page will not ask first. Save your work, or reload the page to try again.`

After #952, with the guard failed, the fallback stays installed. With something unsaved it asks (the browser's own question) for another part, Sign out, an in-portal link (DL-563 (1)), and a reload or closed tab. So "leaving this page will not ask first" is false for all of those. It is still true for one way only: the Back button, until the Back DEF is fixed. The notice also names a way out ("reload") that now asks.

## 2. Ruling: replacement words, for #952 (Back not yet covered)

Key `LEAVE_GUARD_FAILED_TITLE`, one string, same `Notice` (danger tone, same place, same role as built):

```ts
export const LEAVE_GUARD_FAILED_TITLE = 'The warning before leaving could not be loaded. Your browser will still ask before you leave with changes that are not saved, except with the Back button, which will not ask. Save your work, then reload the page to try again.';
```

Replacement for the comment above it (the old one, "until the page is reloaded, leaving does not ask", is false too):

```ts
/** The warning before leaving with unsaved changes (STORY-05.08) could not be loaded. The first-load fallback (DEF-178) still asks, in the browser's own question, for every way out except the Back button. Words ruled in docs/03-ux/rulings/leave-guard-failed-notice-2026-12-05.md. */
```

## 3. Why these words

- **True in every case.** "Your browser will still ask before you leave with changes that are not saved" covers another part, Sign out, links, reload, close and typing another address (all asked by the fallback or by `beforeunload`) without listing them. The list would go stale when the fallback changes. The one exception is named, because it is the one place the old sentence is still true and a person who loses typing was told nothing.
- **"Your browser", not "the portal".** The fallback's question is a plain browser `confirm`, not the portal's dialog. The words say whose question it is, so the person is not surprised by its look.
- **"Back button", not "history" or "navigation".** Plain words, the name on the browser.
- **"Save your work, then reload".** The old "or reload" offered reload as an equal choice. Reload now asks, and "OK" gives up what was typed. "Then" puts saving first and makes the order of safety visible. The notice still tells the person how to get the real warning back.
- **No blame, no jargon, British English, no new term.** Three sentences, each one job: what failed, what still protects, what to do. The tone stays danger: the real warning is missing and a way out is unprotected, which is what the tone says. No colour, token, role or place changes.
- **Length.** About 45 words. At 360 px it wraps inside the notice's full width, as the other notices do. The notice is `Notice`, so screen readers read it as built; the build already gives it its live role and nothing about that changes.
- **Not in the fallback's `confirm`.** `LEAVE_FIRST_LOAD_MESSAGE` is untouched: it is the same as the leave dialog's words and `estimate-workspace-leave-loading.test.ts` holds the two together.

## 4. Must it change again when Back is covered? Yes

When the Back DEF's fix lands (Back asks while something is unsaved), the exception clause is false and must go **in the same PR as the Back fix**. Final words then:

```ts
export const LEAVE_GUARD_FAILED_TITLE = 'The warning before leaving could not be loaded. Your browser will still ask before you leave with changes that are not saved. Save your work, then reload the page to try again.';
```

Its comment then reads: `... still asks, in the browser's own question, for every way out.`

Notes for that PR:
- Check the Back fix also covers Forward (the same history traversal). If it does not, the exception must read "the Back and Forward buttons, which will not ask" until it does. Do not drop the exception on Back alone if Forward still loses typing.
- Keep the danger tone for now. Once every way out asks, "warning" would be defensible (protection holds, only the nicer dialog is missing), but that is a tone change, not words, and is not ruled here. If wanted, ask the ux-expert in the hardening window.

## 5. If the in-portal link fix is not in the run of record

DL-563 requires it before the squash. If it were dropped, the string in section 2 is false for links, and the old string must stay (it errs on the safe side). Do not ship section 2 without the link listener.

## 6. Checks and what is not changed

- No test pins either string today (`git grep` of the branch's `tests/` for `will not ask first` and `LEAVE_GUARD_FAILED` finds nothing). The developer may add one assertion that the string contains `Back button` while Back is uncovered, so the Back PR must change it on purpose; optional.
- The notice is not described in `ux-spec.md` or drawn in the mock-ups today (no match for the old words), so there is nothing to bring in line there. DL-563 says "with ux-spec in the docs PR"; as there is no sentence to replace, this ruling is the record and no ux-spec version is bumped. If master wants a line in the spec's SCR-05 states, say so and the next version (0.39) carries it.
- No colour, token, role, place or state link changes.

## 7. Addendum (2026-12-05): Forward has the same hole, so #952 names both buttons now

The developer confirmed that the Forward button, when a forward entry exists, also leaves with no question while the guard is pending, and neither #952 nor the Back PR (AQP-546) covers it. Section 4 said the exception must name Back and Forward until Forward is covered. So the section 2 string is **replaced** for #952, and the same applies to its comment:

```ts
export const LEAVE_GUARD_FAILED_TITLE = 'The warning before leaving could not be loaded. Your browser will still ask before you leave with changes that are not saved, except with the Back and Forward buttons, which will not ask. Save your work, then reload the page to try again.';
```

```ts
/** The warning before leaving with unsaved changes (STORY-05.08) could not be loaded. The first-load fallback (DEF-178) still asks, in the browser's own question, for every way out except the Back and Forward buttons. Words ruled in docs/03-ux/rulings/leave-guard-failed-notice-2026-12-05.md. */
```

- **Why:** the exception is only true if it names every way out that still loses typing in silence. Leaving Forward out would repeat the QLT-03 fault, a notice that is partly untrue, in a way that hides a data-loss path.
- **When the exception goes:** the clause `, except with the Back and Forward buttons, which will not ask` is removed only in the PR that covers both buttons (section 4's final string). If a PR covers Back and not Forward, the clause stays and reads `except with the Forward button, which will not ask`. The section 4 note about checking Forward is now this rule.
- **Nothing else changes:** tone, place, role and the three-sentence shape are as in sections 2 and 3. Length is about 47 words.
