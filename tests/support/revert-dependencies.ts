import type { Client } from 'pg';

import type { PrismaClient } from '../../src/server/repositories/prisma-client';
import { automaticCheckpointName } from '../../src/lib/config/auto-checkpoint-name';
import { hashMasterSnapshot } from '../../src/lib/config/master-snapshot-hash';
import { createMasterRevertRepository } from '../../src/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '../../src/server/repositories/master-snapshot-repository';
import { clientFor, type TransactionRunner } from '../../src/server/repositories/transaction';
import type { ConfigCheckpointDependencies } from '../../src/server/services/config-checkpoint-service';

/**
 * The master-data dependencies of the checkpoint service over a real database (CR-03, AQP-671), for the integration tests that build the service themselves: the revert's own repository (the table locks and the
 * set-based apply), the snapshot builder, the automatic checkpoint's name, and the one writer of `master_snapshots`.
 *
 * `snapshots` is a stand-in until C3-2's `upsertMasterSnapshot` is on this branch: it runs the same statement (insert by content hash, `ON CONFLICT DO NOTHING`, read the row that was there) in the caller's transaction.
 * It lives under `tests/`, so the source scan of DL-957 C7 (which reads `src/`) still sees exactly two writers.
 */
export function revertDependenciesOver(db: PrismaClient): Pick<ConfigCheckpointDependencies, 'masterRevert' | 'masterSnapshots' | 'snapshots' | 'nameAutomaticCheckpoint'> {
  return {
    masterRevert: createMasterRevertRepository(db),
    masterSnapshots: createMasterSnapshotRepository(db),
    nameAutomaticCheckpoint: automaticCheckpointName,
    snapshots: {
      async upsertMasterSnapshot(tx, snapshot, createdBy) {
        const client = clientFor(db, tx);
        const contentHash = hashMasterSnapshot(snapshot);
        const content = JSON.stringify(snapshot);
        const inserted = await client.$queryRaw<Array<{ id: string }>>`
          INSERT INTO master_snapshots (content_hash, snapshot, created_by)
          VALUES (${contentHash}::text, ${content}::jsonb, ${createdBy}::uuid)
          ON CONFLICT (content_hash) DO NOTHING
          RETURNING id::text AS "id"`;
        const stored = inserted[0] ?? (await client.$queryRaw<Array<{ id: string }>>`SELECT id::text AS "id" FROM master_snapshots WHERE content_hash = ${contentHash}::text`)[0];
        if (stored === undefined) throw new Error('The master snapshot could not be stored.');
        return { id: stored.id };
      },
    },
  };
}

/** What `saveMasterCheckpointByHand` needs of a test database: the runtime pool and runner, and the owner's connection. */
export interface CheckpointDatabase {
  readonly prisma: PrismaClient;
  readonly transactions: TransactionRunner;
  readonly owner: Pick<Client, 'query'>;
}

/**
 * The checkpoint of C3-2's save, made by hand until that save is on this branch: today's masters stored by hash in one transaction (the stand-in above), then a checkpoint on the latest configuration version that
 * names them. Returns the checkpoint's ID.
 */
export async function saveMasterCheckpointByHand(db: CheckpointDatabase, createdBy: string, name: string): Promise<string> {
  const dependencies = revertDependenciesOver(db.prisma);
  const { id: snapshotId } = await db.transactions.run(async (tx) => dependencies.snapshots.upsertMasterSnapshot(tx, await dependencies.masterSnapshots.readMasterSnapshot(tx), createdBy));
  const { rows } = await db.owner.query<{ id: string }>(
    `INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id)
     SELECT $1::text, id, $2::uuid, $3::uuid FROM config_versions ORDER BY number DESC LIMIT 1 RETURNING id::text AS id`,
    [name, createdBy, snapshotId],
  );
  const row = rows[0];
  if (row === undefined) throw new Error('The checkpoint was not stored.');
  return row.id;
}
