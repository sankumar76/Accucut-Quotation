#!/usr/bin/env node
// NFR-033 load sampler and judgement for the manually started speed check (AQP-683; test strategy 8.3 and 8.3.1; DL-962 answer notes 3 to 9,
// ADR-022 Addendum 5 C34). Plain Node 22, no dependency. It is the Linux counterpart of the Windows blocks in 8.3.1 steps 4 and 7 and writes
// the same files with the same columns, plus a steal column:
//
//   sample      Once a second, from /proc and the cgroup files, until it gets SIGTERM or SIGINT: the whole-machine processor use, the processor use
//               of the excluded side, and each process's processor use (nfr033-cpu.csv: utc,span,instance,pid,cpu,steal) and the parent and the
//               membership of every process it sees start (nfr033-parents.csv).
//   gate        (B): waits until the samples of the last 60 s, counted only from the moment the previous test tree had fully exited, are complete
//               and their whole-machine mean is 15 % or less. Exit 1 = not met within the wait (the tests are then not started, which is not a
//               void). Exit 3 = the sampler did not see a single process of the PostgreSQL service container (a set-up or guard error).
//   settle      Waits until two samples are stamped after the last timed run's end (read from the verdict log), so the last run is measured.
//   quiesce     Waits until nothing but the step's own shell is left in the test cgroup, and writes the time it saw that.
//   probe       The self-check burners: d1 outside the excluded set, d2 inside the test cgroup (answer note 8 (d)).
//   probe-judge Judges the probe before any verdict starts and writes nfr033-probe.json; a failed probe is "not started: probe failed" (note 10).
//   probe-passed  Exits 1 unless nfr033-probe.json says the probe passed: the verdict step runs it first and never starts the tests without it.
//   limits      Prints the probe tolerances and the over-subtraction rule, which are constants of this file.
//   judge       The probe, (C) per run and the record: writes nfr033-summary.md, nfr033-record.json, nfr033-excluded.csv and nfr033-outside.csv.
//
// The formula is master's, DL-962 answer notes 6, 8 and 9. All times are UTC.
//   - Machine total = busy time from /proc/stat: user + nice + system + irq + softirq (guest is already inside user). Idle, iowait and steal are
//     left out of the busy total; steal is shown in its own column. irq and softirq stay on the outside side and have a column of their own.
//   - Excluded from outside load, exactly two things: the test command's cgroup (the one cgroup the job step's shell is moved into before
//     anything starts) and the PostgreSQL service container's cgroup. Everything else is outside load: the runner agent, dockerd, containerd and
//     its shims, and the sampler itself.
//   - The excluded share of an interval = the change of `usage_usec` in each of those two cgroups' cpu.stat, over the interval, divided by the
//     number of logical processors. A cgroup's usage counts every process that ever ran in it, including a process that was born and ended
//     between two samples, so the excluded side is exact; the per-process rows are only a listing. Membership is the cgroup itself, fixed when
//     a process first runs: a process that is reparented stays in its cgroup.
//   - A sample stands for the 1 s interval ending at its time stamp and counts for a run when that interval overlaps the run's start-to-end
//     window (answer note 3 (1)). A run's outside mean is the mean of those samples.
//   - Each sample's outside value is floored at 0 when it goes into a mean (a run's, d1's, d2's), so a negative sample cannot lower a mean and hide
//     load. The raw signed value stays in nfr033-outside.csv and in the summary (note 10).
//   - A run whose outside mean is over 15 % voids the attempt, and so does a run with no sample, and a run whose raw signed mean is below -2.0 %
//     (over-subtraction). Steal is never a void cause.
//   - The one source above is fixed in this file. No option, input or variable of the job chooses another.

import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';

// The ceiling of test strategy 8.3 (B) and (C), the same on the runner as on the development PC (DL-962 answer note 4).
const CEILING_PERCENT = 15;
const WINDOW_SECONDS = 60;
// A (C) breach voids the attempt (DL-962 answer note 6 (1)). There is no switch for it, on purpose.
const EXPECTED_RUNS = 20;
// The last timed run needs this many samples stamped after its end before the sampler may be stopped (answer note 8 (a)).
const SAMPLES_AFTER_LAST_RUN = 2;
// A run whose raw signed outside mean is below this is VOID (over-subtraction: the excluded side was larger than the machine's busy time).
const RAW_MEAN_MIN_PERCENT = -2;
// The self-check probe (answer notes 8 (d) and 9). The tolerances are constants: no input, option or variable changes them.
//   E = the share one busy core has on this machine, in percent of the machine = 100 / number of logical processors.
//   d1, a burner outside the excluded set, one core for outsideSeconds: the mean outside load over the samples inside its window must be within
//       [d1Low x E, d1High x E].
//   d2, burners inside the test cgroup that end in the middle of intervals: the outside mean over the samples that overlap the window must be at
//       most d2OutsideMeanMax, no single sample over d2OutsideSampleMax, the raw signed outside mean at least d2RawMeanMin, and the test side must
//       show at least d2TreeMin x E (so the burners were seen, in the cgroup).
//   Every outside value in these means is floored at 0 first; the raw signed value is shown beside it.
//   Each needs minSamples samples to count at all.
const PROBE = Object.freeze({
  outsideSeconds: 10,
  insideBursts: 12,
  insideBurstMs: 700,
  minSamples: 6,
  d1Low: 0.9,
  d1High: 1.3,
  d2OutsideMeanMax: 5,
  d2OutsideSampleMax: 10,
  d2RawMeanMin: -2,
  d2TreeMin: 0.6,
});
const VERDICTS = [
  // seedTitle: the test of the verdict file that asserts the 7e seed counts (C27), found in vitest's JSON result by the start of its title.
  // The preview file has no such test: its fixed 'verdict' seed is built in beforeAll, and a failure there leaves no timed run.
  { key: 'revert', title: 'Revert (NFR-033 a)', limitMs: 5000, seedTitle: 'holds the volume of NFR-011' },
  { key: 'preview', title: 'Revert preview (NFR-033 b)', limitMs: 2000, seedTitle: null },
];
const CPU_HEADER = 'utc,span,instance,pid,cpu,steal';
const PARENTS_HEADER = 'seen,pid,parent,name,service,test';
// The rows of the processor file that are not a process: the machine, the two excluded cgroups and the interrupt time.
const MACHINE = '_machine';
const TEST_CGROUP = '_cgroup_test';
const SERVICE_CGROUP = '_cgroup_service';
const IRQ = '_irq';

