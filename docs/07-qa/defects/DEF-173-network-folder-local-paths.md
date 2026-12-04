# DEF-173: Assign task: network folder refuses local folder paths; accept local, UNC, mapped-drive paths and URLs

| Field | Value |
|-------|-------|
| Story / AC | Assign task, network folder field (customer-reported) |
| Severity | Sev-2 Major |
| Priority | P1 (High) |
| Type | Product |
| Status | New |
| Found by / date | the customer (reported to the delivery lead), logged by qa-engineer, 2026-12-04 |
| Build / commit | Reported on the Railway preview (e4d7e6dd); to be checked on master 89b97fc0 |
| Environment | Railway preview |
| Jira / GitHub | AQP-539 / issue #933 |

## Steps to Reproduce
1. As a Lead or Admin, open Assign task.
2. Enter a local folder path (a Windows drive path) in the network folder field.
3. Save.

## Expected Result
UNC paths, local Windows paths (C:\..., D:\...), mapped drives and URLs are accepted.
## Actual Result
A local folder path is refused.
## Evidence
Delivery lead: "the network folder can be a local folder as well. Today it is not accepting to provide a local folder path. Accept any folder structure or URL here."

Security requirements: free text, keep the length limit; store and show as plain text with a copy button, not a live link; never render javascript: or data: as a link; if any http(s) link is kept, check the scheme on the server; check every place the value is shown (Engineer view, emails, Excel). Combined security-and-quality review before merge (CLAUDE.md section 9 (2)).

## Suspected Area (optional)
Not investigated (developers do that).
## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
