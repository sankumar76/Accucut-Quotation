import { describe, expect, it } from 'vitest';

import { ConflictError, FieldValidationError, ForbiddenError, NotFoundError } from '@/lib/errors';
import { checkUnlockReason, UNLOCK_REASON_MAX } from '@/lib/estimate/unlock-words';
import { TRANSITION_REFUSALS, type EstimateStatus } from '@/lib/estimate/state-machine';
import { createEstimateService, type EstimateViewer } from '@/server/services/estimate-service';
import { createEstimateStatusService } from '@/server/services/estimate-status-service';

import { inputsDependencies } from '../support/estimate-inputs-deps';
import { createAuditSink } from '../support/fake-audit-sink';
import { createFakeEstimateWorld, type FakeEstimate } from '../support/fake-estimates';

/**
 * CR-02 AQP-521 (Send back to Engineer; DL-523): the estimate status service's `sendBack`, over in-memory storage whose transactions roll back as PostgreSQL does. The real row lock and the real audit table are
 * the integration tests'. What these pin, for the six points of the security review: (1) the role is the service's own, an Engineer is refused before anything is read; (2) the reason is judged by the rule of an unlock's;
 * (3) the figures are cleared in the same transaction as the status (the inputs revision rises); (4) the audit entry is written in that transaction, and one that fails takes the status back; (6) a send-back racing an
 * approval has one winner, the second being the machine's 409. Every name and ID is invented.
 */

const ARJUN = '00000000-0000-4000-8000-0000000000a1';
const LEAD = '00000000-0000-4000-8000-0000000000b1';
const ADMIN = '00000000-0000-4000-8000-0000000000c1';
const ESTIMATE = '00000000-0000-4000-8000-0000000000e1';
const REQUEST_ID = 'request-send-back-0001';

const estimate = (overrides: Partial<FakeEstimate> = {}): FakeEstimate => ({
  id: ESTIMATE,
  code: 'Q-2026-0318',
  engineerId: ARJUN,
  assignedByName: 'Kiran Bose',
  folderPath: '\\\\invented-server\\invented-share\\RFQ-123',
  deadlineAt: new Date('2026-11-12T11:30:00.000Z'),
  title: null,
  notes: null,
  status: 'PREPARED',
  customerId: null,
  inputsRevision: 5,
  ...overrides,
});

const arjun: EstimateViewer = { id: ARJUN, role: 'ENGINEER' };
const lead: EstimateViewer = { id: LEAD, role: 'LEAD' };
const admin: EstimateViewer = { id: ADMIN, role: 'ADMIN' };

const audit = (viewer: EstimateViewer, name: string) => ({ actorId: viewer.id, actorLabel: name, requestId: REQUEST_ID });
const REASON = 'The cutting length of the base plate is not what the drawing says.';

function setUp(initial: ReadonlyArray<FakeEstimate> = [estimate()]) {
  const world = createFakeEstimateWorld(() => [], initial);
  const sink = createAuditSink();
  const estimates = createEstimateService({ estimates: world.repository, audit: sink.service, nodes: world.nodeRepository, images: world.imageRepository, transactions: world.transactions, ...inputsDependencies() });
  const service = createEstimateStatusService({ estimates: world.repository, transactions: world.transactions, workflow: { transition: estimates.transition, audit: sink.service } });
  const stored = (): FakeEstimate => {
    const found = world.estimates[0];
    if (found === undefined) throw new Error('no estimate');
    return found;
  };
  return { world, sink, estimates, service, stored };
}

const caught = (work: Promise<unknown>): Promise<unknown> => work.catch((error: unknown) => error);

