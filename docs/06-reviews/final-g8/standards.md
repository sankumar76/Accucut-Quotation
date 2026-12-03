# Final Review before G8: Standards (whole product, delta `1fe1581b..e2483eb6`)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | 3 of the CLAUDE.md section 9 item 3 end review (round 1: `docs/06-reviews/final/standards.md` at `242c21f7`; round 2: `docs/06-reviews/final-cr01/standards.md`, delta to `1fe1581b`) |
| Base...head | `1fe1581b` ... `e2483eb6b5ff49eb0e7727f7dd2d000e7d81747d` (`master` after #910); read-only, from the `final-review` worktree (`git diff`, `git show`, `git archive` into a scratch folder) |
| Size of the delta | 108 commits (107 squash by one author, 1 Dependabot); 739 files overall; `src/`, `scripts/`, `deploy/`, `.github/`, `package.json`, `tsconfig.json`, `README.md`, `prisma/`: 280 files, +10,598 -2,976 |
| Date | 2026-12-03 |
| Rule book | `docs/standards/coding-standards.md` (cited as CS section), `docs/standards/definition-of-done.md`, `docs/04-architecture/architecture.md` v0.72 |
| **Verdict** | **APPROVE WITH COMMENTS**. No new Blocker, Critical or Major. One Major stays open and is waived by the delivery lead: STD-F-03 (#577), DL-298 (6). |

## Summary

The CR-02, quick-fix and hardening code is in good standards health and, as in round 2, often better than the code around it. The hard TypeScript rules still hold over every file in `src/` (3,486 block-bodied functions): no `any`, no `as` other than `as const`, no `!`, no `console.*`, no `eslint-disable`, no `@ts-*`, no TODO, no default exports outside Next.js files, no raw SQL outside `src/server/repositories` (every use is a tagged template), no `localStorage` except the one wrapped in try/catch for the tree width, and only the two `dangerouslySetInnerHTML` uses already reviewed (the early-tap script and the validated nonce). Every API route still goes through `withRoute` or `withPublicRoute` (the two exceptions are the auth.js catch-all and the `leak` negative control); every page calls `authorizePage` or is one of the three public pages. The new routes and services I read in full (send-back, the Admin emergency reset, the input-change audit, the formula tab, the picture audit) refuse an Engineer before any read, answer with a strict schema, write their audit entry in the same transaction and log error name and code only. The formula tab (`formula-cells.ts`) writes only registry formulas, numbers and cell references, so #394 (typed text must never be a formula) still holds. No migration changed, no new runtime dependency, no secret, URL or personal data in the delta (regex scan of every added line). CI "Stages 1 to 11b" (lint, type-check, unit, secret scan) is green at `e2483eb6`.

Of the 17 findings from round 1 and 10 from round 2, both rounds' Majors that were not waived are fixed (STD-F-01, STD-F-02), three round 2 Minors are fixed (STD-C-02, STD-C-03, STD-C-04), and the rest are carried unchanged or grown (table below). Seven new items are Minor or Info; none puts G8 at risk. The two worth doing in the hardening window if a lane is idle are the architecture as-built pass for CR-02 (STD-G-05) and the orphaned doc comment on `assertMayUnlock` (STD-G-02, one line).

| Severity | New in this delta | Open from earlier rounds (still present at `e2483eb6`) |
|----------|-------------------|--------------------------------------------------------|
| Blocker | 0 | 0 |
| Critical | 0 | 0 |
| Major | 0 | 1 (STD-F-03, waived: DL-298 (6)) |
| Minor | 5 (STD-G-01 to STD-G-05) | 11 (STD-F-04 to STD-F-13, STD-C-01), plus #645 |
| Info | 4 (STD-G-06 to STD-G-09) | 7 (STD-F-15 to F-17, STD-C-05 to C-09 less those restated as good practice; see the status table) |

No GitHub issue was created: the brief asks for one per finding above Minor and there is none. The new Minors go on the DL-312 list (the orchestrator compiles it at the freeze); #691 already covers STD-C-01.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Lint, type-check, unit tests, secret scan | not run by this review (no `node_modules`, brief forbids builds). CI evidence: `gh api .../commits/e2483eb6/check-runs`, read 2026-12-03 | "Stages 1 to 11b": success. "Sweep, keyboard flows and browsers": success. "Stage 12: E2E" shards 1 to 4 and "Stage 13: Windows package": still in progress when read. Three nightly-type jobs failed (CI feedback time, Lighthouse reference run, Capacity and latency): DEF-165, #911, PR #912 open. Cross-reference for performance and QA; not a standards finding. |
| Format-check | none exists | No Prettier, `.editorconfig` or `format` script (STD-F-11 unchanged) |
| Function length, complexity, `as`, `!`, `any`, file length | TypeScript parser (read-only, `typescript` loaded from the main checkout's `node_modules`) over `src/` and `scripts/` from `git archive` at both commits, one script for both | See "STD-F-03 re-measured". `src/`: `as` 0, `!` 0, `any` 0. `scripts/`: one `as unknown as` (STD-G-01). |
| Banned constructs | `grep` over `src/` and `scripts/` at `e2483eb6` | `console.`, `eslint-disable` (one, with a reason, `scripts/lighthouse-sign-in.cjs:12`, from AQP-169), `@ts-`, TODO, `localStorage`, `innerHTML`, `eval`, `new Function`: clean as described above. `process.env` outside `lib/env.ts`: unchanged set (STD-F-06) plus `NODE_ENV` and `NEXT_RUNTIME` reads. |
| Layering and named exports | import-direction grep, `export default` grep | No violation; no default export outside Next.js files |
| Route and page guards | every `src/app/api/**/route.ts` for `withRoute`/`withPublicRoute`; every `src/app/**/page.tsx` for `authorizePage` | Pass (exceptions listed above) |
| Secrets and personal data | regexes over every added line in `src tests scripts deploy .github prisma`: key and token shapes, connection strings with a password, e-mail addresses, URLs | Nothing found; the one address-shaped hit is the placeholder `name@company.com`. `docs/04-architecture/railway-preview-guide.md` uses placeholders only. |
| Dependencies | `git diff` of `package.json` and `package-lock.json` | One change: `typescript-eslint` 8.72.2 to 8.73.0 (Dependabot, #675) with its lock entries. No new package, no override change in the lock. |
| Unused exports | name-count script over `src`, `tests`, `scripts` | 30 (28 at round 2, 22 at round 1); see STD-F-09 row |
| Commit hygiene | `git log 1fe1581b..e2483eb6` | 108 commits, no merge commit; 106 carry the Jira key (68 `AQP-nnn:` first, 38 Conventional with `[AQP-nnn]`); the two without are the Dependabot bump and `c83e57b0` (`test(export): ... (#821) (#822)`). 130 branches on GitHub (120 at round 2). |
| `.env.example` | not readable | Access is denied by the permission rules; its content is not reviewed. `tests/unit/env-example.test.ts` is the guard. |
| Secret and dependency scanners | not run by this review | CI runs gitleaks and the licence check; neither `.gitleaks.toml` nor the baseline changed in the delta. |

## Findings (new in the delta)

File:line are at `e2483eb6`.

| ID | Severity | File:line | Rule | Issue | Why it matters | Suggested fix | GitHub |
|----|----------|-----------|------|-------|----------------|---------------|--------|
| STD-G-01 | Minor | `scripts/bootstrap-admin.ts:70` (`const input = process.stdin as unknown as ReadStream;`); `eslint.config.mjs:253-256` | CS section 10 TypeScript ("no `as` casts to silence the compiler"); CS section 1 | The Admin emergency-reset runner is the one double cast in `scripts/` (0 at `1fe1581b`). The rule `consistent-type-assertions: never` is scoped to `src/**`, so nothing in lint holds `scripts/`. The cast looks unneeded: `NodeJS.ReadStream` extends `tty.ReadStream`, and the next hop, `readHiddenLine(input: PromptInput, ...)`, already accepts a `ReadStream`. | A cast on the stdin of the one command that reads a password hides a type mismatch if Node's types change, and the file is a security path (it had a critical-story combined review: `docs/06-reviews/final-cr01/pr-715-combined.md`). The lint gap lets the next one in. | Pass `process.stdin` as it is (or narrow it with a small type guard on `setRawMode`). Optionally extend the assertion rule to `scripts/**/*.ts`. | - |
| STD-G-02 | Minor | `src/server/services/unlock-service.ts:99-109` | CS section 8 (doc comments say what the function is) | #669 (QLT-C-03) inserted `lockedStatusLeft` (with its own block comment, lines 100-108) between the one-line comment "The role check, first and alone: it reads nothing, ..." (line 99) and the function it describes, `assertMayUnlock` (line 109). Now two block comments stack above `lockedStatusLeft`, and `assertMayUnlock` has none. | The first comment now reads as the doc of the wrong function; the "reads nothing, so a role that may never unlock learns nothing" guarantee (CR-33, NFR-002) is no longer attached to the code that gives it. | Move line 99 to sit directly above `export function assertMayUnlock`. | - |
| STD-G-03 | Minor | `src/app/(portal)/estimates/[code]/engineer-ghost.tsx:18`; `tests/unit/part-form-ghost.test.ts:223-224` | Review checklist item 11 (dead code); CS section 1 | `engineerGhost` is shipped in `src/` but no page calls it: DL-471 says the Engineer's page draws no ghost, and the unit test pins that `page.tsx` does not contain `engineerGhost` or `getForm`. Only unit tests import it, so the unused-export scan counts it as used. The test comment says it is "the builder the page's combined read will use" (open PR #836 / AQP-441 looks like that story). | Parked code that is built, bundled and tested but has no caller is not reviewed as live code and can drift from the page it will join. | Either delete it and its two test blocks until #836 lands, or add a header line "not called yet: DL-471, wired by #836" so the next reader knows. | - |
| STD-G-04 | Minor | `src/components/features/cost-details/cost-details-texts.ts:32,34,35` (`ROW_LABEL`, `COUNT_HINT`, `BOX_NAME`); `tests/e2e/leave-guard-history.spec.ts:422` (`waitForTimeout(500)`) | CS section 1; CS section 6 (deterministic tests); STD-F-09, STD-F-13 | New instances of two carried Minors. The restyle of SCR-07 (AQP-475, AQP-469) replaced three words that are still exported and named nowhere else, so they look like live copy. A sixth fixed sleep was added to an E2E spec. | See STD-F-09 and STD-F-13: copy that is not shown misleads the next UX review; fixed sleeps are a source of timing flakes (open DEFs 156, 157, 158). | Delete the three constants; replace the sleep with `expect.poll` or a response wait. | - |
| STD-G-05 | Minor | `docs/04-architecture/architecture.md` (v0.72): section 6 route table `:1487-1488` (Unlock rows; no Send back row); section 8 audit event list `:1738`; sections 4.6 and 4.11 (export, assemblies) | CS section 8 (documentation current); checklist item 8 | The architecture has no text for CR-02 or for DEF-131 stage 2. Searches for `send-back`, `AQP-521`, `estimate.returned`, `estimate.inputs_changed`, `estimate.part_added`, `part_moved`, `part_deleted`, `AQP-516`, `AQP-518`, `AQP-524`, `formulaSheet` and "formula tab" give 0 hits. Built and undocumented there: `POST /api/v1/estimates/{id}/send-back` (A L, no step-up, body `{reason}`, answer `{status}`), five audit events, the two-tab workbook (formula translator, cached results, `IFERROR` rule), the assembly field scope (eight fields), the `dd/mm/yyyy` rule, and the own time field. The PRD (`docs/02-product/prd.md`) and the decision log do cover CR-02. | The architecture is the contract the route manifest, the audit-event list and the security tests are read against; a new Lead/Admin-only write route and five audit event names that are in no architecture table are easy to miss in an audit or a hand-over to Accucut IT. | Architect's as-built pass for CR-02 and DEF-131 stage 2, docs only: one row in section 6, five events in section 8, two paragraphs in section 4.6/4.11, with the version and change-log line. Log it; I do not edit the architect's file. | - |

## Info items (new)

| ID | Severity | File:line | Note |
|----|----------|-----------|------|
| STD-G-06 | Info | code comments in `src/`, `tests/`, `scripts/` (about 50 references) | Eight rulings and notes cited from code do not exist on `master` at `e2483eb6`; they live only on the unmerged records branch `docs/AQP-1-records-u`: `lead-admin-edit-inputs-2026-11-27.md` (28 references), `parts-tree-scr05-conformance-2026-11-26.md` (7), `partform-placeholder-shape-2026-11-28.md` (4), `tree-toolbar-no-shift-2026-11-27.md` (2), `scr07-layout-2026-11-28.md` (2), `lead-page-server-props-2026-11-27.md` (1), `lead-admin-input-edit-2026-11-27.md` (architect note, cited in the audit service), `input-units-draft-2026-11-27.md` (1). Resolves when the records PR merges (docs-only, MERGE_POLICY allows it); do that before G8 so a reader at the release commit finds them. |
| STD-G-07 | Info | `docs/standards/coding-standards.md:95` and `:21` | The rule book itself is unfinished since the initial commit (`c7576f0e`): the last line ends mid-sentence ("**Cost, rate and formula fields must never be", no verb, no newline), the TypeScript casing line 21 is still the placeholder `<<Casing conventions per language, ...>>`, and the header still says "Customise this file". The cost-confidentiality rule it was meant to state is enforced elsewhere (NFR-002, strict view schemas, manifest, cost scan), so there is no behaviour gap. Owner: master (standards). Only the delivery lead or master can supply the sentence; I do not guess it. |
| STD-G-08 | Info | `CLAUDE.md` section 1 (Build command row) vs `package.json:11` | CLAUDE.md says `npm run build` "runs `prisma generate && next build`"; since DEF-130 (#799) it also runs `tsx scripts/build-export-worker.ts`. `README.md` was updated (`:228`); CLAUDE.md was not. CLAUDE.md is append-only configuration (memory rule), so this is for the delivery lead to append, not to overwrite. |
| STD-G-09 | Info (good practice) | whole delta | Worth keeping and copying. (a) The Admin emergency reset: interactive-only guard, hidden prompt that echoes nothing, password only ever a prompt answer, control and format characters stripped from everything printed or stored (SEC-715-02), the reset bound to the Admin the operator confirmed (QLT-715-01), one transaction with the Admin rows locked in ID order, and the README gives the steps and exit codes. (b) The formula tab: formulas come only from the registry, "text is text" is stated and tested, a column is a formula only if every column it reads is one. (c) `input-change-audit.ts`: no value of a deleted row, no file name, no ID, an Engineer's own writes are not audited and a missing audit refuses a Lead's write instead of writing silently. (d) `tree-width.ts`: every storage access is in try/catch with a comment, the stored number is parsed with a strict pattern. (e) Windows deploy: the deploy lock, secrets never printed, the JEA removal covered by `assert-install.ps1` negative checks. (f) `file-response.ts` now takes the shared CSP constant (STD-C-03 fixed). |

Note on stale JEA wording (Info, not issued): `deploy/windows/restore.ps1:491` and `clear-copies.ps1:491` still say "in a JEA session that cmdlet is a constrained proxy", and both keep the `AccucutAdminRunAs` group checks by design (ADR-015 Amendment 3.4, "the scripts still look for it"). Issue #679 already tracks removing them after G8.

## STD-F-03 (waived Major, #577) re-measured at `e2483eb6`

DL-298 (6) waives the finding until after G8 with "no restructuring before G8", and names the post-G8 item (add `max-lines-per-function` and `complexity`, split the largest). This is measurement only and is not re-raised. Same script, both commits.

| Measure | `242c21f7` (round 1) | `1fe1581b` | `e2483eb6` | Change since `1fe1581b` |
|---------|---------------------|------------|-----------|-------------------------|
| Block-bodied functions in `src/` | 2,954 | 3,165 | 3,486 | +321 |
| Over 40 lines | 157 (154 in the original round 1 count) | 175 | 196 | +21 |
| Over 60 lines | 77 | 84 | 99 | +15 |
| Largest | 379 (`usePartValues`) | 411 | 472 (`usePartValues`, `use-part-form.ts:98`) | +61 |
| Files over 400 lines, without the password data file | 8 | 10 | 12 (new: `lib/estimates/leave-guard.ts` 671, `estimate-export.tsx` 403) | +2 |
| Functions over complexity 10 (script's count, indicative) | 70 | 72 | 89 | +17 |
| Highest complexity | 26 | 37 (`followOn`) | 43 (`ReviewTreeEditor`, `review-tree-editor.tsx:72`) | +6 |
| Lines over 200 characters in `src/` | - | 1,519 | 2,134 | +40 per cent |

Largest single growth: `installLeaveGuard` (`src/lib/estimates/leave-guard.ts:222`) went from 78 to 449 lines in one function, 671 lines in the file; then `usePartValues` 411 to 472, `usePartsTree` to 272, `createEstimateService` 183 to 221, `PartFields` 136 to 205. New and over 40: `ReviewTreeEditor` 180, `createFormulaTranslator` 167, `TimeField` 136, `TreeResizeHandle` 113, `createInputChangeAudit` 103, and in `scripts/` (outside any lint scope) `readLine` in `scripts/lib/hidden-prompt.ts` (93 lines, with one 91-line promise executor). None carries the inline justification CS section 1 asks for. Three of the largest are browser-history and key-handling code whose behaviour the quality review owns; the waiver as written covers all of it. Master may wish to say to the delivery lead at G8 that the waived baseline was 154 functions over 40 lines when they decided and is 196 now. Waiver candidate to extend: none needed (it is already granted until after G8).

## Earlier findings: status at `e2483eb6`

| ID (issue) | Earlier severity | At `e2483eb6` | Status |
|------------|------------------|---------------|--------|
| STD-F-01 (#37) | Major, CSP and page security headers | Built (DEF-054, #583), unchanged and pinned; `file-response.ts` now uses the same policy constant. #37 closed. | **Fixed** |
| STD-F-02 (#576) | Major, reverse-proxy contract | Code, README "Reverse proxy" P1 to P8, checks C1 to C10, `-WithProxy` and tests exist (#581, #590). Issue #576 is still OPEN: close it after the QA install rehearsal reads C1 to C10. The IIS half is documented as not run by the team. | **Fixed in code and docs** (issue close pending) |
| STD-F-03 (#577) | Major, 40-line rule unenforced | Open, grown (table above) | **Waived**: DL-298 (6), until after G8 |
| STD-F-04 | Minor, files over 400 lines | 12 files (was 10) | Not fixed, grown (DL-312) |
| STD-F-05 | Minor, duplicated helpers, failure expression | The `error instanceof Error ? error.name : ...` pattern is written 13 times (was 11): two new copies in `part-form-seed.ts:44` and `engineer-ghost.tsx:23`; `describeFailure` is still private to `with-route.ts:133` | Not fixed, grown (DL-312) |
| STD-F-06 | Minor, worker's own `log`, raw `process.env` | `src/worker/main.ts:38-43,72,77` unchanged | Not fixed (DL-312) |
| STD-F-07 | Minor, swallowed `releaseAttempt` and health failure | `account-service.ts:83`, `step-up-service.ts:74`, `api/health/route.ts:33` unchanged | Not fixed (DL-312) |
| STD-F-08 | Minor, stale `withRoute` comment and ADR-002 index | `with-route.ts:48` still "arrives with its story" | Not fixed (DL-312) |
| STD-F-09 | Minor, unreferenced exports | 30 (was 28): the six constants still unreferenced, plus type aliases; three new constants (STD-G-04) | Not fixed, grown (DL-312) |
| STD-F-10 | Minor, tables without `updated_at` | Unchanged; no migration in the delta | Not fixed (DL-312; architect) |
| STD-F-11 | Minor, no formatter | Still none; lines over 200 characters up 40 per cent | Not fixed, grown (DL-312) |
| STD-F-12 | Minor, `.gitignore`, `Agents/`, branches | (a) `.gitignore:1` leftover comment stays and `.claude/agent-memory/` is still not ignored (#559); the main checkout also shows untracked `.playwright-mcp/`, a `.docx` and loose files that `git add -A` would take. (b) `Agents/` still tracked. (c) Commit keys: 106 of 108 carry one. (d) 130 branches. | Partly fixed (c); (a), (b), (d) open (DL-312) |
| STD-F-13 | Minor, sleeps, ticket-named tests, huge test files | 6 `waitForTimeout` in e2e (was 5), 24 files named `aqp-*`, five test files over 1,000 lines (was two): `windows-deploy-files.test.ts` 1,437, `leave-guard-writers.test.ts` 1,405, `leave-guard-history.spec.ts` 1,381, `estimate-tree.spec.ts` 1,303, `canary-scan.spec.ts` 1,183. No `.only`; skips carry reasons. | Not fixed, grown (DL-312) |
| STD-F-14 (#394) | Info | Closed; behaviour still holds with the formula tab | **Closed** |
| STD-F-15 | Info, RISK-006, sample files tracked | `AMADA-20261006.xlsx` and the draft requirements `.docx` still tracked; not opened | **Carried** to G8 (delivery lead) |
| STD-F-16, F-17 | Info | Good practice stands; `leak` route unchanged | Stand |
| STD-C-01 (#691) | Minor, seven copies of the dialog-button skeleton | Not changed; `use-first-open.ts` is used by 19 files | Not fixed (DL-312; #691) |
| STD-C-02 | Minor, `rfq` not in password product words | `common-passwords.ts:10041` now `['accucut', 'quotation', 'rfq']` (#683) | **Fixed** |
| STD-C-03 | Minor, two copies of the file-response CSP | `file-response.ts:3,40` imports `API_CONTENT_SECURITY_POLICY`; comment corrected (#709) | **Fixed** |
| STD-C-04 | Minor, sweep TLS front on all interfaces | `scripts/lib/tls-front.ts:86` listens on `LISTEN_HOST` (loopback, #723) | **Fixed** |
| STD-C-05 | Info, `csp.ts` imports `node:crypto` in `lib` | No `server-only`; unchanged | Not fixed (DL-312) |
| STD-C-06 | Info, "Accucut Quotation Portal" in the install | Service display names, script synopsis, both README titles unchanged | Not fixed; product-manager question open |
| STD-C-07 | Info, architecture constant name and departures list | `architecture.md:836` still `PORTAL_FULL_NAME`; no departure rows added | Not fixed (architect) |
| STD-C-08 | Info, health route signature and bare catch | `api/health/route.ts:28,33` unchanged | Not fixed (DL-312) |
| STD-C-09 | Info, nightly workflow repeats the PostgreSQL block | `nightly.yml` not in the delta | Not fixed (DL-312) |
| D7 #645 (QLT-01) | Minor, comment wording in `costs/[slNo]/page.tsx`, `export/page.tsx` | Wording unchanged | Open (DL-312) |

DL-312 accepts the open Minors and Infos as known tech debt at G8, with a GitHub issue each (the orchestrator compiles; master opens any missing issue). It does not cover a Blocker, Critical or Major. I raised nothing at that level, so nothing is waiver-dependent apart from STD-F-03, which has its own word (DL-298 (6)).

## Areas covered

- **Tooling and rules:** `eslint.config.mjs` (unchanged), `tsconfig.json` (`docs` excluded), `package.json`, both changed workflows (`ci.yml` timeout with its DL-504 note; `windows-package.yml` JEA steps removed), `.gitignore`, root files.
- **Read in full:** `scripts/bootstrap-admin.ts`, `scripts/lib/admin-password-reset-cli.ts`, `admin-password-reset-wiring.ts`, `hidden-prompt.ts`; the diffs of `user-service.ts`, `user-repository.ts`, `throttle-repository.ts`, `env.ts`, `instrumentation.ts`, `estimate-status-service.ts` (send-back), `unlock-service.ts`, `file-response.ts`, `csp.ts`, `route-manifest.ts`, `image-service.ts`, all schema changes under `src/server/views/schemas`; `send-back/route.ts`, `formula-cells.ts`, the `build-workbook.ts` diff, `input-change-audit.ts`, `assembly-fields.ts`, `tree-width.ts`, `part-form-seed.ts`, `engineer-ghost.tsx`, `(portal)/page.tsx`, `forgot-password/page.tsx`, `estimates/[code]/page.tsx`.
- **Read in part:** `leave-guard.ts` (header and structure), `review-tree-editor.tsx` (head), `AccucutOps.psm1` and the deploy scripts (diff scanned for `Invoke-Expression`, plaintext secrets, execution-policy changes, and printed secrets: none outside test fixtures), deploy `README.md` additions (Admin password reset section, P3009 runbook headings).
- **Whole product, by search:** banned constructs, route and page guards, default exports, date formatting (`toLocale*` only for thousands separators in messages), hard-coded URLs, unused exports, tests for `.only`, sleeps, size and real data.
- **Version control:** the 108 commits, branches, tracked root files, `.gitignore`.

## Areas not covered

- Lint, type-check, unit, integration and E2E were not run here; CI is the evidence (Stage 12 and Stage 13 were still running when read). Complexity is the script's own count, not ESLint's.
- `.env.example` (access denied). Secret scanners and `npm audit` (CI).
- Most React components and hooks were read for size, imports and the patterns above only; behaviour, accessibility and copy belong to quality and QA. Most of `tests/` was reviewed by naming, sleeps, size and data, not adequacy. The bodies of `AccucutOps.psm1` (3,502 lines), `install.ps1`, `update.ps1`, `restore.ps1` were scanned from the diff, not read line by line; their critical reviews are `docs/06-reviews/AQP-527/combined.md` and the CR-01 combined reviews. `docs/03-ux` HTML and the generator were not read.
- Algorithmic performance and design correctness (performance and quality reviewers). Cross-reference for quality: `installLeaveGuard` (449 lines) concentrates the browser-history rules; `putPicture` reads the configuration twice (`currentConfiguration()` in `completenessReader` and again for `document`), for performance to weigh.

## Issues for other roles

- **developer (hardening window, idle lane; none blocks G8):** STD-G-01 (one line), STD-G-02 (move one comment), STD-G-03 (delete or label `engineer-ghost.tsx`), STD-G-04 (delete three constants, one sleep).
- **solution-architect:** STD-G-05 (CR-02 and DEF-131 stage 2 as-built text), plus the earlier STD-C-07 and STD-F-08 and STD-F-10 items in the same edit.
- **orchestrator:** merge the records PR so the eight cited documents exist on `master` at the release commit (STD-G-06); close #576 after the install rehearsal; add the new Minors to the DL-312 list.
- **master / delivery lead:** STD-G-07 (finish the sentence at `coding-standards.md:95` and the casing line), STD-G-08 (append the build-command note to CLAUDE.md, do not overwrite), RISK-006 reconfirmation (STD-F-15), 130 branches and `Agents/` housekeeping, and the growth of the waived STD-F-03 baseline (154 then, 196 now).

## Hand-off
- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/standards.md` in the records-u worktree (not committed; the orchestrator commits)
- Jira / GitHub updates: no GitHub issue created (no finding above Minor); one summary comment on Jira AQP-1
- Open questions: none new (product-manager question on STD-C-06 is still open)
- Risks raised: none new; RISK-006 reconfirmation at G8 stands
- Recommended next agent: orchestrator, to compile this with `quality.md` and `performance.md`; architect for STD-G-05 in the hardening window; master to log the verdict (APPROVE WITH COMMENTS, no Blocker, Critical or new Major; STD-F-03 waived by DL-298 (6))
