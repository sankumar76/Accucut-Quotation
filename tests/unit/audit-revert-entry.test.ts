import { beforeEach, describe, expect, it } from 'vitest';

import { AuditEntryRefusedError } from '@/server/services/audit-secrets';
import { AUDIT_EVENTS, NO_DETAIL } from '@/server/services/audit-events';
import { createAuditService, type AuditService } from '@/server/services/audit-service';
import { changedRowTotal } from '@/lib/config/revert-audit';
import {
  changedRatesStates,
  revertMasterEntries,
  type RevertRowChange,
} from '@/server/services/revert-audit-entries';

import { createFakeAuditWorld, type FakeAuditWorld } from '../support/fake-audit';

/**
 * CR-03 C3-4 (AQP-673): what the audit service accepts for a revert with master data, and what the history says about it. Over the in-memory audit world: the writer's checks are the real ones (`checkedRow`), so an entry
 * that fits no shape is refused here as it would be in the revert's transaction. The integration case (one entry per changed row in a real revert, atomic with it) comes with C3-3a's apply. Every value is invented; a canary
 * rate must never appear in a stored entry (NFR-042).
 *
 * AC-C34-1 the counts and `masters`; AC-C34-2 one `master.*` entry per changed row; AC-C34-3 all or nothing; AC-C34-4 the words.
 */

const ADMIN = '00000000-0000-4000-8000-abcdef0000a1';
const CHECKPOINT = '00000000-0000-4000-8000-abcdef0000c1';
const REQUEST_ID = 'req-0a0b0c0d';
const CONTEXT = { actorId: ADMIN, actorLabel: 'Invented Admin', requestId: REQUEST_ID } as const;
const ITEM_ONE = '00000000-0000-4000-8000-000000000001';
const ITEM_TWO = '00000000-0000-4000-8000-000000000002';
const CANARY = '98765.4321';

const NONE = { changed: 0, added: 0, removed: 0 } as const;
const COUNTS = { processRates: { changed: 2, added: 0, removed: 0 }, customerRates: NONE, materials: { changed: 1, added: 0, removed: 1 }, treatments: NONE, exchangeRates: NONE } as const;

let world: FakeAuditWorld;
let service: AuditService;

beforeEach(() => {
  world = createFakeAuditWorld();
  service = createAuditService({ audit: world.audit });
});

async function recordReverted(after: unknown): Promise<void> {
  await world.transactions.run((tx) =>
    // The call is checked against the event's own schemas at run time; the cases below pass shapes the types do not allow on purpose.
    service.record(tx, { event: 'config.reverted', ...CONTEXT, object: { id: CHECKPOINT, label: 'Checkpoint "Before AY insert"' }, before: { version: 8 }, after } as never),
  );
}

