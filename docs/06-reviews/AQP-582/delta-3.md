# Review Report — AQP-582 (STORY-14.01 "Customer record and page") — Delta review 3

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), delta review under DL-747 after `delta-2.md` |
| Review round | 4 (delta 3) |
| PR | https://github.com/sankumar76/Accucut-Quotation/pull/1101 (draft) |
| Delta reviewed | `c1f047c5..87011440`, 4 commits: `1abbef7f` (tests first), `c459dfac`, `21f55386`, `87011440` |
| Base (`master`) | `4f1be5cd2cb84418c56a9954c7120e904094f7e7`, still the merge base: no rebase and no re-stamp |
| Delta size | 6 files, +156 / -52. One **shared** file (`src/components/shared/app-shell.tsx`, every portal page). No migration and no safety rule changed |
| CI (as relayed by the orchestrator) | Run 49173438054 on `1abbef7f` (tests only) confirmed paths A and C of SQR-29 in a browser: the address kept `?edit=1`, and no text was lost. Run 49183557324 on `87011440`: **all five E2E shards green at all three widths.** Stage 7 failed on the unzipper advisory only (DL-756), so **stages 8 to 11b are still unrun**: build, migrations, integration tests and coverage. I ran no CI wait |
| Spec | ux-spec 0.51 (`90177f71`): `?edit=1` read once on arrival and taken off the address; a reload of an open form shows the page read-only; "Fields given" confirmed |
| Date | 2026-12-13 |
| **Verdict** | **REQUEST CHANGES** (one Major, SQR-33, a 3-line test change; no Blocker or Critical) |

## Summary

**SQR-29 is closed.** The page reads `?edit=1` once and takes it off the address, so the page's own history entry and the guard's entry share one read-only address. `useOpensInEdit` keeps a page restored by Back or Forward read-only. The four tests ux-spec 0.51 asks for are present and green at three widths. **SQR-25 is closed** by ux-spec 0.51.

The `app-shell.tsx` change is safe in itself, but it has a small focus side effect on the guarded path (SQR-34) and no test of its own.

**One Major (SQR-33):** `use-edit-in-address.ts` calls `useSearchParams` from a file named so that the rule in `customers-error-pages.test.ts` does not see it. **That sidesteps the rule; it does not meet it.** The read itself is legitimate, so the test must say so explicitly.

There are also two new Minor findings, about what the router still holds:
- SQR-31: a refresh after a Save may write `?edit=1` back to the address. One assertion settles it.
- SQR-32: the Added notice probably shows again when its entry is restored by Back or Forward.

