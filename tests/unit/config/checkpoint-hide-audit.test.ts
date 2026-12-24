import { describe, expect, it } from 'vitest';

import { CHECKPOINT_AUDIT_OBJECT_TYPE, CHECKPOINT_HIDDEN_EVENT } from '@/lib/config/checkpoint-audit-events';
import {
  CHECKPOINT_BUSY_MESSAGE,
  CHECKPOINT_KINDS,
  CHECKPOINT_NOT_FOUND_MESSAGE,
  CHECKPOINT_PROTECTED_MESSAGE,
  CHECKPOINT_SCOPES,
  checkpointAuditLabel,
  describeCheckpointHide,
} from '@/lib/config/checkpoint-delete';
import { AUDIT_EVENTS } from '@/server/services/audit-events';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-4, AC-C37-6 and DL-957 C11 (ADR-022 Addendum 2 point 1.3): the registry's key for a Delete is the one text the database guard counts entries by, the entry holds a kind, a word for what
 * the checkpoint held and a listed flag and no key that could carry a value, and the words of the entry and of the refusals never say "erased", "permanently" or "cannot be restored".
 */

const entry = AUDIT_EVENTS['config.checkpoint_hidden'];

describe('the registry entry of a Delete', () => {
  it('is keyed by the text the guard of C3-1 counts, and uses the object type the guard counts by', () => {
    expect(CHECKPOINT_HIDDEN_EVENT).toBe('config.checkpoint_hidden');
    expect(entry.objectType).toBe(CHECKPOINT_AUDIT_OBJECT_TYPE);
  });

  it('is a wired configuration change that SCR-16 calls "Checkpoint delete"', () => {
    expect(entry).toMatchObject({ status: 'wired', category: 'config_change', kindLabel: 'Checkpoint delete' });
  });

  it.each(CHECKPOINT_KINDS.flatMap((kind) => CHECKPOINT_SCOPES.map((scope) => ({ kind, scope }))))('accepts %o and nothing else in the before state', ({ kind, scope }) => {
    expect(entry.before.safeParse({ kind, scope, listed: true }).success).toBe(true);
  });

  it.each([
    ['a key for a value', { kind: 'MANUAL', scope: 'configuration-only', listed: true, rate: '1.00' }],
    ['a snapshot', { kind: 'MANUAL', scope: 'configuration-only', listed: true, snapshot: {} }],
    ['an unknown kind', { kind: 'SEED', scope: 'configuration-only', listed: true }],
    ['an unknown scope', { kind: 'MANUAL', scope: 'everything', listed: true }],
    ['listed false', { kind: 'MANUAL', scope: 'configuration-only', listed: false }],
    ['no listed flag', { kind: 'MANUAL', scope: 'configuration-only' }],
  ])('refuses a before state with %s', (_name, before) => {
    expect(entry.before.safeParse(before).success).toBe(false);
  });

  it.each([
    ['a key for a value', { listed: false, rate: '1.00' }],
    ['listed true', { listed: true }],
    ['nothing', {}],
  ])('refuses an after state with %s', (_name, after) => {
    expect(entry.after.safeParse(after).success).toBe(false);
  });

  it('gives SCR-16 the words of the ux-expert: Listed, then Deleted with the kind, and never what the checkpoint held', () => {
    expect(describeCheckpointHide({ kind: 'MANUAL', scope: 'configuration-and-masters', listed: true })).toEqual({
      before: 'Listed',
      after: 'Deleted: moved to Deleted checkpoints, record kept. A manual checkpoint',
    });
    expect(describeCheckpointHide({ kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-only', listed: true }).after).toBe(
      'Deleted: moved to Deleted checkpoints, record kept. An automatic "Before revert" checkpoint',
    );
    expect(entry.describeStored({ kind: 'MANUAL', scope: 'configuration-only', listed: true }, { listed: false })).toEqual({
      before: 'Listed',
      after: 'Deleted: moved to Deleted checkpoints, record kept. A manual checkpoint',
    });
  });

  it('labels the object with the name, in the form of a revert\'s entry', () => {
    expect(checkpointAuditLabel('Before AY insert')).toBe('Checkpoint "Before AY insert"');
  });
});

describe('the words of a Delete (AC-C37-6, AC-CR3-25)', () => {
  const FORBIDDEN = /erased|permanent|cannot be restored|can no longer be restored/i;
  const words = [
    CHECKPOINT_NOT_FOUND_MESSAGE,
    CHECKPOINT_PROTECTED_MESSAGE,
    CHECKPOINT_BUSY_MESSAGE,
    describeCheckpointHide({ kind: 'MANUAL', scope: 'configuration-only', listed: true }).before,
    describeCheckpointHide({ kind: 'MANUAL', scope: 'configuration-only', listed: true }).after,
    describeCheckpointHide({ kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-and-masters', listed: true }).after,
  ];

  it.each(words)('does not say erased, permanently or cannot be restored: %s', (sentence) => {
    expect(sentence).not.toMatch(FORBIDDEN);
  });

  it('keeps the refusal words the design fixed', () => {
    expect(CHECKPOINT_PROTECTED_MESSAGE).toBe('The original configuration cannot be deleted.');
    expect(CHECKPOINT_BUSY_MESSAGE).toBe('This checkpoint is in use by another change. Try again.');
  });
});
