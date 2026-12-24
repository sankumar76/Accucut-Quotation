import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * AQP-683 AC-4 and AC-11 (DL-962 answer notes 6, 8 and 9): the judgement of `.github/scripts/nfr033-load.mjs` run on small invented sampler files and
 * logs, through its command line, as the job runs it. It pins what decides a verdict: an outside mean just over 15 % in any run is VOID and
 * just under is not, steal, a slow duration or an excluded process never changes that, the excluded side is the two cgroups' own usage (never the
 * sum of the listed processes), and no verdict is a reading without a passed self-check probe, two samples after the last run and a recorded
 * start of its (B) window. All figures are invented.
 */

const SCRIPT = fileURLToPath(new URL('../../.github/scripts/nfr033-load.mjs', import.meta.url));
const T0 = Date.parse('2026-12-24T03:00:00.000Z');
const CPUS = 4;
// The excluded side in every sample is the two cgroups' usage: the test command's (50 points of one processor) and the PostgreSQL service container's (40 points).
// Excluded points on the machine = (50 + 40) / 4 = 22.5, so outside = total - 22.5. The process rows are only a listing: the test's process 101, the service
// container's 200, and a process of the machine's neighbour 300.
const EXCLUDED_POINTS = 22.5;
// The probe windows of the fixture (seconds after T0): d1 burns one core outside the excluded set, d2 burns inside the test cgroup. The previous test tree
// had fully exited at AFTER, which is where the (B) window of the verdicts may begin.
const D1 = { start: 8.5, end: 18.5 } as const;
const D2 = { start: 20.5, end: 29 } as const;
const AFTER = 31;

interface Verdict {
  readonly key: string;
  readonly word: string;
  readonly cause: string;
  readonly seedRule: string;
  readonly p95Ms: number | null;
  readonly beforeSamples: number;
  readonly samplesAfterLastRun: number;
  readonly runs: ReadonlyArray<{ readonly run: number; readonly samples: number; readonly outsidePercent: number | null; readonly stealPercent: number | null; readonly interruptPercent: number | null; readonly testTreePoints: number | null }>;
}

