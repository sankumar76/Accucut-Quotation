import { z } from 'zod';

import { CUSTOMER_IMPORT_PREVIEW_LIFE_MINUTES, CUSTOMER_IMPORT_PREVIEW_VERSION, type ImportPreviewRowKind } from './customer-import-preview';

/**
 * The claims of the preview token (STORY-14.02 AC-9, AQP-599; sizing r7 3.5; ADR-023 decision 1). The shape only: signing and checking it are the server's (`src/server/services/customer-import-token.ts`),
 * and this file is pure so the confirm screens (14.03) can name the same claims.
 *
 * The token is **integrity, not secrecy**: it proves that this Admin previewed this exact file within 30 minutes, and it holds the three counts the Admin was shown, so the server and not the browser
 * knows what was acknowledged (3.6 step 3.2a). **It holds no customer value**: the strict schema lists every claim, and none of them is a field of a customer. It is HMAC-SHA-256, with a key
 * derived by HKDF from the existing `AUTH_SECRET` under the label below, so there is no new secret on either set-up.
 */

/**
 * Version 2 (ADR-023 decision 12.2, 2026-12-15): the claims gain `intents`, one letter per data row naming the action the preview showed, so the confirm can bind each row it writes to the action the Admin was shown. The
 * version is the one number of the answer and of the token (`CUSTOMER_IMPORT_PREVIEW_VERSION`): a version-1 token has no `intents` and fails the strict schema, so it is `invalid` and the screen says `Preview expired`.
 */

/** The HKDF label of the key. A new use of `AUTH_SECRET` gets a new label, so a token of one use can never be read as a token of another. */
export const CUSTOMER_IMPORT_TOKEN_KEY_LABEL = 'accucut/cr04-import-preview';

const claimsShape = z.strictObject({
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
  /**
   * One letter per data row, in the order of the reading's rows (the Excel row order, which is also the order `planImport` returns): `a` add, `u` update, `r` restore, `n` no change, `p` problem row. A letter names
   * an action and nothing else, so it holds no customer value (NFR-041). At 2,000 rows the token is about 3.3 KB.
   */
  intents: z.string().regex(/^[aurnp]{1,2000}$/),
});

/** The strict claims, and the one rule that ties two claims together: `restored` is the number of `r` letters, so a token whose two disagree is `invalid`. */
export const customerImportTokenClaimsSchema = claimsShape.superRefine((claims, ctx) => {
  if (claims.restored !== countOf(claims.intents, 'r')) ctx.addIssue({ code: 'custom', path: ['restored'], message: 'restored must be the number of r letters in intents' });
});
export type CustomerImportTokenClaims = z.infer<typeof customerImportTokenClaimsSchema>;

/** The letter of each kind of row in `intents` (ADR-023 12.2.1). Written here, and read by the confirm (14.03), so both sides use the same five letters. */
export const IMPORT_INTENT_OF_KIND = { add: 'a', update: 'u', restore: 'r', noChange: 'n', problem: 'p' } as const satisfies Record<ImportPreviewRowKind, string>;
export type ImportIntentLetter = (typeof IMPORT_INTENT_OF_KIND)[ImportPreviewRowKind];

const ROW_KINDS: ReadonlyArray<ImportPreviewRowKind> = ['add', 'update', 'restore', 'noChange', 'problem'];
const KIND_OF_INTENT: ReadonlyMap<string, ImportPreviewRowKind> = new Map(ROW_KINDS.map((kind) => [IMPORT_INTENT_OF_KIND[kind], kind]));

function countOf(text: string, letter: ImportIntentLetter): number {
  let count = 0;
  for (const each of text) if (each === letter) count += 1;
  return count;
}

/** The `intents` of a plan: one letter per row, in the order of the rows. */
export function intentsOf(rows: ReadonlyArray<{ readonly kind: ImportPreviewRowKind }>): string {
  return rows.map((row) => IMPORT_INTENT_OF_KIND[row.kind]).join('');
}

/** The kinds of the rows an `intents` text names, in order. A letter that is not one of the five throws: a verified token cannot hold one (the schema's pattern). */
export function kindsOfIntents(text: string): ImportPreviewRowKind[] {
  return Array.from(text, (letter) => {
    const kind = KIND_OF_INTENT.get(letter);
    if (kind === undefined) throw new RangeError('Not an intent letter.');
    return kind;
  });
}

/** The seven totals the preview showed, as the verified token proves them (ADR-023 12.1, 12.2.5): the first four are the counts of the letters, the other three are claims of their own. */
export interface ImportPreviewed {
  readonly toAdd: number;
  readonly toUpdate: number;
  readonly restored: number;
  readonly noChange: number;
  readonly problemRows: number;
  readonly clearedFields: number;
  readonly removedNumbers: number;
}

export function previewedOfClaims(claims: Pick<CustomerImportTokenClaims, 'intents' | 'restored' | 'clearedFields' | 'removedNumbers'>): ImportPreviewed {
  return {
    toAdd: countOf(claims.intents, 'a'),
    toUpdate: countOf(claims.intents, 'u'),
    restored: claims.restored,
    noChange: countOf(claims.intents, 'n'),
    problemRows: countOf(claims.intents, 'p'),
    clearedFields: claims.clearedFields,
    removedNumbers: claims.removedNumbers,
  };
}

/** The header the confirm sends the token in (14.03). Named here so the preview's screen and the confirm's route agree on one spelling. */
export const CUSTOMER_IMPORT_TOKEN_HEADER = 'Import-Preview-Token';

/** The life of a preview in milliseconds: the one number `expiresAt` is made from. */
export const CUSTOMER_IMPORT_PREVIEW_LIFE_MS = CUSTOMER_IMPORT_PREVIEW_LIFE_MINUTES * 60_000;
