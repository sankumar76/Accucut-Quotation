import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * AQP-683 AC-4 and AC-11 (DL-962 answer note 6): the judgement of `.github/scripts/nfr033-load.mjs` run on small invented sampler files and
 * logs, through its command line, as the job runs it. It pins what decides a verdict: an outside mean just over 15 % in any run is VOID and
 * just under is not, and steal, a slow duration or an excluded process never changes that. All figures are invented.
 */

const SCRIPT = fileURLToPath(new URL('../../.github/scripts/nfr033-load.mjs', import.meta.url));
const T0 = Date.parse('2026-12-24T03:00:00.000Z');
const CPUS = 4;
// Excluded and outside processes in every sample: the test's tree (pid 101, below the runner shell 100), the PostgreSQL service container (pid 200, 40 points of one
// processor), and a process of the machine's neighbour (pid 300). Excluded points on the machine = (50 + 40) / 4 = 22.5, so outside = total - 22.5.
const EXCLUDED_POINTS = 22.5;

interface Verdict {
  readonly key: string;
  readonly word: string;
  readonly cause: string;
  readonly p95Ms: number | null;
  readonly runs: ReadonlyArray<{ readonly run: number; readonly samples: number; readonly outsidePercent: number | null; readonly stealPercent: number | null }>;
}

interface Scenario {
  /** The machine total of the sample ending at this second after T0, in percent. */
  readonly total: (second: number, run: number | null) => number;
  readonly steal?: (second: number) => number;
  readonly durationMs?: (run: number) => number;
  /** Runs printed in the revert log. */
  readonly runs?: number;
  /** A second after T0 for which no sample is written. */
  readonly skipSeconds?: ReadonlyArray<number>;
  readonly revertExtra?: string;
  readonly revertExit?: string;
  readonly noPreview?: boolean;
}

const stamp = (milliseconds: number): string => new Date(milliseconds).toISOString();
/** Run k (1 to 20) takes the seconds 62.2 + 3 (k - 1) to that + 2.5 after T0; the verdict's `started` line is at 60 s. */
const runStart = (run: number): number => 62.2 + 3 * (run - 1);
const runEnd = (run: number): number => runStart(run) + 2.5;
/** The run a second belongs to, if any (the sample ending at `second` covers (second - 1, second]). */
function runAt(second: number, runs: number): number | null {
  for (let run = 1; run <= runs; run += 1) if (second - 1 < runEnd(run) && second >= runStart(run)) return run;
  return null;
}

function logFor(runs: number, durationMs: (run: number) => number, extra = ''): string {
  const lines = [`started ${stamp(T0 + 60_000)}`, 'Seed: 500 customers, 50 process items, 25000 customer rate rows'];
  for (let run = 1; run <= runs; run += 1) lines.push(`  run ${String(run)}: start ${stamp(T0 + runStart(run) * 1000)}, end ${stamp(T0 + runEnd(run) * 1000)}, ${String(durationMs(run))} ms`);
  return `${lines.join('\n')}\n${extra}`;
}

function judge(scenario: Scenario): { readonly revert: Verdict; readonly preview: Verdict } {
  const dir = mkdtempSync(`${tmpdir()}/nfr033-judge-`);
  mkdirSync(dir, { recursive: true });
  const runs = scenario.runs ?? 20;
  const lastSecond = 125;
  const cpu = ['utc,span,instance,pid,cpu,steal'];
  for (let second = 1; second <= lastSecond; second += 1) {
    if (scenario.skipSeconds?.includes(second) === true) continue;
    const at = stamp(T0 + second * 1000);
    cpu.push(`${at},1.000,_machine,,${scenario.total(second, runAt(second, runs)).toFixed(2)},${(scenario.steal?.(second) ?? 0).toFixed(2)}`);
    cpu.push(`${at},1.000,node,101,50.00,`, `${at},1.000,postgres,200,40.00,`, `${at},1.000,dockerd,300,20.00,`);
  }
  writeFileSync(`${dir}/nfr033-cpu.csv`, `${cpu.join('\n')}\n`);
  const seen = stamp(T0);
  writeFileSync(`${dir}/nfr033-parents.csv`, ['seen,pid,parent,name,service', `${seen},100,1,bash,0`, `${seen},101,100,node,0`, `${seen},200,1,postgres,1`, `${seen},300,1,dockerd,0`].join('\n') + '\n');
  const durations = scenario.durationMs ?? (() => 1000);
  writeFileSync(`${dir}/nfr033-revert.log`, logFor(runs, durations, scenario.revertExtra));
  writeFileSync(`${dir}/nfr033-revert.exit`, `${scenario.revertExit ?? '0'}\n`);
  if (scenario.noPreview === true) {
    writeFileSync(`${dir}/nfr033-not-started.txt`, '(B) was over 15 % for 5 minutes before the preview verdict. Not started. This is not a void.\n');
  } else {
    writeFileSync(`${dir}/nfr033-preview.log`, logFor(20, () => 500));
    writeFileSync(`${dir}/nfr033-preview.exit`, '0\n');
  }
  writeFileSync(`${dir}/nfr033-class.txt`, 'OF RECORD (the head named in C15)\n');
  execFileSync(process.execPath, [SCRIPT, 'judge', '--out', dir, '--cpus', String(CPUS), '--runner-pid', '100'], { stdio: 'pipe' });
  const record = JSON.parse(readFileSync(`${dir}/nfr033-record.json`, 'utf8')) as { verdicts: Verdict[] };
  const [revert, preview] = record.verdicts;
  if (revert === undefined || preview === undefined) throw new Error('The record has no verdicts.');
  return { revert, preview };
}

