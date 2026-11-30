import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { subtreeFingerprint } from '@/lib/estimate/subtree-fingerprint';
import { descendantIds } from '@/lib/estimate/tree';
import { partsTreeSchema } from '@/server/views/schemas';

import { MAX_PARTS_PER_ESTIMATE } from '@/server/services/estimate-service';

import { defined } from '../support/defined';
import { seedFieldAt } from '../support/seed-config';
import { harness, holdSessionClock, releaseSessionClock } from '../support/session-harness';

/**
 * STORY-05.02 T5 (AC-1 to AC-8), through the real `withRoute`, the real session and the real estimate service over in-memory storage: what each body, query and
 * path must look like, what each refusal answers (404 the same for an estimate or a part that is not the Engineer's and one that does not exist, 409 with the tree,
 * 422 under `parentId`), and that every answer is one strict shape, with the same seven facts per part for every role (the kind holds no figure) and no figure. Who may call is `tests/security`.
 * Every name and ID is invented.
 */

vi.mock('next-auth', async () => ({ getServerSession: (await import('../support/session-harness')).harness.getServerSession }));
vi.mock('next/headers', async () => ({ headers: (await import('../support/session-harness')).harness.headers }));
vi.mock('next/navigation', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return { redirect: shared.redirect, forbidden: shared.forbidden, notFound: shared.notFound };
});
vi.mock('next/server', () => ({ connection: () => Promise.resolve() }));
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), cache: <T>(fn: T): T => fn }));
vi.mock('@/server/composition', async () => {
  const { harness: shared } = await import('../support/session-harness');
  return { getAuthOptions: () => ({}), getUserRepository: () => shared.users, getEstimateService: () => shared.estimateService };
});

const ORIGIN = 'https://portal.example.test';
const UNKNOWN_ID = '00000000-0000-4000-8000-00000000dead';
const { GET: getTree } = await import('@/app/api/v1/estimates/[id]/tree/route');
const { POST: moveTree } = await import('@/app/api/v1/estimates/[id]/tree/move/route');
const { POST: addNode } = await import('@/app/api/v1/estimates/[id]/nodes/route');
const { GET: getNode, PUT: putNode, DELETE: deleteNode } = await import('@/app/api/v1/estimates/[id]/nodes/[nodeId]/route');

const record = z.record(z.string(), z.unknown());
const treeBody = z.strictObject({ nodes: z.array(record) });
const SEVEN_KEYS = ['completeness', 'id', 'label', 'nodeKind', 'parentId', 'revision', 'slNo'];

const estimate = () => defined(harness.estimateWorld.estimates[0]);
const owned = (): string => estimate().id;
/** The one part the recipe makes: the estimate's own ID, first at the top, revision 1. */
const canary = (): string => owned();

function request(method: string, path: string, body?: unknown): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: { origin: ORIGIN, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const forEstimate = (id: string) => ({ params: Promise.resolve({ id }) });
const forNode = (id: string, nodeId: string) => ({ params: Promise.resolve({ id, nodeId }) });
const base = (id = owned()): string => `/api/v1/estimates/${id}`;

async function add(body: unknown, id = owned()): Promise<Response> {
  return addNode(request('POST', `${base(id)}/nodes`, body), forEstimate(id));
}

/** Adds a part by the route, and returns its ID and the tree. */
async function added(body: unknown): Promise<{ readonly nodeId: string; readonly nodes: ReadonlyArray<Record<string, unknown>> }> {
  const response = await add(body);
  expect(response.status).toBe(201);
  return z.strictObject({ nodeId: z.string(), nodes: z.array(record) }).parse(await response.json());
}

/** The fingerprint the screen sends for this part: the part and every sub-part with their revisions, as stored now (what its dialog showed). */
function seen(id: string): string {
  const ids = new Set([id, ...descendantIds(harness.estimateWorld.nodes, id)]);
  return subtreeFingerprint(harness.estimateWorld.nodes.filter((node) => ids.has(node.id)));
}

const slOf = (nodes: ReadonlyArray<Record<string, unknown>>, id: string): unknown => nodes.find((node) => node['id'] === id)?.['slNo'];

beforeAll(holdSessionClock);
afterAll(releaseSessionClock);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ORIGIN);
  harness.signInAs('ENGINEER');
});

