#!/usr/bin/env node
// NFR-033 load sampler and judgement for the manually started speed check (AQP-683; test strategy 8.3 and 8.3.1; DL-962 answer notes 3 to 5,
// ADR-022 Addendum 5 C34). Plain Node 22, no dependency. It is the Linux counterpart of the Windows blocks in 8.3.1 steps 4 and 7 and writes
// the same files with the same columns, plus a steal column:
//
//   sample      Once a second, from /proc, until it gets SIGTERM or SIGINT: the whole-machine processor use and each process's processor use
//               (nfr033-cpu.csv: utc,span,instance,pid,cpu,steal) and the parent of every process it sees start (nfr033-parents.csv).
//   gate        (B): waits until the last 60 s of samples are complete and their whole-machine mean is 15 % or less. It exits 1 if that does not
//               happen within the wait (the tests are then not started, which is not a void), and 3 if the sampler did not see a single process of
//               the PostgreSQL service container (a set-up or guard error).
//   judge       (C) per run and the record: reads the two verdict logs and the sampler files, writes nfr033-summary.md, nfr033-record.json and
//               nfr033-excluded.csv (the excluded process IDs in every sample).
//
// The formula is master's, DL-962 answer note 6 (4). All times are UTC.
//   - Machine total = busy time from /proc/stat: user + nice + system + irq + softirq (guest is already inside user). Idle, iowait and steal are
//     left out of the busy total; steal is shown in its own column.
//   - Excluded from outside load: the test's process tree, from the job step's shell down, plus every process in the PostgreSQL service
//     container's cgroup. Everything else is outside load: the runner agent, dockerd, containerd and its shims, and the sampler itself.
//   - A process's share = the change of utime + stime in /proc/<pid>/stat, over the interval, divided by the number of logical processors.
//     Outside load = machine total less the excluded shares.
//   - A sample stands for the 1 s interval ending at its time stamp and counts for a run when that interval overlaps the run's start-to-end
//     window (answer note 3 (1)). A run's outside mean is the mean of those samples.
//   - A run whose outside mean is over 15 % voids the attempt, and so does a run with no sample. Steal is never a void cause.

import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { availableParallelism } from 'node:os';

// The ceiling of test strategy 8.3 (B) and (C), the same on the runner as on the development PC (DL-962 answer note 4).
const CEILING_PERCENT = 15;
const WINDOW_SECONDS = 60;
// A (C) breach voids the attempt (DL-962 answer note 6 (1)). There is no switch for it, on purpose.
const EXPECTED_RUNS = 20;
const VERDICTS = [
  // seedTitle: the test of the verdict file that asserts the 7e seed counts (C27), found in vitest's JSON result by the start of its title.
  // The preview file has no such test: its fixed 'verdict' seed is built in beforeAll, and a failure there leaves no timed run.
  { key: 'revert', title: 'Revert (NFR-033 a)', limitMs: 5000, seedTitle: 'holds the volume of NFR-011' },
  { key: 'preview', title: 'Revert preview (NFR-033 b)', limitMs: 2000, seedTitle: null },
];
const CPU_HEADER = 'utc,span,instance,pid,cpu,steal';
const PARENTS_HEADER = 'seen,pid,parent,name,service';

// ---------------------------------------------------------------- shared helpers

function argument(args, name, fallback) {
  const at = args.indexOf(`--${name}`);
  if (at === -1) return fallback;
  const value = args[at + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`--${name} needs a value`);
  return value;
}

function mean(values) {
  return values.length === 0 ? Number.NaN : values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** The value at rank ceil(p x n) of the sorted values, as `tests/support/perf-stats.ts` does. */
function nearestRank(values, percentile) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil((percentile / 100) * sorted.length) - 1];
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return (sorted[middle] + sorted[sorted.length - 1 - middle]) / 2;
}

const round = (value, places = 1) => (Number.isFinite(value) ? Math.round(value * 10 ** places) / 10 ** places : null);
const show = (value, places = 1) => (Number.isFinite(value) ? value.toFixed(places) : 'n/a');
const clean = (text) => text.replaceAll(/[,\r\n]/g, '_');