interface Probe {
  readonly passed: boolean;
  readonly d1: { readonly passed: boolean; readonly text: string };
  readonly d2: { readonly passed: boolean; readonly text: string };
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
  /** The seed test in vitest's JSON result of the revert file: 'passed' (the default), 'failed', 'skipped', no test of that title ('absent'), no file ('missing') or a file that is not JSON ('unreadable'). */
  readonly seed?: 'passed' | 'failed' | 'skipped' | 'absent' | 'missing' | 'unreadable';
  /** The preview file's JSON, which the judge must ignore: a failed test with the seed title. */
  readonly previewJsonFailsSeedTitle?: boolean;
  /** The last second after T0 for which a sample is written (125 by default; the last run ends 121.7 s after T0). */
  readonly lastSecond?: number;
  /** The outside load of the d1 seconds, in percent of the machine (one core of four is 25). */
  readonly d1Outside?: number;
  /** The outside load of a d2 second (the burners are in the test cgroup, so it should be near 0). */
  readonly d2Outside?: (second: number) => number;
  /** The test cgroup's usage in the d2 seconds, in points of one processor (one core burning is 100). */
  readonly d2TreePoints?: number;
  readonly noD1?: boolean;
  readonly noD2?: boolean;
  /** No file with the start of the (B) window of the verdicts. */
  readonly noAfter?: boolean;
  /** No process rows at all, as when every process of the interval ended before the sampler could list it. */
  readonly noListing?: boolean;
  /** Seconds whose cgroup rows are blank, as when the sampler could not read cpu.stat. */
  readonly blankCgroupAt?: ReadonlyArray<number>;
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

function judge(scenario: Scenario): { readonly revert: Verdict; readonly preview: Verdict; readonly probe: Probe; readonly dir: string } {
  const dir = mkdtempSync(`${tmpdir()}/nfr033-judge-`);
  mkdirSync(dir, { recursive: true });
  const runs = scenario.runs ?? 20;
  const lastSecond = scenario.lastSecond ?? 125;
  const cpu = ['utc,span,instance,pid,cpu,steal'];
  for (let second = 1; second <= lastSecond; second += 1) {
    if (scenario.skipSeconds?.includes(second) === true) continue;
    const at = stamp(T0 + second * 1000);
    // The sample ending at `second` covers (second - 1, second]; it is inside a probe window when it lies wholly inside it.
    const inD1 = second - 1 >= D1.start && second <= D1.end;
    const inD2 = second - 1 < D2.end && second >= D2.start;
    let total = scenario.total(second, runAt(second, runs));
    let testPoints = 50;
    if (inD1) total = EXCLUDED_POINTS + (scenario.d1Outside ?? 26);
    if (inD2) {
      testPoints = scenario.d2TreePoints ?? 100;
      total = (testPoints + 40) / CPUS + (scenario.d2Outside?.(second) ?? 2);
    }
    const blank = scenario.blankCgroupAt?.includes(second) === true;
    cpu.push(`${at},1.000,_machine,,${total.toFixed(2)},${(scenario.steal?.(second) ?? 0).toFixed(2)}`);
    cpu.push(`${at},1.000,_cgroup_test,,${blank ? '' : testPoints.toFixed(2)},`, `${at},1.000,_cgroup_service,,${blank ? '' : '40.00'},`, `${at},1.000,_irq,,1.50,`);
    if (scenario.noListing !== true) cpu.push(`${at},1.000,node,101,50.00,`, `${at},1.000,postgres,200,40.00,`, `${at},1.000,dockerd,300,20.00,`);
  }
  writeFileSync(`${dir}/nfr033-cpu.csv`, `${cpu.join('\n')}\n`);
  const seen = stamp(T0);
  writeFileSync(`${dir}/nfr033-parents.csv`, ['seen,pid,parent,name,service,test', `${seen},100,1,bash,0,1`, `${seen},101,100,node,0,1`, `${seen},200,1,postgres,1,0`, `${seen},300,1,dockerd,0,0`].join('\n') + '\n');
  if (scenario.noD1 !== true) writeFileSync(`${dir}/nfr033-probe-d1.log`, `probe d1: start ${stamp(T0 + D1.start * 1000)}, end ${stamp(T0 + D1.end * 1000)}\n`);
  if (scenario.noD2 !== true) writeFileSync(`${dir}/nfr033-probe-d2.log`, `probe d2: start ${stamp(T0 + D2.start * 1000)}, end ${stamp(T0 + D2.end * 1000)}\n`);
  if (scenario.noAfter !== true) for (const key of ['revert', 'preview']) writeFileSync(`${dir}/nfr033-after-${key}.txt`, `${stamp(T0 + AFTER * 1000)}\n`);
  const durations = scenario.durationMs ?? (() => 1000);
  writeFileSync(`${dir}/nfr033-revert.log`, logFor(runs, durations, scenario.revertExtra));
  writeFileSync(`${dir}/nfr033-revert.exit`, `${scenario.revertExit ?? '0'}\n`);
  if (scenario.noPreview === true) {
    writeFileSync(`${dir}/nfr033-not-started.txt`, '(B) was over 15 % for 5 minutes before the preview verdict. Not started. This is not a void.\n');
  } else {
    writeFileSync(`${dir}/nfr033-preview.log`, logFor(20, () => 500));
    writeFileSync(`${dir}/nfr033-preview.exit`, '0\n');
  }
  const seed = scenario.seed ?? 'passed';
  const timed = { title: '20 reverts, each putting back every cell', status: 'passed' };
  const seedTest = { title: 'holds the volume of NFR-011: 500 customers, 50 items, a cell for each pair', status: seed };
  if (seed === 'unreadable') writeFileSync(`${dir}/nfr033-revert.json`, '{ not json');
  else if (seed !== 'missing') writeFileSync(`${dir}/nfr033-revert.json`, JSON.stringify({ testResults: [{ assertionResults: seed === 'absent' ? [timed] : [seedTest, timed] }] }));
  if (scenario.previewJsonFailsSeedTitle === true && scenario.noPreview !== true) writeFileSync(`${dir}/nfr033-preview.json`, JSON.stringify({ testResults: [{ assertionResults: [{ title: 'holds the volume of NFR-011', status: 'failed' }] }] }));
  writeFileSync(`${dir}/nfr033-class.txt`, 'OF RECORD (the head named in C15)\n');
  execFileSync(process.execPath, [SCRIPT, 'judge', '--out', dir, '--cpus', String(CPUS)], { stdio: 'pipe' });
  const record = JSON.parse(readFileSync(`${dir}/nfr033-record.json`, 'utf8')) as { verdicts: Verdict[]; probe: Probe };
  const [revert, preview] = record.verdicts;
  if (revert === undefined || preview === undefined) throw new Error('The record has no verdicts.');
  return { revert, preview, probe: record.probe, dir };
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

  it('is a MISS when fewer than 20 runs were printed, whatever the log says about why, with no text matching', () => {
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1', revertExtra: 'Error: the wrong database was refused.\n' }).revert.word).toBe('MISS');
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1', revertExtra: 'Error: Test timed out in 900000ms. 57014 statement timeout\n' }).revert.word).toBe('MISS');
    expect(judge({ total: quiet(5), runs: 12, revertExit: '1' }).revert.cause).toContain('12 of 20');
  });

  it('is VOID, set-up, when no timed run was printed', () => {
    const { revert } = judge({ total: quiet(5), runs: 0, revertExit: '1', revertExtra: 'Error: Test timed out in 900000ms.\n' });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toBe('set-up: no timed run');
  });

  it('is a MISS when all 20 runs are within the limit and the test command still exits non-zero', () => {
    const { revert } = judge({ total: quiet(5), revertExit: '1' });
    expect(revert.word).toBe('MISS');
    expect(revert.cause).toContain('exit code 1');
  });

  it('decides the sampler before the durations before the exit code: a void beats a miss, a miss beats a non-zero exit', () => {
    expect(judge({ total: quiet(30), runs: 12, revertExit: '1' }).revert.word).toBe('VOID');
    expect(judge({ total: quiet(5), durationMs: () => 6000, revertExit: '1' }).revert.cause).toContain('over the limit');
  });
});

