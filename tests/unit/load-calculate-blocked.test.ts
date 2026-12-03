import { afterEach, describe, expect, it, vi } from 'vitest';

import { blockedNodesOf, describeBlockedNodes, UnexpectedReply, type Reply, type Session } from '../perf/load/client';
import { pressCalculate, type PartRef } from '../perf/load/seed-estimates';

/**
 * DEF-165 (AQP-531): when the load run's Calculate is refused with 422 `CALCULATE_BLOCKED`, the failure line names the blocking nodes and fields so the cause can be read from the job log, which is public (NFR-002).
 * It names IDs, Sl. Nos and kinds only. The answer's own body also carries each part's name and each field's label, and those are never read. Whether the run passes or fails is unchanged: a status other than 200 still throws.
 */

const BASE = 'http://portal.example.test:3000';
const ESTIMATE = '11111111-1111-4111-8111-111111111111';
const NODE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NODE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const NODE_C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const FIELD_1 = '10000000-0000-4000-8000-000000000001';
const FIELD_2 = '20000000-0000-4000-8000-000000000002';

function session(): Session {
  return { baseUrl: BASE, label: 'engineer', cookies: new Map([['next-auth.session-token', 'abc']]) };
}

function reply(status: number, body: unknown): Reply {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return { status, ms: 1, bytes: text.length, body: text, startedAt: 0 };
}

const BLOCKED_BODY = {
  code: 'CALCULATE_BLOCKED',
  title: 'Some parts are not complete',
  parts: [
    { nodeId: NODE_A, slNo: '1', name: 'Invented secret-name-1', fields: [{ fieldId: FIELD_1, label: 'Invented secret-label-1' }, { fieldId: FIELD_2, label: 'Invented secret-label-2' }] },
    { nodeId: NODE_B, slNo: '1.1', name: null, fields: [{ fieldId: FIELD_1, label: 'Invented secret-label-1' }] },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DEF-165: the blocking nodes of a refused Calculate are read as IDs only', () => {
  it('takes the node ID, the Sl. No and the field IDs of each part, and leaves out the name and the labels', () => {
    const nodes = blockedNodesOf(reply(422, BLOCKED_BODY));
    expect(nodes).toEqual([
      { nodeId: NODE_A, slNo: '1', fieldIds: [FIELD_1, FIELD_2] },
      { nodeId: NODE_B, slNo: '1.1', fieldIds: [FIELD_1] },
    ]);
    expect(JSON.stringify(nodes)).not.toContain('secret');
  });

  it('is undefined for a body that is not JSON, has no parts, or names something that is not an ID (nothing is printed that is not known to be one)', () => {
    expect(blockedNodesOf(reply(422, '<html>'))).toBeUndefined();
    expect(blockedNodesOf(reply(422, { code: 'CALCULATE_BLOCKED' }))).toBeUndefined();
    expect(blockedNodesOf(reply(422, { parts: [{ nodeId: 'secret-value-123', slNo: '1', fields: [] }] }))).toBeUndefined();
    expect(blockedNodesOf(reply(422, { parts: [{ nodeId: NODE_A, slNo: 'a value with spaces', fields: [] }] }))).toBeUndefined();
    expect(blockedNodesOf(reply(422, { parts: [{ nodeId: NODE_A, slNo: '1', fields: [{ fieldId: 'secret-value-123' }] }] }))).toBeUndefined();
  });
});

