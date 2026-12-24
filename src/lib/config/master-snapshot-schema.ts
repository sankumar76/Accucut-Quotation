import { z } from 'zod';

import { MASTER_SNAPSHOT_FORMAT_VERSION, type MasterSnapshot } from './master-snapshot';

/**
 * Reads a stored master snapshot back (CR-03, AQP-671; ADR-022 Decision 1 point 6). The stored JSONB is trusted only after this: every key the shape names must be there with its type, a key it does not know is
 * refused (a strict object), and a `formatVersion` this code does not know is refused, never guessed at (`master-snapshot.ts`). A snapshot that fails is a corrupt row, so the caller treats it as an integrity
 * error (a 500 for the support person), not as a refusal for the Admin to act on. The messages name no value.
 */

const DECIMAL_TEXT = z.string().regex(/^\d+(\.\d+)?$/);

export const masterSnapshotSchema = z.strictObject({
  formatVersion: z.literal(MASTER_SNAPSHOT_FORMAT_VERSION),
  processItems: z.array(z.strictObject({ id: z.uuid(), name: z.string(), unit: z.string(), defaultValue: DECIMAL_TEXT })),
  customerRates: z.array(z.strictObject({ customerId: z.uuid(), rates: z.record(z.uuid(), DECIMAL_TEXT) })),
  materials: z.array(
    z.strictObject({
      id: z.uuid(),
      materialInDrawing: z.string(),
      materialConsidered: z.string().nullable(),
      pricePerKg: DECIMAL_TEXT,
      specificGravity: DECIMAL_TEXT,
      scrapRate: DECIMAL_TEXT,
      deletedAt: z.string().nullable(),
    }),
  ),
  treatments: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  exchangeRates: z.array(z.strictObject({ currency: z.string(), inrValue: DECIMAL_TEXT })),
});

/** The stored value as a `MasterSnapshot`, or a thrown `Error` that says the stored snapshot is not valid (and nothing about its content). */
export function parseStoredMasterSnapshot(value: unknown): MasterSnapshot {
  const parsed = masterSnapshotSchema.safeParse(value);
  if (!parsed.success) throw new Error('A stored master snapshot is not valid.');
  return parsed.data;
}
