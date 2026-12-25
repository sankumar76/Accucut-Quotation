import { describe, expect, it } from 'vitest';

import { changedRowTotal } from '@/lib/config/revert-audit';
import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot, type SnapshotMaterial } from '@/lib/config/master-snapshot';
import { planMasterRevert } from '@/lib/config/revert-plan';
import { parseConfigDocument } from '@/lib/fields/schema';
import { createAuditService } from '@/server/services/audit-service';
import { revertMasterEntries } from '@/server/services/revert-audit-entries';
import { customerRateChanges, revertRowChanges, type RevertCustomerLabel } from '@/server/services/revert-row-changes';

import { defined } from '../../support/defined';
import { createFakeAuditWorld } from '../../support/fake-audit';
import { SEED_PROCESS_ITEMS, seedConfig } from '../../support/seed-config';

/**
 * AQP-682 (CLS-01; AC-F2, AC-F3, AC-F5, AC-F6): the master records a revert changes, from today's snapshot and the target's, with no database. One row per **record**, so a customer with two changed rates is one row and
 * the pair of exchange rates is one row, while the notice's counts (`changedRowTotal`) count cells and currencies. Every name and figure is invented.
 */

const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const CONTEXT = { actorId: id(1), actorLabel: 'Invented Admin', requestId: 'req-0a0b0c0d' } as const;

const ITEMS = SEED_PROCESS_ITEMS.map((item) => ({ id: item.id, name: item.name, unit: 'per piece', defaultValue: '1.0000' }));
const A = defined(ITEMS[0]);
const B = defined(ITEMS[1]);
const CUSTOMER_ONE = id(501);
const CUSTOMER_TWO = id(502);
/** Every item has a rate for a customer, as it does in the database; `overrides` sets some of them. */
const cells = (overrides: Readonly<Record<string, string>> = {}): Record<string, string> => ({ ...Object.fromEntries(ITEMS.map((item) => [item.id, '1.0000'])), ...overrides });
/** The items with the first one's values changed. */
const itemsWithA = (change: Partial<typeof A>) => ITEMS.map((item) => (item.id === A.id ? { ...item, ...change } : item));
const LABELS: ReadonlyMap<string, RevertCustomerLabel> = new Map([
  [CUSTOMER_ONE, { name: 'Invented Customer One', shortName: 'INVONE' }],
  [CUSTOMER_TWO, { name: 'Invented Customer Two', shortName: 'INVTWO' }],
]);

function material(n: number, overrides: Partial<SnapshotMaterial> = {}): SnapshotMaterial {
  return { id: id(1000 + n), materialInDrawing: `Invented Alloy ${String(n)}`, materialConsidered: `Invented Grade ${String(n)}`, pricePerKg: '1.0000', specificGravity: '2.0000', scrapRate: '3.0000', deletedAt: null, ...overrides };
}

function masters(overrides: Partial<MasterSnapshot> = {}): MasterSnapshot {
  return {
    formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION,
    processItems: ITEMS,
    customerRates: [
      { customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '1.0000', [B.id]: '2.0000' }) },
      { customerId: CUSTOMER_TWO, rates: cells({ [A.id]: '1.5000', [B.id]: '2.0000' }) },
    ],
    materials: [material(1), material(2)],
    treatments: [
      { id: id(2001), name: 'Invented Treatment A' },
      { id: id(2002), name: 'Invented Treatment B' },
    ],
    exchangeRates: [
      { currency: 'EUR', inrValue: '90.0000' },
      { currency: 'USD', inrValue: '80.0000' },
    ],
    ...overrides,
  };
}

/** The rows of the revert from `current` to `target`, the way the service builds them. */
function rows(current: MasterSnapshot, target: MasterSnapshot, labels: ReadonlyMap<string, RevertCustomerLabel> = LABELS, customerIds: ReadonlyArray<string> = [CUSTOMER_ONE, CUSTOMER_TWO]) {
  return revertRowChanges(current, target, customerRateChanges(current, target, customerIds), labels);
}

