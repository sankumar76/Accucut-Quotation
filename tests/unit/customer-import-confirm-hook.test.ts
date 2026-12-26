import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Outcome } from '@/lib/api-client';
import { CUSTOMER_IMPORT_TOKEN_HEADER } from '@/lib/masters/customer-import-token';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';

import { renderHook } from '../support/hook-harness';

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), ...(await import('../support/hook-harness')).reactHooks }));

const mocks = vi.hoisted(() => ({ preview: vi.fn(), confirm: vi.fn(), reload: vi.fn() }));
vi.mock('@/lib/masters/customer-import-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/masters/customer-import-client')>()),
  sendImportPreview: mocks.preview,
  sendImportConfirm: mocks.confirm,
}));

const { useCustomerImport } = await import('@/components/features/masters/use-customer-import');
const { CONFIRM_TOKEN_HEADER, confirmRefusalOf } = await import('@/lib/masters/customer-import-client');

/**
 * STORY-14.03 AC-3 and AC-8 (AQP-618; ux-spec 0.45 "What each answer of the server shows"): what the screen's state does at Import, at the password and with each answer of the confirm. The password is sent once and kept
 * nowhere; a wrong one empties the box and names itself; a lockout turns the box off; an expired preview is the Choose step with its notice; a preview that changed is the out-of-date bar (no Import) with "Preview again";
 * a failure keeps the preview and Import so a second press is the retry; a result drops the file. Every name and password here is invented.
 */

const FILE = new File([new Uint8Array(10)], 'example-customers.xlsx');
const TOTALS = { rowsRead: 12, toAdd: 5, toUpdate: 5, toRestore: 2, noChange: 0, problemRows: 0, rowsWithWarnings: 0, clearedFields: 4, customersWithClearedFields: 2, removedNumbers: 4, customersWithRemovedNumbers: 2, spellingChanges: 0 };
const PREVIEW: CustomerImportPreview = {
  version: 2,
  token: 'invented.token',
  previewId: '22222222-2222-4222-8222-222222222222',
  previewedAt: '2026-12-14T10:00:00.000Z',
  expiresAt: '2026-12-14T10:30:00.000Z',
  totals: TOTALS,
  howRead: { ignoredColumns: [], shortNameReadAsCode: false },
  rows: [],
};
const RESULT: CustomerImportResult = {
  version: 2,
  replayed: false,
  previewId: PREVIEW.previewId,
  fileName: 'example-customers.xlsx',
  previewed: { toAdd: 5, toUpdate: 5, restored: 2, noChange: 0, problemRows: 0, clearedFields: 4, removedNumbers: 4 },
  applied: { added: 5, updated: 5, restored: 2, noChange: 0, skipped: 0, clearedFields: 4, removedNumbers: 4, rowsWithWarnings: 0 },
  added: [],
  restored: [],
  skipped: [],
  warnings: [],
};
const PASSWORD = ['Tn4', 'right', 'pw'].join('#');

const refused = (httpStatus: number, code: string): Outcome<CustomerImportResult> => ({ status: 'refused', httpStatus, code, title: 'invented title from the server', fields: {}, body: {} });

async function atPreview() {
  mocks.preview.mockResolvedValueOnce({ status: 'ok', value: PREVIEW });
  const hook = renderHook(useCustomerImport, { onForbidden: mocks.reload });
  hook.render().choose(FILE);
  hook.render().preview();
  await vi.waitFor(() => expect(hook.render().phase.step).toBe('preview'));
  return hook;
}

async function pressImportWith(outcome: Outcome<CustomerImportResult>, password = PASSWORD) {
  const hook = await atPreview();
  mocks.confirm.mockResolvedValueOnce(outcome);
  hook.render().openConfirm();
  hook.render().confirmImport(password);
  expect(hook.render().confirm.dialog).toBe('importing');
  await vi.waitFor(() => expect(hook.render().confirm.dialog).not.toBe('importing'));
  return hook;
}

