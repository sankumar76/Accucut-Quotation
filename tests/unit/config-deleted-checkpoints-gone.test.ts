import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DeletedCheckpointsScreen } from '@/components/features/config/deleted-checkpoints-screen';
import type { DeletedCheckpointRow } from '@/lib/config/deleted-checkpoints-client';

/**
 * AQP-690 (ux-spec SCR-21 items 11 and 12, mock-up SCR-21): a Restore or a Delete permanently that finds its checkpoint gone (404) closes the dialog and says so on the page, in a warning that is an alert and takes focus,
 * and reads the list again. Without a browser: the screen is drawn with its hooks' answers given by the test, its focus effects are run against a stand-in `document`, and the two controllers and the two dialog hooks are
 * run on a small stand-in for React's state. The flow in a browser is `tests/e2e/checkpoints-deleted.spec.ts` and `checkpoints-purge.spec.ts`. The words are written out from the UX spec, not imported. Names are invented.
 */

const harness = vi.hoisted(() => ({
  /** True while a hook is run by `renderHook` or the screen is called as a function: state is held in `cells` and effects are collected. */
  manual: false,
  cells: [] as unknown[],
  index: 0,
  effects: [] as Array<() => void>,
  opener: { current: null as unknown },
  restored: null as unknown,
  purged: null as unknown,
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  /** The next cell of the hook under test: kept from one call to the next, as React keeps it from one render to the next. */
  const cell = (make: () => unknown): number => {
    const at = harness.index++;
    if (harness.cells.length <= at) harness.cells.push(make());
    return at;
  };
  const overrides = {
    useState: (initial: unknown) => {
      if (!harness.manual) return actual.useState(initial);
      const at = cell(() => (typeof initial === 'function' ? (initial as () => unknown)() : initial));
      return [
        harness.cells[at],
        (next: unknown) => {
          harness.cells[at] = typeof next === 'function' ? (next as (value: unknown) => unknown)(harness.cells[at]) : next;
        },
      ];
    },
    useRef: (initial: unknown) => (harness.manual ? harness.cells[cell(() => ({ current: initial }))] : actual.useRef(initial)),
    useEffect: (effect: () => void, deps?: ReadonlyArray<unknown>) => (harness.manual ? void harness.effects.push(effect) : actual.useEffect(effect, deps)),
  };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

vi.mock('@/components/features/config/use-deleted-checkpoints', () => ({
  useDeletedCheckpoints: () => ({ status: 'ready', rows: [], read: () => Promise.resolve(), refresh: () => Promise.resolve() }),
}));
vi.mock('@/components/features/config/use-checkpoint-restore', () => ({
  useCheckpointRestore: () => ({ restored: harness.restored, loader: { pending: false, failed: false, Overlay: null }, target: null, pressedRowId: null, clearRestored: () => undefined }),
}));
vi.mock('@/components/features/config/use-checkpoint-purge', () => ({
  useCheckpointPurge: () => ({ purged: harness.purged, loader: { pending: false, failed: false, Overlay: null }, target: null, pressedRowId: null, clearPurged: () => undefined }),
}));

vi.mock('@/components/features/masters/use-dialog-opener', () => ({
  useDialogOpener: () => ({
    loader: { pending: false, failed: false, Overlay: null, activate: () => undefined },
    pressed: null,
    opener: harness.opener,
    press: (from: unknown, _byKeyboard: boolean, open: () => void) => {
      harness.opener.current = from;
      open();
      return true;
    },
  }),
}));

const focusOpener = vi.hoisted(() => vi.fn());
vi.mock('@/components/features/masters/master-opener', () => ({ focusOpener }));

const client = vi.hoisted(() => ({
  restore: vi.fn(),
  purge: vi.fn(),
}));
vi.mock('@/lib/config/deleted-checkpoints-client', () => ({ restoreDeletedCheckpoint: client.restore, purgeDeletedCheckpoint: client.purge }));

const { useCheckpointRestore } = await vi.importActual<typeof import('@/components/features/config/use-checkpoint-restore')>('@/components/features/config/use-checkpoint-restore');
const { useCheckpointPurge } = await vi.importActual<typeof import('@/components/features/config/use-checkpoint-purge')>('@/components/features/config/use-checkpoint-purge');
const { useRestore } = await import('@/components/features/config/use-restore');
const { usePurge } = await import('@/components/features/config/use-purge');

const NAME = 'Invented Before Nesting';
const ROW: DeletedCheckpointRow = {
  id: '00000000-0000-4000-8000-0ddd00000041',
  name: NAME,
  versionNumber: 7,
  savedAt: '2026-10-29T11:50:00.000Z',
  savedBy: 'Invented Admin',
  deletedAt: '2026-11-02T08:10:00.000Z',
  deletedBy: 'Invented Deleter',
  kind: 'MANUAL',
  scope: 'configuration-and-masters',
  matchesCurrent: false,
};
const GONE_TITLE = 'Checkpoint &quot;Invented Before Nesting&quot; is no longer in Deleted checkpoints.';
const GONE_BODY = 'It may already have been restored, or removed, in another window. The list is up to date.';

/** Calls a hook as one render of a component would: its state is what the earlier calls left. */
function renderHook<T>(hook: () => T): T {
  harness.manual = true;
  harness.index = 0;
  try {
    return hook();
  } finally {
    harness.manual = false;
  }
}

beforeEach(() => {
  harness.cells = [];
  harness.effects = [];
  harness.opener.current = null;
  harness.restored = null;
  harness.purged = null;
  focusOpener.mockClear();
  client.restore.mockReset();
  client.purge.mockReset();
});

const screen = (): string => renderToStaticMarkup(createElement(DeletedCheckpointsScreen));

describe('AQP-690: the warning on the page after a Restore or a Delete permanently that found the checkpoint gone', () => {
  it.each([
    ['Restore', () => (harness.restored = { kind: 'gone', name: NAME })],
    ['Delete permanently', () => (harness.purged = { kind: 'gone', name: NAME })],
  ])('after %s: the name in the title, what may have happened, an alert that can take focus, and no success notice', (_verb, arrange) => {
    arrange();
    const html = screen();
    expect(html).toContain(GONE_TITLE);
    expect(html).toContain(GONE_BODY);
    expect(html.match(/role="alert"/g)).toHaveLength(1);
    expect(html).toMatch(/<div[^>]*id="deleted-checkpoints-gone"[^>]*tabindex="-1"/);
    expect(html).not.toContain('restored.');
    expect(html).not.toContain('deleted permanently.');
  });

  it('a restore that worked and a permanent delete that worked still have their success notices, and no warning', () => {
    harness.restored = { kind: 'restored', result: { id: ROW.id, name: NAME } };
    expect(screen()).toContain('Checkpoint &quot;Invented Before Nesting&quot; restored.');
    expect(screen()).not.toContain('is no longer in Deleted checkpoints.');
    harness.restored = null;
    harness.purged = { kind: 'purged', name: NAME };
    expect(screen()).toContain('Checkpoint &quot;Invented Before Nesting&quot; deleted permanently.');
    expect(screen()).not.toContain('is no longer in Deleted checkpoints.');
  });

  describe('focus', () => {
    const focus = vi.fn();
    const getElementById = vi.fn(() => ({ focus }));

    beforeEach(() => {
      focus.mockClear();
      getElementById.mockClear();
      vi.stubGlobal('document', { getElementById });
    });
    afterEach(() => vi.unstubAllGlobals());

    it.each([
      ['Restore', () => (harness.restored = { kind: 'gone', name: NAME }), 'deleted-checkpoints-gone'],
      ['Delete permanently', () => (harness.purged = { kind: 'gone', name: NAME }), 'deleted-checkpoints-gone'],
      ['a restore that worked', () => (harness.restored = { kind: 'restored', result: { id: ROW.id, name: NAME } }), 'deleted-checkpoints-restored'],
      ['a permanent delete that worked', () => (harness.purged = { kind: 'purged', name: NAME }), 'deleted-checkpoints-purged'],
    ])('after %s goes to its notice', (_case, arrange, noticeId) => {
      arrange();
      renderHook(() => DeletedCheckpointsScreen());
      for (const effect of harness.effects) effect();
      expect(getElementById.mock.calls).toEqual([[noticeId]]);
      expect(focus).toHaveBeenCalledTimes(1);
    });
  });
});

const inputs = () => ({ readAgain: vi.fn(() => Promise.resolve()), listFailed: false, otherPending: () => false });
const closeEvent = () => ({ preventDefault: vi.fn() }) as unknown as Event;

describe('AQP-690: the controllers when the dialog says the checkpoint is gone', () => {
  it('Restore: the dialog closes, the warning is for that checkpoint, the list is read again and focus is not put back on the button of the row that is gone', () => {
    const given = inputs();
    const render = () => renderHook(() => useCheckpointRestore(given));
    render().onRestore(ROW, false);
    expect(render().open).toBe(true);
    render().onGone();
    const after = render();
    expect(after.open).toBe(false);
    expect(after.restored).toEqual({ kind: 'gone', name: NAME });
    expect(given.readAgain).toHaveBeenCalledTimes(1);
    expect(harness.opener.current).toBeNull();
    after.onCloseAutoFocus(closeEvent());
    expect(focusOpener).not.toHaveBeenCalled();
  });

  it('Delete permanently: the same', () => {
    const given = inputs();
    const render = () => renderHook(() => useCheckpointPurge(given));
    render().onPurge(ROW, false);
    expect(render().open).toBe(true);
    render().onGone();
    const after = render();
    expect(after.open).toBe(false);
    expect(after.purged).toEqual({ kind: 'gone', name: NAME });
    expect(given.readAgain).toHaveBeenCalledTimes(1);
    expect(harness.opener.current).toBeNull();
    after.onCloseAutoFocus(closeEvent());
    expect(focusOpener).not.toHaveBeenCalled();
  });

  it('a restore and a permanent delete that worked keep what their notices need', () => {
    const restore = () => renderHook(() => useCheckpointRestore(inputs()));
    restore().onRestore(ROW, false);
    restore().onRestored({ id: ROW.id, name: NAME });
    expect(restore().restored).toEqual({ kind: 'restored', result: { id: ROW.id, name: NAME } });
    harness.cells = [];
    const purge = () => renderHook(() => useCheckpointPurge(inputs()));
    purge().onPurge(ROW, false);
    purge().onPurged();
    expect(purge().purged).toEqual({ kind: 'purged', name: NAME });
  });
});

const gone = { status: 'refused', httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND', title: 'That checkpoint is not in Deleted checkpoints.', fields: {}, body: {} };

describe('AQP-690: the dialog hooks on a 404', () => {
  it('Restore tells the screen it is gone, and nothing else', async () => {
    client.restore.mockResolvedValue(gone);
    const callbacks = { onRestored: vi.fn(), onGone: vi.fn(), onStale: vi.fn() };
    await renderHook(() => useRestore({ target: { id: ROW.id, name: NAME }, ...callbacks, inFlightRef: { current: false } })).submit('Invented-pw-1');
    expect(callbacks.onGone).toHaveBeenCalledTimes(1);
    expect(callbacks.onRestored).not.toHaveBeenCalled();
    expect(callbacks.onStale).not.toHaveBeenCalled();
  });

  it('Delete permanently tells the screen it is gone, and nothing else', async () => {
    client.purge.mockResolvedValue(gone);
    const callbacks = { onPurged: vi.fn(), onGone: vi.fn(), onStale: vi.fn() };
    const target = { id: ROW.id, name: NAME, matchesCurrent: false, automatic: false, savedAt: ROW.savedAt };
    await renderHook(() => usePurge({ target, ...callbacks, inFlightRef: { current: false } })).submit('Invented-pw-1');
    expect(callbacks.onGone).toHaveBeenCalledTimes(1);
    expect(callbacks.onPurged).not.toHaveBeenCalled();
    expect(callbacks.onStale).not.toHaveBeenCalled();
  });
});
