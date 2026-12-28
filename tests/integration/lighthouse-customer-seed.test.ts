import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { CUSTOMER_VOLUME_COUNT, INVENTED_PHONES } from '../../scripts/lib/lighthouse-data';
import { openAuthDatabase, type AuthDatabase } from '../support/auth-database';

/**
 * DEF-248 (AQP-693): the nightly job reads the Customers list at 2,000 customers, each with phone numbers and an e-mail address, so the seed's top-up (`seed-lighthouse-data.ts --top-up-customers`) is run here against a
 * throwaway database, as the job runs it, and what it wrote is read back. Every value is invented.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function topUp(databaseUrl: string): Promise<{ readonly code: number | null; readonly output: string }> {
  return new Promise((resolve, reject) => {
    const passed = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'TEMP', 'TMP', 'HOME', 'USERPROFILE'].flatMap((name) => (process.env[name] === undefined ? [] : [[name, process.env[name]]])));
    const child = spawn(process.execPath, ['--conditions=react-server', '--import', 'tsx', 'scripts/seed-lighthouse-data.ts', '--top-up-customers'], { cwd: ROOT, env: { NODE_ENV: 'test', ...passed, DATABASE_URL: databaseUrl } });
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output }));
  });
}

let db: AuthDatabase;
let first: { readonly code: number | null; readonly output: string };
let again: { readonly code: number | null; readonly output: string };

beforeAll(async () => {
  db = await openAuthDatabase();
  first = await topUp(db.database.runtimeUrl);
  again = await topUp(db.database.runtimeUrl);
}, 240_000);

afterAll(async () => {
  await db.close();
});

const count = async (sql: string): Promise<number> => Number((await db.owner.query<{ n: string }>(sql)).rows[0]?.n);

describe('seed-lighthouse-data --top-up-customers', () => {
  it('runs, and runs again without adding anything twice', () => {
    expect(first.output).toContain(`${CUSTOMER_VOLUME_COUNT} customers`);
    expect(first.code).toBe(0);
    expect(again.code).toBe(0);
  });

  it('makes 2,000 customers, each with an e-mail address at example.test and two phone numbers from the invented range', async () => {
    expect(await count('SELECT count(*) AS n FROM customers')).toBe(CUSTOMER_VOLUME_COUNT);
    expect(await count("SELECT count(*) AS n FROM customers WHERE email LIKE 'buyer-%@example.test'")).toBe(CUSTOMER_VOLUME_COUNT);
    expect(await count('SELECT count(*) AS n FROM customer_phones')).toBe(2 * CUSTOMER_VOLUME_COUNT);
    const numbers = (await db.owner.query<{ number: string }>('SELECT DISTINCT number FROM customer_phones ORDER BY number')).rows.map((row) => row.number);
    expect(numbers).toEqual(INVENTED_PHONES);
  });

  it('keeps the legacy phone text equal to the phone list, as the app writes it', async () => {
    expect(
      await count("SELECT count(*) AS n FROM customers c WHERE c.phone IS DISTINCT FROM (SELECT string_agg(p.number, ', ' ORDER BY p.position) FROM customer_phones p WHERE p.customer_id = c.id)"),
    ).toBe(0);
  });

  it('gives every customer a rate for every Process Master item', async () => {
    const items = await count('SELECT count(*) AS n FROM process_items');
    expect(items).toBeGreaterThan(0);
    expect(await count('SELECT count(*) AS n FROM customer_rates')).toBe(items * CUSTOMER_VOLUME_COUNT);
  });
});
