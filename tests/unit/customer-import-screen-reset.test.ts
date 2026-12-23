import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CustomerListDownload } from '@/components/features/masters/use-customer-list-download';
import type { ImportPhase } from '@/components/features/masters/use-customer-import';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';
import type { CustomerImportPreview, ImportPreviewTotals } from '@/lib/masters/customer-import-preview';

import { renderHook } from '../support/hook-harness';

/**
 * The line of the customer list's download belongs to the page it was made on (STORY-14.04, AQP-585 AC-8 (i); ux-spec 0.11.18 part 1, Lifetime): five events reset it, and "Back to customers" leaves the screen. This test
 * runs `CustomerImportScreen` itself (SQR-585-08): the hooks it uses are replaced by recorders, the screen is rendered with the hook harness (no DOM, no test renderer), and the handler of each event is found in the
 * element tree and called, the way a press calls it. Each must reset **first** and then do its own work; no handler may be the raw action of the import hook. The wiring is proved by what runs, not by what the source says.
 * Every name is invented.
 */

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../support/hook-harness')).reactHooks,
  useId: () => 'invented-id',
}));

const world = vi.hoisted(() => {
  const log: string[] = [];
  return {
    log,
    phase: { step: 'choose', problem: null } as ImportPhase,
    file: null as File | null,
    // One function of each, so a test can tell the raw action from the wrapped one by identity.
    raw: {
      choose: () => void log.push('choose'),
      remove: () => void log.push('remove'),
      preview: () => void log.push('preview'),
      cancel: () => void log.push('cancel'),
    },
    reset: () => void log.push('reset'),
    // The state of the screen's one download; a test sets it.
    download: { step: 'idle' } as CustomerListDownload,
    closed: { dialog: 'closed', passwordError: null, locked: false, failed: false, outOfDate: false } as const,
    PreviewStub: () => null,
  };
});

vi.mock('@/components/features/masters/use-customer-import', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/features/masters/use-customer-import')>()),
  // The confirm's parts (STORY-14.03) are not under test here: a closed dialog and handlers that do nothing.
  useCustomerImport: () => ({ phase: world.phase, file: world.file, ...world.raw, confirm: world.closed, openConfirm: () => undefined, closeConfirm: () => undefined, confirmImport: () => undefined, previewAgain: () => undefined }),
}));
vi.mock('@/components/features/masters/use-customer-list-download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/features/masters/use-customer-list-download')>()),
  useCustomerListDownload: () => ({ state: world.download, press: () => undefined, reset: world.reset }),
}));
vi.mock('@/components/features/estimate-workspace/use-lazy-component', () => ({
  useLazyComponent: () => ({ Component: world.PreviewStub, failed: false, gaveUp: false, retry: () => undefined }),
}));
vi.mock('@/components/shared/use-delayed-spinner', () => ({ useDelayedSpinner: () => false }));

const { CustomerImportScreen, RefusalPage } = await import('@/components/features/masters/customer-import-screen');
const { REMOVE_FILE, PREVIEW_BUTTON } = await import('@/components/features/masters/customer-import-texts');

const TOTALS: ImportPreviewTotals = {
  rowsRead: 1,
  toAdd: 1,
  toUpdate: 0,
  toRestore: 0,
  noChange: 0,
  problemRows: 0,
  rowsWithWarnings: 0,
  clearedFields: 0,
  customersWithClearedFields: 0,
  removedNumbers: 0,
  customersWithRemovedNumbers: 0,
  spellingChanges: 0,
};
// The screen reads the totals and the time the preview expires, and hands the rest to the lazy view, which is a stub here.
const PREVIEW: CustomerImportPreview = { version: 2, token: 'invented.token', previewId: '22222222-2222-4222-8222-222222222222', previewedAt: '2026-12-14T10:00:00.000Z', expiresAt: '2026-12-14T10:30:00.000Z', totals: TOTALS, howRead: { ignoredColumns: [], shortNameReadAsCode: false }, rows: [] };

type Found = ReactElement<Record<string, unknown>>;

/** Every element of the tree the screen returned, in order. The components themselves are not run: their props are the handlers the screen gave them. */
function elementsOf(node: ReactNode, found: Found[] = []): Found[] {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) elementsOf(child, found);
  } else if (isValidElement<Record<string, unknown>>(node)) {
    found.push(node);
    elementsOf(node.props['children'] as ReactNode, found);
  }
  return found;
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return (node as ReactNode[]).map(textOf).join('');
  if (isValidElement<Record<string, unknown>>(node)) return textOf(node.props['children'] as ReactNode);
  return '';
}

function screen(phase: ImportPhase, file: File | null): Found[] {
  world.phase = phase;
  world.file = file;
  const hook = renderHook(() => CustomerImportScreen() as ReactNode, undefined);
  return elementsOf(hook.render());
}

const handler = (element: Found | undefined, name: string): ((...args: unknown[]) => void) => {
  const found = element?.props[name];
  if (typeof found !== 'function') throw new Error(`No ${name} handler found in the screen.`);
  return found as (...args: unknown[]) => void;
};

