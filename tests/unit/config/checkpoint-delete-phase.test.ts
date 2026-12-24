import { describe, expect, it } from 'vitest';

import { deleteCheckpoint } from '@/lib/config/checkpoint-delete-client';
import { phaseAfterDeleteCheckpoint } from '@/lib/config/checkpoint-delete-phase';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, CHECKPOINT_PROTECTED_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '@/lib/errors';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-3, AC-C37-6 and AC-C37-9 without a browser: the call of the delete and what the dialog shows after each answer of the server. The server decides everything (the role, the checkpoint, the
 * protected row, the lock on the row, the password); these rules only choose what to show. The words are written out here from ux-spec 0.87 and 0.88, not imported, so a changed sentence fails a test. Every name and
 * password is invented.
 */

const ID = '00000000-0000-4000-8000-0ddd00000002';

const answer = (status: number, body?: unknown): typeof fetch => () =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status, headers: status >= 400 ? { 'Content-Type': 'application/problem+json' } : {} }));
const problem = (status: number, code: string, title: string): typeof fetch => answer(status, { type: 'about:blank', title, status, code });
const after = async (doFetch: typeof fetch) => phaseAfterDeleteCheckpoint(await deleteCheckpoint(ID, 'Invented-pw-1', doFetch));

describe('the call', () => {
  it('sends DELETE to the checkpoint with the password in the body, and a 204 is success with nothing to read', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(204)(url, init);
    };
    expect(await deleteCheckpoint(ID, 'Invented-pw-1', doFetch)).toEqual({ status: 'ok', value: true });
    expect(sent?.url).toBe(`/api/v1/config/checkpoints/${ID}`);
    expect(sent?.init?.method).toBe('DELETE');
    expect(JSON.parse(String(sent?.init?.body))).toEqual({ password: 'Invented-pw-1' });
  });

  it('puts an ID that is not a plain UUID safely in the path', async () => {
    let url = '';
    await deleteCheckpoint('a/b?c', 'x', (input, init) => {
      url = String(input);
      return answer(204)(input, init);
    });
    expect(url).toBe('/api/v1/config/checkpoints/a%2Fb%3Fc');
  });
});

describe('AC-C37-3 and AC-C37-6: what the delete dialog shows after the answer', () => {
  it('a 204 is a delete, and nothing else', async () => {
    expect(await after(answer(204))).toEqual({ deleted: true });
  });

  it('a wrong password stays on the confirm state, with the sentence and "Try again" under the field', async () => {
    expect(await after(problem(422, STEP_UP_FAILED_CODE, 'That password is not correct.'))).toEqual({ phase: { kind: 'confirm' }, passwordError: 'That password is not correct. Try again.', stale: false });
  });

  it('a lock (429) says what was not done and then the shared sentence, as the mock-up reads, and does not read the list again (AC-C37-9)', async () => {
    expect(await after(problem(429, STEP_UP_LOCKED_CODE, 'Too many wrong passwords. Try again in 15 minutes.'))).toEqual({
      phase: {
        kind: 'locked',
        message: 'Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in the list. Other actions that ask for your password are paused for that time too.',
      },
      passwordError: null,
      stale: false,
    });
  });

  it('a checkpoint that another change holds (409 CHECKPOINT_BUSY) keeps the dialog open to try again, without the server\'s own sentence, and reads nothing again', async () => {
    expect(await after(problem(409, CHECKPOINT_BUSY_CODE, 'This checkpoint is in use by another change. Try again.'))).toEqual({ phase: { kind: 'busy' }, passwordError: null, stale: false });
  });

  it('a checkpoint that is not in the list (404) is "gone": the screen says so and reads the list again', async () => {
    expect(await after(problem(404, CHECKPOINT_NOT_FOUND_CODE, 'That checkpoint is not in the list.'))).toEqual({ gone: true });
    expect(await after(problem(404, 'NOT_FOUND', 'Not found.'))).toEqual({ gone: true });
  });

  it('the original configuration (409 CHECKPOINT_PROTECTED, which no button can reach) is stopped with the server\'s sentence, and the list is read again', async () => {
    expect(await after(problem(409, CHECKPOINT_PROTECTED_CODE, 'The original configuration cannot be deleted.'))).toEqual({
      phase: { kind: 'stopped', message: 'The original configuration cannot be deleted.' },
      passwordError: null,
      stale: true,
    });
  });

  it('any other refusal is stopped in the server\'s words', async () => {
    expect(await after(problem(403, 'FORBIDDEN', 'You do not have access to this.'))).toMatchObject({ phase: { kind: 'stopped', message: 'You do not have access to this.' } });
  });

  it('a lost answer says it is not known whether the checkpoint was deleted, and the list is read again, because the delete may have gone through', async () => {
    expect(await after(() => Promise.reject(new Error('offline')))).toEqual({ phase: { kind: 'unconfirmed' }, passwordError: null, stale: true });
    expect(await after(answer(500, { title: 'x' }))).toMatchObject({ phase: { kind: 'unconfirmed' }, stale: true });
  });
});
