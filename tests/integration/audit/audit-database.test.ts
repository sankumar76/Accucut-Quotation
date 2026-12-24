import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createUserService } from '@/server/services/user-service';
import { AUDIT_EVENTS, isAuditEventName, wiredEvents } from '@/server/services/audit-events';
import { AuditEntryRefusedError } from '@/server/services/audit-secrets';
import { clientFor } from '@/server/repositories/transaction';

import {
  ADMIN_NAME,
  AUDIT_REQUEST_ID,
  contextOf,
  entriesFor,
  entryCount,
  FIRST_PASSWORD,
  insertPersonAsOwner,
  newPerson,
  openAuditDatabase,
  userRow,
  type AuditDatabase,
} from '../../support/audit-database';
import { createTestHasher } from '../../support/builders/user';
import { defined } from '../../support/defined';

/**
 * STORY-01.07 T2, T3 and T6 (AC-2 to AC-6) against real PostgreSQL in a throwaway database: the audit service and the user
 * service over the real repositories and the real runtime role. What only a database can prove: that a rolled-back change takes
 * its entry with it and a committed one leaves exactly one; that every one of the six user events writes the right row; what
 * the stored JSON holds; that a later rename leaves an earlier entry alone. The list over real rows is `audit-list-database`,
 * and the row lock is `audit-lock`. Names and values are invented.
 */

let db: AuditDatabase;
let adminId: string;

const by = () => contextOf(adminId);

beforeAll(async () => {
  db = await openAuditDatabase();
  adminId = await insertPersonAsOwner(db, 'Admin', 'ADMIN');
  await db.users.list();
});

afterAll(async () => {
  await db.close();
});

