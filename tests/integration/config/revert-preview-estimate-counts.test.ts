import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createMasterRevertRepository } from '@/server/repositories/master-revert-repository';
import { createRevertPreviewRepository, type RevertPreviewRepository } from '@/server/repositories/revert-preview-repository';

import { approvedEstimateOf, calculatedEstimateOf, openApprovedWorld, type ApprovedWorld } from '../../support/approved-world';
import { defined } from '../../support/defined';
import { idOf } from '../../support/calculation-database';
import { completePartInputs } from '../../support/complete-part';
import { keysOf, plantLockedEstimate, plantOpenEstimate, storedSnapshotOf, unusedId, type PlantedSnapshot } from '../../support/revert-preview-world';

/**
 * AQP-672, AC-C33b-4 (ADR-022 Addendum 1 point 1; PRD AC-CR3-8 and AC-CR3-12; `state-machine.ts`): the two estimate-count statements of the revert preview, against real PostgreSQL as the runtime role, on invented
 * Draft, Prepared, Approved and Quoted estimates. `draft` and `prepared` count the **open** estimates whose **latest calculation** used a key the revert changes (a customer's rate for a changed item, a changed
 * material, a changed exchange rate), by the IDs in `calculations.master_snapshot`; an open estimate with no calculation is not counted, and an estimate counted for two reasons is counted once. `lockedBlocked` counts the
 * **Approved and Quoted** estimates whose parts use a material the revert removes. The statements answer counts only, which the tests below read as plain numbers: there is no estimate name, figure or value in what
 * they return. Every ID is invented or read from an estimate made here, and no figure is asserted (NFR-002; ADR-014).
 */

let world: ApprovedWorld;
let previews: RevertPreviewRepository;

/** The estimates of the world, by what each is, with the IDs of the keys its latest calculation holds. */
const state = {
  prepared: { estimateId: '', materialId: '' },
  draft: { estimateId: '', materialId: '' },
  noCalculation: '',
  approved: { estimateId: '', materialId: '' },
  quoted: { estimateId: '', materialId: '' },
  customerId: '',
  rateId: '',
  otherCustomerId: '',
  exchangeUnset: '',
  otherCustomer: '',
  superseded: { estimateId: '', oldMaterialId: '' },
};

const open = (keys: ReturnType<typeof keysOf>) => world.db.transactions.run((tx) => previews.countOpenEstimates(keys, tx));
const locked = (removed: ReadonlyArray<string>) => world.db.transactions.run(async (tx) => (await previews.countEstimatesUsingMaterials(removed, tx)).locked);

beforeAll(async () => {
  world = await openApprovedWorld();
  const { db } = world;
  previews = createRevertPreviewRepository(db.prisma);

  // Prepared: really calculated. Its record names the customer, the rates and the material of the calculation.
  const prepared = await calculatedEstimateOf(world);
  state.prepared = { estimateId: prepared.estimateId, materialId: prepared.materialId };
  const snapshot = await storedSnapshotOf(db, prepared.estimateId);
  state.customerId = snapshot.customer.id;
  state.rateId = defined(snapshot.rates[0]).id;

  // Draft with a calculation: a calculated estimate that was sent back (its latest calculation stays linked).
  const draft = await calculatedEstimateOf(world);
  await db.owner.query("UPDATE estimates SET status = 'DRAFT' WHERE id = $1::uuid", [draft.estimateId]);
  state.draft = { estimateId: draft.estimateId, materialId: draft.materialId };

  // Draft with no calculation.
  state.noCalculation = await db.addEstimate({ engineer: true });

  // Approved and Quoted: both locked, each over a material of its own.
  const approved = await approvedEstimateOf(world);
  state.approved = { estimateId: approved.estimateId, materialId: approved.materialId };
  const quoted = await approvedEstimateOf(world);
  await db.estimateService.transition({ id: db.personId, role: 'LEAD' }, quoted.estimateId, 'MARK_QUOTED');
  state.quoted = { estimateId: quoted.estimateId, materialId: quoted.materialId };

  // A Prepared estimate of another customer, and a Draft whose calculation recorded no exchange rate.
  state.otherCustomerId = unusedId();
  const withKeys = (over: Partial<PlantedSnapshot>): PlantedSnapshot => ({ customerId: state.customerId, rateIds: [state.rateId], materialIds: [unusedId()], usd: '1.0000', eur: '1.0000', ...over });
  state.otherCustomer = await plantOpenEstimate(db, { status: 'PREPARED', templateEstimateId: prepared.estimateId, snapshot: withKeys({ customerId: state.otherCustomerId }) });
  state.exchangeUnset = await plantOpenEstimate(db, { status: 'DRAFT', templateEstimateId: prepared.estimateId, snapshot: withKeys({ usd: null, eur: null }) });

  // A Draft whose older calculation used a material that its latest one no longer uses.
  const oldMaterialId = unusedId();
  state.superseded = {
    estimateId: await plantOpenEstimate(db, { status: 'DRAFT', templateEstimateId: prepared.estimateId, snapshot: withKeys({ rateIds: [], usd: null, eur: null }), earlier: withKeys({ materialIds: [oldMaterialId] }) }),
    oldMaterialId,
  };
}, 300_000);

