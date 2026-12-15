import { describe, expect, it } from 'vitest';

import type { ImportCell } from '@/lib/masters/customer-import-cells';
import { IMPORT_DATA_KEYS, type ImportDataKey } from '@/lib/masters/customer-import-headings';
import { planImport, type StoredCustomer } from '@/lib/masters/customer-import-plan';
import { CUSTOMER_IMPORT_PREVIEW_VERSION } from '@/lib/masters/customer-import-preview';
import type { RawImportRow } from '@/lib/masters/customer-import-reading';
import { intentsOf, kindsOfIntents } from '@/lib/masters/customer-import-token';

import { expectDigestFor } from '../support/golden-digests';

/**
 * The golden plan test (ADR-023 decision 12.2.2; AQP-583). The confirm (14.03) binds every row it writes to the action the preview showed, and it relies on the **same rules** at the preview and at the confirm. A
 * release can land inside the 30 minutes a preview lives, so any change to the reader's or the planner's rules that can change a row's action or diff must also bump `CUSTOMER_IMPORT_PREVIEW_VERSION`: a token of
 * the old version is then refused as `Preview expired` and no row is written under rules the Admin did not see.
 *
 * This test plans one fixed invented file against one fixed invented set of stored customers and compares the plan with the expectation below **and** with the digest recorded for the current version
 * (SQR-583-67). A rule change makes it fail, and the only way to make it pass is a **new** digest under a raised `CUSTOMER_IMPORT_PREVIEW_VERSION` (in `customer-import-limits.ts`), added in the same commit: the old
 * digests stay, so editing the expectation alone leaves the test red. The reader's rules are pinned the same way in `customer-import-golden-reader.test.ts`. Every name, Code and number is invented.
 */

/**
 * The digest of the plan (`totals` and `rows`) under each version of the preview, first to current, append-only (`tests/support/golden-digests.ts`). A rule change that alters the plan needs a **new** key, which
 * is `CUSTOMER_IMPORT_PREVIEW_VERSION` raised by one; the old keys stay, so the test fails if the version was not raised, and fails if a past entry was edited away.
 */
const FIRST_GOLDEN_VERSION = 2;
const PLAN_DIGESTS: Readonly<Record<number, string>> = {
  2: 'b85416d1f0ecf807394805456e424457c3d5fcae7a6fb1b1ce23c79ef2f2000e',
};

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
  return { id, shortName, name, customerType: null, address: null, state: null, pincode: null, country: null, email: null, gstin: null, phones: [], deleted: false, ratesDiffer: 0, ...more };
}

/** The portal as it is stored: two customers the file changes or leaves alone, a deleted one it brings back, one it matches by another spelling of its Code, and one that holds a Name another row wants. */
const CUSTOMERS: ReadonlyArray<StoredCustomer> = [
  stored('p', 'EXPUMP', 'Example Pumps Ltd', { customerType: 'Primary', state: 'Example State', pincode: '123456', phones: ['00000 00001', '00000 00002'] }),
  stored('v', 'EXVALVE', 'Example Valves Ltd', { email: 'sales@example.invalid', phones: ['00000 00021', '00000 00022'], gstin: '00AAAAA0000A1Z0' }),
  stored('o', 'EXOLD', 'Example Olds Ltd', { deleted: true, ratesDiffer: 2, email: 'info@example.invalid' }),
  stored('g', 'EXGEAR', 'Example Gears Ltd', { address: '2 Example Road', phones: ['00000 00003'] }),
  stored('t', 'EXOTHER', 'Example Others Ltd'),
];

/** The file, one row of each action and each kind of problem: add with two warnings, no change, an update that clears a field and removes a number, a spelling-only update, a restore, P05 (twice), P06, P01 and P09. */
const FILE: ReadonlyArray<RawImportRow> = [
  file(2, { shortName: 'EXNEW', name: 'Example News Ltd', pincode: '6543', country: '91', gstin: '00BBBBB0000B1Z0', mobile: '00000 00031' }),
  file(3, { shortName: 'EXPUMP', name: 'Example Pumps Ltd', customerType: 'Primary', state: 'Example State', pincode: '123456', mobile: '00000 00001, 00000 00002' }),
  file(4, { shortName: 'EXVALVE', name: 'Example Valves Ltd', gstin: '00AAAAA0000A1Z0', mobile: '00000 00021' }),
  file(5, { shortName: 'exgear', name: 'Example Gears Ltd', address: '2 Example Road', mobile: '00000 00003' }),
  file(6, { shortName: 'EXOLD', name: 'Example Olds Ltd', email: 'info@example.invalid' }),
  file(7, { shortName: 'EXTWIN', name: 'Example Twins One' }),
  file(8, { shortName: 'extwin', name: 'Example Twins Two' }),
  file(9, { shortName: 'EXHELD', name: 'Example Others Ltd' }),
  file(10, { name: 'Example Nameless Code Ltd' }),
  file(11, { shortName: 'EXMAIL', name: 'Example Mails Ltd', email: 'a@example.invalid;b@example.invalid' }),
];

