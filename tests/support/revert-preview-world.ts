import { randomUUID } from 'node:crypto';

import type { RevertChangedKeys } from '../../src/lib/config/revert-plan-types';

import { idOf, type CalculationDatabase } from './calculation-database';
import { completePartInputs } from './complete-part';
import { defined } from './defined';

/**
 * Invented estimates for the tests of the revert preview's estimate counts (CR-03, AQP-672 AC-C33b-4): each is made by SQL as the owner, with the exact `master_snapshot` the test chooses, so the key a statement
 * must find (a customer, a rate, a material, an exchange rate) is known and nothing is read back from a real calculation's figures. Every ID is random and every name invented (ADR-014); no value is a rate.
 */

/** The shape of `calculations.master_snapshot` the statements read: the customer, the rates and materials used (by ID), and the two exchange rates (a value, or null for "not set"). IDs only; the values are placeholders. */
export interface PlantedSnapshot {
  readonly customerId: string;
  readonly rateIds: ReadonlyArray<string>;
  readonly materialIds: ReadonlyArray<string>;
  readonly usd: string | null;
  readonly eur: string | null;
}

export function snapshotJson(snapshot: PlantedSnapshot): string {
  return JSON.stringify({
    customer: { id: snapshot.customerId, name: 'Invented Customer' },
    rates: snapshot.rateIds.map((id) => ({ id, name: 'Invented rate', value: '1.0000' })),
    materials: snapshot.materialIds.map((id) => ({ id, materialInDrawing: 'Invented plate', materialConsidered: null, pricePerKg: '1.0000', specificGravity: '1.0000', scrapRate: '1.0000' })),
    exchangeRates: { usd: snapshot.usd, eur: snapshot.eur },
  });
}

/** The snapshot a real calculation of this estimate stored (the latest one), parsed, so a test can reuse its IDs. */
export async function storedSnapshotOf(db: CalculationDatabase, estimateId: string): Promise<{ customer: { id: string }; rates: Array<{ id: string }>; materials: Array<{ id: string }> }> {
  const { rows } = await db.owner.query<{ snapshot: { customer: { id: string }; rates: Array<{ id: string }>; materials: Array<{ id: string }> } }>(
    'SELECT c.master_snapshot AS snapshot FROM estimates e JOIN calculations c ON c.id = e.current_calculation_id WHERE e.id = $1::uuid',
    [estimateId],
  );
  return defined(rows[0]).snapshot;
}

/**
 * A new estimate in `status` (Draft or Prepared) whose latest calculation holds `snapshot`. `templateEstimateId` is a calculated estimate whose record is copied for everything but the snapshot. `earlier`, when given, is
 * an older calculation of the same estimate with another snapshot, to show that only the latest counts.
 */
export async function plantOpenEstimate(
  db: CalculationDatabase,
  options: { readonly status: 'DRAFT' | 'PREPARED'; readonly snapshot: PlantedSnapshot; readonly templateEstimateId: string; readonly earlier?: PlantedSnapshot },
): Promise<string> {
  const estimateId = await db.addEstimate({ status: options.status, engineer: true });
  const insert = async (snapshot: PlantedSnapshot, at: string): Promise<string> => {
    const { rows } = await db.owner.query<{ id: string }>(
      `INSERT INTO calculations (estimate_id, config_version_id, inputs_revision, master_snapshot, product_values, created_by, created_at)
       SELECT $1::uuid, c.config_version_id, c.inputs_revision, $2::jsonb, c.product_values, c.created_by, $3::timestamptz
       FROM estimates e JOIN calculations c ON c.id = e.current_calculation_id WHERE e.id = $4::uuid
       RETURNING id::text AS id`,
      [estimateId, snapshotJson(snapshot), at, options.templateEstimateId],
    );
    return defined(rows[0]).id;
  };
  if (options.earlier !== undefined) await insert(options.earlier, '2026-01-01T00:00:00Z');
  const latest = await insert(options.snapshot, '2026-01-02T00:00:00Z');
  await db.owner.query('UPDATE estimates SET current_calculation_id = $2::uuid WHERE id = $1::uuid', [estimateId, latest]);
  return estimateId;
}

/** An Approved or Quoted estimate with one part that names `materialIds`, as the part form stores a material: by ID, in the inputs. No calculation is needed: the locked count reads the parts. */
export async function plantLockedEstimate(db: CalculationDatabase, options: { readonly status: 'APPROVED' | 'QUOTED' | 'DRAFT' | 'PREPARED'; readonly materialIds: ReadonlyArray<string> }): Promise<string> {
  const stored = options.status === 'QUOTED' ? 'APPROVED' : options.status;
  const estimateId = await db.addEstimate({ status: stored, engineer: true });
  let parent: string | null = null;
  for (const materialId of options.materialIds) parent = await db.addPart(estimateId, { parentId: parent, sortIndex: 0, inputs: { ...completePartInputs(), [idOf('E')]: materialId } });
  if (options.status === 'QUOTED') await db.owner.query("UPDATE estimates SET status = 'QUOTED', quoted_at = now(), quoted_by = $2::uuid WHERE id = $1::uuid", [estimateId, db.personId]);
  return estimateId;
}

/** The keys of a revert as the plan holds them, from plain lists. */
export function keysOf(options: { cells?: ReadonlyArray<readonly [string, string]>; materials?: ReadonlyArray<string>; removed?: ReadonlyArray<string>; currencies?: ReadonlyArray<string> }): RevertChangedKeys {
  const customerRates = new Map<string, Set<string>>();
  for (const [customerId, itemId] of options.cells ?? []) customerRates.set(customerId, (customerRates.get(customerId) ?? new Set<string>()).add(itemId));
  return { customerRates, materials: new Set(options.materials ?? []), removedMaterials: new Set(options.removed ?? []), exchangeRates: new Set(options.currencies ?? []) };
}

/** A UUID no row has. */
export const unusedId = (): string => randomUUID();
