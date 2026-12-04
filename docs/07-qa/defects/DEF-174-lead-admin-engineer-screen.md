# DEF-174: Lead or Admin on an Engineer's estimate lacks the Engineer screen: parts-tree legend, input-completeness indicators, layout

| Field | Value |
|-------|-------|
| Story / AC | DEF-131 work (Lead/Admin view and edit of Engineer inputs), customer-reported |
| Severity | Sev-2 Major |
| Priority | P1 (High) |
| Type | Product |
| Status | New |
| Found by / date | the customer (reported to the delivery lead), logged by qa-engineer, 2026-12-04 |
| Build / commit | Reported on the Railway preview (e4d7e6dd); to be checked on master 89b97fc0 |
| Environment | Railway preview |
| Jira / GitHub | AQP-540 (relates to DEF-131, AQP-488) / issue #934 |

## Steps to Reproduce
1. As an Engineer, open an assigned estimate; note the parts-tree legend, the all/some/none inputs-entered indicators and the layout.
2. As a Lead or Admin, open or edit the same estimate.
3. Compare the two screens.

## Expected Result
The Lead or Admin gets the Engineer's screen (parts-tree legend, input-completeness indicators, same layout and states) and keeps their own extras: cost and price visibility, approval actions. NFR-002 still applies: Engineers never see cost.
## Actual Result
The Lead or Admin screen differs: legends and completeness indicators are missing and the layout is not neat.
## Evidence
Delivery lead: "When admin/lead works on the estimate that was assigned to an engineer, the screens are different (doesn't look neat)... doesn't show all the legends, doesn't show the indicator like if all inputs entered/some inputs entered etc. ... they should have the same experience as an engineer."

Size: may be big; give an estimate before building beyond the first slice. /estimates/[code] ceiling 194,100 B (DL-541). Combined security-and-quality review before merge (CLAUDE.md section 9 (2)).

## Suspected Area (optional)
Not investigated (developers do that).
## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
