import { describe, expect, it } from 'vitest';

import { AUDIT_EVENTS } from '@/server/services/audit-events';
import { createAuditService } from '@/server/services/audit-service';

import { createFakeAuditWorld } from '../support/fake-audit';

/**
 * CR-04 story 14.03 (AQP-617; AC-9; sizing r7 3.7; ux-spec 0.45 "Customer entries"): the import's summary entry (`customer.import.confirmed`, its own place in the Event filter) and the two customer entries the import
 * writes beside it (`master.restored` with a Code spelling change, and `master.created` and `master.edited` with `via: 'import'`). The words are the ones SCR-16 draws. Every value is invented.
 */

const WORDS = (event: 'customer.import.confirmed' | 'master.restored' | 'master.created' | 'master.edited', before: unknown, after: unknown, objectType?: string) =>
  AUDIT_EVENTS[event].describeStored(before, after, objectType);

const PREVIEWED = { toAdd: 5, toUpdate: 5, restored: 2, noChange: 3, problemRows: 7, clearedFields: 4, removedNumbers: 4 };
const APPLIED = { added: 5, updated: 4, restored: 2, noChange: 2, skipped: 1, clearedFields: 2, removedNumbers: 3, rowsWithWarnings: 0 };
const SUMMARY = {
  fileName: 'example-customers.xlsx',
  applied: APPLIED,
  added: [{ excelRow: 3, shortName: 'EXGEAR' }],
  restored: [{ excelRow: 6, shortName: 'EXSPRING' }],
  skipped: [{ excelRow: 9, shortName: 'EXBOLT', reasons: [{ code: 'P11', column: 'Customer Code' }] }],
  warnings: [],
};

const ACTOR = { actorId: '00000000-0000-4000-8000-abcdef000001', actorLabel: 'Invented Admin', requestId: 'req-0a0b0c0d' } as const;
const PREVIEW_ID = '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10';

describe('the summary entry (AC-9)', () => {
  it('is its own kind in the Event filter, about a customer import, written by the confirm', () => {
    expect(AUDIT_EVENTS['customer.import.confirmed']).toMatchObject({ objectType: 'customer-import', category: 'customer_import', status: 'wired' });
  });

  it('reads the previewed counts to the applied counts, the restored Codes and each skipped row, as SCR-16 draws it', () => {
    expect(WORDS('customer.import.confirmed', PREVIEWED, SUMMARY)).toEqual({
      before: 'Previewed 5 to add, 5 to update, 2 to restore, 4 fields to clear, 4 numbers to remove',
      after: 'Applied 5 added, 4 updated, 2 restored, 2 fields cleared, 3 numbers removed. Restored: EXSPRING. Skipped 1: row 9 EXBOLT, changed after the preview',
    });
  });

  it('cannot hold a value: a cell value, a name or an e-mail address has no key to sit in', async () => {
    const world = createFakeAuditWorld();
    const service = createAuditService({ audit: world.audit });
    const attempt = async (after: unknown) =>
      world.transactions
        .run((tx) => service.record(tx, { ...ACTOR, event: 'customer.import.confirmed', object: { id: PREVIEW_ID, label: 'Customer import, example-customers.xlsx' }, before: PREVIEWED, after } as never))
        .then(
          () => 'written',
          () => 'refused',
        );
    expect(await attempt(SUMMARY)).toBe('written');
    expect(await attempt({ ...SUMMARY, email: 'x@example.invalid' })).toBe('refused');
    expect(await attempt({ ...SUMMARY, added: [{ excelRow: 3, shortName: 'EXGEAR', name: 'Example Gears Pvt Ltd' }] })).toBe('refused');
    expect(await attempt({ ...SUMMARY, fileName: 'a'.repeat(101) })).toBe('refused');
    expect(await attempt({ ...SUMMARY, skipped: [{ excelRow: 9, shortName: 'EXBOLT', reasons: [{ code: 'P11', column: 'Customer Code', value: 'x' }] }] })).toBe('refused');
  });
});

describe('a customer the import restored, with and without a Code spelling change (AC-9)', () => {
  const STATE = { name: 'Example Lathes Pvt Ltd', shortName: 'ExLathe', details: ['shortName', 'customerType'], via: 'import', rates: [] };

  it('reads "Deleted → Restored by import. Fields the file changed: ..." when the Code kept its spelling', () => {
    expect(WORDS('master.restored', { ...STATE, shortName: 'ExLathe' }, STATE, 'customer')).toEqual({
      before: 'Deleted',
      after: 'Restored by import. Fields the file changed: Code, Customer type',
    });
  });

  it('reads the old and the new Code, then the restore, when the same import changed the spelling', () => {
    expect(WORDS('master.restored', { ...STATE, shortName: 'EXLATHE', details: ['shortName', 'customerType'] }, STATE, 'customer')).toEqual({
      before: 'Example Lathes Pvt Ltd (EXLATHE)',
      after: 'Example Lathes Pvt Ltd (ExLathe). Restored by import. Fields the file changed: Code, Customer type',
    });
  });
});

describe('the customer entries the import writes carry its mark (AC-9)', () => {
  const STATE = { name: 'Example Drills Ltd', shortName: 'ExDrill', details: ['shortName'], via: 'import', rates: [] };

  it('accepts via "import" on an add and an edit, and reads an edit of the spelling as before', () => {
    expect(WORDS('master.created', null, STATE, 'customer')?.after).toBe('Example Drills Ltd (ExDrill). Fields given: Code');
    expect(WORDS('master.edited', { ...STATE, shortName: 'EXDRILL' }, STATE, 'customer')).toEqual({ before: 'Example Drills Ltd (EXDRILL)', after: 'Example Drills Ltd (ExDrill). Fields changed: Code' });
  });
});
