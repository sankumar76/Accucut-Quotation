import { describe, expect, it, vi } from 'vitest';

import { MASTER_SNAPSHOT_FORMAT_VERSION } from '@/lib/config/master-snapshot';
import type { PrismaClient } from '@/server/repositories/prisma-client';
import { createMasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';

/**
 * CR-03 C3-1b (AQP-669): the builder of the master snapshot, over a fake client. What it must do here and not in the database test: open its own
 * REPEATABLE READ transaction when the caller has none, read the five masters in it, shape the rows into the snapshot (customer rates grouped by
 * customer, a null kept as null), and refuse a row of a shape it does not know. The values are invented (ADR-014); the real tables are read by
 * `tests/integration/config/master-snapshot-repository.test.ts`.
 */

const ITEM_ONE = '00000000-0000-4000-8000-000000000001';
const ITEM_TWO = '00000000-0000-4000-8000-000000000002';
const CUSTOMER_ONE = '00000000-0000-4000-8000-0000000000c1';
const CUSTOMER_TWO = '00000000-0000-4000-8000-0000000000c2';
const MATERIAL_ONE = '00000000-0000-4000-8000-0000000000a1';
const TREATMENT_ONE = '00000000-0000-4000-8000-0000000000b1';

interface Canned {
  process_items: unknown[];
  customer_rates: unknown[];
  materials: unknown[];
  treatments: unknown[];
  exchange_rates: unknown[];
}

const TABLES = ['process_items', 'customer_rates', 'materials', 'treatments', 'exchange_rates'] as const;

function canned(overrides: Partial<Canned> = {}): Canned {
  return {
    process_items: [
      { id: ITEM_ONE, name: 'Invented item one', unit: 'per piece', defaultValue: '1.5000' },
      { id: ITEM_TWO, name: 'Invented item two', unit: 'percent', defaultValue: '0.0000' },
    ],
    customer_rates: [
      { customerId: CUSTOMER_ONE, processItemId: ITEM_ONE, value: '2.2500' },
      { customerId: CUSTOMER_ONE, processItemId: ITEM_TWO, value: '10.0000' },
      { customerId: CUSTOMER_TWO, processItemId: ITEM_ONE, value: '3.0000' },
    ],
    materials: [
      { id: MATERIAL_ONE, materialInDrawing: 'Invented material', materialConsidered: null, pricePerKg: '3.0000', specificGravity: '7.8500', scrapRate: '0.5000', deletedAt: '2026-12-01T10:00:00.000000Z' },
    ],
    treatments: [{ id: TREATMENT_ONE, name: 'Invented treatment' }],
    exchange_rates: [{ currency: 'EUR', inrValue: '4.0000' }],
    ...overrides,
  };
}

interface Fake {
  readonly db: PrismaClient;
  readonly transactionOptions: unknown[];
  /** The table each query read, in order. */
  readonly reads: string[];
}

function fakeDb(rows: Canned): Fake {
  const reads: string[] = [];
  const transactionOptions: unknown[] = [];
  const client = {
    $queryRaw: vi.fn((strings: TemplateStringsArray) => {
      const sql = strings.join(' ');
      const table = TABLES.find((name) => new RegExp(`FROM ${name}\\b`).test(sql));
      if (table === undefined) throw new Error('The builder read a table that is not a master.');
      reads.push(table);
      return Promise.resolve(rows[table]);
    }),
    $executeRawUnsafe: vi.fn(),
  };
  const db = {
    $transaction: vi.fn((work: (inner: typeof client) => Promise<unknown>, options: unknown) => {
      transactionOptions.push(options);
      return work(client);
    }),
    $queryRaw: client.$queryRaw,
  };
  return { db: db as unknown as PrismaClient, transactionOptions, reads };
}

describe('C3-1b: the master snapshot builder', () => {
  it('opens one REPEATABLE READ transaction of its own and reads the five masters in it, and only them', async () => {
    const fake = fakeDb(canned());
    await createMasterSnapshotRepository(fake.db).readMasterSnapshot();
    expect(fake.transactionOptions).toHaveLength(1);
    expect(fake.transactionOptions[0]).toMatchObject({ isolationLevel: 'RepeatableRead' });
    expect([...fake.reads].sort()).toEqual([...TABLES].sort());
  });

  it('shapes the rows into the snapshot: customer rates grouped by customer in the order read, a null kept, the format version set', async () => {
    const snapshot = await createMasterSnapshotRepository(fakeDb(canned()).db).readMasterSnapshot();
    expect(snapshot).toEqual({
      formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION,
      processItems: [
        { id: ITEM_ONE, name: 'Invented item one', unit: 'per piece', defaultValue: '1.5000' },
        { id: ITEM_TWO, name: 'Invented item two', unit: 'percent', defaultValue: '0.0000' },
      ],
      customerRates: [
        { customerId: CUSTOMER_ONE, rates: { [ITEM_ONE]: '2.2500', [ITEM_TWO]: '10.0000' } },
        { customerId: CUSTOMER_TWO, rates: { [ITEM_ONE]: '3.0000' } },
      ],
      materials: [
        { id: MATERIAL_ONE, materialInDrawing: 'Invented material', materialConsidered: null, pricePerKg: '3.0000', specificGravity: '7.8500', scrapRate: '0.5000', deletedAt: '2026-12-01T10:00:00.000000Z' },
      ],
      treatments: [{ id: TREATMENT_ONE, name: 'Invented treatment' }],
      exchangeRates: [{ currency: 'EUR', inrValue: '4.0000' }],
    });
  });

  it('gives empty lists for empty tables (a new install holds no customer, no material and no rate)', async () => {
    const empty = canned({ process_items: [], customer_rates: [], materials: [], treatments: [], exchange_rates: [] });
    const snapshot = await createMasterSnapshotRepository(fakeDb(empty).db).readMasterSnapshot();
    expect(snapshot).toEqual({ formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION, processItems: [], customerRates: [], materials: [], treatments: [], exchangeRates: [] });
  });

  it('refuses a row of a shape it does not know, so a column added later cannot slip into a snapshot unseen', async () => {
    const extra = canned({ treatments: [{ id: TREATMENT_ONE, name: 'Invented treatment', isSystem: false }] });
    await expect(createMasterSnapshotRepository(fakeDb(extra).db).readMasterSnapshot()).rejects.toThrow();
  });

  it('refuses a decimal that arrived as a number, because a snapshot holds the text the database stores', async () => {
    const number = canned({ exchange_rates: [{ currency: 'EUR', inrValue: 4 }] });
    await expect(createMasterSnapshotRepository(fakeDb(number).db).readMasterSnapshot()).rejects.toThrow();
  });
});
