import { describe, expect, it } from 'vitest';

import { DatabaseBusyError, isAppError } from '@/lib/errors';
import { isConcurrencyFailure, isForeignKeyViolationOf, isLockNotAvailable, isSerializationFailure, isTransactionClosed, translateDatabaseError, uniqueViolationOf, withDatabaseErrors } from '@/server/repositories/database-errors';

/**
 * Architecture ruling R4 (PRF-01): a pool timeout or a statement cancelled by PostgreSQL becomes a typed
 * 503 DATABASE_BUSY error. Any other error passes through untouched. The shapes below are the ones the
 * driver and Prisma really produce (see tests/integration/config/database-timeouts.test.ts).
 */

/** What Prisma 7 throws for a statement PostgreSQL cancelled, reduced to the fields the mapping reads. */
function prismaStatementTimeout(): Error {
  return Object.assign(new Error('Raw query failed. Code: `57014`.'), {
    code: 'P2010',
    meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode: '57014', code: '57014' } } },
  });
}

describe('DatabaseBusyError', () => {
  it('is an application error: 503, code DATABASE_BUSY, a message that is safe to show', () => {
    const error = new DatabaseBusyError({ cause: new Error('internal detail') });
    expect(isAppError(error)).toBe(true);
    expect(error).toMatchObject({ code: 'DATABASE_BUSY', httpStatus: 503 });
    expect(error.message).not.toContain('internal detail');
    expect(error.cause).toMatchObject({ message: 'internal detail' });
  });
});

describe('translateDatabaseError (R4)', () => {
  it.each([
    ['the pool waited too long for a connection', new Error('timeout exceeded when trying to connect')],
    ['a new connection took too long', new Error('Connection terminated due to connection timeout')],
    ['Prisma reports a statement PostgreSQL cancelled', prismaStatementTimeout()],
    ['the driver reports a cancelled statement directly', Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' })],
    ['a cancelled statement sits one level down as the cause', new Error('wrapper', { cause: prismaStatementTimeout() })],
  ])('maps %s to DATABASE_BUSY and keeps the original as the cause', (_name, original) => {
    const mapped = translateDatabaseError(original);
    expect(mapped).toBeInstanceOf(DatabaseBusyError);
    expect(mapped).toMatchObject({ code: 'DATABASE_BUSY', httpStatus: 503, cause: original });
  });

  it.each([
    ['a unique violation', Object.assign(new Error('duplicate key'), { code: '23505' })],
    ['a Prisma error of another kind', Object.assign(new Error('x'), { code: 'P2002', meta: { driverAdapterError: { cause: { originalCode: '23505' } } } })],
    ['an ordinary error', new Error('boom')],
    ['a string', 'timeout exceeded when trying to connect'],
    ['null', null],
    ['an object with a non-object meta', { meta: 'x' }],
  ])('leaves %s as it is', (_name, original) => {
    expect(translateDatabaseError(original)).toBe(original);
  });

  it('stops looking after a few levels of cause, so a cycle cannot loop for ever', () => {
    const looping: { cause?: unknown } = {};
    looping.cause = looping;
    expect(translateDatabaseError(looping)).toBe(looping);
  });
});

describe('withDatabaseErrors', () => {
  it('returns the result when the operation succeeds', async () => {
    await expect(withDatabaseErrors(async () => 42)).resolves.toBe(42);
  });

  it('throws DatabaseBusyError for a timeout and the original error for anything else', async () => {
    await expect(withDatabaseErrors(async () => Promise.reject(prismaStatementTimeout()))).rejects.toBeInstanceOf(DatabaseBusyError);
    const other = new Error('boom');
    await expect(withDatabaseErrors(async () => Promise.reject(other))).rejects.toBe(other);
  });
});

describe('uniqueViolationOf (STORY-01.04)', () => {
  const prismaUnique = (constraint: unknown) =>
    Object.assign(new Error('Unique constraint failed'), {
      code: 'P2002',
      meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode: '23505', kind: 'UniqueConstraintViolation', constraint } } },
    });

  it.each([
    ['Prisma names the columns of the constraint', prismaUnique({ fields: ['email'] }), ['email']],
    ['Prisma names the columns of the partial index', prismaUnique({ fields: ['role'] }), ['role']],
    ['Prisma names an index', prismaUnique({ index: 'uq_users_single_active_admin' }), ['uq_users_single_active_admin']],
    ['Prisma names nothing', prismaUnique({}), []],
    ['Prisma reports only its own code and a target', Object.assign(new Error('x'), { code: 'P2002', meta: { target: ['email'] } }), ['email']],
    ['Prisma reports only its own code', Object.assign(new Error('x'), { code: 'P2002' }), []],
    ['the driver names the constraint', Object.assign(new Error('duplicate key'), { code: '23505', constraint: 'uq_users_email' }), ['uq_users_email']],
    ['the driver names nothing', Object.assign(new Error('duplicate key'), { code: '23505' }), []],
  ])('reads %s', (_name, error, names) => {
    expect(uniqueViolationOf(error)).toEqual(names);
  });

  it.each([
    ['an ordinary error', new Error('boom')],
    ['a statement timeout', prismaStatementTimeout()],
    ['a string', 'duplicate key'],
    ['null', null],
  ])('says null for %s', (_name, error) => {
    expect(uniqueViolationOf(error)).toBeNull();
  });
});

