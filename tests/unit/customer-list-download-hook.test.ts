import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CustomerListOutcome } from '@/lib/masters/customer-list-client';

import { renderHook } from '../support/hook-harness';

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), ...(await import('../support/hook-harness')).reactHooks }));

const mocks = vi.hoisted(() => ({ download: vi.fn() }));
vi.mock('@/lib/masters/customer-list-client', () => ({ downloadCustomerList: mocks.download }));

const { resetBefore, useCustomerListDownload } = await import('@/components/features/masters/use-customer-list-download');

/**
 * The state of the customer list's download (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6, 0.11.8): idle, preparing, downloaded (with the file's name and the number of customers, which the import screen keeps for
 * the result), failed and busy. One press is one request; a press while one is under way is ignored; a press after a failure asks again.
 */

const NAME = 'Customer-Master-2026-12-12-1430.xlsx';
const answer = (outcome: CustomerListOutcome) => mocks.download.mockResolvedValueOnce(outcome);

beforeEach(() => mocks.download.mockReset());
afterEach(() => vi.restoreAllMocks());

async function pressOnce() {
  const hook = renderHook(useCustomerListDownload, undefined);
  hook.render().press();
  expect(hook.render().state).toEqual({ step: 'preparing' });
  await vi.waitFor(() => expect(hook.render().state.step).not.toBe('preparing'));
  return hook;
}

describe('useCustomerListDownload', () => {
  it('starts idle, and a press is Preparing until the answer, then Downloaded with the name and the number of customers', async () => {
    answer({ status: 'ok', fileName: NAME, count: 7 });
    expect(renderHook(useCustomerListDownload, undefined).render().state).toEqual({ step: 'idle' });
    const hook = await pressOnce();
    expect(hook.render().state).toEqual({ step: 'downloaded', fileName: NAME, count: 7 });
  });

  it.each([
    ['busy', { status: 'busy' } as const, { step: 'busy' }],
    ['failed', { status: 'failed' } as const, { step: 'failed' }],
  ])('a %s answer is its own state', async (_name, outcome, expected) => {
    answer(outcome);
    expect((await pressOnce()).render().state).toEqual(expected);
  });

  it('a client that cannot be fetched is a failure, and the next press asks again', async () => {
    mocks.download.mockRejectedValueOnce(new Error('chunk failed'));
    const hook = await pressOnce();
    expect(hook.render().state).toEqual({ step: 'failed' });
    answer({ status: 'ok', fileName: NAME, count: 0 });
    hook.render().press();
    await vi.waitFor(() => expect(hook.render().state.step).toBe('downloaded'));
    expect(hook.render().state).toEqual({ step: 'downloaded', fileName: NAME, count: 0 });
  });

  it('a second press while one is under way is ignored: one request only', async () => {
    let finish: (outcome: CustomerListOutcome) => void = () => undefined;
    mocks.download.mockReturnValueOnce(new Promise<CustomerListOutcome>((resolve) => (finish = resolve)));
    const hook = renderHook(useCustomerListDownload, undefined);
    hook.render().press();
    hook.render().press();
    hook.render().press();
    await vi.waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    finish({ status: 'ok', fileName: NAME, count: 2 });
    await vi.waitFor(() => expect(hook.render().state.step).toBe('downloaded'));
    expect(mocks.download).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['downloaded', { status: 'ok', fileName: NAME, count: 7 } as const],
    ['failed', { status: 'failed' } as const],
    ['busy', { status: 'busy' } as const],
  ])('reset() returns a %s state to idle: the line belongs to the page it was made on (ux-spec 0.11.18 part 1, Lifetime)', async (_name, outcome) => {
    answer(outcome);
    const hook = await pressOnce();
    expect(hook.render().state.step).not.toBe('idle');
    hook.render().reset();
    expect(hook.render().state).toEqual({ step: 'idle' });
  });

  it('reset() while the list is being prepared drops the answer that comes late, and the next press starts again', async () => {
    let finish: (outcome: CustomerListOutcome) => void = () => undefined;
    mocks.download.mockReturnValueOnce(new Promise<CustomerListOutcome>((resolve) => (finish = resolve)));
    const hook = renderHook(useCustomerListDownload, undefined);
    hook.render().press();
    await vi.waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    hook.render().reset();
    expect(hook.render().state).toEqual({ step: 'idle' });
    finish({ status: 'ok', fileName: NAME, count: 7 });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hook.render().state).toEqual({ step: 'idle' });
    answer({ status: 'ok', fileName: NAME, count: 2 });
    hook.render().press();
    await vi.waitFor(() => expect(hook.render().state.step).toBe('downloaded'));
    expect(hook.render().state).toEqual({ step: 'downloaded', fileName: NAME, count: 2 });
  });

  it('an old answer that arrives while a new press is in flight is dropped: still Preparing, then the new answer is the one shown (SQR-585-08)', async () => {
    const finish: Array<(outcome: CustomerListOutcome) => void> = [];
    const pending = () => new Promise<CustomerListOutcome>((resolve) => finish.push(resolve));
    mocks.download.mockReturnValueOnce(pending()).mockReturnValueOnce(pending());
    const hook = renderHook(useCustomerListDownload, undefined);
    hook.render().press();
    await vi.waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    hook.render().reset();
    hook.render().press();
    expect(hook.render().state).toEqual({ step: 'preparing' });
    await vi.waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(2));
    // The first request answers now: it belongs to the page that was left, so it changes nothing and does not free the new press's place.
    finish[0]?.({ status: 'ok', fileName: NAME, count: 7 });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(hook.render().state).toEqual({ step: 'preparing' });
    hook.render().press();
    expect(mocks.download).toHaveBeenCalledTimes(2);
    finish[1]?.({ status: 'ok', fileName: 'Customer-Master-2026-12-12-1431.xlsx', count: 2 });
    await vi.waitFor(() => expect(hook.render().state.step).toBe('downloaded'));
    expect(hook.render().state).toEqual({ step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1431.xlsx', count: 2 });
  });

  it('resetBefore(reset, action) resets first and then runs the action with its arguments', () => {
    const calls: string[] = [];
    const wrapped = resetBefore(() => calls.push('reset'), (a: number, b: string) => calls.push(`action ${a} ${b}`));
    wrapped(3, 'x');
    expect(calls).toEqual(['reset', 'action 3 x']);
  });

  it('after a download a new press is Preparing again and replaces the old answer', async () => {
    answer({ status: 'ok', fileName: NAME, count: 7 });
    const hook = await pressOnce();
    answer({ status: 'ok', fileName: 'Customer-Master-2026-12-12-1431.xlsx', count: 8 });
    hook.render().press();
    expect(hook.render().state).toEqual({ step: 'preparing' });
    await vi.waitFor(() => expect(hook.render().state.step).toBe('downloaded'));
    expect(hook.render().state).toEqual({ step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1431.xlsx', count: 8 });
  });
});
