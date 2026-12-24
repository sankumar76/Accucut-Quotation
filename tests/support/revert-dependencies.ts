import type { Client } from 'pg';

import type { PrismaClient } from '../../src/server/repositories/prisma-client';
import { automaticCheckpointName } from '../../src/lib/config/auto-checkpoint-name';
import { createMasterRevertRepository } from '../../src/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '../../src/server/repositories/master-snapshot-repository';
import type { TransactionRunner } from '../../src/server/repositories/transaction';
import type { ConfigCheckpointDependencies } from '../../src/server/services/config-checkpoint-service';

/**
 * The master-data dependencies of the checkpoint service over a real database (CR-03, AQP-671), for the integration tests that build the service themselves: the revert's own repository (the table locks and the
 * set-based apply), the snapshot builder and writer (C3-1b and C3-2: `upsertMasterSnapshot` is the one writer of `master_snapshots`), and the automatic checkpoint's name.
 */
export function revertDependenciesOver(db: PrismaClient): Pick<ConfigCheckpointDependencies, 'masterRevert' | 'snapshots' | 'nameAutomaticCheckpoint'> {
  return {
    masterRevert: createMasterRevertRepository(db),
    snapshots: createMasterSnapshotRepository(db),
    nameAutomaticCheckpoint: automaticCheckpointName,
  };
}

/** What `saveMasterCheckpointByHand` needs of a test database: the runtime pool and runner, and the owner's connection. */
export interface CheckpointDatabase {
  readonly prisma: PrismaClient;
  readonly transactions: TransactionRunner;
  readonly owner: Pick<Client, 'query'>;
}

/**
 * The checkpoint of C3-2's save, made by hand until that save is on this branch: today's masters stored by hash in one transaction, then a checkpoint on the latest configuration version that
 * names them. Returns the checkpoint's ID.
 */
export async function saveMasterCheckpointByHand(db: CheckpointDatabase, createdBy: string, name: string): Promise<string> {
  const dependencies = revertDependenciesOver(db.prisma);
  const { id: snapshotId } = await db.transactions.run(async (tx) => dependencies.snapshots.upsertMasterSnapshot(tx, await dependencies.snapshots.readMasterSnapshot(tx), createdBy));
  const { rows } = await db.owner.query<{ id: string }>(
    `INSERT INTO config_checkpoints (name, config_version_id, created_by, master_snapshot_id)
     SELECT $1::text, id, $2::uuid, $3::uuid FROM config_versions ORDER BY number DESC LIMIT 1 RETURNING id::text AS id`,
    [name, createdBy, snapshotId],
  );
  const row = rows[0];
  if (row === undefined) throw new Error('The checkpoint was not stored.');
  return row.id;
}
