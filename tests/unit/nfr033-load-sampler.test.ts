import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * AQP-683 DL-962 answer notes 8 (c) and 9: the sampler of `.github/scripts/nfr033-load.mjs` run on an invented /proc and an invented cgroup folder,
 * through its command line, while the files are changed between its samples. It pins what the second dry run got wrong: a process of the test
 * command that began and ended inside one interval, or ended inside it, is in the test cgroup's usage and so on the excluded side; the excluded
 * side is the two cgroups' own usage and never the sum of the process rows; and the membership of a process is fixed when it is first seen.
 * All figures and names are invented.
 */

const SCRIPT = fileURLToPath(new URL('../../.github/scripts/nfr033-load.mjs', import.meta.url));
const CONTAINER = 'ab'.repeat(32);
const SERVICE_PATH = `/system.slice/docker-${CONTAINER}.scope`;

const root = mkdtempSync(`${tmpdir()}/nfr033-sampler-`);
const proc = `${root}/proc`;
const cgroup = `${root}/cgroup`;
const out = `${root}/out`;

interface Row {
  readonly utc: string;
  readonly span: number;
  readonly instance: string;
  readonly pid: string;
  readonly cpu: string;
}

function writeStat(pid: number, name: string, parent: number, ticks: number, start: number): void {
  mkdirSync(`${proc}/${String(pid)}`, { recursive: true });
  // The fields after the name: state, parent, then 9 more, utime (14), stime (15), 4 more, then the start time (22) at index 19.
  const rest = ['S', String(parent), ...Array.from({ length: 9 }, () => '0'), String(ticks), '0', ...Array.from({ length: 6 }, () => '0'), String(start)];
  writeFileSync(`${proc}/${String(pid)}/stat`, `${String(pid)} (${name}) ${rest.join(' ')} 0 0\n`);
}

function writeCgroup(pid: number, path: string): void {
  mkdirSync(`${proc}/${String(pid)}`, { recursive: true });
  writeFileSync(`${proc}/${String(pid)}/cgroup`, `0::${path}\n`);
}

function writeMachine(user: number, system: number, idle: number, irq: number, softirq: number): void {
  writeFileSync(`${proc}/stat`, `cpu  ${String(user)} 0 ${String(system)} ${String(idle)} 0 ${String(irq)} ${String(softirq)} 0 0 0\n`);
}

function writeUsage(path: string, microseconds: number): void {
  mkdirSync(`${cgroup}${path}`, { recursive: true });
  writeFileSync(`${cgroup}${path}/cpu.stat`, `usage_usec ${String(microseconds)}\nuser_usec 0\nsystem_usec 0\n`);
}

function readRows(): Row[] {
  if (!existsSync(`${out}/nfr033-cpu.csv`)) return [];
  return readFileSync(`${out}/nfr033-cpu.csv`, 'utf8')
    .split('\n')
    .slice(1)
    .filter((line) => line !== '' && line.split(',').length >= 6)
    .map((line) => {
      const [utc = '', span = '', instance = '', pid = '', cpu = ''] = line.split(',');
      return { utc, span: Number(span), instance, pid, cpu };
    });
}

/** The utc stamps of the samples written so far, in order. */
const stamps = (): string[] => [...new Set(readRows().filter((row) => row.instance === '_machine').map((row) => row.utc))];
const rowOf = (stampText: string, instance: string, pid = ''): Row | undefined => readRows().find((row) => row.utc === stampText && row.instance === instance && row.pid === pid);

async function untilSamples(count: number, child: ChildProcess): Promise<string[]> {
  for (let waited = 0; waited < 20_000; waited += 20) {
    if (child.exitCode !== null) throw new Error(`the sampler ended early with exit code ${String(child.exitCode)}`);
    const found = stamps();
    if (found.length >= count) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`the sampler wrote no sample number ${String(count)}`);
}

let samples: string[] = [];
let sampler: ChildProcess | undefined;

