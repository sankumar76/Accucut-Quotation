# End review before G8: consolidated findings

| Field | Value |
|-------|-------|
| Head reviewed | `master` e2483eb6 (whole product; in depth `1fe1581b..e2483eb6`) |
| Date | 2026-12-03 |
| Reports | `standards.md`, `quality.md`, `performance.md` (this folder) |
| Verdicts | standards: **APPROVE WITH COMMENTS**; quality: **REQUEST CHANGES** (1 Major, tests); performance: **REQUEST CHANGES** (2 carried-over evidence Majors) |
| New findings | Blocker 0, Critical 0, Major 2 (QLT-G-01; PRF-G-01, the review ID for DEF-165), Minor 8, Info 15 |

## Blocker, Critical and Major (all must be fixed before G8 unless the delivery lead waives in writing)

| ID | Severity | Reviewer | Where | What | Issue | Status |
|----|----------|----------|-------|------|-------|--------|
| QLT-G-01 | Major | quality | `review-actions.tsx:285-290`, `unlock-dialog.tsx:227-293`, `unlock-client.ts:46` | "Send back to Engineer" has no E2E and no client test (DL-523's permanent tests never landed) | #913 | Test PR in progress (AQP-521) |
| PRF-G-01 | Major (evidence) | performance | `tests/perf/load/seed-estimates.ts:119-124`, `lighthouserc.cjs:40` | No NFR-009/010/011 reading at the head (DEF-165). Likely cause: the load seed does not type the assemblies' required CR-02 fields; the Lighthouse address points at an assembly | #911 (AQP-531) | Harness PR in progress |
| PRF-F-04 | Major (evidence, carried over) | performance | `thread-runner.ts:70-76`, `AccucutApp.xml:18` | Rehearsal-machine export reading (G8-C-NFR10 (b)) not recorded; ADR-017 table still to be applied | #575 | Rehearsal, Fri 4 Dec. **Waiver candidate** (delivery lead) |
| STD-F-03 | Major (carried over, waived) | standards | 196 functions over 40 lines (was 154 at the waiver) | Waived by DL-298 (6); listed at G8 | #577 | Waived; master to tell the delivery lead about the growth |

## Minor and Info

- **New Minors:** QLT-G-02, PRF-G-02 and PRF-G-03, STD-G-01 to STD-G-05. Each goes on the DL-312 Minor list with an issue. STD-G-05 is the architecture.md text for CR-02, a solution-architect docs task before G8.
- **Info:** QLT-G-03 to 05, PRF-G-04 to 07, STD-G-06 to 09. Two are actionable:
  - QLT-G-04: keep `next` pinned at 16.4.5, and run the leave-guard E2E on any bump (affects #632 after G8).
  - STD-G-06: eight rulings cited from code exist only on the records branch, so the records PR must merge before G8.

## Earlier findings

- Every Blocker, Critical and Major from the 21 Nov full review and the CR-01 delta review is fixed or closed by decision, except STD-F-03 (waived) and PRF-F-04 (above).
- Fixed findings whose issues can be closed after the owner confirms: #568 (PRF-F-05 / SQR-01, fixed by #589), #696, and #576 (after the rehearsal).

## Product questions (not blocking G8)

- QLT-G-03: the Engineer is never shown the send-back reason (product-manager).
- PRF review: should an untyped assembly block Calculate? (ux-expert, product-manager).