/** The counts the notice shows, from the plan itself (the same function the preview and the revert run). */
function countsOf(current: MasterSnapshot, target: MasterSnapshot, customerIds: ReadonlyArray<string> = [CUSTOMER_ONE, CUSTOMER_TWO]) {
  const configuration = { id: 'cfg-3', number: 3, snapshot: structuredClone(seedConfig), document: parseConfigDocument(structuredClone(seedConfig)) };
  const plan = planMasterRevert({
    current: { id: 'cfg-3', number: 3, snapshot: structuredClone(seedConfig) },
    target: configuration,
    currentMasters: current,
    targetMasters: target,
    rates: ITEMS.map(({ id: itemId, name }) => ({ id: itemId, name })),
    openEstimatesByMaterial: new Map(),
    heldNames: { materials: [], treatments: [] },
    customerIds,
  });
  if (plan.outcome !== 'ready') throw new Error(`Expected a ready plan, got ${plan.outcome}.`);
  return defined(plan.masters);
}

const kindsOf = (changes: ReturnType<typeof rows>) => changes.map((row) => `${row.masterType}:${row.kind}`);

describe('AC-F2: one row per record, while the counts are the notice\'s cells and currencies', () => {
  it('a customer with two changed rates and both exchange rates changed are two rows, and the counts say four', () => {
    const current = masters();
    const target = masters({
      customerRates: [
        { customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '1.5000', [B.id]: '2.5000' }) },
        { customerId: CUSTOMER_TWO, rates: cells({ [A.id]: '1.5000', [B.id]: '2.0000' }) },
      ],
      exchangeRates: [
        { currency: 'EUR', inrValue: '91.0000' },
        { currency: 'USD', inrValue: '81.0000' },
      ],
    });
    const changes = rows(current, target);
    expect(kindsOf(changes)).toEqual(['customer:changed', 'exchange_rate:changed']);
    expect(changedRowTotal({ ...countsOf(current, target) })).toBe(4);
  });

  it('counts records over every master: the items, materials and treatments touched, plus the customers with a changed value, plus one for the pair', () => {
    const current = masters();
    const target = masters({
      processItems: itemsWithA({ defaultValue: '4.0000' }),
      customerRates: [
        { customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '1.5000', [B.id]: '2.5000' }) },
        { customerId: CUSTOMER_TWO, rates: cells({ [A.id]: '1.5000', [B.id]: '2.0000' }) },
      ],
      materials: [material(1, { pricePerKg: '9.0000' }), material(3)],
      treatments: [{ id: id(2001), name: 'Invented Treatment A' }],
      exchangeRates: [
        { currency: 'EUR', inrValue: '91.0000' },
        { currency: 'USD', inrValue: '81.0000' },
      ],
    });
    const changes = rows(current, target);
    // 1 item + 1 customer + (1 changed, 1 added, 1 removed) materials + 1 treatment removed + 1 pair.
    expect(changes).toHaveLength(1 + 1 + 3 + 1 + 1);
    expect(changedRowTotal(countsOf(current, target))).toBe(1 + 2 + 3 + 1 + 2);
  });
});

describe('AC-F3: with no customer or exchange-rate change the entries equal the records changed, and the counts agree', () => {
  it('items, materials and treatments: one row each, and the same number as the counts', () => {
    const current = masters();
    const target = masters({
      processItems: itemsWithA({ name: 'Invented renamed item' }),
      materials: [material(1, { scrapRate: '5.0000' }), material(2), material(3)],
      treatments: [{ id: id(2001), name: 'Invented Treatment A' }, { id: id(2002), name: 'Invented Treatment B' }, { id: id(2003), name: 'Invented Treatment C' }],
    });
    const changes = rows(current, target);
    expect(kindsOf(changes)).toEqual(['process_item:changed', 'material:changed', 'material:added', 'treatment:added']);
    expect(changes).toHaveLength(changedRowTotal(countsOf(current, target)));
  });
});

