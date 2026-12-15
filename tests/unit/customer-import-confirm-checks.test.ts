import { describe, expect, it } from 'vitest';

import type { CustomerImportMethods } from '@/server/repositories/customer-import-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';
import { createCustomerImportConfirmer, type ConfirmInput } from '@/server/services/customer-import-confirm-service';
import { claimsFor, sha256Hex, signImportToken } from '@/server/services/customer-import-token';

import { buildCustomerWorkbook } from '../support/customer-workbook';
import { inProcessBuilder } from '../support/in-process-builder';

/**
 * STORY-14.03 AC-1, AC-3 (AQP-614; sizing r7 3.5, 3.6 step 1): the checks that come **before** the transaction, in this order, each answered with its own code and each leaving the database, the reader and the
 * thread untouched: the token (missing, invalid or expired: 409 `IMPORT_PREVIEW_EXPIRED`; another Admin's: 403), the file's SHA-256 (409 `IMPORT_FILE_CHANGED`), the acknowledged counts (409 `IMPORT_PREVIEW_CHANGED`).
 * The runner and the repository here throw if they are touched, so a check that came too late fails the test. The password is not here: the route checks it first (`tests/security/customer-import-confirm-route.test.ts`).
 */

const SECRET = 'a-test-secret-of-at-least-thirty-two-characters!';
const ACTOR = '11111111-1111-4111-8111-111111111111';
const PREVIEW_ID = '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10';
const PREVIEWED = new Date('2026-12-14T10:00:00.000Z');
const CALLER = { actorId: ACTOR, actorLabel: 'Invented Admin', requestId: 'req-1' };

const untouched = (): never => {
  throw new Error('The database was touched before the checks passed.');
};
const NO_TRANSACTIONS: TransactionRunner = { run: untouched };
const NO_REPOSITORY = new Proxy({}, { get: untouched }) as CustomerImportMethods;

