# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 8

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), the eighth delta review: a combined security-and-quality delta (CLAUDE.md §9 (2)) of the SQR-583-67 answer, the two client-graph guards, the list link's text file and the token's `previewedAt` comment |
| Review round | 10 (delta 8) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous reports | `combined-security-quality.md`, `delta-1.md` to `delta-5.md`, `combined-security-quality-2.md`, `delta-6.md`, `delta-7.md` (at `35c3927c`), all in `docs/06-reviews/AQP-583/` |
| Delta reviewed | `35c3927c..ebba3649`, 4 commits. `252936d9`: append-only digests per preview version, and a reader golden (SQR-583-67). `b61b77e0`: the customer page's client-graph guard. `f8f2d747`: the list's import link reads `IMPORT_BUTTON` from `customer-import-link-text.ts` (NFR-009). `ebba3649`: the token's `previewedAt` comment (ADR-023 12.3.2) |
| Delta size | 11 files, +301 / -10. Source: `customer-import-link-text.ts` (new, one constant), `customer-import-link.tsx` (one import), `customer-import-texts.ts` (one export removed), `src/lib/masters/customer-import-token.ts` (one comment). Tests: `tests/support/golden-digests.ts` and `tests/support/client-import-graph.ts` (new helpers); `golden-digests.test.ts`, `customer-import-golden-reader.test.ts`, `customer-page-client-graph.test.ts` and `customer-list-client-graph.test.ts` (new); `customer-import-golden-plan.test.ts` (changed). No route, service, schema, workflow, `package.json`, lockfile or Playwright configuration change |
| Release unit | One unit with 14.03 (AQP-584, PR #1112) and 14.04 (DL-735). Section 5 covers how the two halves fit |
| Design of record | ADR-023 decisions 1, 12.2.2, 12.2.6 and 12.3.2, read with `git show origin/docs/AQP-586-cr04-adr-023:docs/04-architecture/adr/ADR-023-customer-import-stateless-preview-and-confirm.md` (`4b49f4ae`); NFR-009 (200,000 bytes gzip of first-load JS); DL-769 (byte identity of the shared token files) |
| Date | 2026-12-15 |
| **Verdict** | **APPROVE WITH COMMENTS**. No Blocker, Critical or Major. CI on `ebba3649` was still queued or running when I read it (section 6) |

## Summary

**The append-only digest is a real step up, the reader golden pins most of the cell rules, and both client-graph guards fail on every case they name. Three small gaps remain, all in the test tooling.**

- **SQR-583-67 is partly closed.**
  - Editing `EXPECTED_ROWS` alone no longer makes the golden tests green.
  - Dropping a past version's digest, or raising the version without a new digest, fails mechanically. `golden-digests.test.ts` proves each case.
  - The one bypass left is editing the **current** version's digest. No check can see that, and the helper's comment wrongly says one does (SQR-583-72).
  - Still open, and the developer says so: the planner's fixed file does not cover every reason and warning code. The reader golden also leaves the error, unsafe and other cell outcomes, a numeric formula result, and the heading-to-column mapping unpinned.
- **Both client-graph guards fail on every case they name** (section 3), and the list fix is clean: no other file imports `IMPORT_BUTTON`.
  - The walker has two silent paths. A local specifier it cannot resolve is filed as a package, and a side-effect import is not matched at all (SQR-583-73). Neither occurs in `src` today.
  - The walker now exists twice (SQR-583-74). A fix to one copy would leave the other blind.
- **`ebba3649` uses the exact wording ADR-023 12.3.2 prescribes**, and the four DL-769 files are still byte-identical with 14.03. Two other "one clock" claims survive the merge with 14.03 (SQR-583-75, Info).
- **SQR-583-68 is half closed.** The PR body now records the measured timeout reason and the new work. Its "Open work" section still describes a 501 planner and a deliberately red guard spec, and that spec no longer exists.

**New findings: three Minors and three Infos.** None is a security regression or a wrong write.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 5 (carried, narrowed: SQR-583-67, 68; new: SQR-583-72, 73, 74) |
| Info | 2 carried (SQR-583-69, 70); 3 new (SQR-583-75 to 77) |

**Closed in this delta:** the "version bump not enforced" half of SQR-583-67, except the residue moved to SQR-583-72. The DL-229 (4)(b) half of SQR-583-68. SQR-583-71 was praise and needs no action. Earlier deferrals (SQR-583-07 to 09, 12 to 17, 36, 39, 41, 53, 54) are unchanged and not counted above.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | In the cr04-s2 worktree, read only: `git log` and `git diff --stat 35c3927c..ebba3649`; `git diff` of the range. I also read in full the original walker (`customer-import-client-graph.test.ts`), `customer-import-cells.ts`, `read-customer-workbook.ts`, `customer-import-reading.ts`, both route pages and both `error.tsx` of `/masters/customers`, and `tsconfig.json` | Every file in the delta was read. I did not check out, stage or change anything there |
| Unit tests, locally | `npx vitest run <file>`, one file at a time, at `ebba3649`: `golden-digests.test.ts` (6), `customer-import-golden-plan.test.ts` (3), `customer-import-golden-reader.test.ts` (2), `customer-page-client-graph.test.ts` (5), `customer-list-client-graph.test.ts` (3), `customer-import-client-graph.test.ts` (5) | **All 24 passed.** No container, no integration or E2E run, no build |
| Guard reasoning | Read the walker and each assertion, and grepped `src` for the inputs the walker mishandles: extension-suffixed local imports, side-effect local imports, `zod` subpaths, `/*` inside string literals, `import()` | Section 3. No planted edit (none allowed) |
| Design of record | ADR-023 1, 12.2.2, 12.2.6 and 12.3.2 (as above) | Sections 2 and 4 |
| Byte identity | `git rev-parse <commit>:<path>` at `ebba3649` and at `origin/feat/AQP-584-customer-import-confirm` (`297fd9ba`, the local ref, not fetched) | Section 5 |
| Fit with 14.03 | `git merge-tree --write-tree --name-only HEAD origin/feat/AQP-584-customer-import-confirm` (writes no ref and no file in a worktree); I read the merged service and planner comments from the resulting tree | Section 5 |
| PR body and CI | `gh pr view 1106 --json body,headRefOid,isDraft,labels`; `gh run list --commit ebba3649…` (read only) | Section 6 |
| Integration, security and E2E tests, locally | not run | **Not run** (no containers, no browser), as briefed |

## 1. SQR-583-67: does the golden record now enforce the version bump?

**Mostly.** `tests/support/golden-digests.ts:22-25` (`expectDigestFor`) makes two checks:

- the record's keys are exactly `first..current`;
- the digest of what the rules produce now equals `record[current]`.

Each way a rule change could ship works out as follows.

| Developer's move after a rule change | Result | Proven by |
|---|---|---|
| Edits `EXPECTED_ROWS` only | **Red**: the digest of v2 differs | `golden-digests.test.ts` "same version" case; the plan test at `:88` |
| Raises the version, adds no digest | **Red**: keys `[2]` ≠ `[2, 3]` | "raised and no digest" case |
| Raises the version, adds `3`, drops `2` | **Red**: keys `[3]` ≠ `[2, 3]` | "past digest removed" case |
| Adds a digest for an unreleased version | **Red** | "not released yet" case |
| Edits `EXPECTED_ROWS` **and** the value of `PLAN_DIGESTS[2]` (`customer-import-golden-plan.test.ts:27-29`), version unchanged | **Green** | Nothing can catch it in process: the test has no memory of the old value. **SQR-583-72** |

The last row is the whole of what is left. Before the merge, v2 is unreleased, so editing it is legitimate. Once v2 is on `master`, it is a released version. Then only a reviewer who reads a changed 64-character hex string stands between a rule change and a confirm under rules the Admin did not see. `golden-digests.ts:8` says that editing a past entry "fails the second check below", but it does not: the second check compares with the edited value.

**The digest itself is faithful.** `ImportPreviewRow` and `ImportPreviewTotals` are the server answer's JSON-safe shapes (no `Map`, `Set`, `Date` or `bigint`; the planner's `Map`s are internal), and `RawImportRow` holds only `excelRow` and plain cell objects. So `JSON.stringify` drops nothing that `toEqual` would compare. Key order is fixed by the code that builds the objects. A refactor that reorders keys changes the digest with no change in meaning, but that only forces a needless version bump, which is the safe direction.