describe('AC-F5: what each kind of row holds', () => {
  it('a changed item has before and after, labelled by its name now', () => {
    const changes = rows(masters(), masters({ processItems: itemsWithA({ name: 'Invented renamed item', defaultValue: '2.0000' }) }));
    expect(changes).toEqual([
      {
        masterType: 'process_item',
        kind: 'changed',
        id: A.id,
        label: 'Invented renamed item',
        before: { name: A.name, unit: 'per piece', defaultValue: '1.0000' },
        after: { name: 'Invented renamed item', unit: 'per piece', defaultValue: '2.0000' },
      },
    ]);
  });

  it('a material that is not live in the target is removed, and one the target holds live that today lacks is added (a restored one is created again)', () => {
    const changes = rows(masters(), masters({ materials: [material(1), material(2, { deletedAt: '2026-12-01T10:00:00.000000Z' }), material(3)] }));
    expect(changes.map((row) => [row.kind, row.id])).toEqual([
      ['added', id(1003)],
      ['removed', id(1002)],
    ]);
  });

  it('a customer\'s row lists only the rates that changed, with the customer\'s name and Code, on both sides', () => {
    const target = masters({ customerRates: [{ customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '1.5000', [B.id]: '2.0000' }) }, defined(masters().customerRates[1])] });
    const [row] = rows(masters(), target);
    expect(row).toMatchObject({ masterType: 'customer', kind: 'changed', id: CUSTOMER_ONE, label: 'Invented Customer One' });
    expect(row?.before).toEqual({ name: 'Invented Customer One', shortName: 'INVONE', contact: [], details: [], rates: [{ processItemId: A.id, name: A.name, unit: 'per piece', value: '1.0000' }] });
    expect(row?.after).toEqual({ name: 'Invented Customer One', shortName: 'INVONE', contact: [], details: [], rates: [{ processItemId: A.id, name: A.name, unit: 'per piece', value: '1.5000' }] });
  });

  it('a cell of an item the target does not hold goes with it: the customer changes, and the rate is on the before side only', () => {
    const current = masters();
    const withoutB = (rates: Record<string, string>) => Object.fromEntries(Object.entries(rates).filter(([itemId]) => itemId !== B.id));
    const target = masters({ processItems: ITEMS.filter((item) => item.id !== B.id), customerRates: current.customerRates.map((entry) => ({ ...entry, rates: withoutB(entry.rates) })) });
    const changes = rows(current, target);
    expect(kindsOf(changes)).toEqual(['process_item:removed', 'customer:changed', 'customer:changed']);
    const customer = defined(changes[1]);
    expect(customer.before).toMatchObject({ rates: [{ processItemId: B.id, value: '2.0000' }] });
    expect(customer.after).toMatchObject({ rates: [] });
  });

  it('a customer the target does not hold keeps its values and gets the restored default for an item that comes back', () => {
    const extra = { id: id(3), name: 'Invented Process C', unit: 'percent', defaultValue: '3.0000' };
    const current = masters({ customerRates: [{ customerId: CUSTOMER_TWO, rates: cells({ [A.id]: '1.5000', [B.id]: '2.0000' }) }] });
    const target = masters({ processItems: [...ITEMS, extra], customerRates: [] });
    const changes = rows(current, target, LABELS, [CUSTOMER_TWO]);
    const customer = changes.find((row) => row.masterType === 'customer');
    expect(customer?.after).toMatchObject({ rates: [{ processItemId: extra.id, name: extra.name, unit: 'percent', value: '3.0000' }] });
    expect(customer?.before).toMatchObject({ rates: [] });
    expect(changedRowTotal(countsOf(current, target, [CUSTOMER_TWO]))).toBe(2);
    expect(changes).toHaveLength(2);
  });

  it('the pair of exchange rates is one row with both rates on both sides, and a currency the target lacks keeps its value', () => {
    const changes = rows(masters(), masters({ exchangeRates: [{ currency: 'USD', inrValue: '81.0000' }] }));
    expect(changes).toEqual([
      {
        masterType: 'exchange_rate',
        kind: 'changed',
        id: '00000000-0000-4000-8000-000600000001',
        label: 'Exchange rates',
        before: { usd: '80.0000', eur: '90.0000' },
        after: { usd: '81.0000', eur: '90.0000' },
      },
    ]);
  });
});

