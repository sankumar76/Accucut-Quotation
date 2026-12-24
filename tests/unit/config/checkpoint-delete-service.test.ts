import { describe, expect, it } from 'vitest';

import { automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { CHECKPOINT_BUSY_MESSAGE, CHECKPOINT_NOT_FOUND_MESSAGE, CHECKPOINT_PROTECTED_MESSAGE } from '@/lib/config/checkpoint-delete';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, CHECKPOINT_PROTECTED_CODE, ConflictError, ForbiddenError, isAppError, NotFoundError, StepUpFailed, StepUpLocked } from '@/lib/errors';
import type { CheckpointRecord } from '@/server/repositories/config-checkpoint-repository';
import { createAuditService, type AuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';

import { createFakeAuditWorld } from '../../support/fake-audit';
import { createFakeCheckpointRepository, type FakeCheckpointRepository } from '../../support/fake-checkpoints';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-1, AC-C37-3, AC-C37-4, AC-C37-5 and AC-C37-8 at the rules, with no database (ADR-022 Decision 4 and Addendum 2 point 1; AC-CR3-18, AC-CR3-20 to AC-CR3-24): who may call (the Admin alone, checked
 * again before anything is read), the order of a delete's refusals (the role, 404, 409 `CHECKPOINT_PROTECTED` for the seed, then the password, then one transaction), what the one transaction does and in which order (the lock,
 * the audit entry **first**, then the one-row hide), and what each refusal costs (no try, no entry, no hide). The real table, the guards, the locks and the faults are
 * `tests/integration/config/checkpoints-delete.test.ts`. Every name and password is invented.
 */

const ADMIN: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented Admin', role: 'ADMIN' }, requestId: 'req-0000aaaa' };
const LEAD: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented Lead', role: 'LEAD' }, requestId: 'req-0000bbbb' };
const ENGINEER: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Engineer', role: 'ENGINEER' }, requestId: 'req-0000cccc' };

const RIGHT = 'Invented-right-password-1';
const WRONG = 'Invented-wrong-password-9';

const SEED_ID = '00000000-0000-4000-8000-0aaa00000001';
const MANUAL_ID = '00000000-0000-4000-8000-0aaa00000002';
const AUTOMATIC_ID = '00000000-0000-4000-8000-0aaa00000003';
const OLD_ID = '00000000-0000-4000-8000-0aaa00000004';
const UNKNOWN_ID = '00000000-0000-4000-8000-0aaa000000ff';

const record = (id: string, name: string, savedBy: string | null): CheckpointRecord => ({
  id,
  name,
  versionId: '00000000-0000-4000-8000-0ccc00000001',
  versionNumber: 1,
  createdAt: new Date('2026-11-06T10:00:00.000Z'),
  createdByName: savedBy,
  createdBy: savedBy === null ? null : '00000000-0000-4000-8000-0eee00000001',
  kind: 'MANUAL',
  masterSnapshotId: null,
  contentHash: null,
});

interface World {
  readonly service: ReturnType<typeof createConfigCheckpointService>;
  readonly checkpoints: FakeCheckpointRepository;
  readonly audit: ReturnType<typeof createFakeAuditWorld>;
  /** What happened, in order: `find`, `password`, `lock`, `audit`, `hide`. */
  readonly order: string[];
  readonly passwords: string[];
  /** How many times the configuration, a master or a snapshot was asked for anything: a delete reads none. */
  readonly reads: { configurations: number; masters: number; snapshots: number };
}

