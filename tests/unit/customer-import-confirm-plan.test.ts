import { describe, expect, it } from 'vitest';

import type { ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { planImport, type StoredCustomer } from '@/lib/masters/customer-import-plan';
import type { RawImportRow } from '@/lib/masters/customer-import-reading';
import { writesOf, type AddWrite, type ChangeWrite } from '@/lib/masters/customer-import-writes';

/**
 * STORY-14.03 AC-3, AC-4, AC-6 (AQP-616): the confirm's plan is the preview's plan, plus P11 for a customer that changed since the preview, and the writes are read from the plan and nothing else. Pure.
 * Every name, Code and number is invented.
 */

const EMPTY: ImportCell = { kind: 'empty' };

function file(excelRow: number, cells: Partial<Record<ImportDataKey, string>>): RawImportRow {
  const filled = Object.fromEntries(IMPORT_DATA_KEYS.map((key) => [key, EMPTY])) as Record<ImportDataKey, ImportCell>;
  for (const [key, text] of Object.entries(cells)) filled[key as ImportDataKey] = { kind: 'text', text };
  return { excelRow, cells: filled };
}

function stored(id: string, shortName: string, name: string, more: Partial<StoredCustomer> = {}): StoredCustomer {
  return { id, shortName, name, customerType: null, address: null, state: null, pincode: null, country: null, email: null, gstin: null, phones: [], deleted: false, ratesDiffer: 0, ...more };
}

const PUMP = stored('p', 'EXPUMP', 'Example Pumps Pvt Ltd', { state: 'Example State', phones: ['00000 00001', '00000 00002'] });
const OLD = stored('o', 'EXOLD', 'Example Olds Ltd', { deleted: true, ratesDiffer: 2, email: 'info@example.invalid' });

describe('P11, a customer that changed since the preview (AC-6, BR-096)', () => {
  it('an update row whose customer changed since the preview is P11 and nothing is matched for it', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State' })];
    expect(planImport(rows, [PUMP]).rows[0]).toMatchObject({ kind: 'update' });
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }]);
    expect(plan.rows[0]).toEqual({ kind: 'problem', excelRow: 2, shortName: 'EXPUMP', name: PUMP.name, reasons: [{ code: 'P11', column: 'Customer Code' }] });
    expect(plan.matches.size).toBe(0);
    expect(plan.totals).toMatchObject({ toUpdate: 0, problemRows: 1 });
  });

  it('a restore row whose customer was changed since (or is no longer deleted) is P11, and a restore of an unchanged customer is not', () => {
    const rows = [file(2, { shortName: 'EXOLD', name: OLD.name })];
    expect(planImport(rows, [OLD]).rows[0]).toMatchObject({ kind: 'restore' });
    expect(planImport(rows, [{ ...OLD, changedSincePreview: true }]).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11' }] });
    expect(planImport(rows, [{ ...OLD, changedSincePreview: false }]).rows[0]).toMatchObject({ kind: 'restore' });
  });

  it('a row that writes nothing stays "no change" however the customer changed', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Example State', mobile: '00000 00001, 00000 00002' })];
    expect(planImport(rows, [{ ...PUMP, changedSincePreview: true }]).rows[0]).toMatchObject({ kind: 'noChange' });
  });

  it('an add whose Code was taken since by a customer added after the preview is P11 "taken"', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Pumps Renamed Ltd' })];
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true, createdSincePreview: true }]);
    expect(plan.rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11', taken: true }] });
  });

  it('an add whose Name is held now by a customer changed since is P11 "taken"; a holder that did not change is the preview\'s own P06', () => {
    const rows = [file(2, { shortName: 'EXNEW', name: PUMP.name })];
    expect(planImport(rows, [{ ...PUMP, changedSincePreview: true }]).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11', column: 'Customer Name', taken: true }] });
    expect(planImport(rows, [PUMP]).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', holderCode: 'EXPUMP' }] });
  });

  it('the other good rows are still planned: one P11 does not hold the file up (BR-084)', () => {
    const rows = [file(2, { shortName: 'EXNEW', name: 'Example News Ltd' }), file(3, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State' })];
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }]);
    expect(plan.rows.map((row) => row.kind)).toEqual(['add', 'problem']);
    expect(plan.totals).toMatchObject({ toAdd: 1, problemRows: 1 });
  });
});

describe('the writes of a plan (AC-3, AC-4)', () => {
  const plan = planImport(
    [
      file(2, { shortName: 'EXNEW', name: 'Example News Ltd', state: 'Example State', mobile: '00000 00031, 00000 00032', email: 'new@example.invalid' }),
      file(3, { shortName: 'ExPump', name: PUMP.name, state: '', mobile: '00000 00002' }),
      file(4, { shortName: 'EXOLD', name: 'Example Olds Renamed Ltd', email: 'info@example.invalid', gstin: '00AAAAA0000A1Z0' }),
      file(5, { shortName: 'EXBAD' }),
    ],
    [PUMP, OLD],
  );
  const writes = writesOf(plan.rows, (excelRow) => plan.matches.get(excelRow));

  it('an add holds every field as it will be saved, the numbers in order and the names of the fields given in the audit\'s order', () => {
    const add = writes[0] as AddWrite;
    expect(add).toMatchObject({ kind: 'add', shortName: 'EXNEW', name: 'Example News Ltd', state: 'Example State', email: 'new@example.invalid', phones: ['00000 00031', '00000 00032'], customerType: null });
    expect(add.details).toEqual(['state', 'email', 'phones']);
  });

  it('an update holds only what changes: the cleared field as null, the file\'s spelling of the Code, the new phone list, and what the audit names', () => {
    const update = writes[1] as ChangeWrite;
    expect(update).toMatchObject({ kind: 'update', customerId: 'p', shortName: 'ExPump', previousShortName: 'EXPUMP', name: PUMP.name, clearedFields: 1, removedNumbers: 1, phones: ['00000 00002'] });
    expect(update.set).toEqual({ state: null, shortName: 'ExPump' });
    expect(update.details).toEqual(['shortName', 'state', 'phones']);
  });

  it('a restore keeps the Name it was deleted with beside the new one, and names the Code and the fields the file changed', () => {
    const restore = writes[2] as ChangeWrite;
    expect(restore).toMatchObject({ kind: 'restore', customerId: 'o', name: 'Example Olds Renamed Ltd', previousName: 'Example Olds Ltd', ratesDiffer: 2, phones: null });
    expect(restore.set).toEqual({ name: 'Example Olds Renamed Ltd', gstin: '00AAAAA0000A1Z0' });
    expect(restore.details).toEqual(['gstin']);
  });

  it('a problem row and a "no change" row write nothing', () => {
    expect(writes).toHaveLength(3);
  });

  it('refuses a plan that has an update with no customer: it can only write to the customers the plan matched', () => {
    expect(() => writesOf(plan.rows, () => undefined)).toThrow('A row to write has no customer.');
  });
});
