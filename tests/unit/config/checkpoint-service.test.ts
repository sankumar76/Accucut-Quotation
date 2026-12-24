import { describe, expect, it } from 'vitest';

import { documentsEqual } from '@/lib/config/revert';
import { insertFields } from '@/lib/config/field-insert';
import { AUTOMATIC_NAME_MAX_ATTEMPT, automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';
import { REVERT_BASE_CHANGED_CODE, REVERT_REFUSED_CODE, StepUpFailed, StepUpLocked } from '@/lib/errors';
import { parseConfigDocument, type ConfigDocument } from '@/lib/fields/schema';
import type { CheckpointRecord } from '@/server/repositories/config-checkpoint-repository';
import type { ConfigRepository, ConfigVersionRecord } from '@/server/repositories/config-repository';
import { createAuditService } from '@/server/services/audit-service';
import { createConfigCheckpointService, type ConfigCheckpointService } from '@/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '@/server/services/config-edit-service';
import { createConfigVersionCache } from '@/server/services/config-service';

import { createFakeAuditWorld } from '../../support/fake-audit';
import { createFakeCheckpointRepository, type FakeCheckpointRepository } from '../../support/fake-checkpoints';
import { createFakeMasterSnapshotRepository, type FakeMasterSnapshotRepository } from '../../support/fake-master-snapshots';
import { createFakeRevertMasters, type FakeRevertMasters } from '../../support/fake-revert-masters';
import { defined } from '../../support/defined';
import { inputAfterAx } from '../../support/insert-specs';
import { SEED_PROCESS_ITEMS, seedConfig } from '../../support/seed-config';

/**
 * STORY-08.06 AC-2 to AC-4, AC-5, AC-7 and AC-8 at the rules, with no database: who may call (the Admin alone, checked again before anything is read), what a save of a checkpoint stores (a name for the latest version, no
 * version, no password, no audit entry: D-1), and the order of a revert's checks (role, target, base version, nothing to revert, usable target, then the password, then the transaction: a refusal costs nothing and a
 * target that cannot be reverted to never asks for a password), one version equal to the target's snapshot, one audit entry, and the races. The real table, the transaction, two reverts racing and the audit rollback are
 * `tests/integration/config/checkpoints-revert.test.ts`. Every name is invented.
 */

const ADMIN: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented Admin', role: 'ADMIN' }, requestId: 'req-0000aaaa' };
const LEAD: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Invented Lead', role: 'LEAD' }, requestId: 'req-0000bbbb' };
const ENGINEER: ConfigEditCaller = { user: { id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Engineer', role: 'ENGINEER' }, requestId: 'req-0000cccc' };

const RIGHT = 'Invented-right-password-1';
const RATES = SEED_PROCESS_ITEMS.map((item) => ({ ...item, defaultValue: '0.00' }));

const idOf = (number: number): string => `00000000-0000-4000-8000-0ccc000000${String(number).padStart(2, '0')}`;
const record = (number: number, snapshot: unknown): ConfigVersionRecord => ({ id: idOf(number), number, snapshot, createdBy: null, reason: 'Invented', createdAt: new Date('2026-11-05T09:00:00.000Z') });

/** Version 2 is version 1 with one input inserted: a real change, made by the real insert. */
function withInsert(from: ConfigDocument): ConfigDocument {
  const made = insertFields({ document: from, rates: RATES, spec: inputAfterAx({ label: 'Invented Checkpoint Input' }) });
  if (!made.ok) throw new Error('refused');
  return made.document;
}

interface World {
  readonly service: ConfigCheckpointService;
  readonly versions: ConfigVersionRecord[];
  readonly checkpoints: FakeCheckpointRepository;
  readonly snapshots: FakeMasterSnapshotRepository;
  readonly inserts: Array<{ baseNumber: number; snapshot: unknown; reason: string; createdBy: string }>;
  readonly reads: { latest: number; byId: number; checkpointInserts: number; checkpointLists: number };
  /** The automatic checkpoint's name search: every name an insert was tried with, in order, and how many times the database was asked which of a list of names are held (AQP-671 A1). */
  readonly automatic: { readonly tried: string[]; lookups: number };
  readonly passwords: string[];
  readonly audit: ReturnType<typeof createFakeAuditWorld>;
  readonly masters: FakeRevertMasters;
}

/** The ID of the checkpoint the world seeds on version `number` (see `seeded`). */
const checkpointIdOf = (number: number): string => `00000000-0000-4000-8000-0ddd000000${String(number).padStart(2, '0')}`;

/** Two listed checkpoints, one on each version: "Original configuration" on version 1 and "Before AY insert" on version 2. */
const seeded = (): CheckpointRecord[] =>
  [1, 2].map((number) => ({
    id: checkpointIdOf(number),
    name: number === 1 ? 'Original configuration' : 'Before AY insert',
    versionId: idOf(number),
    versionNumber: number,
    createdAt: new Date(`2026-11-0${String(number)}T00:00:00.000Z`),
    createdByName: number === 1 ? null : 'Invented Admin',
    createdBy: number === 1 ? null : '00000000-0000-4000-8000-0aaa00000001',
    kind: 'MANUAL' as const,
    masterSnapshotId: null,
    contentHash: null,
  }));

/** Two versions (the seed, and the seed with an input inserted) unless a test gives its own; `whenPasswordChecked` runs at the moment the password is checked. */
function world(options: { readonly seedCheckpoints?: boolean; readonly versions?: ReadonlyArray<ConfigVersionRecord>; readonly rates?: typeof RATES; readonly whenPasswordChecked?: (versions: ConfigVersionRecord[]) => void; readonly stepUp?: (password: string) => void; readonly beforeAutomaticInsert?: (name: string, w: { readonly rows: CheckpointRecord[] }) => void } = {}): World {
  const versions = [...(options.versions ?? [record(1, seedConfig), record(2, withInsert(seedConfig))])];
  const inserts: World['inserts'] = [];
  const reads = { latest: 0, byId: 0, checkpointInserts: 0, checkpointLists: 0 };
  const automatic: World['automatic'] = { tried: [], lookups: 0 };
  const passwords: string[] = [];
  const configurations: ConfigRepository = {
    insertSeedVersionIfNone: () => Promise.resolve(false),
    insertVersionAfter(version) {
      inserts.push({ baseNumber: version.baseNumber, snapshot: version.snapshot, reason: version.reason, createdBy: version.createdBy });
      const latest = Math.max(...versions.map((each) => each.number));
      if (latest !== version.baseNumber) return Promise.resolve(null);
      const stored = record(latest + 1, version.snapshot);
      versions.push(stored);
      return Promise.resolve({ id: stored.id, number: stored.number });
    },
    findLatestRef() {
      reads.latest += 1;
      const latest = versions.reduce((best, each) => (each.number > best.number ? each : best));
      return Promise.resolve({ id: latest.id, number: latest.number });
    },
    findById(id) {
      reads.byId += 1;
      return Promise.resolve(versions.find((each) => each.id === id) ?? null);
    },
    readVersionUse: () => Promise.resolve({ savedByName: null, estimatesInUse: 0 }),
  };
  const snapshots = createFakeMasterSnapshotRepository();
  const fake = createFakeCheckpointRepository(configurations, options.seedCheckpoints === true ? seeded() : [], snapshots.hashOf);
  const checkpoints: FakeCheckpointRepository = {
    ...fake,
    insertCheckpoint: (checkpoint) => {
      reads.checkpointInserts += 1;
      return fake.insertCheckpoint(checkpoint);
    },
    listCheckpoints: () => {
      reads.checkpointLists += 1;
      return fake.listCheckpoints();
    },
    insertAutomaticCheckpoint: (checkpoint, tx) => {
      automatic.tried.push(checkpoint.name);
      options.beforeAutomaticInsert?.(checkpoint.name, fake);
      return fake.insertAutomaticCheckpoint(checkpoint, tx);
    },
    findHeldNamePositions: (names, tx) => {
      automatic.lookups += 1;
      return fake.findHeldNamePositions(names, tx);
    },
  };
  const audit = createFakeAuditWorld();
  const revertMasters = createFakeRevertMasters();
  const service = createConfigCheckpointService({
    configurations,
    checkpoints,
    masters: { listProcessItems: () => Promise.resolve(options.rates ?? RATES) },
    masterRevert: revertMasters.masterRevert,
    snapshots,
    nameAutomaticCheckpoint: automaticCheckpointName,
    stepUp: {
      verifyStepUp(_caller, password) {
        passwords.push(password);
        options.stepUp?.(password);
        if (password !== RIGHT) return Promise.reject(new StepUpFailed('That password is not correct.'));
        options.whenPasswordChecked?.(versions);
        return Promise.resolve();
      },
    },
    transactions: audit.transactions,
    audit: createAuditService({ audit: audit.audit }),
    cache: createConfigVersionCache(),
  });
  return { service, versions, checkpoints: fake, snapshots, inserts, reads, automatic, passwords, audit, masters: revertMasters };
}

type Refusal = Error & { code?: string; httpStatus?: number; currentVersion?: number; fields?: ReadonlyArray<{ field: string; message: string }> };
const rejection = async (promise: Promise<unknown>): Promise<Refusal> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('Expected a refusal.');
};

describe('AC-9: the Admin alone, checked again before anything is read', () => {
  it.each([
    ['a Lead', LEAD],
    ['an Engineer', ENGINEER],
  ])('refuses %s with 403 on all three methods and reads, asks and writes nothing', async (_who, caller) => {
    const w = world();
    for (const call of [() => w.service.listCheckpoints(caller), () => w.service.saveCheckpoint(caller, { name: 'Invented' }), () => w.service.revertToCheckpoint(caller, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, baseMasterState: null })]) {
      expect(await rejection(call())).toMatchObject({ httpStatus: 403 });
    }
    expect(w.reads).toEqual({ latest: 0, byId: 0, checkpointInserts: 0, checkpointLists: 0 });
    expect(w.passwords).toEqual([]);
    expect(w.inserts).toEqual([]);
    expect(w.checkpoints.rows).toEqual([]);
    expect(w.audit.audit.committed).toEqual([]);
  });
});

describe('AC-2: save a checkpoint', () => {
  it('names the current latest version with the trimmed name and answers the row: no version, no password, no audit entry (D-1)', async () => {
    const w = world();
    const saved = await w.service.saveCheckpoint(ADMIN, { name: '  Before   AY insert ' });
    expect(saved).toMatchObject({ name: 'Before AY insert', versionNumber: 2, savedBy: 'Invented Admin' });
    expect(saved.savedAt).toBe('2026-11-06T10:00:00.000Z');
    expect(Object.keys(saved).sort()).toEqual(['current', 'id', 'kind', 'name', 'protected', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
    expect(w.versions).toHaveLength(2);
    expect(w.inserts).toEqual([]);
    expect(w.passwords).toEqual([]);
    expect(w.audit.audit.appended).toEqual([]);
  });

  it('refuses an empty name, a spaces-only name and a 101-character name with the field message, and stores nothing', async () => {
    const w = world();
    for (const [name, message] of [
      ['', 'Enter a name for this checkpoint.'],
      ['    ', 'Enter a name for this checkpoint.'],
      ['a'.repeat(101), 'Use 100 characters or fewer.'],
    ] as const) {
      expect(await rejection(w.service.saveCheckpoint(ADMIN, { name }))).toMatchObject({ httpStatus: 422, fields: [{ field: 'name', message }] });
    }
    expect(w.reads.checkpointInserts).toBe(0);
    expect(await w.service.saveCheckpoint(ADMIN, { name: 'a'.repeat(100) })).toMatchObject({ name: 'a'.repeat(100) });
  });

  it('answers 409 CHECKPOINT_NAME_TAKEN for a name that is used in any letter case or with other spacing, with the masters\' sentence', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Before AY insert' });
    for (const name of ['Before AY insert', 'BEFORE ay INSERT', 'before   ay insert', ' Before AY insert ']) {
      expect(await rejection(w.service.saveCheckpoint(ADMIN, { name }))).toMatchObject({ httpStatus: 409, code: 'CHECKPOINT_NAME_TAKEN', message: 'A checkpoint with this name already exists. Names must be unique.' });
    }
    expect(w.checkpoints.rows).toHaveLength(1);
  });

  it('two checkpoints saved with no change between them both name the same version', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'First' });
    await w.service.saveCheckpoint(ADMIN, { name: 'Second', confirmSameState: true });
    expect(w.checkpoints.rows.map((row) => row.versionId)).toEqual([idOf(2), idOf(2)]);
  });
});

