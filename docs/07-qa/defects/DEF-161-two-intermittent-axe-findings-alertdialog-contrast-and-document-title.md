# DEF-161: two intermittent axe findings on attempt 1: `color-contrast` on `.bg-danger` inside an alertdialog (`estimate-tree-names:425` [mobile]) and `document-title` on `html` (`estimate-review-tree:161`, ED-37 [tablet]); provisional Sev-3, product not excluded (a11y; Jira AQP-525, GitHub #891)

| Field | Value |
|-------|-------|
| Story / AC | AQP-488 / #811 (Row E-T, ED-37: axe at three widths with the toolbar in view, the '+' menu open, the delete dialog open and a conflict notice showing; NFR-017 / the UX spec's accessibility rules); AQP-521 (Send back to Engineer, #890) for finding 1's push |
| Severity | **Sev-3 Moderate, provisional.** Two single occurrences, each passing on retry. An accessibility finding that axe reports is a defect candidate until a reading shows the state never happens for a person |
| Priority | P3; hardening window; **a real defect (below AA) is fixed before G8** (master, relayed) |
| Type | **Finding 1: Test (re-typed 2026-12-01, the ux-expert's check). Finding 2: undetermined, product not excluded.** Earlier, for both: either a real intermittent state (a contrast below AA while a dialog fades in, or a page with no title between navigations) or a test that scans at the wrong moment |
| Status | **Open, 2026-12-01 (filed on master's DL-525 note (7)). Finding 1 (contrast) is a TEST flake per the ux-expert's check (fade-in from opacity 0; fix in the hardening window); finding 2 (`document-title`) stays OPEN for the route-title check.** |
| Jira / GitHub | [AQP-525](https://sankumar76.atlassian.net/browse/AQP-525) / [#891](https://github.com/sankumar76/Accucut-Quotation/issues/891) (labels bug, sev-3, ai-delivery, final-review; Jira also aiid-DEF-161, agent-qa-engineer, hardening-window, product-not-ruled-out, a11y). Relates to AQP-488 (#811), AQP-521 (#890) and DEF-160 (AQP-522). Searched first: JQL on `aiid-DEF-161`, 'color-contrast' and 'document-title' (only closed, unrelated Bugs), and a GitHub search: nothing |
| Found by / date | CI (two `master` pushes); read by qa-engineer, 2026-11-30 and 2026-12-01 |
| Environment | GitHub-hosted runner, Playwright Chromium, `next dev` (shard and project per finding below) |

## Finding 1: `color-contrast` on `.bg-danger` inside `[role="alertdialog"]`
`master` push `e8e579f6` (#890, CI **46538874231**), shard 1 [mobile] (draw 0.88): `tests/e2e/estimate-tree-names.spec.ts:425` ("the parts tree: names, kinds and a toolbar that moves nothing > TS-9, TS-10, TS-16: axe at the normal scroll position with a ...") **failed attempt 1 at 11.2 s**: `axe on [role="alertdialog"]`, one violation, `color-contrast`, node `.bg-danger` (`neighbours`: `.bg-danger`); the **retry passed (14.3 s)**. The same case passed at [desktop] (15.6 s) on that push and at [mobile] on the pushes before it.

## Finding 2: `document-title` on `html`
`master` push `ea14f694` (#879, CI **46465639814**), shard 2 [tablet] (draw 1.57): `tests/e2e/estimate-review-tree.spec.ts:161` (ED-37, "the parts tree on SCR-06, one check each > ED-37: axe finds nothing serious with the delete dialog open") **failed attempt 1 at 12.6 s**: one `serious` violation, `document-title`, node `html` (`expectNoAxeViolations`, `support/design-system.ts:108`); the **retry passed (16.0 s)**.

## What is not known
QA has not diagnosed either. Readings (hypotheses, not findings): finding 1 may be axe reading the danger button's colours while the dialog fades in (the contrast of a partly transparent surface); finding 2 may be a moment between two navigations in which the document has no title yet. Neither can be ruled in or out from the log (CI keeps no trace).

## The contrast half is a Test, not product (ux-expert's check, relayed 2026-12-01; test plan 0.3.204)
**Source:** `docs/03-ux/reviews/def161-contrast-2026-11-30.md` (the ux-expert's file, relayed by the orchestrator; it was not yet in this worktree when QA wrote this section, so QA has not read it). **Result (relayed):** every steady state of the danger button and the danger panels passes WCAG 2.2 AA: the danger button's default (white on #b3261e) 6.54:1, hover 8.96:1, pressed 14.67:1, and the danger panels 5.74 to 7.87:1. **No token change is needed.** **Likely cause:** the dialog panel fades in over 200 ms from opacity 0 (`dialog.tsx:30`, `globals.css:243`); below about 0.71 opacity the blended text contrast drops under 4.5:1, and `toBeVisible()` does not wait for the opacity, so axe scanned a half-faded panel. **So finding 1 (`color-contrast` on `.bg-danger`, `estimate-tree-names:425` [mobile]) is recorded as TYPE TEST (not product), a test-timing flake, fixed in the hardening window.** **Fix (the ux-expert's suggestion):** before the axe scan on an alertdialog, wait for `toHaveCSS('opacity', '1')` or for the panel's animations to finish (a wait on the state, not a sleep; no axe rule disabled; DL-404). **Proof:** the case passes attempt 1 at three widths on the fix PR's run and on the next two `master` pushes. **Finding 2 (`document-title` on `html`, `estimate-review-tree:161` ED-37) stays OPEN** for the route-title check (every route sets its title server-side); the Bug stays open, now for finding 2 only, and its Type for that half is still undetermined, product not excluded.

## More occurrences of the title half (qa-engineer, 2026-12-01; test plan 0.3.205)
`document-title` on `html` (one `serious` violation, axe in ED-37) failed attempt 1 and passed on retry **three times now**: (1) `ea14f694` `estimate-review-tree:161` [tablet] (CI 46465639814); (2) `master` push 26 `6c0917d1` `estimate-review-tree:148` [tablet] ("axe finds nothing serious with the '+' menu open", CI 46562713241, shard 2, 12.9 s, retry passed); (3) **#895's PR run 46584909134** `estimate-review-tree:148` [desktop] (14.3 s, retry passed, shard 4). **So it is no longer a single occurrence, and it is not tied to one width or one case: the route-title check (every route sets its title server-side) is the first step.** (The contrast half is a Test per the ux-expert's check.)

## Route (master, relayed)
1. **The ux-expert computes the token contrast for every dialog state** (the danger button on its surface, the fade-in, the hover and focus states, at the three widths). **If any state is below AA, it is a real defect, fixed before G8.** Otherwise it is a test fix: scan after the animation, or with reduced motion.
2. **Page title:** check that every route sets its title server-side (a route with no server-side title shows none until a client update).
3. A recurrence of either finding on `master` is read against this Bug (a second occurrence is a Sev-3 Test or Product Bug under the DL-294 line, as the case may be). No time-out, retry or rule change (DL-404); no axe rule disabled.

## Records
Jira AQP-525 and GitHub #891 created 2026-12-01 and cross-linked; test plan 0.3.203. CI logs read: runs 46538874231 and 46465639814.
