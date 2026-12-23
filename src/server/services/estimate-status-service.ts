import { assertNever } from '../../lib/assert-never';
import { ConflictError, FieldValidationError, ForbiddenError, NotFoundError } from '../../lib/errors';
import { checkIgnoreRemarks } from '../../lib/estimate/ignore-words';
import { checkUnlockReason } from '../../lib/estimate/unlock-words';
import { decideTransition, stateOf, TRANSITION_REFUSALS, type EstimateStatus } from '../../lib/estimate/state-machine';
import type { EstimateQuoting } from '../repositories/estimate-repository';
import type { TransactionRunner } from '../repositories/transaction';

import type { AuditContext, AuditService } from './audit-service';
import type { EstimateService, EstimateViewer } from './estimate-service';

/**
 * The status actions of an estimate that no figure depends on (CR-01 items 7C and 7D, AQP-400 and AQP-401; FR-110, FR-065, FR-109; BR-066, BR-067, BR-069; architecture section 4.12 a and c; ADR-019). Three: **Mark as
 * quoted**, the Lead's or the Admin's mark, once the quote has gone to the customer, that takes an APPROVED estimate to QUOTED, the last status; **Ignore**, which sets the layer over the status with the Lead's remarks
 * and leaves the status as it is; and **Restore**, which clears the layer. An ignored estimate is read-only until it is restored (A-CR01-8, confirmed): every other route refuses it by its own check.
 *
 * **The write** is one transaction under the estimate's row lock (`FOR UPDATE`): the estimate is locked and read (404 when there is none), the Ignored layer is refused here by name (`ESTIMATE_IGNORED`: the state machine
 * does not reach every path, and an ignored Draft or Prepared estimate must say "ignored" and not "not approved", AQP-401 QLT-B2), the state machine decides `MARK_QUOTED` through the estimate service's `transition`
 * (the one place that writes the status, and `quoted_at` and `quoted_by` with it, in one UPDATE: `ck_estimates_quoted`), the marker just written is read back for the answer, and the audit entry `estimate.quoted` is
 * recorded, **all in the one transaction**. A failure anywhere, the entry's included, rolls the whole mark back. Two presses at once queue on the lock: the second finds QUOTED and is the 409
 * `ESTIMATE_ALREADY_QUOTED`, so exactly one entry is written. **A refusal writes nothing**, not even an entry: an entry records what was done (NFR-007).
 *
 * **There is no undo** (A-CR01-3, confirmed 2026-11-23): no event, no method and no route un-marks a quote; the only way back is Unlock (and the Admin's Cancel approval), which clear the marker in the same UPDATE
 * that moves the status to DRAFT. **No step-up** (the product-manager's ruling, OQ-ARCH-CR01-4): marking moves no price.
 *
 * **The order of the checks**: the role (a Lead or an Admin; an Engineer is 403 before anything is read, the ID of an estimate that does not exist included), then, under the lock, the estimate exists (404), it is not
 * ignored (409), then the machine's own decision (409 `ESTIMATE_NOT_APPROVED`, `ESTIMATE_ALREADY_QUOTED`). **Lock order** is the writers' own; this takes the estimate's lock and no other.
 *
 * **Restricted** (NFR-002): it is for the Lead and the Admin alone and is classed so for the Engineer import rule; its answer holds a time and a name, never a figure.
 */

/** What `POST /api/v1/estimates/{id}/quoted` carries once the route has built it: who marked and on which request, for the audit entry (`actorLabel` is their name now). */
export interface MarkQuotedRequest {
  readonly audit: AuditContext;
}

/** What a mark answers (NFR-002): the new status and the marker just written, as UTC text and a name. No figure, no master value, no ID. */
export interface MarkQuotedResult {
  readonly status: 'QUOTED';
  readonly quoted: { readonly at: string; readonly byName: string };
}

