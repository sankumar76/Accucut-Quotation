import { describe, expect, it } from 'vitest';

import { resolveLocalSpecifier, valueImportsOf } from '../support/client-import-graph';

/**
 * The walker the first-load guards stand on (NFR-009; SQR-583-73). A guard that can pass while the regression it guards against ships is worse than a false alarm, so each way the walker could go blind is shown
 * here on an invented graph held in memory, with no file of `src` involved: a specifier with an extension, a directory's index file, a side-effect import, and a local import it cannot resolve, which must stop the
 * test run and never be taken for a package.
 */

const FILES = new Set(['src/a/page.tsx', 'src/a/texts.ts', 'src/a/panel.tsx', 'src/lib/limits.ts', 'src/lib/forms/index.ts', 'src/lib/forms/field.tsx']);
const exists = (file: string): boolean => FILES.has(file);
const read = (text: string, from = 'src/a/page.tsx') => valueImportsOf(text, from, exists);

describe('resolving a local specifier', () => {
  it('finds a file by its bare name, with .ts or .tsx', () => {
    expect(resolveLocalSpecifier('src/a/page.tsx', './texts', exists)).toBe('src/a/texts.ts');
    expect(resolveLocalSpecifier('src/a/page.tsx', './panel', exists)).toBe('src/a/panel.tsx');
  });

  it('finds a file named with a .js or .ts extension, as the bundler resolution of the project accepts', () => {
    expect(resolveLocalSpecifier('src/a/page.tsx', './texts.js', exists)).toBe('src/a/texts.ts');
    expect(resolveLocalSpecifier('src/a/page.tsx', './panel.jsx', exists)).toBe('src/a/panel.tsx');
    expect(resolveLocalSpecifier('src/a/page.tsx', './texts.ts', exists)).toBe('src/a/texts.ts');
    expect(resolveLocalSpecifier('src/a/page.tsx', './panel.tsx', exists)).toBe('src/a/panel.tsx');
  });

  it('finds a directory by its index file, and an @/ specifier under src', () => {
    expect(resolveLocalSpecifier('src/a/page.tsx', '@/lib/forms', exists)).toBe('src/lib/forms/index.ts');
    expect(resolveLocalSpecifier('src/a/page.tsx', '../lib/forms/', exists)).toBe('src/lib/forms/index.ts');
    expect(resolveLocalSpecifier('src/a/page.tsx', '@/lib/forms/field', exists)).toBe('src/lib/forms/field.tsx');
  });

  it('gives null for a specifier that names no file', () => {
    expect(resolveLocalSpecifier('src/a/page.tsx', './nope', exists)).toBeNull();
  });
});

describe('the value imports of a source text', () => {
  it('follows import and export-from, in any spelling of the extension', () => {
    const found = read("import { A } from './texts.js';\nexport { B } from '@/lib/limits';\nexport * from './panel';\nimport C, { type D } from './texts';");
    expect(found.local.sort()).toEqual(['src/a/panel.tsx', 'src/a/texts.ts', 'src/a/texts.ts', 'src/lib/limits.ts']);
    expect(found.packages).toEqual([]);
  });

  it('follows a side-effect import, with or without the extension', () => {
    expect(read("import './texts';").local).toEqual(['src/a/texts.ts']);
    expect(read("import './texts.js';").local).toEqual(['src/a/texts.ts']);
    expect(read("import'@/lib/limits';").local).toEqual(['src/lib/limits.ts']);
  });

  it('records a package by name, for a side-effect import too, and follows no local file for it', () => {
    const found = read("import { z } from 'zod';\nimport 'server-only';");
    expect(found.packages.sort()).toEqual(['server-only', 'zod']);
    expect(found.local).toEqual([]);
  });

  it('does not follow what the compiler erases or what runs later: a type import, a type-only list, a dynamic import and a comment', () => {
    const found = read("import type { A } from './texts';\nimport { type B, type C } from './panel';\nconst later = () => import('./texts');\n// import { X } from './panel';\n/* import './panel'; */");
    expect(found).toEqual({ local: [], packages: [] });
  });

  it('throws on a relative or @/ specifier it cannot resolve, and names the file and the specifier, instead of filing it as a package', () => {
    expect(() => read("import { A } from './missing';")).toThrow(/unresolved local import \.\/missing in src\/a\/page\.tsx/);
    expect(() => read("import { A } from './missing.js';")).toThrow(/unresolved local import/);
    expect(() => read("import '@/nope';")).toThrow(/unresolved local import @\/nope/);
    expect(() => read("export * from '../gone';")).toThrow(/unresolved local import \.\.\/gone/);
  });
});
