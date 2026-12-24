import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * AQP-683 (DL-962 answer notes 4 and 5, test strategy 8.3 and 8.3.1): the manually started NFR-033 speed check cannot run in a unit test, so
 * these read its text, as `nightly-workflow.test.ts` does for the nightly workflow. A regression in its trigger, its permissions, its time
 * limit, its pinned actions or the way the `ref` input reaches the shell would otherwise be found only on a runner, in a public log.
 * Only the points the story names are checked here (AC-1, AC-2, AC-8 and AC-10); the measurement itself is the job's work.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (relative: string): string => readFileSync(`${ROOT}${relative}`, 'utf8').replaceAll('\r\n', '\n');
const WORKFLOW_PATH = '.github/workflows/nfr033-perf.yml';
const WORKFLOW = read(WORKFLOW_PATH);
const LINES = WORKFLOW.split('\n');
const CODE = LINES.filter((line) => !line.trimStart().startsWith('#')).join('\n');

/** The text of the `run:` scripts, one entry for each. */
function runBlocks(): string[] {
  const blocks: string[] = [];
  LINES.forEach((line, index) => {
    const match = /^(\s*)(?:- )?run:\s*(.*)$/.exec(line);
    if (match === null) return;
    const indent = (match[1] ?? '').length;
    const block = [match[2] ?? ''];
    for (const next of LINES.slice(index + 1)) {
      if (next.trim() !== '' && next.length - next.trimStart().length <= indent) break;
      block.push(next);
    }
    blocks.push(block.join('\n'));
  });
  return blocks;
}

/** The `on:` block: from the key to the next top-level key. */
function onBlock(): string {
  const start = LINES.findIndex((line) => line === 'on:');
  if (start === -1) throw new Error('No top-level `on:` block');
  const rest = LINES.slice(start + 1);
  const end = rest.findIndex((line) => /^\S/.test(line));
  return [LINES[start] ?? '', ...(end === -1 ? rest : rest.slice(0, end))].join('\n');
}

describe('AQP-683 AC-1: started by hand only', () => {
  it('has workflow_dispatch as its one trigger, with the ref and the dry-run inputs', () => {
    const on = onBlock();
    expect(on.split('\n').filter((line) => /^ {2}\S/.test(line))).toEqual(['  workflow_dispatch:']);
    expect(on).toMatch(/^ {4}inputs:\n(?: {6,}.*\n| *\n)*? {6}ref:\n(?: {8}.*\n)*? {8}required: true\n/m);
    expect(on).toMatch(/^ {6}dry_run:\n(?: {8}.*\n)*? {8}type: boolean\n(?: {8}.*\n)*? {8}default: false\n/m);
  });

  it('never runs on push, a pull request, a schedule or another workflow, and is not a required check', () => {
    for (const trigger of ['push', 'pull_request', 'pull_request_target', 'schedule', 'workflow_run', 'workflow_call', 'repository_dispatch']) {
      expect(CODE, trigger).not.toMatch(new RegExp(`^\\s*${trigger}:`, 'm'));
    }
    expect(CODE).not.toContain('pull_request_target');
  });
});