describe('a good send-back: the status, the cleared figures and one audit entry, together', () => {
  it.each([
    ['a Lead', lead, 'Kiran Bose'],
    ['an Admin', admin, 'Meera Iyer'],
  ] as const)('%s takes a PREPARED estimate to DRAFT, and the answer holds the status and nothing else', async (_name, viewer, name) => {
    const { service, stored, world } = setUp();
    const answer = await service.sendBack(viewer, ESTIMATE, { reason: REASON, audit: audit(viewer, name) });
    expect(answer).toEqual({ status: 'DRAFT' });
    expect(stored().status).toBe('DRAFT');
    expect(world.statusWrites()).toBe(1);
  });

  it('clears the figures in the same transaction: the inputs revision rises by one, so the calculation is out of date and no figure is read', async () => {
    const { service, stored } = setUp();
    await service.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') });
    expect(stored().inputsRevision).toBe(6);
  });

  it('writes one entry, estimate.returned: the task code is the object, the actor is the person, PREPARED before and DRAFT with the reason after, and no figure', async () => {
    const { service, sink } = setUp();
    await service.sendBack(lead, ESTIMATE, { reason: `  ${REASON}  `, audit: audit(lead, 'Kiran Bose') });
    expect(sink.rows).toHaveLength(1);
    expect(sink.rows[0]).toMatchObject({
      event: 'estimate.returned',
      actorId: LEAD,
      actorLabel: 'Kiran Bose',
      requestId: REQUEST_ID,
      objectId: ESTIMATE,
      objectLabel: 'Q-2026-0318',
      before: { status: 'PREPARED' },
      after: { status: 'DRAFT', reason: REASON },
    });
    expect(JSON.stringify(sink.rows[0])).not.toMatch(/price|₹|\d+\.\d{2}/);
  });

  it('an entry that cannot be written takes everything back: the estimate is PREPARED again and its revision is as it was', async () => {
    const { world, stored } = setUp();
    const failing = createEstimateStatusService({
      estimates: world.repository,
      transactions: world.transactions,
      workflow: {
        transition: createEstimateService({ estimates: world.repository, nodes: world.nodeRepository, images: world.imageRepository, transactions: world.transactions, ...inputsDependencies() }).transition,
        audit: { record: () => Promise.reject(new Error('Invented failure.')), recordMany: () => Promise.reject(new Error('Invented: not used.')), list: () => Promise.reject(new Error('Invented: not used.')) },
      },
    });
    await expect(failing.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') })).rejects.toThrow('Invented failure.');
    expect(stored().status).toBe('PREPARED');
    expect(stored().inputsRevision).toBe(5);
  });
});

describe('the role is the service\'s own, and is refused first', () => {
  it('an Engineer is a ForbiddenError on their own estimate and on one that is none, with nothing written', async () => {
    const { service, stored, sink, world } = setUp();
    for (const id of [ESTIMATE, '00000000-0000-4000-8000-0000000000ff']) {
      expect(await caught(service.sendBack(arjun, id, { reason: REASON, audit: audit(arjun, 'Arjun') }))).toBeInstanceOf(ForbiddenError);
    }
    expect(stored().status).toBe('PREPARED');
    expect(stored().inputsRevision).toBe(5);
    expect(sink.rows).toEqual([]);
    expect(world.statusWrites()).toBe(0);
  });
});

describe('the reason is the unlock\'s rule: required, 500 code points at most, no hidden character; a refusal writes nothing', () => {
  const REASONS = ['', '   ', 'x'.repeat(UNLOCK_REASON_MAX + 1), 'Invented\u0000reason', 'Invented‮reason', 'Invented \uD800 reason', 'x'.repeat(UNLOCK_REASON_MAX), 'é'.repeat(UNLOCK_REASON_MAX)];

  it.each(REASONS.map((reason) => [JSON.stringify(reason.length > 20 ? `${reason.slice(0, 12)}... (${String(reason.length)})` : reason), reason] as const))('%s is judged as an unlock judges it', async (_label, reason) => {
    const { service, stored, sink } = setUp();
    const verdict = checkUnlockReason(reason);
    const result = await caught(service.sendBack(lead, ESTIMATE, { reason, audit: audit(lead, 'Kiran Bose') }));
    if (verdict.ok) {
      expect(result).toEqual({ status: 'DRAFT' });
    } else {
      expect(result).toBeInstanceOf(FieldValidationError);
      expect((result as FieldValidationError).fields).toEqual([{ field: 'reason', message: verdict.message }]);
      expect(stored().status).toBe('PREPARED');
      expect(sink.rows).toEqual([]);
    }
  });
});

describe('a refusal writes nothing: no status, no revision, no entry', () => {
  const REFUSALS: ReadonlyArray<readonly [string, Partial<FakeEstimate>, { code: string; message: string }]> = [
    ['a Draft', { status: 'DRAFT' }, TRANSITION_REFUSALS.NOT_PREPARED],
    ['an Approved estimate', { status: 'APPROVED' }, TRANSITION_REFUSALS.APPROVED_IS_LOCKED],
    ['a Quoted estimate', { status: 'QUOTED' }, TRANSITION_REFUSALS.APPROVED_IS_LOCKED],
    ['a Prepared estimate that is ignored', { status: 'PREPARED', ignoredAt: new Date('2026-11-20T10:00:00.000Z') }, TRANSITION_REFUSALS.IGNORED],
    ['a Draft that is ignored', { status: 'DRAFT', ignoredAt: new Date('2026-11-20T10:00:00.000Z') }, TRANSITION_REFUSALS.IGNORED],
  ];

  it.each(REFUSALS)('%s is a 409 with the machine\'s own code and sentence', async (_name, overrides, refusal) => {
    const { service, stored, sink, world } = setUp([estimate(overrides)]);
    const before = { status: stored().status, revision: stored().inputsRevision };
    const result = await caught(service.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') }));
    expect(result).toBeInstanceOf(ConflictError);
    expect(result).toMatchObject({ code: refusal.code, message: refusal.message });
    expect({ status: stored().status, revision: stored().inputsRevision }).toEqual(before);
    expect(sink.rows).toEqual([]);
    expect(world.statusWrites()).toBe(0);
  });

  it('an estimate that does not exist is a NotFoundError', async () => {
    const { service } = setUp();
    expect(await caught(service.sendBack(lead, '00000000-0000-4000-8000-0000000000ff', { reason: REASON, audit: audit(lead, 'Kiran Bose') }))).toBeInstanceOf(NotFoundError);
  });
});

describe('(6) a send-back and an approval on one estimate: one wins, the other is the machine\'s 409', () => {
  const approve = (estimates: ReturnType<typeof setUp>['estimates'], world: ReturnType<typeof setUp>['world']) =>
    world.transactions.run((tx) => estimates.transition(lead, ESTIMATE, 'APPROVE', tx));

  it('an approval that comes first wins: the send-back is ESTIMATE_APPROVED_IS_LOCKED and the estimate stays APPROVED, with no entry and its revision as it was', async () => {
    const { world, estimates, service, stored, sink } = setUp();
    await approve(estimates, world);
    const result = await caught(service.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') }));
    expect(result).toMatchObject({ code: TRANSITION_REFUSALS.APPROVED_IS_LOCKED.code });
    expect(stored().status).toBe<EstimateStatus>('APPROVED');
    expect(stored().inputsRevision).toBe(5);
    expect(sink.rows).toEqual([]);
  });

  it('a send-back that comes first wins: the approval is ESTIMATE_NOT_PREPARED and the estimate stays DRAFT', async () => {
    const { world, estimates, service, stored } = setUp();
    await service.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') });
    const result = await caught(approve(estimates, world));
    expect(result).toMatchObject({ code: TRANSITION_REFUSALS.NOT_PREPARED.code });
    expect(stored().status).toBe<EstimateStatus>('DRAFT');
  });

  it('two send-backs: the first wins and the second is ESTIMATE_NOT_PREPARED, so exactly one entry is written and the revision rose once', async () => {
    const { service, stored, sink } = setUp();
    await service.sendBack(lead, ESTIMATE, { reason: REASON, audit: audit(lead, 'Kiran Bose') });
    const second = await caught(service.sendBack(admin, ESTIMATE, { reason: REASON, audit: audit(admin, 'Meera Iyer') }));
    expect(second).toMatchObject({ code: TRANSITION_REFUSALS.NOT_PREPARED.code });
    expect(sink.rows).toHaveLength(1);
    expect(stored().inputsRevision).toBe(6);
  });
});
