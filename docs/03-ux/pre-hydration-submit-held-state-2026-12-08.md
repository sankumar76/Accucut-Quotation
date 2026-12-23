# UX ruling: the held look of a submit button pressed before hydration (DEF-205, AQP-572; DL-663 Q-2)

> **Status: as built, 2026-12-10 (QLT-10, severity Info).** The replay in sections 1 and 2 did **not** ship. The fallback of section 3 did: a submit button of a form in the server HTML is drawn disabled until the page is interactive (ADR-024 "As built", architecture v0.73, read on `master` `28c69084`). The text below is kept as written on 2026-12-08, as the record of the ruling. Where it differs from the build, this note governs:
>
> - **Superseded:** H-1 to H-7 and section 1.2 (the mapping of rule 11's bullets). No submit button has a held pressed look, an early-submit script or `aria-busy`, so rule 11 does not apply to it.
> - **Section 1.3's sentence is replaced** by one note to rule 7 of `ux-spec.md` section 7.3.1 (version 0.42), with a pointer from rule 11. What it says: a submit button of a form in the server HTML is drawn disabled until the page is interactive, with rule 7's plain disabled look (no `aria-busy`, no loading, no spinner, no new word, same size and place: F-1, F-2). A click, or Enter in a field, before then sends nothing and is not kept; the person presses again. Text typed or autofilled meanwhile stays in the fields and is what the first press after that sends. Forms drawn after hydration (every dialog) are never held (F-4). The change to enabled is one step with no colour fade (DEF-208, DL-669 (2)).
> - **Section 1.4, Engineer view: wrong as built.** Nothing is held and no replay runs the search. Its one field and no submit button leave nothing to disable, so the browser itself refuses the early implicit submission (the page policy's `form-action 'none'`, DL-663), and the typed text stays in the box (F-7, DL-663). The Lead and Admin bullet stands: three fields and no submit button, so Enter does not submit.
> - **Section 2, the announcement.** It stays a Minor follow-up. It no longer needs a change to a hash-pinned script, because there is none. The exact words "Your press is kept..." are void, because as built no press is kept. F-3's optional `aria-describedby` sentence, `This button works once the page has loaded.`, is the form the follow-up would take.
> - **Section 3, F-5:** the release never animates, for every user (DEF-208).
> - **Section 5, the note to the architect** is answered by ADR-024 "As built" (amendment 1, 2026-12-10).

| Field | Value |
|---|---|
| Author / date | ux-expert, 2026-12-08 |
| Asked by | The coordinator, on master's DL-663 (Q-2): confirm that the "visibly held" state is UX 7.3.1 rule 11's pressed look, say whether a screen-reader announcement is wanted while a press is held (R-2), and say if rule 11 does not fit a submit button |
| Read from | `docs/04-architecture/pre-hydration-form-submit-2026-12-08.md` (sections 2, 3, 4.3, 5, 8) and `adr/ADR-024`; `decision-log.md` DL-662, DL-663; `ux-spec.md` 7.3.1 (rules 2, 7, 11), SCR-25 and its accessibility paragraph; DEF-205; on `origin/master` `src/lib/ui/early-intent.ts`, `src/components/ui/button.tsx` (`enabled:aria-busy:` classes on all four variants), and the submit buttons of `sign-in-form`, `reset-password-form`, `forgot-password-form`, `change-password-form`, `customer-edit-screen`, `queue-filters` |
| Checked how | Code and documents read. **Nothing was run**: no browser, no local test (DL-629). The look is judged from the classes and the tokens in the spec; it has not been seen on a screen |
| Scope | Design only. No `src/` or `tests/` change. No new colour, token, class or visible word |

## In five lines

1. **Yes, the look fits.** A submit button held by the early-submit script shows rule 11's pressed look through classes `buttonVariants` already carries. Nothing new is drawn. The text of rule 11 names only overlay triggers, so I add one sentence to the spec (section 1.3). That is my edit, not a decision for master.
2. **An announcement is wanted but is a follow-up.** WCAG 4.1.3 treats a waiting state as a status message and `aria-busy` is not announced by every screen reader. SCR-25 accepted the same gap for the early-tap buttons. Exact words are in section 2. Rated Minor.
3. **The fallback has one real concern**: a disabled button cannot be focused. Accept it for the wait, with five conditions (section 3). The most important: never use the `loading` look for it, because a spinner would say work is under way when nobody pressed anything.
4. **Seven build requirements** (H-1 to H-7, section 1.2). The one most likely to be missed is H-2: clear the script's `aria-busy` after `requestSubmit` returns, so there is no frame at rest between the held look and the "Signing in" look. The combined reviewer can check them.
5. **Nothing for master** before the code PR merges.

## 1. Does rule 11's pressed look fit a submit button?

### 1.1 Form by form

The look is the **primary** variant's pending look, exactly as the early-intent buttons use for their variants: fill `--primary-pressed` #7F1616, text `--on-fill`, `--shadow-pressed`, no transition into it, on the first frame, keyed to `aria-busy="true"` on an **enabled** button. White on it is 10.35:1 (spec 7.3.1). The button keeps its size, place and label (0 px shift, no spinner, no new word), at 360, 768 and 1280 px alike. The 3 px focus ring shows with it.

| Form (SCR) | In the server HTML? | Submit control | Answer | Why |
|---|---|---|---|---|
| Sign in (SCR-01) | Yes | `Sign in`, primary, full width | **Yes** | The held look is the primary pressed look. A press by Enter in either field sets it too, because the script names the form's default submit button as the submitter (case 2) |
| Change password (SCR-23, `/account`) | Yes | `Change password`, primary | **Yes** | As above |
| Choose a new password (reset link, SCR-02) | Yes, when the link's token is valid | `Change password`, primary | **Yes** | As above |
| Forgot password (SCR-02) | Only when e-mail is on (`FEATURE_EMAIL`) | primary, full width | **Yes** | As above. CI draws it only in a component test |
| Edit customer (SCR-12) | Yes | `Save`, primary | **Yes** | As above. `Cancel` is a link and `Reset` is a separate button with its own rule 11 look; neither submits |
| Other forms in the server HTML (note rows 6 to 9: save a checkpoint, alert settings, assign, reassign) | Yes | primary `type="submit"` | **Yes** | Same button, same look |
| Dialogs (rows 12 to 31) and the part-inputs form (row 11) | **No**: drawn after hydration | primary or danger | **Not applicable** | The script holds only a form that was in the server HTML (DL-663 Q-1 (v)), so a dialog can never be held. Their own live look is unchanged: `loading`, disabled, spinner (rule 7). Should a form ever move into the first HTML, the danger variant has its `-pressed` look in the same classes, so nothing breaks. Row 11 has no submit button at all |
| Queue filter (SCR-03, `role="search"`) | Yes | **None** | **Not applicable: there is no button to hold** | See 1.4 |

Every form in the server HTML that has named fields (rows 1 to 5, 6, 8, 9) has a primary submit button, so every press that could put a value in a URL today gets a held look. Row 7 (alert settings) has a primary submit button and no named field.

### 1.2 How rule 11's bullets map to a submit button, and what the build must do

| Rule 11 bullet | For a submit button |
|---|---|
| Enabled, pressed look held | **Same.** Primary look, first frame, until the replay |
| `aria-busy="true"`, no `disabled`, no spinner, no new label, no size change | **Same.** The script sets `aria-busy` in the same frame as the press |
| A second press is ignored | **Same.** The script ignores a second press of the same form (A7): no second look, no flicker |
| Escape cancels | **Does not apply.** See H-6 |
| Success: the control leaves the pending state | **Differs.** The replay turns the held look into the form's normal live look (`loading`: disabled, spinner, present-tense verb: "Signing in", "Saving ..."). That is rule 7 and is what a live press shows today |
| Failure: back to rest, enabled | **Same, for a refusal by validation** (empty field, passwords that do not match). Hydration that never completes is section 2 |
| Why not disabled | **Same reasons.** In the fallback it is disabled on purpose (section 3) |

**Build requirements.** The §9 (2) reviewer can read these straight from the code and the unit tests.

- **H-1. One look, no new class.** The held look comes from `enabled:aria-busy:` on `buttonVariants`. No new class, token, colour, icon, label or spinner.
- **H-2. Hand-over without a gap.** At the replay, `aria-busy` that the script set is removed **after** `form.requestSubmit(...)` has returned, not before. If it is removed first, there may be one painted frame at rest between the held look and the `loading` look: a flicker that reads as a lost press. React sets `aria-busy` again for `loading` when it flushes, before the next paint. A unit test pins the order (remove after `requestSubmit`).
- **H-3. Focus is never moved by the script or the replay.** A button that had focus keeps it through the hold. After the replay the form's own code moves focus as it does for a live press (to a notice, to the first field with a message, or by leaving the page). No new focus rule.
- **H-4. Refusal returns to rest.** When the replay fails validation, the button is at rest, enabled and without `aria-busy`, and the form shows its usual error state with its usual focus move (SCR-01 and SCR-23 "Interactions"). The held look must not stay on a form that has refused the press.
- **H-5. Enter looks the same as a click.** Enter in a field sets the same held look on the form's default submit button (case 2 asserts `aria-busy` on it). If a form has no submit button, there is no look (1.4).
- **H-6. No Escape cancel for a submit.** Rule 11 lets Escape cancel a first open because opening a menu is cheap to undo. Sending the details the person typed is the thing they pressed the button to do, and Escape in a form is used for other things (closing a select, a dialog). Every form in the server HTML is also one that can be run again without harm: no approval, deletion or revert is among them, because those are all dialogs and cannot be held (section 1.1). If a form later arrives in the first HTML with a consequential action, this is to be asked again.
- **H-7. Reload clears it.** The hold is in the page only (DL-663 Q-1 (iii)). After a reload the form is at rest and the typed values are as the browser restores them; the person presses again. No notice is needed for this.

### 1.3 The rule's text

Rule 11 says "a control that opens an overlay by first loading its code ... is the one case where a button with `aria-busy="true"` is not disabled". Read literally, a submit button is not that. What it shares with them is the thing the rule is about: an early press that React has not seen yet, shown by a look keyed to `aria-busy` so it appears before React runs. I rule that **the mechanism and the look of rule 11 apply**, and that the spec text should say so. The sentence to add at the end of rule 11 (to be placed in `ux-spec.md` at the G8 records pass with a version row; I do not edit the spec ahead of the code PR):

> *Second case (DEF-205, added in version 0.42).* A submit button of a form that is in the server HTML also shows this pending look, held, when it is pressed before the page is interactive (a click, or Enter in a field). The early-submit script sets `aria-busy="true"` on it, and at hydration the press is sent once; the button then takes its normal `loading` look (rule 7). No Escape cancel, no new word, no size change. Forms drawn after hydration (every dialog) are never held.

### 1.4 The queue filter

It has **no submit button**, so there is no look to show and I do not invent one.

- **Engineer view.** One field (the search box) blocks implicit submission, so Enter submits the form natively. The script holds it and the replay runs the search when the page is interactive. While it waits, the typed text stays in the box and nothing else changes; the list is the server's list. That is the same as typing and not yet pressing Enter, so it is not misleading, and the search is not lost.
- **Lead and Admin view.** The search box and two date fields are three fields that block implicit submission, and there is no submit button, so by the HTML standard's rule Enter does not submit the form at all. No `submit` event is raised, so the script holds nothing, and an Enter before hydration does nothing. Nothing can leave the page and the text stays; the person presses Enter again. This matches master's acceptance in DL-663 ("L1 blocking an early Enter is acceptable, since no value can leave the page"). I read this from the HTML standard and the code, not from a browser.

## 2. Is an announcement needed while a press is held?

**Wanted, as a follow-up. Not a merge blocker. I rate it Minor.**

**Why it is wanted (WCAG 2.2 AA, 4.1.3 Status Messages).** A press that is kept and waiting is a "waiting state of an application", which 4.1.3 counts as a status message. It must be available to assistive technology without the focus moving. `aria-busy` on a button is a state, not a live region, and SCR-25 already says it "is not announced by every screen reader". So for a screen-reader user the held state is a visual cue only. The look itself is fine for 1.4.1 (the fill and the inset shadow, rule 2) and 1.4.11 (10.35:1). Focus (2.4.3, 2.4.7) is unaffected: it stays where it was and the ring shows.

**Why it is not a blocker.**
- It is the same gap SCR-25 accepted for the early-tap buttons (DEF-013, AQP-188 AC-10), and DL-663 already keeps new copy out of the PR (A10).
- The press is not lost, nothing is trapped, and the result is announced by what exists today: the button's own label change to the verb ("Signing in"), the notice that takes focus, or the new page.
- The wait is usually under a second or two. A screen-reader user is also the person least likely to press within it, because the page is read before it is used.
- No value leaves the page and no data is at risk because of it.

**What to build when it is picked up** (an edit to the hash-pinned script and to `GuardedForm`, so it is the architect's and the developer's, with a new ADR-024 line):
- One visually hidden status element inside each `GuardedForm`, **in the server HTML and empty**: `role="status"` (polite, atomic), class `sr-only`. A live region announces only a change to a region that already exists, so it cannot be added at the moment of the press.
- The script writes the line into it on the **first** press of that form only. A second press writes nothing, so nothing is read twice. The take at hydration empties it. Clearing is not announced.
- No `role="alert"`, no focus move, no visible text, and **no "page ready" announcement on every load** (it would be noise for everyone).

**Exact words** (follow-up, per DL-663; plain, says what happened, no blame, no technical word; "press" is the spec's own word, as in "press Approve and lock again"):

> `Your press is kept. It will go through as soon as the page has loaded.`

**Time-bound notice (R-2: the scripts never arrive).** Not wanted before G8. If the scripts do not load, the whole portal is dead (menus, the dialogs, every other form), so this is a site-level fault and not a form fault, and the early-tap buttons have the same limit today. A visible notice would need a timer inside the hash-pinned script. If the delivery lead later asks for one, this is a proposal for the words and the wait, not a decision: after **10 seconds**, a visible notice at the top of the form, `role="alert"` (the first-open failure's role, SCR-25), no timer to remove it:

> `This page is taking longer than usual to load. Your press is still kept. If nothing happens, reload the page and try again.`

## 3. The fallback: a submit control disabled in the server HTML until hydration

Pre-accepted by master (DL-663) if C-2 fails. It is acceptable for the wait, because the disabled look shows in the server HTML and Enter submits nothing while the default button is disabled. These are the concerns and what to do.

| # | Concern | What to do |
|---|---|---|
| F-1 | **A disabled button cannot take focus**, so a keyboard user tabbing from the last field skips it, and a screen reader in forms mode skips it. In browse mode it reads as unavailable | **Accept for the wait.** It is the only way to stop implicit submission without script. Do **not** use `aria-disabled` instead: it does not stop Enter, so the early press would be swallowed by the CSP with no sign (a silent loss, against A2). Keep the label unchanged, so it reads "Sign in, unavailable". At hydration the button becomes enabled and is focusable at once; nothing moves focus to it |
| F-2 | **Do not use the `loading` look.** The R-1 text in the note says "disabled, with the held look". `loading` is disabled, a spinner and a verb ("Signing in") | It must be the **plain disabled look of rule 7** (`disabled:bg-surface-2`, `disabled:text-ink-3`): no spinner, no verb. On every page load nobody has pressed anything, so a spinner would be a false statement (A2: never misleading). Rule 7 also means a held pressed look cannot be shown on a disabled button, so "held look" in R-1 has to be read as "the disabled look" (DL-663 says so) |
| F-3 | **Enter does nothing, silently, for a screen-reader user.** A sighted user can see the grey button | Accept (master pre-accepted). Optional follow-up with the same weight as section 2: `aria-describedby` on the button naming a visually hidden sentence that is present only in the server HTML: `This button works once the page has loaded.` It is read in browse mode and when the button is reached by the screen reader's own cursor |
| F-4 | **A form mounted after hydration (every dialog) must never be drawn disabled, not even for one frame.** If `GuardedForm` starts with "not live" and flips in an effect, a dialog's submit button would be disabled when the dialog opens. Radix moves focus into a dialog on open (the first control that can take it, or Cancel in an alert dialog), and a disabled control cannot take it, so focus could land somewhere new | The disabled state belongs to the **server render and the hydration pass only**. A form that mounts on the client later starts enabled. Developer's choice of mechanism; the proof is a dialog test that its submit button was never `disabled` |
| F-5 | **Every page with a form in the server HTML shows a grey button for a moment** on each load, at the three widths, then turns enabled (the note says so). Password managers that auto-submit after a fill cannot press it in that moment | Accept. There is no layout shift (same size, same place). The change is a fill change only, and **the release never animates, for every user**, not only under `prefers-reduced-motion`: it is one step from the disabled look to the enabled one (DEF-208, DL-669 (2)). A3 (autofill keeps working) is not touched: the fields are unchanged and the manager fills them; only an automatic press is lost, and the person presses once the button is enabled |
| F-6 | **Contrast.** A disabled control is exempt from 1.4.3, but the label should still be readable | Use the existing disabled look unchanged. No new colour |
| F-7 | **Queue filter** | No button to disable. Master has accepted the early Enter being blocked (DL-663). Nothing to build |

## 4. What must come to master before the merge

**Nothing for master before the code PR merges.**

Rule 11's look fits a submit button, so the condition in DL-663 Q-2 ("if ux-expert finds that rule 11 does not apply to a submit button, that comes to master before merge") is not met. The announcement and the time-bound notice are follow-ups, as DL-663 ruled.

For master's information, not a question and not needed before the merge:
- **Severity.** I rate the missing announcement **Minor**. Under CLAUDE.md §9 (3) only Blocker, Critical and Major findings are fixed in the hardening window. If the reviewer rates it higher, it moves into that window. It is the same gap that SCR-25 accepted for rule 11.
- **The spec text.** I will add the sentence in section 1.3 to `ux-spec.md` (version 0.42) at the G8 records pass. It changes no screen, token or colour.
- **If the fallback ships.** F-2 and F-4 are conditions on it, so that it meets "visibly held" without a false spinner and without a disabled dialog button. They are written here so the combined reviewer can check them.

## 5. Issues for other roles

- **solution-architect:** R-1 in the note says the fallback is "disabled, with the held look". Please read it as "the disabled look" (F-2). Also: ADR-024 could carry a one-line follow-up for section 2's status region (a change to the hash-pinned script).
- **developer / reviewer-quality (§9 (2) item list):** H-1 to H-5 and H-7 are checkable in the PR; F-2 and F-4 only if the fallback ships.
- **qa-engineer:** the E2E cases 1 to 4 already assert `aria-busy` on the submit button before release (note, section 7 (iii)). Nothing to add for this ruling. I have not seen the look on a phone; the check in rule 10's style (hold, then watch it hand over to "Signing in") can be added to the next device pass at G8.
