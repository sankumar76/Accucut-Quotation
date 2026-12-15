import { describe, expect, it } from 'vitest';

import type { ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { planImport, type StoredCustomer } from '@/lib/masters/customer-import-plan';
import type { ImportPreviewRowKind } from '@/lib/masters/customer-import-preview';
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

describe('the previewed actions must fit the file (SQR-584-04)', () => {
  const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name }), file(3, { shortName: 'EXNEW', name: 'Example New Ltd' })];

  it.each([
    ['fewer', ['update'] as const],
    ['more', ['update', 'add', 'add'] as const],
  ] as const)('%s previewed actions than rows is refused, not read as "no binding" for the rows left over', (_what, previewed) => {
    expect(() => planImport(rows, [PUMP], previewed)).toThrow('previewed does not fit the file');
  });

  it('one action for each row is the binding, and none at all (the preview) is no binding', () => {
    expect(planImport(rows, [PUMP], ['update', 'add']).rows.map((row) => row.kind)).toEqual(['update', 'add']);
    expect(planImport(rows, [PUMP], ['noChange', 'add']).rows.map((row) => row.kind)).toEqual(['problem', 'add']);
    expect(() => planImport(rows, [PUMP])).not.toThrow();
  });
});

/** The kinds the preview showed, as the token's letters give them (ADR-023 12.2.1). The real confirm always passes them (`confirm-service.ts`), so the P11 tests below do too. */
const shown = (...kinds: ReadonlyArray<ImportPreviewRowKind>): ReadonlyArray<ImportPreviewRowKind> => kinds;

