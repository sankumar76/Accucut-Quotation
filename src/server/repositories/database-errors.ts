import { DatabaseBusyError } from '../../lib/errors';

/**
 * Turns the two timeouts of architecture ruling R4 into a typed 503 error (PRF-01). A request that waited
 * too long for a connection, or a statement PostgreSQL cancelled, is "busy", not "broken": the caller
 * can try again. Every other database error passes through unchanged.
 *
 * Only a repository may see the driver's error shapes (they come from `pg` and Prisma), so the mapping
 * lives here and the repositories call `withDatabaseErrors`.
 */

/** PostgreSQL's error code for a statement cancelled by `statement_timeout`. */
const STATEMENT_CANCELLED = '57014';

/** The messages `pg` gives when a pool or a new connection is not available within `connectionTimeoutMillis`. */
const CONNECT_TIMEOUT_MESSAGES: ReadonlyArray<string> = [
  'timeout exceeded when trying to connect',
  'Connection terminated due to connection timeout',
];

/** A cause chain this long is not a real chain; stopping keeps a cyclic cause from looping. */
const MAX_CAUSE_DEPTH = 4;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** The PostgreSQL code of an error: directly (`pg`), or inside the driver-adapter error Prisma 7 wraps it in. */
function postgresCodeOf(error: Record<string, unknown>): unknown {
  if (error['code'] === STATEMENT_CANCELLED) return error['code'];
  const adapterError = isRecord(error['meta']) ? error['meta']['driverAdapterError'] : undefined;
  const driverCause = isRecord(adapterError) ? adapterError['cause'] : undefined;
  return isRecord(driverCause) ? (driverCause['originalCode'] ?? driverCause['code']) : undefined;
}

function isBusyError(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (postgresCodeOf(error) === STATEMENT_CANCELLED) return true;
  if (error instanceof Error && CONNECT_TIMEOUT_MESSAGES.includes(error.message)) return true;
  return isBusyError(error['cause'], depth + 1);
}

/** PostgreSQL's error code for a unique constraint or unique index that refused a row. */
const UNIQUE_VIOLATION = '23505';

/** Prisma's own code for the same refusal, when a driver adapter did not carry the PostgreSQL code through. */
const PRISMA_UNIQUE_VIOLATION = 'P2002';

