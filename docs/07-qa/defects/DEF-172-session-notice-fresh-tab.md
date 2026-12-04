# DEF-172: Session ended notice shows in a fresh tab or browser; it should show only in the tab whose session ended

| Field | Value |
|-------|-------|
| Story / AC | Authentication, session expiry notice (customer-reported) |
| Severity | Sev-2 Major |
| Priority | P1 (High) |
| Type | Product |
| Status | New |
| Found by / date | the customer (reported to the delivery lead), logged by qa-engineer, 2026-12-04 |
| Build / commit | Reported on the Railway preview (e4d7e6dd); to be checked on master 89b97fc0 |
| Environment | Railway preview |
| Jira / GitHub | AQP-538 / issue #932 |

## Steps to Reproduce
1. Sign in; let the session end (12 hours) or expire it in a test.
2. In the same tab the "session ended" notice is correct.
3. Open a new tab or a new browser and go to the website.

## Expected Result
The notice shows only in the tab whose session ended. A fresh tab or browser, with an expired or missing session, gets the plain sign-in screen.
## Actual Result
The fresh tab or browser also shows "Your session ended".
## Evidence
Delivery lead: "When a session ends after 12 hours that is fine to show 'your session ended' on the same tab on the browser. But when I open a new tab/new browser and go to the website, show the login screen. Do not show 'Your session ended'."
Direction: do NOT weaken the session expiry itself; only change which message appears.

## Suspected Area (optional)
Not investigated (developers do that).
## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | |
| Regression test added | developer | | |
| Verified | qa-engineer | | |