describe('AC-2: the entry and the change are one transaction', () => {
  it('a transaction that rolls back takes its entry with it', async () => {
    const before = await entryCount(db);
    const failure = new Error('the change failed after the entry was recorded');
    await expect(
      db.transactions.run(async (tx) => {
        await db.audit.record(tx, { event: 'user.created', actorId: adminId, actorLabel: ADMIN_NAME, requestId: AUDIT_REQUEST_ID, object: { id: adminId, label: 'Rolled Back' }, before: null, after: { role: 'LEAD', isActive: true } });
        // Inside the transaction the entry is there to this connection...
        const seen = await clientFor(db.prisma, tx).auditLog.count({ where: { objectLabel: 'Rolled Back' } });
        expect(seen).toBe(1);
        throw failure;
      }),
    ).rejects.toBe(failure);
    // ...and gone for everyone after the rollback.
    expect(await entryCount(db)).toBe(before);
    const { rows } = await db.owner.query("SELECT 1 FROM audit_log WHERE object_label = 'Rolled Back'");
    expect(rows).toEqual([]);
  });

  it('a transaction that commits leaves exactly one entry, and nobody else sees it before the commit', async () => {
    const before = await entryCount(db);
    let seenByAnotherConnection = -1;
    await db.transactions.run(async (tx) => {
      await db.audit.record(tx, { event: 'user.created', actorId: adminId, actorLabel: ADMIN_NAME, requestId: AUDIT_REQUEST_ID, object: { id: adminId, label: 'Committed' }, before: null, after: { role: 'LEAD', isActive: true } });
      seenByAnotherConnection = await entryCount(db);
    });
    expect(seenByAnotherConnection).toBe(before);
    expect(await entryCount(db)).toBe(before + 1);
    expect(await db.owner.query("SELECT 1 FROM audit_log WHERE object_label = 'Committed'").then((result) => result.rowCount)).toBe(1);
  });

  it('a handle is dead once its transaction has finished: it cannot reach the database again', async () => {
    let kept: Parameters<Parameters<typeof db.transactions.run>[0]>[0] | undefined;
    await db.transactions.run((tx) => {
      kept = tx;
      return Promise.resolve();
    });
    expect(() => clientFor(db.prisma, defined(kept))).toThrow('not opened by a TransactionRunner, or has finished');
    await expect(db.audit.record(defined(kept), { event: 'user.created', actorId: adminId, actorLabel: ADMIN_NAME, requestId: AUDIT_REQUEST_ID, object: { id: adminId, label: 'Late' }, before: null, after: { role: 'LEAD', isActive: true } })).rejects.toThrow();
  });

  it('a person change whose entry is refused is rolled back whole: the role is unchanged and there is no entry', async () => {
    const person = await db.userService.create(by(), newPerson('rollback.role', 'LEAD'));
    const entriesBefore = await entryCount(db);
    const failing = createUserService({
      users: db.users,
      throttles: db.throttles,
      hasher: createTestHasher(),
      transactions: db.transactions,
      audit: { record: () => Promise.reject(new AuditEntryRefusedError('shape', 'after')), recordMany: () => Promise.reject(new Error('Invented: the batch write is not used by this test.')), list: db.audit.list },
      keySecret: 'invented-throttle-key-material',
    });
    await expect(failing.update(by(), person.id, { role: 'ENGINEER' })).rejects.toBeInstanceOf(AuditEntryRefusedError);
    expect((await userRow(db, person.id)).role).toBe('LEAD');
    expect(await entryCount(db)).toBe(entriesBefore);
  });

  it('a creation whose entry is refused leaves no person behind', async () => {
    const failing = createUserService({
      users: db.users,
      throttles: db.throttles,
      hasher: createTestHasher(),
      transactions: db.transactions,
      audit: { record: () => Promise.reject(new AuditEntryRefusedError('secret', 'after.x')), recordMany: () => Promise.reject(new Error('Invented: the batch write is not used by this test.')), list: db.audit.list },
      keySecret: 'invented-throttle-key-material',
    });
    await expect(failing.create(by(), newPerson('never.added'))).rejects.toBeInstanceOf(AuditEntryRefusedError);
    const { rows } = await db.owner.query("SELECT 1 FROM users WHERE email = 'never.added@example.test'");
    expect(rows).toEqual([]);
  });

  it('a password reset whose entry is refused leaves the old password in place and the person\'s sessions alone', async () => {
    const person = await db.userService.create(by(), newPerson('rollback.reset'));
    const { rows: beforeRows } = await db.owner.query<{ password_hash: string; session_version: number; must_change_password: boolean }>(
      'SELECT password_hash, session_version, must_change_password FROM users WHERE id = $1',
      [person.id],
    );
    await db.owner.query('UPDATE users SET must_change_password = false WHERE id = $1', [person.id]);
    const failing = createUserService({
      users: db.users,
      throttles: db.throttles,
      hasher: createTestHasher(),
      transactions: db.transactions,
      audit: { record: () => Promise.reject(new AuditEntryRefusedError('shape', 'before')), recordMany: () => Promise.reject(new Error('Invented: the batch write is not used by this test.')), list: db.audit.list },
      keySecret: 'invented-throttle-key-material',
    });
    await expect(failing.resetPassword(by(), person.id, 'invented-temporary-password-2')).rejects.toBeInstanceOf(AuditEntryRefusedError);
    const { rows: afterRows } = await db.owner.query<{ password_hash: string; session_version: number; must_change_password: boolean }>(
      'SELECT password_hash, session_version, must_change_password FROM users WHERE id = $1',
      [person.id],
    );
    expect(afterRows[0]).toEqual({ ...defined(beforeRows[0]), must_change_password: false });
  });
});