beforeEach(() => {
  for (const spy of [mocks.preview, mocks.confirm, mocks.reload]) spy.mockReset();
});
afterEach(() => vi.useRealTimers());

describe('the words of the client agree with the server', () => {
  it('uses the header the server reads the token from', () => {
    expect(CONFIRM_TOKEN_HEADER).toBe(CUSTOMER_IMPORT_TOKEN_HEADER);
  });

  it.each([
    [422, 'STEP_UP_FAILED', 'wrong-password'],
    [429, 'STEP_UP_LOCKED', 'locked'],
    [409, 'IMPORT_PREVIEW_EXPIRED', 'expired'],
    [409, 'IMPORT_PREVIEW_CHANGED', 'out-of-date'],
    [409, 'IMPORT_FILE_CHANGED', 'out-of-date'],
    [409, 'IMPORT_CONFLICT', 'out-of-date'],
    [403, 'FORBIDDEN', 'forbidden'],
    [400, 'MALFORMED_UPLOAD', 'failed'],
    [503, 'EXPORT_BUSY', 'failed'],
    [413, 'IMPORT_FILE_TOO_LARGE', 'failed'],
    [422, 'IMPORT_FILE_UNREADABLE', 'failed'],
  ])('%i %s is the screen state "%s"', (status, code, kind) => {
    expect(confirmRefusalOf(status, code)).toEqual({ kind });
  });
});

describe('Import and the password (AC-3)', () => {
  it('Import opens the password dialog over the preview; Cancel closes it with nothing sent', async () => {
    const hook = await atPreview();
    hook.render().openConfirm();
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', passwordError: null, locked: false });
    hook.render().closeConfirm();
    expect(hook.render().confirm.dialog).toBe('closed');
    expect(mocks.confirm).not.toHaveBeenCalled();
    expect(hook.render().phase.step).toBe('preview');
  });

  it('sends the password, the two counts the Admin ticked, the file and the token, once, and shows the result with the file dropped', async () => {
    const hook = await pressImportWith({ status: 'ok', value: RESULT });
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
    expect(mocks.confirm).toHaveBeenCalledWith({ file: FILE, password: PASSWORD, acknowledged: JSON.stringify({ clearedFields: 4, removedNumbers: 4 }), token: 'invented.token' });
    expect(hook.render()).toMatchObject({ phase: { step: 'result', result: RESULT, preview: PREVIEW }, file: null, confirm: { dialog: 'closed' } });
  });

  it('sends no second request while the first is under way', async () => {
    const hook = await atPreview();
    mocks.confirm.mockReturnValue(new Promise(() => undefined));
    hook.render().openConfirm();
    hook.render().confirmImport(PASSWORD);
    hook.render().confirmImport(PASSWORD);
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
  });

  it('cannot be closed while importing', async () => {
    const hook = await atPreview();
    mocks.confirm.mockReturnValue(new Promise(() => undefined));
    hook.render().openConfirm();
    hook.render().confirmImport(PASSWORD);
    hook.render().closeConfirm();
    expect(hook.render().confirm.dialog).toBe('importing');
  });

  it('an empty password is answered at once: "Enter your password.", nothing is sent, no attempt is counted, and the dialog is not in the Importing state (ux-spec 0.60 part 3)', async () => {
    const hook = await atPreview();
    hook.render().openConfirm();
    hook.render().confirmImport('');
    expect(mocks.confirm).not.toHaveBeenCalled();
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', passwordError: 'Enter your password.', locked: false, failed: false, outOfDate: false });
  });

  it('a password of spaces is a password: it is not trimmed and it is sent', async () => {
    const hook = await atPreview();
    mocks.confirm.mockResolvedValueOnce({ status: 'ok', value: RESULT });
    hook.render().openConfirm();
    hook.render().confirmImport(' ');
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
    expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ password: ' ' }));
    await vi.waitFor(() => expect(hook.render().phase.step).toBe('result'));
  });

  it('a wrong password keeps the dialog open with "That password is not correct. Try again." and the preview as it was', async () => {
    const hook = await pressImportWith(refused(422, 'STEP_UP_FAILED'));
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', passwordError: 'That password is not correct. Try again.', locked: false });
    expect(hook.render().phase.step).toBe('preview');
  });

  it('a lockout turns the box off with the 15-minute sentence', async () => {
    const hook = await pressImportWith(refused(429, 'STEP_UP_LOCKED'));
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', passwordError: 'Too many wrong passwords. Try again in 15 minutes. Other actions that ask for your password are paused for that time too.', locked: true });
  });

  it('the dialog can be opened again after a wrong password and starts clean', async () => {
    const hook = await pressImportWith(refused(422, 'STEP_UP_FAILED'));
    hook.render().closeConfirm();
    hook.render().openConfirm();
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', passwordError: null });
  });
});

