import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * QLT-01 (#1052, DL-664; QLT-1085-04, #1086): the Content Security Policy watch lives in the `test` of `tests/e2e/support/test.ts`, so a spec that takes `test` from '@playwright/test' directly is
 * a spec nobody watches. Every `*.spec.ts` and `*.setup.ts` under tests/e2e, in any folder, imports `test` from the `support/test` file (`./support/test` from the top folder). `expect` and the types still come from '@playwright/test'.
 * A namespace import (`import * as pw from '@playwright/test'`), a renamed `test` (`test as setup`) and double quotes are caught as well.
 */

const E2E = fileURLToPath(new URL('../e2e/', import.meta.url));
const FROM_PLAYWRIGHT = /from\s*['"]@playwright\/test['"]/;

/** The spec and set-up files under a folder, at any depth, as paths relative to it (the `support` folder holds helpers, not specs). */
function specFiles(folder: string, prefix = ''): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return entry.name === 'support' ? [] : specFiles(`${folder}${entry.name}/`, `${prefix}${entry.name}/`);
    return /\.(spec|setup)\.ts$/.test(entry.name) ? [`${prefix}${entry.name}`] : [];
  });
}

/** The names an import of '@playwright/test' brings in, as exported (`test as setup` is `test`), and `*` for a namespace import. */
function playwrightImports(source: string): string[] {
  const named = [...source.matchAll(new RegExp(`import\\s*(?:type\\s*)?\\{([^}]*)\\}\\s*${FROM_PLAYWRIGHT.source}`, 'g'))].flatMap((match) =>
    (match[1] ?? '')
      .split(',')
      .map((name) => (name.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0] ?? '').trim())
      .filter(Boolean),
  );
  const namespaces = [...source.matchAll(new RegExp(`import\\s*\\*\\s*as\\s+\\w+\\s*${FROM_PLAYWRIGHT.source}`, 'g'))].map(() => '*');
  return [...named, ...namespaces];
}

/** Whether the source imports `test` from the watched file (`./support/test`, or `../support/test` from a folder). */
function importsTheWatchedTest(source: string): boolean {
  return /import\s*\{[^}]*\btest\b[^}]*\}\s*from\s*['"](?:\.{1,2}\/)+support\/test['"]/.test(source);
}

const specs = specFiles(E2E);

describe('every E2E spec and set-up file uses the watched test (QLT-01)', () => {
  it('finds the specs, in any folder, and the set-up file', () => {
    expect(specs.length).toBeGreaterThan(100);
    expect(specs).toContain('auth.setup.ts');
  });

  it.each(specs)('%s takes `test` from support/test, not from @playwright/test', (name) => {
    const source = readFileSync(`${E2E}${name}`, 'utf8');
    const imports = playwrightImports(source);
    expect(imports, 'test comes from support/test').not.toContain('test');
    expect(imports, 'no namespace import of @playwright/test').not.toContain('*');
    expect(importsTheWatchedTest(source), 'the watched test is imported').toBe(true);
  });
});

describe('the guard itself reads the imports it should refuse', () => {
  it('sees `test` in single or double quotes, renamed, with `expect` and a type', () => {
    expect(playwrightImports(`import { test } from '@playwright/test';`)).toContain('test');
    expect(playwrightImports(`import { test } from "@playwright/test";`)).toContain('test');
    expect(playwrightImports(`import { expect, test as setup, type Page } from '@playwright/test';`)).toEqual(['expect', 'test', 'Page']);
  });

  it('sees a namespace import in either quote style', () => {
    expect(playwrightImports(`import * as pw from '@playwright/test';`)).toEqual(['*']);
    expect(playwrightImports(`import * as pw from "@playwright/test";`)).toEqual(['*']);
  });

  it('does not see `test` when only `expect` and the types come from @playwright/test', () => {
    expect(playwrightImports(`import { expect, type Page } from '@playwright/test';`)).toEqual(['expect', 'Page']);
    expect(playwrightImports(`import { expect, type Page } from "@playwright/test";`)).not.toContain('test');
  });

  it('accepts the watched test from this folder and from one level down, in either quote style, renamed or not', () => {
    expect(importsTheWatchedTest(`import { test } from './support/test';`)).toBe(true);
    expect(importsTheWatchedTest(`import { test as setup } from "./support/test";`)).toBe(true);
    expect(importsTheWatchedTest(`import { test } from '../support/test';`)).toBe(true);
    expect(importsTheWatchedTest(`import { test } from '@playwright/test';`)).toBe(false);
    expect(importsTheWatchedTest(`import { expect } from './support/test';`)).toBe(false);
  });
});