const quiet = (percent: number) => (_second: number, run: number | null): number => (run === null ? 5 : percent + EXCLUDED_POINTS);

describe('AQP-683 AC-4 and AC-11: (C) voids the attempt', () => {
  it('is a reading of record when every run is just under 15 % outside', () => {
    const { revert, preview } = judge({ total: quiet(14.9) });
    expect(revert.word).toBe('READING');
    expect(preview.word).toBe('READING');
    expect(revert.runs).toHaveLength(20);
    expect(revert.runs.every((run) => run.outsidePercent !== null && run.outsidePercent <= 15 && run.samples > 0)).toBe(true);
  });

  it('is exactly at the ceiling still a reading', () => {
    expect(judge({ total: quiet(15) }).revert.word).toBe('READING');
  });

  it('is VOID when one run is just over 15 % outside, and says which run and why', () => {
    const { revert } = judge({ total: (_second, run) => (run === 7 ? 15.1 + EXCLUDED_POINTS : 5) });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('(C)');
    expect(revert.cause).toContain('run 7');
  });

  it('counts the neighbour: a total that is high only because of a process outside the test and the service is outside load', () => {
    expect(judge({ total: quiet(40) }).revert.word).toBe('VOID');
  });

  it('does not count the test tree or the service container as outside load', () => {
    // The whole machine is 22.5 % busy, and every point of it is the excluded processes: nothing is outside.
    const { revert } = judge({ total: () => EXCLUDED_POINTS });
    expect(revert.word).toBe('READING');
    expect(revert.runs.every((run) => run.outsidePercent === 0)).toBe(true);
  });

  it('is never made a void by steal, which is recorded in its own column', () => {
    const { revert } = judge({ total: quiet(10), steal: () => 60 });
    expect(revert.word).toBe('READING');
    expect(revert.runs.every((run) => run.stealPercent === 60)).toBe(true);
  });

  it('is VOID when no sample overlaps a run', () => {
    // Run 3 lasts from 68.2 s to 70.7 s after T0: the samples ending at 69, 70 and 71 are the only ones whose second overlaps it.
    const { revert } = judge({ total: quiet(5), skipSeconds: [69, 70, 71] });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('no sample overlaps run 3');
  });
});

describe('AQP-683 AC-4: the durations decide a miss only after the sampler has decided', () => {
  it('is a MISS, not a void, when the sampler is clean and the 19th of 20 is over the limit', () => {
    const { revert } = judge({ total: quiet(5), durationMs: (run) => (run >= 19 ? 5001 : 4000) });
    expect(revert.word).toBe('MISS');
    expect(revert.p95Ms).toBe(5001);
  });

  it('is within the limit at the limit, so a reading', () => {
    expect(judge({ total: quiet(5), durationMs: () => 5000 }).revert.word).toBe('READING');
  });

  it('stays VOID, whatever the durations, when a run is over the ceiling', () => {
    const { revert } = judge({ total: quiet(30), durationMs: () => 9000 });
    expect(revert.word).toBe('VOID');
  });

  it('is a MISS for a time limit that stops the file early, and a void for an early stop with no time limit named', () => {
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1', revertExtra: 'Error: Test timed out in 900000ms.\n' }).revert.word).toBe('MISS');
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1', revertExtra: 'Error: the wrong database was refused.\n' }).revert.word).toBe('VOID');
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1', revertExtra: 'error: canceling statement due to statement timeout (57014)\n' }).revert.word).toBe('MISS');
  });

  it('lists a verdict that did not start as NOT STARTED, which is not a void', () => {
    const { revert, preview } = judge({ total: quiet(5), noPreview: true });
    expect(revert.word).toBe('READING');
    expect(preview.word).toBe('NOT STARTED');
  });
});