describe('AQP-683 note 7 (iv): a failed seed-count test is VOID, read from the JSON result and never from log text', () => {
  it('is VOID, lighter seed, when the seed test did not pass, even though all 20 runs are printed and clean', () => {
    const { revert, preview } = judge({ total: quiet(5), seed: 'failed' });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('lighter seed, not of record');
    expect(preview.word).toBe('READING');
  });

  it('treats a seed test that was skipped as not checked, so not passed, and VOID', () => {
    expect(judge({ total: quiet(5), seed: 'skipped' }).revert.word).toBe('VOID');
  });

  it('is not moved by the log: a log that names the seed test and a failure is a reading while the JSON says passed', () => {
    const { revert } = judge({ total: quiet(5), seed: 'passed', revertExtra: 'FAIL holds the volume of NFR-011 AssertionError: expected 12 to be 50\n' });
    expect(revert.word).toBe('READING');
  });

  it('puts (iv) after the sampler rules and before the miss rules', () => {
    expect(judge({ total: quiet(30), seed: 'failed' }).revert.cause).toContain('(C)');
    expect(judge({ total: quiet(5), seed: 'failed', durationMs: () => 9000 }).revert.word).toBe('VOID');
    expect(judge({ total: quiet(5), seed: 'failed', runs: 12 }).revert.word).toBe('VOID');
  });

  it('cannot check the seed when the JSON is missing, unreadable or has no such test: a MISS if runs were printed, a VOID if none', () => {
    for (const seed of ['missing', 'unreadable', 'absent'] as const) {
      const clean = judge({ total: quiet(5), seed });
      expect(clean.revert.word, seed).toBe('READING');
      expect(clean.revert.seedRule, seed).toMatch(/could not be checked/);
      expect(judge({ total: quiet(5), seed, runs: 12 }).revert.word, seed).toBe('MISS');
      expect(judge({ total: quiet(5), seed, runs: 0 }).revert.word, seed).toBe('VOID');
    }
  });

  it('applies no seed rule to the preview file, which has no seed test, and says so', () => {
    const { preview } = judge({ total: quiet(5), previewJsonFailsSeedTitle: true });
    expect(preview.word).toBe('READING');
    expect(preview.seedRule).toContain('not applicable');
  });
});