describe('AQP-683 AC-2: least privilege, no secret, a throwaway database', () => {
  it('has contents: read at the top and nothing else, and no job asks for more', () => {
    expect(WORKFLOW).toMatch(/^permissions:\n {2}contents: read\n(?! {2,}\S)/m);
    expect(LINES.filter((line) => /^\s*permissions:/.test(line))).toHaveLength(1);
    expect(CODE).not.toMatch(/:\s*write\b/);
  });

  it('uses no repository secret or variable', () => {
    expect(CODE).not.toMatch(/\$\{\{\s*secrets\./);
    expect(CODE).not.toMatch(/\$\{\{\s*vars\./);
  });

  it('keeps no credential in the checked-out repository', () => {
    const checkouts = LINES.filter((line) => /uses: actions\/checkout@/.test(line));
    expect(checkouts.length).toBeGreaterThan(0);
    expect(CODE.match(/persist-credentials: false/g) ?? []).toHaveLength(checkouts.length);
  });

  it('uses the same throwaway PostgreSQL service as nightly.yml, with passwords made and masked in the job', () => {
    const image = (text: string): string[] => [...text.matchAll(/^\s+image: (postgres:\d+@sha256:[0-9a-f]{64})$/gm)].map((match) => match[1] ?? '');
    const nightly = image(read('.github/workflows/nightly.yml'));
    expect(nightly.length).toBeGreaterThan(0);
    expect(image(WORKFLOW)).toEqual([nightly[0]]);
    const roles = runBlocks().find((block) => block.includes('01-create-roles.sh')) ?? '';
    expect(roles).toMatch(/openssl rand[\s\S]*::add-mask::/);
    expect(roles).toContain('prisma migrate deploy');
  });
});

describe('AQP-683 AC-8: a time limit is set before the first run', () => {
  it('has a job time limit with room for 20 runs of each verdict at the 15 s bound, plus set-up', () => {
    const limits = [...WORKFLOW.matchAll(/^ {4}timeout-minutes: (\d+)$/gm)].map((match) => Number(match[1]));
    expect(limits).toHaveLength(1);
    const twentyRunsOfBothAtTheBound = (2 * 20 * 15) / 60;
    expect(limits[0]).toBeGreaterThanOrEqual(twentyRunsOfBothAtTheBound + 15);
    expect(limits[0]).toBeLessThanOrEqual(120);
  });

  it('does not cancel an earlier run when a new one is started, and sets no run-time limit of its own on the verdict step', () => {
    expect(CODE).not.toContain('cancel-in-progress');
    const verdictStep = LINES.findIndex((line) => line.includes('Run the two verdicts'));
    expect(verdictStep).toBeGreaterThan(-1);
    const next = LINES.slice(verdictStep + 1).findIndex((line) => /^\s*- name:/.test(line));
    expect(LINES.slice(verdictStep, next === -1 ? undefined : verdictStep + 1 + next).join('\n')).not.toMatch(/timeout-minutes:/);
  });
});

describe('AQP-683 AC-10: pinned actions, and the ref input never inside a script', () => {
  it('pins every action to a full commit SHA', () => {
    const uses = LINES.filter((line) => /^\s*(?:- )?uses:/.test(line));
    expect(uses.length).toBeGreaterThan(0);
    for (const line of uses) expect(line).toMatch(/@[0-9a-f]{40}\b/);
  });

  it('has no GitHub expression expanded into a run script', () => {
    expect(runBlocks().filter((block) => block.includes('${{'))).toEqual([]);
    expect(runBlocks().filter((block) => /inputs\.|github\.event\.inputs/.test(block))).toEqual([]);
  });

  it('hands both inputs to the shell through env variables only', () => {
    expect(CODE).toMatch(/^\s+INPUT_REF: \$\{\{ inputs\.ref \}\}$/m);
    expect(CODE).toMatch(/^\s+INPUT_DRY_RUN: \$\{\{ inputs\.dry_run \}\}$/m);
    expect(CODE).toMatch(/^\s+INPUT_RECORD_HEAD: \$\{\{ inputs\.record_head \}\}$/m);
    const outsideEnv = LINES.filter((line) => /inputs\./.test(line) && !line.trimStart().startsWith('#') && !/^\s+INPUT_(REF|RECORD_HEAD|DRY_RUN): /.test(line));
    // The one other place the ref may appear is the `ref:` of the check-out step: it is a git ref for the action, not shell text.
    expect(outsideEnv.every((line) => /^\s+ref: \$\{\{ inputs\.ref \}\}$/.test(line))).toBe(true);
  });
});

describe('AQP-683 AC-3: what the job runs', () => {
  it('runs the two verdict files, one after the other, with the perf configuration', () => {
    const text = runBlocks().join('\n');
    expect(text).toContain('vitest.perf.config.ts');
    expect(text).toContain('tests/perf/checkpoint-revert-volume.test.ts');
    expect(text).toContain('tests/perf/checkpoint-revert-preview-500x50.test.ts');
    expect([...new Set(text.match(/tests\/perf\/[\w.-]+\.test\.ts/g))].sort()).toEqual(['tests/perf/checkpoint-revert-preview-500x50.test.ts', 'tests/perf/checkpoint-revert-volume.test.ts']);
  });

  it('keeps its helper next to the workflow, and the helper exists', () => {
    expect(CODE).toContain('.github/scripts/nfr033-load.mjs');
    expect(existsSync(`${ROOT}.github/scripts/nfr033-load.mjs`)).toBe(true);
  });
});

describe('AQP-683 AC-11: no switch turns voiding on (C) into "report only"', () => {
  const HELPER = read('.github/scripts/nfr033-load.mjs');

  it('has exactly two inputs, the ref and the dry run, and neither is passed to the helper', () => {
    const names = [...onBlock().matchAll(/^ {6}(\w+):$/gm)].map((match) => match[1]);
    expect(names).toEqual(['ref', 'record_head', 'dry_run']);
    expect(runBlocks().filter((block) => block.includes('NFR033_TOOL') && /INPUT_|inputs/.test(block))).toEqual([]);
  });

  it('sets no environment variable that the helper reads, and the helper reads none', () => {
    expect(HELPER).not.toMatch(/process\.env|import\.meta\.env/);
    const commands = runBlocks().filter((block) => block.includes('NFR033_TOOL'));
    expect(commands.length).toBeGreaterThan(0);
    for (const block of commands) expect(block).not.toMatch(/(?:^|\s)[A-Z][A-Z0-9_]*=\S+\s+node\b/m);
  });

  it('fixes the void in the helper: no constant, option or flag can make an outside mean over the ceiling a report only', () => {
    expect(HELPER).not.toMatch(/REPORT_ONLY|VOIDS_ATTEMPT|--report-only|--no-void|--ceiling|--allow/i);
    // The verdict word for a run over the ceiling is set in one place, unconditionally.
    expect(HELPER).toMatch(/else if \(overCeiling\.length > 0\) \{\n\s+word = 'VOID';/);
  });
});

describe('AQP-683 review: no cache, only branches of this repository, an exact head or tree for "of record"', () => {
  it('uses no cache of any kind: no setup-node cache, no cache key, no cache action', () => {
    expect(CODE).not.toMatch(/^\s*cache(?:-dependency-path)?:/m);
    expect(CODE).not.toMatch(/actions\/cache(?:\/\w+)?@/);
    expect(CODE).not.toMatch(/\bcache-(?:key|to|from)\b|restore-keys/);
  });

  it('refuses pull request refs and every ref that is not a branch name or a full commit, before anything is checked out', () => {
    const declare = runBlocks().find((block) => block.includes('INPUT_REF')) ?? '';
    expect(declare).toContain('=~ ^(refs/|pull/)');
    expect(declare.indexOf('^(refs/|pull/)')).toBeLessThan(declare.indexOf('A-Za-z0-9'));
    const firstCheckout = LINES.findIndex((line) => /uses: actions\/checkout@/.test(line));
    expect(LINES.findIndex((line) => line.includes('^(refs/|pull/)'))).toBeLessThan(firstCheckout);
  });

  it('checks out the whole history and stops with a set-up error unless the head is the tip of, or reachable from, an origin branch', () => {
    expect(CODE).toMatch(/path: repo\n(?:\s+#.*\n)*\s+fetch-depth: 0\n/);
    const naming = runBlocks().find((block) => block.includes('git branch -r --contains')) ?? '';
    expect(naming).toContain("fetch --no-tags origin '+refs/heads/*:refs/remotes/origin/*'");
    expect(naming).toMatch(/branches="\$\(git branch -r --contains "\$\{head\}"/);
    expect(naming).toMatch(/if \[\[ -z "\$\{branches\}" \]\]; then\n\s+echo "::error::Set-up error[^\n]*\n\s+exit 1/);
    // The reachability check comes before the class is decided.
    expect(naming.indexOf('git branch -r --contains')).toBeLessThan(naming.indexOf('class="OF RECORD'));
  });

  it('calls a head of record only for the named head or an identical tree, with no diff of selected folders', () => {
    expect(CODE).not.toMatch(/git diff/);
    expect(CODE).not.toMatch(/--\s+src\b|prisma tests\/perf/);
    const naming = runBlocks().find((block) => block.includes('git branch -r --contains')) ?? '';
    expect(naming).toContain('[[ "${head}" == "${INPUT_RECORD_HEAD}" ]]');
    expect(naming).toContain('[[ "${head_tree}" == "${record_tree}" ]]');
    expect(naming).toContain('git rev-parse "${head}^{tree}"');
    expect(naming).toContain('git rev-parse "${INPUT_RECORD_HEAD}^{tree}"');
    expect(naming).toContain('class="ANOTHER HEAD (not of record)"');
    // A dry run is refused on an of-record head and nowhere else.
    expect(naming).toMatch(/if \[\[ "\$\{of_record\}" == "yes" && "\$\{INPUT_DRY_RUN\}" == "true" \]\]; then\n\s+echo "::error::[^\n]*\n\s+exit 1/);
  });
});

describe('AQP-683 note 7: the record head is an input, and the verdict result is read from the JSON result of vitest', () => {
  it('has a required record_head input, validated as 40 hex digits and passed to the shell only as an env variable', () => {
    expect(onBlock()).toMatch(/^ {6}record_head:\n(?: {8}.*\n)*? {8}required: true\n(?: {8}.*\n)*? {8}type: string\n/m);
    const declare = runBlocks().find((block) => block.includes('INPUT_REF')) ?? '';
    expect(declare).toContain('"${INPUT_RECORD_HEAD}" =~ ^[0-9a-f]{40}$');
  });

  it('has no fixed 40-digit commit anywhere but in the pins of the actions, and no RECORD_HEAD constant', () => {
    expect(CODE).not.toMatch(/\bRECORD_HEAD:/);
    const fixed = CODE.split('\n').filter((line) => /\b[0-9a-f]{40}\b/.test(line) && !/^\s*(?:- )?uses: /.test(line));
    expect(fixed).toEqual([]);
    expect(CODE).not.toMatch(/\$\{RECORD_HEAD\}/);
  });

  it('prints both commits and both trees, and writes them for the record', () => {
    const naming = runBlocks().find((block) => block.includes('git branch -r --contains')) ?? '';
    for (const key of ['head_commit=', 'head_tree=', 'record_head_commit=', 'record_head_tree=']) expect(naming).toContain(key);
    expect(naming).toContain('Head under test: commit');
    expect(naming).toContain('Record head: commit');
  });

  it('decides a verdict file from numbers and the JSON result, with no matching of free log text such as a time-limit wording', () => {
    const helper = read('.github/scripts/nfr033-load.mjs');
    expect(helper).not.toMatch(/TIME_LIMIT|log\.text|timed out|57014|statement timeout/i);
    expect(helper).toContain("testResults.flatMap((file) => file.assertionResults)");
  });

  it('runs each verdict file with the default and the JSON reporter, so the judge reads the per-test result of vitest itself', () => {
    const verdicts = runBlocks().find((block) => block.includes('run_verdict()')) ?? '';
    expect(verdicts).toContain('--reporter=default --reporter=json --outputFile.json="${NFR033_OUT}/nfr033-${key}.json"');
  });
});

describe('AQP-683 (A): the service image is proved by its digest, not by the tag that docker ps shows', () => {
  const containers = (): string => runBlocks().find((block) => block.includes('nfr033-containers.txt')) ?? '';

  it('no longer asks docker ps for a digest, which it prints without (the first dispatch stopped there)', () => {
    expect(CODE).not.toContain("docker ps --format '{{.Image}}' | grep -q '^postgres:17@sha256:'");
    expect(CODE).not.toMatch(/docker ps[^\n]*\| grep -q '\^postgres:/);
  });

  it('keeps exactly one running container, then reads the image ID of that container and its RepoDigests', () => {
    const block = containers();
    expect(block).toContain('"$(docker ps -q | wc -l)" != "1"');
    expect(block).toContain("docker inspect --format '{{.Image}}'");
    expect(block).toContain("docker image inspect --format '{{join .RepoDigests \" \"}}'");
    expect(block).toContain('postgres@sha256:${POSTGRES_IMAGE_DIGEST}');
    expect(block).toMatch(/\[\[ "\$\{repo_digests\}" == \*"postgres@sha256:\$\{POSTGRES_IMAGE_DIGEST\}"\* \]\]/);
    // The full container ID, from .Id, is still what the sampler gets.
    expect(block).toContain("docker inspect --format '{{.Id}}'");
  });

  it('prints the RepoDigests line into the container list and the environment record', () => {
    const block = containers();
    expect(block).toMatch(/echo "image_repo_digests=\$\{repo_digests\}" >> "\$\{NFR033_OUT\}\/nfr033-containers\.txt"/);
    expect(block).toContain('service_image_repo_digests=${repo_digests}');
  });

  it('has the one digest in the service image and in POSTGRES_IMAGE_DIGEST, and they are equal (services.*.image cannot read env)', () => {
    const service = [...WORKFLOW.matchAll(/^\s+image: postgres:17@sha256:([0-9a-f]{64})$/gm)].map((match) => match[1]);
    const env = [...WORKFLOW.matchAll(/^ {2}POSTGRES_IMAGE_DIGEST: ([0-9a-f]{64})$/gm)].map((match) => match[1]);
    expect(service).toHaveLength(1);
    expect(env).toHaveLength(1);
    expect(env[0]).toBe(service[0]);
  });
});