| Severity | Open after this delta |
|---|---|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (SQR-33, new) |
| Minor | 6 (SQR-16 #1103, SQR-19, SQR-26; new SQR-31, SQR-32, SQR-34) |
| Info | 5 (SQR-23, SQR-24, SQR-27, SQR-28; new SQR-35) |

Closed in this delta: SQR-29 (Major), SQR-25 (Minor), SQR-30 (Info).

## 1. SQR-29: closed

| Path | Before (delta 2) | Now, at `87011440` | Evidence |
|---|---|---|---|
| **A**: Save, Edit again, type, Back | The page's own entry kept `?edit=1`, and a traversal onto it could draw another page | Both entries have the plain address from arrival onward. The strip runs once, in the arrival effect (`use-customer-page.ts:105-107`); `dropEditFromAddress` is deleted (it was called in `leaveEdit` and after Save). Back lands on an entry with the same address and asks. A restored page opens read-only (`useOpensInEdit`) | E2E "SQR-29: after a Save, Edit again, typing and Back asks …; Keep editing keeps the text and the address has no ?edit=1" (`customers.spec.ts:638`), green at three widths |
| **B**: refresh strips `GUARD_MARK` | At the next dirty edge, `committed()` while armed made a `go(-1)` step | `mustTellGuardAddress` is kept. Since the address no longer changes after arrival, a `committed()` re-reads the same address and `ensureAddressed` finds nothing to do | Unit "SQR-29: a refresh after the Save strips the guard's mark …: no go(-1) is queued, nothing is asked, and the address stays read-only". **This model assumes the refresh writes the plain address. See SQR-31** |
| **C**: Save, side menu, Back | Opened the form again (`?edit=1`) | Opens read-only at the plain address | E2E "SQR-29: after a Save, the side menu and then Back open the customer read-only, with no ?edit=1" (the line 673 case), green |
| ux 0.51 test 1: the pencil opens the form, and the address is plain | — | `openByPencil` asserts both | E2E helper, and the updated assertion in the list test at :135 (moved from "URL has `?edit=1`" to "URL is plain", the ruled change, not a weakening) |
| ux 0.51 test 2: a reload of an open form shows read-only | — | Present | E2E "SQR-29: the form opened by the pencil leaves the plain address; a reload … shows the page read-only; the pencil opens the form again" |
| ux 0.51 test 3: Save, Edit, type, Back, Keep editing keeps the text | — | Present (path A) | as above |
| ux 0.51 test 4: Back to the page after a Save is read-only | — | Present (path C) | as above |

The unit model (`leave-guard-customer-page.test.ts`): the "Cancel takes `?edit=1` off the page's own entry" case is replaced by "typing with no guard entry on top arms with one entry". That follows the removal of `dropEditFromAddress`, and the arming assertion is kept. A refresh case and an `opensInEdit` truth table are added. No assertion is loosened.

## 2. `app-shell.tsx` (shared, every portal page)

`app-shell.tsx:85-93`: `drawerPath` state, adjusted during render when `usePathname()` changes: `setDrawerPath(pathname); setMenuOpen(false)`.

- **Render-time `setState` is safe.** This is React's documented "adjust state when a prop changes" pattern. It is guarded by `drawerPath !== pathname`, so it settles in one extra render and cannot loop, and it sets only this component's own state. It runs on the client only (`AppShell` is a client component), and StrictMode's double render gives the same result.
- **Same-path navigations are unchanged.** A change of search or hash does not change `pathname`, so it does not close the drawer. The link handler `chooseLink` still closes it, exactly as before, for every link it sees. Nothing that relied on the drawer staying open across a path change exists: before this change, every path change through the drawer already went through `chooseLink`.
- **The guarded path is the new one:** a link the leave guard takes in the capture phase, so `chooseLink` never runs. The drawer now closes when the path changes, which fixes the drawer left open over the next page. This was the phone and tablet failure.

### SQR-34: Minor (new): on the guarded path, focus goes to the menu button, not the page title

- **Where:** `app-shell.tsx:110-120`; `use-focus-title-after-navigation.ts:26-42`.
- **Issue:** `titleFocus.onNavigate(href)` is called only by `chooseLink`. When the guard takes the click, `leavingPage` is never set. So when the path changes and the drawer closes, `returnFocusToMenuButton` does not see a prevented event and moves focus to the menu button, taking it from the new page's title that the route effect focused. This happens only on a phone or tablet, when leaving a dirty form through the drawer, and only after "Leave without saving".
- **Impact:** a keyboard or screen-reader user lands on the menu button instead of the new page's heading. QLT-02's rule for the drawer is not kept on this one path. Nothing is lost.
- **Fix:** in the render-time branch, also call `titleFocus.onNavigate(pathname)` (or set a "closed by navigation" ref that `returnFocusToMenuButton` reads), so the close leaves focus with the title:
  ```ts
  if (drawerPath !== pathname) { setDrawerPath(pathname); if (menuOpen) closedByRoute.current = true; setMenuOpen(false); }
  // in returnFocusToMenuButton: if (closedByRoute.current) { closedByRoute.current = false; event.preventDefault(); return; }
  ```
- **Tests:** there is no unit test of `AppShell`. The drawer is covered by E2E (the QLT-02 and QLT-56 cases, which were green in run 49183557324), and the new close-on-path behaviour only by the SQR-29 path C case. Add one E2E at phone width: open a dirty customer form, open the drawer, choose a page, "Leave without saving"; then assert the drawer is closed **and** focus is on the new page's `h1`.

## 3. `use-edit-in-address.ts` and the `useSearchParams` rule

### SQR-33: Major (new): the hook is named so the guard test cannot see it

- **Where:** `src/components/features/masters/use-edit-in-address.ts:3, 13-15`; `tests/unit/customers-error-pages.test.ts:46-54`.
- **The rule:** "no customer file uses `useSearchParams` …". Its filter is `^(customer-.*\.tsx?|use-customers\.ts|use-customer-page\.ts)$`, and its purpose (QLT-03) is that the Added notice is never read from the address on the client. The new hook is a customer file by every measure except its name. Its comment says it was put in a file of its own *because* of that test.
- **Ruling:** **not acceptable as is.** The read itself is legitimate: it reads `edit` only and cannot make the Added notice appear. But a guard test that a file escapes by its name no longer guards anything. The next `use-customer-*.ts` hook that reads `added` would pass it too.
- **Fix (test only, before merge):** bring the file into the rule, and allow exactly one read, explicitly:
  ```ts
  const files = readdirSync(MASTERS).filter((f) => /^(customer-.*\.tsx?|use-customers?.*\.ts|use-edit-in-address\.ts)$/.test(f));
  // …
  const reads = source.match(/useSearchParams\(\)(\.get\('[^']+'\))?/g) ?? [];
  if (file === 'use-edit-in-address.ts') expect(reads).toEqual(["useSearchParams().get('edit')"]);
  else expect(source, file).not.toMatch(/useSearchParams|customerCreatedNotice/);
  expect(source, file).not.toMatch(/get\('added'\)/);
  ```
  Widening the filter to `use-customer*` is also what keeps the next hook in scope.
- **Build note:** a `useSearchParams` call needs a Suspense boundary only on a statically rendered route. This page is dynamic (role check, database read), so it is fine. But `next build` has not run in CI on this PR (SQR-28), and that is where a mistake here would show.

## 4. The tablet reload, and what the router still holds

The developer's cause for `c459dfac` is right. I checked it in Next 16.4.5's patched `history.replaceState` (`node_modules/next/dist/client/components/app-router.js:302-313`): a call whose state has `__NA` goes straight to the browser, and `applyUrlFromHistoryPushReplace` is not called. So the router keeps `?edit=1` (and `?added=1`) as its canonical URL until the next traversal. `87011440` relies on this on purpose (comment at `use-customer-page.ts:99-104`).

### SQR-35: Info (new): the cause of the tablet reload is not proven

Reverting the `replaceState(null)` strip removes the trigger. The state-preserving strip is what all three widths now test green. So the revert is enough for merge. The cause is still unknown, so it should be recorded as a follow-up, not forgotten: a GitHub `follow-up` issue that holds run 49180298381 and the failing case. A restore of the page is covered by the path C test at three widths, so I see no extra restore risk beyond SQR-31 and SQR-32.

### SQR-31: Minor (new): a refresh after a Save may write `?edit=1` back to the address

- **Where:** `use-customer-page.ts:204` (`router.refresh()` after a Save or reset); `next/dist/client/components/router-reducer/reducers/refresh-reducer.js:58-79` (a refresh navigates to `state.canonicalUrl`); `app-router.js:95-111` (on commit, `HistoryUpdater` writes `canonicalUrl` to the current entry, and keeps custom state only when `preserveCustomHistoryState` is true).
- **Issue:** the router was never told the address was cleaned. So the refresh after a Save navigates to, and on commit may write back, `…?edit=1` (or `…?added=1`). That can also drop `GUARD_MARK` from the current entry. If it happens, ux-spec 0.51's "the page's own entry is the read-only address" is broken until the next traversal. A reload after a Save would then open the form (`useOpensInEdit`: payload and address both say `edit=1`), or show "was added" again.
- **Why only Minor:** the evidence leans against it. Path A (Save, then Edit, type, Back, text kept) would fail if the refresh both rewrote the address and dropped the mark before the typing, and it is green at three widths. `pre-hydration-submit` :149 reloads after a Save and sees read-only text, also green. But neither test waits for the refresh to land before it checks, so both may be racing it. The unit model writes the plain address by assumption.
- **Fix:** none, if a test shows it does not happen. Otherwise call `router.replace(pathname, { scroll: false })` instead of `router.refresh()` after a Save, so the router learns the plain address in the same step.
- **Test:** in the SQR-29 path A case, after "was saved", wait for the refresh's RSC response (`page.waitForResponse((r) => r.url().includes('_rsc'))`, or `networkidle`). Then assert `toHaveURL(plain)`, `page.evaluate(() => typeof history.state?.[GUARD_MARK])` is `'string'`, and that a reload shows the page read-only.

### SQR-32: Minor (new; the same shape as the stale-edit payload): the Added notice may show again on Back or Forward

- **Where:** `customer-new-screen.tsx:71` (`router.push(…?added=1)`); `[id]/page.tsx:36` (the notice is built on the server from the query); `use-customer-page.ts:68, 84, 105-107`.
- **Issue:** the developer showed in `c459dfac` that a page restored by Back or Forward is drawn from the payload of its first arrival. For an added customer that payload carries `initialNotice`. Take the path New customer → Add (push `?added=1`, then strip) → side menu → Back. The restored page gets the notice again, and focus is moved to it (`noticeFocus` starts at 1). The edit case got `useOpensInEdit`; the added case did not.
- **Impact:** the Admin is told "<name> was added. …" a second time, with focus taken to it, on a page they only returned to. The words are misleading, and nothing is written twice.
- **Fix:** the same guard as for edit, which can only suppress the notice, never create it: show `initialNotice` only when the router's address also has `added=1`. That needs the SQR-33 test to allow `get('added')` in the one hook for this purpose. Or take the notice from a one-shot client flag (`sessionStorage`, keyed by customer ID, cleared on read), as the rule wants.
- **Test:** E2E: add a customer, see the notice, side menu, Back. The notice is not shown, and focus is on the `h1`.

## 5. Open items

| ID | Severity | Status |
|---|---|---|
| SQR-16 | Minor | Open as agreed: GitHub tech-debt #1103 |
| SQR-19 | Minor | Open: manual Firefox `:active` check of the bar's buttons and Add phone number, before G8 |
| SQR-23, SQR-24 | Info | Left as agreed |
| SQR-25 | Minor | **Closed**: ux-spec 0.51 confirms "Fields given" in SCR-16 |
| SQR-26 | Minor | Open: a failed read on opening shows `error.tsx`, not the list with its own error. Hardening window unless the ux-expert rules otherwise (0.51 did not rule on it) |
| SQR-27 | Info | Open (owner action): count-only query for legacy control or format characters in phones and names |
| SQR-28 | Info | Open: stages 8 to 11b have not run on any head of this PR since the first fixes (build, migrations and drift, integration including INV16 to INV19 and the resync, coverage, JS budget). **They must be green on the head that merges.** This now also covers the `useSearchParams` build check (SQR-33) |
| SQR-29 | Major | **Closed** (section 1) |
| SQR-30 | Info | **Closed**: no recurrence of the Add flake in two later full E2E runs (49169647530, 49183557324, as relayed) |
| SQR-21 | Info | Left as agreed: owner actions go to the Dev Record at merge |
| SQR-31, SQR-32, SQR-34 | Minor | New, above |
| SQR-33 | Major | New, above |
| SQR-35 | Info | New, above: follow-up issue for the unproven tablet reload |

## 6. New Blocker, Critical or Major from the fixes

SQR-33 (Major) only. It is a test-integrity matter with a test-only fix. Nothing in `src/lib/estimates` changed in this delta. The AppShell change has one Minor focus effect (SQR-34) and no regression for same-path navigations.

## Issues for other roles

- **developer:** SQR-33 (before merge); SQR-31 assertion; SQR-32; SQR-34; SQR-35 follow-up issue.
- **ux-expert:** SQR-26 is still unruled; SQR-32 (confirm the Added notice must not show again on Back or Forward).
- **orchestrator / master:** SQR-28: no merge without stages 9 to 11b green; SQR-21 and SQR-27 in the Dev Record.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-582/delta-3.md`
- Jira / GitHub updates: none (the orchestrator relays). CI results from the orchestrator's message; no CI wait of mine. I read `node_modules/next` 16.4.5 in the cr04-s1 worktree, read only
- Open questions: SQR-26, SQR-32 (ux-expert)
- Risks raised: none new
- Recommended next agent: developer, for SQR-33 (a test change), ideally with the SQR-31 assertion and SQR-34 in the same push, then delta review 4 of that commit only
- Verdict: **REQUEST CHANGES**. Open: Blocker 0, Critical 0, Major 1 (SQR-33), Minor 6 (SQR-16, SQR-19, SQR-26, SQR-31, SQR-32, SQR-34), Info 5 (SQR-23, SQR-24, SQR-27, SQR-28, SQR-35). Closed this delta: SQR-29, SQR-25, SQR-30.
