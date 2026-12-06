# Review Report — AQP-547 (DEF-181) — Combined security and quality (CLAUDE.md §9 (2), narrow)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (combined security-and-quality review, §9 (2): Engineer cost visibility, NFR-002) |
| Review round | 1 (narrow read, as briefed) |
| Base…branch | `master...fix/AQP-547-approve-engineer-no-price-probe` (PR #962, draft) |
| Commit reviewed | `0ddf82bf` (0 behind `master` `bb719000`) |
| Date | 2026-12-05 |
| **Verdict** | **APPROVE WITH COMMENTS** |

## Summary
The PR changes tests only. It adds the timer-free NFR-002 probe (a), `tests/e2e/approve-engineer-no-price.spec.ts:132` and `:145`. It moves the Engineer's half of `approve.spec.ts` "locks the estimate" into a case of its own, `approve.spec.ts:356`. It also adds a spec-local warm-up, an evidence hook for failures, the forbidden-list helper and 10 Vitest cases for that list.

The probe really fails on a leak. On the throwaway plant #961 (run 47539845272, `c267bdfc`), both new cases were red at all three widths. The assertions that caught the plant are the scanner assertions at `:142` and `:167`, each `expect(scanResponses(...).map(describeFinding)).toEqual([])`. The PR's files on `c267bdfc` are byte-identical to the head, so the warm-up was present when the plant was caught.

The split keeps every original assertion. One existing assertion pair was moved ahead of the wait for the notice. That move makes the pair weaker on its own, but the new byte checks and probe (a) cover the same ground. It is recorded as QLT-01, a Minor finding.

The run of record 47600710910 is green on attempt 1, with 0 failed and 0 flaky entries in all four shards. Stage 11b measures `/estimates/[code]` at 194,045 B, unchanged.

There are two Minor findings and three Info notes. None blocks the merge. QLT-02 (the PR body is a placeholder) must be closed before the PR leaves draft.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 2 |
| Info | 3 |

## Checks Run (read only: no local build, test or browser, as briefed)
| Check | Evidence | Result |
|-------|----------|--------|
| Test-only diff | `gh pr view 962 --json files`: the 6 files are all under `tests/` (`tests/e2e` ×4, `tests/security` ×1, `tests/support` ×1). No `src`, config, CI, timeout, retry or `playwright.config` change. | Pass |
| Split keeps every assertion | `bb719000:approve.spec.ts:338-345` compared with `0ddf82bf:approve.spec.ts:356-370`. Status 200 (`:358`), "Approved and locked." visible (`:369`), `48,271.37` count 0 (`:367`), "Approved Quote Price" count 0 (`:368`) and `#calculate-button` count 0 (`:370`) are all kept. The Lead half (`:316`) keeps every Lead line unchanged. Added: three byte checks on the document (`:363-365`). Changed: the order (QLT-01), and the Engineer half now starts from an API approval (`approvedEstimate`, the same `POST /approve`). The UI approval is still exercised by the Lead half. | Pass (QLT-01) |
| Probe fails on a leak | Plant #961: the treatment options carried `plantedLeak: '48271.37'` (`src/server/views/part-form-bodies.ts`, `schemas/options.ts`). Run 47539845272, attempt 1: `:132` and `:145` red at [mobile], [tablet] and [desktop]. `:132` failed at line 142 with 2 findings, "GET /api/v1/options/treatments (fetch, intercepted): the Approved Quote Price (plain digits) found as "48271.37" in the body". `:145` failed at line 167 with "GET options/treatments (API, Engineer): … found as "48271.37" in the body". | Pass |
| Plant is the code under review | `git diff c267bdfc 0ddf82bf` over the PR's 6 files: no difference. The only extra on #961 was the 2-line `src` plant. #961 is CLOSED. | Pass |
| Payload paths NFR-002 cares about | `:132` covers the page HTML and the decoded RSC payload inside it, the `RSC: 1` fetch of the same address, tree, form and every part. Every fetch the page itself makes is intercepted by the context recorder; this is what caught the plant. Costs must be 403. Floors keep "found nothing" meaningful (`:108-123`): no unreadable bodies, the locked page, a payload present, at least parts+3 JSON bodies read, and every Engineer call a 200. `:145` covers both option lists, plus costs 403 with `Cache-Control: private, no-store`. Scripts and CSS are skipped by design and crawled by `canary-scan.spec.ts`. Node costs, the costs page and export are covered by `canary-scan.spec.ts:591-606`. The Vitest list proves detection in HTML, the flight payload (including a value split across two pushes), JSON and RSC: 10/10 passed in Stages 1 to 11b. | Pass (QLT-03) |
| Warm-up hides no failure | `warm-engineer-routes.ts:15-26` uses an Engineer and a context of its own, makes plain GETs and asserts nothing. A throw fails the hook, and with it every case in the file, so the failure shows. The cases repeat every request and assert on it. The warm-up was present in the red proof and both cases still went red. | Pass |
| Dropped export calls | They were never in an existing spec: the `approve.spec.ts` diff removes no export line. Engineer export refusal remains in `export-refusal.spec.ts:141-143`: `GET /export` is 403 for the Engineer after Recalculate, and 401 without a session. It also remains in `canary-scan.spec.ts:598-603`: `export` and `export-summary` are 403 with the fixed problem body, no `Content-Disposition` and no `PK` bytes, and the export page is 403 (`:605-606`). The refusal is by role, not by state, so an approved estimate needs no extra case. | Pass |
| No real rates or personal data (public repo) | Literal values in the added lines: `48271.37` (the existing `APPROVED_PRICE`, `approved-estimate.ts:26`), `9254.60`, `1250.00`, `12.50`, `100.00` and `₹ 40`, all invented. The host is `portal.example.test` and the code is `Q-0000-0001`. No e-mail address, name or real rate. The evidence hook prints counts only (`engineer-page-evidence.ts:30-32`); the HTML attachment holds disposable test data only. | Pass |
| Run of record | 47600710910 on `0ddf82bf`, attempt 1, success. Shards 1 to 4: 692+692+705+692 passed, 21/21/8/20 skipped, **0 failed, 0 flaky**. No `[AQP-547 evidence]` line in any log, as expected for green. | Pass |
| New and split cases, attempt 1 | `:132`: mobile 11.2 s, tablet 15.7 s, desktop 17.5 s. `:145`: 5.6, 5.3 and 8.5 s. `approve.spec.ts:356`: 7.5, 12.0 and 10.1 s. `approve.spec.ts:316`: 12.1, 21.7 and 21.7 s. All passed first time, against the 30 s budget. | Pass |
| Stage 11b | Job 145928034414: `/estimates/[code] gzip 194,045 (194.0 KB) limit 200,000 headroom 5,955`, unchanged and within the DL-547 hand-read of 194,100 B. Vitest: 590 files and 12,940 tests passed. | Pass |

## Findings
| ID | Severity | File:line | Rule | Issue | Impact | Suggested fix | Test |
|----|----------|-----------|------|-------|--------|---------------|------|
| QLT-01 | Minor | `tests/e2e/approve.spec.ts:367-368` | Test adequacy (an existing assertion's strength) | The two `toHaveCount(0)` lines now run **before** `toBeVisible` on the notice (`:369`). A `toHaveCount(0)` passes on its first poll, so these lines no longer prove anything about a page that has finished drawing. In the old order, the notice wait came first. | On their own, the two lines would miss a price that client code draws after hydration. That gap is covered: `:363-365` read the server's document as bytes, and probe (a) `:132` reads every response the page receives. No leak goes unseen. The lines are now weaker than they read. | Keep the byte checks first, and move the DOM counts back after the notice: `:363-365`, then `await expect(page.getByText('Approved and locked.', { exact: true })).toBeVisible();`, then the two `toHaveCount(0)` lines. Or leave the order as it is, and say in the comment at `:364` that the DOM counts are a secondary check. | A plant that renders the price on the client only after the tree fetch. Probe (a) already catches it (the #961 plant was of this kind). |
| QLT-02 | Minor | PR #962 description | CLAUDE.md §7.1 (Dev Record is the PR description); DL-547 ("Refs #" only) | The body reads "Draft. Body is being completed (red proof from the throwaway PR #961 is running)", and the PR is a draft. | There is no Dev Record at merge: no red-proof link, no run of record, no AC/test map. | Before the PR leaves draft, fill the PR template. Include the red proof #961 / 47539845272 (`c267bdfc`), the run of record 47600710910, Stage 11b at 194,045 B, and `Refs #` (no closing keyword). | n/a (process) |
| QLT-03 | Info | `tests/e2e/approve-engineer-no-price.spec.ts:132`, `:145` | Plant validity | The end-to-end plant put the price in one route (`options/treatments`). Detection in the page HTML, the flight payload and the tree, form and part JSON is proved at unit level (`tests/security/approved-price-forbidden.test.ts`). It is also proved by the shared recorder and scanner path, whose own control is `canary-scan.spec.ts`. The HTML stayed clean, so `approve.spec.ts:356` could not, and should not, catch this plant. | None: the wiring (recorder, then scanner, then a named failure) is proven, and the path is common to every recorded response. | None needed. A second plant in the tree JSON would only repeat what the unit cases already show. | — |
| QLT-04 | Info | `tests/support/approved-price-forbidden.ts:16-31`; spec `:134-139` | Silent degradation | A calculated total with fewer than 4 whole digits is left off the list. This is reported only as a test annotation, which a CI log does not show. The price and its name are always on the list. | If the fixture's total were short, the "no calculated total" part of `:132`'s title would rest on nothing, and nobody would notice. I could not see the annotation in the logs. | Optional: add `expect(skippedFigures, 'the calculated total is long enough to scan for').toEqual([])` in `:132`, or print the annotation line to stdout. | — |
| QLT-05 | Info | `approve-engineer-no-price.spec.ts:41`; `approve.spec.ts:353`, `:364`, `:367` | Duplication (cross-reference reviewer-standards) | `'48,271.37'` is written out four times beside `APPROVED_PRICE`, although `variantsOf` (used by the list) already gives the grouped form. A watch or the decision log that names "locks the estimate" (DEF-181) now means the Lead half, `:316`. The Engineer half is `:356`. | If the price changes, the probe and the list move with it, but these literals do not. | Derive the grouped form once, for example `const APPROVED_PRICE_GROUPED = '48,271.37'` exported beside `APPROVED_PRICE`. Name `:356` in the DEF-181 watch. | — |

## Hand-off notes for master
- Verdict **APPROVE WITH COMMENTS**: 0 Blocker, 0 Critical, 0 Major, 2 Minor, 3 Info.
- Merge terms: run of record 47600710910 is green on attempt 1 at 0 behind, Stage 11b is unchanged at 194,045 B, and red-first is shown at three widths (47539845272). QLT-02 (the PR body) must be done before the PR leaves draft. QLT-01 is the developer's choice.
- Flaky or failed entries in the run of record: none. The DL-550 watch on `unlock.spec.ts:206` passed. The red-proof run also showed planted-route failures elsewhere (`canary-scan.spec.ts:304` and `:960`, `treatments.spec.ts:283`, `estimate-treatments.spec.ts:259`). All are expected reds from the same plant: more evidence that the plant was live, not flakes. One more red-proof failure, `estimate-review.spec.ts:93` [desktop], is unrelated to the plant and is noted for QA.