// ---------------------------------------------------------------- shared helpers

function argument(args, name, fallback) {
  const at = args.indexOf(`--${name}`);
  if (at === -1) {
    if (fallback === undefined) throw new Error(`--${name} is needed`);
    return fallback;
  }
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

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** The probe tolerances as text, for the start of the run and for the summary. */
function limitLines(cpus) {
  const share = 100 / cpus;
  return [
    `Self-check probe tolerances (constants of the helper, no input changes them; one busy core is ${show(share)} % of this machine with ${String(cpus)} logical processors):`,
    `- d1, one core burned for ${String(PROBE.outsideSeconds)} s outside the excluded set: the outside mean over the samples inside its window is within ${show(PROBE.d1Low * share)} to ${show(PROBE.d1High * share)} % (${show(PROBE.d1Low, 2)} x to ${show(PROBE.d1High, 2)} x one core)`,
    `- d2, ${String(PROBE.insideBursts)} burners of ${String(PROBE.insideBurstMs)} ms in the test cgroup, each ending in the middle of an interval: the outside mean over the samples that overlap the window is at most ${show(PROBE.d2OutsideMeanMax)} %, no sample is over ${show(PROBE.d2OutsideSampleMax)} %, the raw signed outside mean is at least ${show(PROBE.d2RawMeanMin)} %, and the test side shows at least ${show(PROBE.d2TreeMin * share)} % (${show(PROBE.d2TreeMin, 2)} x one core)`,
    `- each needs at least ${String(PROBE.minSamples)} samples; if the probe fails or did not run, the verdicts are not started ("not started: probe failed"), which is a set-up error and counts toward the stall rule as a void does`,
    `- every sample's outside value is floored at 0 before it goes into any mean (a run's, d1's or d2's); the raw signed value is kept in nfr033-outside.csv and shown per run`,
    `- a verdict run whose raw signed outside mean is below ${show(RAW_MEAN_MIN_PERCENT)} % is VOID (over-subtraction)`,
  ];
}

// ---------------------------------------------------------------- the sampler

function readMachine(procRoot) {
  const fields = readFileSync(`${procRoot}/stat`, 'utf8').split('\n', 1)[0].trim().split(/\s+/).slice(1).map(Number);
  const [user, nice, system, idle, iowait, irq, softirq, steal = 0] = fields;
  // Guest time is already inside user and nice. Steal is kept apart: it is time the platform took, not time the VM used.
  return { busy: user + nice + system + irq + softirq, idle: idle + iowait, steal, interrupts: irq + softirq };
}

function readProcesses(procRoot) {
  const processes = new Map();
  for (const entry of readdirSync(procRoot)) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const text = readFileSync(`${procRoot}/${entry}/stat`, 'utf8');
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

/** The cgroup (v2) path of a process, from the line `0::<path>` of /proc/<pid>/cgroup, or null. */
function cgroupPathOf(procRoot, pid) {
  const line = readFileSync(`${procRoot}/${String(pid)}/cgroup`, 'utf8').split('\n').find((candidate) => candidate.startsWith('0::'));
  return line === undefined ? null : line.slice(3);
}

/** `usage_usec` of a cgroup: the processor time of every process that has run in it or below it, the ones that ended included. Null if unreadable. */
function readUsage(file) {
  try {
    const match = /^usage_usec (\d+)$/m.exec(readFileSync(file, 'utf8'));
    return match === null ? null : Number(match[1]);
  } catch {
    return null;
  }
}

/** Percent of one processor over `span` seconds, from two readings of `usage_usec`; blank when a reading is missing or went backwards. */
function usagePercent(before, after, span) {
  if (before === null || after === null || after < before || !(span > 0)) return '';
  return ((100 * (after - before)) / 1e6 / span).toFixed(2);
}

async function sampleCommand(args) {
  const out = argument(args, 'out');
  const containerId = argument(args, 'service-container-id');
  if (!/^[0-9a-f]{64}$/.test(containerId)) throw new Error('--service-container-id must be the full 64-digit container ID of the PostgreSQL service');
  // The test cgroup: a directory directly below the cgroup root, made by the job before the sampler starts.
  const testName = argument(args, 'test-cgroup');
  if (!/^[A-Za-z0-9._-]+$/.test(testName)) throw new Error('--test-cgroup must be a plain directory name');
  // The roots are where /proc and /sys/fs/cgroup are. The job never passes them; the unit test points them at invented files.
  const procRoot = argument(args, 'proc-root', '/proc');
  const cgroupRoot = argument(args, 'cgroup-root', '/sys/fs/cgroup');
  let ticksPerSecond = 100;
  try {
    ticksPerSecond = Number(execFileSync('getconf', ['CLK_TCK']).toString().trim()) || 100;
  } catch {
    // The listing of per-process rows is the only thing that uses it; Linux's user-visible tick is 100 per second.
  }

  const testPath = `/${testName}`;
  const testFile = `${cgroupRoot}${testPath}/cpu.stat`;
  if (readUsage(testFile) === null) throw new Error(`the test cgroup is not readable: ${testFile}`);
  // The service container's cgroup is that of any of its processes. The job's check (A) proves it is the only container.
  let servicePath = null;
  for (const entry of readdirSync(procRoot)) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const text = readFileSync(`${procRoot}/${entry}/cgroup`, 'utf8');
      if (text.includes(containerId)) {
        servicePath = cgroupPathOf(procRoot, Number(entry));
        if (servicePath !== null) break;
      }
    } catch {
      // The process ended.
    }
  }
  if (servicePath === null) throw new Error('the PostgreSQL service container has no process, so its cgroup was not found');
  const serviceFile = `${cgroupRoot}${servicePath}/cpu.stat`;
  if (readUsage(serviceFile) === null) throw new Error(`the service container's cgroup is not readable: ${serviceFile}`);

  const cpuFile = `${out}/nfr033-cpu.csv`;
  const parentsFile = `${out}/nfr033-parents.csv`;
  writeFileSync(cpuFile, `${CPU_HEADER}\n`);
  writeFileSync(parentsFile, `${PARENTS_HEADER}\n`);
  let stopping = false;
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { stopping = true; });

  // Membership of a process is decided when it is first seen and never again: a process whose parent changes (an orphan taken in by init or a
  // subreaper) keeps its answer. A process whose cgroup cannot be read (it just ended) takes its parent's answer.
  const memberships = new Map();
  const classify = (pid, parent) => {
    try {
      const text = readFileSync(`${procRoot}/${String(pid)}/cgroup`, 'utf8');
      const path = cgroupPathOf(procRoot, pid);
      return { service: text.includes(containerId), test: path !== null && (path === testPath || path.startsWith(`${testPath}/`)) };
    } catch {
      const inherited = memberships.get(parent);
      return { service: inherited?.service === true, test: inherited?.test === true };
    }
  };
  const parentsLine = (at, pid, p, member) => `${at},${String(pid)},${String(p.parent)},${p.name},${member.service ? '1' : '0'},${member.test ? '1' : '0'}\n`;

  let previousMachine = readMachine(procRoot);
  let previousTest = readUsage(testFile);
  let previousService = readUsage(serviceFile);
  let previousProcesses = readProcesses(procRoot);
  let previousClock = process.hrtime.bigint();
  const seenAt = new Date().toISOString();
  const first = [];
  for (const [pid, p] of previousProcesses) {
    const member = classify(pid, p.parent);
    memberships.set(pid, member);
    first.push(parentsLine(seenAt, pid, p, member));
  }
  appendFileSync(parentsFile, first.join(''));
  process.stdout.write(`sampler started ${seenAt}, ${String(previousProcesses.size)} processes, ${String([...memberships.values()].filter((member) => member.service).length)} in the service container, ${String(ticksPerSecond)} ticks per second, test cgroup ${testPath}, service cgroup ${servicePath}\n`);

  let next = Date.now() + 1000;
  while (!stopping) {
    await sleep(Math.max(0, next - Date.now()));
    if (stopping) break;
    const stamp = new Date().toISOString();
    const machine = readMachine(procRoot);
    const test = readUsage(testFile);
    const service = readUsage(serviceFile);
    const processes = readProcesses(procRoot);
    const clock = process.hrtime.bigint();
    const span = Number(clock - previousClock) / 1e9;
    const busy = machine.busy - previousMachine.busy;
    const idle = machine.idle - previousMachine.idle;
    const steal = machine.steal - previousMachine.steal;
    const total = busy + idle + steal;
    const parentRows = [];
    const cpuRows = [
      `${stamp},${span.toFixed(3)},${MACHINE},,${total > 0 ? ((100 * busy) / total).toFixed(2) : '0.00'},${total > 0 ? ((100 * steal) / total).toFixed(2) : '0.00'}\n`,
      // The excluded side: every process that ran in the two cgroups in this interval, those that began or ended inside it included.
      `${stamp},${span.toFixed(3)},${TEST_CGROUP},,${usagePercent(previousTest, test, span)},\n`,
      `${stamp},${span.toFixed(3)},${SERVICE_CGROUP},,${usagePercent(previousService, service, span)},\n`,
      `${stamp},${span.toFixed(3)},${IRQ},,${total > 0 ? ((100 * (machine.interrupts - previousMachine.interrupts)) / total).toFixed(2) : '0.00'},\n`,
    ];
    for (const [pid, p] of processes) {
      const before = previousProcesses.get(pid);
      const same = before !== undefined && before.start === p.start;
      if (!same) {
        const member = classify(pid, p.parent);
        memberships.set(pid, member);
        parentRows.push(parentsLine(stamp, pid, p, member));
      } else if (before.parent !== p.parent) {
        parentRows.push(parentsLine(stamp, pid, p, memberships.get(pid) ?? { service: false, test: false }));
      }
      // A process that is new in this span did all its work in it. These rows are a listing: the excluded share is the cgroups' own.
      const ticks = p.ticks - (same ? before.ticks : 0);
      if (ticks > 0) cpuRows.push(`${stamp},${span.toFixed(3)},${p.name},${String(pid)},${((100 * ticks) / ticksPerSecond / span).toFixed(2)},\n`);
    }
    for (const pid of memberships.keys()) if (!processes.has(pid)) memberships.delete(pid);
    // Parents first, so every process in the processor file can be placed. One write each, so a stop leaves whole lines.
    if (parentRows.length > 0) appendFileSync(parentsFile, parentRows.join(''));
    appendFileSync(cpuFile, cpuRows.join(''));
    previousMachine = machine;
    previousTest = test;
    previousService = service;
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
  if (lines.length === 0) return [];
  if (lines[0] !== header && header.indexOf(`${lines[0]},`) !== 0) throw new Error(`${path}: the header is not the expected one`);
  const columns = lines[0].split(',').length;
  // A line the sampler was still writing has fewer columns: it is dropped.
  return lines.slice(1).map((line) => line.split(',')).filter((fields) => fields.length >= columns);
}