beforeAll(async () => {
  mkdirSync(out, { recursive: true });
  mkdirSync(proc, { recursive: true });
  writeMachine(100, 100, 800, 0, 0);
  // The init process (1), the step shell of the test command (50, in the test cgroup), the PostgreSQL container's postmaster (200) and
  // the runner agent (300, outside).
  writeStat(1, 'init', 0, 0, 1);
  writeCgroup(1, '/init.scope');
  writeStat(50, 'bash', 1, 5, 2);
  writeCgroup(50, '/nfr033-test');
  writeStat(200, 'postgres', 1, 5, 3);
  writeCgroup(200, SERVICE_PATH);
  writeStat(300, 'Runner.Worker', 1, 5, 4);
  writeCgroup(300, '/system.slice/runner.service');
  writeUsage('/nfr033-test', 1_000_000);
  writeUsage(SERVICE_PATH, 2_000_000);

  sampler = spawn(process.execPath, [SCRIPT, 'sample', '--out', out, '--service-container-id', CONTAINER, '--test-cgroup', 'nfr033-test', '--proc-root', proc, '--cgroup-root', cgroup], { stdio: 'ignore' });
  const child = sampler;
  // Each change is made right after a sample was written, so it falls inside the next interval, a second long.
  await untilSamples(1, child);

  // Interval 2: a burner of the test command began and ended inside the interval (it is in no /proc listing and not in the second sample's
  // scan): the test cgroup's usage rose by 0.25 s. The service container's rose by 0.1 s. The runner agent (300) used 100 ticks, which is outside.
  writeUsage('/nfr033-test', 1_250_000);
  writeUsage(SERVICE_PATH, 2_100_000);
  writeStat(300, 'Runner.Worker', 1, 105, 4);
  writeMachine(200, 160, 1015, 10, 15);
  await untilSamples(2, child);

  // Interval 3: a process of the test command (51) is born in the interval and is still there, with the cgroup's usage up by 0.5 s; a child (60)
  // of the shell is born too, which is reparented in the next interval.
  writeUsage('/nfr033-test', 1_750_000);
  writeStat(51, 'node', 50, 30, 6);
  writeCgroup(51, '/nfr033-test');
  writeStat(60, 'sleep', 50, 1, 7);
  writeCgroup(60, '/nfr033-test');
  writeMachine(300, 220, 1230, 10, 15);
  await untilSamples(3, child);

  // Interval 4: the child (60) is orphaned and taken in by init (1), and its cgroup file can no longer be read. A child (70) of the shell is
  // seen for the first time with no readable cgroup file. A process of the service container's cgroup is born (210).
  writeStat(60, 'sleep', 1, 2, 7);
  rmSync(`${proc}/60/cgroup`);
  writeStat(70, 'node', 50, 1, 8);
  writeStat(210, 'postgres', 200, 3, 9);
  writeCgroup(210, SERVICE_PATH);
  await untilSamples(4, child);
  samples = stamps();

  child.kill('SIGTERM');
  await new Promise<void>((resolve) => {
    if (child.exitCode !== null) resolve();
    else child.once('exit', () => resolve());
  });
}, 60_000);

afterAll(() => {
  sampler?.kill('SIGKILL');
  rmSync(root, { recursive: true, force: true });
});

/** The processor use of a cgroup row, in seconds of one processor over its interval (percent x span / 100), which does not depend on how long the interval was. */
function seconds(stampText: string, instance: string): number {
  const row = rowOf(stampText, instance);
  if (row === undefined) throw new Error(`no ${instance} row at ${stampText}`);
  return (Number(row.cpu) * row.span) / 100;
}

