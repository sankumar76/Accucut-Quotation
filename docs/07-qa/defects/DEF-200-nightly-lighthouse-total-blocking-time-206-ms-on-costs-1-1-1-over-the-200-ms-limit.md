# DEF-200: Nightly 48053862788 ("Lighthouse reference run", `schedule`, `master` `cbd917bf`, 8 Dec 2026 11:51Z): total blocking time (median of five) 206.8 ms against the 200 ms limit on `/estimates/<code>/costs/1.1.1` (NFR-009); the same assertion failed on 4 Dec at 207 ms on `/masters/customers`; passed on 5, 6 and 7 Dec; type Performance (NFR-009), product not excluded, Sev-3, P3

> **Logged 2026-12-08 by qa-engineer on master's DL-652 (6)** ("A failed NFR-009 assertion on `master` is a defect signal, even when it sits near the limit"). Read only: the Nightly's job log read with `gh`; nothing was run or re-run (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | NFR-009 (total blocking time at most 200 ms on the agreed phone speed profile); G8-C-NFR9 (met on Nightly 47246088132, 4 Dec); DL-251 (reviewer-performance measures NFR-009 at the frozen head); decision 4 of `g8-readiness-decisions.md` (the Lead's review page speed) |
| Severity | **Sev-3 Moderate** (master, DL-652 (6)). 3.4 % over the limit on a median of a spread of 157 to 252 ms, on a shared runner |
| Priority | **P3** (Jira Medium). **Not a required check: it does not hold any squash and is not part of DL-608 (5)** |
| Type | **Performance (NFR-009), product not excluded** |
| Owner | **reviewer-performance**, who measures NFR-009 at the frozen head under DL-251 (G8-C-NFR9). Any fix is a developer's hardening-window item. **Raising the limit needs the delivery lead's word** |
| Status | **New / Open (2026-12-08)** |
| Jira / GitHub | [AQP-567](https://sankumar76.atlassian.net/browse/AQP-567) / [#1033](https://github.com/sankumar76/Accucut-Quotation/issues/1033), cross-linked (relates to AQP-1; labels `ai-delivery`, `aiid-DEF-200`, `agent-qa-engineer`, `bug`, `sev-3`, `performance`, `nfr-009`, `g8-c-nfr9`, `hardening-window`, `final-review`; GitHub `bug`, `sev-3`, `ai-delivery`, `final-review`) |

## Evidence
Nightly **48053862788** (`schedule`, `master` `cbd917bf`, created 2026-12-08T11:51:49Z), job 147434189907 "Lighthouse reference run": `total-blocking-time failure for maxNumericValue assertion`, expected `<=200`, found **206.84 ms** (median of five), all values 221.3, 156.8, 170.3, 206.8, 252.3 ms, on `http://localhost:3000/estimates/Q-2099-0002/costs/1.1.1` (one result for that URL). Same run: "Capacity and latency (NFR-010, NFR-011)", "Sweep, keyboard flows and browsers (NFR-016, NFR-018, NFR-019)" and the cache warm-up `success`; "CI feedback time" `failure` (the accepted, non-required DL-286 job, DL-275 and RISK-023).
History of the Lighthouse job on `master` Nightlies: 4 Dec 47248003434 `failure` (the same assertion: found 207 ms on `/masters/customers`, values 106, 207, 207.9, 195.4, 222.5); **5 Dec 47502045507, 6 Dec 47630014063 and 7 Dec 47793800349 `success`**; 8 Dec 48053862788 `failure`. G8-C-NFR9 was met on `workflow_dispatch` Nightly 47246088132 (4 Dec) and DEF-165 closed on it. Related: DEF-165 (closed; the Nightly red since 1 Dec).

## Closing rule (master's DL-652 (6), exactly)
**Owner: reviewer-performance, who measures NFR-009 at the frozen head under DL-251 (G8-C-NFR9). That reading decides the DEF: a pass on this route (median of 5) at the frozen head, together with the next two Nightlies passing, closes it. A miss there goes to decision 4 (DL-251) as G8-C-NFR9 says. Before that, if the route misses again on a Nightly, reviewer-performance reads the Lighthouse report's long tasks for `/costs/1.1.1` from the job's artifacts or log (no CI change, section 9 (4)). Any fix is a developer's hardening-window item. Raising the limit needs the delivery lead's word.** It does NOT hold squashes.