describe('the answers of the confirm (AC-8)', () => {
  it('an expired preview is the Choose step with "This preview has expired." and the file dropped', async () => {
    const hook = await pressImportWith(refused(409, 'IMPORT_PREVIEW_EXPIRED'));
    expect(hook.render()).toMatchObject({ phase: { step: 'choose', notice: 'expired' }, file: null, confirm: { dialog: 'closed' } });
  });

  it.each(['IMPORT_PREVIEW_CHANGED', 'IMPORT_FILE_CHANGED', 'IMPORT_CONFLICT'])('%s leaves the preview with the out-of-date bar: no Import, and "Preview again" is the way on', async (code) => {
    const hook = await pressImportWith(refused(409, code));
    expect(hook.render()).toMatchObject({ phase: { step: 'preview' }, confirm: { dialog: 'closed', outOfDate: true, failed: false } });
    hook.render().previewAgain();
    expect(hook.render()).toMatchObject({ phase: { step: 'chosen' }, file: FILE, confirm: { outOfDate: false, dialog: 'closed' } });
    // It reads nothing by itself: the file is read when Preview import is pressed (ux-spec 0.60 part 4).
    expect(mocks.preview).toHaveBeenCalledTimes(1);
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a failure', { status: 'failed' } as Outcome<CustomerImportResult>],
    ['a busy portal', refused(503, 'EXPORT_BUSY')],
    ['an upload that is not readable', refused(400, 'MALFORMED_UPLOAD')],
  ])('%s is "Import failed": the preview and Import stay, so pressing Import again is the retry', async (_name, outcome) => {
    const hook = await pressImportWith(outcome);
    expect(hook.render()).toMatchObject({ phase: { step: 'preview' }, file: FILE, confirm: { dialog: 'closed', failed: true, outOfDate: false } });
    hook.render().openConfirm();
    expect(hook.render().confirm).toMatchObject({ dialog: 'password', failed: false });
  });

  it('a 403 asks the page to be drawn again, which the server answers as SCR-26', async () => {
    await pressImportWith(refused(403, 'FORBIDDEN'));
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });

  it('a replayed answer is shown as the result, with its flag', async () => {
    const hook = await pressImportWith({ status: 'ok', value: { ...RESULT, replayed: true } });
    expect(hook.render().phase).toMatchObject({ step: 'result', result: { replayed: true } });
  });
});

describe('the 30 minutes (AC-3)', () => {
  it('does not end the preview while the import is under way: the server decides', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00.000Z'));
    mocks.preview.mockResolvedValueOnce({ status: 'ok', value: { ...PREVIEW, expiresAt: '2026-12-14T10:30:00.000Z' } });
    const hook = renderHook(useCustomerImport, { onForbidden: mocks.reload });
    hook.render().choose(FILE);
    hook.render().preview();
    await vi.waitFor(() => expect(hook.render().phase.step).toBe('preview'));
    mocks.confirm.mockReturnValue(new Promise(() => undefined));
    hook.render().openConfirm();
    hook.render().confirmImport(PASSWORD);
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    expect(hook.render().phase.step).toBe('preview');
  });
});