describe('AC-3: one test per event type (the wired events of the registry: six user events, and the three of the Process Master from STORY-02.01)', () => {
  /** One scenario for each wired event. The test below fails if the registry wires an event this table has no scenario for. */
  const SCENARIOS: Readonly<Record<string, () => Promise<{ readonly objectId: string; readonly label: string; readonly before: unknown; readonly after: unknown; readonly objectType?: string }>>> = {
    'user.created': async () => {
      const created = await db.userService.create(by(), newPerson('event.created', 'LEAD'));
      return { objectId: created.id, label: 'Invented event.created', before: null, after: { role: 'LEAD', isActive: true } };
    },
    'user.renamed': async () => {
      const person = await db.userService.create(by(), newPerson('event.renamed'));
      await db.userService.update(by(), person.id, { name: 'Invented Event Renamed Two' });
      return { objectId: person.id, label: 'Invented Event Renamed Two', before: { name: 'Invented event.renamed' }, after: { name: 'Invented Event Renamed Two' } };
    },
    'user.role_changed': async () => {
      const person = await db.userService.create(by(), newPerson('event.role'));
      await db.userService.update(by(), person.id, { role: 'LEAD' });
      return { objectId: person.id, label: 'Invented event.role', before: { role: 'ENGINEER' }, after: { role: 'LEAD' } };
    },
    'user.deactivated': async () => {
      const person = await db.userService.create(by(), newPerson('event.deactivated'));
      await db.userService.update(by(), person.id, { isActive: false });
      return { objectId: person.id, label: 'Invented event.deactivated', before: { isActive: true }, after: { isActive: false } };
    },
    'user.activated': async () => {
      const person = await db.userService.create(by(), newPerson('event.activated'));
      await db.userService.update(by(), person.id, { isActive: false });
      await db.userService.update(by(), person.id, { isActive: true });
      return { objectId: person.id, label: 'Invented event.activated', before: { isActive: false }, after: { isActive: true } };
    },
    'user.password_reset': async () => {
      const person = await db.userService.create(by(), newPerson('event.reset'));
      await db.userService.resetPassword(by(), person.id, 'invented-temporary-password-2');
      return { objectId: person.id, label: 'Invented event.reset', before: { mustChangePassword: true }, after: { mustChangePassword: true } };
    },
    // STORY-02.01: the three events of the Process Master. The object type is the master the caller names, not the registry's generic one.
    'master.created': async () => {
      const created = await db.mastersService.createProcessItem(by(), { name: 'Event-created-rate', unit: 'per kg', defaultValue: '1.37' });
      return { objectId: created.id, label: 'Event-created-rate', before: null, after: { name: 'Event-created-rate', unit: 'per kg', defaultValue: '1.37' }, objectType: 'process_item' };
    },
    'master.edited': async () => {
      const created = await db.mastersService.createProcessItem(by(), { name: 'Event-edited-rate', unit: 'per kg', defaultValue: '1.37' });
      await db.mastersService.updateProcessItem(by(), created.id, { defaultValue: '2.37' });
      return {
        objectId: created.id,
        label: 'Event-edited-rate',
        before: { name: 'Event-edited-rate', unit: 'per kg', defaultValue: '1.37' },
        after: { name: 'Event-edited-rate', unit: 'per kg', defaultValue: '2.37' },
        objectType: 'process_item',
      };
    },
    'master.deleted': async () => {
      const created = await db.mastersService.createProcessItem(by(), { name: 'Event-deleted-rate', unit: 'per kg', defaultValue: '1.37' });
      await db.mastersService.deleteProcessItem(by(), created.id);
      return { objectId: created.id, label: 'Event-deleted-rate', before: { name: 'Event-deleted-rate', unit: 'per kg', defaultValue: '1.37' }, after: null, objectType: 'process_item' };
    },
  };

  /**
   * Events whose one test needs more than a user or a master: an estimate with parts and a calculation over it. Each names the file that holds that test, and the test below fails if the file is gone
   * or no longer names the event, so the registry still cannot wire an event that no test writes (STORY-05.12: `calculation.warning_acknowledged`).
   */
  const TESTED_ELSEWHERE: Readonly<Record<string, string>> = {
    'calculation.warning_acknowledged': 'tests/integration/calc/warn.test.ts',
    // STORY-06.06: an estimate approved and locked; the one test is the approval's own, against the real estimate row lock.
    'approval.approved': 'tests/integration/approval/approve.test.ts',
    // STORY-06.07: a price that differs from the calculated total, with the reason the Lead gave; the one test is the override's own.
    'approval.price_overridden': 'tests/integration/approval/override.test.ts',
    // STORY-06.08: an approved estimate unlocked; the one test is the unlock's own, against the real estimate row lock.
    'approval.unlocked': 'tests/integration/approval/unlock.test.ts',
    // STORY-06.12: an approval cancelled by the Admin; the one test is the cancel's own, against the real estimate row lock.
    'approval.cancelled': 'tests/integration/approval/cancel.test.ts',
    // STORY-06.13: the price of a cancelled approval removed by the Admin; the one test is the removal's own, against the real estimate row lock.
    'approval.price_removed': 'tests/integration/approval/remove-price.test.ts',
    // STORY-01.09: the Admin role handed over; the one test is the hand-over's own, which needs the one-Admin index, two people's rows and a second connection to watch the swap.
    'user.admin_handed_over': 'tests/integration/users/admin-handover.test.ts',
    // CR-04 story 14.03 (AQP-617): the import's one summary entry, written in the confirm's own transaction; the test is the confirm's, against the real audit service and database.
    'customer.import.confirmed': 'tests/integration/masters/customer-import-confirm.test.ts',
    // CR-04 story 14.01 (AQP-590): a customer restored by the import; the import itself is story 14.04, so the one test writes the entry through the real audit service and reads it back.
    'master.restored': 'tests/integration/masters/customer-details.test.ts',
    // CR-04 story 14.04 (AQP-585): one entry per download of the customer list, written in the read's transaction; its one test reads the entry back from the audit table.
    'customer.list.downloaded': 'tests/integration/masters/customer-download.test.ts',
    // CR-01 item 6: the customer of an estimate changed by a Lead or an Admin; the one test is the change's own, against the real estimate row lock.
    'estimate.customer_changed': 'tests/integration/estimates/customer.test.ts',
    // CR-01 item 7C (AQP-400): an approved estimate marked as quoted; the one test is the mark's own, against the real estimate row lock.
    'estimate.quoted': 'tests/integration/estimates/mark-quoted.test.ts',
    // CR-01 item 7D (AQP-401): an estimate ignored with remarks, and restored; the one test is theirs, against the real estimate row lock.
    'estimate.ignored': 'tests/integration/estimates/ignore-restore.test.ts',
    'estimate.restored': 'tests/integration/estimates/ignore-restore.test.ts',
    // CR-02 AQP-521: a Prepared estimate sent back to the Engineer with a reason; the one test is the send-back's own, against the real estimate row lock.
    'estimate.returned': 'tests/integration/estimates/send-back.test.ts',
    // DEF-131 stage 2 (FR-116): a Lead's or an Admin's change of a part's inputs or picture, and of the tree: each written in the write's own transaction, against the real estimate row lock.
    'estimate.inputs_changed': 'tests/integration/estimates/input-audit.test.ts',
    'estimate.part_added': 'tests/integration/estimates/input-audit.test.ts',
    'estimate.part_moved': 'tests/integration/estimates/input-audit.test.ts',
    'estimate.part_deleted': 'tests/integration/estimates/input-audit.test.ts',
    // STORY-04.07: a task given to another Engineer, a new deadline, or both; the one test is the reassign's own, against the real estimate and task row locks.
    'task.reassigned': 'tests/integration/tasks/reassign.test.ts',
    // STORY-08.02: a formula of the field registry changed; the one test is the save's own, against the real configuration table.
    'config.formula_changed': 'tests/integration/config/save-formula.test.ts',
    // STORY-08.03: a field or a pair inserted; the one test is the insert's own, against the real configuration table.
    'config.field_inserted': 'tests/integration/config/insert-field.test.ts',
    // STORY-08.04: a field deleted; the one test is the delete's own, against the real configuration table.
    'config.field_deleted': 'tests/integration/config/delete-field.test.ts',
    // STORY-08.06: a revert; the one test is the revert's own, against the real configuration table.
    'config.reverted': 'tests/integration/config/checkpoints-revert.test.ts',
    // CR-03 C3-7: a checkpoint deleted (hidden); the one test is the delete's own, against the real checkpoint table and its guard.
    'config.checkpoint_hidden': 'tests/integration/config/checkpoints-delete.test.ts',
    // CR-03 C3-8: a checkpoint restored; the one test is the restore's own, against the real checkpoint table and its guard.
    'config.checkpoint_restored': 'tests/integration/config/checkpoints-restore.test.ts',
    'config.checkpoint_deleted': 'tests/integration/config/checkpoints-purge.test.ts',
  };

  it('has a scenario for every event the registry wires, and for no other', () => {
    expect([...Object.keys(SCENARIOS), ...Object.keys(TESTED_ELSEWHERE)].sort()).toEqual([...wiredEvents()].sort());
  });

  it.each(Object.entries(TESTED_ELSEWHERE))('%s is written and read back by %s', (event, file) => {
    expect(readFileSync(join(process.cwd(), file), 'utf8')).toContain(`'${event}'`);
  });

  it.each(Object.keys(SCENARIOS))('%s creates exactly one entry of its kind, with every part, committed with the change', async (event) => {
    const scenario = defined(SCENARIOS[event]);
    const { objectId, label, before, after, objectType } = await scenario();
    const mine = (await entriesFor(db, objectId)).filter((entry) => entry.event === event);
    expect(mine).toHaveLength(1);
    const entry = defined(mine[0]);
    const definition = isAuditEventName(event) ? AUDIT_EVENTS[event] : undefined;
    expect(entry).toMatchObject({
      actor_id: adminId,
      actor_label: ADMIN_NAME,
      object_type: objectType ?? defined(definition).objectType,
      object_id: objectId,
      object_label: label,
      before,
      after,
      request_id: AUDIT_REQUEST_ID,
    });
    expect(entry.created_at).toBeInstanceOf(Date);
    expect(Math.abs(Date.now() - entry.created_at.getTime())).toBeLessThan(60_000);
  });

  it('a person created has a null before in the column, and the whole create is one entry', async () => {
    const created = await db.userService.create(by(), newPerson('column.null'));
    const entries = await entriesFor(db, created.id);
    expect(entries).toHaveLength(1);
    expect(defined(entries[0]).before_text).toBeNull();
  });

  it('a request that changes the role and deactivates raises two entries in one transaction', async () => {
    const person = await db.userService.create(by(), newPerson('two.events'));
    await db.userService.update(by(), person.id, { role: 'LEAD', isActive: false });
    // The set, not the sequence: the entries of one transaction can share a millisecond, and then the log's order (time, then a random ID)
    // is not their order of writing (found by CI on the AQP-113 branch; the DEF-017 tests compare sets for the same reason).
    expect((await entriesFor(db, person.id)).map((entry) => entry.event).sort()).toEqual(['user.created', 'user.deactivated', 'user.role_changed']);
    expect(await userRow(db, person.id)).toMatchObject({ role: 'LEAD', is_active: false });
  });

  it('refused changes leave no entry: a second Admin, the own role, an unknown person', async () => {
    const before = await entryCount(db);
    await expect(db.userService.create(by(), { ...newPerson('second.admin'), role: 'ADMIN' })).rejects.toMatchObject({ httpStatus: 409 });
    await expect(db.userService.update(by(), adminId, { role: 'LEAD' })).rejects.toMatchObject({ httpStatus: 409 });
    await expect(db.userService.update(by(), '00000000-0000-4000-8000-0000000000ff', { role: 'LEAD' })).rejects.toMatchObject({ httpStatus: 404 });
    await expect(db.userService.resetPassword(by(), adminId, 'invented-temporary-password-2')).rejects.toMatchObject({ httpStatus: 409 });
    expect(await entryCount(db)).toBe(before);
  });

  it('a name plus a role in one save writes two entries in one transaction, both under the new name; nothing changed writes none', async () => {
    const person = await db.userService.create(by(), newPerson('name.and.role'));
    await db.userService.update(by(), person.id, { name: 'Invented Both Changed', role: 'LEAD' });
    const afterBoth = await entriesFor(db, person.id);
    // Two entries of one transaction can share a millisecond; the set is what the story promises, so the pairs are compared by event name.
    expect(afterBoth.map((entry) => [entry.event, entry.object_label]).sort(([a], [b]) => String(a).localeCompare(String(b)))).toEqual([
      ['user.created', 'Invented name.and.role'],
      ['user.renamed', 'Invented Both Changed'],
      ['user.role_changed', 'Invented Both Changed'],
    ]);
    await db.userService.update(by(), person.id, { name: 'Invented Both Changed', role: 'LEAD', isActive: true });
    expect(await entriesFor(db, person.id)).toHaveLength(3);
  });

  it('a name-only save writes exactly one user.renamed entry, holding the old and the new name and nothing else', async () => {
    const person = await db.userService.create(by(), newPerson('name.only'));
    await db.userService.update(by(), person.id, { name: 'Invented Name Only Two' });
    const renamed = (await entriesFor(db, person.id)).filter((entry) => entry.event === 'user.renamed');
    expect(renamed).toHaveLength(1);
    expect(defined(renamed[0])).toMatchObject({ before: { name: 'Invented name.only' }, after: { name: 'Invented Name Only Two' } });
  });

  it('a rename that is rolled back writes no entry and leaves the name (AC-2)', async () => {
    const person = await db.userService.create(by(), newPerson('rename.rollback'));
    const failing = createUserService({
      users: db.users,
      throttles: db.throttles,
      hasher: createTestHasher(),
      transactions: db.transactions,
      audit: { record: () => Promise.reject(new AuditEntryRefusedError('shape', 'after')), recordMany: () => Promise.reject(new Error('Invented: the batch write is not used by this test.')), list: db.audit.list },
      keySecret: 'invented-throttle-key-material',
    });
    await expect(failing.update(by(), person.id, { name: 'Invented Never Saved' })).rejects.toBeInstanceOf(AuditEntryRefusedError);
    expect((await userRow(db, person.id)).name).toBe('Invented rename.rollback');
    expect(await entriesFor(db, person.id)).toHaveLength(1);
  });
});