describe('AC-3: the list', () => {
  it('answers each checkpoint newest first with its version, time and person, and no snapshot', async () => {
    const w = world();
    await w.service.saveCheckpoint(ADMIN, { name: 'Older' });
    await w.service.saveCheckpoint(ADMIN, { name: 'Newer', confirmSameState: true });
    const { checkpoints } = await w.service.listCheckpoints(ADMIN);
    expect(checkpoints.map((row) => row.name)).toEqual(['Newer', 'Older']);
    for (const row of checkpoints) expect(Object.keys(row).sort()).toEqual(['current', 'id', 'kind', 'name', 'protected', 'savedAt', 'savedBy', 'scope', 'versionNumber']);
  });

  it('shows the seed checkpoint with no person', async () => {
    const seed: CheckpointRecord = { id: '00000000-0000-4000-8000-0ddd00000000', name: 'Original configuration', versionId: idOf(1), versionNumber: 1, createdAt: new Date('2026-11-01T00:00:00.000Z'), createdByName: null, createdBy: null, kind: 'MANUAL', masterSnapshotId: null, contentHash: null };
    const w = world();
    const checkpoints = createFakeCheckpointRepository({ findLatestRef: () => Promise.resolve({ id: idOf(2), number: 2 }) }, [seed]);
    const service = createConfigCheckpointService({ ...depsOf(w), checkpoints });
    expect((await service.listCheckpoints(ADMIN)).checkpoints).toEqual([{ id: seed.id, name: 'Original configuration', versionNumber: 1, savedAt: '2026-11-01T00:00:00.000Z', savedBy: null, kind: 'MANUAL', scope: 'configuration-only', current: false, protected: true }]);
  });
});

