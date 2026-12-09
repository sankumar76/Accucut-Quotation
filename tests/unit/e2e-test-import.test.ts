import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * QLT-01 (#1052, DL-664): the Content Security Policy watch lives in the `test` of `tests/e2e/support/test.ts`, so a spec that takes `test` from '@playwright/test' directly is
 * a spec nobody watches. Every `*.spec.ts` imports `test` from './support/test'. `expect` and the types still come from '@playwright/test'.
 */

const E2E = fileURLToPath(new URL('../e2e/', import.meta.url));
const specs = readdirSync(E2E).filter((name) => name.endsWith('.spec.ts'));

/** The names an import of '@playwright/test' brings in, as written (`test`, `expect`, `type Page`). */
function playwrightImports(source: string): string[] {
  return [...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@playwright\/test'/g)].flatMap((match) =>
    (match[1] ?? '').split(',').map((name) => name.trim()).filter(Boolean),
  );
}

describe('every E2E spec uses the watched test (QLT-01)', () => {
  it('finds the specs', () => {
    expect(specs.length).toBeGreaterThan(100);
  });

  it.each(specs)('%s takes `test` from ./support/test, not from @playwright/test', (name) => {
    const source = readFileSync(`${E2E}${name}`, 'utf8');
    expect(playwrightImports(source), 'test comes from ./support/test').not.toContain('test');
    expect(source, 'the watched test is imported').toMatch(/import \{[^}]*\btest\b[^}]*\} from '\.\/support\/test';/);
  });
});