describe('DEF-165: the summary line', () => {
  it('counts the nodes by kind and the blocked fields, then lists the nodes with their kind and fields', () => {
    const line = describeBlockedNodes(blockedNodesOf(reply(422, BLOCKED_BODY)) ?? [], new Map([[NODE_A, 'MAIN_ASSEMBLY'], [NODE_B, 'PART']]));
    expect(line).toContain('2 nodes blocked');
    expect(line).toContain('by kind: MAIN_ASSEMBLY 1, PART 1');
    expect(line).toContain(`by field: ${FIELD_1} x2, ${FIELD_2} x1`);
    expect(line).toContain(`slNo 1 (MAIN_ASSEMBLY) ${NODE_A}: ${FIELD_1}, ${FIELD_2}`);
    expect(line).toContain(`slNo 1.1 (PART) ${NODE_B}: ${FIELD_1}`);
    expect(line).not.toContain('secret');
  });

  it('says "unknown" for a node whose kind the run does not know', () => {
    expect(describeBlockedNodes([{ nodeId: NODE_A, slNo: '1', fieldIds: [FIELD_1] }])).toContain('by kind: unknown 1');
  });

  it('lists the first 10 nodes and the 6 first fields of a node, and says how many were left out', () => {
    const many = Array.from({ length: 25 }, (_, n) => ({ nodeId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, slNo: String(n + 1), fieldIds: [FIELD_1, FIELD_2, NODE_A, NODE_B, NODE_C, FIELD_1, FIELD_2, NODE_A] }));
    const line = describeBlockedNodes(many);
    expect(line).toContain('25 nodes blocked');
    expect(line).toContain('and 15 more nodes');
    expect(line).toContain('and 2 more fields');
    expect(line.split('\n').filter((row) => row.startsWith('  slNo '))).toHaveLength(10);
  });

  it('names one node in the singular', () => {
    expect(describeBlockedNodes([{ nodeId: NODE_A, slNo: '1', fieldIds: [] }])).toContain('1 node blocked');
  });
});

describe('DEF-165: pressing Calculate', () => {
  const parts: ReadonlyArray<PartRef> = [
    { id: NODE_A, revision: 1, kind: 'MAIN_ASSEMBLY' },
    { id: NODE_B, revision: 1, kind: 'PART' },
  ];

  function stub(status: number, body: unknown): Array<{ url: string; method: string }> {
    const seen: Array<{ url: string; method: string }> = [];
    vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
      seen.push({ url, method: String(init.method) });
      return Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
    });
    return seen;
  }

  it('posts to the estimate\'s calculate address and returns on 200', async () => {
    const seen = stub(200, {});
    await expect(pressCalculate(session(), ESTIMATE, parts)).resolves.toBeUndefined();
    expect(seen).toEqual([{ url: `${BASE}/api/v1/estimates/${ESTIMATE}/calculate`, method: 'POST' }]);
  });

  it('still fails on 422 CALCULATE_BLOCKED, with the same first words as before and then the blocking nodes and fields by ID', async () => {
    stub(422, BLOCKED_BODY);
    const failure = await pressCalculate(session(), ESTIMATE, parts).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(UnexpectedReply);
    const message = (failure as Error).message;
    expect(message.startsWith('pressing Calculate answered HTTP 422 (CALCULATE_BLOCKED), expected 200')).toBe(true);
    expect(message).toContain('2 nodes blocked');
    expect(message).toContain(`slNo 1 (MAIN_ASSEMBLY) ${NODE_A}: ${FIELD_1}, ${FIELD_2}`);
    expect(message).toContain(`slNo 1.1 (PART) ${NODE_B}: ${FIELD_1}`);
    expect(message).not.toContain('secret');
  });

  it('adds nothing for a 422 with another code, or a 422 whose body is not the blocking shape', async () => {
    stub(422, { code: 'VALIDATION_FAILED', parts: BLOCKED_BODY.parts });
    const other = await pressCalculate(session(), ESTIMATE, parts).catch((error: unknown) => error);
    expect((other as Error).message).toBe('pressing Calculate answered HTTP 422 (VALIDATION_FAILED), expected 200');
    stub(422, { code: 'CALCULATE_BLOCKED', parts: 'secret-value-123' });
    const odd = await pressCalculate(session(), ESTIMATE, parts).catch((error: unknown) => error);
    expect((odd as Error).message).toBe('pressing Calculate answered HTTP 422 (CALCULATE_BLOCKED), expected 200');
  });

  it('fails on any other status as it did, with no body in the message', async () => {
    stub(500, '{"detail":"secret-value-123"}');
    const failure = await pressCalculate(session(), ESTIMATE, parts).catch((error: unknown) => error);
    expect((failure as Error).message).toBe('pressing Calculate answered HTTP 500, expected 200');
  });
});
