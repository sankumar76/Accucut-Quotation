import type { Prisma } from '../../generated/prisma/client';

import { withDatabaseErrors } from './database-errors';
import type { PrismaClient } from './prisma-client';

/**
 * One database transaction that several repositories share (STORY-01.07; architecture section 4.1: the audit entry is
 * "appended in the caller's transaction"). A service that changes something and must record it opens a transaction with
 * `TransactionRunner.run`, hands the `Transaction` it is given to each repository call, and the whole is committed when the
 * callback returns and rolled back when it throws. Nothing in between is visible to another connection.
 *
 * `Transaction` is deliberately opaque. Only a repository may turn it back into a database client (`clientFor`), because
 * only `src/server/repositories` may import Prisma (architecture section 10); a service carries the handle from one repository
 * to the next without knowing what is inside. A repository method that takes `tx?` runs in that transaction when one is given
 * and on its own otherwise; a method that must never run alone (the audit append) takes `tx` as required, so the compiler
 * refuses a call without one.
 */

/**
 * An open transaction. Created by `TransactionRunner.run` and valid only until its callback returns. A handle that did not come
 * from a runner has no client behind it, and `clientFor` refuses it, so forging one cannot reach the database.
 */
export interface Transaction {
  readonly kind: 'database-transaction';
}

/** The handle of a runner that has no database behind it (the in-memory runner of the unit tests). */
export function createTransactionHandle(): Transaction {
  return Object.freeze({ kind: 'database-transaction' });
}

/**
 * How a transaction is run. `isolation: 'repeatable-read'` gives every read in it **one snapshot** of the database (STORY-07.04 AC-4): a change another connection commits after the first read is not seen by the
 * later ones, so what the callback reads is one consistent moment. `isolation: 'read-committed'` names the database's default, for a transaction that depends on it: each statement sees what was committed when it started (the
 * revert counts open estimates after a row lock, ADR-022 Addendum 3 point 7f, DL-960 C14). Without either the transaction is the database's default.
 */
export interface TransactionOptions {
  readonly isolation?: 'repeatable-read' | 'read-committed';
  /** A budget of this one call, in place of the default 5 s to wait and 10 s to run (the customer import's confirm, STORY-14.03). */
  readonly budget?: TransactionBudget;
}

/**
 * The time one transaction may take, for a call that needs more than the default (STORY-14.03; sizing r7 3.2). `statementTimeoutMilliseconds` is set with `SET LOCAL`, so it ends with the transaction and the
 * pool's own limit (10 s) stays what it is for every other call. All three are whole milliseconds.
 */
export interface TransactionBudget {
  readonly maxWaitMilliseconds: number;
  readonly timeoutMilliseconds: number;
  readonly statementTimeoutMilliseconds: number;
}

/** The customer import's confirm writes up to 2,000 customers in one transaction: 30 s in all and per statement (NFR-037), 5 s to wait for a connection as for every call. */
export const IMPORT_TRANSACTION_BUDGET: TransactionBudget = {
  maxWaitMilliseconds: 5_000,
  timeoutMilliseconds: 30_000,
  statementTimeoutMilliseconds: 30_000,
};

/**
 * The revert of the configuration and the master data (CR-03, AQP-671; ADR-022 Addendum 5 point 3). At the NFR-011 volume (500 customers x 50 items, 25,000 rate cells) it is a legitimately long transaction, as the import's
 * confirm is: it takes the table locks, reads and plans, checks the password (one argon2id) and writes the five masters, and about 3 to 4.5 s is normal on the development machine. The 10 s default of the runner was set for short
 * transactions (ruling R4). 20 s to run is four times NFR-033's whole call and leaves room under the 15 s regression bound of the pull-request path; 10 s per statement is the pool's own limit, set here again so the budget says
 * it. This is a product limit and not a test timeout, and it is not a remedy for NFR-033. The wait for a connection stays 5 s as for every call.
 *
 * What the longer transaction costs, and why 20 s is the most it may be: the revert holds the six master table locks (SHARE ROW EXCLUSIVE) from the first statement to the commit, so every master write waits that long at most, and
 * a revert is rare and Admin only. It must stay below both 30 s limits: the pool's idle-in-transaction limit (`POOL_SETTINGS.app.idleInTransactionTimeoutMillis`, 30 s), so a pause between two statements cannot end the session
 * first, and the import's own 30 s (`CUSTOMER_IMPORT_CHANGE_MARGIN_MS`): the margin of the import preview's change check covers every writer of a customer row, and the revert writes customer rate cells, never a customer, so
 * it does not have to raise that margin; a revert that ever wrote a customer row would have to stay below it.
 */