afterAll(async () => {
  await world.db.close();
});

describe('AC-C33b-4: draft and prepared, the open estimates whose latest calculation used a changed key', () => {
  it('a changed material counts the estimate whose calculation used it, by its status, and not an Approved or Quoted estimate that uses it too', async () => {
    expect(await open(keysOf({ materials: [state.prepared.materialId] }))).toEqual({ draft: 0, prepared: 1 });
    expect(await open(keysOf({ materials: [state.draft.materialId] }))).toEqual({ draft: 1, prepared: 0 });
    expect(await open(keysOf({ materials: [state.prepared.materialId, state.draft.materialId] }))).toEqual({ draft: 1, prepared: 1 });
    expect(await open(keysOf({ materials: [state.approved.materialId, state.quoted.materialId] }))).toEqual({ draft: 0, prepared: 0 });
  });

  it('a material nobody used, no key at all and a removed material (which is not a changed one) count nothing', async () => {
    expect(await open(keysOf({ materials: [unusedId()] }))).toEqual({ draft: 0, prepared: 0 });
    expect(await open(keysOf({}))).toEqual({ draft: 0, prepared: 0 });
    expect(await open(keysOf({ removed: [state.prepared.materialId] }))).toEqual({ draft: 0, prepared: 0 });
  });

  it('a customer\'s rate for a changed item counts that customer\'s open estimates whose calculation used the item, and not another customer\'s, another item or a Draft with no calculation', async () => {
    // The Prepared one, the sent-back Draft, and the two planted Drafts that name the rate (the unset-exchange one and the superseded one's latest has none).
    expect(await open(keysOf({ cells: [[state.customerId, state.rateId]] }))).toEqual({ draft: 2, prepared: 1 });
    expect(await open(keysOf({ cells: [[state.otherCustomerId, state.rateId]] }))).toEqual({ draft: 0, prepared: 1 });
    expect(await open(keysOf({ cells: [[state.customerId, unusedId()]] }))).toEqual({ draft: 0, prepared: 0 });
    expect(await open(keysOf({ cells: [[unusedId(), state.rateId]] }))).toEqual({ draft: 0, prepared: 0 });
  });

  it('a changed exchange rate counts every open estimate whose calculation recorded that rate, and not one that recorded none', async () => {
    // The Prepared one, the sent-back Draft and the other customer's Prepared one recorded both rates; the planted Drafts recorded none.
    expect(await open(keysOf({ currencies: ['USD'] }))).toEqual({ draft: 1, prepared: 2 });
    expect(await open(keysOf({ currencies: ['EUR'] }))).toEqual({ draft: 1, prepared: 2 });
    expect(await open(keysOf({ currencies: ['USD', 'EUR'] }))).toEqual({ draft: 1, prepared: 2 });
    expect(await open(keysOf({ currencies: ['GBP'] }))).toEqual({ draft: 0, prepared: 0 });
  });

  it('an estimate that is hit three ways is counted once', async () => {
    // The Prepared one is hit by its rate, its material and both exchange rates; the sent-back Draft and the unset-exchange Draft by the rate; the other customer's Prepared one by the exchange rates only.
    const counts = await open(keysOf({ cells: [[state.customerId, state.rateId]], materials: [state.prepared.materialId], currencies: ['USD', 'EUR'] }));
    expect(counts).toEqual({ draft: 2, prepared: 2 });
  });

  it('only the latest calculation counts: a material the older calculation used and the latest does not counts nothing', async () => {
    expect(await open(keysOf({ materials: [state.superseded.oldMaterialId] }))).toEqual({ draft: 0, prepared: 0 });
  });

  it('a Draft with no calculation is not counted by any key', async () => {
    const { rows } = await world.db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM estimates WHERE id = $1::uuid AND current_calculation_id IS NULL', [state.noCalculation]);
    expect(defined(rows[0]).n).toBe(1);
    // Four Drafts exist: the sent-back one and the unset-exchange one are hit by these keys, the superseded one's latest calculation holds none of them, and the one with no calculation has none to hold.
    const everything = await open(keysOf({ cells: [[state.customerId, state.rateId]], materials: [state.prepared.materialId, state.draft.materialId], currencies: ['USD', 'EUR'] }));
    expect(everything).toEqual({ draft: 2, prepared: 2 });
  });
});