/** What the rules of version 2 make of the file above. Written out in full on purpose: it is the contract the confirm relies on. */
const EXPECTED_INTENTS = 'anuurppppp';
const EXPECTED_TOTALS = { rowsRead: 10, toAdd: 1, toUpdate: 2, toRestore: 1, noChange: 1, problemRows: 5, rowsWithWarnings: 1, clearedFields: 1, customersWithClearedFields: 1, removedNumbers: 1, customersWithRemovedNumbers: 1, spellingChanges: 1 };
const EXPECTED_ROWS = [
    { kind: 'add', excelRow: 2, shortName: 'EXNEW', name: 'Example News Ltd', warnings: [{ code: 'W02', column: 'Pincode' }, { code: 'W03', column: 'Country' }], fields: { customerType: null, address: null, state: null, pincode: '6543', country: '91', email: null, gstin: '00BBBBB0000B1Z0' }, phones: ['00000 00031'] },
    { kind: 'noChange', excelRow: 3, shortName: 'EXPUMP', name: 'Example Pumps Ltd', warnings: [] },
    { kind: 'update', excelRow: 4, shortName: 'EXVALVE', name: 'Example Valves Ltd', warnings: [], spellingChange: null, changes: [{ field: 'email', before: 'sales@example.invalid', after: null, cleared: true }], phones: { changed: true, stored: ['00000 00021', '00000 00022'], entries: [{ number: '00000 00021', status: 'kept' }, { number: '00000 00022', status: 'removed' }], removedCount: 1, allRemoved: false }, clearedFields: 1 },
    { kind: 'update', excelRow: 5, shortName: 'exgear', name: 'Example Gears Ltd', warnings: [], spellingChange: { from: 'EXGEAR', to: 'exgear' }, changes: [], phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false }, clearedFields: 0 },
    { kind: 'restore', excelRow: 6, shortName: 'EXOLD', name: 'Example Olds Ltd', warnings: [], spellingChange: null, changes: [], phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false }, clearedFields: 0, storedName: 'Example Olds Ltd', ratesDiffer: 2 },
    { kind: 'problem', excelRow: 7, shortName: 'EXTWIN', name: 'Example Twins One', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 8, otherCode: 'extwin' }] },
    { kind: 'problem', excelRow: 8, shortName: 'extwin', name: 'Example Twins Two', reasons: [{ code: 'P05', column: 'Customer Code', otherRow: 7, otherCode: 'EXTWIN' }] },
    { kind: 'problem', excelRow: 9, shortName: 'EXHELD', name: 'Example Others Ltd', reasons: [{ code: 'P06', column: 'Customer Name', holderCode: 'EXOTHER' }] },
    {kind: 'problem', excelRow: 10, shortName: null, name: 'Example Nameless Code Ltd', reasons: [{code: 'P01', column: 'Customer Code'}]},
    {kind: 'problem', excelRow: 11, shortName: 'EXMAIL', name: 'Example Mails Ltd', reasons: [{code: 'P09', column: 'Email', several: true}], emailCell: 'a@example.invalid;b@example.invalid'},
];

describe('the golden plan (ADR-023 12.2.2)', () => {
  it('the plan of the fixed file has the digest recorded for this version, and no past version\'s digest was dropped: a rule change must raise the version (SQR-583-67)', () => {
    const plan = planImport(FILE, CUSTOMERS);
    expectDigestFor(PLAN_DIGESTS, FIRST_GOLDEN_VERSION, CUSTOMER_IMPORT_PREVIEW_VERSION, { totals: plan.totals, rows: plan.rows });
  });

  it('plans the fixed file against the fixed customers exactly as the stored expectation says', () => {
    const plan = planImport(FILE, CUSTOMERS);
    expect(plan.totals).toEqual(EXPECTED_TOTALS);
    expect(plan.rows).toEqual(EXPECTED_ROWS);
  });

  it('the intents of the plan are the letters the token will carry, one per row, in the order of the file', () => {
    const plan = planImport(FILE, CUSTOMERS);
    expect(intentsOf(plan.rows)).toBe(EXPECTED_INTENTS);
    expect(kindsOfIntents(EXPECTED_INTENTS)).toEqual(plan.rows.map((row) => row.kind));
    expect(plan.rows.map((row) => row.excelRow)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});
