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
 * and Preview import is off again; after a refusal about the file's content, or a busy portal, the file stays chosen so the Admin can try again.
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

describe('the file after any other answer', () => {
  it('stays chosen after a refusal about its content, so it can be sent again after a fix', async () => {
    const state = await pressPreviewWith(refused('IMPORT_NO_ROWS', 422, { refusal: { code: 'IMPORT_NO_ROWS' } }));
    expect(state.phase).toMatchObject({ step: 'refused', refusal: { kind: 'file' } });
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