function world(options: { readonly auditFails?: boolean } = {}): World {
  const reads = { configurations: 0, masters: 0, snapshots: 0 };
  const counting = <T extends object>(kind: 'configurations' | 'masters' | 'snapshots'): T =>
    new Proxy({} as T, {
      get: () => () => {
        reads[kind] += 1;
        return Promise.reject(new Error('A delete reads no configuration, no master and no snapshot.'));
      },
    });
  const checkpoints = createFakeCheckpointRepository({ findLatestRef: () => Promise.resolve({ id: '00000000-0000-4000-8000-0ccc00000001', number: 1 }) }, [
    record(SEED_ID, 'Original configuration', null),
    record(MANUAL_ID, 'Invented manual checkpoint', 'Invented Admin'),
    record(AUTOMATIC_ID, 'Before revert to Invented, 02/11/2026 11:30', 'Invented Admin'),
    record(OLD_ID, 'Invented old checkpoint', 'Invented Admin'),
  ]);
  checkpoints.details.set(AUTOMATIC_ID, { kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters' });
  checkpoints.details.set(OLD_ID, { kind: 'MANUAL', scope: 'configuration-only' });
  const order: string[] = [];
  const passwords: string[] = [];
  const audit = createFakeAuditWorld();
  const real = createAuditService({ audit: audit.audit });
  const recording: AuditService = {
    ...real,
    record: (tx, entry) => {
      order.push('audit');
      if (options.auditFails === true) return Promise.reject(new Error('The audit entry failed.'));
      return real.record(tx, entry);
    },
  };
  // The fake repository logs `find`, `lock` and `hide` in its own list; the order below is one list of everything, so each call is wrapped to log into it.
  const logging: FakeCheckpointRepository = {
    ...checkpoints,
    findListedForDelete: (id) => {
      order.push('find');
      return checkpoints.findListedForDelete(id);
    },
    lockListedForHide: (id, tx) => {
      order.push('lock');
      return checkpoints.lockListedForHide(id, tx);
    },
    hideCheckpoint: (request, tx) => {
      order.push('hide');
      return checkpoints.hideCheckpoint(request, tx);
    },
  };
  const service = createConfigCheckpointService({
    configurations: counting('configurations'),
    checkpoints: logging,
    masters: counting('masters'),
    snapshots: counting('snapshots'),
    // A delete takes no master lock and reads no master: the revert's repository is the same trap as the masters.
    masterRevert: counting('masters'),
    nameAutomaticCheckpoint: automaticCheckpointName,
    stepUp: {
      verifyStepUp(_caller, password) {
        order.push('password');
        passwords.push(password);
        if (password === WRONG) return Promise.reject(new StepUpFailed('That password is not correct.'));
        if (password === 'locked') return Promise.reject(new StepUpLocked('Too many wrong passwords. Try again in 15 minutes.'));
        return Promise.resolve();
      },
    },
    transactions: audit.transactions,
    audit: recording,
  });
  return { service, checkpoints, audit, order, passwords, reads };
}

const entries = (w: World) => w.audit.audit.committed;

async function refusal(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('The call was expected to be refused, and it was not.');
}

describe('AC-C37-3: who may call, and what a refused call costs', () => {
  it.each([
    ['a Lead', LEAD],
    ['an Engineer', ENGINEER],
  ])('refuses %s before anything is read, asks for no password and writes nothing', async (_who, caller) => {
    const w = world();
    expect(await refusal(w.service.deleteCheckpoint(caller, MANUAL_ID, { password: RIGHT }))).toBeInstanceOf(ForbiddenError);
    expect(w.order).toEqual([]);
    expect(entries(w)).toEqual([]);
    expect(w.checkpoints.hidden.size).toBe(0);
  });

  it('answers an unknown checkpoint 404 CHECKPOINT_NOT_FOUND, before the password, with no entry', async () => {
    const w = world();
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, UNKNOWN_ID, { password: RIGHT }));
    expect(error).toBeInstanceOf(NotFoundError);
    expect(error).toMatchObject({ code: CHECKPOINT_NOT_FOUND_CODE, httpStatus: 404, message: CHECKPOINT_NOT_FOUND_MESSAGE });
    expect(w.order).toEqual(['find']);
    expect(entries(w)).toEqual([]);
  });

  it('answers a deleted checkpoint exactly as an unknown one (AC-C37-2: a hidden checkpoint is not found)', async () => {
    const w = world();
    await w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT });
    w.order.length = 0;
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT }));
    expect(error).toMatchObject({ code: CHECKPOINT_NOT_FOUND_CODE, httpStatus: 404, message: CHECKPOINT_NOT_FOUND_MESSAGE });
    expect(w.order).toEqual(['find']);
    expect(entries(w)).toHaveLength(1);
  });

  it('answers the original configuration 409 CHECKPOINT_PROTECTED with the ux-expert\'s words, before the password, with no change and no entry (AC-CR3-24 (d))', async () => {
    const w = world();
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, SEED_ID, { password: RIGHT }));
    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ code: CHECKPOINT_PROTECTED_CODE, httpStatus: 409, message: 'The original configuration cannot be deleted.' });
    expect(CHECKPOINT_PROTECTED_MESSAGE).toBe('The original configuration cannot be deleted.');
    expect(w.order).toEqual(['find']);
    expect(w.passwords).toEqual([]);
    expect(entries(w)).toEqual([]);
    expect(w.checkpoints.hidden.size).toBe(0);
  });

  it('asks for the password only after the role, the 404 and the 409, and refuses a wrong one with no lock, no entry and no hide', async () => {
    const w = world();
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: WRONG }));
    expect(error).toBeInstanceOf(StepUpFailed);
    expect(w.order).toEqual(['find', 'password']);
    expect(entries(w)).toEqual([]);
    expect(w.checkpoints.hidden.size).toBe(0);
  });

  it('refuses a locked account with the lock\'s own error, and does nothing else', async () => {
    const w = world();
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: 'locked' }));
    expect(error).toBeInstanceOf(StepUpLocked);
    expect(w.order).toEqual(['find', 'password']);
    expect(entries(w)).toEqual([]);
  });

  it('never carries the password into an error it throws', async () => {
    const w = world();
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: WRONG }));
    expect(JSON.stringify({ message: (error as Error).message, error })).not.toContain(WRONG);
  });
});

