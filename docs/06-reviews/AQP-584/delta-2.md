# Review Report — AQP-584 (STORY-14.03 "Customer import, password, confirm and result") — Delta review 2

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the second delta review of 14.03: a combined security-and-quality delta (CLAUDE.md §9 (2)) of the response to delta 1 and of ADR-023 decision 12.3 |
| Review round | Delta 2 |
| PR | #1112 (draft, do not merge before G8, DL-734) |
| Commit reviewed | **`297fd9ba`** (`origin/feat/AQP-584-customer-import-confirm` = `297fd9baa33924cbfd20e933309812ec05249771`, the PR's `headRefOid`, checked with `gh pr view` at the end of the review) |
| Delta reviewed | `b49e9b95..297fd9ba`, 7 commits. `65e19a50`: lockout `role="alert"`. `761a3ebd`: `OUT_OF_DATE_TEXT` name-only. `816af5c0`: fewer intents than rows is 409; the planner refuses a `previewed` list that does not fit the file. `e7c439ef`: E2E visible-only filter, the problems-only state and a changed-action result. `4f070ac0`: ADR-023 12.3.3 (a row counts as `taken` only when its letter is not `p`), with 4 tests. `a2d790e0` and `297fd9ba`: the two "one clock" comments of 12.3.2 |
| Delta size | 10 files, +167 / -16 (source: 5 files, +24 / -8) |
| Design of record | ADR-023 decisions 12.2.3 (amended), 12.2.6 (amended) and 12.3.1 to 12.3.3 (`git show origin/docs/AQP-586-cr04-adr-023:docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md`, branch tip `4b49f4ae`); ux-spec 0.60 to 0.63 and SCR-28 (`origin/docs/AQP-1-records-u`); the PR body's "Delta review 1 response" table |
| Earlier reviews | `docs/06-reviews/AQP-584/delta-1.md` (SQR-584-01 to 10, at `b49e9b95`). New findings start at SQR-584-11 |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS** (no Blocker, Critical or Major; two new Minor, one carried Minor). The verdict on the code stands on its own; the merge gate (CLAUDE.md §9 (1)) still needs CI at `297fd9ba` green (section 6) |

## Summary

**Every Critical and Major finding of delta 1 is closed, and ADR-023 12.3.3 is built exactly as ruled.**

- **SQR-584-01 (Critical): closed.** The lockout sentence is its own `role="alert"` paragraph, and the disabled box is described by it. The wrong-password and empty-password messages have no role, and a markup test pins all three.
- **SQR-584-02 (Major): closed.** The problems-only state and the screen half of a changed-action result are now E2E flows. They ran green at all three widths in CI at `e7c439ef`. The audit half was ruled covered at integration level by the coordinator, and is not reopened here.
- **SQR-584-10 (Major): closed.** The locator is visible-only with an exact count. E2E shard 1 is green at `e7c439ef`.
- **12.3.3.** `crossReasons` gives `taken` only when `shown !== undefined && shown !== 'problem'`. Otherwise the row falls through to the existing P06 branch. The docstring is updated, and the four planner tests the ADR asks for are there. The 12.2.8 integration test is untouched, and its row 2 cannot change under the new condition (section 2).
- **Shared token files.** All four are byte-identical with 14.02's tip `ebba3649`. That includes `src/lib/masters/customer-import-token.ts` at blob `3dc3da97`, whose comment this delta changed on both branches.

| Severity | New in this delta | Carried open |
|----------|-------------------|--------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 0 |
| Minor | 2 (SQR-584-11, 12) | 1 (SQR-584-07, partly fixed) |
| Info | 2 (SQR-584-13, 14) | 1 (SQR-584-08 (a), a note) |

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta list | `git log --oneline b49e9b95..297fd9ba`, `git diff --stat` | 7 commits, as briefed |
| Delta read | `git diff b49e9b95..297fd9ba` of every file. Read in full: `crossReasons` and `planImport` at `297fd9ba`, `PasswordForm`, `form-field.tsx`, the planner test file, the 12.2.8 integration block. Callers of `planImport` found with `git grep`: `customer-import-confirm-service.ts:214` (always with letters) and `customer-import-planner.ts:15` (the preview, never with letters or flags) | Read only. Nothing was checked out, staged or changed |
| Design of record | ADR-023 12.2.3, 12.2.6, 12.3 (branch tip `4b49f4ae`); ux-spec 0.60 to 0.63 lines for the out-of-date notice, the problems-only bar and the P11 sentences; SCR-28 `pwlocked` and `pwerr` markup | Sections 1 to 4 |
| Unit tests, locally | `node_modules/.bin/vitest run <file>`, one file at a time, at `297fd9ba`: `confirm-plan` (28), `confirm-checks` (20), `preview-texts` (41), `result-view` (21), `token` (20), `confirm-dialog` (2), `plan` (31), `planner` (2), `confirm-hook` (31), `service` (10), `result` (8), `transaction-budget` (4) | **All 218 passed** |
| Byte identity with 14.02 | `git rev-parse <ref>:<path>` on `origin/feat/AQP-583-customer-import-preview` (`ebba3649`) and `297fd9ba` | Section 5 |
| Trial merge | `git merge-tree --write-tree --name-only origin/feat/AQP-583-customer-import-preview 297fd9ba` (no ref or worktree change) | Same three test-file conflicts as delta 1; every source file merges cleanly |
| Leftover "one clock" claims | `git grep -n -i "one clock"` on both tips | Two remain (SQR-584-12) |
| CI | `gh run list --commit …`, `gh run view <id> --json jobs` (read only) | Section 6 |
| Integration, security and E2E tests, locally | not run | **Not run**, as briefed (no containers, no browser). The developer's planted runs are in the PR body |

## 1. Delta 1 findings, one by one

| Finding | Claimed | Verified | Status |
|---|---|---|---|
| SQR-584-01 (Critical) lockout `role="alert"` | `65e19a50` | `customer-import-confirm-dialog.tsx:75-94`: when `state.locked`, `FormField` gets no `error`. The box gets `aria-describedby={lockedId}` and `aria-invalid` (`:79`), and the sentence is `<p id={lockedId} role="alert">` (`:89-94`). The docstring (`:21-22`) now says the right thing. Test `customer-import-result-view.test.ts:257`: exactly one alert with exactly the sentence; the input is described by the alert's ID; wrong and empty password have no `role="alert"` | **Closed**. Placement and icon against SCR-28: SQR-584-11 (Minor) |
| SQR-584-02 (Major) E2E flows | `e7c439ef` | (a) `customer-import.spec.ts:575-587`: three P01 rows; `No other row is imported.`; `Import 0 customers` disabled with `toHaveAccessibleDescription` of the ruled sentence (ux-spec 0.60 part 2, word for word); no tick box; overflow 0; axe; `Cancel import` → notice → `Choose file` focused. (b) `:701-735`: a routed 200 with `{ code: 'P11', column: 'Customer Code', was: 'problem', now: 'add' }`; the exact sentence (ux-spec 0.61), visible once; `Rows skipped` `Higher`, `Fields cleared` `Lower`; overflow; axe. Both green at three widths in CI at `e7c439ef`. The audit half is covered by the 12.2.8 integration test, assertion 4, per the coordinator | **Closed** |
| SQR-584-03 (Minor) out-of-date text | `761a3ebd` | `customer-import-confirm-texts.ts:12-13` equals ux-spec line 589 exactly; pinned by `customer-import-preview-texts.test.ts:423` | **Closed** |
| SQR-584-04 (Minor) intents length | `816af5c0` | `customer-import-confirm-checks.test.ts:96`: a two-row file with `intents: 'a'` gives 409 `IMPORT_PREVIEW_CHANGED`, and the database is untouched. The `!==` → `>` mutation of `confirm-service.ts:249` now turns this red. `customer-import-plan.ts:254` throws on a `previewed` list of any other length; it is tested for fewer and more letters (`confirm-plan.test.ts:30-45`) | **Closed** |
| SQR-584-05 (Minor) two clocks | ADR 12.3.2: state the bound, change no code, fix two comments | `customer-import-token.ts:59` and `customer-import-service.ts:35` carry the ADR's words exactly. Two more comments still say "one clock" | **Closed as ruled**; the leftovers are SQR-584-12 |
| SQR-584-06 (Minor) P06 row shown as `taken` | ADR 12.3.3, `4f070ac0` | Section 2 | **Closed** |
| SQR-584-07 (Minor) PR body | Planted runs recorded | Planted runs are recorded: rule 2 off, 2 red; margin off, 1 red; baseline and restored, 18 green. But the earlier body was not rewritten. It still says the previewed totals come "from the token's three counts", lists the "Assumptions for the delivery lead" that ADR-023 12.2 settled, names the range `b8758810..f8d44ce7`, and keeps the phone-value open item that delta 1 found resolved | **Partly fixed, still open (Minor)** |
| SQR-584-08 (Info) | not addressed | (a) phone rows are still compared by list; (b), (c) were notes only | Note stands; no action required |
| SQR-584-10 (Major) mobile locator | `e7c439ef` | `customer-import.spec.ts:656`: `.filter({ visible: true })` with `toHaveCount(1)`. Shard 1 is green at `e7c439ef` | **Closed** |

## 2. ADR-023 12.3.3: is it implemented exactly?

**The condition** (`customer-import-plan.ts:106`):

```ts
if (holder?.changedSincePreview === true && shown !== undefined && shown !== 'problem') {
```

`shown` is `previewed?.[index]`, passed in at `:269`. This is the ADR's step 2 word for word. The `else if (holder !== undefined)` P06 branch is unchanged, so `holderCode`, `holderDeleted` and `restoring` are as built (step 2's "fall through"). The `planImport` docstring has rule 1's new first condition (step 3).