function stringsOf(value: unknown): ReadonlyArray<string> {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/**
 * What a unique constraint or unique index named when it refused a row: the column names (Prisma's driver adapter
 * reads them from the error's detail line), or the constraint's own name. `null` when the error is not a unique violation.
 * The partial index that allows one active Admin names its column `role`, and the e-mail constraint names `email`,
 * so a repository can tell the two apart without reading a message.
 */
export function uniqueViolationOf(error: unknown): ReadonlyArray<string> | null {
  if (!isRecord(error)) return null;
  const adapterError = isRecord(error['meta']) ? error['meta']['driverAdapterError'] : undefined;
  const driverCause = isRecord(adapterError) ? adapterError['cause'] : undefined;
  if (isRecord(driverCause) && (driverCause['originalCode'] === UNIQUE_VIOLATION || driverCause['kind'] === 'UniqueConstraintViolation')) {
    const constraint = driverCause['constraint'];
    if (isRecord(constraint)) {
      const names = [...stringsOf(constraint['fields']), ...stringsOf([constraint['index']])];
      if (names.length > 0) return names;
    }
    return [];
  }
  if (error['code'] === PRISMA_UNIQUE_VIOLATION) return isRecord(error['meta']) ? stringsOf(error['meta']['target']) : [];
  // A raw `pg` error: it names the constraint or index.
  if (error['code'] === UNIQUE_VIOLATION) return typeof error['constraint'] === 'string' ? [error['constraint']] : [];
  return null;
}

/** PostgreSQL's codes for a serialization failure (a `REPEATABLE READ` transaction met a row another one committed after it began) and for a foreign key violation. */
const SERIALIZATION_FAILURE = '40001';
const FOREIGN_KEY_VIOLATION = '23503';
/** Prisma's own code for a transaction that failed on a write conflict or a deadlock, when the PostgreSQL code did not come through. */
const PRISMA_WRITE_CONFLICT = 'P2034';

/** The driver-adapter cause of an error Prisma raised, or of the error itself when it is the driver's own. */
function driverCauseOf(error: Record<string, unknown>): Record<string, unknown> | undefined {
  const adapterError = isRecord(error['meta']) ? error['meta']['driverAdapterError'] : undefined;
  const driverCause = isRecord(adapterError) ? adapterError['cause'] : undefined;
  return isRecord(driverCause) ? driverCause : undefined;
}

/** Is this (or an error it wraps) the serialization failure of a `REPEATABLE READ` transaction? The caller may run the whole transaction again. */
export function isSerializationFailure(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (error['code'] === SERIALIZATION_FAILURE || error['code'] === PRISMA_WRITE_CONFLICT) return true;
  if (driverCauseOf(error)?.['originalCode'] === SERIALIZATION_FAILURE) return true;
  return isSerializationFailure(error['cause'], depth + 1);
}

/** Is this a foreign key violation of the constraint with this name? Both the driver's own error and Prisma's wrapping of it name the constraint. */
export function isForeignKeyViolationOf(error: unknown, constraint: string): boolean {
  if (!isRecord(error)) return false;
  if (error['code'] === FOREIGN_KEY_VIOLATION) return error['constraint'] === constraint;
  const cause = driverCauseOf(error);
  if (cause === undefined || cause['originalCode'] !== FOREIGN_KEY_VIOLATION) return false;
  const named = cause['constraint'];
  return isRecord(named) && named['index'] === constraint;
}

/** PostgreSQL's error code for a lock that `NOWAIT` (or `lock_timeout`) refused because another transaction holds it. */
const LOCK_NOT_AVAILABLE = '55P03';

/**
 * Is this the error PostgreSQL raises when `SELECT ... FOR ... NOWAIT` finds the row locked by another transaction (CR-03, AQP-675)? The caller turns it into a 409 in plain words: a refused lock is "busy", not
 * "broken", and the call did not wait. The code is read as `postgresCodeOf` reads it (the driver's own, or inside the adapter error Prisma 7 wraps it in), through a cause chain that stops after a few links.
 */
export function isLockNotAvailable(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (error['code'] === LOCK_NOT_AVAILABLE) return true;
  const adapterError = isRecord(error['meta']) ? error['meta']['driverAdapterError'] : undefined;
  const driverCause = isRecord(adapterError) ? adapterError['cause'] : undefined;
  if (isRecord(driverCause) && (driverCause['originalCode'] === LOCK_NOT_AVAILABLE || driverCause['code'] === LOCK_NOT_AVAILABLE)) return true;
  return isLockNotAvailable(error['cause'], depth + 1);
}

/** PostgreSQL's error code for `no_data_found`, which `purge_hidden_checkpoint(uuid)` raises when no hidden checkpoint has the ID it was given (CR-03, AQP-679). */
const NO_DATA_FOUND = 'P0002';

/** Is this (or an error it wraps) `no_data_found`? Read as `isLockNotAvailable` reads a code: the driver's own, or inside the adapter error Prisma 7 wraps it in. */
export function isNoDataFound(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (error['code'] === NO_DATA_FOUND) return true;
  const driverCause = driverCauseOf(error);
  if (driverCause !== undefined && (driverCause['originalCode'] === NO_DATA_FOUND || driverCause['code'] === NO_DATA_FOUND)) return true;
  return isNoDataFound(error['cause'], depth + 1);
}

/** Prisma's code for an update or delete of a row that is not there. */
const RECORD_NOT_FOUND = 'P2025';

/** Is this the error Prisma raises when the row an update asked for does not exist? Repositories turn it into `null`. */
export function isRecordNotFound(error: unknown): boolean {
  return isRecord(error) && error['code'] === RECORD_NOT_FOUND;
}

/** PostgreSQL's codes for a deadlock and for a serialization failure, and Prisma's own code for both ("a write conflict or a deadlock"). */
const CONCURRENCY_FAILURES: ReadonlyArray<unknown> = ['40P01', '40001', 'P2034'];

/**
 * Did this statement lose to a concurrent transaction: a deadlock (`40P01`) or a serialization failure (`40001`)? Looks through the driver's wrapping and the cause chain. A caller that can safely say "the state changed,
 * look again" maps it to its own 409 (the revert's `REVERT_BASE_CHANGED`); every other error is none of its business.
 */
export function isConcurrencyFailure(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (CONCURRENCY_FAILURES.includes(error['code'])) return true;
  const adapterError = isRecord(error['meta']) ? error['meta']['driverAdapterError'] : undefined;
  const driverCause = isRecord(adapterError) ? adapterError['cause'] : undefined;
  if (isRecord(driverCause) && CONCURRENCY_FAILURES.includes(driverCause['originalCode'] ?? driverCause['code'])) return true;
  return isConcurrencyFailure(error['cause'], depth + 1);
}

/** Prisma's code for an interactive transaction that is no longer open: it ran past its `timeout` (or its start waited past `maxWait`), so Prisma ended it. Nothing the transaction wrote is kept. */
const TRANSACTION_CLOSED = 'P2028';

/** Did Prisma end this transaction because its time budget ran out (P2028)? Looks through the cause chain. The caller may answer "busy, try again": nothing was committed. */
export function isTransactionClosed(error: unknown, depth = 0): boolean {
  if (!isRecord(error) || depth > MAX_CAUSE_DEPTH) return false;
  if (error['code'] === TRANSACTION_CLOSED) return true;
  return isTransactionClosed(error['cause'], depth + 1);
}

/** `DatabaseBusyError` (with the original as its cause) for a timeout; the same value for anything else. */
export function translateDatabaseError(error: unknown): unknown {
  return isBusyError(error) ? new DatabaseBusyError({ cause: error }) : error;
}

/** Runs a database operation and translates its timeout errors. Wrap each repository method in it. */
export async function withDatabaseErrors<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw translateDatabaseError(error);
  }
}