async function world(rows: ReadonlyArray<{ shortName: string; name: string }> = [{ shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' }]) {
  const bytes = await buildCustomerWorkbook(rows);
  const builder = inProcessBuilder();
  const confirmer = createCustomerImportConfirmer({
    builder,
    transactions: NO_TRANSACTIONS,
    customers: NO_REPOSITORY,
    audit: new Proxy({}, { get: untouched }) as never,
    authSecret: SECRET,
    newId: () => PREVIEW_ID,
    clock: { now: () => new Date(PREVIEWED.getTime() + 5 * 60_000) },
  });
  const token = (more: Partial<Parameters<typeof claimsFor>[0]> = {}) =>
    signImportToken(claimsFor({ previewId: PREVIEW_ID, actorId: ACTOR, fileSha256: sha256Hex(bytes), previewedAt: PREVIEWED, clearedFields: 2, removedNumbers: 3, restored: 0, intents: 'a', ...more }), SECRET);
  const input = (more: Partial<ConfirmInput> = {}): ConfirmInput => ({ token: token(), acknowledged: JSON.stringify({ clearedFields: 2, removedNumbers: 3 }), fileName: 'example.xlsx', bytes, ...more });
  return { confirmer, builder, bytes, token, input };
}

describe('the token (AC-3)', () => {
  it.each([
    ['missing', null],
    ['not a token', 'garbage'],
  ])('a token that is %s is 409 IMPORT_PREVIEW_EXPIRED and nothing is read', async (_what, token) => {
    const { confirmer, builder, input } = await world();
    await expect(confirmer.confirm(CALLER, input({ token }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_EXPIRED', httpStatus: 409, message: 'This preview has expired.' });
    expect(builder.admitted).toEqual([]);
  });

  it('a token with every claim valid, signed with another key, is 409 IMPORT_PREVIEW_EXPIRED and nothing is read (the MAC, not the schema, refuses it; SQR-584-21)', async () => {
    const { confirmer, builder, bytes, input } = await world();
    const claims = claimsFor({ previewId: PREVIEW_ID, actorId: ACTOR, fileSha256: sha256Hex(bytes), previewedAt: PREVIEWED, clearedFields: 2, removedNumbers: 3, restored: 0, intents: 'a' });
    const forged = signImportToken(claims, 'another-secret-of-at-least-thirty-two-characters!');
    await expect(confirmer.confirm(CALLER, input({ token: forged }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_EXPIRED', httpStatus: 409, message: 'This preview has expired.' });
    expect(builder.admitted).toEqual([]);
    // The same claims signed with the right key pass every check and reach the transaction (which throws here), so only the key separates the two.
    await expect(confirmer.confirm(CALLER, input({ token: signImportToken(claims, SECRET) }))).rejects.toThrow('The database was touched before the checks passed.');
  });

  it('a token past its 30 minutes is 409 IMPORT_PREVIEW_EXPIRED', async () => {
    const { confirmer, input, token } = await world();
    const old = token({ previewedAt: new Date(PREVIEWED.getTime() - 40 * 60_000) });
    await expect(confirmer.confirm(CALLER, input({ token: old }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_EXPIRED', httpStatus: 409 });
  });

  it("another Admin's token is 403, and says nothing about the preview", async () => {
    const { confirmer, input, token } = await world();
    const theirs = token({ actorId: '22222222-2222-4222-8222-222222222222' });
    await expect(confirmer.confirm(CALLER, input({ token: theirs }))).rejects.toMatchObject({ httpStatus: 403, code: 'FORBIDDEN' });
  });
});

describe('the file (AC-3)', () => {
  it('a file whose SHA-256 differs from the token\'s is 409 IMPORT_FILE_CHANGED, and the file is not read', async () => {
    const { confirmer, builder, input } = await world();
    const other = await buildCustomerWorkbook([{ shortName: 'EXOTHER', name: 'Example Others Ltd' }]);
    await expect(confirmer.confirm(CALLER, input({ bytes: other }))).rejects.toMatchObject({ code: 'IMPORT_FILE_CHANGED', httpStatus: 409 });
    expect(builder.admitted).toEqual([]);
  });

  it('the token is checked before the file: an expired token with another file is the expired answer', async () => {
    const { confirmer, input } = await world();
    const other = await buildCustomerWorkbook([{ shortName: 'EXOTHER', name: 'Example Others Ltd' }]);
    await expect(confirmer.confirm(CALLER, input({ token: 'garbage', bytes: other }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_EXPIRED' });
  });
});

describe('the intents of the token (ADR-023 12.2.3 step 1)', () => {
  it.each([
    ['more letters than the file has rows', 'au'],
    ['more letters than rows, by one problem row', 'ap'],
  ])('a token with %s is 409 IMPORT_PREVIEW_CHANGED after the file is read, and the database is not touched', async (_what, intents) => {
    const { confirmer, builder, input, token } = await world();
    await expect(confirmer.confirm(CALLER, input({ token: token({ intents }) }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED', httpStatus: 409 });
    expect(builder.admitted).toHaveLength(1);
  });

  it('a token with FEWER letters than the file has rows is 409 too: the row left over would be written with no action to bind it (SQR-584-04)', async () => {
    const { confirmer, builder, input, token } = await world([
      { shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' },
      { shortName: 'EXBOLT', name: 'Example Bolts Ltd' },
    ]);
    await expect(confirmer.confirm(CALLER, input({ token: token({ intents: 'a' }) }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED', httpStatus: 409 });
    expect(builder.admitted).toHaveLength(1);
  });

  it('a token with one letter for the file\'s one row passes the check, and the transaction is the next step', async () => {
    const { confirmer, input } = await world();
    await expect(confirmer.confirm(CALLER, input())).rejects.toThrow('The database was touched');
  });
});

describe('the acknowledged counts (AC-1)', () => {
  it.each([
    ['carry less than the token', { clearedFields: 1, removedNumbers: 3 }],
    ['carry more than the token', { clearedFields: 2, removedNumbers: 4 }],
    ['are zero when the token has some', { clearedFields: 0, removedNumbers: 0 }],
  ])('counts that %s are 409 IMPORT_PREVIEW_CHANGED, after the token and the file, and nothing is read', async (_what, counts) => {
    const { confirmer, builder, input } = await world();
    await expect(confirmer.confirm(CALLER, input({ acknowledged: JSON.stringify(counts) }))).rejects.toMatchObject({
      code: 'IMPORT_PREVIEW_CHANGED',
      httpStatus: 409,
      message: 'The file or the data changed since the preview.',
    });
    expect(builder.admitted).toEqual([]);
  });

  it.each([['an empty text', ''], ['text that is not JSON', 'yes'], ['a list', '[2,3]'], ['counts with an extra member', '{"clearedFields":2,"removedNumbers":3,"x":1}'], ['counts that are text', '{"clearedFields":"2","removedNumbers":"3"}']])(
    'a request that carries %s instead of the counts is 409 IMPORT_PREVIEW_CHANGED',
    async (_what, acknowledged) => {
      const { confirmer, input } = await world();
      await expect(confirmer.confirm(CALLER, input({ acknowledged }))).rejects.toMatchObject({ code: 'IMPORT_PREVIEW_CHANGED' });
    },
  );

  it('asks for no counts when the preview cleared and removed nothing (no box was shown): the checks pass and the transaction is the next step', async () => {
    const { confirmer, input, token } = await world();
    const quiet = token({ clearedFields: 0, removedNumbers: 0 });
    // The next step is the database, which this test forbids: reaching it is the proof that every check passed.
    await expect(confirmer.confirm(CALLER, input({ token: quiet, acknowledged: '' }))).rejects.toThrow('The database was touched');
  });
});