// ---------------------------------------------------------------- the sampler

function readMachine() {
  const fields = readFileSync('/proc/stat', 'utf8').split('\n', 1)[0].trim().split(/\s+/).slice(1).map(Number);
  const [user, nice, system, idle, iowait, irq, softirq, steal = 0] = fields;
  // Guest time is already inside user and nice. Steal is kept apart: it is time the platform took, not time the VM used.
  return { busy: user + nice + system + irq + softirq, idle: idle + iowait, steal };
}

function readProcesses() {
  const processes = new Map();
  for (const entry of readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const text = readFileSync(`/proc/${entry}/stat`, 'utf8');
      const open = text.indexOf('(');
      const close = text.lastIndexOf(')');
      // Fields after the command name: [0] state (3), [1] parent (4), [11] utime (14), [12] stime (15), [19] start time (22).
      const rest = text.slice(close + 2).split(' ');
      processes.set(Number(entry), { name: clean(text.slice(open + 1, close)), parent: Number(rest[1]), ticks: Number(rest[11]) + Number(rest[12]), start: rest[19] });
    } catch {
      // The process ended between the listing and the read.
    }
  }
  return processes;
}

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function sampleCommand(args) {
  const out = argument(args, 'out');
  const containerId = argument(args, 'service-container-id');
  if (!/^[0-9a-f]{64}$/.test(containerId)) throw new Error('--service-container-id must be the full 64-digit container ID of the PostgreSQL service');
  const ticksPerSecond = Number(execFileSync('getconf', ['CLK_TCK']).toString().trim()) || 100;
  const cpuFile = `${out}/nfr033-cpu.csv`;
  const parentsFile = `${out}/nfr033-parents.csv`;
  writeFileSync(cpuFile, `${CPU_HEADER}\n`);
  writeFileSync(parentsFile, `${PARENTS_HEADER}\n`);
  let stopping = false;
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { stopping = true; });

  // Is the process in the PostgreSQL service container's cgroup? A process whose cgroup cannot be read (it just ended) takes its parent's answer.
  const serviceByPid = new Map();
  const isService = (pid, parent) => {
    try {
      return readFileSync(`/proc/${String(pid)}/cgroup`, 'utf8').includes(containerId);
    } catch {
      return serviceByPid.get(parent) === true;
    }
  };

  let previousMachine = readMachine();
  let previousProcesses = readProcesses();
  let previousClock = process.hrtime.bigint();
  const seenAt = new Date().toISOString();
  const first = [];
  for (const [pid, p] of previousProcesses) {
    const service = isService(pid, p.parent);
    serviceByPid.set(pid, service);
    first.push(`${seenAt},${String(pid)},${String(p.parent)},${p.name},${service ? '1' : '0'}\n`);
  }
  appendFileSync(parentsFile, first.join(''));
  process.stdout.write(`sampler started ${seenAt}, ${String(previousProcesses.size)} processes, ${String([...serviceByPid.values()].filter(Boolean).length)} in the service container, ${String(ticksPerSecond)} ticks per second\n`);

  let next = Date.now() + 1000;
  while (!stopping) {
    await sleep(Math.max(0, next - Date.now()));
    if (stopping) break;
    const stamp = new Date().toISOString();
    const machine = readMachine();
    const processes = readProcesses();
    const clock = process.hrtime.bigint();
    const span = Number(clock - previousClock) / 1e9;
    const busy = machine.busy - previousMachine.busy;
    const idle = machine.idle - previousMachine.idle;
    const steal = machine.steal - previousMachine.steal;
    const total = busy + idle + steal;
    const parentRows = [];
    const cpuRows = [`${stamp},${span.toFixed(3)},_machine,,${total > 0 ? ((100 * busy) / total).toFixed(2) : '0.00'},${total > 0 ? ((100 * steal) / total).toFixed(2) : '0.00'}\n`];
    for (const [pid, p] of processes) {
      const before = previousProcesses.get(pid);
      const same = before !== undefined && before.start === p.start;
      if (!same || before.parent !== p.parent) {
        const service = isService(pid, p.parent);
        serviceByPid.set(pid, service);
        parentRows.push(`${stamp},${String(pid)},${String(p.parent)},${p.name},${service ? '1' : '0'}\n`);
      }
      // A process that is new in this span did all its work in it.
      const ticks = p.ticks - (same ? before.ticks : 0);
      if (ticks > 0) cpuRows.push(`${stamp},${span.toFixed(3)},${p.name},${String(pid)},${((100 * ticks) / ticksPerSecond / span).toFixed(2)},\n`);
    }
    // Parents first, so every process in the processor file can be placed in the tree. One write each, so a stop leaves whole lines.
    if (parentRows.length > 0) appendFileSync(parentsFile, parentRows.join(''));
    appendFileSync(cpuFile, cpuRows.join(''));
    previousMachine = machine;
    previousProcesses = processes;
    previousClock = clock;
    next += 1000;
    if (next <= Date.now()) next = Date.now() + 1000;
  }
  process.stdout.write(`sampler stopped ${new Date().toISOString()}\n`);
}

