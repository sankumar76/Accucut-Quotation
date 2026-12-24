import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashMasterSnapshot } from '@/lib/config/master-snapshot-hash';
import type { MasterSnapshot } from '@/lib/config/master-snapshot';
import { createMasterSnapshotRepository, type MasterSnapshotRepository } from '@/server/repositories/master-snapshot-repository';
import { createTransactionRunner, type TransactionRunner } from '@/server/repositories/transaction';

import { insertPersonAsOwner } from '../../support/audit-database';
import { type AuthDatabase, openAuthDatabase } from '../../support/auth-database';
import { defined } from '../../support/defined';

/**
 * AQP-670 AC-C32-1 (ADR-022 Addendum 2 point 3) against real PostgreSQL, as the runtime role: `upsertMasterSnapshot` stores a state once, keyed by the hash of its content, and returns the row's ID for a state it holds
 * already (also when two requests race for a new one). It runs on the caller's transaction, so a rolled-back save leaves no row. Every value is invented.
 */

let db: AuthDatabase;
let snapshots: MasterSnapshotRepository;
let transactions: TransactionRunner;
let adminId = '';

const ITEM_ONE = '00000000-0000-4000-8000-0000000000a1';
const stateWith = (value: string): MasterSnapshot => ({
  formatVersion: 1,
  processItems: [{ id: ITEM_ONE, name: 'Invented upsert item', unit: 'per piece', defaultValue: value }],
  customerRates: [],
  materials: [],
  treatments: [],
  exchangeRates: [],
});

const rows = async () => (await db.owner.query<{ id: string; content_hash: string; snapshot: unknown; created_by: string }>('SELECT id::text, content_hash, snapshot, created_by::text FROM master_snapshots ORDER BY created_at')).rows;
const countRows = async (): Promise<number> => (await rows()).length;

beforeAll(async () => {
  db = await openAuthDatabase();
  snapshots = createMasterSnapshotRepository(db.prisma);
  transactions = createTransactionRunner(db.prisma);
  adminId = await insertPersonAsOwner(db, 'Upsert Admin', 'ADMIN');
}, 120_000);

afterAll(async () => {
  await db.close();
});

describe('upsertMasterSnapshot', () => {
  it('stores a new state with the hash of its content and the saver, and returns its ID', async () => {
    const state = stateWith('1.0000');
    const { id } = await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, state, adminId));
    const stored = defined((await rows()).find((row) => row.id === id));
    expect(stored.content_hash).toBe(hashMasterSnapshot(state));
    expect(stored.snapshot).toEqual(state);
    expect(stored.created_by).toBe(adminId);
  });

  it('returns the ID of the row a state already has, and stores no second row, whoever saves it', async () => {
    const state = stateWith('2.0000');
    const first = await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, state, adminId));
    const before = await countRows();
    const otherAdmin = await insertPersonAsOwner(db, 'Upsert Other Person', 'LEAD');
    const second = await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, stateWith('2.0000'), otherAdmin));
    expect(second.id).toBe(first.id);
    expect(await countRows()).toBe(before);
    expect(defined((await rows()).find((row) => row.id === first.id)).created_by).toBe(adminId);
  });

  it('stores a different state as a different row', async () => {
    const one = await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, stateWith('3.0000'), adminId));
    const other = await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, stateWith('3.0001'), adminId));
    expect(other.id).not.toBe(one.id);
  });

  it('leaves no row when the caller rolls back, and the next save of the state stores it again', async () => {
    const state = stateWith('4.0000');
    const before = await countRows();
    await expect(
      transactions.run(async (tx) => {
        await snapshots.upsertMasterSnapshot(tx, state, adminId);
        throw new Error('invented refusal after the snapshot');
      }),
    ).rejects.toThrow('invented refusal');
    expect(await countRows()).toBe(before);
    await transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, state, adminId));
    expect(await countRows()).toBe(before + 1);
  });

  it('answers one ID to two requests that race for a new state, and stores one row', async () => {
    const state = stateWith('5.0000');
    const before = await countRows();
    const [left, right] = await Promise.all([
      transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, state, adminId)),
      transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, state, adminId)),
    ]);
    expect(left.id).toBe(right.id);
    expect(await countRows()).toBe(before + 1);
  });

  it('is refused for a person who does not exist (the saver is a user), and stores nothing', async () => {
    const before = await countRows();
    await expect(transactions.run((tx) => snapshots.upsertMasterSnapshot(tx, stateWith('6.0000'), '00000000-0000-4000-8000-00000000dead'))).rejects.toThrow();
    expect(await countRows()).toBe(before);
  });
});
