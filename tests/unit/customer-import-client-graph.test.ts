import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The first-load JS of the import page (NFR-009, 200,000 bytes gzip; STORY-14.02 AC-1). The page's client code reads three numbers and one sentence from the preview module, and that module builds the answer's zod schemas,
 * so importing it for those pulled zod into the page's first load (207.6 KB measured in CI, 20 KB over the list page). The client reads the zod-free module `customer-import-limits.ts` instead, and this test follows
 * every value import of the page's client files and fails when any module they reach imports `zod` or the preview module. A type-only import is erased by the compiler and is not followed.
 */

const ROOT = resolve(__dirname, '../..');
const CLIENT_FILES = [
  'src/components/features/masters/customer-import-screen.tsx',
  'src/components/features/masters/use-customer-import.ts',
  'src/components/features/masters/customer-import-texts.ts',
  'src/lib/masters/customer-import-client.ts',
];
// The preview step (STORY-14.02 AC-5 to AC-8) is a chunk of its own, fetched after the page is up; it must be zod-free too, since the server's schemas are never to reach a browser.
const LAZY_FILES = ['src/components/features/masters/customer-import-preview-view.tsx', 'src/components/features/masters/customer-import-preview-texts.ts'];
const PREVIEW_VIEW = LAZY_FILES[0] ?? '';
const SERVER_ONLY_MODULE = 'src/lib/masters/customer-import-preview.ts';

const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g;

function localFile(from: string, specifier: string): string | null {
  const base = specifier.startsWith('@/') ? join(ROOT, 'src', specifier.slice(2)) : specifier.startsWith('.') ? resolve(dirname(join(ROOT, from)), specifier) : null;
  if (base === null) return null;
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(candidate)) return candidate.slice(ROOT.length + 1).replaceAll('\\', '/');
  }
  return null;
}

/** True when nothing of the import survives compilation: `import type ...`, or braces whose every name is `type X`. */
function isErased(typeKeyword: string | undefined, names: string): boolean {
  if (typeKeyword !== undefined) return true;
  const inside = /^\{([\s\S]*)\}$/.exec(names.trim());
  return inside?.[1] !== undefined && inside[1].split(',').filter((part) => part.trim() !== '').every((part) => part.trim().startsWith('type '));
}

/** The value imports of a file: the local files it reads, and the packages by name. */
function valueImports(file: string): { local: string[]; packages: string[] } {
  const text = readFileSync(join(ROOT, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const local: string[] = [];
  const packages: string[] = [];
  for (const [, typeKeyword, names, specifier] of text.matchAll(IMPORT)) {
    if (specifier === undefined || isErased(typeKeyword, names ?? '')) continue;
    const found = localFile(file, specifier);
    if (found !== null) local.push(found);
    else packages.push(specifier);
  }
  return { local, packages };
}

function closure(starts: ReadonlyArray<string>): Map<string, string[]> {
  const seen = new Map<string, string[]>();
  const queue = [...starts];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    const { local, packages } = valueImports(file);
    seen.set(file, packages);
    queue.push(...local);
  }
  return seen;
}

describe('the first-load code of the import page (NFR-009)', () => {
  const reached = closure(CLIENT_FILES);

  it('follows the client files and finds what they import (a scan that read nothing cannot pass)', () => {
    expect(reached.size).toBeGreaterThan(CLIENT_FILES.length);
    expect(reached.has('src/lib/masters/customer-import-limits.ts')).toBe(true);
  });

  it('never reaches the preview module, which builds the zod schemas of the server answer', () => {
    expect([...reached.keys()]).not.toContain(SERVER_ONLY_MODULE);
  });

  it('does not reach the preview view by a value import: the six tabs are fetched after the page is up, not shipped with it', () => {
    expect([...reached.keys()]).not.toContain(PREVIEW_VIEW);
    expect([...reached.keys()]).not.toContain('src/components/features/masters/customer-import-preview-texts.ts');
  });

  it('keeps the lazy preview chunk free of zod and of the preview module too', () => {
    const lazy = closure(LAZY_FILES);
    expect([...lazy.keys()]).not.toContain(SERVER_ONLY_MODULE);
    expect([...lazy].filter(([, packages]) => packages.includes('zod'))).toEqual([]);
  });

  it('never reaches zod', () => {
    const importers = [...reached].filter(([, packages]) => packages.includes('zod')).map(([file]) => file);
    expect(importers).toEqual([]);
  });
});