describe('AC-C33b-4: lockedBlocked, the Approved and Quoted estimates whose parts use a material the revert removes', () => {
  it('counts an Approved estimate and a Quoted one by the material their parts name', async () => {
    expect(await locked([state.approved.materialId])).toBe(1);
    expect(await locked([state.quoted.materialId])).toBe(1);
    expect(await locked([state.approved.materialId, state.quoted.materialId])).toBe(2);
  });

  it('counts an estimate once however many of its parts or removed materials it names', async () => {
    await plantLockedEstimate(world.db, { status: 'APPROVED', materialIds: [state.approved.materialId, state.quoted.materialId] });
    // The two real ones and the new one, which names both materials in two parts: three estimates.
    expect(await locked([state.approved.materialId, state.quoted.materialId])).toBe(3);
    expect(await locked([state.approved.materialId])).toBe(2);
  });

  it('does not count a Draft or a Prepared estimate that uses the material (those are the refusal\'s, not the locked count\'s), a material nobody uses, or no removed material at all', async () => {
    expect(await locked([state.prepared.materialId])).toBe(0);
    expect(await locked([state.draft.materialId])).toBe(0);
    expect(await locked([unusedId()])).toBe(0);
    expect(await locked([])).toBe(0);
  });

  it('reads the material by the same text as Unlock\'s check (a part\'s inputs, a UUID as a JSON string), so a Quoted estimate and an Approved one are told apart from a Draft only by status', async () => {
    await plantLockedEstimate(world.db, { status: 'DRAFT', materialIds: [state.approved.materialId] });
    await plantLockedEstimate(world.db, { status: 'QUOTED', materialIds: [state.approved.materialId] });
    // Counted before: the real Approved one and the planted one that names both materials (2). The planted Quoted one counts now, and the planted Draft, which names the same material, does not.
    expect(await locked([state.approved.materialId])).toBe(3);
  });
});

/**
 * AQP-689 (PRF-01 of the final CR-03 review): many removed materials. The statement reads each part once, so its cost must not grow with the number of materials asked about, and the counts must be what
 * one material at a time gives.
 */