describe('P11, a customer that changed since the preview (AC-6, BR-096)', () => {
  it('an update row whose customer changed since the preview is P11 and nothing is matched for it', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State' })];
    expect(planImport(rows, [PUMP]).rows[0]).toMatchObject({ kind: 'update' });
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('update'));
    expect(plan.rows[0]).toEqual({ kind: 'problem', excelRow: 2, shortName: 'EXPUMP', name: PUMP.name, reasons: [{ code: 'P11', column: 'Customer Code' }] });
    expect(plan.matches.size).toBe(0);
    expect(plan.totals).toMatchObject({ toUpdate: 0, problemRows: 1 });
  });

  it('a restore row whose customer was changed since (or is no longer deleted) is P11, and a restore of an unchanged customer is not', () => {
    const rows = [file(2, { shortName: 'EXOLD', name: OLD.name })];
    expect(planImport(rows, [OLD]).rows[0]).toMatchObject({ kind: 'restore' });
    expect(planImport(rows, [{ ...OLD, changedSincePreview: true }], shown('restore')).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11' }] });
    expect(planImport(rows, [{ ...OLD, changedSincePreview: false }], shown('restore')).rows[0]).toMatchObject({ kind: 'restore' });
  });

  it('a row that writes nothing stays "no change" however the customer changed', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Example State', mobile: '00000 00001, 00000 00002' })];
    expect(planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('noChange')).rows[0]).toMatchObject({ kind: 'noChange' });
  });

  it('a Code is never "taken": a row to add whose Code now belongs to a customer added since is that customer\'s own row, so it is P11 for the changed action (was "add", now "update")', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Pumps Renamed Ltd' })];
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('add'));
    expect(plan.rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11', column: 'Customer Code', was: 'add', now: 'update' }] });
    expect(JSON.stringify(plan.rows[0])).not.toContain('taken');
  });

  it('an add whose Name is held now by a customer changed since is P11 "taken"; a holder that did not change is the preview\'s own P06', () => {
    const rows = [file(2, { shortName: 'EXNEW', name: PUMP.name })];
    expect(planImport(rows, [{ ...PUMP, changedSincePreview: true }], ['add']).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11', column: 'Customer Name', taken: true }] });
    expect(planImport(rows, [PUMP], ['add']).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', holderCode: 'EXPUMP' }] });
  });

  it('the other good rows are still planned: one P11 does not hold the file up (BR-084)', () => {
    const rows = [file(2, { shortName: 'EXNEW', name: 'Example News Ltd' }), file(3, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State' })];
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('add', 'update'));
    expect(plan.rows.map((row) => row.kind)).toEqual(['add', 'problem']);
    expect(plan.totals).toMatchObject({ toAdd: 1, problemRows: 1 });
  });
});

describe('a row the preview showed as a problem row is never "taken" (ADR-023 12.3.3, SQR-584-06)', () => {
  const reasonsOf = (rows: ReadonlyArray<RawImportRow>, customers: ReadonlyArray<StoredCustomer>, kind: ImportPreviewRowKind) => {
    const row = planImport(rows, customers, [kind]).rows[0];
    return row?.kind === 'problem' ? row.reasons : [];
  };
  const HOLDER = stored('b', 'EXBOLT', 'Example Valves Ltd', { phones: [] });
  const rows = [file(2, { shortName: 'EXNEW', name: HOLDER.name })];

  it('(a) a P06 row whose holder was edited but not renamed is P06 naming the holder, with no P11 and no "taken"', () => {
    const reasons = reasonsOf(rows, [{ ...HOLDER, changedSincePreview: true }], 'problem');
    expect(reasons).toEqual([{ code: 'P06', column: 'Customer Name', holderCode: 'EXBOLT' }]);
    expect(JSON.stringify(reasons)).not.toContain('taken');
  });

  it('(b) a P06 row whose holder was deleted since is P06 marked as a deleted holder, with no "taken"', () => {
    const reasons = reasonsOf(rows, [{ ...HOLDER, deleted: true, changedSincePreview: true }], 'problem');
    expect(reasons).toEqual([{ code: 'P06', column: 'Customer Name', holderCode: 'EXBOLT', holderDeleted: true }]);
    expect(JSON.stringify(reasons)).not.toContain('taken');
  });

  it('(c) a row that was a problem for a file reason (P03) and whose Name a new customer took since keeps P03 and gets P06 naming that customer, with no P11', () => {
    const longCode = file(2, { shortName: 'EXCODETOOLONG', name: 'Example Taken Ltd' });
    const taker = stored('d', 'EXTAKER', 'Example Taken Ltd', { changedSincePreview: true });
    const reasons = reasonsOf([longCode], [taker], 'problem');
    expect(reasons.map((reason) => reason.code)).toEqual(['P03', 'P06']);
    expect(reasons[1]).toMatchObject({ code: 'P06', holderCode: 'EXTAKER' });
    expect(JSON.stringify(reasons)).not.toContain('P11');
  });

  it('(d) a row the preview showed as an update whose Name has been taken since is still P11 "taken"', () => {
    const own = stored('o', 'EXOWN', 'Example Owns Ltd');
    const moved = [file(2, { shortName: 'EXOWN', name: HOLDER.name })];
    expect(reasonsOf(moved, [own, { ...HOLDER, changedSincePreview: true }], 'update')).toEqual([{ code: 'P11', column: 'Customer Name', taken: true }]);
  });

  // Rule 1 is "taken unless the preview showed a problem": one case for each other letter, so a rule written for `a` and `u` alone (`shown === 'add' || shown === 'update'`) turns two of them red (SQR-584-13 (b)).
  it.each([
    ['a', 'add'],
    ['u', 'update'],
    ['r', 'restore'],
    ['n', 'noChange'],
  ] as const)('(e) letter %s (%s): a Name held now by a customer changed since is P11 "taken"', (_letter, kind) => {
    const own = stored('o', 'EXOWN', 'Example Owns Ltd', { deleted: kind === 'restore' });
    const moved = [file(2, { shortName: 'EXOWN', name: HOLDER.name })];
    expect(reasonsOf(moved, [own, { ...HOLDER, changedSincePreview: true }], kind)).toEqual([{ code: 'P11', column: 'Customer Name', taken: true }]);
  });
});

describe('a row bound to the action the preview showed (ADR-023 12.2.3, ux-spec 0.61 part 2)', () => {
  const reasonOf = (kind: ReadonlyArray<ImportPreviewRowKind>, rows: ReadonlyArray<RawImportRow>, customers: ReadonlyArray<StoredCustomer>) => {
    const row = planImport(rows, customers, kind).rows[0];
    return row?.kind === 'problem' ? row.reasons : [];
  };

  it('a problem row that would now be written (its Name was held by a customer that was renamed) is P11 with was "problem" and now "update"', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Valves Ltd' })];
    const holder = stored('b', 'EXBOLT', 'Example Valves Ltd');
    expect(planImport(rows, [PUMP, holder]).rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06' }] });
    const renamed = { ...holder, name: 'Example Bolts Ltd', changedSincePreview: true };
    expect(reasonOf(shown('problem'), rows, [PUMP, renamed])).toEqual([{ code: 'P11', column: 'Customer Code', was: 'problem', now: 'update' }]);
  });

  it('a problem row with no holder left and no customer is now an add: was "problem", now "add"', () => {
    const rows = [file(2, { shortName: 'EXNEW', name: 'Example News Ltd' })];
    expect(reasonOf(shown('problem'), rows, [])).toEqual([{ code: 'P11', column: 'Customer Code', was: 'problem', now: 'add' }]);
  });

  it('a row to update whose customer was deleted since would now be brought back: was "update", now "restore"', () => {
    const rows = [file(2, { shortName: 'EXOLD', name: OLD.name })];
    expect(reasonOf(shown('update'), rows, [{ ...OLD, changedSincePreview: true }])).toEqual([{ code: 'P11', column: 'Customer Code', was: 'update', now: 'restore' }]);
  });

  it('a row to add whose Code now belongs to a customer would now be updated: was "add", now "update", and no "taken"', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Pumps Renamed Ltd' })];
    expect(reasonOf(shown('add'), rows, [{ ...PUMP, changedSincePreview: true }])).toEqual([{ code: 'P11', column: 'Customer Code', was: 'add', now: 'update' }]);
  });

  it('a row that showed as no change and now differs would be updated: was "noChange", now "update"', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State', mobile: '00000 00001, 00000 00002' })];
    expect(reasonOf(shown('noChange'), rows, [{ ...PUMP, changedSincePreview: true }])).toEqual([{ code: 'P11', column: 'Customer Code', was: 'noChange', now: 'update' }]);
  });

  it('a row to update that a hand edit has made equal to the file now matches the portal: was "update", now "noChange"', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Example State', mobile: '00000 00001, 00000 00002' })];
    const plan = planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('update'));
    expect(plan.rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P11', was: 'update', now: 'noChange' }] });
    expect(plan.matches.size).toBe(0);
  });

  it('rule 1 comes before rule 2: a Code that now matches a customer and a Name held by another customer changed since give "taken" and no was or now', () => {
    const holder = stored('h', 'EXHOLD', 'Example Holds Ltd', { changedSincePreview: true });
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Holds Ltd' })];
    const reasons = reasonOf(shown('add'), rows, [{ ...PUMP, changedSincePreview: true }, holder]);
    expect(reasons).toEqual([{ code: 'P11', column: 'Customer Name', taken: true }]);
  });

  it('a row whose action is the same as at the preview never gets was or now: an unchanged customer is written, a changed one is the plain P11', () => {
    const rows = [file(2, { shortName: 'EXPUMP', name: PUMP.name, state: 'Other State' })];
    expect(planImport(rows, [PUMP], shown('update')).rows[0]).toMatchObject({ kind: 'update' });
    const skipped = planImport(rows, [{ ...PUMP, changedSincePreview: true }], shown('update')).rows[0];
    expect(skipped).toEqual({ kind: 'problem', excelRow: 2, shortName: 'EXPUMP', name: PUMP.name, reasons: [{ code: 'P11', column: 'Customer Code' }] });
    expect(planImport([file(2, { shortName: 'EXNEW', name: 'Example News Ltd' })], [], shown('add')).rows[0]).toMatchObject({ kind: 'add' });
  });

  it('a problem row of the file keeps its own reasons, and a row that was a problem and still is stays a problem', () => {
    const rows = [file(2, { shortName: 'EXBAD' })];
    const plan = planImport(rows, [], shown('problem'));
    expect(plan.rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P02' }] });
    expect(JSON.stringify(plan.rows[0])).not.toContain('"was"');
  });

  it('the swap of the gap it closes: a problem row that would clear the same totals as another is not written in its place', () => {
    // Row 2 was P06 (B held its Name) and row 3 an update that clears a field. B is renamed and the customer of row 3 edited, so row 3 is skipped and row 2 must not be written in its place.
    const other = stored('c', 'EXGEAR', 'Example Gears', { address: '2 Example Road' });
    const holder = stored('b', 'EXBOLT', 'Example Valves Ltd');
    const rows = [file(2, { shortName: 'EXPUMP', name: 'Example Valves Ltd' }), file(3, { shortName: 'EXGEAR', name: 'Example Gears' })];
    const plan = planImport(rows, [PUMP, { ...holder, name: 'Example Bolts Ltd', changedSincePreview: true }, { ...other, changedSincePreview: true }], shown('problem', 'update'));
    expect(plan.rows.map((row) => row.kind)).toEqual(['problem', 'problem']);
    expect(plan.matches.size).toBe(0);
    expect(plan.totals).toMatchObject({ toUpdate: 0, clearedFields: 0, removedNumbers: 0, problemRows: 2 });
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