describe('AQP-683 AC-4: verdicts that did not start', () => {
  it('lists a verdict that did not start as NOT STARTED, which is not a void', () => {
    const { revert, preview } = judge({ total: quiet(5), noPreview: true });
    expect(revert.word).toBe('READING');
    expect(preview.word).toBe('NOT STARTED');
  });
});

describe('AQP-683 note 8 (c): the excluded side is the two cgroups\' own usage, not the sum of the processes that could be listed', () => {
  it('reads a clean run as a reading when no process of the interval could be listed (everything that ran in the cgroups ended before it was seen)', () => {
    // Outside is 5 % in every run. A judge that took the excluded side from the listed processes would find none, and read 27.5 %.
    const { revert, preview } = judge({ total: quiet(5), noListing: true });
    expect(revert.word).toBe('READING');
    expect(preview.word).toBe('READING');
    expect(revert.runs.every((run) => run.outsidePercent === 5)).toBe(true);
    expect(revert.runs.every((run) => run.testTreePoints === 12.5)).toBe(true);
  });

  it('does not let the listed processes change the outside load: a loud listed process outside the cgroups is outside only through the machine total', () => {
    // pid 300 (dockerd, 20 points) is in every sample as a listed outside process; the total is what it is, and the outside load is total - 22.5.
    expect(judge({ total: quiet(14.9) }).revert.word).toBe('READING');
    expect(judge({ total: quiet(15.1) }).revert.word).toBe('VOID');
  });

  it('does not count a sample whose cgroup rows are blank: it cannot be judged, so a run it alone overlaps has no sample', () => {
    // Run 3 lasts from 68.2 s to 70.7 s after T0: the samples ending at 69, 70 and 71 overlap it.
    const { revert } = judge({ total: quiet(5), blankCgroupAt: [69, 70, 71] });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('no sample overlaps run 3');
  });

  it('uses the samples that can be judged when only some overlapping ones are blank', () => {
    const { revert } = judge({ total: quiet(5), blankCgroupAt: [69] });
    expect(revert.word).toBe('READING');
    expect(revert.runs[2]?.samples).toBe(2);
  });

  it('shows irq and softirq in their own column of every run, inside the outside mean (they are not excluded)', () => {
    const { revert } = judge({ total: quiet(5) });
    expect(revert.runs.every((run) => run.interruptPercent === 1.5)).toBe(true);
    expect(revert.runs.every((run) => run.outsidePercent === 5)).toBe(true);
  });
});

describe('AQP-683 note 8 (a): two samples after the last run\'s end, or no reading', () => {
  it('is a reading with exactly two samples stamped after run 20 ended (121.7 s after T0)', () => {
    const { revert } = judge({ total: quiet(5), lastSecond: 123 });
    expect(revert.samplesAfterLastRun).toBe(2);
    expect(revert.word).toBe('READING');
  });

  it('is VOID with one sample after the last run ended, as when the sampler was stopped right after the last vitest', () => {
    const { revert, preview } = judge({ total: quiet(5), lastSecond: 122 });
    expect(revert.samplesAfterLastRun).toBe(1);
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('sample(s) are stamped after run 20 ended');
    expect(preview.word).toBe('VOID');
  });

  it('is VOID, not a reading, when no sample at all is stamped after the last run ended', () => {
    const { revert } = judge({ total: quiet(5), lastSecond: 121 });
    expect(revert.word).toBe('VOID');
    expect(revert.samplesAfterLastRun).toBe(0);
    expect(revert.cause).toContain('only 0 sample(s) are stamped after run 20 ended');
  });
});

