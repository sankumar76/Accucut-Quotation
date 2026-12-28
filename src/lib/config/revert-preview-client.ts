import { ACCEPT_JSON, isRecord, sendJson, type Fetch, type Outcome } from '../api-client';

import type { CheckpointScope, ListCounts, NameCollision, RevertBase, RevertEstimateCounts, RevertMasterCounts, RevertRefusals } from './revert-plan-types';

/**
 * The browser's side of the revert preview (CR-03, AQP-674 C3-5; ADR-022 Addendum 1 point 1; `GET /api/v1/config/checkpoints/{id}/revert-preview`) and the readers of the counts that the revert's own answer shares
 * with it. The preview only reads: it asks no password, costs no try and writes nothing. Nothing here decides anything: whether the revert is ready, nothing to revert or refused, and every count and name, are the
 * server's; this file turns the answer into values the dialog can show. It has no zod (NFR-009). The answer holds names, version numbers, counts and one opaque identity, never a rate, price, formula or snapshot value
 * (NFR-002): `base.masterState` is kept only to be sent back as the revert's base, and is never shown, parsed or logged.
 */

export type { CheckpointScope, ListCounts, RevertBase, RevertEstimateCounts, RevertMasterCounts, RevertRefusals };

export type PreviewOutcome = 'ready' | 'nothing-to-revert' | 'refused';

/** What a revert would do to the fields and formulas: the version it copies and the version it makes. `null` when the target's fields and formulas equal today's (a master data only revert). */
export interface PreviewConfiguration {
  readonly copiedFrom: number;
  readonly newVersion: number;
}

export interface RevertPreview {
  readonly checkpoint: { readonly id: string; readonly name: string; readonly scope: CheckpointScope };
  readonly outcome: PreviewOutcome;
  readonly base: RevertBase;
  readonly configuration: PreviewConfiguration | null;
  /** `null` for a configuration only checkpoint, and for an outcome that is not `ready`. */
  readonly masters: RevertMasterCounts | null;
  readonly estimates: RevertEstimateCounts | null;
  /** Non-null only when `outcome` is `refused`. */
  readonly refusals: RevertRefusals | null;
}

const MASTER_STATE = /^[0-9a-f]{64}$/;
const isText = (value: unknown): value is string => typeof value === 'string';
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function readListCounts(value: unknown): ListCounts | null {
  if (!isRecord(value) || !isCount(value['changed']) || !isCount(value['added']) || !isCount(value['removed'])) return null;
  return { changed: value['changed'], added: value['added'], removed: value['removed'] };
}

/** The five lists of the master data as counts, or `null` when the value is `null` or not of that shape. Shared with the revert's answer. */
export function readMasterCounts(value: unknown): RevertMasterCounts | null {
  if (!isRecord(value)) return null;
  const processRates = readListCounts(value['processRates']);
  const customerRates = readListCounts(value['customerRates']);
  const materials = readListCounts(value['materials']);
  const treatments = readListCounts(value['treatments']);
  const exchangeRates = readListCounts(value['exchangeRates']);
  if (processRates === null || customerRates === null || materials === null || treatments === null || exchangeRates === null) return null;
  return { processRates, customerRates, materials, treatments, exchangeRates };
}

/** The numbers of Draft, Prepared and Approved-or-Quoted estimates, or `null`. Shared with the revert's answer. */
export function readEstimateCounts(value: unknown): RevertEstimateCounts | null {
  if (!isRecord(value) || !isCount(value['draft']) || !isCount(value['prepared']) || !isCount(value['lockedBlocked'])) return null;
  return { draft: value['draft'], prepared: value['prepared'], lockedBlocked: value['lockedBlocked'] };
}

function readGroup<Row>(value: unknown, readRow: (row: unknown) => Row | null): { readonly total: number; readonly rows: ReadonlyArray<Row> } | null {
  if (!isRecord(value) || !isCount(value['total']) || !Array.isArray(value['rows'])) return null;
  const rows = value['rows'].map(readRow);
  return rows.every((row): row is Row => row !== null) ? { total: value['total'], rows } : null;
}