/** The dependencies of a world, for a test that swaps one. */
function depsOf(w: World): Parameters<typeof createConfigCheckpointService>[0] {
  const configurations: ConfigRepository = {
    insertSeedVersionIfNone: () => Promise.resolve(false),
    insertVersionAfter: () => Promise.resolve(null),
    findLatestRef: () => Promise.resolve({ id: idOf(2), number: 2 }),
    findById: (id) => Promise.resolve(w.versions.find((each) => each.id === id) ?? null),
    readVersionUse: () => Promise.resolve({ savedByName: null, estimatesInUse: 0 }),
  };
  return { configurations, checkpoints: w.checkpoints, masters: { listProcessItems: () => Promise.resolve(RATES) }, masterRevert: createFakeRevertMasters().masterRevert, snapshots: w.snapshots, nameAutomaticCheckpoint: automaticCheckpointName, stepUp: { verifyStepUp: () => Promise.resolve() }, transactions: w.audit.transactions, audit: createAuditService({ audit: w.audit.audit }), cache: createConfigVersionCache() };
}

const BASE = { baseMasterState: null } as const;

describe('AC-C33a-1: the order of the checks, so a refusal costs nothing', () => {
  it('answers 404 CHECKPOINT_NOT_FOUND for a checkpoint that does not exist, before the base and the password', async () => {
    const w = world({ seedCheckpoints: true });
    expect(await rejection(w.service.revertToCheckpoint(ADMIN, '00000000-0000-4000-8000-00000000dead', { password: RIGHT, baseVersion: 99, ...BASE }))).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.passwords).toEqual([]);
    expect(w.inserts).toEqual([]);
  });

  it('answers 409 REVERT_BASE_CHANGED for a base version that is not the latest, with no number in it, and asks no password', async () => {
    const w = world({ seedCheckpoints: true });
    const refusal = await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 1, ...BASE }));
    expect(refusal).toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
    expect(refusal.message).not.toMatch(/\d/);
    expect(w.passwords).toEqual([]);
    expect(w.inserts).toEqual([]);
  });

  it('answers 409 REVERT_BASE_CHANGED for a master state the target does not have (a configuration only checkpoint has none)', async () => {
    const w = world({ seedCheckpoints: true });
    const refusal = await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, baseMasterState: 'a'.repeat(64) }));
    expect(refusal).toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
    expect(w.passwords).toEqual([]);
  });

  it('answers 409 NOTHING_TO_REVERT for a checkpoint whose configuration is today\'s, asks no password and stores nothing', async () => {
    const same = world({ seedCheckpoints: true, versions: [record(1, seedConfig), record(2, withInsert(seedConfig)), record(3, seedConfig)] });
    expect(await rejection(same.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 3, ...BASE }))).toMatchObject({ httpStatus: 409, code: 'NOTHING_TO_REVERT', message: 'A revert to this checkpoint would change nothing.' });
    expect(same.passwords).toEqual([]);
    expect(same.inserts).toEqual([]);
    // The refusal is found under the table locks (Addendum 5 point 1: one read, no early one), which the rollback releases.
    expect(same.masters.calls).toEqual({ locks: 1, applies: 0 });
    expect(same.snapshots.calls.upserts).toBe(0);
  });

  it('answers 422 REVERT_REFUSED with the field\'s letter and label (names only, no rate name) for a configuration only target that reads a rate the Process master no longer has, and asks no password', async () => {
    const w = world({ seedCheckpoints: true, rates: RATES.filter((rate) => rate.name !== 'Cutting-Rate-per-Sec') });
    const refusal = (await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE }))) as Refusal & { refusals?: { fieldsWithoutRate: { total: number; rows: ReadonlyArray<{ letter: string; label: string }> } } };
    expect(refusal).toMatchObject({ httpStatus: 422, code: REVERT_REFUSED_CODE });
    const group = defined(refusal.refusals).fieldsWithoutRate;
    expect(group.total).toBeGreaterThan(0);
    expect(group.rows.some((row) => row.letter === 'AL')).toBe(true);
    expect(JSON.stringify(refusal.refusals)).not.toContain('Cutting-Rate');
    expect(w.passwords).toEqual([]);
    expect(w.inserts).toEqual([]);
  });

  it('lets a wrong password (422) and a blocked step-up (429) through and stores nothing: the locks it took are rolled back, no snapshot is written, nothing is applied', async () => {
    const wrong = world({ seedCheckpoints: true });
    expect(await rejection(wrong.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: 'not-it', baseVersion: 2, ...BASE }))).toBeInstanceOf(StepUpFailed);
    expect(wrong.inserts).toEqual([]);
    expect(wrong.audit.audit.committed).toEqual([]);
    expect(wrong.masters.calls).toEqual({ locks: 1, applies: 0 });
    expect(wrong.snapshots.calls.upserts).toBe(0);

    const locked = world({
      seedCheckpoints: true,
      stepUp: () => {
        throw new StepUpLocked('Too many wrong passwords. Try again in 15 minutes.');
      },
    });
    expect(await rejection(locked.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE }))).toBeInstanceOf(StepUpLocked);
    expect(locked.inserts).toEqual([]);
  });

  it('passes the password to the step-up and nowhere else: it is in no stored version, no reason, no automatic checkpoint name and no audit entry', async () => {
    const w = world({ seedCheckpoints: true });
    await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(w.passwords).toEqual([RIGHT]);
    expect(JSON.stringify([w.inserts.map((insert) => insert.reason), w.audit.audit.appended, w.checkpoints.rows.map((row) => row.name)])).not.toContain(RIGHT);
  });
});

