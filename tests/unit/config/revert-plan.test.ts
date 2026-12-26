import { describe, expect, it } from 'vitest';

import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot, type SnapshotMaterial } from '@/lib/config/master-snapshot';
import { customersToDefault, planMasterRevert, RevertSnapshotIntegrityError, type PlanMasterRevertInput } from '@/lib/config/revert-plan';
import { REFUSAL_ROWS_LIMIT } from '@/lib/config/revert-plan-types';
import { withFormula } from '@/lib/config/formula-edit';
import { parseConfigDocument } from '@/lib/fields/schema';

import { defined } from '../../support/defined';
import { SEED_PROCESS_ITEMS, seedConfig, seedFieldAt } from '../../support/seed-config';

/**
 * AQP-671 T1 (CR-03 C3-3a): the pure plan of a revert to a checkpoint, with no database. AC-C33a-1 (the order of the outcomes, the three refusal groups), AC-C33a-2 (what a revert restores, as counts), AC-C33a-9 (a
 * configuration only checkpoint), and the counts the preview shows (AC-C33b-3: the preview runs this same function). Every name and figure is invented; no figure is a real rate (ADR-014).
 */

const RATES = SEED_PROCESS_ITEMS.map(({ id, name }) => ({ id, name }));
const CONFIG_CURRENT = { id: 'cfg-9', number: 9, snapshot: structuredClone(seedConfig) };
const CONFIG_SAME = { id: 'cfg-3', number: 3, snapshot: structuredClone(seedConfig), document: parseConfigDocument(structuredClone(seedConfig)) };
const AL = seedFieldAt('AL');
/** A valid configuration that differs from the seed: one formula changed, as an Admin's edit would. */
const CONFIG_OTHER_SNAPSHOT = parseConfigDocument(withFormula(seedConfig, AL.id, `${defined(AL.kind === 'output' ? AL.formula : null)} * 2`));

const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** The Process Master of the seed configuration, because a target that holds master data is checked against its own Process Master (rule vii) and the seed formulas read these. */
const ITEMS = SEED_PROCESS_ITEMS.map((item) => ({ id: item.id, name: item.name, unit: 'unit', defaultValue: '1.0000' }));
const A = defined(ITEMS[0]);
const B = defined(ITEMS[1]);
const EXTRA = { id: id(3), name: 'Invented Process C', unit: 'unit', defaultValue: '3.0000' };
const without = (...drop: string[]) => ITEMS.filter((item) => !drop.includes(item.id));

function material(n: number, overrides: Partial<SnapshotMaterial> = {}): SnapshotMaterial {
  return { id: id(1000 + n), materialInDrawing: `Invented Alloy ${String(n)}`, materialConsidered: null, pricePerKg: '1.0000', specificGravity: '2.0000', scrapRate: '3.0000', deletedAt: null, ...overrides };
}

function masters(overrides: Partial<MasterSnapshot> = {}): MasterSnapshot {
  return {
    formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION,
    processItems: ITEMS,
    customerRates: [
      { customerId: id(501), rates: { [A.id]: '1.0000', [B.id]: '2.0000' } },
      { customerId: id(502), rates: { [A.id]: '1.5000', [B.id]: '2.0000' } },
    ],
    materials: [material(1), material(2)],
    treatments: [
      { id: id(2001), name: 'Invented Treatment A' },
      { id: id(2002), name: 'Invented Treatment B' },
    ],
    exchangeRates: [
      { currency: 'AAA', inrValue: '10.0000' },
      { currency: 'BBB', inrValue: '20.0000' },
    ],
    ...overrides,
  };
}

/** The customers that have a rate row today: what the plan's cases mean by "the customers" unless one says otherwise (`customerIds`). */
const withRows = (snapshot: MasterSnapshot | null): ReadonlyArray<string> => (snapshot === null ? [] : snapshot.customerRates.map((entry) => entry.customerId));

function input(overrides: Partial<PlanMasterRevertInput> = {}): PlanMasterRevertInput {
  const base = {
    current: CONFIG_CURRENT,
    target: CONFIG_SAME,
    currentMasters: masters(),
    targetMasters: masters(),
    rates: RATES,
    openEstimatesByMaterial: new Map(),
    heldNames: { materials: [], treatments: [] },
    ...overrides,
  };
  return { ...base, customerIds: overrides.customerIds ?? withRows(base.currentMasters) };
}

