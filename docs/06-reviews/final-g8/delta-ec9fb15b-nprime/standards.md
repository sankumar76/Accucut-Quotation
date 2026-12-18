# Delta Review before G8: Standards (`ec9fb15b` to N-prime `cc89d87b`)

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | Second delta of the CLAUDE.md section 9 item 3 final review. Baseline: `docs/06-reviews/final-g8/delta-N-ec9fb15b/standards.md` (IDs `STD-D1-nn`, not repeated here except as "not fixed" carry-overs). New IDs in this file: `STD-D2-nn`. |
| Range read | `git diff ec9fb15b cc89d87b` from the records worktree. 2 squash merges, 5 files, +420 -77: 1 under `src/` (`src/app/globals.css`, +10), 3 under `tests/e2e/`, 1 under `.github/workflows/`. Nothing under `deploy/`, `scripts/`, `prisma/`, `package.json`, `package-lock.json` or `eslint.config.mjs`. |
| Commits | #1146 AQP-653 (`45ca1ecd`): SCR-05 row wrap CSS (A5.26, A5.27) and E2E tests. #1148 (`cc89d87b`): `.github/workflows/windows-package.yml` only (more runner disk freed; delivery lead approved option (b) on 2026-12-18). |
| Date | 2026-12-18 |
| Rule book | `docs/standards/coding-standards.md` (CS section n), CLAUDE.md sections 3, 6 (rule 7), 9 |
| **Verdict** | **APPROVE WITH COMMENTS.** No Blocker, Critical or Major finding. Five Minor and three Info items; none needs to be fixed before G8. |

## Summary

The product change is ten lines of CSS: a block for a mouse from 1024 px that lets the Engineer's SCR-05 row wrap the name and the status icon together. The rest is E2E work (a rewritten deep-rows spec, extra fixture helpers, one assertion tightened in the width-touch spec) and a CI step that frees more runner disk before the Windows package's backup and restore tests.