describe('AC-C34-1: config.reverted carries counts and masters, and no value', () => {
  it('accepts the counts per list with masters true, and stores them as counts', async () => {
    await recordReverted({ version: 9, copiedFrom: 7, masters: true, counts: COUNTS });
    expect(world.audit.committed).toHaveLength(1);
    expect(world.audit.committed[0]?.after).toEqual({ version: 9, copiedFrom: 7, masters: true, counts: COUNTS });
  });

  it('accepts masters false with no counts for a configuration only target, and no new version (copiedFrom null) for a master data only revert', async () => {
    await recordReverted({ version: 9, copiedFrom: 7, masters: false, counts: null });
    await recordReverted({ version: 9, copiedFrom: null, masters: true, counts: COUNTS });
    expect(world.audit.committed).toHaveLength(2);
  });

  it('still accepts the entry of an earlier release, {version, copiedFrom}, and still reads it', async () => {
    await recordReverted({ version: 9, copiedFrom: 7 });
    expect(world.audit.committed).toHaveLength(1);
    expect(AUDIT_EVENTS['config.reverted'].describeStored({ version: 8 }, { version: 9, copiedFrom: 7 })).toEqual({ before: 'Version 8', after: 'Version 9 (from version 7)' });
  });

  it('refuses a key that could hold a value: a rate, a name or a formula has no place in the entry', async () => {
    const withValue = (key: string) => ({ version: 9, copiedFrom: 7, masters: true, counts: COUNTS, [key]: CANARY });
    for (const key of ['rate', 'value', 'name', 'formula', 'before']) {
      await expect(recordReverted(withValue(key))).rejects.toBeInstanceOf(AuditEntryRefusedError);
    }
    await expect(recordReverted({ version: 9, copiedFrom: 7, masters: true, counts: { ...COUNTS, materials: { ...COUNTS.materials, value: CANARY } } })).rejects.toBeInstanceOf(AuditEntryRefusedError);
    expect(world.audit.committed).toHaveLength(0);
  });

  it('refuses counts that are not counts: negative, fractional, text, absurdly large, or an exchange rate added or removed', async () => {
    const bad = [
      { ...COUNTS, materials: { changed: -1, added: 0, removed: 0 } },
      { ...COUNTS, materials: { changed: 1.5, added: 0, removed: 0 } },
      { ...COUNTS, materials: { changed: CANARY, added: 0, removed: 0 } },
      { ...COUNTS, materials: { changed: 1_000_001, added: 0, removed: 0 } },
      { ...COUNTS, exchangeRates: { changed: 1, added: 1, removed: 0 } },
      { ...COUNTS, exchangeRates: { changed: 1, added: 0, removed: 2 } },
      { processRates: COUNTS.processRates },
    ];
    for (const counts of bad) await expect(recordReverted({ version: 9, copiedFrom: 7, masters: true, counts })).rejects.toBeInstanceOf(AuditEntryRefusedError);
    expect(world.audit.committed).toHaveLength(0);
  });

  it('refuses masters and counts that disagree: counts on a configuration only target, or none on a target with master data', async () => {
    await expect(recordReverted({ version: 9, copiedFrom: 7, masters: false, counts: COUNTS })).rejects.toBeInstanceOf(AuditEntryRefusedError);
    await expect(recordReverted({ version: 9, copiedFrom: 7, masters: true, counts: null })).rejects.toBeInstanceOf(AuditEntryRefusedError);
  });
});

describe('AC-C34-4: the history words of a revert entry', () => {
  it('reads the counts after the version, as the SCR-16 mock-up does', async () => {
    await recordReverted({ version: 9, copiedFrom: 7, masters: true, counts: COUNTS });
    const [entry] = (await service.list({ limit: 10, event: 'config.reverted' })).entries;
    expect(entry).toMatchObject({
      kindLabel: 'Checkpoint revert',
      objectLabel: 'Checkpoint "Before AY insert"',
      change: {
        before: 'Version 8',
        after: 'Version 9 (from version 7). Master data restored (CR-03), as counts: Process rates 2 changed, 0 added, 0 removed; Materials 1 changed, 0 added, 1 removed',
      },
    });
  });

  it('shows no detail for a stored value that fits neither form, and never throws', () => {
    expect(AUDIT_EVENTS['config.reverted'].describeStored({ version: 8 }, { version: 9, copiedFrom: 7, masters: true, counts: null })).toBeNull();
    expect(NO_DETAIL).toEqual({ before: '—', after: '—' });
  });
});

