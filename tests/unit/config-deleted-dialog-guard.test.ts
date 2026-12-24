import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DeletedCheckpointRow } from '@/lib/config/deleted-checkpoints-client';
import { useCheckpointPurge } from '@/components/features/config/use-checkpoint-purge';
import { useCheckpointRestore } from '@/components/features/config/use-checkpoint-restore';

/**
 * CR-03 C3-9 (AQP-679), QLT-06 of the review of #1205: Restore and Delete permanently each have their own first-open loader, so before either dialog's code has arrived a press on one button and then on the other would open
 * two modal dialogs on top of each other. Each hook ignores a press while the other loader is pending. The hooks are called outside a render with React's state hooks and the shared opener replaced by plain stand-ins, so
 * the test sees only the decision: whether the press reached the opener. The whole flow in a browser is `tests/e2e/checkpoints-purge.spec.ts`.
 */

const harness = vi.hoisted(() => ({ press: vi.fn<(...args: unknown[]) => boolean>(() => true) }));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  const overrides = {
    useState: (initial: unknown) => [typeof initial === 'function' ? (initial as () => unknown)() : initial, () => undefined],
    useRef: (initial: unknown) => ({ current: initial }),
  };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

vi.mock('@/components/features/masters/use-dialog-opener', () => ({
  useDialogOpener: () => ({ loader: { pending: false, failed: false, Overlay: null, activate: () => undefined }, pressed: null, opener: { current: null }, press: harness.press }),
}));

const ROW: DeletedCheckpointRow = {
  id: '00000000-0000-4000-8000-0ddd00000031',
  name: 'Invented Before Nesting',
  versionNumber: 7,
  savedAt: '2026-10-29T11:50:00.000Z',
  savedBy: 'Invented Admin',
  deletedAt: '2026-11-02T08:10:00.000Z',
  deletedBy: 'Invented Deleter',
  kind: 'MANUAL',
  scope: 'configuration-and-masters',
  matchesCurrent: false,
};

const inputs = (otherPending: boolean) => ({ readAgain: () => Promise.resolve(), listFailed: false, otherPending: () => otherPending });

describe('AC-C39-8 (QLT-06): one dialog at a time while their code loads', () => {
  beforeEach(() => harness.press.mockClear());

  it('Delete permanently is ignored while the Restore dialog\'s code is loading, and works when it is not', () => {
    useCheckpointPurge(inputs(true)).onPurge(ROW, false);
    expect(harness.press).not.toHaveBeenCalled();
    useCheckpointPurge(inputs(false)).onPurge(ROW, false);
    expect(harness.press).toHaveBeenCalledTimes(1);
  });

  it('Restore is ignored while the Delete permanently dialog\'s code is loading, and works when it is not', () => {
    useCheckpointRestore(inputs(true)).onRestore(ROW, false);
    expect(harness.press).not.toHaveBeenCalled();
    useCheckpointRestore(inputs(false)).onRestore(ROW, false);
    expect(harness.press).toHaveBeenCalledTimes(1);
  });
});