describe('isLockNotAvailable (CR-03, AQP-675: a row lock taken with NOWAIT that another transaction holds)', () => {
  const prismaLock = () =>
    Object.assign(new Error('Raw query failed. Code: `55P03`.'), {
      code: 'P2010',
      meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode: '55P03', code: '55P03' } } },
    });

  it.each([
    ['the error Prisma 7 throws for a raw query', prismaLock()],
    ['a driver error that carries the code', Object.assign(new Error('could not obtain lock on row'), { code: '55P03' })],
    ['an error that wraps one of those as its cause', Object.assign(new Error('outer'), { cause: prismaLock() })],
  ])('is true for %s', (_name, error) => {
    expect(isLockNotAvailable(error)).toBe(true);
  });

  it.each([
    ['an ordinary error', new Error('boom')],
    ['a statement timeout', prismaStatementTimeout()],
    ['a unique violation', Object.assign(new Error('duplicate key'), { code: '23505' })],
    ['a deadlock', Object.assign(new Error('deadlock detected'), { code: '40P01' })],
    ['a string', '55P03'],
    ['null', null],
  ])('is false for %s', (_name, error) => {
    expect(isLockNotAvailable(error)).toBe(false);
  });

  it('stops at a cause that loops', () => {
    const looping = new Error('loop');
    looping.cause = looping;
    expect(isLockNotAvailable(looping)).toBe(false);
  });
});

/** What Prisma 7 throws for a raw query PostgreSQL refused with this code (shapes read from a real database, AQP-670). */
function prismaRaw(originalCode: string, kind: string, constraint?: { index: string }): Error {
  return Object.assign(new Error(`Raw query failed. Code: \`${originalCode}\`.`), {
    code: 'P2010',
    meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode, kind, ...(constraint === undefined ? {} : { constraint }) } } },
  });
}

/** The ways PostgreSQL's refusal of a lost race reaches the service: Prisma's own code, the raw-query shape with the driver's cause, and the same one level down. */
const LOST_RACE_SHAPES: ReadonlyArray<readonly [string, unknown]> = [
  ['a top-level 40P01', Object.assign(new Error('deadlock detected'), { code: '40P01' })],
  ['a top-level 40001', Object.assign(new Error('could not serialize access'), { code: '40001' })],
  ['Prisma P2034', Object.assign(new Error('Transaction failed due to a write conflict or a deadlock'), { code: 'P2034' })],
  ['the P2010 raw shape with a 40P01 cause', Object.assign(new Error('Raw query failed.'), { code: 'P2010', meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode: '40P01', kind: 'TransactionWriteConflict' } } } })],
  ['the P2010 raw shape with a 40001 cause', Object.assign(new Error('Raw query failed.'), { code: 'P2010', meta: { driverAdapterError: { name: 'DriverAdapterError', cause: { originalCode: '40001', kind: 'TransactionWriteConflict' } } } })],
  ['a wrapper whose cause is a deadlock', new Error('wrapper', { cause: Object.assign(new Error('deadlock detected'), { code: '40P01' }) })],
];