function ready(plan: ReturnType<typeof planMasterRevert>): Extract<ReturnType<typeof planMasterRevert>, { outcome: 'ready' }> {
  if (plan.outcome !== 'ready') throw new Error(`Expected a ready plan, got ${plan.outcome}.`);
  return plan;
}

function refused(plan: ReturnType<typeof planMasterRevert>): Extract<ReturnType<typeof planMasterRevert>, { outcome: 'refused' }> {
  if (plan.outcome !== 'refused') throw new Error(`Expected a refused plan, got ${plan.outcome}.`);
  return plan;
}

describe('AC-C33a-1: the order of the outcomes', () => {
  it('is nothing-to-revert when the configuration and every master equal today\'s', () => {
    expect(planMasterRevert(input())).toEqual({ outcome: 'nothing-to-revert' });
  });

  it('is decided before any refusal: an equal state is never refused', () => {
    // Even with a refusal-shaped input (an open estimate on a material that is not being removed), an equal state is "nothing to revert".
    expect(planMasterRevert(input({ openEstimatesByMaterial: new Map([[id(1001), 4]]), heldNames: { materials: ['Invented Alloy 1'], treatments: [] } }))).toEqual({ outcome: 'nothing-to-revert' });
  });

  it('is ready with a configuration copy when only the configuration differs, and the masters count nothing', () => {
    const plan = ready(planMasterRevert(input({ target: { ...CONFIG_SAME, snapshot: CONFIG_OTHER_SNAPSHOT } })));
    expect(plan.configuration).toEqual({ copiedFrom: 3, newVersion: 10 });
    expect(plan.masters).toEqual({
      processRates: { changed: 0, added: 0, removed: 0 },
      customerRates: { changed: 0, added: 0, removed: 0 },
      materials: { changed: 0, added: 0, removed: 0 },
      treatments: { changed: 0, added: 0, removed: 0 },
      exchangeRates: { changed: 0, added: 0, removed: 0 },
    });
  });

  it('is ready with no configuration copy when only master data differs (the delivery lead\'s own case)', () => {
    const plan = ready(planMasterRevert(input({ currentMasters: masters({ exchangeRates: [{ currency: 'AAA', inrValue: '11.0000' }, { currency: 'BBB', inrValue: '20.0000' }] }) })));
    expect(plan.configuration).toBeNull();
    expect(plan.masters?.exchangeRates).toEqual({ changed: 1, added: 0, removed: 0 });
  });

  it('refusals come before ready, and a refusal is a plan, not an error', () => {
    const plan = refused(planMasterRevert(input({ currentMasters: masters({ materials: [material(1), material(2), material(3)] }), openEstimatesByMaterial: new Map([[id(1003), 2]]) })));
    expect(plan.refusals.materialsInUse).toEqual({ total: 1, rows: [{ name: 'Invented Alloy 3', openEstimates: 2 }] });
  });
});