const numberOrNull = (text) => (text === undefined || text === '' || !Number.isFinite(Number(text)) ? null : Number(text));

function readSamples(cpuPath) {
  const bySample = new Map();
  for (const [utc, span, instance, pid, cpu, steal] of splitCsv(cpuPath, CPU_HEADER)) {
    let sample = bySample.get(utc);
    if (sample === undefined) {
      sample = { end: Date.parse(utc), span: 0, total: 0, steal: 0, testCgroup: null, serviceCgroup: null, interrupts: null, rows: [], hasMachine: false };
      bySample.set(utc, sample);
    }
    if (instance === MACHINE) {
      sample.span = Number(span);
      sample.total = Number(cpu);
      sample.steal = Number(steal ?? 0) || 0;
      sample.hasMachine = true;
    } else if (instance === TEST_CGROUP) {
      sample.testCgroup = numberOrNull(cpu);
    } else if (instance === SERVICE_CGROUP) {
      sample.serviceCgroup = numberOrNull(cpu);
    } else if (instance === IRQ) {
      sample.interrupts = numberOrNull(cpu);
    } else {
      sample.rows.push({ name: instance, pid: Number(pid), cpu: Number(cpu) });
    }
  }
  // A sample that lacks either excluded reading cannot be judged (the excluded side is not known), so it is not counted for any run.
  return [...bySample.values()].filter((sample) => sample.hasMachine).map((sample) => ({ ...sample, valid: sample.testCgroup !== null && sample.serviceCgroup !== null })).sort((a, b) => a.end - b.end);
}

