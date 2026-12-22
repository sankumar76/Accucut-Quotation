import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Outcome } from '@/lib/api-client';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';

import { renderHook } from '../support/hook-harness';

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), ...(await import('../support/hook-harness')).reactHooks }));

const mocks = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('@/lib/masters/customer-import-client', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/masters/customer-import-client')>()), sendImportPreview: mocks.send }));

const { useCustomerImport } = await import('@/components/features/masters/use-customer-import');

/**
 * What the screen's state does with the server's answer (security-and-quality review SQR-583-03; STORY-14.02 AC-2; ux-spec 0.11.8 "File rejected: type or size"): after a server 413 or 400 the file is cleared
 * and Preview import is off again; after a busy portal, a failure or an answer the screen has no words for, the file stays chosen so the Admin can try again (ux-spec 0.11.14 part 5: Could not check keeps the file);
 * after a whole-file refusal the file is dropped, because the same file would be refused again (0.11.14 part 3).
 */

const FILE = new File([new Uint8Array(10)], 'example-customers.xlsx');
const refused = (code: string, httpStatus: number, body: Record<string, unknown> = {}): Outcome<CustomerImportPreview> => ({ status: 'refused', httpStatus, code, title: 'invented title', fields: {}, body });

async function pressPreviewWith(outcome: Outcome<CustomerImportPreview>) {
  mocks.send.mockResolvedValueOnce(outcome);
  const hook = renderHook(useCustomerImport, undefined);
  hook.render().choose(FILE);
  hook.render().preview();
  expect(hook.render().phase.step).toBe('reading');
  await vi.waitFor(() => expect(hook.render().phase.step).not.toBe('reading'));
  return hook.render();
}

beforeEach(() => mocks.send.mockReset());
afterEach(() => vi.restoreAllMocks());

describe('the file after a refusal of the upload itself', () => {
  it.each([
    ['413 IMPORT_FILE_TOO_LARGE', refused('IMPORT_FILE_TOO_LARGE', 413), 'too-large'],
    ['400 MALFORMED_UPLOAD', refused('MALFORMED_UPLOAD', 400), 'malformed-upload'],
  ])('%s clears the file, so Preview import is off and "Choose a file first." shows', async (_name, outcome, kind) => {
    const state = await pressPreviewWith(outcome);
    expect(state.phase).toMatchObject({ step: 'refused', refusal: { kind } });
    expect(state.file).toBeNull();
  });
});

describe('a whole-file refusal drops the file (ux-spec 0.11.14 part 3)', () => {
  it.each([
    ['no customers', refused('IMPORT_NO_ROWS', 422, { refusal: { code: 'IMPORT_NO_ROWS' } })],
    ['a heading missing', refused('IMPORT_HEADING_MISSING', 422, { refusal: { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] } })],
  ])('%s: the same file would be refused again, so it is cleared, and the screen is back to Choose when the Admin asks for another', async (_name, outcome) => {
    const state = await pressPreviewWith(outcome);
    expect(state.phase).toMatchObject({ step: 'refused', refusal: { kind: 'file' } });
    expect(state.file).toBeNull();
  });

  it('"Choose another file" is the hook\'s remove: the Choose state with no problem, ready for a new file', async () => {
    mocks.send.mockResolvedValueOnce(refused('IMPORT_NO_ROWS', 422, { refusal: { code: 'IMPORT_NO_ROWS' } }));
    const hook = renderHook(useCustomerImport, undefined);
    hook.render().choose(FILE);
    hook.render().preview();
    await vi.waitFor(() => expect(hook.render().phase.step).toBe('refused'));
    hook.render().remove();
    expect(hook.render()).toMatchObject({ phase: { step: 'choose', problem: null }, file: null });
  });
});

describe('the file after any other answer', () => {
  it('stays chosen after an answer the screen has no words for (Could not check)', async () => {
    const state = await pressPreviewWith(refused('SOMETHING_NEW', 422));
    expect(state.phase).toMatchObject({ step: 'refused', refusal: { kind: 'other' } });
    expect(state.file).toBe(FILE);
  });

  it('stays chosen when the portal is busy', async () => {
    const state = await pressPreviewWith(refused('EXPORT_BUSY', 503));
    expect(state.phase).toMatchObject({ step: 'refused', refusal: { kind: 'busy' } });
    expect(state.file).toBe(FILE);
  });

  it('stays chosen after a failure', async () => {
    const state = await pressPreviewWith({ status: 'failed' });
    expect(state.phase.step).toBe('failed');
    expect(state.file).toBe(FILE);
  });
});

