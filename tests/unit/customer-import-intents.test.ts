import { describe, expect, it } from 'vitest';

import { IMPORT_INTENT_OF_KIND, customerImportTokenClaimsSchema, intentsOf, kindsOfIntents, previewedOfClaims } from '@/lib/masters/customer-import-token';
import { claimsFor, sha256Hex, signImportToken, verifyImportToken } from '@/server/services/customer-import-token';

/**
 * ADR-023 12.2.1 and 12.2.2 (the token side, written on the 14.03 branch only so that the confirm can be built and tested against the contract): one letter per row names the action the preview showed, `v` is 2, and
 * the seven previewed totals come from the verified token. Pure; the token holds no customer value.
 */

const SECRET = 'a-test-secret-of-at-least-thirty-two-characters!';
const PREVIEWED = new Date('2026-12-15T10:00:00.000Z');
const base = { previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10', actorId: 'actor-1', fileSha256: sha256Hex(new Uint8Array([1])), previewedAt: PREVIEWED, clearedFields: 4, removedNumbers: 4 };

describe('the intents claim (ADR-023 12.2.1)', () => {
  it('gives each kind of row its own letter, and reads the letters back', () => {
    expect(IMPORT_INTENT_OF_KIND).toEqual({ add: 'a', update: 'u', restore: 'r', noChange: 'n', problem: 'p' });
    const kinds = ['add', 'update', 'restore', 'noChange', 'problem'] as const;
    expect(intentsOf(kinds.map((kind) => ({ kind })))).toBe('aurnp');
    expect(kindsOfIntents('aurnp')).toEqual(kinds);
  });

  it('gives the seven previewed totals of a known token', () => {
    const claims = claimsFor({ ...base, restored: 2, intents: 'aaaaauuuuurrnnnnppp' });
    expect(previewedOfClaims(claims)).toEqual({ toAdd: 5, toUpdate: 5, restored: 2, noChange: 4, problemRows: 3, clearedFields: 4, removedNumbers: 4 });
  });

  it('refuses a restored count that is not the number of r letters, and letters outside the five', () => {
    expect(() => claimsFor({ ...base, restored: 1, intents: 'aurr' })).toThrow();
    expect(() => claimsFor({ ...base, restored: 0, intents: 'axu' })).toThrow();
    expect(() => claimsFor({ ...base, restored: 0, intents: '' })).toThrow();
    expect(() => claimsFor({ ...base, restored: 0, intents: 'a'.repeat(2001) })).toThrow();
  });

  it('is the 2,000-row token at most 4,096 bytes, and it round-trips', () => {
    const claims = claimsFor({ ...base, restored: 400, intents: 'aurnp'.repeat(400) });
    const token = signImportToken(claims, SECRET);
    expect(Buffer.byteLength(token)).toBeLessThanOrEqual(4_096);
    expect(verifyImportToken(token, SECRET, 'actor-1', PREVIEWED)).toEqual({ ok: true, claims });
  });

  it('fails the MAC when one letter is changed', () => {
    const token = signImportToken(claimsFor({ ...base, restored: 0, intents: 'au' }), SECRET);
    const [payload, mac] = token.split('.');
    const claims = JSON.parse(Buffer.from(payload ?? '', 'base64url').toString('utf8')) as { intents: string };
    const forged = `${Buffer.from(JSON.stringify({ ...claims, intents: 'ua' })).toString('base64url')}.${mac ?? ''}`;
    expect(verifyImportToken(forged, SECRET, 'actor-1', PREVIEWED)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('the version of the token (ADR-023 12.2.2)', () => {
  it('is 2, and a version-1 token is invalid', () => {
    const claims = claimsFor({ ...base, restored: 0, intents: 'a' });
    expect(claims.v).toBe(2);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, v: 1 }).success).toBe(false);
    expect(customerImportTokenClaimsSchema.safeParse({ ...claims, intents: undefined }).success).toBe(false);
  });
});