/** `reasonOf(pid, at)` is 'service' (in the PostgreSQL container's cgroup), 'tree' (in the test cgroup) or null, as decided when the process was first seen. */
function readMembership(parentsPath) {
  const entries = new Map();
  for (const [seen, pid, , , service, test] of splitCsv(parentsPath, PARENTS_HEADER)) {
    const list = entries.get(Number(pid)) ?? [];
    list.push({ seen: Date.parse(seen), service: service === '1', test: test === '1' });
    entries.set(Number(pid), list);
  }
  return (pid, at) => {
    const list = entries.get(pid);
    if (list === undefined) return null;
    // A reused ID takes the entry seen last at or before `at`.
    let entry = list[0];
    for (const candidate of list) if (candidate.seen <= at) entry = candidate;
    if (entry.service) return 'service';
    return entry.test ? 'tree' : null;
  };
}

/**
 * Each sample's outside load: the machine total less the two cgroups' shares (their usage over the interval, divided by the number of logical
 * processors). The listed processes are only what the artifact shows; they take no part in the sum.
 */
function withOutsideLoad(samples, reasonOf, cpus) {
  return samples.map((sample) => {
    const excluded = [];
    for (const row of sample.rows) {
      const reason = reasonOf(row.pid, sample.end);
      if (reason !== null) excluded.push({ pid: row.pid, name: row.name, reason, cpu: row.cpu });
    }
    const treePoints = sample.valid ? sample.testCgroup / cpus : Number.NaN;
    const servicePoints = sample.valid ? sample.serviceCgroup / cpus : Number.NaN;
    // The raw signed value is kept; every mean takes it floored at 0, so a negative sample cannot lower a mean and hide load.
    const outsideRaw = sample.total - treePoints - servicePoints;
    return { ...sample, start: sample.end - 1000, treePoints, servicePoints, outsideRaw, outside: Math.max(0, outsideRaw), excluded };
  });
}

/** The time stamp a job step wrote into a file (`nfr033-after-<key>.txt`), as milliseconds, or null. */
function readStamp(path) {
  if (!existsSync(path)) return null;
  const at = Date.parse(readFileSync(path, 'utf8').trim());
  return Number.isFinite(at) ? at : null;
}

// ---------------------------------------------------------------- gate: (B)

async function gateCommand(args) {
  const out = argument(args, 'out');
  const waitSeconds = Number(argument(args, 'wait', '360'));
  // The (B) window of this verdict starts when the previous test tree had fully exited (and not before the probes ended): each verdict is its own attempt.
  const afterFile = argument(args, 'after-file');
  const after = readStamp(afterFile);
  if (after === null) {
    process.stdout.write(`Set-up or guard error: ${afterFile} has no time stamp, so the start of the (B) window is not known. No verdict ran.\n`);
    process.exitCode = 3;
    return;
  }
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
    const from = Math.max(now - WINDOW_SECONDS * 1000, after);
    const window = readSamples(`${out}/nfr033-cpu.csv`).filter((sample) => sample.end - 1000 >= from && sample.end <= now);
    if (window.length >= needed) {
      const average = mean(window.map((sample) => sample.total));
      last = `(B) whole-machine mean over the ${String(WINDOW_SECONDS)} s before the start, from ${new Date(from).toISOString()}: ${show(average)} % (${String(window.length)} samples), ceiling ${String(CEILING_PERCENT)} %`;
      if (average <= CEILING_PERCENT) {
        process.stdout.write(`${last}: met, ${new Date(now).toISOString()}\n`);
        return;
      }
    } else {
      last = `(B) only ${String(window.length)} samples in the window since ${new Date(from).toISOString()}, ${String(needed)} are needed`;
    }
    if (now >= deadline) {
      process.stdout.write(`${last}: NOT MET after waiting ${String(waitSeconds)} s. NOT STARTED: no verdict ran. This is not a void.\n`);
      process.exitCode = 1;
      return;
    }
    await sleep(5000);
  }
}

