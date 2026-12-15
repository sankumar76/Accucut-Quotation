import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { CUSTOMER_IMPORT_TOKEN_HEADER } from '@/lib/masters/customer-import-token';
import { MILLISECONDS_PER_MINUTE } from '@/lib/time';
import type { AuthenticatedUser } from '@/server/auth/session';
import type { CustomerImportConfirmer } from '@/server/services/customer-import-confirm-service';
import { createStepUpService } from '@/server/services/step-up-service';

import { openAuthDatabase, type AuthDatabase } from '../../support/auth-database';
import { createTestHasher, insertUser } from '../../support/builders/user';

/**
 * STORY-14.03 AC-2 (SQR-584-18 of the combined review), against real PostgreSQL in a throwaway database: the lockout **through the import confirm route's POST**. The route is the real one, in front of the real `withRoute`, and
 * the step-up service is the real one over the real repositories and the real throttle statement, with a clock the test moves. Only the session, the logger and the confirm itself (a spy: what is written is proved elsewhere)
 * are replaced. Five wrong passwords block the Admin for 15 minutes; the right one is then refused with 429 `STEP_UP_LOCKED` and the confirm is never reached, still just before 15 minutes, and free at 15 minutes.
 * `tests/integration/auth/step-up.test.ts` proves the same window through a test route, and `tests/security/customer-import-confirm-route.test.ts` the order of refusal over fake repositories; this is the one case that joins them.
 * Every name, address and password is invented.
 */

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  holder: { stepUp: null as unknown, confirmer: null as unknown },
}));

vi.mock('@/server/auth/session', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/lib/logger', () => ({ logger: { debug: mocks.debug, info: mocks.info, warn: mocks.warn, error: mocks.error } }));
vi.mock('@/server/composition', () => ({ getStepUpService: () => mocks.holder.stepUp, getCustomerImportConfirmer: () => mocks.holder.confirmer }));

const { POST } = await import('@/app/api/v1/customers/import/confirm/route');

const APP_ORIGIN = 'https://portal.example.test';
const KEY_SECRET = 'invented-throttle-key-material';
const RIGHT = ['Tn4#vLm8', 'Qz', 'right'].join('@');
const WRONG = ['Not', 'the', 'right', '1!'].join('-');
const TOKEN = ['invented', 'token', 'value'].join('.');
const START = new Date('2026-12-14T10:00:00.000Z');
const BLOCK = 15 * MILLISECONDS_PER_MINUTE;
const WRONG_ATTEMPTS = 5;

const RESULT = {
  version: 2,
  replayed: false,
  previewId: '0b8bb0a6-4a42-4f1c-8a2e-6d0a3f1b9c10',
  fileName: 'example.xlsx',
  previewed: { toAdd: 1, toUpdate: 0, restored: 0, noChange: 0, problemRows: 0, clearedFields: 0, removedNumbers: 0 },
  applied: { added: 1, updated: 0, restored: 0, noChange: 0, skipped: 0, clearedFields: 0, removedNumbers: 0, rowsWithWarnings: 0 },
  added: [{ excelRow: 2, shortName: 'EXPUMP', name: 'Example Pumps Pvt Ltd' }],
  restored: [],
  skipped: [],
  warnings: [],
};

let db: AuthDatabase;
let now: Date;
let user: AuthenticatedUser;
const confirm = vi.fn();

beforeAll(async () => {
  db = await openAuthDatabase();
  const hasher = createTestHasher();
  const { id, email } = await insertUser(db.users, hasher, { email: 'invented.admin@example.test', role: 'ADMIN', password: RIGHT });
  user = { id, name: 'Invented Admin', email, role: 'ADMIN', mustChangePassword: false };
  mocks.holder.stepUp = createStepUpService({ users: db.users, throttles: db.throttles, hasher, clock: { now: () => now }, keySecret: KEY_SECRET });
  mocks.holder.confirmer = { confirm } satisfies CustomerImportConfirmer;
});

afterAll(async () => {
  await db.close();
});

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  now = new Date(START);
  confirm.mockReset();
  confirm.mockResolvedValue(RESULT);
  mocks.requireUser.mockReset();
  mocks.requireUser.mockResolvedValue(user);
});

/** The confirm's POST: the password first, then the acknowledged totals and the file, with the preview's token in its header. */
function post(password: string): Request {
  const form = new FormData();
  form.append('password', password);
  form.append('acknowledged', JSON.stringify({ clearedFields: 0, removedNumbers: 0 }));
  form.append('file', new Blob(['PK invented workbook bytes']), 'example.xlsx');
  return new Request(`${APP_ORIGIN}/api/v1/customers/import/confirm`, { method: 'POST', headers: { origin: APP_ORIGIN, [CUSTOMER_IMPORT_TOKEN_HEADER]: TOKEN }, body: form });
}

const codeOf = async (response: Response): Promise<unknown> => ((await response.json()) as { code?: unknown }).code;

describe('the lockout through the import confirm route (AC-2, SQR-584-18)', () => {
  it('five wrong passwords are 422 each, then the right one is 429 STEP_UP_LOCKED with the confirm not reached, still just before 15 minutes, and free at 15 minutes', async () => {
    for (let attempt = 0; attempt < WRONG_ATTEMPTS; attempt += 1) {
      const refused = await POST(post(WRONG));
      expect(refused.status).toBe(422);
      expect(await codeOf(refused)).toBe('STEP_UP_FAILED');
    }

    const locked = await POST(post(RIGHT));
    expect(locked.status).toBe(429);
    expect(await codeOf(locked)).toBe('STEP_UP_LOCKED');

    now = new Date(START.getTime() + BLOCK - 1);
    const almost = await POST(post(RIGHT));
    expect(almost.status).toBe(429);
    expect(await codeOf(almost)).toBe('STEP_UP_LOCKED');
    expect(confirm).not.toHaveBeenCalled();

    now = new Date(START.getTime() + BLOCK);
    const free = await POST(post(RIGHT));
    expect(free.status).toBe(200);
    expect(confirm).toHaveBeenCalledTimes(1);
  });
});
