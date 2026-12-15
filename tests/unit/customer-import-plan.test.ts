import { describe, expect, it } from 'vitest';

import type { ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { planImport, type StoredCustomer } from '@/lib/masters/customer-import-plan';
import type { ImportPreviewRow } from '@/lib/masters/customer-import-preview';
import type { RawImportRow } from '@/lib/masters/customer-import-reading';

/**
 * The planner (STORY-14.02 AC-5, AC-6, AC-7, AC-8; sizing r7 3.4, 3.10): matching of the file's rows against every stored customer, deleted ones included, and for each row add, update, no change, restore or
 * problem, with the diff, the clears, the phone removals and the totals. Pure: it reads and writes nothing. Every name, Code and number is invented.
 */

const EMPTY: ImportCell = { kind: 'empty' };

function file(excelRow: number, cells: Partial<Record<ImportDataKey, string | ImportCell>>): RawImportRow {
  const filled = Object.fromEntries(IMPORT_DATA_KEYS.map((key) => [key, EMPTY])) as Record<ImportDataKey, ImportCell>;
  for (const [key, cell] of Object.entries(cells)) {
    if (cell === undefined) continue;
    filled[key as ImportDataKey] = typeof cell === 'string' ? { kind: 'text', text: cell } : cell;
  }
  return { excelRow, cells: filled };
}

function stored(id: string, shortName: string, name: string, more: Partial<StoredCustomer> = {}): StoredCustomer {
  return {
    id,
    shortName,
    name,
    customerType: null,
    address: null,
    state: null,
    pincode: null,
    country: null,
    email: null,
    gstin: null,
    phones: [],
    deleted: false,
    ratesDiffer: 0,
    ...more,
  };
}

const PUMP = stored('p', 'EXPUMP', 'Example Pumps Pvt Ltd', { customerType: 'Primary', state: 'Example State', pincode: '123456', phones: ['00000 00001', '00000 00002'] });
const VALVE = stored('v', 'EXVALVE', 'Example Valves Ltd', { email: 'sales@example.invalid', phones: ['00000 00021', '00000 00022'], gstin: '00AAAAA0000A1Z0' });
const OLD = stored('o', 'EXOLD', 'Example Olds Ltd', { deleted: true, ratesDiffer: 2, email: 'info@example.invalid' });
const OTHER = stored('t', 'EXOTHER', 'Example Others Ltd');

const kinds = (rows: ReadonlyArray<ImportPreviewRow>) => rows.map((row) => row.kind);

describe('matching (AC-5)', () => {
  it('a new Code is an add, a known active Code is an update or no change, and the rows keep the order of the file', () => {
    const { rows, totals } = planImport(
      [file(2, { shortName: 'EXNEW', name: 'Example News Ltd', mobile: '00000 00031' }), file(3, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' }), file(4, { shortName: 'EXVALVE', name: VALVE.name, email: VALVE.email ?? '', mobile: '00000 00021', gstin: '00AAAAA0000A1Z0' })],
      [PUMP, VALVE, OTHER],
    );
    expect(kinds(rows)).toEqual(['add', 'noChange', 'update']);
    expect(rows.map((row) => row.excelRow)).toEqual([2, 3, 4]);
    expect(rows[0]).toMatchObject({ kind: 'add', shortName: 'EXNEW', name: 'Example News Ltd', phones: ['00000 00031'], fields: { customerType: null, email: null } });
    expect(totals).toMatchObject({ rowsRead: 3, toAdd: 1, toUpdate: 1, toRestore: 0, noChange: 1, problemRows: 0 });
  });

  it('a customer that is not in the file is not in the preview and is never changed', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name })], [PUMP, OTHER]);
    expect(JSON.stringify(rows)).not.toContain('EXOTHER');
  });

  it('matches the Code ignoring surrounding spaces and capitals, and a Code that differs only in capitals is an update that takes the file\'s spelling (DL-741)', () => {
    const { rows, totals } = planImport([file(2, { shortName: 'exvalve', name: VALVE.name, email: VALVE.email ?? '', mobile: '00000 00021, 00000 00022', gstin: VALVE.gstin ?? '' })], [VALVE]);
    expect(rows[0]).toMatchObject({ kind: 'update', shortName: 'exvalve', spellingChange: { from: 'EXVALVE', to: 'exvalve' }, changes: [], clearedFields: 0 });
    expect(totals).toMatchObject({ toUpdate: 1, noChange: 0, spellingChanges: 1 });
  });

  it('two rows whose Codes differ only in capitals are both P05, and the import never picks one', () => {
    const { rows, totals } = planImport([file(19, { shortName: 'exnut', name: 'Example Nuts Co' }), file(20, { shortName: 'EXNUT', name: 'Example Nuts Ltd' }), file(21, { shortName: 'EXBOLT', name: 'Example Bolts Co' })], []);
    expect(rows[0]).toMatchObject({ kind: 'problem', excelRow: 19, shortName: 'exnut', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 20, otherCode: 'EXNUT' }] });
    expect(rows[1]).toMatchObject({ kind: 'problem', excelRow: 20, reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 19, otherCode: 'exnut' }] });
    expect(rows[2]).toMatchObject({ kind: 'add' });
    expect(totals).toMatchObject({ problemRows: 2, toAdd: 1 });
  });

  it('the same Code twice, spelled alike, is P05 on both rows too', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name }), file(3, { shortName: 'EXPUMP', name: PUMP.name })], [PUMP]);
    expect(rows.map((row) => row.kind)).toEqual(['problem', 'problem']);
  });
});