// ---------------------------------------------------------------- settle, quiesce, probe, limits

/** The end of the last timed run of a verdict log, then waits for two samples stamped after it (answer note 8 (a)), read from the processor file. */
async function settleCommand(args) {
  const out = argument(args, 'out');
  const logPath = argument(args, 'log');
  const waitSeconds = Number(argument(args, 'wait', '30'));
  const lastRun = parseLog(logPath).runs.at(-1);
  if (lastRun === undefined) {
    process.stdout.write('No timed run was printed: nothing to wait for.\n');
    return;
  }
  const { count, reached } = await waitForSamplesAfter(out, Date.parse(lastRun.end), SAMPLES_AFTER_LAST_RUN, waitSeconds);
  if (reached) {
    process.stdout.write(`${String(count)} samples are stamped after run ${String(lastRun.run)} ended at ${lastRun.end}: the sampler may stop.\n`);
  } else {
    process.stdout.write(`Only ${String(count)} samples are stamped after run ${String(lastRun.run)} ended at ${lastRun.end} after ${String(waitSeconds)} s: the sampler is not writing.\n`);
    process.exitCode = 1;
  }
}

/** Waits, on the sampler's file and not by a fixed sleep, until `needed` samples are stamped after `end`. */
async function waitForSamplesAfter(out, end, needed, waitSeconds) {
  const deadline = Date.now() + waitSeconds * 1000;
  for (;;) {
    const count = readSamples(`${out}/nfr033-cpu.csv`).filter((sample) => sample.end > end).length;
    if (count >= needed) return { count, reached: true };
    if (Date.now() >= deadline) return { count, reached: false };
    await sleep(200);
  }
}

/** Waits until the test cgroup holds nothing but the step's shell and this command, then writes the time into the stamp file. */
async function quiesceCommand(args) {
  const directory = argument(args, 'cgroup-dir');
  const keep = Number(argument(args, 'keep'));
  const stampFile = argument(args, 'stamp-file');
  const waitSeconds = Number(argument(args, 'wait', '120'));
  const deadline = Date.now() + waitSeconds * 1000;
  // The shell, this command, and the subshell that may have started it are the step's own; anything else is part of the test tree still running.
  const own = new Set([keep, process.pid, process.ppid]);
  for (;;) {
    const left = readFileSync(`${directory}/cgroup.procs`, 'utf8').split('\n').filter((line) => line.trim() !== '').map(Number).filter((pid) => !own.has(pid));
    if (left.length === 0) {
      const at = new Date().toISOString();
      writeFileSync(stampFile, `${at}\n`);
      process.stdout.write(`The test tree has fully exited: ${at}\n`);
      return;
    }
    if (Date.now() >= deadline) {
      process.stdout.write(`${String(left.length)} process(es) are still in the test cgroup after ${String(waitSeconds)} s: ${left.join(' ')}. The next verdict is not started.\n`);
      process.exitCode = 1;
      return;
    }
    await sleep(250);
  }
}

const burnFor = (milliseconds) => {
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    // A busy loop: one logical processor.
  }
};

/** d1 burns one core in this process (started outside the test cgroup); d2 runs short burners, each its own process, back to back inside it. */
function probeCommand(args) {
  const out = argument(args, 'out');
  const kind = argument(args, 'kind');
  const label = argument(args, 'label');
  if (!['outside', 'inside'].includes(kind) || !/^d[12]$/.test(label)) throw new Error('--kind is outside or inside, --label is d1 or d2');
  const start = new Date().toISOString();
  if (kind === 'outside') {
    burnFor(PROBE.outsideSeconds * 1000);
  } else {
    for (let burst = 0; burst < PROBE.insideBursts; burst += 1) {
      spawnSync(process.execPath, ['-e', `const end = Date.now() + ${String(PROBE.insideBurstMs)}; while (Date.now() < end) {}`], { stdio: 'ignore' });
    }
  }
  const line = `probe ${label}: start ${start}, end ${new Date().toISOString()}`;
  writeFileSync(`${out}/nfr033-probe-${label}.log`, `${line}\n`);
  process.stdout.write(`${line}\n`);
}

/** Judges the probe before any verdict starts (note 10): the verdict step does not start unless the result passes. */
async function probeJudgeCommand(args) {
  const out = argument(args, 'out');
  const cpus = Number(argument(args, 'cpus', String(availableParallelism())));
  // The samples that overlap the end of d2 must have been written, so wait for two stamped after the later of the two probe ends.
  const ends = ['d1', 'd2'].map((label) => (existsSync(`${out}/nfr033-probe-${label}.log`) ? Date.parse(/end (\S+)/.exec(readFileSync(`${out}/nfr033-probe-${label}.log`, 'utf8'))?.[1] ?? '') : Number.NaN)).filter((end) => Number.isFinite(end));
  if (ends.length > 0) await waitForSamplesAfter(out, Math.max(...ends), SAMPLES_AFTER_LAST_RUN, 30);
  const probe = judgeProbe(out, withOutsideLoad(readSamples(`${out}/nfr033-cpu.csv`), readMembership(`${out}/nfr033-parents.csv`), cpus), cpus);
  writeFileSync(`${out}/nfr033-probe.json`, `${JSON.stringify({ generatedUtc: new Date().toISOString(), cpus, tolerances: PROBE, probe }, null, 2)}\n`);
  process.stdout.write(`${limitLines(cpus).join('\n')}\n\n- d1 (outside burner): ${probe.d1.passed ? 'PASSED' : 'NOT PASSED'}: ${probe.d1.text}\n- d2 (burners inside the test cgroup that end mid-interval): ${probe.d2.passed ? 'PASSED' : 'NOT PASSED'}: ${probe.d2.text}\n`);
  if (!probe.passed) {
    appendFileSync(`${out}/nfr033-not-started.txt`, `${probeFailedCause(probe)}\n`);
    process.stdout.write('NOT STARTED: probe failed. No verdict file runs, so no duration is produced.\n');
    process.exitCode = 1;
  }
}