describe('AQP-683 note 8 (b): each verdict has its own (B) window, which begins when the previous test tree had fully exited', () => {
  it('counts the samples of the (B) window only from the recorded moment, not from the 60 s before the start', () => {
    // The verdicts started 60 s after T0 and the tree had exited 31 s after T0: the samples stamped 32 to 60 begin at or after it.
    const { revert, preview } = judge({ total: quiet(5) });
    expect(revert.beforeSamples).toBe(29);
    expect(preview.beforeSamples).toBe(29);
  });

  it('is VOID, a set-up error, when the start of the (B) window was not recorded', () => {
    const { revert, preview } = judge({ total: quiet(5), noAfter: true });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('the start of the (B) window');
    expect(preview.word).toBe('VOID');
  });
});

describe('AQP-683 note 8 (d) and note 9: the self-check probe, with its tolerances fixed in the helper', () => {
  it('passes with an outside burner near 25 % and an inside burner that leaves nothing outside', () => {
    const { probe, revert } = judge({ total: quiet(5) });
    expect(probe.passed).toBe(true);
    expect(probe.d1.passed).toBe(true);
    expect(probe.d2.passed).toBe(true);
    expect(revert.word).toBe('READING');
  });

  it('puts the d1 limits at 0.8 and 1.3 times one core (20 and 32.5 % on 4 processors) and fails outside them', () => {
    expect(judge({ total: quiet(5), d1Outside: 20.5 }).probe.d1.passed).toBe(true);
    expect(judge({ total: quiet(5), d1Outside: 32 }).probe.d1.passed).toBe(true);
    expect(judge({ total: quiet(5), d1Outside: 19.5 }).probe.d1.passed).toBe(false);
    expect(judge({ total: quiet(5), d1Outside: 33 }).probe.d1.passed).toBe(false);
  });

  it('is VOID for both verdicts when d1 does not see the outside burner, even though every run is clean', () => {
    const { revert, preview } = judge({ total: quiet(5), d1Outside: 3 });
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('self-check probe');
    expect(revert.cause).toContain('d1: not passed');
    expect(preview.word).toBe('VOID');
  });

  it('is VOID when d2 shows the burners that ended mid-interval as outside load (the defect of the second dry run)', () => {
    const { revert, probe } = judge({ total: quiet(5), d2Outside: () => 26 });
    expect(probe.d2.passed).toBe(false);
    expect(revert.word).toBe('VOID');
    expect(revert.cause).toContain('d2: not passed');
  });

  it('has the d2 mean limit at 5 % and the single-sample limit at 10 %', () => {
    expect(judge({ total: quiet(5), d2Outside: () => 5 }).probe.d2.passed).toBe(true);
    expect(judge({ total: quiet(5), d2Outside: () => 5.5 }).probe.d2.passed).toBe(false);
    // Mean 2.8 %, but one sample at 11 %.
    expect(judge({ total: quiet(5), d2Outside: (second) => (second === 25 ? 11 : 2) }).probe.d2.passed).toBe(false);
    expect(judge({ total: quiet(5), d2Outside: (second) => (second === 25 ? 9.5 : 2) }).probe.d2.passed).toBe(true);
  });

  it('fails d2 when the test cgroup does not show the burners (at least 0.6 of one core, 15 % on 4 processors)', () => {
    expect(judge({ total: quiet(5), d2TreePoints: 61 }).probe.d2.passed).toBe(true);
    expect(judge({ total: quiet(5), d2TreePoints: 59 }).probe.d2.passed).toBe(false);
  });

  it('is VOID when a probe did not run, and says which', () => {
    expect(judge({ total: quiet(5), noD1: true }).revert.cause).toContain('d1: not passed');
    const noD2 = judge({ total: quiet(5), noD2: true });
    expect(noD2.revert.word).toBe('VOID');
    expect(noD2.probe.d2.text).toContain('did not run');
  });

  it('puts the probe before every run rule, so a probe that failed is not hidden by a void or a miss', () => {
    const { revert } = judge({ total: quiet(30), d1Outside: 3, durationMs: () => 9000 });
    expect(revert.cause).toContain('self-check probe');
  });

  it('prints the tolerances in the summary before any probe figure, and the probe figures before the verdicts\' run tables', () => {
    const { dir } = judge({ total: quiet(5) });
    const summary = readFileSync(`${dir}/nfr033-summary.md`, 'utf8');
    const tolerances = summary.indexOf('Self-check probe tolerances');
    const d1 = summary.indexOf('- d1 (outside burner):');
    expect(tolerances).toBeGreaterThan(-1);
    expect(tolerances).toBeLessThan(d1);
    expect(d1).toBeLessThan(summary.indexOf('### Revert (NFR-033 a)'));
    expect(summary).toContain('within 20.0 to 32.5 %');
    expect(summary).toContain('at most 5.0 %, no sample is over 10.0 %, and the test side shows at least 15.0 %');
    expect(summary).toContain('| Run | Start (UTC) | End (UTC) | Duration ms | Samples | Outside mean % | of which irq + softirq % |');
  });

  it('prints the same tolerances from the limits command, which the job runs before any probe', () => {
    const text = execFileSync(process.execPath, [SCRIPT, 'limits', '--cpus', String(CPUS)], { encoding: 'utf8' });
    expect(text).toContain('one busy core is 25.0 % of this machine with 4 logical processors');
    expect(text).toContain('d1, one core burned for 10 s outside the excluded set: the outside mean over the samples inside its window is within 20.0 to 32.5 %');
    expect(text).toContain('d2, 12 burners of 700 ms in the test cgroup');
    expect(text).toContain('at most 5.0 %, no sample is over 10.0 %');
    expect(text).toContain('at least 6 samples');
  });

  it('records the tolerances in the record, and no argument of the judge changes them', () => {
    const { dir } = judge({ total: quiet(5) });
    const record = JSON.parse(readFileSync(`${dir}/nfr033-record.json`, 'utf8')) as { probeTolerances: Record<string, number> };
    expect(record.probeTolerances).toEqual({ outsideSeconds: 10, insideBursts: 12, insideBurstMs: 700, minSamples: 6, d1Low: 0.8, d1High: 1.3, d2OutsideMeanMax: 5, d2OutsideSampleMax: 10, d2TreeMin: 0.6 });
  });
});