describe('AQP-685 (QLT-03): a customer row with no rate row at all gets a row of its own, and the rows agree with the counts', () => {
  const NEW_CUSTOMER = id(900);
  const NEW_LABELS: ReadonlyMap<string, RevertCustomerLabel> = new Map([...LABELS, [NEW_CUSTOMER, { name: 'Invented Customer Made Empty', shortName: 'INVEMPTY' }]]);

  it('lists the customer with no cell today, with every restored item at its default on the after side and none before, and the counts say the same number of cells', () => {
    const current = masters({ processItems: [], customerRates: [], materials: [], treatments: [] });
    const target = masters({ customerRates: [], materials: [], treatments: [] });
    const ids = [NEW_CUSTOMER];
    const changes = rows(current, target, NEW_LABELS, ids);
    const customer = defined(changes.find((row) => row.masterType === 'customer'));
    expect(customer).toMatchObject({ kind: 'changed', id: NEW_CUSTOMER, label: 'Invented Customer Made Empty' });
    expect(customer.before).toMatchObject({ rates: [] });
    const after = (customer.after as { rates: Array<{ processItemId: string; value: string }> }).rates;
    expect(after.map((rate) => rate.processItemId).sort()).toEqual(ITEMS.map((item) => item.id).sort());
    expect(after.every((rate) => rate.value === '1.0000')).toBe(true);
    expect(countsOf(current, target, ids).customerRates.added).toBe(after.length);
  });

  it('without that customer in the list there is no row for it (the list is what the service reads from the table)', () => {
    const current = masters({ processItems: [], customerRates: [], materials: [], treatments: [] });
    const target = masters({ customerRates: [], materials: [], treatments: [] });
    expect(rows(current, target, NEW_LABELS, []).filter((row) => row.masterType === 'customer')).toEqual([]);
  });
});

describe('AC-F6: nothing changes, no row', () => {
  it('equal masters give no row at all', () => {
    expect(rows(masters(), masters())).toEqual([]);
  });

  it('a customer that is no row in the table is not a record changed', () => {
    const target = masters({ customerRates: [{ customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '9.0000', [B.id]: '2.0000' }) }, defined(masters().customerRates[1])] });
    expect(rows(masters(), target, new Map())).toEqual([]);
  });
});

describe('AC-F5 and AC-F4: the entries pass the writer\'s checks, one batch, and hold no formula', () => {
  it('every row of a mixed revert is accepted by the real audit writer, in one batch', async () => {
    const target = masters({
      processItems: itemsWithA({ defaultValue: '4.0000' }),
      customerRates: [{ customerId: CUSTOMER_ONE, rates: cells({ [A.id]: '1.5000', [B.id]: '2.5000' }) }, defined(masters().customerRates[1])],
      materials: [material(1, { pricePerKg: '9.0000' }), material(3)],
      treatments: [{ id: id(2001), name: 'Invented Treatment A' }],
      exchangeRates: [{ currency: 'USD', inrValue: '81.0000' }],
    });
    const entries = revertMasterEntries(CONTEXT, rows(masters(), target));
    const world = createFakeAuditWorld();
    await world.transactions.run((tx) => createAuditService({ audit: world.audit }).recordMany(tx, entries));
    expect(world.audit.committed).toHaveLength(entries.length);
    expect(world.audit.calls.batches).toEqual([entries.length]);
    expect(JSON.stringify(entries)).not.toMatch(/formula/i);
  });
});