/** The three refusal groups, or `null` when the value is not of that shape. Shared with the refusal of the revert itself, which carries the same groups (QLT-05 of issue 1213). */
export function readRefusals(value: unknown): RevertRefusals | null {
  if (!isRecord(value)) return null;
  const materialsInUse = readGroup(value['materialsInUse'], (row) => (isRecord(row) && isText(row['name']) && isCount(row['openEstimates']) ? { name: row['name'], openEstimates: row['openEstimates'] } : null));
  const nameCollisions = readGroup(value['nameCollisions'], (row): NameCollision | null => {
    if (!isRecord(row) || !isText(row['name'])) return null;
    const list = row['list'];
    return list === 'process-items' || list === 'materials' || list === 'treatments' ? { list, name: row['name'] } : null;
  });
  const fieldsWithoutRate = readGroup(value['fieldsWithoutRate'], (row) => (isRecord(row) && isText(row['letter']) && isText(row['label']) ? { letter: row['letter'], label: row['label'] } : null));
  if (materialsInUse === null || nameCollisions === null || fieldsWithoutRate === null) return null;
  return { materialsInUse, nameCollisions, fieldsWithoutRate };
}

function readPreview(body: unknown): RevertPreview | null {
  if (!isRecord(body)) return null;
  const { checkpoint, outcome, base, configuration } = body;
  if (!isRecord(checkpoint) || !isText(checkpoint['id']) || !isText(checkpoint['name'])) return null;
  const scope = checkpoint['scope'];
  if (scope !== 'configuration-and-masters' && scope !== 'configuration-only') return null;
  if (outcome !== 'ready' && outcome !== 'nothing-to-revert' && outcome !== 'refused') return null;
  if (!isRecord(base) || typeof base['version'] !== 'number' || !Number.isInteger(base['version'])) return null;
  const masterState = base['masterState'];
  if (!(masterState === null || (isText(masterState) && MASTER_STATE.test(masterState)))) return null;
  let copy: PreviewConfiguration | null = null;
  if (configuration !== null) {
    if (!isRecord(configuration) || !isCount(configuration['copiedFrom']) || !isCount(configuration['newVersion'])) return null;
    copy = { copiedFrom: configuration['copiedFrom'], newVersion: configuration['newVersion'] };
  }
  // `masters`, `estimates` and `refusals` are each null or of their shape: a value of the wrong shape is a failed read, not a crash.
  const masters = body['masters'] === null ? null : readMasterCounts(body['masters']);
  const estimates = body['estimates'] === null ? null : readEstimateCounts(body['estimates']);
  const refusals = body['refusals'] === null ? null : readRefusals(body['refusals']);
  if ((body['masters'] !== null && masters === null) || (body['estimates'] !== null && estimates === null) || (body['refusals'] !== null && refusals === null)) return null;
  if (outcome === 'refused' && refusals === null) return null;
  return { checkpoint: { id: checkpoint['id'], name: checkpoint['name'], scope }, outcome, base: { version: base['version'], masterState }, configuration: copy, masters, estimates, refusals };
}

/**
 * `GET /api/v1/config/checkpoints/{id}/revert-preview`. A checkpoint that is gone (404 `CHECKPOINT_NOT_FOUND`: deleted, or deleted permanently) arrives as a refusal; a busy portal (503) and no answer arrive as
 * `failed`, which the dialog says is only a check.
 */
export function readRevertPreview(checkpointId: string, doFetch: Fetch = fetch): Promise<Outcome<RevertPreview>> {
  return sendJson(doFetch, `/api/v1/config/checkpoints/${encodeURIComponent(checkpointId)}/revert-preview`, { method: 'GET', headers: ACCEPT_JSON }, readPreview);
}
