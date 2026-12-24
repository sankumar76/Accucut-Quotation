import { describe, expect, it } from 'vitest';

import { CHECKPOINT_AUDIT_OBJECT_TYPE, CHECKPOINT_RESTORED_EVENT } from '@/lib/config/checkpoint-audit-events';
import { DELETED_CHECKPOINT_NOT_FOUND_MESSAGE, RESTORE_BUSY_MESSAGE, describeCheckpointRestore, restoredAuditLabel } from '@/lib/config/checkpoint-restore';
import { AUDIT_EVENTS } from '@/server/services/audit-events';

/**
 * CR-03 C3-8 (AQP-678), AC-C38-4 and DL-957 C11 (ADR-022 Addendum 2 point 1.3 and point 5): the registry's key for a Restore is the one text the database guard counts entries by, the entry holds a kind and a date and no
 * key that could carry a value, and the words of the entry and of the refusals never say "erased" or "permanently". Every name is invented.
 */

const entry = AUDIT_EVENTS['config.checkpoint_restored'];
const DELETED_AT = '2026-11-02T10:25:00.000Z';

describe('the registry entry of a Restore', () => {
  it('is keyed by the text the guard of C3-1 counts, and uses the object type the guard counts by', () => {
    expect(CHECKPOINT_RESTORED_EVENT).toBe('config.checkpoint_restored');
    expect(entry.objectType).toBe(CHECKPOINT_AUDIT_OBJECT_TYPE);
  });

  it('is a wired configuration change that SCR-16 calls "Checkpoint restore"', () => {
    expect(entry).toMatchObject({ status: 'wired', category: 'config_change', kindLabel: 'Checkpoint restore' });
  });

  it.each(['MANUAL', 'AUTO_BEFORE_REVERT'])('accepts the kind %s with the date it was deleted, and nothing else in the before state', (kind) => {
    expect(entry.before.safeParse({ kind, deletedAt: DELETED_AT }).success).toBe(true);
  });

  it.each([
    ['a key for a value', { kind: 'MANUAL', deletedAt: DELETED_AT, rate: '1.00' }],
    ['a snapshot', { kind: 'MANUAL', deletedAt: DELETED_AT, snapshot: {} }],
    ['an unknown kind', { kind: 'SEED', deletedAt: DELETED_AT }],
    ['a date that is not a date', { kind: 'MANUAL', deletedAt: 'yesterday' }],
    ['no date', { kind: 'MANUAL' }],
  ])('refuses a before state with %s', (_name, before) => {
    expect(entry.before.safeParse(before).success).toBe(false);
  });

  it.each([
    ['a key for a value', { listed: true, rate: '1.00' }],
    ['listed false', { listed: false }],
    ['nothing', {}],
  ])('refuses an after state with %s', (_name, after) => {
    expect(entry.after.safeParse(after).success).toBe(false);
  });

  it('gives SCR-16 the words of the ux-expert: Deleted, then Listed with the kind and the time it was deleted, and never what the checkpoint held', () => {
    expect(describeCheckpointRestore({ kind: 'MANUAL', deletedAt: DELETED_AT })).toEqual({
      before: 'Deleted',
      after: 'Listed: put back in the list as it was saved. A manual checkpoint, deleted 02/11/2026, 15:55 IST',
    });
    expect(describeCheckpointRestore({ kind: 'AUTO_BEFORE_REVERT', deletedAt: DELETED_AT }).after).toBe(
      'Listed: put back in the list as it was saved. An automatic "Before revert" checkpoint, deleted 02/11/2026, 15:55 IST',
    );
    expect(entry.describeStored({ kind: 'MANUAL', deletedAt: DELETED_AT }, { listed: true })).toEqual(describeCheckpointRestore({ kind: 'MANUAL', deletedAt: DELETED_AT }));
  });

  it("labels the object with the name, in the form of a revert's entry", () => {
    expect(restoredAuditLabel('Before AY insert')).toBe('Checkpoint "Before AY insert"');
  });
});

describe('the words of a Restore (AC-CR3-25, AC-CR3-35)', () => {
  const FORBIDDEN = /erased|permanent/i;
  const words = [DELETED_CHECKPOINT_NOT_FOUND_MESSAGE, RESTORE_BUSY_MESSAGE, describeCheckpointRestore({ kind: 'MANUAL', deletedAt: DELETED_AT }).after, describeCheckpointRestore({ kind: 'AUTO_BEFORE_REVERT', deletedAt: DELETED_AT }).after];

  it.each(words)('does not say erased or permanently: %s', (sentence) => {
    expect(sentence).not.toMatch(FORBIDDEN);
  });

  it('keeps the busy sentence the design fixed, the same as a delete\'s', () => {
    expect(RESTORE_BUSY_MESSAGE).toBe('This checkpoint is in use by another change. Try again.');
  });
});