// ---------------------------------------------------------------- reading the sampler's files

function splitCsv(path, header) {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, 'utf8').split(/\r?\n/).filter((line) => line !== '');
  // The files of the Windows sampler have no steal and no service column; they are accepted so the judgement can be cross-checked on them.
  if (lines.length === 0) return [];
  if (lines[0] !== header && header.indexOf(`${lines[0]},`) !== 0) throw new Error(`${path}: the header is not the expected one`);
  const columns = lines[0].split(',').length;
  // A line the sampler was still writing has fewer columns: it is dropped.
  return lines.slice(1).map((line) => line.split(',')).filter((fields) => fields.length >= columns);
}

function readSamples(cpuPath) {
  const bySample = new Map();
  for (const [utc, span, instance, pid, cpu, steal] of splitCsv(cpuPath, CPU_HEADER)) {
    let sample = bySample.get(utc);
    if (sample === undefined) {
      sample = { end: Date.parse(utc), span: 0, total: 0, steal: 0, rows: [], hasMachine: false };
      bySample.set(utc, sample);
    }
    if (instance === '_machine') {
      sample.span = Number(span);
      sample.total = Number(cpu);
      sample.steal = Number(steal ?? 0) || 0;
      sample.hasMachine = true;
    } else {
      sample.rows.push({ name: instance, pid: Number(pid), cpu: Number(cpu) });
    }
  }
  return [...bySample.values()].filter((sample) => sample.hasMachine).sort((a, b) => a.end - b.end);
}

/** `reason(pid, at)` is 'service' (in the PostgreSQL container's cgroup), 'tree' (below the job step's shell) or null (outside load). */
function readExclusion(parentsPath, runnerPid) {
  const entries = new Map();
  for (const [seen, pid, parent, , service] of splitCsv(parentsPath, PARENTS_HEADER)) {
    const list = entries.get(Number(pid)) ?? [];
    list.push({ seen: Date.parse(seen), parent: Number(parent), service: service === '1' });
    entries.set(Number(pid), list);
  }
  // The entry of a process as it was at time `at`: a reused ID takes the entry seen last at or before `at`.
  const entryAt = (id, at) => {
    const list = entries.get(id);
    if (list === undefined) return undefined;
    let entry = list[0];
    for (const candidate of list) if (candidate.seen <= at) entry = candidate;
    return entry;
  };
  return (pid, at) => {
    if (entryAt(pid, at)?.service === true) return 'service';
    let id = pid;
    for (let hops = 0; id > 0 && hops < 64; hops += 1) {
      if (id === runnerPid) return 'tree';
      const entry = entryAt(id, at);
      if (entry === undefined) return null;
      id = entry.parent;
    }
    return null;
  };
}

