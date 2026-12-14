# Review Report — AQP-583 (STORY-14.02 "Customer import, read the file and preview") — Delta review 1

| Field | Value |
|-------|-------|
| Reviewer | reviewer-quality (Principal Engineer), delta review after the one combined security-and-quality review (CLAUDE.md §9 (2), DL-747) |
| Review round | 2 (delta 1) |
| PR | #1106 (draft, `do-not-merge` until after G8, DL-734) |
| Previous report | `docs/06-reviews/AQP-583/combined-security-quality.md` (commit `a6631d55`, at `3899948c`) |
| Delta reviewed | `3899948c..9ea81c7b`: `69343d39` (SQR-583-01 to 05), `3338f191` (SQR-583-06), `9ea81c7b` (SQR-583-10 (b)) |
| Delta size | 14 files, +633 / -41 (6 source files, 8 test files). No workflow, `package.json` or lockfile change |
| Date | 2026-12-14 |
| **Verdict** | **REQUEST CHANGES** |

## Summary

The screen fixes are good. **SQR-583-01 to 04 are closed.** In those findings, busy now shows as busy and the synonym pair has its own sentence. After a 413 or 400 the file is cleared, and every refusal sentence is in the ux-spec 0.48 words. The tests behind them are real. The new contract test runs the header rule's output through the strict schema, the JSON round trip, the client reader and the sentence. That closes the gap that let both sides of SQR-583-02 pass against their own assumption. SQR-583-05 is mostly built. The one sentence that is still missing needs a rule from the ux-expert.

What still blocks is the **deliberate red guard of SQR-583-06**, in two ways:

- **SQR-583-19 (Major, new).** The guard is a unit test, so it fails in Stage 6. On every run of this branch, until the planner lands, Stages 7 to 11b are skipped. Those are the audit, licence check, build, migrations, integration tests, **security tests (including the new SQR-583-10 (b) test)**, changed-code coverage and the JS budget. Run 49343278623 shows exactly this. The guard can live where it costs nothing, and moving it needs no workflow change.
- **SQR-583-06 (partly closed, Minor).** The guard looks only for the name `unplannedImport`. In a scratch copy, an alias of the placeholder under another name turned the guard **green with the 501 placeholder still wired**.

| Severity | Count (open after this delta) |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 1 (SQR-583-19, new) |
| Minor | 6 (SQR-583-05, 06 and 10, carried and partly closed or open; new SQR-583-18, 20 and 21) |
| Info | 1 (SQR-583-22, new) |

Closed in this delta: **SQR-583-01, 02, 03 and 04**. These were deferred as the developer stated, and are not counted above: Minors SQR-583-07, 08, 09 and 11, and Infos SQR-583-12 to 17. They stay as recorded in the first report.

## Checks Run

| Check | Command | Result |
|-------|---------|--------|
| Delta read | From the records worktree: `git fetch origin feat/AQP-583-customer-import-preview`, `git diff 3899948c..9ea81c7b`, `git show 9ea81c7b:<file>` | Read in full: the whole diff. Also read at the head: `use-customer-import.ts`, `customer-import-screen.tsx`, `customer-import-texts.ts`, `api-client.ts` (`sendJson`, `refusalFrom`), `notice.tsx`, `ui/badge.tsx`, `customer-import-headings.ts` (imports), `customer-import-service.ts` (the placeholder and `planner`), `composition.ts` (wiring), `customer-import-zip.ts` (what it reads), `customer-import-client-graph.test.ts`, `ci.yml` (stage order and conditions) |
| Design of record | `docs/03-ux/ux-spec.md` SCR-28 (section 0.11.8, the 0.48 rule, Accessibility); ADR-023 at `9b730ebe` | Read |
| Unit and security tests, locally | `git archive 9ea81c7b` into a scratch copy outside the repository, with the main checkout's installed modules (jszip 3.10.2, exceljs 4.4.0, vitest 5.0.5, the versions the branch's lockfile pins); `vitest run` on `customer-import-zip-vs-jszip`, `customer-import-placeholder-guard`, `customer-import-heading-contract`, `customer-import-hook`, `customer-import-client` | **43 passed, 1 failed** (the guard, as intended). The SQR-583-10 (b) test passes. |
| Guard bypass, locally | In the scratch copy only: `export const notYetPlanned = unplannedImport;` added to `customer-import-service.ts`, and `composition.ts` wires `notYetPlanned` | The guard **passes** (3 of 3) while the 501 placeholder is still the production planner (SQR-583-06) |
| CI | `gh run view 49343278623` and the job log of "Stages 1 to 11b" (read only) | See "CI result" |
| E2E locally | not run | **Not run, as briefed.** No browsers and no servers. |

