# DEF-237: SCR-06 picking a row in the parts tree blanks the tab title for 13 to 30 ms on the production server, so a screen reader also reads the page heading (Product; pre-existing since AQP-488; Sev-3, known limit for the first update)

> Logged 2026-12-19 by qa-engineer, on master's grade (DL-905, from QA's record `71a571d8`) and the delivery lead's answer (option A, "First update"). From the job logs of #1162's run 50442141824, read as data. **Nothing was run, no local browser.**

| Field | Value |
|-------|-------|
| Story / AC | The Lead's and Admin's estimate review page (SCR-06), the parts tree's row link; built by DEF-131 stage 2T (AQP-488, `ff7837d5`, 2026-11-29). No AC names the title during a row pick. Found while reading DEF-161 finding 2 (AQP-525) |
| Severity | **Sev-3 Moderate** (master, DL-905; DL-892 (3) outcome P2) |
| Priority | **P3** (Jira Medium). Placement: known limit for the first update; decision 5 gains it |
| Type | **Product; pre-existing** (since AQP-488), not new in N-double-prime `9b230d3b` |
| Status | **Open. Accepted as a known limit for the first update (the delivery lead, 2026-12-19, option A; DL-905).** No fix PR before G8. B (fix before G8) was not chosen: a product change would re-freeze the release |
| Found by / date | qa-engineer, 2026-12-19, reading #1162's run 50442141824 (head `bf73528e`) under DL-895 (4) |
| Build / commit | Found on `bf73528e` (master `9b230d3b` plus the [DIAG-T] recorder, test files only). The behaviour is in `9b230d3b` itself: `src/components/features/estimate-review/review-tree-row.tsx:88`, `<Link href={inputsHref(code, node.slNo)} ...>` |
| Environment | CI, the production server (`next start`), Playwright [desktop], [tablet], [mobile], the Lead. Synthetic data |
| Jira / GitHub | [AQP-664](https://sankumar76.atlassian.net/browse/AQP-664) (Bug, Medium; labels ai-delivery, aiid-DEF-237, agent-qa-engineer, bug, sev-3, known-limit, final-review; relates to AQP-525) / [#1171](https://github.com/sankumar76/Accucut-Quotation/issues/1171) (bug, sev-3, ai-delivery, final-review; the repository has no `known-limit` label) |
| Related | DEF-161 (AQP-525), finding 2; DL-891, DL-892, DL-895 (4), DL-905; decision 5 of `g8-readiness-decisions.md` |

## Steps to Reproduce
Invented data only. As the Lead, with a screen reader (or read the announcer region), on the estimate review page of a Draft with a Main Assembly and a Part:
1. Open the page. The tab title reads "Estimate · Accucut RFQ Portal".
2. Pick a row in the parts tree (the row's link changes `?row=` and the address hash with a soft navigation).
3. Read what the screen reader says, or the text of Next's route announcer.

## Expected Result
Picking a row announces nothing extra (the page title did not change), or the title.

## Actual Result
For about 20 ms (13 to 30 ms in the logs) the page's `<title>` is removed and `document.title` reads "". Next's route announcer reads it during that window and, with an empty title, takes the page's `h1`: the region then holds "Estimate Q-2026-NNNN", an extra, correct message. The title comes back with the same text. Nothing is lost or changed, focus does not move, and the page keeps its title.

| Production case | Empty window (recorder ms) | Announcer at the scan |
|-----------------|----------------------------|-----------------------|
| desktop "+" menu | none | "" |
| desktop delete dialog | +128 to +157 (29 ms) | "Estimate Q-2026-0077" |
| tablet "+" menu | +246 to +261 (15 ms) | "Estimate Q-2026-0002" |
| tablet delete dialog | +173 to +188 (15 ms) | "Estimate Q-2026-0003" |
| mobile "+" menu | +558 to +588 (30 ms) | "Estimate Q-2026-0056" |
| mobile delete dialog | +461 to +474 (13 ms) | "Estimate Q-2026-0057" |

## Evidence
- #1162 (draft, never to be merged) run 50442141824, shards 1 to 5 (jobs 155640727454, 155640727624, 155640727585, 155640727581, 155640727516), `tests/e2e/title-diagnostic-production.spec.ts:65` and `:82`, all attempt 1. Terms: DL-892 (3) P2, DL-895 (4).
- The same behaviour on the development server lasts up to 855 ms and fell inside an axe scan on shard 4 (job 155640727581, `estimate-review-tree.spec.ts:337` [desktop], attempt 1): that is DEF-161 finding 2, with T1 established (DL-905). On the production server the scan started after the window in all six logs.
- Not a WCAG 2.2 AA failure master can name: the page keeps its title; focus and content are unchanged (DL-905).

## Suspected Area
The row link's soft navigation: Next's `replaceState` runs in the commit phase and the head's `<title>` is removed and re-added (`app-router.js`; DL-892 (2)). The product call site is `review-tree-row.tsx:88` with `replace={guarded}` and `scroll={false}`. A fix needs an architect's and ux-expert's design (DL-905 (4), option B); not taken before G8.

## Fix & Verification  _(developer / qa-engineer)_
| Step | By | Date | Ref (commit / test) |
|------|----|------|---------------------|
| Fixed | developer | | first update, after a design |
| Regression test added | developer | | with DEF-161's test-side wait (row URL, then title, before the scan) |
| Verified | qa-engineer | | |

## Issues for other roles
- master: decision 5 gains this defect (DL-905 (4)); the delivery lead's list of known limits gains the plain-language line in the hand-check sheet.
- developer (first update): the test-side wait in the ED-37 cases belongs to DEF-161.
