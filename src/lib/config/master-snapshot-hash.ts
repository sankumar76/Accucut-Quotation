import { createHash } from 'node:crypto';

import type { MasterSnapshot } from './master-snapshot';

/**
 * The canonical JSON and the content hash of a master snapshot (CR-03, AQP-669; ADR-022 Decision 1, option 1A). Pure: no database, no clock.
 *
 * "Canonical" means one text for one state: object keys are written in code-unit order at every depth, there is no white space, and a list keeps the order it was given (the reader sorts every list by ID, so the order
 * is part of the state). A decimal is already text when it gets here ("2.2500", as the column stores it), so no number is ever rounded or reformatted. The hash is the SHA-256, in lower-case hexadecimal, of the UTF-8 bytes.
 *
 * It throws on what JSON cannot state the same way twice (`undefined`, a non-finite number, a function): a snapshot that holds one is a bug in the reader, and a quiet `null` there would give two states one hash.
 * The text is never logged: it holds rates (NFR-002).
 */

/** Code-unit order (JavaScript's `<`), not `localeCompare`: the same order on every machine and every locale. Keys here are fixed ASCII names and UUIDs. */
function compareCodeUnits(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function canonicalValue(value: unknown): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('A snapshot cannot hold a number that is not finite.');
    return value;
  }
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort(compareCodeUnits)) {
      const member = (value as Record<string, unknown>)[key];
      if (member === undefined) throw new Error('A snapshot cannot hold undefined.');
      sorted[key] = canonicalValue(member);
    }
    return sorted;
  }
  throw new Error(`A snapshot cannot hold a ${typeof value}.`);
}

/** The canonical text of a JSON value (see the file header). */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value));
}

/** The SHA-256 (64 lower-case hexadecimal characters) of the canonical text of a snapshot: the identity of a master state. */
export function hashMasterSnapshot(snapshot: MasterSnapshot): string {
  return createHash('sha256').update(canonicalJson(snapshot), 'utf8').digest('hex');
}