**The ADR's tests**, at `confirm-plan.test.ts:93-127`:

| ADR 12.3.3 test | Test | Assertion |
|---|---|---|
| `p`, holder B edited but not renamed | (a) `:101` | `toEqual([{ code: 'P06', column: 'Customer Name', holderCode: 'EXBOLT' }])`, no `taken` |
| `p`, holder B deleted since | (b) `:107` | P06 with `holderDeleted: true`, no `taken` |
| `p` for a file reason (P03), a new holder D since | (c) `:113` | codes `['P03', 'P06']`, P06 names `EXTAKER`, no P11 |
| `u`, a holder added or renamed to the Name since | (d) `:122` | `[{ code: 'P11', column: 'Customer Name', taken: true }]` |
| The 12.2.8 integration test unchanged | Not in the diff | Row 2 still expects `was: 'problem', now: 'update'` and no `taken` |

The `toEqual` assertions are exact, so a stray second reason would turn them red.

**The edge cases, traced by reading:**

| Case | Letter | Outcome at `297fd9ba` | Matches the ADR |
|---|---|---|---|
| Holder B edited (not renamed) since | `p` | P06 naming B | Yes, bullet 1 |
| Holder B deleted since | `p` | P06 naming B, `holderDeleted` | Yes |
| **Reclaimed:** B deleted at the preview (the row was P06 `holderDeleted`), restored by hand before the confirm | `p` | B is active and flagged, so P06 naming B without `holderDeleted` | Yes: "P06 against the customers as they are now" |
| **Reclaimed:** B renamed away and back before the confirm | `p` | B holds the Name and is flagged: P06 naming B | Yes |
| B renamed away, no holder left | `p` | No reason; natural action ≠ `problem`, so rule 2 `was: problem` (`confirm-plan.test.ts:135`, 12.2.8) | Yes, bullet 2 |
| B renamed away, D took the Name since | `p` | P06 naming D | Yes, bullet 3 (test (c) covers the same branch with an extra P03) |
| B's Code respelled to the row's Code (B is now the row's own customer) | `p` | `holders` drops `matched`, so no reason; natural update; rule 2 `was: problem, now: update`. Skipped, not written | Safe |
| A row with **warnings** at the preview | `a` or `u` (a warning never makes a row `p`; `intentsOf` maps by `kind`) | Rule 1 applies: `taken` if a changed customer now holds the Name | Yes: "letter `a`, `u`, `r` or `n`" |
| Letter `r` or `n`, Name taken since | `r` / `n` | `taken` (condition is `!== 'problem'`) | Yes; no test for these letters (SQR-584-13) |
| No letters (the preview path) | `undefined` | Never `taken`. The preview passes no flags, so it never was | Yes; the golden plan test of 14.02 is unaffected |
| A `previewed` list of another length | n/a | `planImport` throws (`:254`) after the service's 409 (`:249`) | Defence in depth |

**Can the change let a row be written that was not before?** No. The new condition only turns a P11 into a P06. Both are reasons, so the row stays a problem row and `matches` gets nothing for it. Every row that is written still meets the four conditions of 12.2.3 "Why this is safe". The write path, the order of the checks and the 409 sources are untouched by this delta.

## 3. Wording and markup against ux-spec 0.60 to 0.63 and SCR-28

| Item | Spec | Build at `297fd9ba` | Match |
|---|---|---|---|
| `Preview out of date` body | ux-spec 0.62 part 1, line 589 | `confirm-texts.ts:13` | Yes |
| Problems-only description | `No row can be imported. Fix the problem rows in your file, then press Cancel import and choose the file again.` (0.60 part 2) | The same (E2E `:584`) | Yes |
| P11 action changed, `problem` → `add` | `… this row was to be skipped, and it would now be added. Preview the file again and import this row.` | The same (E2E `:728`) | Yes |
| Lockout role | **Keeps** `role="alert"` (AC-2, 0.62 part 3, DL-766) | `role="alert"` | Yes |
| Lockout placement and icon | SCR-28 `pwlocked`: inside the `.field`, directly under the box (gap `--s-2`), a **lock** icon, the box `disabled` with `aria-describedby` and no `aria-invalid`; the muted 30-minute line also inside the field | Outside `FormField`'s box (form gap `s-4`), `CircleAlert` icon, `aria-invalid="true"` added | **No (SQR-584-11)** |
| Rule 1 clarification | ux-spec 0.63: the taken sentence only for a row the preview did not show as a problem | The build matches 12.3.3 | Yes |

## 4. Security

| # | Check | Result |
|---|---|---|
| S1 | Route, refusal order, step-up | Unchanged in this delta |
| S2 | Token | Shared module, byte-identical with 14.02 (section 5). Only a comment changed |
| S3 | Write path | Unchanged. 12.3.3 can only turn one reason into another on a row that is already not written (section 2) |
| S4 | Audit | Reason shapes unchanged (P06 and its members already existed). No value enters a reason |
| S5 | Logs and answers | No new log line. The planner's new `Error` carries no value and runs only after the service's 409, inside the transaction, so it would roll back |
| S6 | Test data | Invented only (`EX*`, `Example … Ltd`, `example-customers.xlsx`, a fixed made-up UUID) |
| S7 | Lockout | The lockout is now announced (WCAG 4.1.3). The wrong password still says nothing about the file (DL-739) |

## 5. The two halves together (14.02 at `ebba3649`, 14.03 at `297fd9ba`)

| File | 14.02 `ebba3649` | 14.03 `297fd9ba` |
|---|---|---|
| `src/lib/masters/customer-import-token.ts` | `3dc3da9735` | `3dc3da9735` |
| `src/server/services/customer-import-token.ts` | `54c884bb5e` | `54c884bb5e` |
| `src/lib/masters/customer-import-limits.ts` | `1e0db5d038` | `1e0db5d038` |
| `tests/unit/customer-import-token.test.ts` | `1d033af031` | `1d033af031` |

- **Identical.** `customer-import-service.ts` differs between the tips, as it did before: 14.03 adds `readImportWorkbook`. The trial merge auto-merges it with 14.03's comment.
- **The trial merge** shows the same three test-file conflicts as delta 1: `tests/e2e/customer-import.spec.ts`, `tests/unit/customer-import-preview-view.test.ts` and `tests/unit/customer-import-service.test.ts`. This delta's E2E (a) sits inside 14.02's preview describe, which adds to the e2e conflict's surface (SQR-584-13 (d)).
- **The golden plan test.** 14.02's preview calls `planImport` with no letters and no flags. The new condition cannot fire there, so no `v` bump is due.

## 6. CI (read with `gh`, read only)

| Commit | Workflow (run) | Result | Reading |
|--------|----------------|--------|---------|
| `e7c439ef` | CI (49508311773) | **success** | Stages 1 to 11b and all five E2E shards green. This includes SQR-584-02 (a) and (b) and SQR-584-10 at three widths |
| `e7c439ef` | Windows package (49508311714) | success | |
| `e7c439ef` | Nightly (49508311704) | failure | Only "CI feedback time", the allowed red |
| `4f070ac0`, `a2d790e0`, `816af5c0`, `761a3ebd`, `65e19a50` | — | no run | Pushed together; CI runs on the tip |
| `297fd9ba` | CI (49513206314), Windows package (49513206281), Nightly (49513206331) | **Pending, read by the orchestrator** | When I stopped reading: Stages 1 to 11b (unit and integration, including the 12.2.8 block) success; E2E shards 2, 3, 4 and 5 success; shard 1 still running; Windows package and Nightly in progress |

The code after `e7c439ef` is `4f070ac0` (a planner condition and its unit tests) and two comments. Locally, every unit file that touches it is green, so I expect CI at `297fd9ba` to match `e7c439ef`. But the merge gate is the run itself.

## 7. Findings

### SQR-584-11: Minor (build against the design): the lockout message sits outside the field, with the wrong icon and an `aria-invalid` the mock-up does not have

- **Where:** `src/components/features/masters/customer-import-confirm-dialog.tsx:75-95`. Against it: SCR-28, state `pwlocked` (`docs/03-ux/screens/SCR-28.html`, the `.field` with `data-show="pwlocked"`).
- **Issue:**
  - In SCR-28 the lockout sentence is a `.field-error` **inside** the field, directly under the box (`.field` gap `--s-2`). It carries a **lock** icon. The muted line `The preview is kept for 30 minutes. …` is inside the same field. The disabled box has `aria-describedby` and **no** `aria-invalid`.
  - The build renders the `<p role="alert">` and the muted line as siblings of `FormField` in the form's `gap-s-4` column, so both sit 16 px below the field box instead of 8 px. The icon is `CircleAlert`. The box gets `aria-invalid="true"`, which the unit test at `customer-import-result-view.test.ts:267` now pins.
  - The muted line's placement and the icon predate this delta. **I proposed `CircleAlert` myself in delta 1's fix for SQR-584-01; that suggestion was wrong against the mock-up.**
- **Impact:** a visual deviation in one dialog state ("build must match design"). The wrong- and empty-password states sit 8 px under the box, so the lockout looks detached from it. `aria-invalid` on a disabled box is harmless but is not what the design states. Function and accessibility are right.
- **Fix:** wrap the field, the alert and the muted line in one `FIELD_BOX` column so the gaps are `s-2`, and use the lock icon (`Lock` from lucide-react, already used in `customer-import-preview-view.tsx:3`). Drop `aria-invalid` when locked, or have the ux-expert rule that it stays:

  ```tsx
  <div className={FIELD_BOX}>
    <FormField …>{/* box, aria-describedby={lockedId} when locked */}</FormField>
    {state.locked && error !== null ? (
      <p id={lockedId} role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
        <Icon icon={Lock} size="hint" className="mt-px shrink-0" />{error}
      </p>
    ) : null}
    {state.locked ? <span className="text-label text-ink-2">{LOCKED_HINT}</span> : null}
  </div>
  ```

  Alternatively, give `FormField` an optional `errorRole` and `errorIcon` and keep the message in its error slot. That also removes the copy of the error-line classes.
- **Test:** extend `result-view.test.ts:257` so the alert and the box share one field container, and the lockout state has no `aria-invalid` (or the ruled value). The ux-expert checks the running state against SCR-28.

### SQR-584-12: Minor (stale safety premise in comments): two more comments still say the comparison uses "one clock"

- **Where:**
  - `src/server/services/customer-import-planner.ts:8`: `` (`previewedAt`, the one clock of the confirm's re-check) ``.
  - `src/server/services/customer-import-token.ts:46`: `` /** The database's `now()` at the preview (one clock for the comparison with `customers.updated_at`). */ ``. **This is a shared file, byte-identical with 14.02 at `54c884bb5e`.**
- **Issue:** ADR-023 12.3.2 named only `customer-import-token.ts:59` (lib) and `customer-import-service.ts:35`, and both were fixed. These two say the same thing that 12.3.2 found untrue: the hand paths write the application's clock.
- **Impact:** a reader of the confirm's flagging is told the comparison is single-clock, which hides the 20 s bound of R-C4-15. It does not affect the build.
- **Fix:** use the ADR's words in both places: "the database's `now()` at the preview (the hand paths write the application's clock; ADR-023 12.2.6)". The server token file must change on 14.02 and 14.03 in the same way, so the blob stays identical (orchestrator to coordinate). Alternatively, the architect may accept the two as they are and add them to 12.3.2's list as known.
- **Test:** none needed. A `git grep -i "one clock" src` returning nothing is the check.

### SQR-584-07 (carried): Minor: the PR body is still out of date above the response table

- **What remains:**
  - "What it adds" still says the re-plan is the only P11 path.
  - "Open items" still lists the previewed totals "from the token's three counts" and the assumptions that ADR-023 12.2 settled, plus the phone-value item resolved at `4fe56018`.
  - "Stacked on 14.02" still names `b8758810..f8d44ce7`.
  - Nothing says 12.2, the margin, 12.3.3 or the 12.2.8 test are in.
- **Fix:** rewrite those sections. The planted-run table can stay as it is.

### SQR-584-13: Info: notes on the tests

- **(a)** The describe `P11, a customer that changed since the preview` (`confirm-plan.test.ts:47-88`) still plans with `changedSincePreview` flags and **no** letters, a configuration the confirm never makes (`confirm-service.ts:214` always passes them). After 12.3.3, `taken` cannot appear without letters. So the "no `taken`" half of `:69` ("a Code is never taken … without the preview's letters") can no longer fail. Its letter-bound twin at `:153` carries the rule. Adding the letters (`['update']`, `['restore']`, …) to these five tests would make them describe the real confirm.
- **(b)** Rule 1 is tested for the letters `a` (`:76`, `:170`) and `u` (`:122`), and not for `r` or `n`. An `it.each` over `a`, `u`, `r` and `n` would pin the ADR's list, against a future `shown === 'add' || shown === 'update'`.
- **(c)** The lockout is checked by markup only. The Testing Notes ask for exactly that; delta 1's E2E suggestion (a routed 429) was optional.
- **(d)** E2E (a) sits inside 14.02's preview describe (`customer-import.spec.ts:575`). It belongs to 14.03's AC-1, and it enlarges the e2e conflict to be resolved when 14.02 merges. Moving it into the 14.03 describe at that merge would keep ownership clear.

### SQR-584-14: Info: praise

- The 12.3.3 change is the minimum the ADR asked for: one condition, the letter passed in, a docstring line. The four tests use exact `toEqual`, so they also catch a stray extra reason.
- The planner now defends its own binding (`:254`), and the fewer-letters test closes the mutation gap.
- The changed-action E2E uses figures that make every comparison badge meaningful (`Higher` and `Lower` in one view), and checks overflow and axe on the drawn result.
- The developer recorded real planted runs for rule 2 and the margin, the evidence delta 1 asked for.

## Issues for other roles

- **developer (14.03):** SQR-584-11 and SQR-584-07 (cheap); SQR-584-12 for the planner comment. The server token comment needs to change in step with 14.02. Optionally, SQR-584-13 (a) and (b).
- **developer (14.02, AQP-583):** SQR-584-12, the same one-line comment change in `src/server/services/customer-import-token.ts:46`, so the shared blob stays identical.
- **ux-expert:** SQR-584-11. Confirm the lockout state's placement, the lock icon and whether `aria-invalid` belongs on the disabled box.
- **solution-architect:** SQR-584-12, if the two leftover comments should instead be listed in 12.3.2. ADR-023 finalise items 2 and 6: this delta review finds no Blocker or Critical in 14.03's 12.2.7 and 12.3.3 work.
- **orchestrator:** confirm CI at `297fd9ba` is green before merge (section 6).

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-584/delta-2.md` (not committed, as briefed)
- Jira / GitHub updates: PR #1112 review comment (COMMENT) with this verdict. Read only: `gh pr view 1112`, `gh run list` and `gh run view` for the runs in section 6
- Open questions: ux-expert on SQR-584-11 (placement, icon, `aria-invalid`)
- Risks raised: none new
- Recommended next agent: developer (14.03), for SQR-584-11, 12 and 07 (all Minor). Nothing blocks the release unit at the review level
- Verdict: **APPROVE WITH COMMENTS**. Blocker 0, Critical 0, Major 0, Minor 3 (SQR-584-11, 12 new; SQR-584-07 carried), Info 2 new (SQR-584-13, 14). Delta 1 closed: SQR-584-01, 02, 03, 04, 05 (as ruled), 06, 10. Commit reviewed: `297fd9ba` (on origin)