describe('AC-C33a-2: what a revert changes in each list, as counts', () => {
  it('process items: changed by name, unit or default; added when only the target holds it; removed when only today holds it', () => {
    const target = masters();
    const current = masters({ processItems: [{ ...A, defaultValue: '9.0000' }, { ...B, name: 'Invented Process B renamed' }, ...without(A.id, B.id), EXTRA] });
    expect(ready(planMasterRevert(input({ currentMasters: current, targetMasters: target }))).masters?.processRates).toEqual({ changed: 2, added: 0, removed: 1 });
    expect(ready(planMasterRevert(input({ currentMasters: target, targetMasters: current }))).masters?.processRates).toEqual({ changed: 2, added: 1, removed: 0 });
  });

  it('customer rates: a changed value is changed; an item that goes takes its cells; a customer added later keeps its values and gets a cell for an item that comes back', () => {
    const current = masters({
      processItems: [...without(B.id), EXTRA],
      customerRates: [
        { customerId: id(501), rates: { [A.id]: '7.0000', [EXTRA.id]: '3.0000' } },
        { customerId: id(502), rates: { [A.id]: '1.5000', [EXTRA.id]: '3.0000' } },
        // A customer holds a cell for every item, as it does in the database (the apply gives a default to any cell a customer lacks, which is counted).
        { customerId: id(503), rates: { ...Object.fromEntries(without(B.id).map((item) => [item.id, '1.0000'])), [A.id]: '4.0000', [EXTRA.id]: '3.0000' } },
      ],
    });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: masters() })));
    // 501: item A changed (7 -> 1), the extra item goes, B comes back (added). 502: the extra item goes, B comes back. 503 (added later): keeps its A, the extra item goes, B comes back at the default.
    expect(plan.masters?.customerRates).toEqual({ changed: 1, added: 3, removed: 3 });
    expect([...(plan.changedKeys?.customerRates.get(id(501)) ?? [])].sort()).toEqual([A.id, EXTRA.id].sort());
    expect([...(plan.changedKeys?.customerRates.get(id(503)) ?? [])]).toEqual([EXTRA.id]);
  });

  it('customer rates: a customer the checkpoint holds gets exactly the checkpoint\'s set; a customer only the checkpoint holds is ignored', () => {
    const current = masters({ customerRates: [{ customerId: id(501), rates: { [A.id]: '1.0000', [B.id]: '2.0000' } }] });
    const target = masters({ customerRates: [{ customerId: id(501), rates: { [A.id]: '1.0000' } }, { customerId: id(999), rates: { [A.id]: '5.0000' } }] });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: target })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: 0, removed: 1 });
    expect(plan.changedKeys?.customerRates.has(id(999))).toBe(false);
  });

  it('materials: changed by any value; a deleted one comes back as added; a live one the target does not hold live is removed; a deleted one stays', () => {
    const deleted = '2026-12-01T10:00:00.000000Z';
    const target = masters({ materials: [material(1), material(2, { deletedAt: deleted }), material(3), material(4, { deletedAt: deleted })] });
    const current = masters({
      materials: [
        material(1, { pricePerKg: '9.0000' }),
        material(2),
        material(3, { deletedAt: deleted }),
        material(4, { deletedAt: deleted }),
        material(5),
        material(6, { deletedAt: deleted }),
      ],
    });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: target })));
    // 1 changed; 2 live now, deleted then: soft-deleted (removed); 3 deleted now, live then: undeleted (added); 4 deleted in both with the same time: kept; 5 live, absent then: removed; 6 deleted, absent: kept.
    expect(plan.masters?.materials).toEqual({ changed: 1, added: 1, removed: 2 });
    expect([...(plan.changedKeys?.materials ?? [])]).toEqual([id(1001)]);
    expect([...(plan.changedKeys?.removedMaterials ?? [])].sort()).toEqual([id(1002), id(1005)].sort());
  });

  it('treatments: changed by name, added, removed', () => {
    const current = masters({ treatments: [{ id: id(2001), name: 'Invented Treatment A renamed' }, { id: id(2003), name: 'Invented Treatment C' }] });
    expect(ready(planMasterRevert(input({ currentMasters: current, targetMasters: masters() }))).masters?.treatments).toEqual({ changed: 1, added: 1, removed: 1 });
  });

  it('exchange rates: a different value is changed; a currency the checkpoint does not hold is kept (never unset); added and removed are always 0', () => {
    const current = masters({ exchangeRates: [{ currency: 'AAA', inrValue: '11.0000' }, { currency: 'BBB', inrValue: '20.0000' }, { currency: 'CCC', inrValue: '30.0000' }] });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: masters() })));
    expect(plan.masters?.exchangeRates).toEqual({ changed: 1, added: 0, removed: 0 });
    expect([...(plan.changedKeys?.exchangeRates ?? [])]).toEqual(['AAA']);
    // A currency the target has and today lacks is written (an upsert), and counts as changed.
    const missingNow = masters({ exchangeRates: [{ currency: 'AAA', inrValue: '10.0000' }] });
    expect(ready(planMasterRevert(input({ currentMasters: missingNow, targetMasters: masters() }))).masters?.exchangeRates).toEqual({ changed: 1, added: 0, removed: 0 });
  });

  it('counts the same when the plan is run twice (the preview and the revert give one answer for one base)', () => {
    const current = masters({ exchangeRates: [{ currency: 'AAA', inrValue: '11.0000' }, { currency: 'BBB', inrValue: '21.0000' }] });
    expect(planMasterRevert(input({ currentMasters: current }))).toEqual(planMasterRevert(input({ currentMasters: current })));
  });
});