export interface EstimateStatusService {
  /**
   * Marks an APPROVED estimate as quoted. Throws, in this order: `ForbiddenError` (an Engineer), `NotFoundError` (no such estimate, or an ID that is none), `ConflictError` with `ESTIMATE_IGNORED` (an ignored estimate,
   * whatever its status underneath) and then with the state machine's code (`ESTIMATE_NOT_APPROVED` from a Draft or a Prepared estimate, `ESTIMATE_ALREADY_QUOTED` from a quoted one). Every refusal writes nothing.
   * Passing all of them it writes the status, the marker and the audit entry together, or none.
   */
  markQuoted(viewer: EstimateViewer, estimateId: string, request: MarkQuotedRequest): Promise<MarkQuotedResult>;
  /**
   * Sets the Ignored layer over a DRAFT, PREPARED or APPROVED estimate, with the Lead's remarks (AQP-401 AC-1, AC-2, AC-5). Throws, in this order: `ForbiddenError` (an Engineer, before anything is read),
   * `FieldValidationError` under `remarks` (empty, over 500 code points, a hidden character: the shared rule), `NotFoundError` (no such estimate), `ConflictError` with the state machine's code
   * (`ESTIMATE_QUOTED_IS_FINAL`, `ESTIMATE_ALREADY_IGNORED`). Every refusal writes nothing. Passing all of them it writes the three columns and the audit entry together, or none.
   */
  ignore(viewer: EstimateViewer, estimateId: string, request: IgnoreRequest): Promise<IgnoreResult>;
  /** Clears the layer (AQP-401 AC-4, AC-5): 403 for an Engineer before anything is read, 404, 409 `ESTIMATE_NOT_IGNORED`. The status comes back as it was. One audit entry in the same transaction. */
  restore(viewer: EstimateViewer, estimateId: string, request: RestoreRequest): Promise<RestoreResult>;
  /**
   * Sends a PREPARED estimate back to the Engineer (CR-02 AQP-521; DL-523): it goes to DRAFT, the task is in the Engineer's Open queue again (a Draft is open: the queue follows the status), and the figures are cleared. Throws, in this
   * order: `ForbiddenError` (an Engineer, before anything is read), `FieldValidationError` under `reason` (the reason of an unlock: 1 to 500 code points, the shared text rule), `NotFoundError`, `ConflictError` with
   * `ESTIMATE_IGNORED` and then with the state machine's code (`ESTIMATE_NOT_PREPARED` from a Draft, `ESTIMATE_APPROVED_IS_LOCKED` from an Approved or a Quoted estimate). Every refusal writes nothing. Passing all of them it writes
   * the status, the cleared figures and the audit entry together, or none; two presses (or a press and an approval) queue on the row lock and the second is the machine's 409, so only one wins.
   */
  sendBack(viewer: EstimateViewer, estimateId: string, request: SendBackRequest): Promise<SendBackResult>;
}

export interface EstimateStatusDependencies {
  readonly estimates: EstimateQuoting;
  readonly transactions: TransactionRunner;
  /** What the write needs of the rest of the system: the state machine's move (`transition`, in the caller's transaction) and the audit trail. */
  readonly workflow: { readonly transition: EstimateService['transition']; readonly audit: AuditService };
}

/** What `POST /api/v1/estimates/{id}/ignore` carries once the route has built it: the remarks as typed (judged here, by `checkIgnoreRemarks`) and who ignored on which request, for the audit entry. */
export interface IgnoreRequest {
  readonly remarks: string;
  readonly audit: AuditContext;
}

/** What Restore carries: who restored and on which request. **There is no body and no remarks of its own** (the product-manager, FR-109): the Ignore remarks stay on record in the audit entry. */
export interface RestoreRequest {
  readonly audit: AuditContext;
}

/** What Ignore answers (NFR-002): the status underneath, which is unchanged, and the layer just written as UTC text, a name and the remarks. No figure, no master value, no ID. */
export interface IgnoreResult {
  readonly status: Exclude<EstimateStatus, 'QUOTED'>;
  readonly ignored: { readonly at: string; readonly byName: string; readonly remarks: string };
}

/** What `POST /api/v1/estimates/{id}/send-back` carries once the route has built it: the Lead's reason as typed (judged here, by the rule of the reason of an unlock) and who sent it back, for the audit entry. */
export interface SendBackRequest {
  readonly reason: string;
  readonly audit: AuditContext;
}