describe('AC-C34-2 and AC-C34-3: one master entry per changed row, written together or not at all', () => {
  const itemChanged: RevertRowChange = {
      masterType: 'process_item',
      kind: 'changed',
      id: ITEM_ONE,
      label: 'Invented item one',
      before: { name: 'Invented item one', unit: 'per piece', defaultValue: '1.5000' },
      after: { name: 'Invented item one', unit: 'per piece', defaultValue: '2.5000' },
  };
  const materialRemoved: RevertRowChange = {
      masterType: 'material',
      kind: 'removed',
      id: '00000000-0000-4000-8000-0000000000a1',
      label: 'Invented material',
      before: { materialInDrawing: 'Invented material', materialConsidered: 'Invented grade', pricePerKg: '3.0000', specificGravity: '7.8500', scrapRate: '0.5000' },
      after: null,
  };
  const treatmentAdded: RevertRowChange = { masterType: 'treatment', kind: 'added', id: '00000000-0000-4000-8000-0000000000b1', label: 'Invented treatment', before: null, after: { name: 'Invented treatment' } };
  const changes: ReadonlyArray<RevertRowChange> = [itemChanged, materialRemoved, treatmentAdded];

  it('chooses created, edited or deleted from the kind of the row, with the master as the object type, and writes one entry each in one batch', async () => {
    const entries = revertMasterEntries(CONTEXT, changes);
    expect(entries.map((entry) => [entry.event, entry.objectType])).toEqual([
      ['master.edited', 'process_item'],
      ['master.deleted', 'material'],
      ['master.created', 'treatment'],
    ]);
    await world.transactions.run((tx) => service.recordMany(tx, entries));
    expect(world.audit.committed).toHaveLength(changes.length);
    expect(world.audit.calls.batches).toEqual([3]);
    const page = await service.list({ limit: 10, category: 'master_data' });
    expect(page.total).toBe(3);
  });

  it('with no customer and no exchange-rate change, writes as many entries as the records changed, and the counts agree (AC-F3)', () => {
    const counts = { processRates: { changed: 1, added: 0, removed: 0 }, customerRates: NONE, materials: { changed: 0, added: 0, removed: 1 }, treatments: { changed: 0, added: 1, removed: 0 }, exchangeRates: NONE };
    expect(revertMasterEntries(CONTEXT, changes)).toHaveLength(changes.length);
    expect(changedRowTotal(counts)).toBe(changes.length);
  });

  it('counts records, not cells or currencies: a customer with two changed rates and both exchange rates are two entries, while the notice counts four (AC-F2)', () => {
    const customer = { name: 'Invented customer', shortName: 'INVCUST' };
    const rateOne = { processItemId: ITEM_ONE, name: 'Invented item one', unit: 'per piece', value: '2.2500' };
    const rateTwo = { processItemId: ITEM_TWO, name: 'Invented item two', unit: 'percent', value: '10.0000' };
    const states = changedRatesStates(customer, [rateOne, rateTwo], [{ ...rateOne, value: '3.2500' }, { ...rateTwo, value: '11.0000' }]);
    if (states === null) throw new Error('Two rates changed, so there are states.');
    const customerRow: RevertRowChange = { masterType: 'customer', kind: 'changed', id: '00000000-0000-4000-8000-0000000000c1', label: customer.name, ...states };
    const pairRow: RevertRowChange = {
      masterType: 'exchange_rate',
      kind: 'changed',
      id: '00000000-0000-4000-8000-000600000001',
      label: 'Exchange rates',
      before: { usd: '80.0000', eur: '90.0000' },
      after: { usd: '81.0000', eur: '91.0000' },
    };
    const counts = { processRates: NONE, customerRates: { changed: 2, added: 0, removed: 0 }, materials: NONE, treatments: NONE, exchangeRates: { changed: 2, added: 0, removed: 0 } };
    expect(revertMasterEntries(CONTEXT, [customerRow, pairRow])).toHaveLength(2);
    expect(changedRowTotal(counts)).toBe(4);
    // With the other three masters, the entries are the items, materials and treatments touched, plus one customer, plus one for the pair.
    expect(revertMasterEntries(CONTEXT, [itemChanged, customerRow, materialRemoved, treatmentAdded, pairRow])).toHaveLength(5);
  });

  it('refuses the whole batch when one state fits no master shape, writing nothing (a revert then rolls back)', async () => {
    const wrong: RevertRowChange = { ...treatmentAdded, after: { name: 'Invented treatment', pricePerKg: CANARY } as never };
    await expect(world.transactions.run((tx) => service.recordMany(tx, revertMasterEntries(CONTEXT, [itemChanged, wrong])))).rejects.toBeInstanceOf(AuditEntryRefusedError);
    expect(world.audit.committed).toHaveLength(0);
  });

  it('refuses a state that fits another master, so a material cannot be filed as a treatment', async () => {
    const misfiled: RevertRowChange = { ...treatmentAdded, after: materialRemoved.before };
    await expect(world.transactions.run((tx) => service.recordMany(tx, revertMasterEntries(CONTEXT, [misfiled])))).rejects.toBeInstanceOf(AuditEntryRefusedError);
  });

  it('refuses a row whose states do not fit its kind, before anything reaches the log', () => {
    for (const bad of [
      { ...itemChanged, before: null },
      { ...materialRemoved, after: materialRemoved.before },
      { ...treatmentAdded, before: materialRemoved.before },
      { ...treatmentAdded, after: null },
    ] satisfies ReadonlyArray<RevertRowChange>) {
      expect(() => revertMasterEntries(CONTEXT, [bad])).toThrow(/does not carry the states its kind needs/);
    }
  });

  it('reads each entry with before and after in the history', async () => {
    await world.transactions.run((tx) => service.recordMany(tx, revertMasterEntries(CONTEXT, [itemChanged])));
    const [entry] = (await service.list({ limit: 10, event: 'master.edited' })).entries;
    expect(entry?.change.before).toContain('Invented item one');
    expect(entry?.change.after).toContain('Invented item one');
    expect(entry?.change).not.toEqual(NO_DETAIL);
  });
});

