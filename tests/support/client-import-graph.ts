import { existsSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

/**
 * The value-import graph of a set of client files, for the tests that keep a page's first-load JS in budget (NFR-009, 200,000 bytes gzip). It follows every import, side-effect import and re-export that survives
 * compilation (a type-only import is erased by the compiler, and a dynamic `import()` is a chunk fetched later: neither is followed) through the project's own files (`@/...` and relative paths), and records
 * the packages each file imports by name. It is made to fail loudly, never to pass quietly: a relative or `@/` specifier that names no file throws, so it can never be taken for a package and left unfollowed.
 * `tests/unit/client-import-graph.test.ts` shows each of these cases on an invented graph. Used by the guards of the customer list, the customer page and the import page.
 */

const ROOT = resolve(__dirname, '../..');
const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g;
const SIDE_EFFECT_IMPORT = /(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
const SOURCE_EXTENSION = /\.(?:ts|tsx|js|jsx)$/;

/** Does the specifier name a file of the project (as against a package)? */
const isLocal = (specifier: string): boolean => specifier.startsWith('.') || specifier.startsWith('@/');

/**
 * The project file a local specifier names, as a path from the repository root with forward slashes, or `null`. `from` is the importing file's path in the same form, and `exists` tells whether a path is a
 * file. A specifier may carry `.js`, `.jsx`, `.ts` or `.tsx` (the project's `bundler` resolution maps `.js` to the TypeScript file) or may name a directory, which is its index file.
 */
export function resolveLocalSpecifier(from: string, specifier: string, exists: (file: string) => boolean): string | null {
  const base = specifier.startsWith('@/') ? posix.join('src', specifier.slice(2)) : posix.normalize(posix.join(posix.dirname(from), specifier));
  const bare = base.replace(/\/$/, '').replace(/\.(?:js|jsx)$/, '');
  const candidates = [...(SOURCE_EXTENSION.test(base) ? [base] : []), `${bare}.ts`, `${bare}.tsx`, `${bare}/index.ts`, `${bare}/index.tsx`];
  return candidates.find(exists) ?? null;
}

/** True when nothing of the import survives compilation: `import type ...`, or braces whose every name is `type X`. */
function isErased(typeKeyword: string | undefined, names: string): boolean {
  if (typeKeyword !== undefined) return true;
  const inside = /^\{([\s\S]*)\}$/.exec(names.trim());
  return inside?.[1] !== undefined && inside[1].split(',').filter((part) => part.trim() !== '').every((part) => part.trim().startsWith('type '));
}

/** The value imports of one source text: the project files it reads, and the packages by name. Throws on a local specifier that names no file. */
export function valueImportsOf(source: string, from: string, exists: (file: string) => boolean): { local: string[]; packages: string[] } {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const specifiers: string[] = [];
  for (const [, typeKeyword, names, specifier] of text.matchAll(IMPORT)) {
    if (specifier !== undefined && !isErased(typeKeyword, names ?? '')) specifiers.push(specifier);
  }
  for (const [, specifier] of text.matchAll(SIDE_EFFECT_IMPORT)) {
    if (specifier !== undefined) specifiers.push(specifier);
  }
  const local: string[] = [];
  const packages: string[] = [];
  for (const specifier of specifiers) {
    if (!isLocal(specifier)) {
      packages.push(specifier);
      continue;
    }
    const found = resolveLocalSpecifier(from, specifier, exists);
    if (found === null) throw new Error(`unresolved local import ${specifier} in ${from}: the import graph would not follow it`);
    local.push(found);
  }
  return { local, packages };
}

const existsOnDisk = (file: string): boolean => existsSync(resolve(ROOT, file));

/** Every project file reachable from `starts` by value imports, each with the packages it imports by name. */
export function valueImportClosure(starts: ReadonlyArray<string>): Map<string, string[]> {
  const seen = new Map<string, string[]>();
  const queue = [...starts];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    const { local, packages } = valueImportsOf(readFileSync(resolve(ROOT, file), 'utf8'), file, existsOnDisk);
    seen.set(file, packages);
    queue.push(...local);
  }
  return seen;
}

/** The first line of a project file, for a test that checks a start file really is a client entry. */
export function firstLineOf(file: string): string {
  return readFileSync(resolve(ROOT, file), 'utf8').split(/\r?\n/, 1)[0] ?? '';
}
