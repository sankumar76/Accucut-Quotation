import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * The value-import graph of a set of client files, for the tests that keep a page's first-load JS in budget (NFR-009, 200,000 bytes gzip). It follows every import and re-export that survives compilation
 * (a type-only import is erased by the compiler and is not followed) through the project's own files (`@/...` and relative paths), and records the packages each file imports by name. The same walk as
 * `tests/unit/customer-import-client-graph.test.ts`, kept here so a second page's guard can use it without copying it again.
 */

const ROOT = resolve(__dirname, '../..');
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

/** Every project file reachable from `starts` by value imports, each with the packages it imports by name. */
export function valueImportClosure(starts: ReadonlyArray<string>): Map<string, string[]> {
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

/** The first line of a project file, for a test that checks a start file really is a client entry. */
export function firstLineOf(file: string): string {
  return readFileSync(join(ROOT, file), 'utf8').split(/\r?\n/, 1)[0] ?? '';
}
