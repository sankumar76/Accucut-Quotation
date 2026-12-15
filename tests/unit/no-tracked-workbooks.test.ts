import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { trackedWorkbooks } from '../support/tracked-workbooks';

/**
 * AQP-609 item 3 (CR-04, test strategy section 13.1): no Excel workbook is ever committed as a test file. Every workbook a test needs is built at run time, in memory, from invented data
 * (`tests/support/customer-workbook.ts`), so no real customer's file can come into the repository as a "fixture". The rule: no tracked `*.xlsx`, in any letter case and at any depth, under `tests/` or in
 * a folder named `fixture` or `fixtures` anywhere. It reads the files Git tracks, so an untracked file in someone's worktree neither fails nor hides it.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

describe('the workbook check itself (a negative control with invented paths)', () => {
  it('finds a workbook under tests/ in any letter case and at any depth', () => {
    expect(trackedWorkbooks(['tests/x/Sample.XLSX', 'tests/a.xlsx', 'tests/e2e/support/deep/er/b.XlsX'])).toEqual(['tests/x/Sample.XLSX', 'tests/a.xlsx', 'tests/e2e/support/deep/er/b.XlsX']);
  });

  it('finds a workbook in a fixture folder anywhere, also outside tests/', () => {
    expect(trackedWorkbooks(['src/fixtures/c.xlsx', 'docs/Fixture/d.XLSX', 'a/b/fixtures/e.xlsx'])).toEqual(['src/fixtures/c.xlsx', 'docs/Fixture/d.XLSX', 'a/b/fixtures/e.xlsx']);
  });

  it('lets other files and workbooks elsewhere pass, and does not take a name that merely ends like one for a workbook', () => {
    expect(trackedWorkbooks(['tests/a.ts', 'tests/b.xlsx.md', 'tests/xlsx', 'docs/reference/Sample.xlsx', 'AMADA.xlsx', 'src/fixtures-not/f.xlsx'])).toEqual([]);
  });

  it('reads a Windows path the same way', () => {
    expect(trackedWorkbooks(['tests\\x\\Sample.XLSX'])).toEqual(['tests\\x\\Sample.XLSX']);
  });
});

describe('the files Git tracks', () => {
  it('include no workbook under tests/ or in a fixtures folder', () => {
    const listed = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter((path) => path !== '');
    // A listing that read nothing would pass for the wrong reason.
    expect(listed.length).toBeGreaterThan(1_000);
    expect(listed).toContain('tests/support/customer-workbook.ts');
    expect(trackedWorkbooks(listed)).toEqual([]);
  });
});