describe('AQP-683 notes 8 (a) and (b): settle, quiesce and the (B) gate run on invented files', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  const folder = (): string => mkdtempSync(`${tmpdir()}/nfr033-steps-`);

  /** A sampler file with one sample a second, the last one `lastAgo` seconds ago; `total` is the machine's percent of the sample `age` seconds ago. */
  function samplerFiles(dir: string, count: number, lastAgo: number, total: (age: number) => number): void {
    const now = Date.now();
    const rows = ['utc,span,instance,pid,cpu,steal'];
    for (let i = 0; i < count; i += 1) {
      const age = lastAgo + (count - 1 - i);
      const at = new Date(now - age * 1000).toISOString();
      rows.push(`${at},1.000,_machine,,${total(age).toFixed(2)},0.00`, `${at},1.000,_cgroup_test,,0.00,`, `${at},1.000,_cgroup_service,,0.00,`);
    }
    writeFileSync(`${dir}/nfr033-cpu.csv`, `${rows.join('\n')}\n`);
    writeFileSync(`${dir}/nfr033-parents.csv`, `seen,pid,parent,name,service,test\n${new Date(now - 200_000).toISOString()},200,1,postgres,1,0\n`);
  }

  it('settle waits for two samples stamped after the last run\'s end: one is not enough, two are', () => {
    const dir = folder();
    const end = Date.now() - 1500;
    writeFileSync(`${dir}/nfr033-revert.log`, `started ${new Date(end - 3000).toISOString()}\n  run 20: start ${new Date(end - 500).toISOString()}, end ${new Date(end).toISOString()}, 500 ms\n`);
    // The run ended 1.5 s ago. With the last sample 1 s ago, only that one is stamped after the end (the one 2 s ago is not).
    samplerFiles(dir, 5, 1, () => 5);
    const one = run('settle', '--out', dir, '--log', `${dir}/nfr033-revert.log`, '--wait', '0');
    expect(one.status).toBe(1);
    expect(one.stdout).toContain('Only 1 samples are stamped after run 20');
    samplerFiles(dir, 5, 0, () => 5);
    const two = run('settle', '--out', dir, '--log', `${dir}/nfr033-revert.log`, '--wait', '0');
    expect(two.status).toBe(0);
    expect(two.stdout).toContain('2 samples are stamped after run 20');
  });

  it('settle has nothing to wait for when the log has no timed run', () => {
    const dir = folder();
    writeFileSync(`${dir}/nfr033-revert.log`, 'started 2026-12-24T03:00:00.000Z\n');
    samplerFiles(dir, 3, 0, () => 5);
    expect(run('settle', '--out', dir, '--log', `${dir}/nfr033-revert.log`, '--wait', '0').status).toBe(0);
  });

  it('quiesce ends only when nothing but the step\'s shell is left in the test cgroup, and then writes the time', () => {
    const dir = folder();
    writeFileSync(`${dir}/cgroup.procs`, '4242\n4300\n');
    const busy = run('quiesce', '--cgroup-dir', dir, '--keep', '4242', '--stamp-file', `${dir}/stamp.txt`, '--wait', '0');
    expect(busy.status).toBe(1);
    expect(busy.stdout).toContain('1 process(es) are still in the test cgroup');
    expect(existsSync(`${dir}/stamp.txt`)).toBe(false);
    writeFileSync(`${dir}/cgroup.procs`, '4242\n');
    const quiet2 = run('quiesce', '--cgroup-dir', dir, '--keep', '4242', '--stamp-file', `${dir}/stamp.txt`, '--wait', '0');
    expect(quiet2.status).toBe(0);
    expect(Date.parse(readFileSync(`${dir}/stamp.txt`, 'utf8').trim())).toBeGreaterThan(Date.now() - 60_000);
  });

  it('the (B) gate counts only samples that begin at or after the previous tree\'s exit, so it needs its own 54 samples', () => {
    const dir = folder();
    // 70 samples of a quiet machine, the last one 0 s ago. The tree exited 30 s ago: only 30 samples follow, which is not a window.
    samplerFiles(dir, 70, 0, () => 2);
    writeFileSync(`${dir}/nfr033-after-revert.txt`, `${new Date(Date.now() - 30_000).toISOString()}\n`);
    const early = run('gate', '--out', dir, '--after-file', `${dir}/nfr033-after-revert.txt`, '--wait', '0');
    expect(early.status).toBe(1);
    expect(early.stdout).toContain('samples in the window since');
    // The tree exited 57 s ago: 56 samples follow, and the window is met.
    writeFileSync(`${dir}/nfr033-after-revert.txt`, `${new Date(Date.now() - 57_000).toISOString()}\n`);
    expect(run('gate', '--out', dir, '--after-file', `${dir}/nfr033-after-revert.txt`, '--wait', '0').status).toBe(0);
  });

  it('the (B) gate does not count the probe or the previous file: a loud past before the exit does not hold it', () => {
    const dir = folder();
    samplerFiles(dir, 90, 0, (age) => (age > 58 ? 100 : 2));
    writeFileSync(`${dir}/nfr033-after-preview.txt`, `${new Date(Date.now() - 57_000).toISOString()}\n`);
    const result = run('gate', '--out', dir, '--after-file', `${dir}/nfr033-after-preview.txt`, '--wait', '0');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('met');
  });

  it('the (B) gate is a set-up error, not a start, when the file with the exit time is missing', () => {
    const dir = folder();
    samplerFiles(dir, 70, 0, () => 2);
    const result = run('gate', '--out', dir, '--after-file', `${dir}/nfr033-after-revert.txt`, '--wait', '0');
    expect(result.status).toBe(3);
    expect(result.stdout).toContain('Set-up or guard error');
  });

  it('the (B) gate is still not met, and not a void, when the machine is over 15 % after the exit', () => {
    const dir = folder();
    samplerFiles(dir, 70, 0, () => 40);
    writeFileSync(`${dir}/nfr033-after-revert.txt`, `${new Date(Date.now() - 57_000).toISOString()}\n`);
    const result = run('gate', '--out', dir, '--after-file', `${dir}/nfr033-after-revert.txt`, '--wait', '0');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('NOT STARTED');
  });
});
