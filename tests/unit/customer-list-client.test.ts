import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadCustomerList } from '@/lib/masters/customer-list-client';
import type { SaveFile } from '@/lib/export/download-client';

/**
 * The browser's side of the customer list's download (STORY-14.04, AQP-585 AC-8): one request, the file offered under the server's name, the number of customers read from its header, and the three ways it
 * ends that the page draws (it worked, the portal is busy, it failed). `fetch` and the browser's save are replaced, so nothing is sent and nothing is written.
 */

const NAME = 'Customer-Master-2026-12-12-1430.xlsx';
const NOW = new Date('2026-12-12T09:00:00.000Z');
const ok = (headers: Record<string, string> = {}): Response =>
  new Response('PK-bytes', { status: 200, headers: { 'Content-Disposition': `attachment; filename="${NAME}"`, 'X-Customer-Count': '7', ...headers } });
const problem = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/problem+json' } });

afterEach(() => vi.restoreAllMocks());

describe('downloadCustomerList', () => {
  it('asks for the list with the session, offers the file under the server\'s name and tells the name and the count', async () => {
    const doFetch = vi.fn<typeof fetch>().mockResolvedValue(ok());
    const save = vi.fn<SaveFile>();
    expect(await downloadCustomerList(doFetch, save, () => NOW)).toEqual({ status: 'ok', fileName: NAME, count: 7 });
    expect(doFetch.mock.calls[0]?.[0]).toBe('/api/v1/customers/export');
    expect(doFetch.mock.calls[0]?.[1]).toMatchObject({ credentials: 'same-origin' });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[1]).toBe(NAME);
    expect(await save.mock.calls[0]?.[0].text()).toBe('PK-bytes');
  });

  it('with no usable name in the answer, names the file the way the server would, from the browser\'s clock in IST', async () => {
    const save = vi.fn<SaveFile>();
    const answer = await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(ok({ 'Content-Disposition': 'inline' })), save, () => NOW);
    expect(answer).toEqual({ status: 'ok', fileName: NAME, count: 7 });
    expect(save.mock.calls[0]?.[1]).toBe(NAME);
  });

  it('reads the count as digits only: anything else is no count, and the page then says it without one', async () => {
    for (const value of ['', 'seven', '-1', '7.5', '1e3', '12345678']) {
      const answer = await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(ok({ 'X-Customer-Count': value })), vi.fn<SaveFile>(), () => NOW);
      expect(answer, value).toEqual({ status: 'ok', fileName: NAME, count: null });
    }
    expect(await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(ok({ 'X-Customer-Count': '0' })), vi.fn<SaveFile>(), () => NOW)).toEqual({ status: 'ok', fileName: NAME, count: 0 });
  });

  it('a busy portal (503 EXPORT_BUSY, also when the audit entry could not be written) is "busy" and saves nothing', async () => {
    const save = vi.fn<SaveFile>();
    const answer = await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(problem(503, { code: 'EXPORT_BUSY', title: 'Other files are being built right now. Try again in a moment.' })), save, () => NOW);
    expect(answer).toEqual({ status: 'busy' });
    expect(save).not.toHaveBeenCalled();
  });

  it('a database that did not answer in time (503 DATABASE_BUSY, the pool\'s wait ran out before the read) is "busy" too, and saves nothing (AC-3, SQR-585-05)', async () => {
    const save = vi.fn<SaveFile>();
    const answer = await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(problem(503, { code: 'DATABASE_BUSY', title: 'The service is busy. Try again in a moment.' })), save, () => NOW);
    expect(answer).toEqual({ status: 'busy' });
    expect(save).not.toHaveBeenCalled();
  });

  it.each([
    ['a 503 with a code the page does not know', problem(503, { code: 'SOMETHING_ELSE', title: 'busy' })],
    ['a server fault', problem(500, { code: 'INTERNAL', title: 'Something went wrong' })],
    ['a refusal of the role', problem(403, { code: 'FORBIDDEN', title: 'You do not have access to this.' })],
    ['an answer that is not JSON', new Response('<html>', { status: 502 })],
  ])('%s is a failure and saves nothing', async (_name, response) => {
    const save = vi.fn<SaveFile>();
    expect(await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(response), save, () => NOW)).toEqual({ status: 'failed' });
    expect(save).not.toHaveBeenCalled();
  });

  it('a network that fails, and a save that throws, are failures', async () => {
    expect(await downloadCustomerList(vi.fn<typeof fetch>().mockRejectedValue(new TypeError('network')), vi.fn<SaveFile>(), () => NOW)).toEqual({ status: 'failed' });
    const throwing: SaveFile = () => {
      throw new Error('blocked');
    };
    expect(await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(ok()), throwing, () => NOW)).toEqual({ status: 'failed' });
  });

  it('an ended session (401) leaves for sign-in and is a failure here', async () => {
    const assign = vi.fn();
    vi.stubGlobal('window', { location: { pathname: '/masters/customers', search: '', assign } });
    expect(await downloadCustomerList(vi.fn<typeof fetch>().mockResolvedValue(problem(401, { code: 'SESSION_ENDED', title: 'Your session ended' })), vi.fn<SaveFile>(), () => NOW)).toEqual({ status: 'failed' });
    expect(assign).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