const probeFailedCause = (probe) => `not started: probe failed (d1: ${probe.d1.passed ? 'passed' : 'not passed'}; d2: ${probe.d2.passed ? 'passed' : 'not passed'}). A probe failure is a set-up error: it counts toward the stall rule as a void does.`;

function probePassedCommand(args) {
  const path = `${argument(args, 'out')}/nfr033-probe.json`;
  let passed = false;
  try {
    passed = JSON.parse(readFileSync(path, 'utf8')).probe.passed === true;
  } catch {
    // Missing or unreadable: not passed.
  }
  if (!passed) {
    process.stdout.write('The probe result is missing or not passed: the verdicts are not started.\n');
    process.exitCode = 1;
  }
}

function limitsCommand(args) {
  process.stdout.write(`${limitLines(Number(argument(args, 'cpus', String(availableParallelism())))).join('\n')}\n`);
}

// ---------------------------------------------------------------- judge: the probe, (C) per run and the record

function parseLog(path) {
  if (!existsSync(path)) return { present: false, started: null, seed: null, runs: [] };
  const text = readFileSync(path, 'utf8');
  const started = /^started (\S+)/m.exec(text);
  const seed = /^Seed: (.+)$/m.exec(text);
  const runs = [...text.matchAll(/run (\d+): start (\S+), end (\S+), (\d+) ms/g)].map((match) => ({ run: Number(match[1]), start: match[2], end: match[3], ms: Number(match[4]) }));
  return { present: true, started: started === null ? null : started[1], seed: seed === null ? null : seed[1], runs };
}