export const REVERT_TRANSACTION_BUDGET: TransactionBudget = {
  maxWaitMilliseconds: 5_000,
  timeoutMilliseconds: 20_000,
  statementTimeoutMilliseconds: 10_000,
};

/**
 * How long before a preview's `previewedAt` a customer write still counts as "changed since the preview" (ADR-023 12.2.6, risk R-C4-15). A customer write sets `updated_at` to the start of its own transaction, so a writer that
 * began before the preview and committed after the preview had read is invisible to the preview and looks older than it. Such a write lasts at most the import's own transaction budget, and this margin **is** that budget, so
 * the two cannot drift: a customer writer whose transaction can run longer must raise the budget, and with it the margin.
 */
export const CUSTOMER_IMPORT_CHANGE_MARGIN_MS = IMPORT_TRANSACTION_BUDGET.timeoutMilliseconds;

export interface TransactionRunner {
  /**
   * Runs `work` in one transaction: committed if it resolves, rolled back (and the error rethrown unchanged) if it rejects.
   * A timeout of the database is turned into `DatabaseBusyError`, as for any other repository call.
   */
  run<T>(work: (tx: Transaction) => Promise<T>, options?: TransactionOptions): Promise<T>;
}

/** Longest wait for a free connection, and longest a transaction may take (the app's statement limit is 10 s; architecture ruling R4). */
const TRANSACTION_MAX_WAIT_MILLISECONDS = 5_000;
const TRANSACTION_TIMEOUT_MILLISECONDS = 10_000;

/** Which client belongs to which open transaction. A `WeakMap`, so a finished transaction is not kept alive. */
const clients = new WeakMap<object, Prisma.TransactionClient>();

/** The client to use: the transaction's when one is given, the plain client otherwise. For repositories only. */
export function clientFor(db: PrismaClient, tx?: Transaction): Prisma.TransactionClient {
  if (tx === undefined) return db;
  const client = clients.get(tx);
  if (client === undefined) throw new Error('This transaction was not opened by a TransactionRunner, or has finished.');
  return client;
}

export function createTransactionRunner(db: PrismaClient): TransactionRunner {
  return {
    run(work, options = {}) {
      const budget = options.budget;
      if (budget !== undefined && !Object.values(budget).every((milliseconds) => Number.isSafeInteger(milliseconds) && milliseconds > 0)) {
        return Promise.reject(new Error('A transaction budget is whole milliseconds above zero.'));
      }
      return withDatabaseErrors(() =>
        db.$transaction(
          async (client) => {
            const tx = createTransactionHandle();
            clients.set(tx, client);
            try {
              // A number checked to be whole, so nothing but digits reaches the statement.
              if (budget !== undefined) await client.$executeRawUnsafe(`SET LOCAL statement_timeout = ${budget.statementTimeoutMilliseconds}`);
              return await work(tx);
            } finally {
              // The client is dead once the callback returns; a handle kept by mistake must not reach it.
              clients.delete(tx);
            }
          },
          {
            maxWait: budget?.maxWaitMilliseconds ?? TRANSACTION_MAX_WAIT_MILLISECONDS,
            timeout: budget?.timeoutMilliseconds ?? TRANSACTION_TIMEOUT_MILLISECONDS,
            ...(options.isolation === 'repeatable-read' ? { isolationLevel: 'RepeatableRead' as const } : {}),
            ...(options.isolation === 'read-committed' ? { isolationLevel: 'ReadCommitted' as const } : {}),
          },
        ),
      );
    },
  };
}