describe('the diff of an update (AC-5, AC-6)', () => {
  it('lists only the fields that change, with the stored value and the file\'s, in stored form (the GSTIN in capital letters)', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'General-Customer', state: 'Example State', pincode: '12345', mobile: '00000 00001, 00000 00002', gstin: '00bbbbb1111b1z1' })], [PUMP]);
    expect(rows[0]).toMatchObject({
      kind: 'update',
      spellingChange: null,
      changes: [
        { field: 'customerType', before: 'Primary', after: 'General-Customer', cleared: false },
        { field: 'pincode', before: '123456', after: '12345', cleared: false },
        { field: 'gstin', before: null, after: '00BBBBB1111B1Z1', cleared: false },
      ],
      clearedFields: 0,
      phones: { changed: false },
    });
    // A GSTIN that differs from the stored one only in capitals is no change.
    const same = planImport([file(2, { shortName: 'EXVALVE', name: VALVE.name, email: VALVE.email ?? '', mobile: '00000 00021, 00000 00022', gstin: '00aaaaa0000a1z0' })], [VALVE]);
    expect(kinds(same.rows)).toEqual(['noChange']);
  });

  it('a Name that differs is a change of the Name, compared in its canonical form', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: 'Example  Pumps   Limited', customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update', changes: [{ field: 'name', before: 'Example Pumps Pvt Ltd', after: 'Example Pumps Limited', cleared: false }] });
  });

  it('an empty cell clears a stored field, and the row counts it (AC-6)', () => {
    const { rows, totals } = planImport([file(7, { shortName: 'EXVALVE', name: VALVE.name, gstin: '00AAAAA0000A1Z0', mobile: '00000 00021, 00000 00022' })], [VALVE]);
    expect(rows[0]).toMatchObject({ kind: 'update', changes: [{ field: 'email', before: 'sales@example.invalid', after: null, cleared: true }], clearedFields: 1 });
    expect(totals).toMatchObject({ clearedFields: 1, customersWithClearedFields: 1, removedNumbers: 0 });
  });

  it('an empty Mobile cell removes every stored number, and says so (AC-6)', () => {
    const { rows, totals } = planImport([file(7, { shortName: 'EXVALVE', name: VALVE.name, email: VALVE.email ?? '', gstin: '00AAAAA0000A1Z0' })], [VALVE]);
    expect(rows[0]).toMatchObject({
      kind: 'update',
      phones: {
        changed: true,
        allRemoved: true,
        removedCount: 2,
        entries: [
          { number: '00000 00021', status: 'removed' },
          { number: '00000 00022', status: 'removed' },
        ],
      },
    });
    expect(totals).toMatchObject({ removedNumbers: 2, customersWithRemovedNumbers: 1, clearedFields: 0 });
  });

  it('a stored number that the cell lacks is removed even when another number takes its place', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00003' })], [PUMP]);
    expect(rows[0]).toMatchObject({
      kind: 'update',
      phones: {
        changed: true,
        allRemoved: false,
        removedCount: 1,
        entries: [
          { number: '00000 00001', status: 'kept' },
          { number: '00000 00003', status: 'new' },
          { number: '00000 00002', status: 'removed' },
        ],
      },
    });
  });

  it('a number is compared by its exact text, so the same digits written another way are another number', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '0000000001, 00000 00002' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update', phones: { removedCount: 1 } });
  });

  it('the same numbers in another order are a change of the list and remove nothing', () => {
    const { rows, totals } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00002, 00000 00001' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update', phones: { changed: true, removedCount: 0, allRemoved: false } });
    expect(totals.removedNumbers).toBe(0);
  });

  it('carries the portal\'s list in the order the portal holds it, so a change of order can be shown (ux-spec 0.57 part 8)', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00002, 00000 00001' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update', phones: { changed: true, stored: ['00000 00001', '00000 00002'], entries: [{ number: '00000 00002', status: 'kept' }, { number: '00000 00001', status: 'kept' }] } });
    // An unchanged list carries nothing.
    const same = planImport([file(2, { shortName: 'EXOLD', name: OLD.name, email: 'info@example.invalid' })], [{ ...OLD, phones: [] }]);
    expect(same.rows[0]).toMatchObject({ kind: 'restore', phones: { changed: false, stored: [] } });
  });

  it('adding a number only is a change that removes nothing', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002, 00000 00003' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update', phones: { changed: true, removedCount: 0, entries: [{ status: 'kept' }, { status: 'kept' }, { number: '00000 00003', status: 'new' }] } });
  });

  it('a field is never cleared for Code or Name, and a row of which only a phone number differs is an update', () => {
    const { rows } = planImport([file(2, { shortName: 'EXOTHER', name: OTHER.name, mobile: '00000 00041' })], [OTHER]);
    expect(rows[0]).toMatchObject({ kind: 'update', changes: [], phones: { changed: true, removedCount: 0 } });
  });
});

