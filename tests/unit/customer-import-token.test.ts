import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { CUSTOMER_IMPORT_PREVIEW_LIFE_MS } from '@/lib/masters/customer-import-token';
import { claimsFor, importTokenKey, sha256Hex, signImportToken, verifyImportToken, type TokenInput } from '@/server/services/customer-import-token';

/**
 * The preview token (STORY-14.02 AC-9, testing notes: "the token (sign, verify, expiry, wrong actor, tamper)"). Sizing r7 3.5: HMAC-SHA-256 over the claims, key by HKDF from `AUTH_SECRET`, no customer value.
 */

const SECRET = 'a-test-secret-of-at-least-thirty-two-characters!';
const OTHER_SECRET = 'another-test-secret-of-at-least-thirty-two!';
const PREVIEWED = new Date('2026-12-13T10:00:00.000Z');
const input: TokenInput = {
  previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
  actorId: 'actor-1',
  fileSha256: sha256Hex(new Uint8Array([1, 2, 3])),
  previewedAt: PREVIEWED,
  clearedFields: 4,
  removedNumbers: 3,
  restored: 2,
  intents: 'aurruunp',
};
const at = (minutes: number): Date => new Date(PREVIEWED.getTime() + minutes * 60_000);

describe('the claims of a preview (AC-9)', () => {
  it('expire exactly 30 minutes after the preview, whatever is signed', () => {
    const claims = claimsFor(input);
    expect(claims.expiresAt).toBe('2026-12-13T10:30:00.000Z');
    expect(new Date(claims.expiresAt).getTime() - new Date(claims.previewedAt).getTime()).toBe(CUSTOMER_IMPORT_PREVIEW_LIFE_MS);
  });

  it('hold the three totals and the hash, and nothing else that is about a customer', () => {
    expect(claimsFor(input)).toEqual({
      v: 2,
      previewId: input.previewId,
      actorId: 'actor-1',
      fileSha256: input.fileSha256,
      previewedAt: '2026-12-13T10:00:00.000Z',
      expiresAt: '2026-12-13T10:30:00.000Z',
      clearedFields: 4,
      removedNumbers: 3,
      restored: 2,
      intents: 'aurruunp',
    });
  });

  it('are refused when a claim does not fit (a hash that is not a SHA-256)', () => {
    expect(() => claimsFor({ ...input, fileSha256: 'abc' })).toThrow();
  });
});

describe('the SHA-256 of the file', () => {
  it('is the lower-case hex of the bytes, and differs when one byte differs', () => {
    expect(sha256Hex(new Uint8Array([]))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex(new Uint8Array([1]))).not.toBe(sha256Hex(new Uint8Array([2])));
  });
});

describe('signing and checking a token (AC-9)', () => {
  const token = signImportToken(claimsFor(input), SECRET);

  it('a token for this Admin within 30 minutes is good and gives back its claims', () => {
    const verdict = verifyImportToken(token, SECRET, 'actor-1', at(5));
    expect(verdict).toEqual({ ok: true, claims: claimsFor(input) });
  });

  it('is good up to the last moment and expired from the 30th minute', () => {
    expect(verifyImportToken(token, SECRET, 'actor-1', new Date(at(30).getTime() - 1)).ok).toBe(true);
    expect(verifyImportToken(token, SECRET, 'actor-1', at(30))).toEqual({ ok: false, reason: 'expired' });
    expect(verifyImportToken(token, SECRET, 'actor-1', at(31))).toEqual({ ok: false, reason: 'expired' });
  });

  it("is refused for another Admin, so a token is shown only to the Admin who started the preview (BR-083)", () => {
    expect(verifyImportToken(token, SECRET, 'actor-2', at(5))).toEqual({ ok: false, reason: 'other-actor' });
  });

  it('is invalid with another secret, and the key is not the secret itself', () => {
    expect(verifyImportToken(token, OTHER_SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
    expect(importTokenKey(SECRET).toString('utf8')).not.toContain(SECRET);
    expect(importTokenKey(SECRET)).toHaveLength(32);
    expect(importTokenKey(SECRET).equals(importTokenKey(OTHER_SECRET))).toBe(false);
  });

  it('is invalid when a claim is tampered with, whether the payload or the MAC is changed', () => {
    const [payload, mac] = token.split('.') as [string, string];
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
    const raised = Buffer.from(JSON.stringify({ ...claims, clearedFields: 0, expiresAt: '2030-01-01T00:00:00.000Z' })).toString('base64url');
    expect(verifyImportToken(`${raised}.${mac}`, SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
    const flipped = `${mac.slice(0, -2)}${mac.endsWith('AA') ? 'BB' : 'AA'}`;
    expect(verifyImportToken(`${payload}.${flipped}`, SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('is invalid when it is missing, cut, has a third part, or is signed over claims that do not fit the schema', () => {
    for (const bad of ['', '.', 'a.', '.b', 'abc', `${token}.x`, token.slice(0, token.length - 5)]) {
      expect(verifyImportToken(bad, SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
    }
    // A MAC that is right over a payload that is not the claims is still invalid (the schema is strict).
    const payload = Buffer.from(JSON.stringify({ ...claimsFor(input), customerName: 'Example Pumps' })).toString('base64url');
    const mac = createHmac('sha256', importTokenKey(SECRET)).update(payload).digest('base64url');
    expect(verifyImportToken(`${payload}.${mac}`, SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
    const notJson = Buffer.from('not json').toString('base64url');
    const notJsonMac = createHmac('sha256', importTokenKey(SECRET)).update(notJson).digest('base64url');
    expect(verifyImportToken(`${notJson}.${notJsonMac}`, SECRET, 'actor-1', at(5))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('holds no customer value: the signed payload names only the ten claims', () => {
    const [payload] = token.split('.') as [string];
    expect(Object.keys(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as object).sort()).toEqual([
      'actorId',
      'clearedFields',
      'expiresAt',
      'fileSha256',
      'intents',
      'previewId',
      'previewedAt',
      'removedNumbers',
      'restored',
      'v',
    ]);
  });
});
