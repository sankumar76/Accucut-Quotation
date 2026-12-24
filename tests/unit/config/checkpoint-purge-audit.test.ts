import { describe, expect, it } from 'vitest';

import { CHECKPOINT_AUDIT_OBJECT_TYPE, CHECKPOINT_DELETED_EVENT } from '@/lib/config/checkpoint-audit-events';
import { PURGE_BUSY_MESSAGE, describeCheckpointPurge, purgedAuditLabel } from '@/lib/config/checkpoint-purge';
import { AUDIT_EVENTS } from '@/server/services/audit-events';

/**
 * CR-03 C3-9 (AQP-679), AC-C39-3 and DL-957 C11 (ADR-022 Addendum 2 point 2 and point 5): the registry's key for a permanent delete is the one text the delete guard of C3-1 looks for, the entry holds a kind and
 * two dates and no key that could carry a value, and its words say "removed from the portal", never "erased everywhere". Every name is invented.
 */

const entry = AUDIT_EVENTS['config.checkpoint_deleted'];
const SAVED_AT = '2026-10-30T05:45:00.000Z';
const DELETED_AT = '2026-11-02T04:40:00.000Z';

describe('the registry entry of a permanent delete', () => {
  it('is keyed by the text the guard of C3-1 looks for, and uses the object type the guard counts by', () => {
    expect(CHECKPOINT_DELETED_EVENT).toBe('config.checkpoint_deleted');
    expect(entry.objectType).toBe(CHECKPOINT_AUDIT_OBJECT_TYPE);
  });

  it('is a wired configuration change that SCR-16 calls "Checkpoint permanent delete"', () => {
    expect(entry).toMatchObject({ status: 'wired', category: 'config_change', kindLabel: 'Checkpoint permanent delete' });
  });

  it.each(['MANUAL', 'AUTO_BEFORE_REVERT'])('accepts the kind %s with the two dates, and nothing else in the before state', (kind) => {
    expect(entry.before.safeParse({ kind, savedAt: SAVED_AT, deletedAt: DELETED_AT }).success).toBe(true);
  });

  it.each([
    ['a key for a value', { kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT, rate: '1.00' }],
    ['a snapshot', { kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT, snapshot: {} }],
    ['an unknown kind', { kind: 'SEED', savedAt: SAVED_AT, deletedAt: DELETED_AT }],
    ['a date that is not a date', { kind: 'MANUAL', savedAt: 'yesterday', deletedAt: DELETED_AT }],
    ['no saved date', { kind: 'MANUAL', deletedAt: DELETED_AT }],
    ['no deleted date', { kind: 'MANUAL', savedAt: SAVED_AT }],
  ])('refuses a before state with %s', (_name, before) => {
    expect(entry.before.safeParse(before).success).toBe(false);
  });

  it('accepts one after state, erased true, and nothing else', () => {
    expect(entry.after.safeParse({ erased: true }).success).toBe(true);
    for (const after of [{ erased: false }, {}, { erased: true, rate: '1.00' }]) expect(entry.after.safeParse(after).success).toBe(false);
  });

  it('gives SCR-16 the words of the ux-expert: Deleted, then Removed from the portal with the kind and both dates, and that the entry stays', () => {
    expect(describeCheckpointPurge({ kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT })).toEqual({
      before: 'Deleted',
      after: 'Removed from the portal. A manual checkpoint, saved 30/10/2026, 11:15 IST, deleted 02/11/2026, 10:10 IST. This entry stays when the checkpoint is gone',
    });
    expect(describeCheckpointPurge({ kind: 'AUTO_BEFORE_REVERT', savedAt: SAVED_AT, deletedAt: DELETED_AT }).after).toContain('An automatic "Before revert" checkpoint, saved');
    expect(entry.describeStored({ kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT }, { erased: true })).toEqual(describeCheckpointPurge({ kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT }));
  });

  it("labels the object with the name, in the form of a revert's entry", () => {
    expect(purgedAuditLabel('Before AY insert')).toBe('Checkpoint "Before AY insert"');
  });
});

describe('the words of a permanent delete (AC-CR3-35)', () => {
  it('never say the checkpoint was erased everywhere: a backup made before still holds it', () => {
    const words = [PURGE_BUSY_MESSAGE, describeCheckpointPurge({ kind: 'MANUAL', savedAt: SAVED_AT, deletedAt: DELETED_AT }).after, describeCheckpointPurge({ kind: 'AUTO_BEFORE_REVERT', savedAt: SAVED_AT, deletedAt: DELETED_AT }).after];
    for (const sentence of words) expect(sentence).not.toMatch(/everywhere|erased/i);
  });

  it('keeps the busy sentence the design fixed, the same as a restore\'s', () => {
    expect(PURGE_BUSY_MESSAGE).toBe('This checkpoint is in use by another change. Try again.');
  });
});
