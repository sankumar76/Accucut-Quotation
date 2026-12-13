import { z } from 'zod';

import { CUSTOMER_IMPORT_PREVIEW_LIFE_MINUTES, CUSTOMER_IMPORT_PREVIEW_VERSION } from './customer-import-preview';

/**
 * The claims of the preview token (STORY-14.02 AC-9, AQP-599; sizing r7 3.5; ADR-023 decision 1). The shape only: signing and checking it are the server's (`src/server/services/customer-import-token.ts`),
 * and this file is pure so the confirm screens (14.03) can name the same claims.
 *
 * The token is **integrity, not secrecy**: it proves that this Admin previewed this exact file within 30 minutes, and it holds the three counts the Admin was shown, so the server and not the browser
 * knows what was acknowledged (3.6 step 3.2a). **It holds no customer value**: the strict schema lists every claim, and none of them is a field of a customer. It is HMAC-SHA-256, with a key
 * derived by HKDF from the existing `AUTH_SECRET` under the label below, so there is no new secret on either set-up.
 */

/** The HKDF label of the key. A new use of `AUTH_SECRET` gets a new label, so a token of one use can never be read as a token of another. */
export const CUSTOMER_IMPORT_TOKEN_KEY_LABEL = 'accucut/cr04-import-preview';

export const customerImportTokenClaimsSchema = z.strictObject({
  v: z.literal(CUSTOMER_IMPORT_PREVIEW_VERSION),
  /** A random UUID made at the preview. It is the confirm's idempotency key (14.03, 3.6 step 3.1a). */
  previewId: z.uuid(),
  /** The Admin who made the preview. Another Admin's token is refused (403). */
  actorId: z.string().min(1),
  /** The SHA-256 of the file's bytes, in lower-case hex. The confirm re-reads the same bytes and refuses a file whose hash differs. */
  fileSha256: z.string().regex(/^[0-9a-f]{64}$/),
  /** The database's `now()` at the preview, so the comparison with `customers.updated_at` uses one clock. */
  previewedAt: z.iso.datetime(),
  /** `previewedAt` plus 30 minutes, fixed from the preview (ASSUMPTION-84). */
  expiresAt: z.iso.datetime(),
  /** The preview's totals: fields cleared, phone numbers removed, customers restored. A confirm can never clear, remove or restore more than these. */
  clearedFields: z.number().int().min(0),
  removedNumbers: z.number().int().min(0),
  restored: z.number().int().min(0),
});
export type CustomerImportTokenClaims = z.infer<typeof customerImportTokenClaimsSchema>;

/** The header the confirm sends the token in (14.03). Named here so the preview's screen and the confirm's route agree on one spelling. */
export const CUSTOMER_IMPORT_TOKEN_HEADER = 'Import-Preview-Token';

/** The life of a preview in milliseconds: the one number `expiresAt` is made from. */
export const CUSTOMER_IMPORT_PREVIEW_LIFE_MS = CUSTOMER_IMPORT_PREVIEW_LIFE_MINUTES * 60_000;
