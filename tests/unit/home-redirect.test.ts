import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HOME_PATH } from '@/lib/auth/return-path';
import { queueTitleFor, type RoleName } from '@/lib/auth/roles';
import type { AuthenticatedUser } from '@/server/auth/session';

/**
 * AQP-530 (DEF-164), AC-A and AC-B: the bare address "/" is not a page. After the person is checked it redirects to the landing page, `/queue`
 * for every role, taken from `HOME_PATH`. The check comes first, so a signed-out visitor, a person who must set a new password and a role the
 * manifest does not list never reach the redirect. The full chain (real guard, real session) is in tests/security/role-matrix.test.ts.
 */

const mocks = vi.hoisted(() => ({
  authorizePage: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock('@/server/http/page-access', () => ({ authorizePage: mocks.authorizePage }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));

const { default: HomePage } = await import('@/app/(portal)/page');

function person(role: RoleName): AuthenticatedUser {
  return { id: `u-${role}`, name: 'Invented Person', email: 'person@example.test', role, mustChangePassword: false };
}

beforeEach(() => {
  mocks.authorizePage.mockReset();
  mocks.redirect.mockClear();
});

describe('AQP-530: "/" sends the person to their landing page', () => {
  it.each([
    ['ENGINEER', 'My tasks'],
    ['LEAD', 'Task queue'],
    ['ADMIN', 'Task queue'],
  ] as const)('AC-A: %s is redirected to the landing page, whose title is "%s"', async (role, title) => {
    mocks.authorizePage.mockResolvedValue(person(role));
    await expect(HomePage()).rejects.toThrow(`NEXT_REDIRECT:${HOME_PATH}`);
    expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith(HOME_PATH);
    expect(queueTitleFor(role)).toBe(title);
  });

  it('AC-A: the landing page is /queue, one hop, and never "/" itself (AC-D)', () => {
    expect(HOME_PATH).toBe('/queue');
  });

  it('AC-B: the person is checked first, with the address "/"', async () => {
    mocks.authorizePage.mockResolvedValue(person('LEAD'));
    await expect(HomePage()).rejects.toThrow('NEXT_REDIRECT');
    expect(mocks.authorizePage).toHaveBeenCalledExactlyOnceWith('/');
    expect(mocks.authorizePage.mock.invocationCallOrder[0]).toBeLessThan(mocks.redirect.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY);
  });

  it.each(['NEXT_REDIRECT:/sign-in?callbackUrl=%2F', 'NEXT_REDIRECT:/account', 'NEXT_FORBIDDEN'])('AC-B: when the check stops the request (%s), the page redirects nowhere else', async (signal) => {
    mocks.authorizePage.mockRejectedValue(new Error(signal));
    await expect(HomePage()).rejects.toThrow(signal);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