/** Each sample's outside load, with the excluded shares and the excluded process IDs. */
function withOutsideLoad(samples, reasonOf, cpus) {
  return samples.map((sample) => {
    let tree = 0;
    let service = 0;
    const excluded = [];
    for (const row of sample.rows) {
      const reason = reasonOf(row.pid, sample.end);
      if (reason === null) continue;
      if (reason === 'service') service += row.cpu;
      else tree += row.cpu;
      excluded.push({ pid: row.pid, name: row.name, reason, cpu: row.cpu });
    }
    return { ...sample, start: sample.end - 1000, treePoints: tree / cpus, servicePoints: service / cpus, outside: sample.total - (tree + service) / cpus, excluded };
  });
}

// ---------------------------------------------------------------- gate: (B)

async function gateCommand(args) {
  const out = argument(args, 'out');
  const waitSeconds = Number(argument(args, 'wait', '360'));
  const deadline = Date.now() + waitSeconds * 1000;
  // The service container must have been seen: otherwise its work would be counted as outside load and the reading is not the one defined.
  const service = splitCsv(`${out}/nfr033-parents.csv`, PARENTS_HEADER).filter((fields) => fields[4] === '1');
  if (service.length === 0) {
    process.stdout.write('Set-up or guard error: the sampler saw no process in the PostgreSQL service container. No verdict ran.\n');
    process.exitCode = 3;
    return;
  }
  // A window needs nearly all its 1 s samples before its mean means anything.
  const needed = Math.floor(WINDOW_SECONDS * 0.9);
  let last = 'no sample yet';
  for (;;) {
    const now = Date.now();
    const window = readSamples(`${out}/nfr033-cpu.csv`).filter((sample) => sample.end > now - WINDOW_SECONDS * 1000 && sample.end <= now);
    if (window.length >= needed) {
      const average = mean(window.map((sample) => sample.total));
      last = `(B) whole-machine mean over the ${String(WINDOW_SECONDS)} s before the start: ${show(average)} % (${String(window.length)} samples), ceiling ${String(CEILING_PERCENT)} %`;
      if (average <= CEILING_PERCENT) {
        process.stdout.write(`${last}: met, ${new Date(now).toISOString()}\n`);
        return;
      }
    } else {
      last = `(B) only ${String(window.length)} samples in the last ${String(WINDOW_SECONDS)} s, ${String(needed)} are needed`;
    }
    if (now >= deadline) {
      process.stdout.write(`${last}: NOT MET after waiting ${String(waitSeconds)} s. NOT STARTED: no verdict ran. This is not a void.\n`);
      process.exitCode = 1;
      return;
    }
    await sleep(5000);
  }
}

// ---------------------------------------------------------------- judge: (C) per run and the record

function parseLog(path) {
  if (!existsSync(path)) return { present: false, started: null, seed: null, runs: [] };
  const text = readFileSync(path, 'utf8');
  const started = /^started (\S+)/m.exec(text);
  const seed = /^Seed: (.+)$/m.exec(text);
  const runs = [...text.matchAll(/run (\d+): start (\S+), end (\S+), (\d+) ms/g)].map((match) => ({ run: Number(match[1]), start: match[2], end: match[3], ms: Number(match[4]) }));
  return { present: true, started: started === null ? null : started[1], seed: seed === null ? null : seed[1], runs };
}

/**
 * The seed rule (answer note 7 (iv)), read from vitest's JSON per-test result and never from log text. A test that did not pass is "failed" (a
 * skipped seed test means the counts were not checked). A missing or unreadable file, or no test with that title, is "unchecked": the seed
 * rule is then not applied and the file is decided by the other rules, which makes it a MISS when runs were printed and a VOID when none were.
 */