describe('AC-4: the stored JSON holds no password, no hash and no token', () => {
  it('after all six events, no stored before or after holds the password, an argon2 hash, or a key that names one', async () => {
    const person = await db.userService.create(by(), newPerson('secrets.check'));
    await db.userService.update(by(), person.id, { name: 'Invented Secrets Renamed' });
    await db.userService.update(by(), person.id, { role: 'LEAD' });
    await db.userService.update(by(), person.id, { isActive: false });
    await db.userService.update(by(), person.id, { isActive: true });
    await db.userService.resetPassword(by(), person.id, 'invented-temporary-password-2');
    const entries = await entriesFor(db, person.id);
    expect(entries.map((entry) => entry.event)).toEqual(['user.created', 'user.renamed', 'user.role_changed', 'user.deactivated', 'user.activated', 'user.password_reset']);
    for (const entry of entries) {
      const stored = `${entry.before_text ?? ''} ${entry.after_text ?? ''}`;
      expect(stored).not.toContain(FIRST_PASSWORD);
      expect(stored).not.toContain('invented-temporary-password-2');
      expect(stored).not.toContain('$argon2');
      expect(stored.toLowerCase()).not.toMatch(/passwordhash|password_hash|"password"|"token"|"hash"|"secret"/);
    }
    // And no entry at all, for anyone, holds a hash of anyone's password.
    const { rows } = await db.owner.query("SELECT count(*) FROM audit_log WHERE before::text LIKE '%argon2%' OR after::text LIKE '%argon2%'");
    expect(rows[0]).toEqual({ count: '0' });
  });

  it('a name that says "password" or "hash" as plain text is recorded as it is', async () => {
    const created = await db.userService.create(by(), { ...newPerson('plain.words'), name: 'Password Hash Tester' });
    expect(defined((await entriesFor(db, created.id))[0]).object_label).toBe('Password Hash Tester');
  });
});