describe('AC-C34-2: a customer\'s entry holds only the rates that changed', () => {
  const customer = { name: 'Invented customer', shortName: 'INVCUST' };
  const rateOne = { processItemId: ITEM_ONE, name: 'Invented item one', unit: 'per piece', value: '2.2500' };
  const rateTwo = { processItemId: ITEM_TWO, name: 'Invented item two', unit: 'percent', value: '10.0000' };
  const before = [rateOne, rateTwo];
  const rateOneRaised = { ...rateOne, value: '3.2500' };

  it('lists the changed rates on both sides, in the order given, and leaves the unchanged one out', () => {
    const after = [rateOneRaised, rateTwo];
    const states = changedRatesStates(customer, before, after);
    expect(states?.before).toEqual({ name: 'Invented customer', shortName: 'INVCUST', contact: [], details: [], rates: [rateOne] });
    expect(states?.after).toEqual({ name: 'Invented customer', shortName: 'INVCUST', contact: [], details: [], rates: [rateOneRaised] });
  });

  it('is null when no rate differs, so no entry is written for the customer', () => {
    expect(changedRatesStates(customer, before, [...before])).toBeNull();
  });

  it('keeps a rate that exists on one side only, on that side', () => {
    const states = changedRatesStates(customer, [rateOne], before);
    expect(states?.before).toEqual({ name: 'Invented customer', shortName: 'INVCUST', contact: [], details: [], rates: [] });
    expect(states?.after).toEqual({ name: 'Invented customer', shortName: 'INVCUST', contact: [], details: [], rates: [rateTwo] });
  });

  it('passes the writer as a master.edited entry of a customer, and its history names the customer and the rates', async () => {
    const after = [rateOneRaised, rateTwo];
    const states = changedRatesStates(customer, before, after);
    if (states === null) throw new Error('A rate changed, so there are states.');
    const entry = revertMasterEntries(CONTEXT, [{ masterType: 'customer', kind: 'changed', id: '00000000-0000-4000-8000-0000000000c1', label: customer.name, ...states }]);
    await world.transactions.run((tx) => service.recordMany(tx, entry));
    const [row] = (await service.list({ limit: 10, event: 'master.edited' })).entries;
    expect(row?.change.before).toContain('Invented customer (INVCUST)');
    expect(row?.change.after).toContain('Invented item one');
    expect(row?.change.after).not.toContain('Invented item two');
  });
});