**The fixed files' coverage (the rest of SQR-583-67).**

- **Planner.** Unchanged since delta 7, as the developer states. P02, P03, P04, P08, P10, W01, W04, a replaced value, a new number, a reorder and a restore with P06 `restoring` are still outside the fixed file.
- **Reader** (`customer-import-golden-reader.test.ts:34-70`). It pins a lot:
  - the number shown as `#,##0`;
  - trimmed text and a leading zero kept;
  - a hyperlink read as its text, never its `mailto:` target;
  - rich text;
  - a formula with and without a stored result;
  - text that begins with `=`, kept as text;
  - fraction, negative, date and boolean values;
  - spaces only.

  That is 9 of the 13 outcomes of `readCellValue` (`customer-import-cells.ts:50-67`). It does **not** pin:

  - the `error` cell, `unsafe` (a number past `MAX_SAFE_INTEGER`) and `other` outcomes;
  - a formula whose stored result is a **number** (a Mobile formula), and `sharedFormula`;
  - the **workbook-level** rules in `read-customer-workbook.ts:61-100`: the sheet-name match, `normaliseHeading` and the `Customer Short Name` synonym, shuffled columns, an ignored extra column, the skipped blank row;
  - `howRead`, which the digest leaves out (`:81` digests `reading.rows` only).

  A change to the heading mapping changes which column becomes which key, so it changes row diffs. That is a reader rule in the sense of 12.2.2. The shared generator already has the options for all of these (`omit`, `rename`, `extra`, column order), so each needs one more row or one more workbook.

