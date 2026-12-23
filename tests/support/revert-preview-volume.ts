import { createPasswordHasher } from '../../src/server/auth/password-hasher';
import { systemClock } from '../../src/lib/time';
import { createConfigCheckpointRepository } from '../../src/server/repositories/config-checkpoint-repository';
import { createConfigRepository } from '../../src/server/repositories/config-repository';
import { createMasterRevertRepository } from '../../src/server/repositories/master-revert-repository';
import { createMasterSnapshotRepository } from '../../src/server/repositories/master-snapshot-repository';
import { createRevertPreviewRepository } from '../../src/server/repositories/revert-preview-repository';
import { createConfigCheckpointService, type ConfigCheckpointService } from '../../src/server/services/config-checkpoint-service';
import type { ConfigEditCaller } from '../../src/server/services/config-edit-service';
import { createConfigRevertPreviewService, type ConfigRevertPreviewService } from '../../src/server/services/config-revert-preview-service';
import { createConfigVersionCache } from '../../src/server/services/config-service';
import { createStepUpService } from '../../src/server/services/step-up-service';
import { CHANGED_RATE, customerName, customerShortName, INVENTED_EXCHANGE_RATES, INVENTED_MATERIAL, INVENTED_RATE, materialName, processItemName, treatmentName } from '../perf/load/plan';

import { calculatedEstimateOf, openApprovedWorld, type ApprovedWorld } from './approved-world';
import { KEY_SECRET } from './audit-database';
import { addTree500Estimate } from './calculate-tree';
import { idOf, type CalculationDatabase } from './calculation-database';
import { createTestHasher } from './builders/user';
import { defined } from './defined';
import { revertDependenciesOver, saveMasterCheckpointByHand } from './revert-dependencies';
import { plantOpenEstimate } from './revert-preview-world';

/**
 * The world of the revert preview's volume tests (CR-03, AQP-672 AC-C33b-7, NFR-011, NFR-033), shared by the one in the pull-request path (`tests/integration/config/checkpoint-revert-preview-volume.test.ts`, the `light` seed, a
 * regression bound) and the one that judges NFR-033 (`tests/perf/checkpoint-revert-preview-500x50.test.ts`, the `verdict` seed). A throwaway database as the runtime role, a checkpoint of the masters as they are, and then
 * **everything the revert disturbs**: every customer's cell and every default; one material added (named by no estimate); one material deleted; a two-name swap in the materials, the treatments and the Process Master; one
 * treatment added; both exchange rates changed. Every name and figure is invented (ADR-014), from the load check's own `plan.ts`.
 *
 * `light`: 500 customers x 50 items (25,000 cells) and 200 open estimates with no parts, so the join of the grouped estimate statement has real work.
 * `verdict` (ADR-022 Addendum 3 point 7e; test strategy 8.3): the same, plus 200 materials and 50 Treatment / Color entries, **25 open estimates (Draft and Prepared) and 5 Approved and 5 Quoted ones, each with the `tree500`
 * parts** (500 each, 17,500 `estimate_nodes` rows), every estimate naming one of the 200 materials, and the production password-hash cost for the Admin and the step-up service. The parts are cloned set-based from one built tree.
 */

export const VOLUME_CUSTOMERS = 500;
export const VOLUME_ITEMS = 50;
export const VOLUME_PASSWORD = 'Tn4#vLm8@Qz-pvolume';

export type VolumeSeed = 'light' | 'verdict';

const LIGHT_OPEN_ESTIMATES = 200;
const VERDICT_OPEN_ESTIMATES = 25;
const VERDICT_LOCKED_EACH = 5;
const VERDICT_MATERIALS = 200;
const VERDICT_TREATMENTS = 50;

export interface PreviewVolume {
  readonly world: ApprovedWorld;
  readonly preview: ConfigRevertPreviewService;
  readonly checkpoints: ConfigCheckpointService;
  readonly admin: ConfigEditCaller;
  /** The checkpoint of the masters before they were changed. */
  readonly baseline: string;
  /** The open (Draft and Prepared) estimates with a calculation that the preview must find. */
  readonly openEstimates: number;
}

