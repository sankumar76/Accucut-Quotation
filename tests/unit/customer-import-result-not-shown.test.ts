import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ImportPhase } from '@/components/features/masters/use-customer-import';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';

import { renderHook } from '../support/hook-harness';

/**
 * SCR-28 "Result not shown" (AQP-693; CR-04 final review STD-01; ux-spec 0.94): the import was applied but the code of the result view did not load. The screen must never say that nothing was changed. The notice is
 * drawn only when the second try to load has failed too (`gaveUp`, not `failed`), takes focus, and has no "try again". The screen is run with the hook harness, its hooks replaced; every value is invented.
 */

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../support/hook-harness')).reactHooks,
  useId: () => 'invented-id',
}));

const world = vi.hoisted(() => ({
  phase: { step: 'choose', problem: null } as ImportPhase,
  /** What the loader of the view that is needed answers. */
  lazy: { Component: null, failed: false, gaveUp: false },
}));

vi.mock('@/components/features/masters/use-customer-import', async (importOriginal) => {
  const nothing = () => undefined;
  return {
    ...(await importOriginal<typeof import('@/components/features/masters/use-customer-import')>()),
    useCustomerImport: () => ({ phase: world.phase, file: null, choose: nothing, remove: nothing, preview: nothing, cancel: nothing, confirm: { dialog: 'closed', passwordError: null, locked: false, failed: false, outOfDate: false }, openConfirm: nothing, closeConfirm: nothing, confirmImport: nothing, previewAgain: nothing }),
  };
});
vi.mock('@/components/features/masters/use-customer-list-download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/features/masters/use-customer-list-download')>()),
  useCustomerListDownload: () => ({ state: { step: 'idle' }, press: () => undefined, reset: () => undefined }),
}));
vi.mock('@/components/features/estimate-workspace/use-lazy-component', () => ({
  useLazyComponent: (_load: unknown, needed: boolean) => (needed ? { ...world.lazy, retry: () => undefined } : { Component: null, failed: false, gaveUp: false, retry: () => undefined }),
}));
vi.mock('@/components/shared/use-delayed-spinner', () => ({ useDelayedSpinner: () => false }));

const { CustomerImportScreen } = await import('@/components/features/masters/customer-import-screen');
const { Skeleton } = await import('@/components/ui/skeleton');

type Found = ReactElement<Record<string, unknown>>;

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
  if (Array.isArray(node)) return (node as ReactNode[]).map(textOf).join(' ');
  if (isValidElement<Record<string, unknown>>(node)) return `${String(node.props['title'] ?? '')} ${textOf(node.props['children'] as ReactNode)}`;
  return '';
}

const PHASE: ImportPhase = { step: 'result', result: { replayed: false } as unknown as CustomerImportResult, preview: {} as CustomerImportPreview };
const focus = vi.fn();
const focused: string[] = [];

function screen(lazy: { readonly failed: boolean; readonly gaveUp: boolean }) {
  world.phase = PHASE;
  world.lazy = { Component: null, ...lazy };
  const hook = renderHook(() => CustomerImportScreen() as ReactNode, undefined);
  const tree = hook.render();
  return { elements: elementsOf(tree), words: textOf(tree).replace(/\s+/gu, ' ') };
}

beforeEach(() => {
  focus.mockClear();
  focused.length = 0;
  vi.stubGlobal('document', { getElementById: (id: string) => (focused.push(id), { focus }) });
});
afterEach(() => vi.unstubAllGlobals());

const TITLE = 'The import finished, but we could not show the result.';
const TEXT = 'Its changes are saved. To see what was saved and any rows that were skipped, open the Audit log and look for the Customer import entry.';

describe('the result view is still on its way', () => {
  it.each([['the first try under way', { failed: false, gaveUp: false }], ['the first try failed, the second under way', { failed: true, gaveUp: false }]] as const)('keeps the loading skeleton with %s', (_name, lazy) => {
    const { elements, words } = screen(lazy);
    expect(elements.some((element) => element.type === Skeleton)).toBe(true);
    expect(elements.some((element) => element.props['aria-busy'] === 'true')).toBe(true);
    expect(words).not.toContain(TITLE);
    expect(words).not.toContain('Nothing was changed');
    expect(words).not.toContain('could not check');
    expect(focus).not.toHaveBeenCalled();
  });
});

describe('the second try failed too', () => {
  const gaveUp = { failed: true, gaveUp: true } as const;

  it('says that the import finished and where to see it, in a warning that takes focus, and never that nothing was changed', () => {
    const { elements, words } = screen(gaveUp);
    const notice = elements.find((element) => element.props['title'] === TITLE);
    expect(notice?.props['tone']).toBe('warn');
    expect(notice?.props['role']).toBeUndefined();
    expect(textOf(notice?.props['children'] as ReactNode)).toContain(TEXT);
    expect(notice?.props['focusId']).toBe('import-check-notice');
    expect(focused).toEqual(['import-check-notice']);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(words).not.toContain('Nothing was changed');
    expect(words).not.toContain('could not check');
    expect(elements.some((element) => element.type === Skeleton)).toBe(false);
  });

  it('has the two links, to the Audit log and back to the customers, and no "try again"', () => {
    const { elements, words } = screen(gaveUp);
    const link = (href: string) => elements.find((element) => element.props['href'] === href);
    expect(textOf(link('/audit')?.props['children'] as ReactNode).trim()).toBe('Open the Audit log');
    expect(textOf(link('/masters/customers')?.props['children'] as ReactNode).trim()).toBe('Back to customers');
    expect(words.toLowerCase()).not.toContain('try again');
  });
});