describe('AQP-683 note 8 (c): the excluded side is the two cgroups\' usage', () => {
  it('writes a test-cgroup row and a service-cgroup row in every sample, and the interrupt row', () => {
    expect(samples).toHaveLength(4);
    for (const at of samples) {
      for (const instance of ['_machine', '_cgroup_test', '_cgroup_service', '_irq']) expect(rowOf(at, instance), `${instance} at ${at}`).toBeDefined();
    }
  });

  it('counts a burner that ended inside the interval: the test cgroup\'s rise of 0.25 s shows although no process of it is listed', () => {
    const at = samples[1] ?? '';
    expect(seconds(at, '_cgroup_test')).toBeCloseTo(0.25, 3);
    expect(seconds(at, '_cgroup_service')).toBeCloseTo(0.1, 3);
    // No process row names it: it ended before the scan.
    expect(readRows().filter((row) => row.utc === at && row.pid === '').map((row) => row.instance).sort()).toEqual(['_cgroup_service', '_cgroup_test', '_irq', '_machine']);
  });

  it('counts a process that began inside the interval: the rise of 0.5 s is the test cgroup\'s, in the interval it began', () => {
    expect(seconds(samples[2] ?? '', '_cgroup_test')).toBeCloseTo(0.5, 3);
  });

  it('does not take the excluded side from the process rows: the runner agent\'s ticks are a row of its own and is not in the test cgroup\'s', () => {
    const at = samples[1] ?? '';
    const runner = rowOf(at, 'Runner.Worker', '300');
    expect(runner).toBeDefined();
    // How many seconds 100 ticks are depends on the tick rate of the machine the test runs on; that it is a row, and not the test cgroup's, is the point.
    expect(Number(runner?.cpu)).toBeGreaterThan(0);
    expect(seconds(at, '_cgroup_test')).toBeCloseTo(0.25, 3);
  });

  it('shows a cgroup that did not move as zero, and irq and softirq as their own share of the interval (25 of 400 ticks)', () => {
    expect(Number(rowOf(samples[3] ?? '', '_cgroup_test')?.cpu)).toBe(0);
    expect(Number(rowOf(samples[1] ?? '', '_irq')?.cpu)).toBeCloseTo(6.25, 2);
    // The machine's busy time includes irq and softirq: (100 + 60 + 25) / 400.
    expect(Number(rowOf(samples[1] ?? '', '_machine')?.cpu)).toBeCloseTo(46.25, 2);
  });
});

describe('AQP-683 note 8 (c): membership is fixed when a process is first seen', () => {
  const entries = (pid: string): string[][] =>
    readFileSync(`${out}/nfr033-parents.csv`, 'utf8')
      .split('\n')
      .slice(1)
      .filter((line) => line !== '')
      .map((line) => line.split(','))
      .filter((fields) => fields[1] === pid);

  it('lists the shell of the test command in the test cgroup, the postmaster in the service container, and the runner agent in neither', () => {
    expect(entries('50')[0]?.slice(4)).toEqual(['0', '1']);
    expect(entries('200')[0]?.slice(4)).toEqual(['1', '0']);
    expect(entries('300')[0]?.slice(4)).toEqual(['0', '0']);
  });

  it('keeps an orphan in the test cgroup after init takes it in and its cgroup file cannot be read', () => {
    const last = entries('60').at(-1);
    expect(last?.[2]).toBe('1');
    expect(last?.slice(4)).toEqual(['0', '1']);
  });

  it('gives a process whose cgroup file cannot be read at first sight its parent\'s membership', () => {
    expect(entries('70')[0]?.slice(4)).toEqual(['0', '1']);
  });

  it('puts a process born in the service container in it', () => {
    expect(entries('210')[0]?.slice(4)).toEqual(['1', '0']);
  });
});

describe('AQP-683 note 8 (c): the sampler fails when it cannot read the excluded side, so there is no reading from half a source', () => {
  it('stops with an error when the test cgroup is not there', async () => {
    const stop = await new Promise<number | null>((resolve) => {
      const child = spawn(process.execPath, [SCRIPT, 'sample', '--out', `${root}/out2`, '--service-container-id', CONTAINER, '--test-cgroup', 'missing-cgroup', '--proc-root', proc, '--cgroup-root', cgroup], { stdio: 'ignore' });
      child.once('exit', (code) => resolve(code));
    });
    expect(stop).not.toBe(0);
    expect(existsSync(`${root}/out2/nfr033-cpu.csv`)).toBe(false);
  });

  it('stops with an error when no process is in the service container', async () => {
    const stop = await new Promise<number | null>((resolve) => {
      const child = spawn(process.execPath, [SCRIPT, 'sample', '--out', `${root}/out3`, '--service-container-id', 'cd'.repeat(32), '--test-cgroup', 'nfr033-test', '--proc-root', proc, '--cgroup-root', cgroup], { stdio: 'ignore' });
      child.once('exit', (code) => resolve(code));
    });
    expect(stop).not.toBe(0);
  });
});