const FILE = new File(['invented'], 'example-customers.xlsx');
const CHOOSE: ImportPhase = { step: 'choose', problem: null };
const PREVIEWING: ImportPhase = { step: 'preview', preview: PREVIEW };
const REFUSED: ImportPhase = { step: 'refused', refusal: { kind: 'file', refusal: { code: 'IMPORT_NO_ROWS' } } };

beforeEach(() => {
  world.log.length = 0;
  world.download = { step: 'idle' };
  // The screen moves focus to the notice of a refusal; there is no page here.
  vi.stubGlobal('document', { getElementById: () => null });
});
afterEach(() => vi.unstubAllGlobals());

describe('what each event of the import screen runs (AC-8 (i))', () => {
  it('a file chosen or replaced resets the download first, then chooses', () => {
    const input = screen(CHOOSE, null).find((element) => element.type === 'input' && element.props['type'] === 'file');
    handler(input, 'onChange')({ target: { files: [FILE], value: 'C:\\fakepath\\example-customers.xlsx' } });
    expect(world.log).toEqual(['reset', 'choose']);
  });

  it('"Remove file" resets first, then removes the file', () => {
    const remove = screen(CHOOSE, FILE).find((element) => typeof element.props['onClick'] === 'function' && textOf(element.props['children'] as ReactNode).includes(REMOVE_FILE));
    handler(remove, 'onClick')();
    expect(world.log).toEqual(['reset', 'remove']);
  });

  it('"Preview import" resets first, then previews', () => {
    const button = screen(CHOOSE, FILE).find((element) => typeof element.props['onClick'] === 'function' && textOf(element.props['children'] as ReactNode).includes(PREVIEW_BUTTON));
    handler(button, 'onClick')();
    expect(world.log).toEqual(['reset', 'preview']);
  });

  it('"Cancel import" of the preview resets first, then cancels', () => {
    const view = screen(PREVIEWING, FILE).find((element) => element.type === world.PreviewStub);
    handler(view, 'onCancel')();
    expect(world.log).toEqual(['reset', 'cancel']);
  });

  it('"Choose another file" of the preview resets first, then removes the file', () => {
    const view = screen(PREVIEWING, FILE).find((element) => element.type === world.PreviewStub);
    handler(view, 'onChooseAnother')();
    expect(world.log).toEqual(['reset', 'remove']);
  });

  it('"Choose another file" of the refusal page resets first, then removes the file', () => {
    const page = screen(REFUSED, FILE).find((element) => element.type === RefusalPage);
    handler(page, 'onChooseAnother')();
    expect(world.log).toEqual(['reset', 'remove']);
  });

  it('"Back to customers" (the Cancel link of the Choose page) is the reset itself: the screen is left', () => {
    const link = screen(CHOOSE, null).find((element) => element.props['href'] === '/masters/customers');
    expect(link?.props['onClick']).toBe(world.reset);
  });
});

/** What the result step is given of the download (AQP-585 AC-8 (d); #1114): the screen only passes the state it holds, and the result view decides what to draw. */
describe('the result step is given the copy that was downloaded before the import (AC-8 (d))', () => {
  const RESULT = { replayed: false } as unknown as CustomerImportResult;
  const RESULT_PHASE: ImportPhase = { step: 'result', result: RESULT, preview: PREVIEW };
  const resultView = () => screen(RESULT_PHASE, FILE).find((element) => element.type === world.PreviewStub);

  it('names the file of a download made before the import', () => {
    world.download = { step: 'downloaded', fileName: 'Customer-Master-2026-12-12-1430.xlsx', count: 7 };
    expect(resultView()?.props['downloadedFileName']).toBe('Customer-Master-2026-12-12-1430.xlsx');
  });

  it.each([['idle', { step: 'idle' }], ['preparing', { step: 'preparing' }], ['failed', { step: 'failed' }], ['busy', { step: 'busy' }]] as const)('gives no name when the download is %s: there is no copy to name', (_name, state) => {
    world.download = state;
    const view = resultView();
    expect(view).toBeDefined();
    expect(view?.props['downloadedFileName']).toBeNull();
  });

  it('"Choose another file" of the result resets the download first, then removes the file', () => {
    handler(resultView(), 'onChooseAnother')();
    expect(world.log).toEqual(['reset', 'remove']);
  });
});

describe('no handler of the screen is a raw action of the import hook', () => {
  it.each([
    ['Choose', CHOOSE, null],
    ['Choose with a file', CHOOSE, FILE],
    ['the preview', PREVIEWING, FILE],
    ['a refusal', REFUSED, FILE],
  ] as const)('in %s', (_name, phase, file) => {
    const raw = new Set<unknown>(Object.values(world.raw));
    const handlers = screen(phase, file).flatMap((element) => Object.values(element.props).filter((value) => typeof value === 'function'));
    expect(handlers.length).toBeGreaterThan(0);
    expect(handlers.filter((value) => raw.has(value))).toEqual([]);
  });
});
