/**
 * What a checkpoint's master data is (CR-03, AQP-669; ADR-022 Decision 1 point 6; sizing note section 2). One value of this type is stored as the JSONB `snapshot` of a `master_snapshots` row and identified by the SHA-256 of
 * its canonical JSON (`master-snapshot-hash.ts`). Class Restricted: it holds rates and prices, so it is read by server code for the Admin only (NFR-002, NFR-036) and is never logged or put in an answer.
 *
 * Rules that keep one state one hash:
 *  - every list is sorted by its ID (a currency for the exchange rates) by the reader, and the order is part of the value;
 *  - a decimal is the text PostgreSQL stores for its `Decimal(18,4)` column ("2.2500"), never a JavaScript number;
 *  - the explicit column list per master below is all it holds: no customer record, no contact data, no mail setting, no hidden or system row, and no `created_at` or `updated_at` (a stamp would make two equal states differ).
 */

/** The version of this shape. A reader that finds a number it does not know must refuse the snapshot, not guess. */
export const MASTER_SNAPSHOT_FORMAT_VERSION = 1;

export interface SnapshotProcessItem {
  readonly id: string;
  readonly name: string;
  readonly unit: string;
  readonly defaultValue: string;
}

/** One customer's own values, keyed by the Process Master item they belong to. The customer is named by ID only: no name, no contact detail. */
export interface SnapshotCustomerRates {
  readonly customerId: string;
  readonly rates: Readonly<Record<string, string>>;
}

export interface SnapshotMaterial {
  readonly id: string;
  readonly materialInDrawing: string;
  readonly materialConsidered: string | null;
  readonly pricePerKg: string;
  readonly specificGravity: string;
  readonly scrapRate: string;
  /** When the material was soft-deleted, as UTC text with microseconds ("2026-12-01T10:00:00.000000Z"); `null` for a live one. */
  readonly deletedAt: string | null;
}

export interface SnapshotTreatment {
  readonly id: string;
  readonly name: string;
}

export interface SnapshotExchangeRate {
  readonly currency: string;
  readonly inrValue: string;
}

export interface MasterSnapshot {
  readonly formatVersion: typeof MASTER_SNAPSHOT_FORMAT_VERSION;
  readonly processItems: ReadonlyArray<SnapshotProcessItem>;
  readonly customerRates: ReadonlyArray<SnapshotCustomerRates>;
  readonly materials: ReadonlyArray<SnapshotMaterial>;
  readonly treatments: ReadonlyArray<SnapshotTreatment>;
  readonly exchangeRates: ReadonlyArray<SnapshotExchangeRate>;
}
