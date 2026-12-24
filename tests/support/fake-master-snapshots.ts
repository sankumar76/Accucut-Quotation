import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot } from '../../src/lib/config/master-snapshot';
import { hashMasterSnapshot } from '../../src/lib/config/master-snapshot-hash';
import type { MasterSnapshotRepository } from '../../src/server/repositories/master-snapshot-repository';

/**
 * An in-memory `MasterSnapshotRepository` for the tests that run the real checkpoint service or routes without a database (CR-03, AQP-670). The master data "today" is a value a test sets (`today`), the builder returns
 * it, and `upsertMasterSnapshot` behaves as the table does: one row per distinct content hash, the existing ID for a state already held. Every value is invented.
 */

export interface FakeMasterSnapshotRepository extends MasterSnapshotRepository {
  /** The master data the builder reads now; a test replaces it to "change a rate". */
  today: MasterSnapshot;
  /** The rows as stored, by hash. */
  readonly stored: Map<string, { readonly id: string; readonly snapshot: MasterSnapshot; readonly createdBy: string }>;
  /** The hash of the stored row with this ID, or `null`: what a join to the table gives the checkpoint repository. */
  hashOf(id: string): string | null;
  /** How many times each method was called. */
  readonly calls: { reads: number; upserts: number };
}

/** A small valid state; `rate` changes its hash. */
export function inventedMasterState(rate = '1.0000'): MasterSnapshot {
  return {
    formatVersion: MASTER_SNAPSHOT_FORMAT_VERSION,
    processItems: [{ id: '00000000-0000-4000-8000-0000000000a1', name: 'Invented fake item', unit: 'per piece', defaultValue: rate }],
    customerRates: [],
    materials: [],
    treatments: [],
    exchangeRates: [],
  };
}

export function createFakeMasterSnapshotRepository(today: MasterSnapshot = inventedMasterState()): FakeMasterSnapshotRepository {
  const stored = new Map<string, { id: string; snapshot: MasterSnapshot; createdBy: string }>();
  const calls = { reads: 0, upserts: 0 };
  const fake: FakeMasterSnapshotRepository = {
    today,
    stored,
    calls,
    hashOf: (id) => [...stored.entries()].find(([, row]) => row.id === id)?.[0] ?? null,
    readMasterSnapshot: () => {
      calls.reads += 1;
      return Promise.resolve(fake.today);
    },
    upsertMasterSnapshot: (_tx, snapshot, createdBy) => {
      calls.upserts += 1;
      const hash = hashMasterSnapshot(snapshot);
      const existing = stored.get(hash);
      if (existing !== undefined) return Promise.resolve({ id: existing.id });
      const id = `00000000-0000-4000-8000-0eee${String(stored.size + 1).padStart(8, '0')}`;
      stored.set(hash, { id, snapshot, createdBy });
      return Promise.resolve({ id });
    },
  };
  return fake;
}