describe('isConcurrencyFailure (#1203 review QLT-05: the revert answers a lost race as REVERT_BASE_CHANGED)', () => {
  it.each(LOST_RACE_SHAPES)('knows %s', (_name, error) => {
    expect(isConcurrencyFailure(error)).toBe(true);
  });

  it.each([
    ['an ordinary error', new Error('boom')],
    ['a lock timeout (55P03), which is not a lost race', Object.assign(new Error('x'), { code: '55P03' })],
    ['a raw 55P03', Object.assign(new Error('Raw query failed.'), { code: 'P2010', meta: { driverAdapterError: { cause: { originalCode: '55P03' } } } })],
    ['a unique violation', Object.assign(new Error('x'), { code: '23505' })],
    ['a string', '40P01'],
    ['null', null],
  ])('does not take %s for a lost race', (_name, error) => {
    expect(isConcurrencyFailure(error)).toBe(false);
  });
});

describe('isSerializationFailure and isForeignKeyViolationOf (AQP-670: the retry of a checkpoint save)', () => {
  it('knows a serialization failure (40001) as Prisma raises it, directly from the driver, and one level down', () => {
    expect(isSerializationFailure(prismaRaw('40001', 'TransactionWriteConflict'))).toBe(true);
    expect(isSerializationFailure(Object.assign(new Error('could not serialize access'), { code: '40001' }))).toBe(true);
    expect(isSerializationFailure(new Error('wrapper', { cause: prismaRaw('40001', 'TransactionWriteConflict') }))).toBe(true);
    expect(isSerializationFailure(Object.assign(new Error('x'), { code: 'P2034' }))).toBe(true);
  });

  it.each([
    ['an ordinary error', new Error('boom')],
    ['a deadlock', prismaRaw('40P01', 'TransactionWriteConflict')],
    ['a foreign key violation', prismaRaw('23503', 'ForeignKeyConstraintViolation', { index: 'fk_x' })],
    ['null', null],
  ])('does not take %s for a serialization failure', (_name, error) => {
    expect(isSerializationFailure(error)).toBe(false);
  });

  it('knows a foreign key violation (23503) of the named constraint only', () => {
    const error = prismaRaw('23503', 'ForeignKeyConstraintViolation', { index: 'fk_config_checkpoints_master_snapshot_id' });
    expect(isForeignKeyViolationOf(error, 'fk_config_checkpoints_master_snapshot_id')).toBe(true);
    expect(isForeignKeyViolationOf(error, 'fk_config_checkpoints_config_version_id')).toBe(false);
    expect(isForeignKeyViolationOf(Object.assign(new Error('x'), { code: '23503', constraint: 'fk_a' }), 'fk_a')).toBe(true);
    expect(isForeignKeyViolationOf(prismaRaw('23503', 'ForeignKeyConstraintViolation'), 'fk_a')).toBe(false);
    expect(isForeignKeyViolationOf(prismaRaw('23505', 'UniqueConstraintViolation', { index: 'fk_a' }), 'fk_a')).toBe(false);
    expect(isForeignKeyViolationOf('text', 'fk_a')).toBe(false);
  });
});

describe('isTransactionClosed (#1203 review SQ-01: a transaction Prisma ended past its budget is busy, not broken)', () => {
  it('knows Prisma P2028, top level and inside a cause chain', () => {
    expect(isTransactionClosed(Object.assign(new Error('Transaction already closed'), { code: 'P2028' }))).toBe(true);
    expect(isTransactionClosed(new Error('wrapper', { cause: Object.assign(new Error('Transaction already closed'), { code: 'P2028' }) }))).toBe(true);
  });

  it.each([
    ['an ordinary error', new Error('boom')],
    ['a deadlock', Object.assign(new Error('deadlock detected'), { code: '40P01' })],
    ['another Prisma code', Object.assign(new Error('x'), { code: 'P2002' })],
    ['null', null],
  ])('does not take %s for a closed transaction', (_name, error) => {
    expect(isTransactionClosed(error)).toBe(false);
  });
});
