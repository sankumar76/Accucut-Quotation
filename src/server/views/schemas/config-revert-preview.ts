import { z } from 'zod';

import { REFUSAL_ROWS_LIMIT } from '../../../lib/config/revert-plan-types';

/**
 * The answer of `GET /api/v1/config/checkpoints/{id}/revert-preview` (CR-03, AQP-672 C3-3b; ADR-022 Addendum 1 points 1, 2 and 5; AC-C33b-3, AC-C33b-8). A strict object at every level, so a key that is not named is an
 * error and never reaches a client. **Restricted, for the Admin alone**: the answer holds names, numbers of versions, counts and one opaque hash, never a rate, price, default, formula, exchange rate or snapshot
 * content (NFR-002, NFR-036). There is no key here that could hold one. The path parameter is the checkpoint's ID, `checkpointIdParamsSchema` of `config-checkpoints.ts`; the preview has no query and no body.
 *
 * `masterState` is **an opaque identity**: 64 lower-case hexadecimal digits that the screen never shows or parses and that nothing logs; the revert sends it back as its base. `masters` and `estimates` are null for a
 * configuration only checkpoint, and also for an outcome that is not `ready` (the plan holds no counts then, and the dialog shows the refusal or the one line). `refusals` is non-null only when `outcome` is `refused`.
 */

const count = z.number().int().min(0);
const listCounts = z.strictObject({ changed: count, added: count, removed: count });

/** A group of refusals as the revert's 422 shows it: how many there are, and at most `REFUSAL_ROWS_LIMIT` of them by name. */
function refusalGroup<Row extends z.ZodType>(row: Row) {
  return z.strictObject({ total: count, rows: z.array(row).max(REFUSAL_ROWS_LIMIT).readonly() });
}

export const revertRefusalsSchema = z.strictObject({
  materialsInUse: refusalGroup(z.strictObject({ name: z.string().min(1), openEstimates: count })),
  nameCollisions: refusalGroup(z.strictObject({ list: z.enum(['process-items', 'materials', 'treatments']), name: z.string().min(1) })),
  fieldsWithoutRate: refusalGroup(z.strictObject({ letter: z.string().min(1), label: z.string() })),
});

export const revertPreviewAnswerSchema = z.strictObject({
  checkpoint: z.strictObject({ id: z.uuid(), name: z.string().min(1), scope: z.enum(['configuration-and-masters', 'configuration-only']) }),
  outcome: z.enum(['ready', 'nothing-to-revert', 'refused']),
  base: z.strictObject({ version: z.number().int().min(1), masterState: z.string().regex(/^[0-9a-f]{64}$/).nullable() }),
  configuration: z.strictObject({ copiedFrom: z.number().int().min(1), newVersion: z.number().int().min(1) }).nullable(),
  masters: z.strictObject({ processRates: listCounts, customerRates: listCounts, materials: listCounts, treatments: listCounts, exchangeRates: listCounts }).nullable(),
  estimates: z.strictObject({ draft: count, prepared: count, lockedBlocked: count }).nullable(),
  refusals: revertRefusalsSchema.nullable(),
});
