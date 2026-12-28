import { INVENTED_MATERIAL } from '../perf/load/plan';

import { idOf, type CalculationDatabase } from './calculation-database';
import { completePartInputs } from './complete-part';

/**
 * Many materials that a revert removes (AQP-689, PRF-01 of the final CR-03 review): added after a checkpoint, so the revert to it takes them away again, and each named by one part of a new Approved estimate, so the
 * preview counts that estimate as locked. No open estimate names them: the revert would be refused. Every name and figure is invented (ADR-014).
 */
export async function addRemovedMaterials(db: CalculationDatabase, count: number): Promise<ReadonlyArray<string>> {
  const names = Array.from({ length: count }, (_, index) => `Invented removed material ${String(index + 1)}`);
  const { rows } = await db.owner.query<{ id: string }>(
    'INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) SELECT n, n, $2::numeric, $3::numeric, $4::numeric FROM unnest($1::text[]) AS n RETURNING id::text AS id',
    [names, INVENTED_MATERIAL.pricePerKg, INVENTED_MATERIAL.specificGravity, INVENTED_MATERIAL.scrapRate],
  );
  const ids = rows.map((row) => row.id);
  const estimateId = await db.addEstimate({ status: 'APPROVED', engineer: true });
  await db.owner.query(
    `INSERT INTO estimate_nodes (id, estimate_id, parent_id, sort_index, node_kind, inputs)
     SELECT gen_random_uuid(), $1::uuid, NULL, t.place - 1, 'PART', jsonb_set($2::jsonb, ARRAY[$3::text], to_jsonb(t.material))
     FROM unnest($4::text[]) WITH ORDINALITY AS t(material, place)`,
    [estimateId, JSON.stringify(completePartInputs()), idOf('E'), ids],
  );
  return ids;
}

/** After a revert has removed them: makes them materials added since the checkpoint again. */
export async function restoreRemovedMaterials(db: CalculationDatabase, ids: ReadonlyArray<string>): Promise<void> {
  const { rowCount } = await db.owner.query('UPDATE materials SET deleted_at = NULL WHERE id = ANY($1::uuid[])', [ids]);
  if (rowCount !== ids.length) throw new Error('Not every removed material was brought back.');
}
