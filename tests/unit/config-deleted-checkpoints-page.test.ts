import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findPage } from '@/server/http/route-manifest';

/**
 * DL-961 C26 (AQP-678): the Deleted checkpoints page is Admin only, its own address is checked first, and no loading boundary sits beside it (a streamed 200 would come before the 403 of a Lead or an Engineer).
 * What the three roles and a signed-out visitor are answered is `tests/security/role-matrix.test.ts` (every page row, each role, signed out, stale session); the loading rule for every page is
 * `tests/security/loading-boundaries.test.ts`. These cases name this page so a change to it cannot slip past them.
 */

const FOLDER = join(process.cwd(), 'src', 'app', '(portal)', 'config', 'checkpoints', 'deleted');
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

describe('AQP-678 C26: the Deleted checkpoints page', () => {
  it('is an implemented page row for the Admin alone', () => {
    expect(findPage('/config/checkpoints/deleted')).toMatchObject({ kind: 'page', status: 'implemented', roles: ['ADMIN'] });
  });

  it('checks the role with its own address before it reads or builds anything', () => {
    const page = stripComments(readFileSync(join(FOLDER, 'page.tsx'), 'utf8'));
    const guard = page.indexOf("authorizePage('/config/checkpoints/deleted')");
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(page.indexOf('<DeletedCheckpointsScreen'));
    expect(page).not.toMatch(/get[A-Za-z]*Service\(/);
  });

  it('has no loading boundary beside it, only the page and its error boundary', () => {
    expect(readdirSync(FOLDER).sort()).toEqual(['error.tsx', 'page.tsx']);
  });
});