describe('AC-C33a-8: the revert of a configuration only checkpoint: one version equal to the target, an automatic checkpoint first, one audit entry', () => {
  it('stores version 3 whose snapshot equals version 1\'s exactly and answers the shapes of the preview with the undo checkpoint, which names the version that was latest', async () => {
    const w = world({ seedCheckpoints: true });
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    const undo = defined(w.checkpoints.rows.find((row) => row.name.startsWith('Before revert to ')));
    expect(answer).toEqual({ scope: 'configuration-only', configuration: { copiedFrom: 1, version: 3 }, masters: null, estimates: null, undoCheckpointId: undo.id });
    expect(undo).toMatchObject({ versionId: idOf(2), versionNumber: 2 });
    expect(undo.name).toMatch(/^Before revert to 'Original configuration', \d\d\/\d\d\/\d{4}, \d\d:\d\d IST$/);
    expect(w.inserts).toHaveLength(1);
    expect(w.inserts[0]).toMatchObject({ baseNumber: 2, createdBy: ADMIN.user.id });
    expect(documentsEqual(defined(w.versions[2]).snapshot, defined(w.versions[0]).snapshot)).toBe(true);
    expect(parseConfigDocument(defined(w.versions[2]).snapshot)).toEqual(seedConfig);
    // Even a configuration only revert stores today's master data first, and touches no master.
    expect(w.masters.calls).toEqual({ locks: 1, applies: 0 });
    expect(w.snapshots.calls.upserts).toBe(1);
  });

  it('the story\'s chain: the revert, and the undo through the automatic checkpoint, each snapshot deep-equal to its source', async () => {
    const w = world({ seedCheckpoints: true });
    const changed = defined(w.versions[1]).snapshot;
    const revert = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(revert.configuration).toEqual({ copiedFrom: 1, version: 3 });
    const undo = await w.service.revertToCheckpoint(ADMIN, revert.undoCheckpointId, { password: RIGHT, baseVersion: 3, ...BASE });
    expect(undo.configuration).toEqual({ copiedFrom: 2, version: 4 });
    expect(documentsEqual(defined(w.versions[2]).snapshot, seedConfig)).toBe(true);
    expect(documentsEqual(defined(w.versions[3]).snapshot, changed)).toBe(true);
    // Undoing the undo works: it is a revert like any other, to the checkpoint the undo made.
    const again = await w.service.revertToCheckpoint(ADMIN, undo.undoCheckpointId, { password: RIGHT, baseVersion: 4, ...BASE });
    expect(again.configuration).toEqual({ copiedFrom: 3, version: 5 });
    expect(documentsEqual(defined(w.versions[4]).snapshot, seedConfig)).toBe(true);
  });

  it('records one config.reverted entry in the same transaction: the checkpoint as the Object, the version before, the version made and copied, the automatic checkpoint, and no password', async () => {
    const w = world({ seedCheckpoints: true });
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(2), { password: RIGHT, baseVersion: 3, ...BASE }).catch(() => null);
    expect(answer).toBeNull();
    w.versions.push(record(3, seedConfig));
    await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(2), { password: RIGHT, baseVersion: 3, ...BASE });
    const [row] = w.audit.audit.appended;
    expect(w.audit.audit.committed).toHaveLength(1);
    expect(row).toMatchObject({
      event: 'config.reverted',
      actorId: ADMIN.user.id,
      actorLabel: 'Invented Admin',
      objectType: 'config_version',
      objectId: idOf(2),
      objectLabel: 'Checkpoint "Before AY insert"',
      requestId: ADMIN.requestId,
      before: { version: 3 },
      after: { version: 4, copiedFrom: 2, masters: false, counts: null },
    });
    expect(defined(w.inserts[0]).reason).toBe('Reverted to checkpoint "Before AY insert" (version 2)');
    expect(JSON.stringify(row)).not.toMatch(/password|formula/i);
  });
});

