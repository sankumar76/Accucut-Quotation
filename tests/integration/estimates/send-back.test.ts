import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ConflictError, FieldValidationError, ForbiddenError } from '@/lib/errors';
import { TRANSITION_REFUSALS } from '@/lib/estimate/state-machine';
import type { AuditService } from '@/server/services/audit-service';
import { createEstimateStatusService, type EstimateStatusService } from '@/server/services/estimate-status-service';

import { adminOf, auditOf, engineerOf, leadOf, refusalOf } from '../../support/approval-helpers';
import { type CalculationDatabase, openCalculationDatabase } from '../../support/calculation-database';
import { defined } from '../../support/defined';

/**
 * CR-02 AQP-521 (Send back to Engineer; DL-523) against real PostgreSQL in a throwaway database, as the **runtime role**: the send-back is written in one transaction under the estimate's real row lock, so the status, the
 * cleared figures (the inputs revision) and the audit entry `estimate.returned` exist together or not at all. A PREPARED estimate goes to DRAFT and its inputs revision rises by one; exactly one entry is written, holding
 * the reason; a refusal (a Draft, an Approved estimate, an ignored one, an Engineer, a bad reason) writes nothing; and two at once leave exactly one send-back and one entry. Every name, ID and number is invented.
 */

const REASON = 'The cutting length of the base plate is not what the drawing says.';
const INVENTED_FAILURE = 'Invented failure.';

let db: CalculationDatabase;
const lead = () => leadOf(db);
const admin = () => adminOf(db);
const engineer = () => engineerOf(db);
const request = (reason: string = REASON) => ({ reason, audit: auditOf(db) });

beforeAll(async () => {
  db = await openCalculationDatabase();
}, 120_000);

afterAll(async () => {
  await db.close();
});

function statusOver(replace: { audit?: AuditService } = {}): EstimateStatusService {
  return createEstimateStatusService({ estimates: db.estimates, transactions: db.transactions, workflow: { transition: db.estimateService.transition, audit: replace.audit ?? db.audit } });
}

interface Stored {
  readonly status: string;
  readonly revision: number;
}

async function storedOf(estimateId: string): Promise<Stored> {
  const row = defined((await db.owner.query<{ status: string; inputs_revision: number }>('SELECT status::text AS status, inputs_revision FROM estimates WHERE id = $1::uuid', [estimateId])).rows[0]);
  return { status: row.status, revision: row.inputs_revision };
}

async function entriesOf(estimateId: string) {
  const { rows } = await db.owner.query<{ actor_id: string; object_label: string; before: unknown; after: unknown }>(
    "SELECT actor_id::text, object_label, before, after FROM audit_log WHERE event = 'estimate.returned' AND object_id = $1::uuid ORDER BY created_at, id",
    [estimateId],
  );
  return rows;
}

describe('a good send-back: PREPARED to DRAFT, the revision up by one, one entry holding the reason', () => {
  it.each([
    ['a Lead', lead],
    ['an Admin', admin],
  ] as const)('%s takes a PREPARED estimate to DRAFT and the answer is the status alone', async (_name, viewer) => {
    const estimateId = await db.addEstimate({ status: 'PREPARED' });
    const before = await storedOf(estimateId);
    expect(await statusOver().sendBack(viewer(), estimateId, request(`  ${REASON}  `))).toEqual({ status: 'DRAFT' });
    expect(await storedOf(estimateId)).toEqual({ status: 'DRAFT', revision: before.revision + 1 });
  });

  it('writes exactly one entry estimate.returned: the actor, PREPARED before, and DRAFT with the trimmed reason after, and nothing else', async () => {
    const estimateId = await db.addEstimate({ status: 'PREPARED' });
    await statusOver().sendBack(lead(), estimateId, request(`  ${REASON}  `));
    const entries = await entriesOf(estimateId);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ actor_id: db.personId, before: { status: 'PREPARED' }, after: { status: 'DRAFT', reason: REASON } });
    expect(Object.keys(defined(entries[0]).after as object).sort()).toEqual(['reason', 'status']);
  });

  it('an entry that cannot be written takes the status and the revision back: nothing is half written', async () => {
    const estimateId = await db.addEstimate({ status: 'PREPARED' });
    const before = await storedOf(estimateId);
    const failing = statusOver({ audit: { record: () => Promise.reject(new Error(INVENTED_FAILURE)), recordMany: () => Promise.reject(new Error('Invented: not used.')), list: db.audit.list } });
    await expect(failing.sendBack(lead(), estimateId, request())).rejects.toThrow(INVENTED_FAILURE);
    expect(await storedOf(estimateId)).toEqual(before);
    expect(await entriesOf(estimateId)).toEqual([]);
  });

  it('two send-backs at once leave exactly one: the second finds the Draft and is the machine\'s 409, so one entry and one rise of the revision', async () => {
    const estimateId = await db.addEstimate({ status: 'PREPARED' });
    const before = await storedOf(estimateId);
    const settled = await Promise.allSettled([statusOver().sendBack(lead(), estimateId, request()), statusOver().sendBack(admin(), estimateId, request())]);
    expect(settled.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    const lost = settled.find((outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected');
    expect(lost?.reason).toMatchObject({ code: TRANSITION_REFUSALS.NOT_PREPARED.code });
    expect(await entriesOf(estimateId)).toHaveLength(1);
    expect(await storedOf(estimateId)).toEqual({ status: 'DRAFT', revision: before.revision + 1 });
  });
});

describe('a refusal writes nothing: the row and the log are as they were', () => {
  const REFUSED: ReadonlyArray<readonly [string, 'DRAFT' | 'APPROVED', boolean, string]> = [
    ['a Draft', 'DRAFT', false, TRANSITION_REFUSALS.NOT_PREPARED.code],
    ['an Approved estimate', 'APPROVED', false, TRANSITION_REFUSALS.APPROVED_IS_LOCKED.code],
    ['an ignored Draft', 'DRAFT', true, TRANSITION_REFUSALS.IGNORED.code],
  ];

  it.each(REFUSED)('%s is a 409 with the machine\'s code', async (_name, status, ignored, code) => {
    const estimateId = await db.addEstimate({ status });
    if (ignored) await db.owner.query("UPDATE estimates SET ignored_at = now(), ignored_by = $2::uuid, ignore_remarks = 'Invented remarks.' WHERE id = $1::uuid", [estimateId, db.personId]);
    const before = await storedOf(estimateId);
    const result = await refusalOf(statusOver().sendBack(lead(), estimateId, request()));
    expect(result).toBeInstanceOf(ConflictError);
    expect(result).toMatchObject({ code });
    expect(await storedOf(estimateId)).toEqual(before);
    expect(await entriesOf(estimateId)).toEqual([]);
  });

  it('an Engineer is refused before anything is read, and a bad reason is a 422 under reason: neither writes anything', async () => {
    const estimateId = await db.addEstimate({ status: 'PREPARED', engineer: true });
    const before = await storedOf(estimateId);
    expect(await refusalOf(statusOver().sendBack(engineer(), estimateId, request()))).toBeInstanceOf(ForbiddenError);
    const empty = await refusalOf(statusOver().sendBack(lead(), estimateId, request('   ')));
    expect(empty).toBeInstanceOf(FieldValidationError);
    expect((empty as FieldValidationError).fields.map((field) => field.field)).toEqual(['reason']);
    expect(await storedOf(estimateId)).toEqual(before);
    expect(await entriesOf(estimateId)).toEqual([]);
  });
});