/** What a send-back answers (NFR-002): the new status and nothing else. No figure, no master value, no ID. */
export interface SendBackResult {
  readonly status: 'DRAFT';
}

/** What Restore answers: the status the estimate has again, which is the one it had when it was ignored. */
export interface RestoreResult {
  readonly status: Exclude<EstimateStatus, 'QUOTED'>;
}

/** The role check, first and alone: it reads nothing, so a role that may never mark learns nothing about any estimate (CR-33, NFR-002). Closed by `assertNever`, so a role added one day is refused until decided. */
export function assertMayMarkQuoted(viewer: Pick<EstimateViewer, 'role'>): void {
  switch (viewer.role) {
    case 'ADMIN':
    case 'LEAD':
      return;
    case 'ENGINEER':
      throw new ForbiddenError();
    default:
      return assertNever(viewer.role, 'role');
  }
}

/** The status of an estimate that may be ignored: the machine refuses QUOTED before this is asked, and a status that is not one of the three is a fault, not a guess. */
function ignorableStatus(status: EstimateStatus): Exclude<EstimateStatus, 'QUOTED'> {
  if (status === 'QUOTED') throw new Error('A quoted estimate cannot be ignored.');
  return status;
}

export function createEstimateStatusService({ estimates, transactions, workflow }: EstimateStatusDependencies): EstimateStatusService {
  return {
    // `async`, so every refusal, the role's included, is a rejected promise and never a throw before one (a caller that handles the promise sees them all alike).
    async markQuoted(viewer, estimateId, request) {
      assertMayMarkQuoted(viewer);
      return await transactions.run(async (tx) => {
        const estimate = await estimates.lockEstimate(estimateId, tx);
        if (estimate === null) throw new NotFoundError();
        // Ignored first, by this route's own check (the state machine refuses it too, but not every path asks the machine): the person is told to Restore it, whatever status lies underneath.
        if (stateOf(estimate).ignored) throw new ConflictError(TRANSITION_REFUSALS.IGNORED.message, { code: TRANSITION_REFUSALS.IGNORED.code });
        // The machine decides under the same lock (a lock the transaction already holds is re-entrant) and writes the status with `quoted_at` and `quoted_by` in one UPDATE.
        const moved = await workflow.transition(viewer, estimate.id, 'MARK_QUOTED', tx);
        // `APPROVED` by name and not `isLocked`: the one pair the machine's MARK_QUOTED cell allows. It leads from APPROVED to QUOTED and nowhere else; the check keeps a changed table from recording a mark that did not happen.
        if (moved.from !== 'APPROVED' || moved.to !== 'QUOTED') throw new Error('Marking as quoted must take an APPROVED estimate to QUOTED.');
        const marker = await estimates.findQuoteMarker(estimate.id, tx);
        // The write above made this row QUOTED under the lock, so the marker is there; the check keeps a skipped write from answering a mark that was not stored.
        if (marker === null) throw new Error('The estimate has no quote marker after it was marked as quoted.');
        await workflow.audit.record(tx, {
          event: 'estimate.quoted',
          ...request.audit,
          object: { id: estimate.id, label: estimate.taskCode },
          before: { status: moved.from },
          after: { status: moved.to },
        });
        return { status: 'QUOTED', quoted: { at: marker.at.toISOString(), byName: marker.byName } };
      });
    },

    async sendBack(viewer, estimateId, request) {
      assertMayMarkQuoted(viewer);
      // The reason is judged before anything is read, by the one function the dialog calls and the unlock uses (the shared text rule, DL-219): a 422 under `reason` and never a 500.
      const checked = checkUnlockReason(request.reason);
      if (!checked.ok) throw new FieldValidationError([{ field: 'reason', message: checked.message }]);
      return await transactions.run(async (tx) => {
        const estimate = await estimates.lockEstimate(estimateId, tx);
        if (estimate === null) throw new NotFoundError();
        if (stateOf(estimate).ignored) throw new ConflictError(TRANSITION_REFUSALS.IGNORED.message, { code: TRANSITION_REFUSALS.IGNORED.code });
        // The machine decides under the row lock, the one an approval and an unlock take: whichever of a send-back and an approval comes second finds the other's status and is its 409, so only one wins.
        const moved = await workflow.transition(viewer, estimate.id, 'RETURN', tx);
        if (moved.from !== 'PREPARED' || moved.to !== 'DRAFT') throw new Error('Sending back must take a PREPARED estimate to DRAFT.');
        // The figures are cleared in the same transaction: the inputs revision rises, so the calculation is out of date and no figure is read until it is calculated again (the rule of reading, `figure-state.ts`).
        await estimates.bumpInputsRevision(estimate.id, tx);
        await workflow.audit.record(tx, {
          event: 'estimate.returned',
          ...request.audit,
          object: { id: estimate.id, label: estimate.taskCode },
          before: { status: 'PREPARED' },
          after: { status: 'DRAFT', reason: checked.reason },
        });
        return { status: 'DRAFT' };
      });
    },

    async ignore(viewer, estimateId, request) {
      assertMayMarkQuoted(viewer);
      // The remarks are judged before anything is read, by the one function the dialog calls (the shared text rule, DL-219): a 422 under `remarks` and never a 500.
      const checked = checkIgnoreRemarks(request.remarks);
      if (!checked.ok) throw new FieldValidationError([{ field: 'remarks', message: checked.message }]);
      return await transactions.run(async (tx) => {
        const estimate = await estimates.lockEstimate(estimateId, tx);
        if (estimate === null) throw new NotFoundError();
        // The machine decides under the lock: QUOTED is final (409 `ESTIMATE_QUOTED_IS_FINAL`), an ignored estimate is already ignored (409 `ESTIMATE_ALREADY_IGNORED`). The status is not changed by either event.
        const decision = decideTransition(stateOf(estimate), 'IGNORE', viewer.role);
        if (!decision.allowed) {
          if (decision.kind === 'ROLE') throw new ForbiddenError();
          const refusal = TRANSITION_REFUSALS[decision.reason];
          throw new ConflictError(refusal.message, { code: refusal.code });
        }
        const written = await estimates.setIgnored(estimate.id, viewer.id, checked.remarks, tx);
        // The lock makes this impossible; the check keeps a skipped write from answering an Ignore that did not happen.
        if (!written) throw new Error('The estimate could not be ignored.');
        const marker = await estimates.findIgnoreMarker(estimate.id, tx);
        if (marker === null) throw new Error('The estimate has no Ignored layer after it was ignored.');
        const status = ignorableStatus(estimate.status);
        await workflow.audit.record(tx, {
          event: 'estimate.ignored',
          ...request.audit,
          object: { id: estimate.id, label: estimate.taskCode },
          before: { status },
          after: { status, remarks: marker.remarks },
        });
        return { status, ignored: { at: marker.at.toISOString(), byName: marker.byName, remarks: marker.remarks } };
      });
    },

    async restore(viewer, estimateId, request) {
      assertMayMarkQuoted(viewer);
      return await transactions.run(async (tx) => {
        const estimate = await estimates.lockEstimate(estimateId, tx);
        if (estimate === null) throw new NotFoundError();
        const decision = decideTransition(stateOf(estimate), 'RESTORE', viewer.role);
        if (!decision.allowed) {
          if (decision.kind === 'ROLE') throw new ForbiddenError();
          const refusal = TRANSITION_REFUSALS[decision.reason];
          throw new ConflictError(refusal.message, { code: refusal.code });
        }
        // The Ignore remarks are read under the lock before the columns are cleared: they stay on record in the entry, as the "before" of the Restore.
        const marker = await estimates.findIgnoreMarker(estimate.id, tx);
        if (marker === null) throw new Error('The estimate has no Ignored layer to restore.');
        const cleared = await estimates.clearIgnored(estimate.id, tx);
        if (!cleared) throw new Error('The estimate could not be restored.');
        const status = ignorableStatus(estimate.status);
        await workflow.audit.record(tx, {
          event: 'estimate.restored',
          ...request.audit,
          object: { id: estimate.id, label: estimate.taskCode },
          before: { status, remarks: marker.remarks },
          after: { status },
        });
        return { status };
      });
    },
  };
}