describe('AC-C33a-1: the races', () => {
  it('answers 409 REVERT_BASE_CHANGED when another save lands while the password is checked, and stores nothing', async () => {
    const w = world({ seedCheckpoints: true, whenPasswordChecked: (versions) => versions.push(record(3, withInsert(withInsert(seedConfig)))) });
    const refusal = await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE }));
    expect(refusal).toMatchObject({ httpStatus: 409, code: REVERT_BASE_CHANGED_CODE });
    expect(w.versions).toHaveLength(3);
    expect(w.audit.audit.committed).toEqual([]);
  });

  it('answers 404 and writes nothing when the checkpoint is gone by the time the transaction starts (hidden meanwhile): no lock on the master tables, no password asked', async () => {
    const w = world({ seedCheckpoints: true });
    w.checkpoints.rows.splice(0, w.checkpoints.rows.length);
    const refusal = await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE }));
    expect(refusal).toMatchObject({ httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
    expect(w.passwords).toEqual([]);
    expect(w.inserts).toEqual([]);
    expect(w.masters.calls).toEqual({ locks: 0, applies: 0 });
    expect(w.snapshots.calls.upserts).toBe(0);
  });
});

describe('AC-CR3-29: the automatic checkpoint\'s name never stops a revert', () => {
  /** The fake world's clock is 2026-11-06T10:00:00Z; the names the revert to "Original configuration" would try, for tries `from` to `to`. */
  const AT = new Date('2026-11-06T10:00:00.000Z');
  const triedNames = (from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, index) => automaticCheckpointName({ targetName: 'Original configuration', at: AT, attempt: from + index }));
  const holding = (w: { readonly checkpoints: { readonly rows: CheckpointRecord[] } }, names: ReadonlyArray<string>, from = 0): void => {
    names.forEach((name, index) => w.checkpoints.rows.push({ id: `00000000-0000-4000-8000-0eee${String(from + index + 1).padStart(8, '0')}`, name, versionId: idOf(1), versionNumber: 1, createdAt: new Date('2026-11-01T00:00:00.000Z'), createdByName: 'Invented Admin', createdBy: null, kind: 'MANUAL', masterSnapshotId: null, contentHash: null }));
  };

  it('takes the next free name when the first names are held by other checkpoints (listed or deleted look the same to the insert: one row holds the name)', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, triedNames(1, 3));
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toBe(triedNames(4, 4)[0]);
  });

  it('is not stopped at 20 any more: 25 names held, the revert is named with (26)', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, triedNames(1, 25));
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toMatch(/ IST \(26\)$/);
    expect(w.inserts).toHaveLength(1);
  });

  it('uses the last try of the backstop: the first 999 names held, the revert is named with (1000)', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, triedNames(1, AUTOMATIC_NAME_MAX_ATTEMPT - 1));
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toMatch(/ IST \(1000\)$/);
  });

  it('asks the database once which of the names are held, instead of one insert per held name (AQP-671 A1): 999 held is the first try, one lookup and the last try', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, triedNames(1, AUTOMATIC_NAME_MAX_ATTEMPT - 1));
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(w.automatic.tried).toEqual([triedNames(1, 1)[0], triedNames(AUTOMATIC_NAME_MAX_ATTEMPT, AUTOMATIC_NAME_MAX_ATTEMPT)[0]]);
    expect(w.automatic.lookups).toBe(1);
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toMatch(/ IST \(1000\)$/);
  });

  it('asks nothing when the first name is free: one insert, no lookup', async () => {
    const w = world({ seedCheckpoints: true });
    await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(w.automatic.tried).toEqual(triedNames(1, 1));
    expect(w.automatic.lookups).toBe(0);
  });

  it('takes the first free name the lookup shows, case ignored: (1) and (2) held, one of them in other letters, the revert takes (3)', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, [triedNames(1, 1)[0] ?? '', defined(triedNames(2, 2)[0]).toUpperCase()]);
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toBe(triedNames(3, 3)[0]);
    expect(w.automatic.lookups).toBe(1);
  });

  it('repeats the lookup after a lost race: the free name the lookup showed is taken before the insert, so that try is refused and the next lookup starts after it', async () => {
    let lost = false;
    const w = world({
      seedCheckpoints: true,
      beforeAutomaticInsert: (name, fake) => {
        // The second insert is the one for the name the lookup showed (4): another request stores it, and 5, first.
        if (name === triedNames(4, 4)[0] && !lost) {
          lost = true;
          holding({ checkpoints: fake }, triedNames(4, 5), 100);
        }
      },
    });
    holding(w, triedNames(1, 3));
    const answer = await w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE });
    expect(lost).toBe(true);
    expect(w.automatic.tried).toEqual([triedNames(1, 1)[0], triedNames(4, 4)[0], triedNames(6, 6)[0]]);
    expect(w.automatic.lookups).toBe(2);
    expect(defined(w.checkpoints.rows.find((row) => row.id === answer.undoCheckpointId)).name).toBe(triedNames(6, 6)[0]);
  });

  it('at the backstop (all 1000 names held, which only a defect can cause) fails as an integrity error and the revert takes everything back: no version, no entry', async () => {
    const w = world({ seedCheckpoints: true });
    holding(w, triedNames(1, AUTOMATIC_NAME_MAX_ATTEMPT));
    const stored = w.checkpoints.rows.length;
    const failure = await rejection(w.service.revertToCheckpoint(ADMIN, checkpointIdOf(1), { password: RIGHT, baseVersion: 2, ...BASE }));
    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toHaveProperty('httpStatus');
    expect(w.inserts).toEqual([]);
    expect(w.checkpoints.rows).toHaveLength(stored);
    expect(w.audit.audit.committed).toEqual([]);
  });
});