describe('the "to restore" group (AC-7)', () => {
  it('a Code that belongs to a deleted customer is a restore, with the stored Name, the rates that differ and the diff against what was stored', () => {
    const { rows, totals } = planImport([file(12, { shortName: 'EXOLD', name: OLD.name, address: 'Unit 9, Example Park' })], [OLD]);
    expect(rows[0]).toMatchObject({
      kind: 'restore',
      shortName: 'EXOLD',
      name: 'Example Olds Ltd',
      storedName: 'Example Olds Ltd',
      ratesDiffer: 2,
      changes: [
        { field: 'address', before: null, after: 'Unit 9, Example Park', cleared: false },
        { field: 'email', before: 'info@example.invalid', after: null, cleared: true },
      ],
      clearedFields: 1,
    });
    expect(totals).toMatchObject({ toRestore: 1, toAdd: 0, toUpdate: 0, clearedFields: 1, customersWithClearedFields: 1 });
  });

  it('a restore row with no field change is still listed', () => {
    const { rows } = planImport([file(12, { shortName: 'EXOLD', name: OLD.name, email: 'info@example.invalid' })], [OLD]);
    expect(rows[0]).toMatchObject({ kind: 'restore', changes: [], clearedFields: 0, spellingChange: null });
  });

  it('a Code spelling change is shown inside the restore group the same way', () => {
    const { rows, totals } = planImport([file(13, { shortName: 'ExOld', name: OLD.name, email: 'info@example.invalid' })], [OLD]);
    expect(rows[0]).toMatchObject({ kind: 'restore', spellingChange: { from: 'EXOLD', to: 'ExOld' } });
    expect(totals.spellingChanges).toBe(1);
  });

  it('removed numbers of a restore row count in the totals, as for an update', () => {
    const { totals } = planImport([file(2, { shortName: 'EXOLD', name: OLD.name, email: 'info@example.invalid' })], [{ ...OLD, phones: ['00000 00051', '00000 00052'] }]);
    expect(totals).toMatchObject({ toRestore: 1, removedNumbers: 2, customersWithRemovedNumbers: 1 });
  });
});