**Status:** the append-only half is closed, with the SQR-583-72 residue. The coverage half stays open as SQR-583-67 (Minor).

## 2. The token comment (`ebba3649`) and ADR-023 12.3.2

`src/lib/masters/customer-import-token.ts:59` now reads "The database's `now()` at the preview (the hand paths write the application's clock; ADR-023 12.2.6)". This is the exact wording ADR-023 12.3.2 prescribes, and 12.2.6 is the right reference: it states the two-clock bound. The file is still byte-identical with 14.03 (section 5).

Two other claims of "one clock" are not on 12.3.2's list and survive the trial merge: `src/server/services/customer-import-planner.ts:8` and `src/server/services/customer-import-token.ts:46` (SQR-583-75). The service's `:35` takes 14.03's corrected line in the merge.

## 3. The client-graph guards: do they fail on the cases they claim?

**Customer page** (`customer-page-client-graph.test.ts`, entry `customer-page.tsx`, the only client component `[id]/page.tsx` renders).

| Claimed failure | Mechanism | Fails? |
|---|---|---|
| Reaches a file of the import | `IMPORT_FILES` matches `customer-import-*` and `use-customer-import*` by base name. Every import file in this story's source has one of those names (`git diff --name-only origin/master...HEAD -- src`): screen, hook, texts, link, link text, file help, preview view and texts, cells, checks, client, headings, limits, plan, preview, reading, token, zip | **Yes**, for any static value import chain |
| Reaches the preview module | `customer-import-preview.ts` matches the same pattern. `src/lib/errors.ts:5` names `ImportRefusal` with `import type`, which the walker skips and the compiler erases (no `verbatimModuleSyntax` in `tsconfig.json`) | **Yes** |
| Reaches the workbook reader | `read-customer-workbook.ts` is under `src/server/`, and any file there fails `:30-32` | **Yes** |
| A reached file imports `zod`, `exceljs` or `jszip` | An exact match on the specifier. All 83 `zod` imports in `src` are the bare `'zod'` | **Yes** today. A `zod/…` subpath would slip (SQR-583-76) |
| The scan read nothing | The first line is `'use client'`, more than 30 files are reached, and two known files are present | **Yes**. A renamed entry throws in `readFileSync` |

