import { createHash, createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';

import { CUSTOMER_IMPORT_PREVIEW_VERSION } from '../../lib/masters/customer-import-preview';
import {
  CUSTOMER_IMPORT_PREVIEW_LIFE_MS,
  CUSTOMER_IMPORT_TOKEN_KEY_LABEL,
  customerImportTokenClaimsSchema,
  type CustomerImportTokenClaims,
} from '../../lib/masters/customer-import-token';

/**
 * Signing and checking the preview token (STORY-14.02 AC-9; sizing r7 3.5; ADR-023 decision 1). The preview is **stateless**: the server stores neither the file nor the preview, and this token is the proof the
 * confirm (14.03) checks. HMAC-SHA-256 over the claims, with a key derived by HKDF from the existing `AUTH_SECRET` under the label `accucut/cr04-import-preview`, so **no new secret** is added on either set-up and
 * a token made for this use cannot be read as one made for another.
 *
 * The token is integrity, not secrecy. It holds the claims of `customerImportTokenClaimsSchema` and **no customer value**: the Admin, the file's hash, the two times, three counts and one letter per row for the action the preview showed. What it proves is that this
 * Admin previewed this exact file within the last 30 minutes and was shown these totals.
 *
 * Form: `<claims as base64url JSON>.<MAC as base64url>`. The MAC is over the first part exactly as sent, so no canonical form of the JSON is needed. A token is checked in this order, and each failure is one
 * kind with no detail: `invalid` (no two parts, a MAC that does not match, claims that do not fit the schema), `other-actor` (made for another person), `expired` (past `expiresAt`, 30 minutes from the preview).
 */

const KEY_BYTES = 32;
const SEPARATOR = '.';

export type TokenVerdict =
  | { readonly ok: true; readonly claims: CustomerImportTokenClaims }
  | { readonly ok: false; readonly reason: 'invalid' | 'other-actor' | 'expired' };

/** The signing key: HKDF-SHA-256 of the secret, one label for this use. */
export function importTokenKey(authSecret: string): Buffer {
  return Buffer.from(hkdfSync('sha256', authSecret, '', CUSTOMER_IMPORT_TOKEN_KEY_LABEL, KEY_BYTES));
}

const macOf = (key: Buffer, payload: string): Buffer => createHmac('sha256', key).update(payload).digest();

/** The SHA-256 of the file's bytes in lower-case hex: the claim `fileSha256`, and what the confirm compares the re-sent file with. */
export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export interface TokenInput {
  readonly previewId: string;
  readonly actorId: string;
  readonly fileSha256: string;
  /** The database's `now()` at the preview (one clock for the comparison with `customers.updated_at`). */
  readonly previewedAt: Date;
  readonly clearedFields: number;
  readonly removedNumbers: number;
  readonly restored: number;
  /** One letter per data row, from `intentsOf(plan.rows)` (ADR-023 12.2.1). */
  readonly intents: string;
}

/** The claims of a preview: `expiresAt` is `previewedAt` plus 30 minutes, fixed from the preview and never moved. */
export function claimsFor(input: TokenInput): CustomerImportTokenClaims {
  return customerImportTokenClaimsSchema.parse({
    v: CUSTOMER_IMPORT_PREVIEW_VERSION,
    previewId: input.previewId,
    actorId: input.actorId,
    fileSha256: input.fileSha256,
    previewedAt: input.previewedAt.toISOString(),
    expiresAt: new Date(input.previewedAt.getTime() + CUSTOMER_IMPORT_PREVIEW_LIFE_MS).toISOString(),
    clearedFields: input.clearedFields,
    removedNumbers: input.removedNumbers,
    restored: input.restored,
    intents: input.intents,
  });
}

export function signImportToken(claims: CustomerImportTokenClaims, authSecret: string): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}${SEPARATOR}${macOf(importTokenKey(authSecret), payload).toString('base64url')}`;
}

/** Checks a token for `actorId` at `now`. Never throws: anything that is not a good token is `invalid`. */
export function verifyImportToken(token: string, authSecret: string, actorId: string, now: Date): TokenVerdict {
  const parts = token.split(SEPARATOR);
  const [payload, mac] = parts;
  if (parts.length !== 2 || payload === undefined || mac === undefined || payload === '' || mac === '') return { ok: false, reason: 'invalid' };

  const given = Buffer.from(mac, 'base64url');
  const expected = macOf(importTokenKey(authSecret), payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: 'invalid' };

  let claims: CustomerImportTokenClaims;
  try {
    claims = customerImportTokenClaimsSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (claims.actorId !== actorId) return { ok: false, reason: 'other-actor' };
  if (now.getTime() >= new Date(claims.expiresAt).getTime()) return { ok: false, reason: 'expired' };
  return { ok: true, claims };
}