/** One statement per depth, so a part's parent is always there first (the trigger `parent_in_same_estimate` reads it). Gives each target estimate the template's whole tree, the part's material replaced. */
async function cloneTrees(db: CalculationDatabase, templateEstimateId: string, targets: ReadonlyArray<{ readonly estimateId: string; readonly materialId: string }>): Promise<void> {
  await db.owner.query('CREATE TEMP TABLE clone_map (eid uuid, material uuid, old_id uuid, new_id uuid, depth int)');
  await db.owner.query(
    `INSERT INTO clone_map
     WITH RECURSIVE tree AS (
       SELECT id, parent_id, 0 AS depth FROM estimate_nodes WHERE estimate_id = $1::uuid AND parent_id IS NULL
       UNION ALL SELECT n.id, n.parent_id, t.depth + 1 FROM estimate_nodes n JOIN tree t ON n.parent_id = t.id)
     SELECT x.eid, x.mid, t.id, gen_random_uuid(), t.depth FROM unnest($2::uuid[], $3::uuid[]) AS x(eid, mid) CROSS JOIN tree t`,
    [templateEstimateId, targets.map((target) => target.estimateId), targets.map((target) => target.materialId)],
  );
  const { rows } = await db.owner.query<{ deepest: number }>('SELECT max(depth)::int AS deepest FROM clone_map');
  for (let depth = 0; depth <= defined(rows[0]).deepest; depth += 1) {
    await db.owner.query(
      `INSERT INTO estimate_nodes (id, estimate_id, parent_id, sort_index, inputs, node_kind)
       SELECT m.new_id, m.eid, pm.new_id, n.sort_index, jsonb_set(n.inputs, ARRAY[$2::text], to_jsonb(m.material::text)), n.node_kind
       FROM clone_map m JOIN estimate_nodes n ON n.id = m.old_id LEFT JOIN clone_map pm ON pm.eid = m.eid AND pm.old_id = n.parent_id
       WHERE m.depth = $1::int`,
      [depth, idOf('E')],
    );
  }
  await db.owner.query('DROP TABLE clone_map');
}

async function swapNames(db: CalculationDatabase, table: 'materials' | 'treatments' | 'process_items', column: string, first: string, second: string): Promise<void> {
  const { rows } = await db.owner.query<{ id: string; name: string }>(`SELECT id::text AS id, ${column} AS name FROM ${table} WHERE id IN ($1::uuid, $2::uuid)`, [first, second]);
  const firstName = defined(rows.find((row) => row.id === first)).name;
  const secondName = defined(rows.find((row) => row.id === second)).name;
  await db.owner.query(`UPDATE ${table} SET ${column} = 'Invented swap holder' WHERE id = $1::uuid`, [first]);
  await db.owner.query(`UPDATE ${table} SET ${column} = $2::text WHERE id = $1::uuid`, [second, firstName]);
  await db.owner.query(`UPDATE ${table} SET ${column} = $2::text WHERE id = $1::uuid`, [first, secondName]);
}