/** Puts the harness estimate and its one part back as the recipe made them, whatever a test did. */
afterEach(() => {
  const held = estimate();
  held.status = 'DRAFT';
  held.inputsRevision = 0;
  held.engineerId = harness.idOf.ENGINEER;
  harness.estimateWorld.nodes.splice(0, harness.estimateWorld.nodes.length, { id: held.id, estimateId: held.id, parentId: null, sortIndex: 0, nodeKind: 'MAIN_ASSEMBLY', revision: 1, inputs: {} });
});

describe('AC-1: the Engineer adds a part to their own tree', () => {
  it('"New item" answers 201 with the new part and the tree: the part is last at the top, with empty inputs', async () => {
    const answer = await added({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' });
    expect(answer.nodes.map((node) => node['slNo'])).toEqual(['1', '2']);
    expect(slOf(answer.nodes, answer.nodeId)).toBe('2');
    expect(harness.estimateWorld.nodes.find((node) => node.id === answer.nodeId)?.inputs).toEqual({});
  });

  it('AQP-403 AC-3: a row of a kind the parent allows names its parent and goes last, numbered from the tree', async () => {
    const sub = await added({ parentId: canary(), nodeKind: 'SUB_ASSEMBLY' });
    expect(slOf(sub.nodes, sub.nodeId)).toBe('1.1');
    const last = await added({ parentId: canary(), nodeKind: 'PART' });
    expect(slOf(last.nodes, last.nodeId)).toBe('1.2');
    expect(last.nodes.find((node) => node['id'] === last.nodeId)).toMatchObject({ nodeKind: 'PART', parentId: canary() });
  });

  it('AQP-403 AC-3: a kind the parent does not allow is 422 NODE_KIND_NOT_ALLOWED under nodeKind, in words a person can read, and nothing is added', async () => {
    const revision = estimate().inputsRevision;
    const refused = await add({ parentId: canary(), nodeKind: 'MAIN_ASSEMBLY' });
    expect(refused.status).toBe(422);
    expect(record.parse(await refused.json())).toMatchObject({ code: 'NODE_KIND_NOT_ALLOWED', errors: [{ field: 'nodeKind', message: 'A Main Assembly cannot be added under a Main Assembly.' }] });
    expect(harness.estimateWorld.nodes).toHaveLength(1);
    expect(estimate().inputsRevision).toBe(revision);
  });

  it.each([
    ['a kind that is not offered', { parentId: null, nodeKind: 'COUSIN' }],
    ['Sub-part, which is never a stored kind', { parentId: canary(), nodeKind: 'SUB_PART' }],
    ['no kind and no parent', {}],
    ['a parent but no kind', { parentId: canary() }],
    ['a kind but no parent (null is the top level)', { nodeKind: 'MAIN_ASSEMBLY' }],
    ['the old union of item, sub-part and beside', { kind: 'item' }],
    ['a key the route does not offer', { parentId: null, nodeKind: 'MAIN_ASSEMBLY', inputs: { typed: '1' } }],
    ['a parent ID that is too long', { parentId: 'x'.repeat(101), nodeKind: 'PART' }],
  ])('%s is 422 and nothing is added', async (_name, body) => {
    expect((await add(body)).status).toBe(422);
    expect(harness.estimateWorld.nodes).toHaveLength(1);
    expect(estimate().inputsRevision).toBe(0);
  });

  it('SQR-02: an estimate at the most parts it can hold answers 422 TREE_FULL with plain words, and the part is not added', async () => {
    const held = harness.estimateWorld.nodes;
    const start = held.length;
    for (let place = start; place < MAX_PARTS_PER_ESTIMATE; place += 1) {
      held.push({ id: `00000000-0000-4000-8000-${String(place).padStart(12, '0')}`, estimateId: owned(), parentId: null, sortIndex: place, revision: 1, inputs: {} });
    }
    const refused = await add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' });
    expect(refused.status).toBe(422);
    expect(record.parse(await refused.json())).toMatchObject({ code: 'TREE_FULL', title: 'This estimate already has 2,000 parts, the most it can hold. Delete a part before adding another.' });
    expect(held).toHaveLength(MAX_PARTS_PER_ESTIMATE);
    expect(estimate().inputsRevision).toBe(0);
  });

  it('a body that is not JSON is 400', async () => {
    const notJson = new Request(`${ORIGIN}${base()}/nodes`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: '{' });
    expect((await addNode(notJson, forEstimate(owned()))).status).toBe(400);
  });
});

describe('AC-2 and AC-4: moves', () => {
  it('PUT and POST /tree/move move the same way: 1.2 up is 1.1, and the answer is the tree', async () => {
    const second = await added({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' });
    const moved = await putNode(request('PUT', `${base()}/nodes/${second.nodeId}`, { revision: 1, parentId: null, index: 0 }), forNode(owned(), second.nodeId));
    expect(moved.status).toBe(200);
    expect(slOf(treeBody.parse(await moved.json()).nodes, second.nodeId)).toBe('1');
    const back = await moveTree(request('POST', `${base()}/tree/move`, { nodeId: second.nodeId, revision: 2, parentId: null, index: 1 }), forEstimate(owned()));
    expect(back.status).toBe(200);
    expect(slOf(treeBody.parse(await back.json()).nodes, second.nodeId)).toBe('2');
  });

  it('AQP-403 AC-5: a move to a parent other than its own (itself, its own sub-part, the top level) is 422 MOVE_ACROSS_PARENTS under parentId, in words a person can read, and changes nothing', async () => {
    const sub = await added({ parentId: canary(), nodeKind: 'SUB_ASSEMBLY' });
    const revision = estimate().inputsRevision;
    for (const [nodeId, parentId] of [[canary(), canary()], [canary(), sub.nodeId], [sub.nodeId, null]] as const) {
      const refused = await moveTree(request('POST', `${base()}/tree/move`, { nodeId, revision: 1, parentId, index: 0 }), forEstimate(owned()));
      expect(refused.status).toBe(422);
      const problem = record.parse(await refused.json());
      expect(problem['code']).toBe('MOVE_ACROSS_PARENTS');
      expect(problem['errors']).toEqual([{ field: 'parentId', message: 'A part can only be moved among the parts under the same parent.' }]);
    }
    expect(estimate().inputsRevision).toBe(revision);
  });

  it.each([
    ['a revision that is not a number', { revision: '1', parentId: null, index: 0 }],
    ['a revision of 0', { revision: 0, parentId: null, index: 0 }],
    ['a negative place', { revision: 1, parentId: null, index: -1 }],
    ['a place that is not whole', { revision: 1, parentId: null, index: 0.5 }],
    ['no parent given (null is the top)', { revision: 1, index: 0 }],
    ['a key the route does not offer', { revision: 1, parentId: null, index: 0, inputs: {} }],
  ])('%s is 422 and nothing is moved', async (_name, body) => {
    expect((await putNode(request('PUT', `${base()}/nodes/${canary()}`, body), forNode(owned(), canary()))).status).toBe(422);
    expect(estimate().inputsRevision).toBe(0);
  });
});

describe('AC-3: delete', () => {
  it('needs the revision and the count in the query: with neither, a text, or a count of 0, it is 422 and deletes nothing', async () => {
    for (const query of ['', '?revision=1', '?parts=1', '?revision=1&parts=1', '?revision=x&parts=1&subtree=0000000000000000', '?revision=1&parts=0&subtree=0000000000000000', '?revision=1&parts=1&subtree=XYZ', `?revision=1&parts=1&subtree=${seen(canary())}&extra=1`]) {
      const answer = await deleteNode(request('DELETE', `${base()}/nodes/${canary()}${query}`), forNode(owned(), canary()));
      expect(answer.status, query).toBe(422);
    }
    expect(harness.estimateWorld.nodes).toHaveLength(1);
  });

  it('deletes the part with its sub-parts when the count is right, and answers with the tree that is left', async () => {
    const sub = await added({ parentId: canary(), nodeKind: 'PART' });
    await added({ parentId: sub.nodeId, nodeKind: 'FASTENER' });
    const answer = await deleteNode(request('DELETE', `${base()}/nodes/${canary()}?revision=1&parts=3&subtree=${seen(canary())}`), forNode(owned(), canary()));
    expect(answer.status).toBe(200);
    expect(treeBody.parse(await answer.json()).nodes).toEqual([]);
    expect(harness.estimateWorld.nodes).toHaveLength(0);
  });

  it('a count that is no longer right is 409 TREE_CHANGED with the tree in the body, in the same seven facts per part, and deletes nothing (AC-6)', async () => {
    await added({ parentId: canary(), nodeKind: 'PART' });
    const answer = await deleteNode(request('DELETE', `${base()}/nodes/${canary()}?revision=1&parts=1&subtree=${seen(canary())}`), forNode(owned(), canary()));
    expect(answer.status).toBe(409);
    const problem = record.parse(await answer.json());
    expect(problem).toMatchObject({ code: 'TREE_CHANGED', status: 409 });
    const tree = z.array(record).parse(problem['tree']);
    expect(tree.map((part) => part['slNo'])).toEqual(['1', '1.1']);
    for (const part of tree) expect(Object.keys(part).sort()).toEqual(SEVEN_KEYS);
    expect(harness.estimateWorld.nodes).toHaveLength(2);
  });

  it('a part that is not in the estimate is 404', async () => {
    const answer = await deleteNode(request('DELETE', `${base()}/nodes/${UNKNOWN_ID}?revision=1&parts=1&subtree=${seen(canary())}`), forNode(owned(), UNKNOWN_ID));
    expect(answer.status).toBe(404);
  });
});

describe('AC-6: two edits with a stale revision', () => {
  it('the second move gets 409 with the fresh tree in the body, and the first stands', async () => {
    const second = await added({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' });
    const first = await moveTree(request('POST', `${base()}/tree/move`, { nodeId: second.nodeId, revision: 1, parentId: null, index: 0 }), forEstimate(owned()));
    expect(first.status).toBe(200);
    const stale = await moveTree(request('POST', `${base()}/tree/move`, { nodeId: second.nodeId, revision: 1, parentId: null, index: 0 }), forEstimate(owned()));
    expect(stale.status).toBe(409);
    const problem = record.parse(await stale.json());
    expect(problem['code']).toBe('TREE_CHANGED');
    expect(z.array(record).parse(problem['tree']).find((part) => part['id'] === second.nodeId)?.['slNo']).toBe('1');
    expect(harness.estimateWorld.nodes.find((node) => node.id === second.nodeId)?.sortIndex).toBe(0);
  });
});

describe('AC-7: who may write, and when', () => {
  it.each(['PREPARED', 'APPROVED'] as const)('a %s estimate is 409 ESTIMATE_NOT_EDITABLE for an add, a move and a delete, and nothing changes', async (status) => {
    estimate().status = status;
    const answers = [
      await add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' }),
      await putNode(request('PUT', `${base()}/nodes/${canary()}`, { revision: 1, parentId: null, index: 0 }), forNode(owned(), canary())),
      await deleteNode(request('DELETE', `${base()}/nodes/${canary()}?revision=1&parts=1&subtree=${seen(canary())}`), forNode(owned(), canary())),
    ];
    for (const answer of answers) {
      expect(answer.status).toBe(409);
      expect(record.parse(await answer.json())).toMatchObject({ code: 'ESTIMATE_NOT_EDITABLE' });
    }
    expect(harness.estimateWorld.nodes).toHaveLength(1);
    expect(estimate().inputsRevision).toBe(0);
  });

  it('another Engineer\'s estimate, one that does not exist and a malformed ID are the same 404 on every route, apart from the request ID', async () => {
    estimate().engineerId = harness.targetId;
    const strip = async (response: Response) => {
      const { requestId, ...rest } = record.parse(await response.json());
      expect(requestId).toMatch(/^req-[0-9a-f]{8}$/);
      return rest;
    };
    for (const attempt of [
      (id: string) => getTree(request('GET', `${base(id)}/tree`), forEstimate(id)),
      (id: string) => getNode(request('GET', `${base(id)}/nodes/${canary()}`), forNode(id, canary())),
      (id: string) => add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' }, id),
      (id: string) => moveTree(request('POST', `${base(id)}/tree/move`, { nodeId: canary(), revision: 1, parentId: null, index: 0 }), forEstimate(id)),
      (id: string) => putNode(request('PUT', `${base(id)}/nodes/${canary()}`, { revision: 1, parentId: null, index: 0 }), forNode(id, canary())),
      (id: string) => deleteNode(request('DELETE', `${base(id)}/nodes/${canary()}?revision=1&parts=1&subtree=${seen(canary())}`), forNode(id, canary())),
    ]) {
      const answers = [await attempt(owned()), await attempt(UNKNOWN_ID), await attempt('not-an-id')];
      expect(answers.map((answer) => answer.status)).toEqual([404, 404, 404]);
      const [a, b, c] = [await strip(answers[0] as Response), await strip(answers[1] as Response), await strip(answers[2] as Response)];
      expect(a).toEqual(b);
      expect(b).toEqual(c);
    }
    expect(harness.estimateWorld.nodes).toHaveLength(1);
    expect(estimate().inputsRevision).toBe(0);
  });

  it('a Lead may still change a PREPARED estimate and nobody an APPROVED one (STORY-06.01)', async () => {
    harness.signInAs('LEAD');
    estimate().status = 'PREPARED';
    expect((await add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' })).status).toBe(201);
    estimate().status = 'APPROVED';
    const refused = await add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' });
    expect(refused.status).toBe(409);
    expect(record.parse(await refused.json())).toMatchObject({ code: 'ESTIMATE_NOT_EDITABLE' });
  });

  it('a Lead and an Admin may change any draft, the Engineer\'s included', async () => {
    for (const role of ['LEAD', 'ADMIN'] as const) {
      harness.signInAs(role);
      expect((await add({ parentId: null, nodeKind: 'MAIN_ASSEMBLY' })).status).toBe(201);
    }
  });
});

describe('AC-8 (NFR-002): one strict shape for every role, with no figure', () => {
  it.each(['ENGINEER', 'LEAD', 'ADMIN'] as const)('as %s the tree is the same: seven facts per part and nothing else', async (role) => {
    await added({ parentId: canary(), nodeKind: 'PART' });
    harness.signInAs(role);
    const response = await getTree(request('GET', `${base()}/tree`), forEstimate(owned()));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const { nodes } = treeBody.parse(await response.json());
    expect(nodes).toHaveLength(2);
    for (const part of nodes) expect(Object.keys(part).sort()).toEqual(SEVEN_KEYS);
    expect(nodes[1]).toMatchObject({ slNo: '1.1', parentId: canary(), label: '', nodeKind: 'PART', completeness: 'EMPTY', revision: 1 });
  });

  it('one part is read with its inputs, the same for every role, and an empty list', async () => {
    const answers = [];
    for (const role of ['ENGINEER', 'LEAD', 'ADMIN'] as const) {
      harness.signInAs(role);
      const response = await getNode(request('GET', `${base()}/nodes/${canary()}`), forNode(owned(), canary()));
      expect(response.status).toBe(200);
      answers.push(record.parse(await response.json()));
    }
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
    expect(answers[0]).toEqual({ id: canary(), parentId: null, slNo: '1', label: '', nodeKind: 'MAIN_ASSEMBLY', completeness: 'EMPTY', revision: 1, inputs: [], picture: null });
  });

  it('only the values of fields of the form leave, by field ID: a stored value that is not one (an unknown key, Material Rate / Kg) is dropped (review SQR-09, STORY-05.03)', async () => {
    const length = seedFieldAt('J').id;
    // A Part: the row holds a Length, which a Main Assembly does not keep (CR-02 item 1).
    defined(harness.estimateWorld.nodes[0]).nodeKind = 'PART';
    defined(harness.estimateWorld.nodes[0]).inputs = { [length]: '10.00', [seedFieldAt('I').id]: '917373.37', invented: 'typed text' };
    const response = await getNode(request('GET', `${base()}/nodes/${canary()}`), forNode(owned(), canary()));
    expect(response.status).toBe(200);
    const body = record.parse(await response.json());
    expect(body['inputs']).toEqual([{ fieldId: length, value: '10.00' }]);
    expect(body['completeness']).toBe('PARTIAL');
    expect(JSON.stringify(body)).not.toMatch(/917373\.37|typed text/);
  });

  it('a stored value of a field of the form that is not text (a number in the JSON) is not sent either: only text leaves', async () => {
    defined(harness.estimateWorld.nodes[0]).nodeKind = 'PART';
    defined(harness.estimateWorld.nodes[0]).inputs = { [seedFieldAt('J').id]: 12.5 };
    const response = await getNode(request('GET', `${base()}/nodes/${canary()}`), forNode(owned(), canary()));
    expect(response.status).toBe(200);
    expect(record.parse(await response.json())['inputs']).toEqual([]);
  });

  it('the tree, move and delete routes all answer with the one tree schema, so a key planted into one is refused on every one', async () => {
    for (const handler of [getTree, moveTree, putNode, deleteNode]) expect(handler.responseSchema).toBe(partsTreeSchema);
    expect(partsTreeSchema.safeParse({ nodes: [], planted: 1 }).success).toBe(false);
    expect(partsTreeSchema.safeParse({ nodes: [{ id: 'a', parentId: null, slNo: '1', label: '', completeness: 'EMPTY', revision: 1, planted: 1 }] }).success).toBe(false);
  });
});