## 1. Each finding of the first review

| ID | Sev. (round 1) | Status | Evidence at `9ea81c7b` | Tests |
|---|---|---|---|---|
| SQR-583-01 | Critical | **Closed** | `customer-import-client.ts` `sendImportPreview` wraps `fetch`. On a 503 it reads a **clone** of the body, and when `code === 'EXPORT_BUSY'` with a string `title` it keeps a refusal. `sendJson` still reads the original body and applies its own rules, including the 401 session end. A `failed` outcome is replaced by the busy refusal only then. The shared `api-client.ts` is unchanged. In the hook, `busy` keeps the file, so Preview import stays enabled, as ux-spec 0.11.8 "Portal busy" says | Unit: a 503 `EXPORT_BUSY` gives `refused`, and `previewRefusalOf` gives `busy`; a 503 with another code, a 500, and a 503 that is not JSON stay `failed`. Hook: "stays chosen when the portal is busy". E2E (new, not yet seen): the busy state |
| SQR-583-02 | Critical | **Closed** | `customer-import-headings.ts:133`: `synonymPair` is true when the `shortName` group holds both a heading and its synonym. `importRefusalSchema` takes `synonymPair: z.literal(true).optional()`, still strict. `toImportRefusal` carries it only when it is `true`. `refusalSentence` shows the pair sentence only for `synonymPair === true && headings.length === 1` | `customer-import-heading-contract.test.ts` covers the pair, "Customer Code" twice, the pair plus "Mobile" twice, two plain headings twice, and a `false` flag refused by the schema. The header and reader tests now expect the flag. See SQR-583-18 for the one case the flag cannot fix |
| SQR-583-03 | Critical | **Closed** | `use-customer-import.ts`: `too-large` and `malformed-upload` call `setFile(null)` before the phase is set, so Preview import is disabled and `Choose a file first.` shows | `customer-import-hook.test.ts`: 413 and 400 clear the file; a content refusal, busy and a failure keep it. E2E (new, not yet seen): the 400 path |
| SQR-583-04 | Major | **Closed** | `customer-import-texts.ts`: sheet missing (several sheets, one, none), no customers, over 2,000 (two sentences, `en-US` grouping) and could-not-open are the 0.11.13 words exactly. `namesList` writes `"A"`, `"A" and "B"`, `"A", "B" and "C"`, and over five, the first five then `and N more`. `kind: 'other'` shows `COULD_NOT_CHECK_TITLE` and `COULD_NOT_CHECK_TEXT`, never the server's title | Every sentence is pinned with `toBe`. Lists are tested at 1, 2, 3, 5, 6 and 8 names. 123,456 gives `123,456` |
| SQR-583-05 | Major | **Partly closed; the rest is Minor** | Built: (a) **focus** moves to the notice through `Notice`'s `focusId` (`tabIndex=-1`). It moves once per answer, and only when a check ends without a preview. (b) **Chips** come from `refusalDetail()` with the shadcn `Badge`, and the sheet-missing card is `What does not match`. Labels, note sentences and the pair chips match 0.11.8, except the two labels of SQR-583-21. (c) **`Choose another file`** clears the file and opens the chooser. **Not built:** the sentence `"Mobile No." may be the "Mobile" column renamed. Rename it back and choose the file again.` (0.11.8 "File rejected: heading missing"). The server never guesses `renamedFrom` (`customer-import-preview.ts:225`). The screen could say it from `missing` and `extra` alone, but no rule says when. `Download the current list` is known open work and is not counted | Unit `refusalDetail` (all codes). E2E heading-missing (new, not yet seen) asserts focus, the label, a `Mobile` chip and the button |
| SQR-583-06 | Major | **Partly closed; the rest is Minor** | See section 2. The guard is mechanical and red now: CI Stage 6 has exactly one failure, this one. It can be passed by renaming, and it costs most of CI (SQR-583-19) | `customer-import-placeholder-guard.test.ts` |
| SQR-583-10 | Minor | **(a) Open. (b) Partly closed. Stays Minor** | See section 3 | `tests/security/customer-import-zip-vs-jszip.test.ts` |
| SQR-583-07, 08, 09, 11 | Minor | Deferred as the developer stated; unchanged | — | — |
| SQR-583-12 to 17 | Info | Unchanged | — | — |

## 2. The deliberate red guard (SQR-583-06): the coordinator's conditions