describe('AC-C33a-1: the three refusals (names and counts only)', () => {
  it('(a) a material the revert removes and an open estimate uses is named with the number of estimates; one nobody uses is not', () => {
    const current = masters({ materials: [material(1), material(2), material(3), material(4)] });
    const plan = refused(planMasterRevert(input({ currentMasters: current, openEstimatesByMaterial: new Map([[id(1003), 3], [id(1004), 0], [id(1001), 8]]) })));
    // Material 1 is in the target, so it is not removed, and its estimates do not matter. 3 is removed and used. 4 is removed and not used.
    expect(plan.refusals.materialsInUse).toEqual({ total: 1, rows: [{ name: 'Invented Alloy 3', openEstimates: 3 }] });
    expect(plan.refusals.nameCollisions.total).toBe(0);
    expect(plan.refusals.fieldsWithoutRate.total).toBe(0);
  });

  it('(a) shows at most ten rows in name order and counts all of them', () => {
    const extra = Array.from({ length: 13 }, (_, index) => material(20 + index));
    const used = new Map(extra.map((row) => [row.id, 1]));
    const plan = refused(planMasterRevert(input({ currentMasters: masters({ materials: [material(1), material(2), ...extra] }), openEstimatesByMaterial: used })));
    expect(plan.refusals.materialsInUse.total).toBe(13);
    expect(plan.refusals.materialsInUse.rows).toHaveLength(REFUSAL_ROWS_LIMIT);
    const names = plan.refusals.materialsInUse.rows.map((row) => row.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('(b) a material name that comes back and is held by a material the target does not hold is a collision, in any letter case', () => {
    const current = masters({ materials: [material(1, { materialInDrawing: 'Invented Old Name' }), material(2), material(7, { materialInDrawing: 'INVENTED ALLOY 1', deletedAt: '2026-12-01T10:00:00.000000Z' })] });
    const plan = refused(planMasterRevert(input({ currentMasters: current })));
    expect(plan.refusals.nameCollisions).toEqual({ total: 1, rows: [{ list: 'materials', name: 'Invented Alloy 1' }] });
  });

  it('(b) a treatment name that comes back and a system treatment holds is a collision; a system material name too', () => {
    const changed = masters({ exchangeRates: [{ currency: 'AAA', inrValue: '11.0000' }, { currency: 'BBB', inrValue: '20.0000' }] });
    const plan = refused(planMasterRevert(input({ currentMasters: changed, heldNames: { materials: ['invented alloy 2'], treatments: ['INVENTED TREATMENT A'] } })));
    expect(plan.refusals.nameCollisions.rows).toEqual([
      { list: 'materials', name: 'Invented Alloy 2' },
      { list: 'treatments', name: 'Invented Treatment A' },
    ]);
  });

  it('(b) a swap of two names, and a name moved to a row that is in the checkpoint, are not collisions (the apply renames in two phases)', () => {
    const current = masters({ processItems: [{ ...A, name: B.name }, { ...B, name: A.name }, ...without(A.id, B.id)] });
    const plan = ready(planMasterRevert(input({ currentMasters: current })));
    expect(plan.masters?.processRates).toEqual({ changed: 2, added: 0, removed: 0 });
  });

  it('(b) a process item name never collides: every row the target does not hold is deleted', () => {
    const current = masters({ processItems: [{ ...A, id: id(9) }, ...without(A.id)] });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: masters() })));
    expect(plan.masters?.processRates).toEqual({ changed: 0, added: 1, removed: 1 });
  });

  it('the refusal answer holds names and counts only: no rate, price, default or snapshot value', () => {
    const current = masters({ materials: [material(1), material(2), material(3, { pricePerKg: '123456.7890' })] });
    const plan = refused(planMasterRevert(input({ currentMasters: current, openEstimatesByMaterial: new Map([[id(1003), 1]]) })));
    const text = JSON.stringify(plan);
    expect(text).not.toContain('123456');
    expect(text).not.toContain('pricePerKg');
    expect(Object.keys(plan.refusals.materialsInUse.rows[0] ?? {}).sort()).toEqual(['name', 'openEstimates']);
  });
});