const TOTALS = { rowsRead: 1, toAdd: 1, toUpdate: 0, toRestore: 0, noChange: 0, problemRows: 0, rowsWithWarnings: 0, clearedFields: 0, customersWithClearedFields: 0, removedNumbers: 0, customersWithRemovedNumbers: 0, spellingChanges: 0 };
const previewOf = (expiresAt: string): CustomerImportPreview => ({
  version: 2,
  token: 'invented.token',
  previewId: '22222222-2222-4222-8222-222222222222',
  previewedAt: '2026-12-14T10:00:00.000Z',
  expiresAt,
  totals: TOTALS,
  howRead: { ignoredColumns: [], shortNameReadAsCode: false },
  rows: [],
});

describe('the preview step (AC-10)', () => {
  afterEach(() => vi.useRealTimers());

  async function previewWith(expiresAt: string) {
    mocks.send.mockResolvedValueOnce({ status: 'ok', value: previewOf(expiresAt) });
    const hook = renderHook(useCustomerImport, undefined);
    hook.render().choose(FILE);
    hook.render().preview();
    await vi.waitFor(() => expect(hook.render().phase.step).toBe('preview'));
    return hook;
  }

  it('"Cancel import" goes back to Choose with the file dropped and "The import was cancelled." to say', async () => {
    const hook = await previewWith('2999-01-01T00:00:00.000Z');
    hook.render().cancel();
    expect(hook.render()).toMatchObject({ phase: { step: 'choose', problem: null, notice: 'cancelled' }, file: null });
  });

  it('"Choose another file" and a new choice clear the notice', async () => {
    const hook = await previewWith('2999-01-01T00:00:00.000Z');
    hook.render().cancel();
    hook.render().choose(FILE);
    expect(hook.render().phase).toEqual({ step: 'chosen' });
    hook.render().remove();
    expect(hook.render().phase).toEqual({ step: 'choose', problem: null });
  });

  it('a preview that is past its time goes back to Choose with "This preview has expired." and the file dropped', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'));
    const hook = await previewWith('2026-12-14T10:30:00.000Z');
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    expect(hook.render()).toMatchObject({ phase: { step: 'choose', notice: 'expired' }, file: null });
  });

  it('is still there just before its 30 minutes are up, and gone just after (AC-9; SQR-583-50)', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'));
    const hook = await previewWith('2026-12-14T10:30:00.000Z');
    vi.advanceTimersByTime(30 * 60 * 1000 - 1);
    expect(hook.render().phase.step).toBe('preview');
    vi.advanceTimersByTime(2);
    expect(hook.render().phase).toMatchObject({ step: 'choose', notice: 'expired' });
  });

  it('counts the server\'s own interval from when the answer arrives, so a browser clock that is wrong changes nothing (SQR-583-50)', async () => {
    vi.useFakeTimers();
    // The browser's clock is two hours fast, and the server's preview was made at 10:00 and expires at 10:30.
    vi.setSystemTime(new Date('2026-12-14T12:00:00.000Z'));
    const fast = await previewWith('2026-12-14T10:30:00.000Z');
    vi.advanceTimersByTime(30 * 60 * 1000 - 1);
    expect(fast.render().phase.step).toBe('preview');
    vi.advanceTimersByTime(2);
    expect(fast.render().phase).toMatchObject({ step: 'choose', notice: 'expired' });
    // And two hours slow: the preview still goes after its 30 minutes, not after two and a half hours.
    vi.setSystemTime(new Date('2026-12-14T07:30:00.000Z'));
    const slow = await previewWith('2026-12-14T10:30:00.000Z');
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    expect(slow.render().phase).toMatchObject({ step: 'choose', notice: 'expired' });
  });

  it('leaving the screen clears the timer', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'));
    const hook = await previewWith('2026-12-14T10:30:00.000Z');
    hook.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
