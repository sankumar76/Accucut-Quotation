# Review Report — AQP-538 (DEF-172) — Combined security and quality (CLAUDE.md §9 (2))

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): sign-in is a critical area, DL-547 (b)) |
| Review round | 1 |
| Base…branch | `master...fix/AQP-538-session-ended-tab` (PR #937, Refs #932) |
| Commit reviewed | `c3885ea5` (merge of `master` `904011e9` into the branch; 0 behind) |
| Date | 2026-12-04 |
| **Verdict** | **REQUEST CHANGES** on `c3885ea5` (1 Critical: the fix does not work in the browser). The security design is sound, so on a new head this becomes APPROVE WITH COMMENTS if QLT-01 is fixed, the run of record is green, and the re-read of the delta finds nothing new. |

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
