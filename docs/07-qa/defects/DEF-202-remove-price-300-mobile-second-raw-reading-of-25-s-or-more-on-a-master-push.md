# DEF-202: `remove-price.spec.ts:300` [mobile] ("AC-5: a price removed in another window while the dialog was open > is not removed twice: the second press is the 409, the page is drawn again, and the notice is there") is a second raw reading of 25 s or more on a `master` push (29.1 s on `ba5f586e`; 25.4 s on `bfa0a3fd`, 31.8 s projected at draw 1.316); passing; type Test, product NOT excluded, Sev-3, P2

> **Logged 2026-12-08 by qa-engineer on DL-647 (6)'s pre-stated trigger** (kept in the DEF-187 record): "an attempt-1 failure of `:300` on any run, or a second raw reading of 25 s or more on a `master` push, opens a DEF (Sev-3, 'Test, product NOT excluded', because removing a price is a data action; cause step first)." Read only: CI job logs read with `gh`; nothing was run or re-run, no local browser (DL-233); no kill by name (DL-629 (3)).

| Field | Value |
|-------|-------|
| Story / AC | The remove-price flow (`remove-price.spec.ts`, AC-5): a price removed in another window while the dialog was open; the second press is the 409, the page is drawn again, the notice is there. **No AC is shown to fail:** every reading passed attempt 1 |
| Severity | **Sev-3 Moderate** (qa-engineer, by DL-647 (6)). Passes attempt 1; a budget item, not a failure |
| Priority | **P2** (Jira High): DL-655's standing rule, a budget DEF whose case projects over 30 s at a draw of 0.9 or more (31.8 s at 1.316 here) |
| Type | **Test, product NOT excluded** (DL-647 (6): removing a price is a data action). Budget class, as DEF-184 and DEF-199 |
| Status | **New / Open (2026-12-08).** **Cause step first** (below); no assertion, wait, time-out, retry, `slow()` or `src` change before it |
| Jira / GitHub | [AQP-569](https://sankumar76.atlassian.net/browse/AQP-569) (Bug; labels `ai-delivery`, `aiid-DEF-202`, `agent-qa-engineer`, `bug`, `sev-3`, `test`, `product-not-excluded`, `hardening-window`, `final-review`; relates to AQP-1 and DEF-187's AQP-553) / [#1039](https://github.com/sankumar76/Accucut-Quotation/issues/1039), cross-linked |

## Readings (`master` pushes; raw, norm to draw 1.0, projected to 1.65)
| Push | Width / shard | Draw | Raw | Projected |
|---|---|---|---|---|
| `ba5f586e` (the first reading, DEF-187's record) | [mobile], shard 2 | 1.283 | **29.1 s** (97 % of 30 s) | 37.4 s |
| **`bfa0a3fd`, CI 48074554732 (the second)** | **[mobile], shard 2 (job 147505953898), test 35, 13:54:14Z, about 2.2 min into the shard** | **1.316** | **25.4 s** | **31.8 s** |
| `bfa0a3fd` | [tablet], shard 3, 14:03:09Z | 1.369 | 20.0 s | 24.1 s |
| `bfa0a3fd` | [desktop], shard 4, 14:12:07Z | 1.235 | 16.7 s | 22.3 s |
Earlier readings that were under the trigger: 21.2 / 17.1 s [tablet] / [desktop] on `ba5f586e`; 24.3 s [desktop] on the `c27f61f4` push (draw 1.588); 23.9 s [mobile] on the `23301f3d` push (draw 1.281); 24.2 s [mobile] on the `d2dd5ca9` push (draw 1.314). **[Mobile] is its slowest width in the readings above; three of its last five [mobile] readings are 23.9 to 25.4 s raw (and 12.1 s on the other two).**

## Cause step (spec-local, `tests/e2e/remove-price.spec.ts` only; DL-640 (a) pattern)
Phase stamps, tagged `[AQP-569 phases]`: the set-up (`openedAsAdmin` and the estimate), the first press and the dialog, the other window's removal, the second press and the 409, the redraw and the notice. No assertion, wait, time-out, retry, `slow()` or `src` change. If the time is in the set-up, a hook move to a serial group of one on DL-637 (1) terms (every assertion kept, each unit at or under 25 s projected at three widths); if it is after the second press (the 409, the redraw, the notice), nothing moves and it comes to master first (a data action). A `src` fix gets the section 9 (2) review and a test that fails first. **Owner:** the first free developer lane after the P2 items in the queues (DL-656, DL-658). Hardening window.

## Relation to other records
The same file's `:256` (the removal case) is DEF-187's family and stays there (24.9 s raw [mobile] on `bfa0a3fd`, 31.2 s projected at 1.316). The Sev-2 line (DL-617): a removal that lands on another row, or a price that stays while the page shows it removed, would go to the delivery lead the same day; nothing of that shape is seen (the case passes).

## The `master` push of `11173c74` (CI 48084570631): a third raw reading of 25 s or more; DL-659 (8 Dec 2026 UTC; qa-engineer; test plan 0.3.305)
`remove-price.spec.ts:300` [mobile] read **26.9 s raw** (shard 2, draw **1.319**; **33.7 s projected**; passed attempt 1), the third raw reading of 25 s or more on a `master` push (29.1 s on `ba5f586e`, 25.4 s on `bfa0a3fd`, 26.9 s here; the readings between were 23.9 and 24.2 s). [tablet] 12.4 s and [desktop] 14.9 s raw. `:256` [mobile] 23.1 s raw (28.9 s projected). **Master's DL-659 (3): DEF-202 stays P2 and goes to lane-def158; its queue is now DEF-195, DEF-194, DEF-199, DEF-202** (dev938's queue unchanged; DEF-071 sits behind both). The cause step (phase stamps) is not yet on `master`.

## Reading of the `master` push of `3c340817` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.306; run 48091490326, logs saved as `qa17-*`; draws [mobile] 0.896 (low), [tablet] 1.029, [desktop] 1.065; nothing run, DL-233; no kill by name, DL-629 (3))
`remove-price.spec.ts:300` passed attempt 1 at three widths: 13.3 s [mobile] (21.9, low), 16.5 s [tablet] (23.7), 16.0 s [desktop] (24.1); all at or under 25 s projected. The DL-647 (6) trigger does not fire. (`:256` 26.1 / 26.1 / 25.6 projected.)

## Reading of the `master` push of `033b7f40` (8 Dec 2026 UTC; qa-engineer; test plan 0.3.308; run 48099291695, logs `qa19-s1..4`; draws [mobile] 0.722 (low), [tablet] 1.147 / 1.273, [desktop] 1.200 / 1.028; nothing run, DL-233; no kill by name, DL-629 (3))
`remove-price.spec.ts:300` passed attempt 1 at three widths: 15.9 s [mobile] (24.4, low), 16.8 s [tablet] (21.8), 12.1 s [desktop] (19.4); all at or under 25 s projected. The DL-647 (6) trigger does not fire.

## DL-666 (3): #1049 may squash; the [mobile] hook reading counts neither way (8 Dec 2026 UTC; qa-engineer; test plan 0.3.309; CI job logs read with `gh`, saved under the scratchpad as `qa20-*` and `r20c/`; nothing run or re-run, no local browser, DL-233; no kill by name, DL-629 (3))
Master's ruling: #1049 (`remove-price:308`; run 48150974973, head `cb69e6d2`, the set-up cut; green; the case attempt 1 at three widths): tablet and desktop meet the bar (hook 10.3 / 12.0 s, case 4.3 / 7.5 s projected); the [mobile] case is 15.4 s; the [mobile] hook read 21.0 s raw = 32.9 s projected at draw 1.053, about 2 min after shard 2's start, with the excess in the first request of the shard to two routes (the approve set-up at 11.5 s against 4.9 s on the first run; the page open at 7.3 s against 3.0 s): head-of-shard first-request time (DEF-085, DL-640 (b)), which a set-up cut cannot remove, so it **counts neither way** (this ruling, for DEF-202 only). #1049 MAY squash on DL-641's terms; **DEF-202 becomes Fixed** then, and is **Verified on the first `master` push on which the hook and case are each at or under 25 s projected at three widths** (DL-623); a reading taken in the first 3 minutes of a shard whose stamps put the excess in a first request to a route counts neither way. **On the push of `0a65d92b`** (before #1049): `remove-price.spec.ts:300` passed attempt 1: 18.4 s [mobile] (24.6, draw 1.232), 19.2 s [tablet] (23.9), 21.6 s [desktop] (22.5); each at or under 25 s projected.

---
## First reading of the phase stamps on `master`: the push of `33983d23` (CI 48251872339; batch 1, #1049's lines) (9 Dec 2026 UTC; qa-engineer; test plan 0.3.322; CI job logs read with `gh`, saved as `r38/`; nothing run, no local browser (DL-233), no kill by name (DL-629 (3)))
`[AQP-569 phases]` lines (the `p300` case; 14 per width) print on `master` now. The case passed attempt 1 at three widths. **Phases (raw s): [mobile] hook 6.9, case 2.6 (total 9.5); [tablet] hook 10.6, case 4.5 (15.2); [desktop] hook 9.2, case 5.2 (14.4).** On [mobile] the hook splits as approved 4.0 s, admin sign-in 0.4 s, cancel 0.4 s, page open 2.0 s, hydration 0.1 s. **The hook is the larger share at every width; the case itself is 2.6 to 5.2 s.** All three draws were low (shard 2 [mobile] 0.627, shard 3 [tablet] 0.811, shard 5 [desktop] 0.833): the readings count neither way for a budget, and none is near 25 s raw. No failure. These are the first stamps read on `master`; the earlier 25 s [mobile] reading (the DEF's subject) did not repeat on this push.
