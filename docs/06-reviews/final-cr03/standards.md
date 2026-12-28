# Review Report — CR-03 final full review — Standards

| Field | Value |
|-------|-------|
| Reviewer | reviewer-standards |
| Review round | 1 |
| Base…branch | CR-03 code as merged on `master` (detached worktree) |
| Commit reviewed | `9ba739b0` |
| Date | 2026-12-28 |
| **Verdict** | **APPROVE WITH COMMENTS** (no Blocker, Critical or Major) |

## Summary

The CR-03 code meets the security and convention rules that matter for G8. Every checkpoint route is Admin only and checked again in the service, every destructive action asks for the password on the one shared lock, no answer carries a rate, formula or snapshot value, and the migration follows the DEF-163 and ADR-025 rules. The findings are small: a few screen sentences that were not updated to the SCR-21 design, stale comments, some dead code and size limits. STD-01 is the one I would fix before G8, because it tells the Admin something incomplete about what a checkpoint saves.

| Severity | Count |
|----------|-------|
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 6 |
| Info | 3 |

## Checks Run

The brief forbids builds, test runs, containers and npm, so no tooling gate was run locally.

| Check | Command | Result |
|-------|---------|--------|
| Lint, type-check, unit tests, secret scan, dependency audit, licence check, E2E | CI check runs of PR #1223 (read only; its squash is `9ba739b0`) | 7 of 7 check runs `success`. They ran on the PR head commit, not on the squash commit |
| Format check | none | No format-check command is defined for this project. Not run |
| Migration rules (DEF-163, ADR-025) | read `prisma/migrations/20261223100000_checkpoint_master_data/migration.sql` | Pass: `BEGIN;`, then `SET LOCAL lock_timeout = '5s';` as the second statement, `COMMIT;` last |
| Route authorisation | read `src/server/http/route-manifest.ts`, the seven checkpoint API handlers and the services | Pass: all API rows and pages `ADMIN_ONLY`; services call `assertMayEditConfiguration` before reading |
| Password step-up and lockout | read `step-up-service.ts` and the revert, delete, restore and purge services | Pass: reserve before check, one `stepup` lock; logs hold `userId` and `requestId` only |
| NFR-002 in answers, preview and audit | read the view schemas, preview service and audit shapes | Pass: strict schemas; counts, names, times and one opaque hash only |
| SQL | read the CR-03 repositories | Pass: parameterised; `$executeRawUnsafe` takes only fixed statements, a constant table list or a checked integer |
| Test hygiene in CR-03 tests | grep for `.only`, `.skip`, `TODO`, `console.log`, e-mail domains | Pass: none found in CR-03 tests; reserved test domains only |
| Suppressions in CR-03 source | grep for `eslint-disable`, `@ts-ignore`, `any` | None found |
| SCR-21 texts against the code | `docs/03-ux/ux-spec.md`, `docs/03-ux/screens/SCR-21.html` against the texts files | Match, except STD-01 and STD-02 and the known `estimates: null` limit (#1213) |

## Findings

| ID | Severity | File:line | Rule / NFR / AC | Issue | Impact | Suggested fix |
|----|----------|-----------|-----------------|-------|--------|---------------|
| STD-01 | Minor | `src/components/features/config/checkpoints-texts.ts:8-9`; `src/components/features/config/checkpoints-screen.tsx:89` | Coding Standards §8; ux-spec SCR-21 for CR-03 item 2; `SCR-21.html:49` | The page description still says a checkpoint saves "the field and formula configuration". The current card still says `Version`, not `Configuration version`. The meta description is also R2 wording | The first sentence on the screen leaves out master data, which a revert overwrites. The build differs from the design | See details |
| STD-02 | Minor | `src/components/features/config/deleted-checkpoints-texts.ts:65-66`; `purge-checkpoint-texts.ts:26-27`; `src/lib/config/deleted-checkpoints-phase.ts:53-54` | ux-spec SCR-21 for CR-03 item 7 ("Specified in words, not drawn"; line 2509) | For Restore and Delete permanently, the no-answer words and the "gone" (404) words differ from the spec | Design and build disagree. The Admin is not told to look at Deleted checkpoints after an unanswered request | Use the spec words, or have the ux-expert amend item 7 |
| STD-03 | Minor | `config-checkpoint-service.ts:64-65, 381`; `config-checkpoint-repository.ts:24, 31`; `src/server/views/schemas/config-checkpoints.ts:94`; `route-manifest.ts:378` | Coding Standards §8; review checklist 11 (no TODO without a ticket) | Comments describe the code before CR-03, and one is false | A maintainer is misled about what reads Restricted data and what is still open | See details |
| STD-04 | Minor | `src/lib/config/revert.ts:23-31, 53, 64`; `src/lib/config/checkpoint.ts:45`; `config-checkpoint-repository.ts:172, 389` | Review checklist 11 (dead code); Coding Standards §1 | `planRevert`, `RevertPlan`, `UnusableField`, `unusableMessage` and `findNameOfVersion` have no production caller. `revertVersionChangedMessage` has no caller at all | Two revert planners exist; a later fix can land in the unused one and its tests still pass | Delete them and the tests that only cover them |
| STD-05 | Minor | `src/server/services/config-checkpoint-service.ts` (497 lines); `revertInTransaction` from line 341 | Coding Standards §1 (files ≤ 400 lines, functions ≤ 40; justify exceptions inline) | Both limits are passed with no inline justification | The most critical CR-03 path is harder to review | Move the revert (plan, apply, automatic checkpoint) to its own module, or state the reason in the file |
| STD-06 | Minor | `config-revert-preview-service.ts:42`; `src/lib/config/checkpoints-phase.ts:60`; `config-checkpoint-repository.ts:142, 153`; `deleted-checkpoint-repository.ts:94, 101`; `views/schemas/config-checkpoints.ts:48, 70`; `audit-events.ts:575, 582` | Coding Standards §1 (DRY; no magic strings) | A constant is redeclared, a code is typed as a literal, and the kind list is retyped in eight places | A change to a sentence, code or kind can be made in one place and missed in another, with no type error | Import `CHECKPOINT_NOT_FOUND_MESSAGE`, `NOTHING_TO_REVERT_CODE` and `CHECKPOINT_KINDS` |
| STD-07 | Info | `config-checkpoint-service.ts:325, 476`; `deleted-checkpoint-service.ts:167`; `config-checkpoint-repository.ts:319, 351`; `master-revert-repository.ts:328`; `master-snapshot-repository.ts:88`; `src/lib/config/revert-plan.ts:106` | Coding Standards §10 (typed `AppError` subclasses), §4 | Integrity faults are plain `Error` (or `Error` subclass). The log keeps the error name and code, not the message | A missing snapshot, a wrong row count and a clash of names all log alike. This is a repo-wide habit, not new in CR-03 | A small `AppError` subclass with status 500 and a stable code per fault. Hardening or later |
| STD-08 | Info | `docs/03-ux/ux-spec.md:2415, 2485`; `docs/04-architecture/adr/ADR-022-checkpoints-include-master-data.md:254` | Coding Standards §8 | The documents say #1227 is "not merged" and #1231 is "pending merge". Both are on `master` (`950da66a`, `2c29d8a4`) | Stale status in the design of record | Update the status lines in the next records PR |
| STD-09 | Info | `src/server/services/config-revert-preview-service.ts:95` | Coding Standards §10 (do not silence the type checker) | `checkpoint.masterSnapshotId ?? ''` supplies a value that can never be used | If `withMasters` changes, an empty ID reaches the repository | Branch on `checkpoint.masterSnapshotId === null` itself |

<details><summary>Detailed notes and code suggestions</summary>

### STD-01

**Current**
```ts
export const CHECKPOINTS_META_DESCRIPTION = 'Save named checkpoints of the worksheet configuration and revert to one.';
export const CHECKPOINTS_DESCRIPTION = 'Save the field and formula configuration under a name, and go back to it later. Checkpoints never touch estimate data.';
```
```tsx
<dt className="text-ink-2">Version</dt>
```
**Suggested** (the description is the mock-up's, word for word; the meta line needs the ux-expert's agreement)
```ts
export const CHECKPOINTS_META_DESCRIPTION = 'Save named checkpoints of the configuration and the master data and revert to one.';
export const CHECKPOINTS_DESCRIPTION = 'Save the configuration (fields and formulas) and the master data under a name, and go back to them later. Checkpoints never touch estimate data.';
```
```tsx
<dt className="text-ink-2">Configuration version</dt>
```
The field hint, the help line and the revert dialog already name master data correctly, so no one is led to a revert without being told. That is why this is Minor.

### STD-02

| Case | Spec (item 7) | Build |
|------|---------------|-------|
| Restore, no answer | `The portal did not answer.` / `It is not known whether the checkpoint was restored. Look at Deleted checkpoints and the list before you try again.` | `The portal did not answer, so it is not known whether the checkpoint was restored. Look at the list before you try again.` |
| Delete permanently, no answer | the same, with "deleted permanently" | `... whether the checkpoint was deleted. Look at the list before you try again.` |
| Gone (404) | warning alert `Checkpoint "<name>" is no longer in Deleted checkpoints.` / `It may already have been restored, or removed, in another window. The list is up to date.` | the server's `That checkpoint is not in Deleted checkpoints.` in the dialog; the list is read again |

The Delete (hide) "gone" notice is built as specified.

### STD-03

- `config-checkpoint-service.ts:64-65`: "names the version that is the latest when the insert runs, in one statement". Save is now a `REPEATABLE READ` transaction of several statements that also builds, hashes and stores the master snapshot (ADR-022 Decision 3). Say so.
- `config-checkpoint-service.ts:381` and `views/schemas/config-checkpoints.ts:94`: "until they are wired" and "C3-3b". C3-3b is merged and the counts are still `null`. Name the ticket: `// TODO(#1213): the revert's own estimate counts are not wired; the answer carries none.`
- `config-checkpoint-repository.ts:24`: "No method reads a snapshot's content". `readStoredSnapshot` (line 315) reads it. Suggested: "Only `readStoredSnapshot` reads a snapshot's content (Restricted, NFR-002); it serves the revert preview and never leaves the server."
- `config-checkpoint-repository.ts:31`: "A revert is by this ID until C3-3". A revert is by checkpoint ID now.
- `route-manifest.ts:378`: "none of the three routes". CR-03 added more checkpoint rows under this comment; say "none of these routes".

### STD-06

```ts
// config-revert-preview-service.ts
import { CHECKPOINT_NOT_FOUND_MESSAGE } from '../../lib/config/checkpoint-delete';

// checkpoints-phase.ts
const NOT_WHAT_THE_SCREEN_SHOWED = new Set<string>([NOTHING_TO_REVERT_CODE]);

// repositories, views, audit shapes
kind: z.enum(CHECKPOINT_KINDS),
```

</details>

## Good practice worth keeping

- The delete, restore and purge services write the audit entry and then the change in one transaction, and refuse any row count other than one. The database guards enforce the same pairing.
- The revert writes its `master.*` entries and `config.reverted` in the revert's own transaction, with strict shapes that hold counts and records only.
- Refusal bodies are built key by key, and the route wrapper never logs an error message.
- Passwords are cleared from the dialog state as soon as they are sent.
- The CR-03 migration narrows the runtime role to column grants and pins `search_path` on the `SECURITY DEFINER` purge function.
- AQP-685 (#1218) and #1231: the customer list is read inside the revert transaction, and `hashRevertBase` keeps the token opaque. No standards finding in either.

## Not covered here

- `estimates: null` in the revert answer is a known, recorded limit (#1213, ux-spec SCR-21 for CR-03, customer acceptance report). Its acceptance is not a standards question.
- Correctness, test adequacy and speed belong to reviewer-quality, reviewer-performance and QA.