describe('P06: a name that is already in use (AC-7, AC-8)', () => {
  it('names the customer that holds it, active or deleted, and ignores capitals and the spacing of the name', () => {
    const { rows } = planImport(
      [file(17, { shortName: 'EXNEW', name: 'EXAMPLE  PUMPS pvt ltd' }), file(18, { shortName: 'EXNEW2', name: OLD.name.toUpperCase() })],
      [PUMP, OLD],
    );
    expect(rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP' }] });
    expect(rows[1]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXOLD', holderDeleted: true }] });
  });

  it('a customer is not its own other: a row that keeps its name, in other capitals, is no clash', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name.toUpperCase(), customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' })], [PUMP]);
    expect(rows[0]).toMatchObject({ kind: 'update' });
  });

  it('a deleted customer whose Name another customer uses is not brought back: P06 on the restore row', () => {
    const { rows, totals } = planImport([file(9, { shortName: 'EXOLD', name: PUMP.name })], [PUMP, OLD]);
    expect(rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXPUMP', restoring: true }] });
    expect(totals).toMatchObject({ toRestore: 0, problemRows: 1 });
  });

  it('two rows of the file with different Codes and one Name each name the other row', () => {
    const { rows } = planImport([file(5, { shortName: 'EXOTHER2', name: 'Example Dupes Ltd' }), file(8, { shortName: 'EXOTHER3', name: 'example dupes ltd' })], []);
    expect(rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', column: 'Customer Name', otherRow: 8, otherCode: 'EXOTHER3' }] });
    expect(rows[1]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', column: 'Customer Name', otherRow: 5, otherCode: 'EXOTHER2' }] });
  });

  it('a name swap inside one file is P06 for the row that takes the other\'s current name (the portal as it is)', () => {
    const { rows } = planImport(
      [file(2, { shortName: 'EXPUMP', name: VALVE.name }), file(3, { shortName: 'EXVALVE', name: 'Example Valves Renamed Ltd', email: VALVE.email ?? '', gstin: '00AAAAA0000A1Z0', mobile: '00000 00021, 00000 00022' })],
      [PUMP, VALVE],
    );
    expect(rows[0]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P06', holderCode: 'EXVALVE' }] });
    expect(rows[1]).toMatchObject({ kind: 'update', changes: [{ field: 'name' }] });
  });
});

describe('problem rows (AC-8)', () => {
  it('carry every reason, the Code (null when empty) and the Name, and are in no group', () => {
    const { rows, totals } = planImport([file(16, { name: 'Example Seals Ltd', pincode: { kind: 'unreadable', why: 'fraction' } }), file(17, { shortName: 'EXRELAY', name: 'Example Relays Ltd', email: 'sales@example.invalid;stores@example.invalid' })], []);
    expect(rows[0]).toEqual({
      kind: 'problem',
      excelRow: 16,
      shortName: null,
      name: 'Example Seals Ltd',
      reasons: [
        { code: 'P01', column: 'Customer Code' },
        { code: 'P10', column: 'Pincode', why: 'fraction' },
      ],
    });
    expect(rows[1]).toMatchObject({ kind: 'problem', reasons: [{ code: 'P09', column: 'Email', several: true }], emailCell: 'sales@example.invalid;stores@example.invalid' });
    expect(totals).toMatchObject({ rowsRead: 2, problemRows: 2, toAdd: 0 });
  });

  it('a problem row is never matched, so its Code does not count as present for a customer', () => {
    const { rows } = planImport([file(2, { shortName: 'EXPUMP', name: PUMP.name, pincode: { kind: 'unreadable', why: 'date' } })], [PUMP]);
    expect(kinds(rows)).toEqual(['problem']);
  });
});

describe('warnings (AC-8)', () => {
  it('stay with the row that is imported, count in rowsWithWarnings, and a row with only warnings is not a problem', () => {
    const { rows, totals } = planImport([file(3, { shortName: 'EXFORGE', name: 'Example Forge Works', country: '123456' })], []);
    expect(rows[0]).toMatchObject({ kind: 'add', warnings: [{ code: 'W03', column: 'Country' }] });
    expect(totals).toMatchObject({ rowsWithWarnings: 1, problemRows: 0 });
  });

  it('an update carries its warnings; a row with no change carries none and is not counted', () => {
    const typed = { shortName: 'EXPUMP', name: PUMP.name, state: 'Example State', pincode: '12345', customerType: 'Primary', mobile: '00000 00001, 00000 00002' };
    const update = planImport([file(8, typed)], [PUMP]);
    expect(update.rows[0]).toMatchObject({ kind: 'update', warnings: [{ code: 'W02', column: 'Pincode' }] });
    const same = planImport([file(8, typed)], [{ ...PUMP, pincode: '12345' }]);
    expect(same.rows[0]).toMatchObject({ kind: 'noChange', warnings: [] });
    expect(same.totals.rowsWithWarnings).toBe(0);
  });
});

describe('the totals (AC-6, AC-9)', () => {
  it('count rows, groups, clears, removals and spelling changes for the whole file, so the token can hold them', () => {
    const { totals } = planImport(
      [
        file(2, { shortName: 'EXNEW', name: 'Example News Ltd' }),
        file(3, { shortName: 'EXVALVE', name: VALVE.name, gstin: '00AAAAA0000A1Z0' }),
        file(4, { shortName: 'EXOLD', name: OLD.name }),
        file(5, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' }),
        file(6, { name: 'No code' }),
      ],
      [PUMP, VALVE, OLD],
    );
    expect(totals).toEqual({
      rowsRead: 5,
      toAdd: 1,
      toUpdate: 1,
      toRestore: 1,
      noChange: 1,
      problemRows: 1,
      rowsWithWarnings: 0,
      clearedFields: 2,
      customersWithClearedFields: 2,
      removedNumbers: 2,
      customersWithRemovedNumbers: 1,
      spellingChanges: 0,
    });
  });

  it('the same file twice previews as all no change (AC-10)', () => {
    const rows = [
      file(2, { shortName: 'EXPUMP', name: PUMP.name, customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' }),
      file(3, { shortName: 'EXVALVE', name: VALVE.name, email: VALVE.email ?? '', mobile: '00000 00021, 00000 00022', gstin: '00AAAAA0000A1Z0' }),
    ];
    const { totals } = planImport(rows, [PUMP, VALVE]);
    expect(totals).toMatchObject({ rowsRead: 2, toAdd: 0, toUpdate: 0, toRestore: 0, noChange: 2, problemRows: 0, clearedFields: 0, removedNumbers: 0 });
  });
});

describe('what a row of the answer never holds (NFR-002, NFR-041)', () => {
  it('has no rate and no stored customer ID', () => {
    const { rows } = planImport([file(2, { shortName: 'EXOLD', name: OLD.name }), file(3, { shortName: 'EXPUMP', name: PUMP.name })], [OLD, PUMP]);
    const said = JSON.stringify(rows);
    expect(said).not.toContain('"id"');
    expect(said).not.toMatch(/"rates?"/);
    expect(said).not.toContain('"o"');
    expect(said).not.toContain('"p"');
  });
});