describe('AC-5: the label is the name at the time', () => {
  it('a rename later leaves the old entry with the old name, and a new entry carries the new one', async () => {
    const created = await db.userService.create(by(), newPerson('rename.me'));
    await db.userService.update(by(), created.id, { name: 'Invented Renamed Person' });
    await db.userService.update(by(), created.id, { role: 'LEAD' });
    const entries = await entriesFor(db, created.id);
    expect(entries.map((entry) => [entry.event, entry.object_label])).toEqual([
      ['user.created', 'Invented rename.me'],
      ['user.renamed', 'Invented Renamed Person'],
      ['user.role_changed', 'Invented Renamed Person'],
    ]);
    expect((await userRow(db, created.id)).name).toBe('Invented Renamed Person');
  });

  it('a self-rename: the entry names the Admin as they were (Who) and as they are now (Object)', async () => {
    const selfAdmin = await insertPersonAsOwner(db, 'Self Renamer', 'LEAD');
    await db.userService.update(contextOf(selfAdmin, 'Invented Self Renamer'), selfAdmin, { name: 'Invented Self Renamed' });
    const entry = defined((await entriesFor(db, selfAdmin))[0]);
    expect(entry).toMatchObject({ event: 'user.renamed', actor_id: selfAdmin, actor_label: 'Invented Self Renamer', object_id: selfAdmin, object_label: 'Invented Self Renamed' });
  });

  it('a name changed in the database directly does not reach the entries that already exist', async () => {
    const created = await db.userService.create(by(), newPerson('rename.direct'));
    await db.owner.query("UPDATE users SET name = 'Someone Else Entirely' WHERE id = $1", [created.id]);
    const page = await db.audit.list({ limit: 200, who: adminId });
    const entry = defined(page.entries.find((candidate) => candidate.objectLabel === 'Invented rename.direct'));
    expect(entry.event).toBe('user.created');
  });
});
