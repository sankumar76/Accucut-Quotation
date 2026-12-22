import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * The reader condition of the customer import (DL-645 (5); GHSA-2756-j7rr-9464; STORY-14.02 AC-2; risk R-C4-3). The import reads an uploaded workbook only through `workbook.xlsx.load(buffer)`, which in the installed
 * ExcelJS opens the archive with JSZip in memory, and never through `unzipper` (whose extract is the part the advisory concerns). These tests are static, so a later change that brings the other reader in fails here
 * and not in review.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|mjs)$/.test(name) ? [path] : [];
  });
}

/** The code without its comments, so a comment that explains the rule is not taken for a breach of it. */
const withoutComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const SOURCES = sourceFiles(join(ROOT, 'src')).map((path) => ({ file: relative(ROOT, path).replaceAll('\\', '/'), text: withoutComments(readFileSync(path, 'utf8')) }));

describe('how an uploaded workbook is read', () => {
  it('no file under src imports unzipper, as a static import, a require or a literal import()', () => {
    const offenders = SOURCES.filter(({ text }) => /(?:from\s+|require\(\s*|import\(\s*)['"]unzipper['"]/.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it('nothing under src uses the streaming reader (stream.xlsx.WorkbookReader), the one that goes through unzipper', () => {
    const offenders = SOURCES.filter(({ text }) => /WorkbookReader|stream\.xlsx/.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it('the one reader calls load() on a buffer and nothing that writes to the file system', () => {
    const reader = SOURCES.find(({ file }) => file === 'src/server/export/read-customer-workbook.ts');
    expect(reader?.text).toMatch(/xlsx\.load\(/);
    const writers = /\b(?:writeFile|writeFileSync|createWriteStream|mkdtemp|mkdtempSync|mkdir|mkdirSync|appendFile|appendFileSync)\b|from\s+['"](?:node:)?fs(?:\/promises)?['"]/;
    for (const file of ['src/server/export/read-customer-workbook.ts', 'src/lib/masters/customer-import-zip.ts', 'src/server/services/customer-import-service.ts', 'src/server/services/customer-import-token.ts']) {
      expect(SOURCES.find((source) => source.file === file)?.text, file).not.toMatch(writers);
    }
  });

  it('the installed ExcelJS opens the archive in memory with JSZip.loadAsync, and has a reader that does not use unzipper in load()', () => {
    const xlsx = readFileSync(join(ROOT, 'node_modules/exceljs/lib/xlsx/xlsx.js'), 'utf8');
    const load = xlsx.slice(xlsx.indexOf('async load('), xlsx.indexOf('async load(') + 2_500);
    expect(load).toContain('JSZip.loadAsync');
    expect(load).not.toMatch(/unzipper/);
  });

  it('the unzipper that the advisory concerns is installed at 0.12.4 or later, and the override that pins it is in package.json', () => {
    const atLeast = (version: string): boolean => {
      const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
      return major > 0 || minor > 12 || (minor === 12 && patch >= 4);
    };
    const installed = JSON.parse(readFileSync(join(ROOT, 'node_modules/unzipper/package.json'), 'utf8')) as { version: string };
    expect(atLeast(installed.version)).toBe(true);
    const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { overrides?: { exceljs?: { unzipper?: string } } };
    expect(atLeast(manifest.overrides?.exceljs?.unzipper ?? '0.0.0')).toBe(true);
  });
});