**Customer list** (`customer-list-client-graph.test.ts`, entry `customer-screen.tsx`). A revert of `f8f2d747` brings `customer-import-texts.ts` back into the set. It matches `IMPORT_FILES`, is not in `ALLOWED`, and fails `:27`. Through the texts it also reaches the headings module, which fails too. Removing `customer-import-link-text.ts` fails the type check. `IMPORT_BUTTON` has no other importer in `src` or `tests`. **The guard fails on the regression it exists for.**

**Where the walker is silently blind** (`tests/support/client-import-graph.ts`, and the same code in `customer-import-client-graph.test.ts`):

- **(a) An unresolved local specifier is filed as a package.** `localFile` (`:13-20`) tries only `.ts`, `.tsx`, `index.ts` and `index.tsx` after the bare specifier. For a specifier with a `.js` suffix (which TypeScript's `bundler` resolution maps to the `.ts` file), or one that otherwise does not resolve, it returns `null`. `valueImports` then pushes the specifier into `packages` (`:39-40`), and the walker does not follow it. `import { IMPORT_BUTTON } from './customer-import-texts.js'` would type-check, and the list guard would stay green.
- **(b) A side-effect import is not matched.** `IMPORT` (`:11`) requires `from`, so `import './customer-import-texts';` is not seen.
- Neither occurs in `src` today: there are no extension-suffixed local imports, and the only side-effect import is `globals.css` in the root layout. There is also no lint rule against either. Both are cheap to make loud (SQR-583-73).

**Out of scope by design, and correctly so** (SQR-583-76):

- `import()` is not followed, so the page's lazy dialogs (`use-customer-page.ts:44-45`) are not checked. NFR-009 measures first-load JS, and the import page's own guard checks its lazy chunk explicitly.
- The `error.tsx` client boundaries of both routes are not start files. Today they reach only `customer-texts.ts`, which is already in both sets, and shared UI.

## 4. The list link (`f8f2d747`)

`IMPORT_BUTTON` moved to `customer-import-link-text.ts` and is removed from `customer-import-texts.ts`. The link imports the new file, and the text is unchanged (`Import from Excel`). The CI figures quoted in the test comment (185,219 to 189,513 bytes) are from earlier runs. I did not re-measure them, and CI on this head is not finished (section 6). **No finding.**

## 5. The two halves together (14.02 at `ebba3649`, 14.03 at `297fd9ba`, local ref)

| File | `ebba3649` (14.02) | `297fd9ba` (14.03) |
|---|---|---|
| `src/lib/masters/customer-import-token.ts` | `3dc3da9735` | `3dc3da9735` |
| `src/server/services/customer-import-token.ts` | `54c884bb5e` | `54c884bb5e` |
| `src/lib/masters/customer-import-limits.ts` | `1e0db5d038` | `1e0db5d038` |
| `tests/unit/customer-import-token.test.ts` | `1d033af031` | `1d033af031` |
| `tests/unit/customer-import-client-graph.test.ts` | `77afc86054` | `77afc86054` (not changed by 14.03 since the merge base `7f4c3805`) |

- **The four DL-769 files are identical.** 14.03 already carries the new `previewedAt` comment.
- **Trial merge.** It shows the same three test-file conflicts as delta 7 (`customer-import.spec.ts`, `customer-import-preview-view.test.ts`, `customer-import-service.test.ts`) and nothing new. `customer-import-service.ts` auto-merges with 14.03's corrected `:35`.
- **After the merge.** The golden plan test, the reader golden and `golden-digests.ts` arrive on 14.03. Delta 7 found that 14.03's planner changes are confirm-time only, so the plan digest should hold. The merged CI run is the proof, and I did not run it.

## 6. PR body and CI (read with `gh`, read only)

- **PR body.**
  - It now records token v=2 and `intents`, the append-only digests and the reader golden, DEF-213, and the measured reason for the timeout change (9.4 s, 10.8 s and 14.2 s in run 49455376200). That closes the DL-229 (4)(b) half of SQR-583-68.
  - The **"Open work"** section is unchanged. It says the planner is a 501 placeholder, that the row checks and preview tabs are not built, and that a deliberately red `customer-import-planner-guard.spec.ts` keeps `Stages 1 to 11` red on purpose.
  - At `ebba3649` that spec does not exist, and no `unplannedImport` or `IMPORT_PLAN_NOT_BUILT` is left in `src` or `tests`. SQR-583-68 stays open.
- **CI on `ebba3649`.** CI (49514191077) and Nightly (49514191070) were queued, and Windows package (49514191618) was in progress, when I read them. This report does not depend on them. The orchestrator should confirm CI green before recording the delta.

## 7. Findings

### SQR-583-67: Minor (carried, narrowed): the fixed files of the two golden tests leave planner and reader rules unpinned

- **Where:** `tests/unit/customer-import-golden-plan.test.ts` (the fixed file, unchanged since delta 7); `tests/unit/customer-import-golden-reader.test.ts:34-70` (the workbook) and `:81` (the digest of `reading.rows` only).
- **Issue:** section 1.
  - **Planner:** P02, P03, P04, P08, P10, W01, W04, a replaced value, a new number, a reorder and a restore with `restoring` are still missing.
  - **Reader:**
    - the `error`, `unsafe` and `other` cell outcomes;
    - a formula with a numeric result, and `sharedFormula`;
    - the heading mapping (the synonym, `normaliseHeading`, shuffled columns, an ignored column), the skipped blank row, and `howRead`.
- **Impact:** a rule change in one of those paths can alter a row's diff without failing either golden test, so it can ship without a `v` bump. Rule 2 of 12.2.3 and the totals tripwire still catch any change of action and any extra clearing.
- **Fix:**
  - Add one planner row per missing code and diff kind.
  - Add to the reader workbook a `{ error: '#N/A' }` cell, `2 ** 53`, a formula with a numeric result, and a shared formula.
  - Add a second reader workbook built with `rename: { 'Customer Code': 'Customer Short Name' }`, a shuffled column order, one `extra` headed column and one blank row.
  - Digest `{ howRead, rows }`, not `rows` alone.
- **Test that would catch it:** the extended goldens themselves. Planted check: make `numberCell` return `String(value)` for an unsafe integer. Today both reader tests stay green; with `2 ** 53` in the workbook, both go red.

### SQR-583-68: Minor (carried, half closed): the PR body's "Open work" section describes a branch that no longer exists

- **Where:** PR #1106 description at `ebba3649`, section "Open work (not built yet; the PR stays draft until it is)".
- **Issue:** section 6. It says the planner returns 501, that the row checks and preview tabs are not built, and that `Stages 1 to 11` is red on purpose because of a guard spec. That spec was removed with the planner work.
- **Impact:** in `jira+github` mode the PR body is the Dev Record (CLAUDE.md §7.1). A merge reviewer or the hardening review would read a red `Stages 1 to 11` as expected, which is the one instruction in the body that can hide a real failure.
- **Fix:** rewrite "Open work" to what is open now: the two goldens' coverage (SQR-583-67), SQR-583-72 to 74, the three merge conflicts with 14.03, and the earlier deferrals. Delete the guard paragraph.

### SQR-583-72: Minor (new): the current version's digest can be edited with no failing check, and the helper says otherwise

- **Where:** `tests/support/golden-digests.ts:6-8` (the claim) and `:22-25` (the checks); `tests/unit/customer-import-golden-plan.test.ts:16-19, 27-29`; `tests/unit/customer-import-golden-reader.test.ts:21-23`.
- **Issue:** section 1, last row of the table.
  - Editing `EXPECTED_ROWS` and `PLAN_DIGESTS[2]` together keeps both plan tests green with `CUSTOMER_IMPORT_PREVIEW_VERSION` unchanged.
  - The helper's comment says that editing a past entry "fails the second check below". It does not: the second check compares with the edited value.
  - Before v2 reaches `master` that edit is legitimate. After it, it is exactly the case ADR-023 12.2.2 exists to prevent.
- **Impact:** after release, a rule change can ship without a version bump if the reviewer misses one changed hex string. A confirm inside the 30 minutes around that release would then write a diff the Admin was not shown, unless the totals tripwire refuses it. The comment also tells future readers that a mechanical guard exists where only review does.
- **Fix (either):**
  - **Mechanical:** add a CI step (in `verify`, beside the other repository scans) that reads each record from the base branch and asserts every key present there holds the same value on the branch. For example, it can extract `/^\s*(\d+):\s*'([0-9a-f]{64})'/gm` from `git show origin/master:<file>` and from the working tree and compare them. This makes "released" mean "on `master`", with no new state.
  - **Or honest:** correct the comment to "editing the current version's digest is caught only by review", and have the architect record in ADR-023 12.2.2 that review, rule 2 and the tripwire are the accepted control.

  Either way, fix `golden-digests.ts:8`.
- **Test that would catch it:** for the CI step, a fixture pair of a base record `{ 2: 'aa…' }` and a branch record `{ 2: 'bb…' }`; the step must fail. For the comment, no test applies.

### SQR-583-73: Minor (new): the import-graph walker is silent on a local specifier it cannot resolve and on a side-effect import

- **Where:** `tests/support/client-import-graph.ts:11` (`IMPORT` requires `from`), `:13-20` (`localFile` returns `null`), `:39-40` (`null` is filed as a package). The same code is at `tests/unit/customer-import-client-graph.test.ts:23-45`.
- **Issue:** section 3 (a) and (b).
  - `import { IMPORT_BUTTON } from './customer-import-texts.js'` type-checks under `moduleResolution: "bundler"`, but the walker records it as a package and does not follow it.
  - `import './customer-import-texts';` is not matched at all.
  - In both cases the list guard stays green while the 4.3 KB comes back. There is no instance today and no lint rule against either.
- **Impact:** an NFR-009 guard that can pass while the regression it guards against ships, on all three guarded pages. The failure is silent, which is worse than a false alarm.
- **Fix:**
  - In `valueImports`, throw when a specifier starting with `.` or `@/` does not resolve: `` if (found === null && /^(\.|@\/)/.test(specifier)) throw new Error(`unresolved local import ${specifier} in ${file}`); ``.
  - Strip a trailing `.js` or `.jsx` before trying the candidates.
  - Add a second pattern for `import '<specifier>';`, and follow a local match.

```ts
const SIDE_EFFECT = /(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
```

- **Test that would catch it:** a walker self-test. Split `valueImports` so the parsing takes text. Then assert that `import './x.js'` and `import './x'` each yield `./x` as a local file, and that an unresolvable `@/nope` throws.

### SQR-583-74: Minor (new): the walker exists twice

- **Where:** `tests/support/client-import-graph.ts:10-58` and `tests/unit/customer-import-client-graph.test.ts:13-58`. The two are the same code: only the closure's name, its export and one doc line differ.
- **Issue:** the support file's own comment says it exists "so a second page's guard can use it without copying it again". The first copy is still in place, so there are two.
- **Is the duplication acceptable?** Not on the evidence. The usual reason to keep it would be byte identity with 14.03, and that does not apply. `customer-import-client-graph.test.ts` is not a DL-769 file, and 14.03 has not changed it since the merge base (`77afc86054` on both sides). Switching it to import `valueImportClosure` merges cleanly.
- **Impact:** a fix to one copy, such as SQR-583-73, leaves the import page's guard blind in the old way. Two copies of a regex parser drift.
- **Fix:** in `customer-import-client-graph.test.ts`, delete `ROOT`, `IMPORT`, `localFile`, `isErased`, `valueImports` and `closure`. Then `import { valueImportClosure } from '../support/client-import-graph'` and call it where `closure` was called. Make it the same commit as SQR-583-73, so both guards get the fix.
- **Test that would catch it:** none needed. `rg "const IMPORT = /" tests` should then find one line.

### SQR-583-69: Info (carried, open)

- **(a)** `src/server/services/customer-import-token.ts:16` still lists the claims without `intents`. The developer has not edited it, because the file is shared byte for byte with 14.03. Fix it in 14.02 together with SQR-583-75 and copy it to 14.03 in the same step.
- **(b)** `tests/unit/customer-import-token.test.ts:25, 46` still use `actorId: 'actor-1'`. This is unchanged and has ample margin (3,166 of 4,096 bytes with a UUID).

### SQR-583-70: Info (carried, open)

`customer-import-preview-view.tsx:416` `first:pt-0` is unchanged. The ux-expert's 360 px check of a running build decides it.

### SQR-583-75: Info (new): two "one clock" claims survive the merge with 14.03

- **Where:** `src/server/services/customer-import-planner.ts:8` ("`previewedAt`, the one clock of the confirm's re-check"), identical on both halves; `src/server/services/customer-import-token.ts:46` ("one clock for the comparison with `customers.updated_at`"), a DL-769 file.
- **Issue:** ADR-023 12.3.2 says the comparison is **not** one clock, and it names only the lib token's `:59` (done here) and the service's `:35` (done on 14.03, and it wins in the merge). These two were missed by the ruling's list.
- **Recommendation:** use the 12.3.2 wording in both. Put the server token's line in the same edit as SQR-583-69 (a), and copy it to 14.03.

### SQR-583-76: Info (new): the walker's stated scope, for the record

- **Lazy chunks.** `import()` is not followed (`use-customer-page.ts:44-45`). That is correct for first-load JS. The import page's guard checks its own lazy chunk explicitly; the customer page's lazy dialogs are not checked.
- **Error boundaries.** The `error.tsx` boundaries of `/masters/customers` and `/[id]` are not start files. Today they reach only `customer-texts.ts` and shared UI.
- **Package matching.** Packages match by exact specifier. A `zod/…` subpath, or a third-party package that bundles zod, would not count. There is none today.
- **Cheap hardening if wanted.** Match `name === p || name.startsWith(`${p}/`)`, and add each route's `error.tsx` to the start files.

### SQR-583-77: Info (new): praise

- `golden-digests.test.ts` tests the helper against each bypass it can detect: same version, no new digest, a dropped past digest, a premature digest. Each fails with a message that tells the developer what to do ("raise CUSTOMER_IMPORT_PREVIEW_VERSION and add its digest, never edit the old one").
- The reader golden builds its workbook at run time from invented data and pins the two security-relevant reading rules: a hyperlink is read as its text, never its `mailto:` target, and `=SUM(1,2)` stays text and is never evaluated. Both now fail a reader change and an `exceljs` bump alike.
- The page and list guards each start with a positive control (`'use client'`, a minimum size, known files present), so a walk that reads nothing cannot pass.
- `f8f2d747` fixes an NFR-009 regression at its cause (one constant in its own file), not by moving the budget, and adds the guard that keeps it fixed.

## Issues for other roles

- **developer (14.02):**
  - SQR-583-73 and 74 in one commit;
  - SQR-583-72, either the CI step or the comment, as the architect rules;
  - the remaining coverage of SQR-583-67;
  - SQR-583-68, rewrite "Open work";
  - SQR-583-69 (a) and 75 together, copied to 14.03.
- **developer (14.03):** take the server token comment from 14.02 when it changes (DL-769), and resolve the three conflicts of section 5 when this branch merges.
- **solution-architect:** SQR-583-72. Rule whether ADR-023 12.2.2's "enforced" needs the base-branch check, or whether review of a changed digest, rule 2 and the tripwire are the accepted control. Record it in 12.2.2. Also note the two missed "one clock" lines (SQR-583-75) against 12.3.2's list.
- **ux-expert:** SQR-583-70, unchanged.
- **orchestrator:** CI on `ebba3649` was not finished when this was written (section 6). Confirm it is green before recording the delta.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-8.md` (not committed, as briefed)
- Jira / GitHub updates: PR #1106 review comment (COMMENT, single-token) with the verdict. Read only: `gh pr view 1106 --json body,headRefOid,isDraft,labels`; `gh run list --commit ebba3649…`
- Open questions: the architect's ruling on SQR-583-72 (mechanical base-branch check or review as the control)
- Risks raised: none new. SQR-583-72 is the residue of SQR-583-67 on the "same rules" pillar of ADR-023 12.2.3
- Recommended next agent: developer (14.02) for SQR-583-72 to 74 and 68, then the solution-architect for the SQR-583-72 ruling
- Verdict: **APPROVE WITH COMMENTS** (code). Open: Blocker 0, Critical 0, Major 0, Minor 5 (SQR-583-67, 68 carried and narrowed; 72, 73, 74 new), Info 5 (69, 70 carried; 75 to 77 new). Closed in this delta: the version-enforcement half of SQR-583-67 (residue in 72), the DL-229 half of SQR-583-68
