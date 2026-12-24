import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * CR-03 (AQP-670 AC-C32-1; ADR-022 Addendum 2 point 3): `upsertMasterSnapshot` is the ONLY writer of `master_snapshots` in application code. A second writer, in a service, a script or a seed, could store a row whose hash does
 * not match its content, or a second row for one state, and a checkpoint would then hold a state the list cannot match. This scan reads every source file under `src/` and `scripts/` and fails CI on a third writer: an `INSERT`
 * into `master_snapshots` anywhere but inside the body of `upsertMasterSnapshot`, or any write through the Prisma model (`masterSnapshot.create`, `createMany`, `upsert`, `update`, `updateMany`, `delete`, `deleteMany`).
 * (A purge that deletes an unreferenced snapshot is a different statement, C6, and is not an insert.) The migrations and the tests are outside this scan: they build fixtures as the owner or the runtime role on purpose.
 */

const ROOT = process.cwd();
const SCANNED_DIRECTORIES = ['src', 'scripts'];
const SOURCE_FILE = /\.(?:ts|tsx|mts|cts|js|mjs|cjs|sql)$/;
const WRITER_FILE = ['src', 'server', 'repositories', 'master-snapshot-repository.ts'].join('/');
const INSERT_INTO_SNAPSHOTS = /INSERT\s+INTO\s+(?:public\.)?"?master_snapshots\b/gi;
const PRISMA_WRITE = /\.masterSnapshot\s*\.\s*(?:create|createMany|createManyAndReturn|upsert|update|updateMany|delete|deleteMany)\s*\(/g;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === 'generated' || entry.name === 'node_modules' ? [] : sourceFiles(path);
    return SOURCE_FILE.test(entry.name) ? [path] : [];
  });
}

const files = SCANNED_DIRECTORIES.flatMap((directory) => sourceFiles(join(ROOT, directory))).map((path) => ({
  path: relative(ROOT, path).split(sep).join('/'),
  text: readFileSync(path, 'utf8'),
}));

/** The text of one top-level function declaration, from its `function` line to the first closing brace in column 0. */
function bodyOf(text: string, name: string): { start: number; end: number } {
  const start = text.indexOf(`function ${name}(`);
  if (start < 0) return { start: -1, end: -1 };
  const close = text.indexOf('\n}', start);
  return { start, end: close < 0 ? text.length : close + 2 };
}

describe('the one writer of master_snapshots', () => {
  it('scans real files (a scan of nothing proves nothing)', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((file) => file.path === WRITER_FILE)).toBe(true);
  });

  it('finds an INSERT into master_snapshots in exactly one place: the body of upsertMasterSnapshot', () => {
    const hits = files.flatMap((file) => [...file.text.matchAll(INSERT_INTO_SNAPSHOTS)].map((match) => ({ path: file.path, index: match.index })));
    expect(hits.map((hit) => hit.path)).toEqual([WRITER_FILE]);
    const writer = files.find((file) => file.path === WRITER_FILE);
    const body = bodyOf(writer?.text ?? '', 'upsertMasterSnapshot');
    expect(body.start).toBeGreaterThanOrEqual(0);
    const [hit] = hits;
    expect(hit?.index).toBeGreaterThan(body.start);
    expect(hit?.index).toBeLessThan(body.end);
  });

  it('finds no write through the Prisma model of the table', () => {
    const hits = files.filter((file) => PRISMA_WRITE.test(file.text)).map((file) => file.path);
    PRISMA_WRITE.lastIndex = 0;
    expect(hits).toEqual([]);
  });

  // The revert preview (AQP-672) and the Deleted checkpoints service (AQP-678) name the repository only as a `Pick` of its read method, as a type: they read and write no snapshot. They are the two other importers.
  it('is imported by the composition, the checkpoint service, the revert preview (a type of its read method) and the Deleted checkpoints service (a read only type, AQP-678) only: no master writer reaches it, so a master save is not slowed (NFR-010, AQP-670 AC-C32-8)', () => {
    const importers = files.filter((file) => /master-snapshot-repository['"]/.test(file.text) && file.path !== WRITER_FILE).map((file) => file.path);
    expect(importers.sort()).toEqual(['src/server/composition.ts', 'src/server/services/config-checkpoint-service.ts', 'src/server/services/config-revert-preview-service.ts', 'src/server/services/deleted-checkpoint-service.ts']);
  });

  // QLT-03 of the review of AQP-678: the importer list above says the Deleted checkpoints service is a reader, so the rest of the rule is held here and not by review alone.
  it('the Deleted checkpoints service imports the repository as a type only, and its dependency is the read port and nothing wider', () => {
    const service = files.find((file) => file.path === 'src/server/services/deleted-checkpoint-service.ts')?.text ?? '';
    expect(service).toMatch(/^import type \{ MasterSnapshotRepository \} from '[^']*master-snapshot-repository';$/m);
    expect(service).not.toMatch(/^import (?!type\b)[^;]*master-snapshot-repository/m);
    expect(service).toMatch(/readonly snapshots: Pick<MasterSnapshotRepository, 'readMasterSnapshot'>;/);
    expect(service).not.toContain('upsertMasterSnapshot');
  });

  it('calls upsertMasterSnapshot in the checkpoint service only (the revert\'s automatic checkpoint joins it when it lands): the callers are bounded, not only the INSERT', () => {
    const callers = files.filter((file) => /\.upsertMasterSnapshot\s*\(/.test(file.text)).map((file) => file.path);
    expect(callers).toEqual(['src/server/services/config-checkpoint-service.ts']);
  });

  it('would fail on a third writer (the patterns match what they are meant to)', () => {
    for (const text of ['INSERT INTO master_snapshots (content_hash)', 'insert\n  into "master_snapshots"', 'INSERT INTO public.master_snapshots']) {
      expect(text.match(INSERT_INTO_SNAPSHOTS)).not.toBeNull();
    }
    for (const text of ['db.masterSnapshot.create({', 'tx.masterSnapshot\n.upsert(']) {
      PRISMA_WRITE.lastIndex = 0;
      expect(PRISMA_WRITE.test(text)).toBe(true);
    }
    expect('SELECT id FROM master_snapshots'.match(INSERT_INTO_SNAPSHOTS)).toBeNull();
  });
});