describe('AQP-689: the material counts with many removed materials', () => {
  const MANY = 1_000;
  /** The parts of one large estimate: with one look at every part for every material, ${MANY} materials pass the statement time limit. */
  const PARTS = 500;
  const manyIds = (...used: ReadonlyArray<string>): string[] => [...Array.from({ length: MANY }, unusedId), ...used];
  /** The revert's old count turned each part to text once, so only far more materials than a configuration holds made it pass the limit. */
  const FAR_TOO_MANY = 20_000;

  /** A part for each entry: its inputs hold the entry's text under field E. Siblings, inserted in one statement. */
  async function addParts(estimateId: string, stored: ReadonlyArray<string>): Promise<void> {
    await world.db.owner.query(
      `INSERT INTO estimate_nodes (id, estimate_id, parent_id, sort_index, node_kind, inputs)
       SELECT gen_random_uuid(), $1::uuid, NULL, t.place - 1, 'PART', jsonb_set($2::jsonb, ARRAY[$3::text], to_jsonb(t.stored))
       FROM unnest($4::text[]) WITH ORDINALITY AS t(stored, place)`,
      [estimateId, JSON.stringify(completePartInputs()), idOf('E'), stored],
    );
  }
  const repeated = (stored: string, times: number): string[] => Array.from({ length: times }, () => stored);
  const use = (removed: ReadonlyArray<string>) => world.db.transactions.run((tx) => previews.countEstimatesUsingMaterials(removed, tx));

  it(`counts each open estimate once per material and each locked estimate once, among ${String(MANY)} materials nobody uses, within seconds at ${String(PARTS * 2)} parts`, async () => {
    const [first, second, third, elsewhere] = [unusedId(), unusedId(), unusedId(), unusedId()];
    const draft = await world.db.addEstimate({ status: 'DRAFT', engineer: true });
    // Two parts with the first material and one with the second; an upper-case ID is the same material.
    await addParts(draft, [first, first.toUpperCase(), second, ...repeated(elsewhere, PARTS - 3)]);
    const prepared = await world.db.addEstimate({ status: 'PREPARED', engineer: true });
    await addParts(prepared, [first]);
    const approved = await world.db.addEstimate({ status: 'APPROVED', engineer: true });
    await addParts(approved, [first, second, ...repeated(elsewhere, PARTS - 2)]);
    await plantLockedEstimate(world.db, { status: 'QUOTED', materialIds: [third] });

    const started = performance.now();
    const counts = await use(manyIds(first, second.toUpperCase(), third));
    const milliseconds = performance.now() - started;

    expect(counts.openByMaterial).toEqual(new Map([[first, 2], [second, 1]]));
    expect(counts.locked).toBe(2);
    expect(milliseconds, `${milliseconds.toFixed(0)} ms`).toBeLessThan(5_000);
  }, 120_000);

  it(`the revert's count gives the same open estimates for each material, and no locked one, among ${String(FAR_TOO_MANY)} materials nobody uses, within seconds at ${String(PARTS * 2)} open parts`, async () => {
    const [first, second, elsewhere] = [unusedId(), unusedId(), unusedId()];
    const draft = await world.db.addEstimate({ status: 'DRAFT', engineer: true });
    await addParts(draft, [first, first.toUpperCase(), second, ...repeated(elsewhere, PARTS - 3)]);
    const prepared = await world.db.addEstimate({ status: 'PREPARED', engineer: true });
    await addParts(prepared, [first, `see ${second}`, ...repeated(elsewhere, PARTS - 2)]);
    // Approved and Quoted estimates are not the revert's refusal.
    await plantLockedEstimate(world.db, { status: 'APPROVED', materialIds: [first, second] });
    await plantLockedEstimate(world.db, { status: 'QUOTED', materialIds: [first] });
    const asked = [...Array.from({ length: FAR_TOO_MANY }, unusedId), first, second.toUpperCase(), second];
    const revert = createMasterRevertRepository(world.db.prisma);

    const started = performance.now();
    const counts = await world.db.transactions.run((tx) => revert.countOpenEstimatesByMaterial(asked, tx));
    const milliseconds = performance.now() - started;

    expect(counts).toEqual(new Map([[first, 2], [second, 1]]));
    expect((await use(asked)).openByMaterial).toEqual(counts);
    expect(milliseconds, `${milliseconds.toFixed(0)} ms`).toBeLessThan(5_000);
  }, 120_000);

  it('counts an ID only where it is a whole stored value, as before: not inside longer text, quoted words or the ID of another material', async () => {
    const wanted = unusedId();
    const draft = await world.db.addEstimate({ status: 'DRAFT', engineer: true });
    await addParts(draft, [`see ${wanted}`, `${wanted} x`, `said "${wanted}" once`, unusedId()]);
    const approved = await world.db.addEstimate({ status: 'APPROVED', engineer: true });
    await addParts(approved, [`${wanted}-2`]);
    expect(await use([wanted])).toEqual({ openByMaterial: new Map(), locked: 0 });
  });

  it('a material asked for twice, in either case, is one material', async () => {
    const wanted = unusedId();
    await plantLockedEstimate(world.db, { status: 'DRAFT', materialIds: [wanted] });
    await plantLockedEstimate(world.db, { status: 'APPROVED', materialIds: [wanted] });
    expect(await use([wanted, wanted.toUpperCase(), wanted])).toEqual({ openByMaterial: new Map([[wanted, 1]]), locked: 1 });
  });
});
