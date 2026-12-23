import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CHECKPOINT_AUDIT_OBJECT_TYPE, CHECKPOINT_DELETED_EVENT, CHECKPOINT_HIDDEN_EVENT, CHECKPOINT_RESTORED_EVENT } from '@/lib/config/checkpoint-audit-events';

/**
 * CR-03 C3-1 (AQP-669), AC-C31-9 and DL-957 C11 (ADR-022 Addendum 2 point 1): the guards count audit entries by event name, so the SQL literals in the migration and the names the audit registry writes must be the
 * same text. This pins the migration's literals to the one constants file; C3-7, C3-8 and C3-9 use the constants as their event keys and pin the registry the same way.
 */

const MIGRATION = fileURLToPath(new URL('../../../prisma/migrations/20261223100000_checkpoint_master_data/migration.sql', import.meta.url));
const sql = readFileSync(MIGRATION, 'utf8').replace(/--.*$/gm, '');

describe('the event names the checkpoint guards count', () => {
  it('are the three texts of the constants file, and the migration holds no other event name', () => {
    expect([CHECKPOINT_HIDDEN_EVENT, CHECKPOINT_RESTORED_EVENT, CHECKPOINT_DELETED_EVENT]).toEqual(['config.checkpoint_hidden', 'config.checkpoint_restored', 'config.checkpoint_deleted']);
    const literals = new Set([...sql.matchAll(/'(config\.[a-z_]+)'/g)].map((match) => match[1]));
    const known = new Set([CHECKPOINT_DELETED_EVENT, CHECKPOINT_HIDDEN_EVENT, CHECKPOINT_RESTORED_EVENT]);
    for (const literal of literals) expect(known.has(literal ?? ''), `${literal ?? ''} is not one of the three event names`).toBe(true);
  });

  it('the guards count the hide and the restore entries, and the delete guard looks for the deleted entry, as SQL literals equal to the constants', () => {
    expect(sql).toContain(`event = '${CHECKPOINT_HIDDEN_EVENT}'`);
    expect(sql).toContain(`event = '${CHECKPOINT_RESTORED_EVENT}'`);
    expect(sql).toContain(`event = '${CHECKPOINT_DELETED_EVENT}'`);
  });

  it('the guards look at the checkpoint object type, by the constant', () => {
    expect(sql).toContain(`object_type = '${CHECKPOINT_AUDIT_OBJECT_TYPE}'`);
  });
});