/** The result of the self-check probe, from the two probe logs and the samples (answer note 8 (d)). */
function judgeProbe(out, samples, cpus) {
  const share = 100 / cpus;
  const window = (label) => {
    const path = `${out}/nfr033-probe-${label}.log`;
    const match = existsSync(path) ? /probe \w+: start (\S+), end (\S+)/.exec(readFileSync(path, 'utf8')) : null;
    return match === null ? null : { start: Date.parse(match[1]), end: Date.parse(match[2]), startText: match[1], endText: match[2] };
  };
  const valid = samples.filter((sample) => sample.valid);
  const inside = (probe) => valid.filter((sample) => sample.start >= probe.start && sample.end <= probe.end);
  const overlap = (probe) => valid.filter((sample) => sample.start < probe.end && sample.end >= probe.start);
  const d1Window = window('d1');
  const d2Window = window('d2');
  const d1 = { ran: d1Window !== null, passed: false, text: 'did not run (no probe log)' };
  if (d1Window !== null) {
    const used = inside(d1Window);
    const outside = mean(used.map((sample) => sample.outside));
    const low = PROBE.d1Low * share;
    const high = PROBE.d1High * share;
    d1.samples = used.length;
    d1.outsideMean = round(outside);
    d1.passed = used.length >= PROBE.minSamples && outside >= low && outside <= high;
    d1.outsideRawMean = round(mean(used.map((sample) => sample.outsideRaw)));
    d1.text = `${d1Window.startText} to ${d1Window.endText}, ${String(used.length)} samples inside the window, outside mean (floored at 0) ${show(outside)} % (raw signed mean ${show(d1.outsideRawMean)} %), expected ${show(low)} to ${show(high)} %`;
  }
  const d2 = { ran: d2Window !== null, passed: false, text: 'did not run (no probe log)' };
  if (d2Window !== null) {
    const used = overlap(d2Window);
    const whole = inside(d2Window);
    const outside = mean(used.map((sample) => sample.outside));
    const highest = used.length === 0 ? Number.NaN : Math.max(...used.map((sample) => sample.outside));
    const tree = mean(whole.map((sample) => sample.treePoints));
    d2.samples = used.length;
    const raw = mean(used.map((sample) => sample.outsideRaw));
    d2.outsideMean = round(outside);
    d2.outsideRawMean = round(raw);
    d2.outsideMax = round(highest);
    d2.treeMean = round(tree);
    d2.passed = used.length >= PROBE.minSamples && whole.length >= PROBE.minSamples && outside <= PROBE.d2OutsideMeanMax && highest <= PROBE.d2OutsideSampleMax && raw >= PROBE.d2RawMeanMin && tree >= PROBE.d2TreeMin * share;
    d2.text = `${d2Window.startText} to ${d2Window.endText}, ${String(used.length)} samples overlap the window, outside mean (floored at 0) ${show(outside)} % (at most ${show(PROBE.d2OutsideMeanMax)}), raw signed mean ${show(raw)} % (at least ${show(PROBE.d2RawMeanMin)}), highest sample ${show(highest)} % (at most ${show(PROBE.d2OutsideSampleMax)}), test side ${show(tree)} % (at least ${show(PROBE.d2TreeMin * share)})`;
  }
  return { passed: d1.passed && d2.passed, d1, d2 };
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

function judgeVerdict(verdict, log, samples, testExit, seedRule, probe, windowAfter) {
  const base = { ...verdict, testExit, logPresent: log.present, started: log.started, seed: log.seed, seedRule: seedRule.text };
  if (!log.present) return { ...base, runs: [], word: 'VOID', cause: 'set-up or guard error: the verdict did not start' };
  const startedAt = log.started === null ? Number.NaN : Date.parse(log.started);
  // The (B) window runs from 60 s before the start, but not from before the previous test tree had fully exited.
  const windowFrom = Math.max(startedAt - WINDOW_SECONDS * 1000, windowAfter ?? Number.NEGATIVE_INFINITY);
  const before = samples.filter((sample) => sample.end - 1000 >= windowFrom && sample.end <= startedAt);
  const usable = samples.filter((sample) => sample.valid);
  const runs = log.runs.map((run) => {
    const start = Date.parse(run.start);
    const end = Date.parse(run.end);
    // A sample stands for the interval (time stamp - 1 s, time stamp]; it counts when that interval overlaps the run's window [start, end].
    const over = usable.filter((sample) => sample.start < end && sample.end >= start);
    return {
      run: run.run,
      start: run.start,
      end: run.end,
      ms: run.ms,
      samples: over.length,
      outsidePercent: round(mean(over.map((sample) => sample.outside))),
      outsideRawPercent: round(mean(over.map((sample) => sample.outsideRaw))),
      stealPercent: round(mean(over.map((sample) => sample.steal)), 2),
      interruptPercent: round(mean(over.map((sample) => sample.interrupts ?? Number.NaN))),
      testTreePoints: round(mean(over.map((sample) => sample.treePoints))),
      postgresPoints: round(mean(over.map((sample) => sample.servicePoints))),
      longestSpanSeconds: over.length === 0 ? null : Math.max(...over.map((sample) => sample.span)),
    };
  });
  const durations = runs.map((run) => run.ms);
  const lastEnd = log.runs.length === 0 ? Number.NaN : Date.parse(log.runs.at(-1).end);
  const afterLast = Number.isFinite(lastEnd) ? usable.filter((sample) => sample.end > lastEnd).length : 0;
  const stats = {
    beforeMeanPercent: round(mean(before.map((sample) => sample.total))),
    beforeSamples: before.length,
    beforeFrom: Number.isFinite(windowFrom) ? new Date(windowFrom).toISOString() : null,
    samplesAfterLastRun: afterLast,
    runs,
    p95Ms: durations.length === 0 ? null : nearestRank(durations, 95),
    medianMs: durations.length === 0 ? null : median(durations),
    maxMs: durations.length === 0 ? null : Math.max(...durations),
  };
  // DL-962 answer note 7: the file is decided in this order, from numbers and from vitest's own per-test result, never from free log text.
  // The sampler decides first and the durations last, so the durations cannot select an attempt (test strategy 8.3). The probe (note 8 (d)) is
  // checked before any run: without a passed probe nothing is a reading. (The job does not start the verdicts after a failed probe; this rule only
  // guards a log that exists anyway.) Over-subtraction (note 10) follows (C).
  const n = runs.length;
  const noSample = runs.filter((run) => run.samples === 0).map((run) => run.run);
  const overCeiling = runs.filter((run) => run.outsidePercent !== null && run.outsidePercent > CEILING_PERCENT).map((run) => run.run);
  const overSubtracted = runs.filter((run) => run.outsideRawPercent !== null && run.outsideRawPercent < RAW_MEAN_MIN_PERCENT).map((run) => run.run);
  let word;
  let cause;
  if (!probe.passed) {
    word = 'VOID';
    cause = `the self-check probe did not pass, so there is no reading (d1: ${probe.d1.passed ? 'passed' : 'not passed'}; d2: ${probe.d2.passed ? 'passed' : 'not passed'})`;
  } else if (windowAfter === null) {
    word = 'VOID';
    cause = 'set-up: the start of the (B) window (the time the previous test tree had fully exited) was not recorded';
  } else if (n === 0) {
    word = 'VOID';
    cause = 'set-up: no timed run';
  } else if (noSample.length > 0) {
    word = 'VOID';
    cause = `no sample overlaps run ${noSample.join(', ')} (answer note 3 (1))`;
  } else if (afterLast < SAMPLES_AFTER_LAST_RUN) {
    word = 'VOID';
    cause = `only ${String(afterLast)} sample(s) are stamped after run ${String(runs.at(-1).run)} ended, ${String(SAMPLES_AFTER_LAST_RUN)} are needed (the sampler was stopped too early; answer note 8 (a))`;
  } else if (overCeiling.length > 0) {
    word = 'VOID';
    cause = `(C): the outside mean is over ${String(CEILING_PERCENT)} % in run ${overCeiling.join(', ')}`;
  } else if (overSubtracted.length > 0) {
    // After (C) and before the seed rule: the excluded side was larger than the machine's busy time, so the outside mean cannot be trusted.
    word = 'VOID';
    cause = `over-subtraction: the raw signed outside mean is below ${show(RAW_MEAN_MIN_PERCENT)} % in run ${overSubtracted.join(', ')}`;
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
  const samples = withOutsideLoad(readSamples(`${out}/nfr033-cpu.csv`), readMembership(`${out}/nfr033-parents.csv`), cpus);
  const environment = readLines(`${out}/nfr033-environment.txt`);
  const notStarted = readLines(`${out}/nfr033-not-started.txt`);
  const attemptClass = readLines(`${out}/nfr033-class.txt`)[0] ?? 'class not recorded';
  // The commits and trees compared to decide "of record" (the head under test and the record head, each with its tree).
  const heads = readLines(`${out}/nfr033-heads.txt`);
  const probe = judgeProbe(out, samples, cpus);
  const verdicts = VERDICTS.map((verdict) => {
    const judged = judgeVerdict(verdict, parseLog(`${out}/nfr033-${verdict.key}.log`), samples, exitCode(`${out}/nfr033-${verdict.key}.exit`), readSeedRule(verdict, `${out}/nfr033-${verdict.key}.json`), probe, readStamp(`${out}/nfr033-after-${verdict.key}.txt`));
    if (judged.logPresent) return judged;
    // A verdict that did not start because the probe failed is NOT STARTED, with that cause; so is one that (B) did not let start.
    if (!probe.passed) return { ...judged, word: 'NOT STARTED', cause: probeFailedCause(probe) };
    return notStarted.length > 0 ? { ...judged, word: 'NOT STARTED', cause: notStarted.join(' ') } : judged;
  });

  // The listed processes of every sample, for the artifact. The excluded share itself is the two cgroups' (nfr033-cpu.csv, _cgroup_test and _cgroup_service).
  writeFileSync(`${out}/nfr033-excluded.csv`, `utc,pid,name,reason,cpu\n${samples.flatMap((sample) => sample.excluded.map((row) => `${new Date(sample.end).toISOString()},${String(row.pid)},${row.name},${row.reason},${row.cpu.toFixed(2)}`)).join('\n')}\n`);

  // Every sample's raw signed outside value and the floored one used in the means, in percent of the machine.
  writeFileSync(`${out}/nfr033-outside.csv`, `utc,total,test_cgroup,service_cgroup,outside_raw,outside_floored\n${samples.filter((sample) => sample.valid).map((sample) => `${new Date(sample.end).toISOString()},${sample.total.toFixed(2)},${sample.treePoints.toFixed(2)},${sample.servicePoints.toFixed(2)},${sample.outsideRaw.toFixed(2)},${sample.outside.toFixed(2)}`).join('\n')}\n`);

  const record = { generatedUtc: new Date().toISOString(), class: attemptClass, cpus, ceilingPercent: CEILING_PERCENT, overSubtractionPercent: RAW_MEAN_MIN_PERCENT, probeTolerances: PROBE, probe, heads, environment, verdicts: verdicts.map(({ ...verdict }) => verdict) };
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
    'How the outside load is computed (DL-962 answer notes 6, 8 and 9): the machine total is the busy time from /proc/stat, user + nice + system + irq + softirq (guest is inside user; idle, iowait and steal are left out, and steal is shown in its own column). Excluded: the test command\'s cgroup (the job step\'s shell is moved into it before anything starts) and the PostgreSQL service container\'s cgroup, each by the change of usage_usec in its cpu.stat over the interval divided by the number of logical processors; that counts every process that ran in it, including those that began or ended inside the interval. Counted as outside load: everything else, including the runner agent, dockerd, containerd and its shims, the sampler itself, and irq and softirq time. A run\'s mean is the mean of the 1 s samples whose interval overlaps the run, in UTC, each sample floored at 0 first (the raw signed means are shown beside it and in nfr033-outside.csv). A run over 15 % voids the attempt; a run with no sample voids it; a run whose raw signed mean is below -2.0 % voids it (over-subtraction, ranked after (C)); steal never does; a time limit is a miss. The listed processes of every sample are in nfr033-excluded.csv.',
    '',
    'A person records any runner loss, cancel or posted incident before the next start (VOID); the job\'s own timeout is a MISS.',
    '',
    '### Self-check probe (no reading without it)',
    '',
    ...limitLines(cpus),
    '',
    `- d1 (outside burner): ${probe.d1.passed ? 'PASSED' : 'NOT PASSED'}: ${probe.d1.text}`,
    `- d2 (burners inside the test cgroup that end mid-interval): ${probe.d2.passed ? 'PASSED' : 'NOT PASSED'}: ${probe.d2.text}`,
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
      `- (B) whole-machine mean over the 60 s before the start, counted from ${verdict.beforeFrom ?? 'n/a'} (the previous test tree had fully exited): ${show(verdict.beforeMeanPercent)} % (${String(verdict.beforeSamples)} samples), ceiling ${String(CEILING_PERCENT)} %`,
      `- Samples stamped after the last run's end: ${String(verdict.samplesAfterLastRun)} (at least ${String(SAMPLES_AFTER_LAST_RUN)} are needed)`,
      `- p95 (nearest rank): ${show(verdict.p95Ms, 0)} ms, median: ${show(verdict.medianMs, 1)} ms, max: ${show(verdict.maxMs, 0)} ms, limit ${String(verdict.limitMs)} ms`,
      `- Test command exit code: ${verdict.testExit}`,
      '',
      '| Run | Start (UTC) | End (UTC) | Duration ms | Samples | Outside mean % (floored) | Outside mean % (raw signed) | of which irq + softirq % | Steal mean % | Test cgroup (points) | PostgreSQL cgroup (points) | Longest span s |',
      '|---|---|---|---|---|---|---|---|---|---|---|---|',
      ...verdict.runs.map((run) => `| ${String(run.run)} | ${run.start} | ${run.end} | ${String(run.ms)} | ${String(run.samples)} | ${show(run.outsidePercent)}${run.outsidePercent !== null && run.outsidePercent > CEILING_PERCENT ? ' (over)' : ''} | ${show(run.outsideRawPercent)}${run.outsideRawPercent !== null && run.outsideRawPercent < RAW_MEAN_MIN_PERCENT ? ' (under)' : ''} | ${show(run.interruptPercent)} | ${show(run.stealPercent, 2)} | ${show(run.testTreePoints)} | ${show(run.postgresPoints)} | ${show(run.longestSpanSeconds, 3)} |`),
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
const commands = { sample: sampleCommand, gate: gateCommand, settle: settleCommand, quiesce: quiesceCommand, probe: probeCommand, 'probe-judge': probeJudgeCommand, 'probe-passed': probePassedCommand, limits: limitsCommand, judge: judgeCommand, conclude: concludeCommand };
if (commands[command] === undefined) {
  process.stderr.write('Use: nfr033-load.mjs sample|gate|settle|quiesce|probe|probe-judge|probe-passed|limits|judge|conclude --out <folder>\n');
  process.exitCode = 2;
} else {
  await commands[command](rest);
}