| Condition | Result |
|---|---|
| It fails **only** while the production composition wires the 501 placeholder | **Not met in full.** It fails while the **name** `unplannedImport` appears outside comments in `composition.ts` (`placeholder-guard.test.ts:16-18`). That is a proxy for the placeholder being wired. (1) **It can be passed by a trivial change while the placeholder is still wired:** an alias in the service (`export const notYetPlanned = unplannedImport;`) wired under the new name turned the guard green in a scratch copy. So would renaming the export when the planner story reorganises the file. (2) A string literal in `composition.ts` holding `/*` would make the comment stripper drop real code, and the guard could then pass wrongly. No such literal exists today. (3) If `composition.ts` moves, the guard fails with ENOENT. That is loud and harmless. `planner` has no default in `createCustomerImportService`, so leaving out the line is not a bypass. |
| Its message names SQR-583-06 and says "remove when the planner story lands" | **Met.** It is the assertion message (`:37-40`) and the file header. |
| Proven both ways | **Met for the detection function** (placeholder found; stub planner and comment-only mention not found). Against the real file it is proven red only, which is all it can be today. The green side follows from the function test. |
| No workflow changes | **Met.** But see SQR-583-19: without a workflow change, where the guard lives decides which CI stages are lost. |

**Fix (Minor):** make the guard hard to pass while the behaviour remains. Also fail while the 501 code `IMPORT_PLAN_NOT_BUILT` appears anywhere under `src/`, outside comments. That code *is* the user-visible fault, and the planner story removes it with the placeholder. Then a rename of the planner alone no longer turns the guard green. For example:

```ts
const srcFiles = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter((f) => /\.tsx?$/.test(f));
const offenders = srcFiles.filter((f) => /\bIMPORT_PLAN_NOT_BUILT\b/.test(stripComments(readFileSync(f, 'utf8'))));
expect(wiresThePlaceholder(composition) || offenders.length > 0, 'SQR-583-06: ... remove when the planner story lands').toBe(false);
```

Add a detection case where the alias is wired under another name and the code is still present. The guard must still find it.

## 3. The zip differential test (SQR-583-10)

- **(a) Open (Minor), as the developer declared.** The two-fault cases of ADR-023 11.3 are still not pinned: no `Mobile` and no rows gives `IMPORT_HEADING_MISSING`; 2,413 rows and an unnamed column with data gives `IMPORT_COLUMN_UNNAMED`.
- **(b) Partly closed.**
  - **Loading JSZip through `createRequire` from ExcelJS's location is acceptable under the layering and dependency rules.** It lives in `tests/security`, never in `src`. `package.json` and the lockfile are untouched, so no direct dependency is added. It loads **the very copy ExcelJS loads**, which is the point of the test. If ExcelJS ever drops or nests JSZip, the test fails loudly, which is trigger 1 of 11.4 working as intended. The `typeof import('jszip')` is a type position only. Lint (Stage 4) and type-check (Stage 5) are green on `9ea81c7b`.
  - **Remaining gaps (Minor):**
    1. The corpus (`zip-vs-jszip.test.ts:42-49`) has no archive with **one name used twice at two different offsets**. Our check accepts that, because it never reads names, and JSZip keeps one copy. It is the one known accepted difference, in the safe direction.
    2. The assertion (`:57`) is **equality** of the sorted non-empty lengths, where the header says "no file entry the check did not list", which is a **subset**. On that archive the test would fail by mistake. Assert that every JSZip length is matched by a distinct listed length (multiset subset), and add the duplicate-name archive. Optionally compare names and lengths as pairs, not lengths alone.
  - **It has not run in CI.** It is in Stage 11, which was skipped (SQR-583-19). I ran it locally on `9ea81c7b`, and all 8 cases pass.

## 4. Findings

### SQR-583-19: Major (new): the red guard fails in Stage 6 and skips Stages 7 to 11b on every run

