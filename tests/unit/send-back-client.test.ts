import { describe, expect, it, vi } from 'vitest';

import { sendBackEstimate } from '@/lib/estimates/unlock-client';

/**
 * CR-02 AQP-521 (Send back to Engineer; DL-523; QLT-G-01): the browser's call of the send-back, `POST /api/v1/estimates/{id}/send-back` with the reason and nothing else. `fetch` is replaced, so the test answers for
 * the server. The request is the one the Unlock call is not: its path ends `/send-back` (a dialog that posted to `/unlock` would be refused with the 409 `ESTIMATE_NOT_APPROVED` on every press), and its body is the
 * reason alone. Nothing is read from a good answer but that the estimate is DRAFT (the page is drawn again by the server, so no figure is kept); a refusal arrives with its code and the server's own sentence; an
 * answer of the wrong shape is a failure, never a success that might be wrong. Every name, ID and number is invented.
 */

const ESTIMATE = '00000000-0000-4000-8000-0000000000e2';
const REASON = 'The cutting length of the base plate is not what the drawing says.';

const answer = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } });

const problem = (status: number, code: string, title: string, errors?: ReadonlyArray<{ field: string; message: string }>): Response =>
  answer({ type: 'about:blank', title, status, code, ...(errors === undefined ? {} : { errors }) }, status);

function fetching(response: Response | Error) {
  return vi.fn((...args: Parameters<typeof fetch>) => {
    void args;
    return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
  });
}

describe('sendBackEstimate: the request', () => {
  it('sends POST /api/v1/estimates/{id}/send-back, as JSON, with the reason and nothing else', async () => {
    const doFetch = fetching(answer({ status: 'DRAFT' }));
    expect(await sendBackEstimate(ESTIMATE, REASON, doFetch)).toEqual({ status: 'ok', value: true });
    expect(doFetch).toHaveBeenCalledTimes(1);
    expect(doFetch.mock.calls[0]?.[0]).toBe(`/api/v1/estimates/${ESTIMATE}/send-back`);
    const init = doFetch.mock.calls[0]?.[1];
    expect(init).toMatchObject({ method: 'POST', credentials: 'same-origin' });
    expect(JSON.parse(String(init?.body))).toEqual({ reason: REASON });
  });

  it('never posts to the unlock route', async () => {
    const doFetch = fetching(answer({ status: 'DRAFT' }));
    await sendBackEstimate(ESTIMATE, REASON, doFetch);
    expect(String(doFetch.mock.calls[0]?.[0])).not.toContain('/unlock');
  });

  it('encodes the estimate ID into the path', async () => {
    const doFetch = fetching(answer({ status: 'DRAFT' }));
    await sendBackEstimate('a/b c', REASON, doFetch);
    expect(doFetch.mock.calls[0]?.[0]).toBe('/api/v1/estimates/a%2Fb%20c/send-back');
  });

  it('sends the reason as it was given (the server trims and judges it), not changed by the client', async () => {
    const doFetch = fetching(answer({ status: 'DRAFT' }));
    await sendBackEstimate(ESTIMATE, '  Reason with "quotes" and a new\nline.  ', doFetch);
    expect(JSON.parse(String(doFetch.mock.calls[0]?.[1]?.body))).toEqual({ reason: '  Reason with "quotes" and a new\nline.  ' });
  });
});

describe('sendBackEstimate: the answer', () => {
  it('keeps nothing the answer holds beyond that the status is DRAFT (a figure that came with it is not read)', async () => {
    expect(await sendBackEstimate(ESTIMATE, REASON, fetching(answer({ status: 'DRAFT', totalPrice: 'PLANTED-48271.37' })))).toEqual({ status: 'ok', value: true });
  });

  it.each([
    ['a status that is not DRAFT', answer({ status: 'PREPARED' })],
    ['no status', answer({})],
    ['a body that is not an object', answer('DRAFT')],
    ['a body that is not JSON', new Response('<html>', { status: 200 })],
    ['a server fault', answer({ code: 'INTERNAL', title: 'x' }, 500)],
    ['a refusal that is not a problem body', new Response('Not found', { status: 404 })],
  ])('is "failed" for %s: no usable answer, so the send-back may have gone through', async (_name, response) => {
    expect(await sendBackEstimate(ESTIMATE, REASON, fetching(response))).toEqual({ status: 'failed' });
  });

  it('is "failed" when the network fails', async () => {
    expect(await sendBackEstimate(ESTIMATE, REASON, fetching(new Error('offline')))).toEqual({ status: 'failed' });
  });

  it.each([
    [409, 'ESTIMATE_NOT_PREPARED', 'This estimate has not been prepared.'],
    [409, 'ESTIMATE_APPROVED_IS_LOCKED', 'This estimate is approved and locked. Unlock it first.'],
    [409, 'ESTIMATE_IGNORED', 'This estimate is ignored.'],
    [404, 'NOT_FOUND', 'Not found.'],
    [403, 'FORBIDDEN', 'You do not have access to this.'],
  ])('a %s %s is a refusal with its code and the server\'s own sentence', async (status, code, title) => {
    expect(await sendBackEstimate(ESTIMATE, REASON, fetching(problem(status, code, title)))).toMatchObject({ status: 'refused', httpStatus: status, code, title });
  });

  it('a 422 under `reason` reaches the dialog as the reason\'s own message, so it is shown under that field and the typed text is kept', async () => {
    const message = 'Use 500 characters or fewer.';
    const outcome = await sendBackEstimate(ESTIMATE, 'x'.repeat(501), fetching(problem(422, 'VALIDATION_FAILED', message, [{ field: 'reason', message }])));
    expect(outcome).toMatchObject({ status: 'refused', httpStatus: 422, code: 'VALIDATION_FAILED', fields: { reason: message } });
  });
});