describe('AC-C37-4 and AC-C37-1: one transaction, the entry first, the hide once', () => {
  it('locks, writes the entry, then hides, in that order, after the password', async () => {
    const w = world();
    await expect(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT })).resolves.toBeUndefined();
    expect(w.order).toEqual(['find', 'password', 'lock', 'audit', 'hide']);
    expect(w.checkpoints.hidden.get(MANUAL_ID)).toBe(ADMIN.user.id);
  });

  it('writes exactly one config.checkpoint_hidden entry for the checkpoint, with the kind, the scope and listed true then false, and no value', async () => {
    const w = world();
    await w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT });
    expect(entries(w)).toHaveLength(1);
    expect(entries(w)[0]).toMatchObject({
      event: 'config.checkpoint_hidden',
      actorId: ADMIN.user.id,
      actorLabel: 'Invented Admin',
      objectType: 'config_checkpoint',
      objectId: MANUAL_ID,
      objectLabel: 'Checkpoint "Invented manual checkpoint"',
      before: { kind: 'MANUAL', scope: 'configuration-and-masters', listed: true },
      after: { listed: false },
    });
    expect(w.audit.audit.appended.map((row) => row.requestId)).toEqual([ADMIN.requestId]);
  });

  it('records an automatic "Before revert" checkpoint as such (DL-950: it may be deleted, the newest included)', async () => {
    const w = world();
    await w.service.deleteCheckpoint(ADMIN, AUTOMATIC_ID, { password: RIGHT });
    expect(entries(w)[0]).toMatchObject({ objectId: AUTOMATIC_ID, before: { kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters', listed: true }, after: { listed: false } });
  });

  it('records an old checkpoint as "configuration only", in a word and not in a value', async () => {
    const w = world();
    await w.service.deleteCheckpoint(ADMIN, OLD_ID, { password: RIGHT });
    expect(entries(w)[0]).toMatchObject({ before: { kind: 'MANUAL', scope: 'configuration-only', listed: true } });
  });

  it('lets the only checkpoint that is not the original be deleted, whatever it matches (DL-950: the service judges neither)', async () => {
    const w = world();
    for (const id of [OLD_ID, AUTOMATIC_ID, MANUAL_ID]) await w.service.deleteCheckpoint(ADMIN, id, { password: RIGHT });
    expect([...w.checkpoints.hidden.keys()].sort()).toEqual([MANUAL_ID, AUTOMATIC_ID, OLD_ID].sort());
    expect(entries(w)).toHaveLength(3);
  });

  it('reads no configuration, no master and no snapshot, and changes no other checkpoint (rule x item 4)', async () => {
    const w = world();
    await w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT });
    expect(w.reads).toEqual({ configurations: 0, masters: 0, snapshots: 0 });
    expect([...w.checkpoints.hidden.keys()]).toEqual([MANUAL_ID]);
    expect(w.checkpoints.rows).toHaveLength(4);
  });

  it('refuses a checkpoint another change holds with 409 CHECKPOINT_BUSY, writes no entry and does not hide', async () => {
    const w = world();
    w.checkpoints.nextLock = 'busy';
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT }));
    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ code: CHECKPOINT_BUSY_CODE, httpStatus: 409, message: CHECKPOINT_BUSY_MESSAGE });
    expect(w.order).toEqual(['find', 'password', 'lock']);
    expect(entries(w)).toEqual([]);
    expect(w.checkpoints.hidden.size).toBe(0);
  });

  it('answers 404 when the checkpoint was hidden by another transaction after the pre-check, and writes nothing', async () => {
    const w = world();
    w.checkpoints.nextLock = 'gone';
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT }));
    expect(error).toMatchObject({ code: CHECKPOINT_NOT_FOUND_CODE, httpStatus: 404 });
    expect(w.order).toEqual(['find', 'password', 'lock']);
    expect(entries(w)).toEqual([]);
  });

  it.each([0, 2])('rolls the entry back and fails as a server fault when the hide changed %i rows (it must change exactly one)', async (changed) => {
    const w = world();
    w.checkpoints.nextHideChanges = changed;
    const error = await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT }));
    expect(isAppError(error)).toBe(false);
    expect(w.order).toEqual(['find', 'password', 'lock', 'audit', 'hide']);
    expect(entries(w)).toEqual([]);
    expect(w.checkpoints.hidden.size).toBe(0);
  });

  it('does not hide when the entry could not be written (a fault before the hide leaves neither)', async () => {
    const w = world({ auditFails: true });
    await refusal(w.service.deleteCheckpoint(ADMIN, MANUAL_ID, { password: RIGHT }));
    expect(w.order).toEqual(['find', 'password', 'lock', 'audit']);
    expect(w.checkpoints.hidden.size).toBe(0);
    expect(entries(w)).toEqual([]);
  });
});