describe('AC-C33a-9: a configuration only checkpoint', () => {
  const configOnly = (overrides: Partial<PlanMasterRevertInput> = {}): PlanMasterRevertInput => input({ currentMasters: null, targetMasters: null, ...overrides });

  it('is nothing-to-revert when the configuration is the same, whatever the master data is', () => {
    expect(planMasterRevert(configOnly())).toEqual({ outcome: 'nothing-to-revert' });
  });

  it('is ready with the configuration copy, and no master counts or keys', () => {
    const plan = ready(planMasterRevert(configOnly({ target: { ...CONFIG_SAME, snapshot: CONFIG_OTHER_SNAPSHOT, document: parseConfigDocument(CONFIG_OTHER_SNAPSHOT) } })));
    expect(plan).toEqual({ outcome: 'ready', configuration: { copiedFrom: 3, newVersion: 10 }, masters: null, changedKeys: null });
  });

  it('(c) is refused, naming the field by letter and label, when a formula reads a rate today\'s Process Master no longer has', () => {
    const plan = refused(planMasterRevert(configOnly({ target: { ...CONFIG_SAME, snapshot: CONFIG_OTHER_SNAPSHOT, document: parseConfigDocument(CONFIG_OTHER_SNAPSHOT) }, rates: [] })));
    expect(plan.refusals.fieldsWithoutRate.total).toBeGreaterThan(0);
    const row = defined(plan.refusals.fieldsWithoutRate.rows[0]);
    expect(Object.keys(row).sort()).toEqual(['label', 'letter']);
    expect(plan.refusals.fieldsWithoutRate.rows.length).toBeLessThanOrEqual(REFUSAL_ROWS_LIMIT);
    expect(plan.refusals.materialsInUse.total + plan.refusals.nameCollisions.total).toBe(0);
  });

  it('is not refused for rates when the target equals today\'s configuration (nothing to revert comes first, and costs nothing)', () => {
    expect(planMasterRevert(configOnly({ rates: [] }))).toEqual({ outcome: 'nothing-to-revert' });
  });

  it('refuses a half-given pair of master snapshots (a caller bug, not an outcome)', () => {
    expect(() => planMasterRevert(input({ targetMasters: null }))).toThrow(TypeError);
    expect(() => planMasterRevert(input({ currentMasters: null }))).toThrow(TypeError);
  });
});

describe('rule (vii): a checkpoint with master data is checked against its own Process Master', () => {
  it('passes when the target\'s formulas read the target\'s own rates, even though today\'s Process Master lacks them', () => {
    const own = masters({ customerRates: [], materials: [], treatments: [], exchangeRates: [] });
    const todays = masters({ processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] });
    const plan = ready(planMasterRevert(input({ target: { ...CONFIG_SAME, snapshot: CONFIG_OTHER_SNAPSHOT, document: parseConfigDocument(CONFIG_OTHER_SNAPSHOT) }, currentMasters: todays, targetMasters: own, rates: [] })));
    expect(plan.masters?.processRates.added).toBe(ITEMS.length);
  });

  it('is an integrity error (letters only, never a refusal) when the target reads a rate its own master data does not hold', () => {
    const own = masters({ processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] });
    const todays = masters();
    const thrown = (() => {
      try {
        planMasterRevert(input({ target: { ...CONFIG_SAME, snapshot: CONFIG_OTHER_SNAPSHOT, document: parseConfigDocument(CONFIG_OTHER_SNAPSHOT) }, currentMasters: todays, targetMasters: own }));
      } catch (error) {
        return error;
      }
      return null;
    })();
    expect(thrown).toBeInstanceOf(RevertSnapshotIntegrityError);
    const error = thrown as RevertSnapshotIntegrityError;
    expect(error.fields.length).toBeGreaterThan(0);
    expect(error.message).not.toMatch(/\d\.\d{4}/);
  });
});