The hard rules of CS section 10 hold over the added lines of `src/` and `tests/`, with one exception that lint does not catch in tests (STD-D2-03: two `as keyof` casts). Nothing else is banned or risky: no `any`, no non-null assertion, no `console.*`, no `debugger`, no TODO or FIXME, no `eslint-disable` or `@ts-*` comment, no default export, no `innerHTML`, no `new Date()`, no `.only`, no `waitForTimeout`. The new `test.skip` calls carry a reason string (`OWN_WIDTH`). No dependency was added or changed. Test data stays invented (`Invented text` names, the fixture's own Lead and Engineer, no real address or URL). The CI step handles no secret and runs no downloaded content.

The workflow change is careful. The two numbers it adds are named (`$laterUseGb = 5`, `$marginGb = 3`) and their origin is written beside them (the measured run, 4.9 GB, rounded up, plus a margin). A `$protected` list stops any candidate folder that holds the workspace, the runner temp folder, `PGBIN`, Node.js, PostgreSQL, Git or `C:\Windows` from being removed, and a drive root is refused. Each removal now prints how many GB it freed. The step keeps the product rule (the 20 percent) untouched and only makes the pre-check stricter, so a runner with too little room fails early with a clear message. The commit body gives the evidence (27.5 GB free before, 49.9 GB after, 38.0 GB needed, Stage 13 green on the PR run).

What falls short is small, and mostly the same class as the previous delta: derived pixel values written in several places in the new CSS, one very long comment line, two test casts, a project-name check copied four more times, and a spec file that crossed 400 lines.

| Severity | New in this delta |
|----------|-------------------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 5 (STD-D2-01 to STD-D2-05) |
| Info | 3 (STD-D2-06 to STD-D2-08; one is good practice) |

GitHub issues: none created (no Blocker, Critical or Major). Nothing to hand to the orchestrator as a hardening-window item at those levels.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Lint, type-check, unit tests, E2E, secret scan, cost scan | Not run (brief: no builds or test runs). CI evidence read only: `gh api .../commits/cc89d87b/check-runs` | At the time of reading, the check runs on `cc89d87b` were still queued or pending (conclusion `null`): "Stages 1 to 11b", "Stage 12: E2E" shards 1 to 5, "Stage 13: Windows package". Two had finished: "Warm the Playwright cache" `success` and "CI feedback time" `failure` (see STD-D2-07). The commit bodies report green runs on the two PRs (run 50236415032 for #1146; runs 50241202888 and 50241202974 for #1148). The orchestrator should confirm the push run on `cc89d87b` before G8. |
| Format-check | none exists | Unchanged (STD-F-11). |
| Banned constructs | `git diff -U0 ec9fb15b cc89d87b -- src tests`, added lines, pattern search for `any`, `as`, `!`, `console.`, `debugger`, `TODO`, `FIXME`, `eslint-disable`, `@ts-`, `innerHTML`, `export default`, `new Date(`, `.only(`, `waitForTimeout` | One finding: `as keyof typeof` twice (STD-D2-03). `as const` three times (allowed). Nothing else. |
| Secrets, personal data, URLs | pattern search over added lines of `src`, `tests` and the workflow | Nothing real. The workflow reads only runner environment variables (`GITHUB_WORKSPACE`, `RUNNER_TEMP`, `PGBIN`, `CARGO_HOME`, `RUSTUP_HOME`, `USERPROFILE`). |
| Dependencies | `git diff --stat ec9fb15b cc89d87b -- package.json package-lock.json deploy scripts` | Empty. No new action in the workflow (no `uses:` line changed). |
| Layering | read of the added imports | The spec imports `../support/defined` and `./support/*` only. `src/` changed in CSS only. No violation. |
| Function and file size | `git show <rev>:<file> \| wc -l`, `awk` over test bodies | `src/app/globals.css` 501 to 511 lines. `tests/e2e/support/deep-tree.ts` 566 to 635. `tests/e2e/estimate-tree-deep-rows.spec.ts` 321 to 559 (crosses 400, STD-D2-05). Four test bodies of 26, 52, 69 and 70 lines. |
| Commit hygiene | `git log --format=%h\|%an\|%s%n%b ec9fb15b..cc89d87b` | 2 of 2 titles carry the Jira key (`AQP-653`, `AQP-1`); both squash; the bodies name the defect or option, the CI run and the first-load size (196,963 bytes gzip). |

## Findings

File:line are at `cc89d87b`.

| ID | Severity | File:line | Rule | Issue | Why it matters | Suggested fix |
|----|----------|-----------|------|-------|----------------|---------------|
| STD-D2-01 | Minor | `src/app/globals.css:507-510` | CS section 1 (no magic numbers, DRY) | The new block writes the room taken by the status icon as bare numbers in four places that must stay equal in pairs: `padding-right: 26px` (line 507) and `margin-left: -26px` (line 508), then `padding-right: 50px` and `margin-left: -50px` (lines 509-510) for the triangle variant. The comment explains them as `8 + 18` and `8 + 18 + 8 + 16`, and the basis is `36 + 26 = 62` and `36 + 50 = 86`, but none of that is written as a name. The file already names the neighbouring values as tokens (`--s-1`, `--tree-w`), and the previous delta asked for the same treatment (STD-D1-01). | A change to the icon size (18) or the gap (8) needs six edits, in two blocks, and a mismatch between a padding and its negative margin draws a stray gap or a clipped icon that only a browser test shows (the guard tests of this file read text). | Name them once inside the block: `--row-icon-room: 26px; --row-triangle-room: 24px;` then `padding-right: var(--row-icon-room); margin-left: calc(-1 * var(--row-icon-room));` and for the triangle variant `calc(var(--row-icon-room) + var(--row-triangle-room))`, with `flex-basis: calc(36px + var(--row-icon-room))`. 36 px is the name column the ruling gives; a `--row-name-min: 36px` would name that too. |
| STD-D2-02 | Minor | `src/app/globals.css:503` (1,074 characters) and `:508` (454 characters); also the breakpoint form in line 502-504 (`(width >= 1024px) and (pointer: fine)`) | CS section 8 (comments explain why, and are readable); CS section 2 (consistency); STD-D1-09 (not fixed) | (a) The block's reason is one comment on one line of 1,074 characters, and another of 454 characters sits inside the block. The same file's action-bar block (lines 408-415 at this revision) wraps its comment over seven lines of about 170 characters. (b) The block again uses the range form `(width >= 1024px)`; the file's older blocks use `(min-width: 1024px) and (pointer: fine)` (`:283-297`). This is one more instance of STD-D1-09, which is not fixed. | A 1,000-character line cannot be read in a diff view or an editor without scrolling sideways, so the next change to the rule will not read the reason first. Two forms of one breakpoint cannot be found by one search. | Wrap the two comments as the action-bar block does (a `/*` on its own line, a `*` on each line, under 170 characters). Write the query as `(min-width: 1024px) and (pointer: fine)` to match the older blocks, or put one line at the top of the file saying the range form is the new standard. |
| STD-D2-03 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts:378` and `:550` | CS section 10 (TypeScript: no `as` casts to silence the compiler) | `ROWS.names[row.slNo as keyof typeof ROWS.names]` is a cast to make a `string` index a four-key record. `consistent-type-assertions` is set to `never` for `src/**` only (`eslint.config.mjs`, block `accucut/no-type-assertions-in-source`), so lint passes; the rule of the standards still applies to tests, and the previous delta found none. Both uses are guarded by `slNo in ROWS.names` (line 548) or a following `original === undefined` test (line 380), so the cast hides nothing today. | The standard says "no `as` casts to silence the compiler". A cast added to a test is copied into the next test. The `undefined` check on line 380 is also dead as typed (the cast says the key exists), which hides that the author expected a miss. | Add one helper next to `ROWS` in `support/deep-tree.ts`: `export const originalNameOf = (slNo: string): string \| undefined => Object.entries(ROWS.names).find(([key]) => key === slNo)?.[1];` and use `const original = originalNameOf(row.slNo);` in both places. |
| STD-D2-04 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts:343,395,464,534` (new; `:186` is older); `:61` (`OWN_WIDTH`) | CS section 1 (DRY); CLAUDE.md section 2 point 4 (use the project's helper); STD-D1-04 (not fixed) | `test.skip(testInfo.project.name === 'mobile' \|\| testInfo.project.name === 'tablet', OWN_WIDTH)` is added four more times (this PR; one older copy was removed). The count of this line in `tests/e2e` is now 21, up from 18 at `ec9fb15b`. `isDesktopProject` exists at `tests/e2e/support/design-system.ts:30`. `OWN_WIDTH` is still defined in two spec files (`estimate-tree-deep-rows.spec.ts:61`, `estimate-tree-width-touch.spec.ts:43`). | The three project names are the contract with `playwright.config.ts`; each new copy is one more place to edit when a project is added. This was raised last delta and the fix was not made. | `test.skip(!isDesktopProject(testInfo.project.name), OWN_WIDTH);` in the four new cases, and move `OWN_WIDTH` to `support/design-system.ts` beside `isDesktopProject`. |
| STD-D2-05 | Minor | `tests/e2e/estimate-tree-deep-rows.spec.ts` (321 to 559 lines; tests at `:342-393`, `:394-462`, `:463-532`); `tests/e2e/support/deep-tree.ts` (566 to 635) | CS section 1 (files <= 400 lines, functions <= 40 lines, justify exceptions inline); STD-D1-05, STD-F-03, STD-F-04 | The deep-rows spec crosses 400 lines in this PR (+238) with no stated reason, and `deep-tree.ts` grows by 69 lines on a file already at 566. Three of the four new test bodies are 52, 69 and 70 lines (a `for` loop over widths with the assertions inline, building a `failures` array). | Long files and long bodies hide which width or term failed; a red CI line names the case but not the loop step. Same class as the open items in the previous delta; no gate. | After G8: split the spec by topic (the plain-row case, the level 5 case, the triangle case) and `deep-tree.ts` into `deep-tree-fixtures.ts` and `deep-tree-measure.ts`, or add one line at the top of each file saying why it stays whole. Pull the shared loop (`for value of WIDTHS: set the width, load, read rows, collect failures`) into one helper. |
| STD-D2-06 | Info (good practice) | `.github/workflows/windows-package.yml:258-302` | CS section 8; CS section 1 (named constants); CS section 7 (security: least harm) | (a) Magic numbers are named and sourced: `$laterUseGb = 5`, `$marginGb = 3`, with the measured run, the 4.9 GB, and the old figure written in the comment above. (b) A `$protected` list and a drive-root test stop a wrong candidate (or an empty or mistaken environment variable) from deleting what the job needs; a null entry is filtered out (`Where-Object { $_ }`). (c) Each removal prints "freed N GB", so the next run says which folders paid. (d) The comment lists what the job uses and so keeps (Node.js, npm, Git, PowerShell 5.1, Pester, PostgreSQL 17, WinSW, age, Visual Studio) and what it does not. (e) The step title no longer says "Android SDK" and nothing else refers to the old title (`git grep` over the tree finds it only in the workflow itself). (f) The product rule is not changed; only the pre-check is stricter. | None. | Keep. |
| STD-D2-07 | Info | CI on `cc89d87b`: check "CI feedback time" `failure` | CLAUDE.md section 9 item 1 (fully green CI), item 4 (CI measurement is frozen until after G8) | The one finished non-cache check on `cc89d87b` when read was `failure`, and the others were not yet concluded. It is not named in the branch protection list (which requires "Stages 1 to 11" only, per the previous delta) and the delta does not touch what it measures. Recorded so the orchestrator checks it with the push run. | A red check on the tip is a question at G8 even if it is not required. | Confirm the push run on `cc89d87b` is green on all required checks (including "Stage 13: Windows package", which was the point of #1148) and record the result; if "CI feedback time" is the frozen measurement, say so in the delta consolidation. |
| STD-D2-08 | Info | `docs/` (not touched by the delta) | CS section 8 (documentation updated when behaviour changes) | The row wrap (A5.26, A5.27, DL-829 to DL-831, DL-833) and the DEF-229 limit (AQP-656) are recorded in the UX ruling and the commit bodies; the story PR touched no file under `docs/`. The workflow comment is the only text for the Windows package step's disk rule beyond ADR-015 Amendment 3. | If the architecture's tree section or the UX spec still describe a one-line Engineer row with the "icon exception" at 248 to 255 px, they now disagree with the code (the E2E case no longer has the exception). | Records pass: confirm the UX spec and the architecture tree-width section name the wrapped row and no longer mention the icon exception. I do not edit those files. |

<details><summary>Detailed notes and code suggestions</summary>

### STD-D2-01 (the icon's room, named once)

**Current** (`globals.css:507-510`)
```css
a[data-part-id] > [data-sl-no] + span { flex: 1 1 62px; padding-right: 26px; }
a[data-part-id] > [data-completeness] { margin-left: -26px; }
a[data-part-id]:has(> svg:not([data-completeness])) > [data-sl-no] + span { flex-basis: 86px; padding-right: 50px; max-width: 100%; }
a[data-part-id]:has(> svg:not([data-completeness])) > [data-completeness] { margin-left: -50px; }
```
**Suggested**
```css
@media (width >= 1024px) and (pointer: fine) {
  a[data-part-id] { --row-name-min: 36px; --row-icon-room: 26px; --row-triangle-room: 24px; flex-wrap: wrap; row-gap: var(--s-1); }
  a[data-part-id] > [data-sl-no] + span { flex: 1 1 calc(var(--row-name-min) + var(--row-icon-room)); padding-right: var(--row-icon-room); }
  a[data-part-id] > [data-completeness] { margin-left: calc(-1 * var(--row-icon-room)); }
  a[data-part-id]:has(> svg:not([data-completeness])) { --row-icon-room: 50px; }
}
```
The triangle variant then only changes the one property, and the four rules for it fall away. (If the custom property is read by children, set it on the link, as above.)

### STD-D2-03 (no cast)

**Current**
```ts
const original = ROWS.names[row.slNo as keyof typeof ROWS.names];
```
**Suggested** (in `support/deep-tree.ts`)
```ts
export const originalNameOf = (slNo: string): string | undefined =>
  Object.entries(ROWS.names).find(([key]) => key === slNo)?.[1];
```
```ts
const original = originalNameOf(row.slNo);
```

### STD-D2-04 (the project helper)

**Current**
```ts
test.skip(testInfo.project.name === 'mobile' || testInfo.project.name === 'tablet', OWN_WIDTH);
```
**Suggested**
```ts
test.skip(!isDesktopProject(testInfo.project.name), OWN_WIDTH);
```
</details>

## Previous Findings

Not a re-review. Carry-overs from `delta-N-ec9fb15b/standards.md` that this delta touches:

| Prior ID | Status at `cc89d87b` | Note |
|----------|----------------------|------|
| STD-D1-01 (CSS floor written three times) | Not fixed, not touched | The new block repeats the pattern in a new place (STD-D2-01). |
| STD-D1-04 (project-name check copied) | Not fixed | Four more copies; count 18 to 21 (STD-D2-04). |
| STD-D1-05 (files over 400 lines) | Not fixed; one more file crosses | `estimate-tree-deep-rows.spec.ts` (STD-D2-05). |
| STD-D1-09 (breakpoint written four ways) | Not fixed | One more instance (STD-D2-02). |
| STD-D1-11 (Stage 13 red on `ec9fb15b`) | Addressed by #1148 in intent | The commit body reports Stage 13 green on the PR run. The push run on `cc89d87b` was not yet concluded when read; see STD-D2-07. |
| STD-F-03, STD-F-04, STD-F-11 | Unchanged | No `eslint-disable` added, so the count of three holds. |

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/final-g8/delta-ec9fb15b-nprime/standards.md`
- Jira / GitHub updates: none made (no Blocker, Critical or Major; the brief asked for one file only)
- Open questions: none
- Risks raised: none new (STD-D2-07 asks the orchestrator to confirm the push run on `cc89d87b`, in particular "Stage 13: Windows package")
- Verdict: **APPROVE WITH COMMENTS**. Findings by severity: Blocker 0, Critical 0, Major 0, Minor 5, Info 3
- Recommended next agent: orchestrator, to fold this into the delta consolidation; reviewer-quality / reviewer-performance for their lanes