export async function openPreviewVolume(seed: VolumeSeed): Promise<PreviewVolume> {
  const verdict = seed === 'verdict';
  const world = await openApprovedWorld();
  const { db } = world;
  const prisma = db.prisma;
  const cache = createConfigVersionCache();
  const preview = createConfigRevertPreviewService({
    configurations: createConfigRepository(prisma),
    checkpoints: createConfigCheckpointRepository(prisma),
    masters: db.masterRepository,
    masterRevert: createMasterRevertRepository(prisma),
    masterSnapshots: createMasterSnapshotRepository(prisma),
    previews: createRevertPreviewRepository(prisma),
    transactions: db.transactions,
    cache,
  });
  // The verdict seed uses the production password-hash cost (point 7e (4)); the light one the cheap test cost.
  const hasher = verdict ? createPasswordHasher() : createTestHasher();
  const stepUp = createStepUpService({ users: db.users, throttles: db.throttles, hasher, clock: systemClock, keySecret: KEY_SECRET });
  const checkpoints = createConfigCheckpointService({
    configurations: createConfigRepository(prisma),
    checkpoints: createConfigCheckpointRepository(prisma),
    masters: db.masterRepository,
    ...revertDependenciesOver(prisma),
    stepUp,
    transactions: db.transactions,
    audit: db.audit,
    cache,
  });
  await db.owner.query('UPDATE users SET password_hash = $1 WHERE id = $2::uuid', [await hasher.hash(VOLUME_PASSWORD), world.admin.actorId]);
  const admin: ConfigEditCaller = { user: { id: world.admin.actorId, name: world.admin.actorLabel, role: 'ADMIN' }, requestId: 'req-0000a0a0' };

  // The planning volume (NFR-011): 500 customers, 50 Process Master items in all (the migration's 15 and the rest), and a cell for each pair.
  const { rows: counted } = await db.owner.query<{ n: number }>('SELECT count(*)::int AS n FROM process_items');
  const seeded = defined(counted[0]).n;
  const itemNames = Array.from({ length: VOLUME_ITEMS - seeded }, (_, index) => processItemName(index + 1));
  await db.owner.query("INSERT INTO process_items (name, unit, default_value) SELECT unnest($1::text[]), 'unit', $2::numeric", [itemNames, INVENTED_RATE]);
  const customerNames = Array.from({ length: VOLUME_CUSTOMERS }, (_, index) => customerName(index + 1));
  const shortNames = Array.from({ length: VOLUME_CUSTOMERS }, (_, index) => customerShortName(index + 1));
  await db.owner.query('INSERT INTO customers (name, short_name) SELECT * FROM unnest($1::text[], $2::text[])', [customerNames, shortNames]);
  await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) SELECT c.id, p.id, p.default_value FROM customers c CROSS JOIN process_items p WHERE c.name = ANY($1::text[]) ON CONFLICT DO NOTHING', [customerNames]);
  const customerIds = (await db.owner.query<{ id: string }>('SELECT id::text AS id FROM customers WHERE name = ANY($1::text[]) ORDER BY name', [customerNames])).rows.map((row) => row.id);
  const itemIds = (await db.owner.query<{ id: string }>('SELECT id::text AS id FROM process_items ORDER BY name LIMIT 3')).rows.map((row) => row.id);

  const materialNames = Array.from({ length: VERDICT_MATERIALS }, (_, index) => materialName(index + 1));
  let materialIds: string[] = [];
  if (verdict) {
    await db.owner.query(
      'INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) SELECT n, n, $2::numeric, $3::numeric, $4::numeric FROM unnest($1::text[]) AS n',
      [materialNames, INVENTED_MATERIAL.pricePerKg, INVENTED_MATERIAL.specificGravity, INVENTED_MATERIAL.scrapRate],
    );
    await db.owner.query('INSERT INTO treatments (name) SELECT unnest($1::text[])', [Array.from({ length: VERDICT_TREATMENTS }, (_, index) => treatmentName(index + 1))]);
    materialIds = (await db.owner.query<{ id: string }>('SELECT id::text AS id FROM materials WHERE material_in_drawing = ANY($1::text[]) ORDER BY material_in_drawing', [materialNames])).rows.map((row) => row.id);
  }

  // The estimates. Each open one's latest calculation names a customer of the volume, three items, and (verdict) one of the first 190 materials; the last ten materials are for the deleted and swapped ones.
  const calculated = await calculatedEstimateOf(world);
  const openCount = verdict ? VERDICT_OPEN_ESTIMATES : LIGHT_OPEN_ESTIMATES;
  const spread = (index: number): string => defined(materialIds[index % (VERDICT_MATERIALS - 10)]);
  const open: Array<{ estimateId: string; materialId: string }> = [];
  for (let index = 0; index < openCount; index += 1) {
    const materialId = verdict ? spread(index) : '';
    const estimateId = await plantOpenEstimate(db, {
      status: index % 2 === 0 ? 'PREPARED' : 'DRAFT',
      templateEstimateId: calculated.estimateId,
      snapshot: { customerId: defined(customerIds[index]), rateIds: itemIds, materialIds: verdict ? [materialId] : [], usd: INVENTED_EXCHANGE_RATES.usd, eur: INVENTED_EXCHANGE_RATES.eur },
    });
    open.push({ estimateId, materialId });
  }
  if (verdict) {
    const locked: Array<{ estimateId: string; materialId: string }> = [];
    for (let index = 0; index < VERDICT_LOCKED_EACH * 2; index += 1) {
      const estimateId = await db.addEstimate({ status: 'APPROVED', engineer: true });
      locked.push({ estimateId, materialId: spread(openCount + index) });
    }
    const template = await addTree500Estimate(db);
    await cloneTrees(db, template, [...open, ...locked]);
    for (const quoted of locked.slice(VERDICT_LOCKED_EACH)) {
      await db.owner.query("UPDATE estimates SET status = 'QUOTED', quoted_at = now(), quoted_by = $2::uuid WHERE id = $1::uuid", [quoted.estimateId, db.personId]);
    }
  }

  const baseline = await saveMasterCheckpointByHand(db, admin.user.id, 'Invented Preview Volume Baseline');

  // What the revert has to undo: every cell and default, and (verdict) the rest of point 7e (3).
  await db.owner.query('UPDATE customer_rates SET value = $1::numeric', [CHANGED_RATE]);
  await db.owner.query('UPDATE process_items SET default_value = $1::numeric', [CHANGED_RATE]);
  if (verdict) {
    await db.owner.query("INSERT INTO materials (material_in_drawing, material_considered, price_per_kg, specific_gravity, scrap_rate) VALUES ('Invented added material', 'Invented added material', $1::numeric, $2::numeric, $3::numeric)", [INVENTED_MATERIAL.pricePerKg, INVENTED_MATERIAL.specificGravity, INVENTED_MATERIAL.scrapRate]);
    await db.owner.query('UPDATE materials SET deleted_at = now() WHERE id = $1::uuid', [defined(materialIds[VERDICT_MATERIALS - 1])]);
    await swapNames(db, 'materials', 'material_in_drawing', defined(materialIds[VERDICT_MATERIALS - 2]), defined(materialIds[VERDICT_MATERIALS - 3]));
    const treatmentIds = (await db.owner.query<{ id: string }>('SELECT id::text AS id FROM treatments WHERE name = ANY($1::text[]) ORDER BY name LIMIT 2', [[treatmentName(1), treatmentName(2)]])).rows.map((row) => row.id);
    await swapNames(db, 'treatments', 'name', defined(treatmentIds[0]), defined(treatmentIds[1]));
    await swapNames(db, 'process_items', 'name', defined(itemIds[0]), defined(itemIds[1]));
    await db.owner.query("INSERT INTO treatments (name) VALUES ('Invented added treatment')");
    await db.owner.query('UPDATE exchange_rates SET inr_value = inr_value + 1');
  }
  return { world, preview, checkpoints, admin, baseline, openEstimates: openCount };
}