function readSeedRule(verdict, path) {
  if (verdict.seedTitle === null) return { state: 'not applicable', text: 'not applicable: this file has no seed test (its fixed verdict seed is built in beforeAll; a failure there leaves no timed run, which is VOID)' };
  if (!existsSync(path)) return { state: 'unchecked', text: 'the per-test result (JSON) is missing, so the seed test could not be checked' };
  let tests;
  try {
    tests = JSON.parse(readFileSync(path, 'utf8')).testResults.flatMap((file) => file.assertionResults);
  } catch {
    return { state: 'unchecked', text: 'the per-test result (JSON) could not be read, so the seed test could not be checked' };
  }
  const seed = tests.find((test) => typeof test.title === 'string' && test.title.startsWith(verdict.seedTitle));
  if (seed === undefined) return { state: 'unchecked', text: `the seed test ("${verdict.seedTitle}...") was not found in the per-test result, so it could not be checked` };
  return seed.status === 'passed' ? { state: 'passed', text: 'the 7e-count test passed' } : { state: 'failed', text: `the 7e-count test did not pass (${String(seed.status)})` };
}

function judgeVerdict(verdict, log, samples, testExit, seedRule) {
  const base = { ...verdict, testExit, logPresent: log.present, started: log.started, seed: log.seed, seedRule: seedRule.text };
  if (!log.present) return { ...base, runs: [], word: 'VOID', cause: 'set-up or guard error: the verdict did not start' };
  const startedAt = log.started === null ? Number.NaN : Date.parse(log.started);
  const before = samples.filter((sample) => sample.end > startedAt - WINDOW_SECONDS * 1000 && sample.end <= startedAt);
  const runs = log.runs.map((run) => {
    const start = Date.parse(run.start);
    const end = Date.parse(run.end);
    // A sample stands for the interval (time stamp - 1 s, time stamp]; it counts when that interval overlaps the run's window [start, end].
    const over = samples.filter((sample) => sample.start < end && sample.end >= start);
    return {
      run: run.run,
      start: run.start,
      end: run.end,
      ms: run.ms,
      samples: over.length,
      outsidePercent: round(mean(over.map((sample) => sample.outside))),
      stealPercent: round(mean(over.map((sample) => sample.steal)), 2),
      testTreePoints: round(mean(over.map((sample) => sample.treePoints))),
      postgresPoints: round(mean(over.map((sample) => sample.servicePoints))),
      longestSpanSeconds: over.length === 0 ? null : Math.max(...over.map((sample) => sample.span)),
    };
  });
  const durations = runs.map((run) => run.ms);
  const stats = {
    beforeMeanPercent: round(mean(before.map((sample) => sample.total))),
    beforeSamples: before.length,
    runs,
    p95Ms: durations.length === 0 ? null : nearestRank(durations, 95),
    medianMs: durations.length === 0 ? null : median(durations),
    maxMs: durations.length === 0 ? null : Math.max(...durations),
  };
  // DL-962 answer note 7: the file is decided in this order, from numbers and from vitest's own per-test result, never from free log text.
  // The sampler decides first and the durations last, so the durations cannot select an attempt (test strategy 8.3).
  const n = runs.length;
  const noSample = runs.filter((run) => run.samples === 0).map((run) => run.run);
  const overCeiling = runs.filter((run) => run.outsidePercent !== null && run.outsidePercent > CEILING_PERCENT).map((run) => run.run);
  let word;
  let cause;
  if (n === 0) {
    word = 'VOID';
    cause = 'set-up: no timed run';
  } else if (noSample.length > 0) {
    word = 'VOID';
    cause = `no sample overlaps run ${noSample.join(', ')} (answer note 3 (1))`;
  } else if (overCeiling.length > 0) {
    word = 'VOID';
    cause = `(C): the outside mean is over ${String(CEILING_PERCENT)} % in run ${overCeiling.join(', ')}`;
  } else if (seedRule.state === 'failed') {
    word = 'VOID';
    cause = `lighter seed, not of record (C27): ${seedRule.text}`;
  } else if (n < EXPECTED_RUNS) {
    word = 'MISS';
    cause = `${String(n)} of ${String(EXPECTED_RUNS)} runs were printed (the file stopped early)`;
  } else if (stats.p95Ms > verdict.limitMs) {
    word = 'MISS';
    cause = `p95 ${String(stats.p95Ms)} ms is over the limit of ${String(verdict.limitMs)} ms`;
  } else if (testExit !== '0') {
    word = 'MISS';
    cause = `the test command ended with exit code ${testExit} although all ${String(EXPECTED_RUNS)} runs were printed and the p95 of ${String(stats.p95Ms)} ms is within the limit`;
  } else {
    word = 'READING';
    cause = `p95 ${String(stats.p95Ms)} ms is within the limit of ${String(verdict.limitMs)} ms`;
  }
  return { ...base, ...stats, word, cause };
}