describe('customersToDefault (#1203 review QLT-04)', () => {
  const cust = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  it('names every customer today holds a cell for that the target holds none for, and no customer the target holds', () => {
    const today = masters({ customerRates: [{ customerId: cust(1), rates: { [A.id]: '1.0000' } }, { customerId: cust(2), rates: { [B.id]: '2.0000' } }] });
    const target = masters({ customerRates: [{ customerId: cust(1), rates: { [A.id]: '1.0000' } }] });
    expect(customersToDefault(withRows(today), target)).toEqual([cust(2)]);
  });

  it('is the set the plan counts added cells for: a customer whose every cell belongs to a removed item is named', () => {
    const today = masters({ processItems: [B], customerRates: [{ customerId: cust(3), rates: { [B.id]: '2.0000' } }] });
    const target = masters({ processItems: [A], customerRates: [] });
    expect(customersToDefault(withRows(today), target)).toEqual([cust(3)]);
  });

  it('is empty when the target holds every customer, and for a state with no cells', () => {
    const both = masters({ customerRates: [{ customerId: cust(1), rates: { [A.id]: '1.0000' } }] });
    expect(customersToDefault(withRows(both), both)).toEqual([]);
    expect(customersToDefault(withRows(masters({ customerRates: [] })), both)).toEqual([]);
  });

  it('AQP-685 (QLT-03): names a customer row that has no rate row at all, which no snapshot lists, and not one the target holds', () => {
    const target = masters({ customerRates: [{ customerId: cust(1), rates: { [A.id]: '1.0000' } }] });
    expect(customersToDefault([cust(1), cust(4), cust(5)], target)).toEqual([cust(4), cust(5)]);
  });
});

describe('AQP-685 (QLT-03 and QLT-02): the plan counts the cells of every customer row, with or without a rate row', () => {
  const D = id(900);
  /** Today: no Process Master items and no customer rate, as when a customer is made while the Process Master is empty. */
  const emptyToday = () => masters({ processItems: [], customerRates: [] });

  it('a customer with no rate row gets one added cell for each restored item, and the count does not understate (AC-C310-3)', () => {
    const plan = ready(planMasterRevert(input({ currentMasters: emptyToday(), targetMasters: masters({ customerRates: [] }), customerIds: [D] })));
    expect(plan.masters?.processRates.added).toBe(ITEMS.length);
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: ITEMS.length, removed: 0 });
  });

  it('the same state without that customer in the list counts none: the list is what makes the counts true', () => {
    const plan = ready(planMasterRevert(input({ currentMasters: emptyToday(), targetMasters: masters({ customerRates: [] }), customerIds: [] })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: 0, removed: 0 });
  });

  it('QLT-02: a customer whose every cell belongs to a removed item is counted: its cell removed, and a default added for each restored item', () => {
    const current = masters({ processItems: [EXTRA], customerRates: [{ customerId: D, rates: { [EXTRA.id]: '3.0000' } }] });
    const target = masters({ customerRates: [] });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: target, customerIds: [D] })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: ITEMS.length, removed: 1 });
  });

  it('a customer the target holds that has no cell today (its row exists) gets the target\'s cells as added', () => {
    const target = masters({ customerRates: [{ customerId: D, rates: { [A.id]: '1.0000', [B.id]: '2.0000' } }] });
    const plan = ready(planMasterRevert(input({ currentMasters: masters({ customerRates: [] }), targetMasters: target, customerIds: [D] })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: 2, removed: 0 });
  });

  it('a customer row the snapshots hold but the table does not is not counted (the apply joins to the table)', () => {
    const target = masters({ treatments: [{ id: id(2001), name: 'Invented Treatment Y' }] });
    const plan = ready(planMasterRevert(input({ currentMasters: masters({ customerRates: [] }), targetMasters: target, customerIds: [] })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: 0, removed: 0 });
  });

  it('a customer that lacks a cell for an item that stays gets the default for it, and the count says so (the apply inserts every missing cell)', () => {
    const current = masters({ customerRates: [{ customerId: D, rates: { [A.id]: '1.0000' } }] });
    const plan = ready(planMasterRevert(input({ currentMasters: current, targetMasters: masters({ customerRates: [], treatments: [{ id: id(2001), name: 'Invented Treatment Z' }] }), customerIds: [D] })));
    expect(plan.masters?.customerRates).toEqual({ changed: 0, added: ITEMS.length - 1, removed: 0 });
  });
});