- **Where:** `tests/unit/customer-import-placeholder-guard.test.ts`; `.github/workflows/ci.yml:230` (Stage 6 runs `vitest run tests/unit`), and Stages 7 to 11b after it (`:237-314`), none with `if: always()`.
- **Issue:** a step that fails skips every later step of the "Stages 1 to 11b" job. While the placeholder is wired, the guard fails Stage 6. Lost on every run until the planner lands: Stage 7 dependency audit, Stage 8 licence check, Stage 9 build, Stage 10 migrations and drift check, Stage 11 integration, contract, **security** and acceptance tests, changed-code coverage, and Stage 11b JS budget. Run 49343278623 shows exactly this (steps 19 to 28 "skipped").
- **Impact:** for the rest of 14.02, the planner work, CI proves nothing past Stage 6. That covers the build, the migrations and the integration tests of the service and route. It covers the new SQR-583-10 (b) security test. And it covers the **JS budget, which this story has already broken once** (`3899948c`). Faults in those stages pile up unseen and all show at once when the planner lands. Delta reviews cannot cite CI for them. Merge safety is not at risk (a red run cannot merge), but the feedback loop is.
- **Fix (no workflow change). Choose one:**

| Option | Where the guard runs | Skipped while it is red | Still proven |
|---|---|---|---|
| **(a)** Move the file to `tests/acceptance/` (vitest, unchanged code) | Stage 11 only. Stage 11 runs `tests/unit tests/integration tests/security tests/acceptance` in one command, and Stage 6 runs `tests/unit` only | **Stage 11 changed-code coverage** and **Stage 11b JS budget** | Stages 1 to 10 (audit, licence, build, migrations, drift), and every Stage 11 test with its results reported in full, because vitest reports all failures of the run |
| **(b)** Make it a Playwright spec in `tests/e2e/` (a `test()` that reads the file, using `test` from `tests/e2e/support/test.ts` as the lint rule requires) | The E2E job (Stage 12), one shard, at the three widths | **Nothing in "Stages 1 to 11b"**. The E2E shard that holds it is red, so the aggregate "Stages 1 to 11" job is red and merge stays blocked | All of Stages 1 to 11b, and every other E2E test. Cost: the guard runs three times plus retries, and a source-reading check sits among browser tests, which is unusual and needs a header comment |

  (b) keeps the most proof. (a) is the cleaner place for a source check, but it still loses the JS budget, which matters for this story. Either way, keep the SQR-583-06 fix and the "remove when the planner story lands" message.
- **Test that catches it:** the next CI run. Stages 7 to 11b (or 7 to 11 for option (a)) must show "success", not "skipped".

### SQR-583-18: Minor (new): "Customer Short Name" twice is told "Customer Code" more than once

- **Where:** `src/lib/masters/customer-import-headings.ts:129-133`; `customer-import-texts.ts:86`.
- **Issue:** the server names a repeated heading by the template's spelling. A file whose row 1 has "Customer Short Name" in two columns, and no "Customer Code", gets `headings: ['Customer Code']` with no `synonymPair`. The screen then says `Row 1 has "Customer Code" more than once.`, and the chip reads `Customer Code`, a heading that is not in the file. This was already there in round 1. The new contract test does not cover the case.
- **Impact:** a rare file gets a sentence that points at the wrong heading. The Admin cannot find "Customer Code" in row 1.
- **Fix:** name the repeated heading as found when every column of the group is the synonym. For example, the refusal carries `headings: ['Customer Short Name']` for that group. Or add `asFound` names next to the template names. Add the case to `customer-import-heading-contract.test.ts`: the sentence must name "Customer Short Name".

### SQR-583-20: Minor (new): the missing heading among the 11 template chips is marked by colour alone

- **Where:** `customer-import-texts.ts:132`; `customer-import-screen.tsx:108`.
- **Issue:** in the group "The 11 headings of the template", the missing heading differs from the other ten only by the `danger` tone of its `Badge`. ux-spec SCR-28 Accessibility, "Not by colour", and WCAG 1.4.1 forbid that. The `Badge` component itself says "icon plus text, never colour alone". The other groups are fine: their labels say what the chips mean.
- **Impact:** a colour-blind or screen-reader user cannot tell which of the 11 is missing from this group, although the first group says it.
- **Fix:** give the marked chip an icon (for example `CircleX`) and hidden text ("missing"), or the words drawn in the mock-up. Test: the unit test asserts the marked chip's text or flag, and the E2E finds the missing chip by its accessible name.

### SQR-583-21: Minor (new): two chip labels are not in the spec

- **Where:** `customer-import-texts.ts:132` (`The 11 headings of the template`) and `:143` (`Headings that appear more than once (n)`).
- **Issue:** 0.11.8 draws "the 11 template headings with the missing one marked" with no label. It gives a chip label for the pair only, and says a heading twice in any other way "is refused for the same reason". Both labels are invented copy (build-must-match-design).
- **Impact:** wording that no one has reviewed, on a refusal state.
- **Fix:** the ux-expert confirms these words or gives others, and the developer aligns. The unit tests pin whatever is ruled.