function readLines(path) {
  return existsSync(path) ? readFileSync(path, 'utf8').split(/\r?\n/).filter((line) => line.trim() !== '') : [];
}

function exitCode(path) {
  return existsSync(path) ? readFileSync(path, 'utf8').trim() : 'not run';
}

function judgeCommand(args) {
  const out = argument(args, 'out');
  const cpus = Number(argument(args, 'cpus', String(availableParallelism())));
  const runnerFile = `${out}/nfr033-runner-pid.txt`;
  const runnerPid = Number(argument(args, 'runner-pid', existsSync(runnerFile) ? readFileSync(runnerFile, 'utf8').trim() : '0'));
  const samples = withOutsideLoad(readSamples(`${out}/nfr033-cpu.csv`), readExclusion(`${out}/nfr033-parents.csv`, runnerPid), cpus);
  const environment = readLines(`${out}/nfr033-environment.txt`);
  const notStarted = readLines(`${out}/nfr033-not-started.txt`);
  const attemptClass = readLines(`${out}/nfr033-class.txt`)[0] ?? 'class not recorded';
  // The commits and trees compared to decide "of record" (the head under test and the record head, each with its tree).
  const heads = readLines(`${out}/nfr033-heads.txt`);
  const verdicts = VERDICTS.map((verdict) => {
    const judged = judgeVerdict(verdict, parseLog(`${out}/nfr033-${verdict.key}.log`), samples, exitCode(`${out}/nfr033-${verdict.key}.exit`), readSeedRule(verdict, `${out}/nfr033-${verdict.key}.json`));
    return notStarted.length > 0 && !judged.logPresent ? { ...judged, word: 'NOT STARTED', cause: notStarted.join(' ') } : judged;
  });

  // The excluded process IDs of every sample, for the artifact.
  writeFileSync(`${out}/nfr033-excluded.csv`, `utc,pid,name,reason,cpu\n${samples.flatMap((sample) => sample.excluded.map((row) => `${new Date(sample.end).toISOString()},${String(row.pid)},${row.name},${row.reason},${row.cpu.toFixed(2)}`)).join('\n')}\n`);

  const record = { generatedUtc: new Date().toISOString(), class: attemptClass, cpus, ceilingPercent: CEILING_PERCENT, heads, environment, verdicts: verdicts.map(({ ...verdict }) => verdict) };
  writeFileSync(`${out}/nfr033-record.json`, `${JSON.stringify(record, null, 2)}\n`);

  const wordOf = (verdict) => (verdict.word === 'READING' ? (attemptClass.startsWith('OF RECORD') ? 'reading of record' : `reading, not of record (${attemptClass})`) : verdict.word);
  const lines = [
    '## NFR-033 speed check on the runner',
    '',
    `**Class (declared before the start): ${attemptClass}**`,
    '',
    ...verdicts.map((verdict) => `**${verdict.title}: ${wordOf(verdict)}**${verdict.cause === '' ? '' : `, ${verdict.cause}`}`),
    '',
    ...heads.map((line) => `- ${line}`),
    ...environment.map((line) => `- ${line}`),
    '',
    'How the outside load is computed (DL-962 answer note 6): the machine total is the busy time from /proc/stat, user + nice + system + irq + softirq (guest is inside user; idle, iowait and steal are left out, and steal is shown in its own column). Excluded: the test\'s process tree, from the job step\'s shell down, and every process in the PostgreSQL service container\'s cgroup. Counted as outside load: everything else, including the runner agent, dockerd, containerd and its shims, and the sampler itself. A process\'s share is the change of utime + stime from /proc/<pid>/stat over the interval, divided by the number of logical processors. A run\'s mean is the mean of the 1 s samples whose interval overlaps the run, in UTC. A run over 15 % voids the attempt; a run with no sample voids it; steal never does; a time limit is a miss. The excluded process IDs of every sample are in nfr033-excluded.csv.',
    '',
    'A person records any runner loss, cancel or posted incident before the next start (VOID); the job\'s own timeout is a MISS.',
    '',
  ];
  for (const verdict of verdicts) {
    lines.push(`### ${verdict.title}`, '');
    if (!verdict.logPresent) {
      lines.push('No log: the verdict did not run.', '');
      continue;
    }
    lines.push(
      `- Seed: ${verdict.seed ?? 'not printed'}`,
      `- Seed rule: ${verdict.seedRule}`,
      `- Started (UTC): ${verdict.started ?? 'not printed'}`,
      `- (B) whole-machine mean over the 60 s before the start: ${show(verdict.beforeMeanPercent)} % (${String(verdict.beforeSamples)} samples), ceiling ${String(CEILING_PERCENT)} %`,
      `- p95 (nearest rank): ${show(verdict.p95Ms, 0)} ms, median: ${show(verdict.medianMs, 1)} ms, max: ${show(verdict.maxMs, 0)} ms, limit ${String(verdict.limitMs)} ms`,
      `- Test command exit code: ${verdict.testExit}`,
      '',
      '| Run | Start (UTC) | End (UTC) | Duration ms | Samples | Outside mean % | Steal mean % | Test tree (points) | PostgreSQL (points) | Longest span s |',
      '|---|---|---|---|---|---|---|---|---|---|',
      ...verdict.runs.map((run) => `| ${String(run.run)} | ${run.start} | ${run.end} | ${String(run.ms)} | ${String(run.samples)} | ${show(run.outsidePercent)}${run.outsidePercent !== null && run.outsidePercent > CEILING_PERCENT ? ' (over)' : ''} | ${show(run.stealPercent, 2)} | ${show(run.testTreePoints)} | ${show(run.postgresPoints)} | ${show(run.longestSpanSeconds, 3)} |`),
      '',
      `- (C) highest per-run outside mean: ${show(Math.max(...verdict.runs.map((run) => run.outsidePercent ?? 0)))} %, runs with no sample: ${String(verdict.runs.filter((run) => run.samples === 0).length)}`,
      '',
    );
  }
  const summary = lines.join('\n');
  writeFileSync(`${out}/nfr033-summary.md`, summary);
  process.stdout.write(`${summary}\n`);
}

// ---------------------------------------------------------------- conclude: the job's colour

function concludeCommand(args) {
  const out = argument(args, 'out');
  const path = `${out}/nfr033-record.json`;
  if (!existsSync(path)) {
    process.stdout.write('No record was written: the attempt is VOID (set-up or guard error).\n');
    process.exitCode = 1;
    return;
  }
  const words = JSON.parse(readFileSync(path, 'utf8')).verdicts.map((verdict) => `${verdict.title}: ${verdict.word}`);
  process.stdout.write(`${words.join('\n')}\n`);
  if (JSON.parse(readFileSync(path, 'utf8')).verdicts.some((verdict) => verdict.word !== 'READING')) process.exitCode = 1;
}

// ---------------------------------------------------------------- entry

const [command, ...rest] = process.argv.slice(2);
const commands = { sample: sampleCommand, gate: gateCommand, judge: judgeCommand, conclude: concludeCommand };
if (commands[command] === undefined) {
  process.stderr.write('Use: nfr033-load.mjs sample|gate|judge|conclude --out <folder>\n');
  process.exitCode = 2;
} else {
  await commands[command](rest);
}
