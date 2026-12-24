import { describe, expect, it } from 'vitest';

import { POOL_SETTINGS, type PrismaClient } from '@/server/repositories/prisma-client';
import { createTransactionRunner, CUSTOMER_IMPORT_CHANGE_MARGIN_MS, IMPORT_TRANSACTION_BUDGET, REVERT_TRANSACTION_BUDGET } from '@/server/repositories/transaction';

/**
 * STORY-14.03 AC-4 (AQP-615; sizing r7 3.2): the transaction runner takes an optional **per-call budget**: the wait for a connection, the time the transaction may take and the statement limit of that one
 * transaction (`SET LOCAL`, so the pool's own 10 s limit is untouched for every other call). Without a budget the runner is as it was: 5 s to wait, 10 s to run, no `SET LOCAL`.
 */

interface Seen {
  options: Record<string, unknown> | undefined;
  statements: string[];
}

/** A client that records what the runner asked of it; the transaction callback is run at once. */
function fakeDatabase(): { readonly db: PrismaClient; readonly seen: Seen } {
  const seen: Seen = { options: undefined, statements: [] };
  const client = {
    $executeRawUnsafe: (sql: string) => {
      seen.statements.push(sql);
      return Promise.resolve(0);
    },
  };
  const db = {
    $transaction: (work: (c: typeof client) => Promise<unknown>, options: Record<string, unknown>) => {
      seen.options = options;
      return work(client);
    },
  } as unknown as PrismaClient;
  return { db, seen };
}

describe('the per-call transaction budget (AC-4)', () => {
  it('keeps 5 s to wait, 10 s to run and no SET LOCAL without a budget', async () => {
    const { db, seen } = fakeDatabase();
    await createTransactionRunner(db).run(() => Promise.resolve());
    expect(seen.options).toMatchObject({ maxWait: 5_000, timeout: 10_000 });
    expect(seen.statements).toEqual([]);
  });

  it('gives the import 5 s to wait, 30 s to run and a statement limit of 30 s for this one transaction', async () => {
    const { db, seen } = fakeDatabase();
    await createTransactionRunner(db).run(() => Promise.resolve(), { budget: IMPORT_TRANSACTION_BUDGET });
    expect(IMPORT_TRANSACTION_BUDGET).toEqual({ maxWaitMilliseconds: 5_000, timeoutMilliseconds: 30_000, statementTimeoutMilliseconds: 30_000 });
    expect(seen.options).toMatchObject({ maxWait: 5_000, timeout: 30_000 });
    expect(seen.statements).toEqual(['SET LOCAL statement_timeout = 30000']);
  });

  it('gives the revert 5 s to wait, 20 s to run and a statement limit of 10 s for this one transaction (AQP-671, NFR-033: p95 5 s, so the 10 s default left no room under load)', async () => {
    const { db, seen } = fakeDatabase();
    await createTransactionRunner(db).run(() => Promise.resolve(), { budget: REVERT_TRANSACTION_BUDGET });
    expect(REVERT_TRANSACTION_BUDGET).toEqual({ maxWaitMilliseconds: 5_000, timeoutMilliseconds: 20_000, statementTimeoutMilliseconds: 10_000 });
    expect(seen.options).toMatchObject({ maxWait: 5_000, timeout: 20_000 });
    expect(seen.statements).toEqual(['SET LOCAL statement_timeout = 10000']);
  });

  it('keeps the revert below both 30 s limits: the import\'s change margin (a customer write may last that long) and the idle-in-transaction limit of the pool', () => {
    expect(REVERT_TRANSACTION_BUDGET.timeoutMilliseconds).toBeLessThan(CUSTOMER_IMPORT_CHANGE_MARGIN_MS);
    expect(REVERT_TRANSACTION_BUDGET.timeoutMilliseconds).toBeLessThan(POOL_SETTINGS.app.idleInTransactionTimeoutMillis);
  });

  it('has a change margin that equals the import\'s transaction timeout, 30 s, so a customer write that the preview could not see is still flagged (ADR-023 12.2.6, R-C4-15)', () => {
    expect(CUSTOMER_IMPORT_CHANGE_MARGIN_MS).toBe(IMPORT_TRANSACTION_BUDGET.timeoutMilliseconds);
    expect(CUSTOMER_IMPORT_CHANGE_MARGIN_MS).toBe(30_000);
  });

  it('sets the statement limit before the work runs, and refuses a budget that is not whole milliseconds', async () => {
    const { db, seen } = fakeDatabase();
    let statementsWhenWorkStarted = -1;
    await createTransactionRunner(db).run(
      () => {
        statementsWhenWorkStarted = seen.statements.length;
        return Promise.resolve();
      },
      { budget: { maxWaitMilliseconds: 1_000, timeoutMilliseconds: 2_000, statementTimeoutMilliseconds: 1_500 } },
    );
    expect(statementsWhenWorkStarted).toBe(1);
    await expect(
      createTransactionRunner(db).run(() => Promise.resolve(), { budget: { maxWaitMilliseconds: 1_000, timeoutMilliseconds: 2_000, statementTimeoutMilliseconds: 1.5 } }),
    ).rejects.toThrow('whole');
  });
});