### SQR-583-22: Info (new): "Choose another file" loses focus when the chooser is cancelled, and is not exercised end to end

- **Where:** `customer-import-screen.tsx:173-175`.
- **Issue:** `remove()` moves the phase to `choose`, so the refusal details, and the button itself, unmount. If the Admin cancels the native chooser, focus falls to `body`. No E2E presses the button. That needs `page.waitForEvent('filechooser')`.
- **Recommendation:** after `remove()`, move focus to the `Choose file` button (the file box, as 0.11.8 does after Cancel) before opening the chooser. Add an E2E case that presses the button, accepts the file chooser event, and asserts that the file is cleared and Preview import is disabled.

## 5. Regressions and new issues in the changed files

- **First-load code (NFR-009):** `customer-import-texts.ts` now imports `CUSTOMER_IMPORT_HEADINGS` from `customer-import-headings.ts`, whose only import of the preview module is `import type`. So zod is still not reached, and `customer-import-client-graph.test.ts` is green in Stage 6. Stage 11b, the measure of record, **did not run** (SQR-583-19).
- **Shared components:** `Notice` and `Badge` are used through their existing props. Nothing shared changed.
- **`sendImportPreview`:** reading a clone of a 503 body before `sendJson` reads the original is sound for a small problem body. The busy refusal replaces only a `failed` outcome. No other path changed.
- **Focus effect:** keyed on the `phase` object, which changes only when an answer arrives or the Admin chooses or removes a file. It never runs while typing.
- **Security:** none of the delta touches the server's rules, the zip check, the token or the logs. The new `synonymPair` member is a literal `true` in a strict schema and carries no value.
- No test was weakened. Every changed expectation is the ruled change: the pair flag, and the 0.48 words.

## 6. CI result

CI run 49343278623 on `9ea81c7b`, read with `gh run view` and the job log (read only):

- **"Stages 1 to 11b": failure at Stage 6.** Stages 1 to 5 passed: install, secret scan, data-file check, lint, type-check. In Stage 6, **exactly one test failed, the SQR-583-06 guard; 13,749 passed** (638 of 639 files). The new client, hook, heading-contract, header, reader and client-graph tests are green. **Stages 7 to 11b were skipped.**
- **Stage 12 E2E, shards 1 to 5: still in progress when last checked** (one re-check with `gh run view 49343278623 --json jobs`). **I could not see their result.** The new E2E cases (busy, upload not readable, and focus, chips and button on the heading-missing refusal) are read as sound, but they have not been seen to pass. The orchestrator relays the result. A failure there re-opens the matching finding.

## Issues for other roles

- **ux-expert:** (1) the rule for the sentence `"<extra>" may be the "<missing>" column renamed. Rename it back and choose the file again.` (0.11.8, heading missing). Say when the screen may say it, given that the server never guesses (for example only when exactly one heading is missing and exactly one extra heading is present), or withdraw it. That closes the rest of SQR-583-05. (2) The two labels of SQR-583-21. (3) How the missing heading is marked among the 11 (SQR-583-20).
- **orchestrator / delivery lead:** SQR-583-19. Until the guard moves, CI on this branch proves nothing past Stage 6, so no delta review can cite CI for the build, migrations, integration, security tests or JS budget. The scratch copy used for the local runs is being cleaned up by the delivery lead, as routed by the orchestrator.

## Hand-off

- Status: COMPLETE
- Artefacts written/updated: `docs/06-reviews/AQP-583/delta-1.md`
- Jira / GitHub updates: none (the orchestrator relays). Read only: `gh run view 49343278623` and its "Stages 1 to 11b" job log
- Open questions: the ux-expert rule for the "may be renamed" sentence (SQR-583-05); SQR-583-20 and 21 wording
- Risks raised: SQR-583-19 (no CI proof past Stage 6 while the guard is red); SQR-583-06 (the guard can be passed by renaming)
- Recommended next agent: developer. Move the guard (SQR-583-19, option (a) or (b)) and key it also on `IMPORT_PLAN_NOT_BUILT` (SQR-583-06). Fix SQR-583-18 and 20, and the SQR-583-10 (b) corpus and subset assertion. Then delta review 2, on a run whose Stages 7 to 11b (or 7 to 11) have run.
- Verdict: **REQUEST CHANGES**. Open: Major 1 (SQR-583-19), Minor 6 (SQR-583-05, 06, 10, 18, 20, 21), Info 1 (SQR-583-22). Closed in this delta: SQR-583-01, 02, 03, 04.
