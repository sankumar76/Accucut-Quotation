import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLazyComponent } from '@/components/features/estimate-workspace/use-lazy-component';

/**
 * DEF-179 (AQP-545; DL-555 (B)): the hook that fetches the autosave asks for it again ONCE when the first fetch fails and `needed` is true, then stops with `failed` set (the page draws its notice from that). It
 * never asks in a loop, so a failing script is not hammered. `gaveUp` says the second try failed too: the page draws its danger notice from it and never from `failed`, which is already true while the second try is in flight. The hook is run here against a minimal stand-in for React's `useState`, `useCallback` and `useEffect` (there is no DOM in this suite): a state that changes
 * draws again, an effect whose dependencies changed runs again after its clean-up, and `strict` runs a mount's effects twice (clean-up, then again), as React Strict Mode does on the development server. The browser
 * case that shows the notice itself is `tests/e2e/estimate-autosave-retry.spec.ts`. Every name is invented.
 */

const harness = vi.hoisted(() => {
  interface Effect {
    deps: readonly unknown[] | undefined;
    run: () => void | (() => void);
    cleanup: void | (() => void);
    pending: boolean;
  }
  const state = { slots: [] as unknown[], effects: [] as Effect[], slotIndex: 0, effectIndex: 0, dirty: false };
  const sameDeps = (a: readonly unknown[] | undefined, b: readonly unknown[] | undefined): boolean => a !== undefined && b !== undefined && a.length === b.length && a.every((value, index) => Object.is(value, b[index]));
  return {
    state,
    reset: (): void => {
      state.slots = [];
      state.effects = [];
      state.slotIndex = 0;
      state.effectIndex = 0;
      state.dirty = false;
    },
    useState: (initial: unknown): [unknown, (next: unknown) => void] => {
      const index = state.slotIndex++;
      if (!(index in state.slots)) state.slots[index] = initial;
      const set = (next: unknown): void => {
        const current = state.slots[index];
        const value = typeof next === 'function' ? (next as (current: unknown) => unknown)(current) : next;
        if (!Object.is(value, current)) {
          state.slots[index] = value;
          state.dirty = true;
        }
      };
      return [state.slots[index], set];
    },
    useCallback: (fn: unknown): unknown => fn,
    useEffect: (run: () => void | (() => void), deps?: readonly unknown[]): void => {
      const index = state.effectIndex++;
      const previous = state.effects[index];
      if (previous === undefined) state.effects[index] = { deps, run, cleanup: undefined, pending: true };
      else if (!sameDeps(previous.deps, deps)) {
        previous.deps = deps;
        previous.run = run;
        previous.pending = true;
      }
    },
  };
});

vi.mock('react', () => ({ useState: harness.useState, useCallback: harness.useCallback, useEffect: harness.useEffect }));

interface Outcome {
  readonly asked: number;
  readonly failed: boolean;
  readonly gaveUp: boolean;
  readonly arrived: boolean;
}

const INVENTED: ComponentType = () => null;

type LazyAnswer = ReturnType<typeof useLazyComponent<object>>;

interface ProbeProps {
  readonly load: () => Promise<ComponentType>;
  readonly needed: boolean;
  readonly report: (answer: LazyAnswer) => void;
}

/** The component whose render calls the hook: the stand-in below draws it by calling it. */
function Probe({ load, needed, report }: ProbeProps): null {
  report(useLazyComponent<object>(load, needed));
  return null;
}

/** Mounts the hook, lets every promise settle for many turns, and says how often `load` was called and what the hook answers. */
async function mount(
  load: () => Promise<ComponentType>,
  { needed, strict, thenRetry = false, thenNeeds = [] }: { readonly needed: boolean; readonly strict: boolean; readonly thenRetry?: boolean; readonly thenNeeds?: readonly boolean[] },
): Promise<Outcome> {
  const { state } = harness;
  let answer: LazyAnswer | null = null;
  let currentNeed = needed;
  const draw = (): void => {
    state.slotIndex = 0;
    state.effectIndex = 0;
    Probe({ load, needed: currentNeed, report: (reported) => void (answer = reported) });
  };
  const runEffect = (effect: (typeof state.effects)[number]): void => {
    if (typeof effect.cleanup === 'function') effect.cleanup();
    effect.cleanup = effect.run();
  };
  const flush = (): void => {
    for (const effect of state.effects) {
      if (!effect.pending) continue;
      effect.pending = false;
      runEffect(effect);
    }
  };
  draw();
  flush();
  // Strict Mode: the mount's effects are cleaned up and run again at once.
  if (strict) for (const effect of state.effects) runEffect(effect);
  // Many turns, so a loop would show: each turn lets the pending promises settle and draws again if a state changed.
  const settle = async (): Promise<void> => {
    for (let turn = 0; turn < 40; turn += 1) {
      await Promise.resolve();
      await Promise.resolve();
      if (state.dirty) {
        state.dirty = false;
        draw();
        flush();
      }
    }
  };
  await settle();
  // The caller's need changes after that (QLT-22): the page draws again with the new `needed`.
  for (const next of thenNeeds) {
    currentNeed = next;
    state.dirty = true;
    await settle();
  }
  // The caller's "Try again" (STORY-05.13 AC-4): pressed once the hook has given up.
  if (thenRetry) {
    (answer as LazyAnswer | null)?.retry();
    await settle();
  }
  const final = answer as LazyAnswer | null;
  return { asked: vi.mocked(load).mock.calls.length, failed: final?.failed ?? false, gaveUp: final?.gaveUp ?? false, arrived: final?.Component != null };
}

const failing = () => vi.fn<() => Promise<ComponentType>>(() => Promise.reject(new Error('invented: the script did not come')));

describe('DEF-179: the lazy fetch of the autosave asks again once, then gives up', () => {
  beforeEach(() => harness.reset());

  it('needed: the first fetch fails, it is asked for once more, that fails too, and it stops with failed and gaveUp set', async () => {
    expect(await mount(failing(), { needed: true, strict: false })).toEqual({ asked: 2, failed: true, gaveUp: true, arrived: false });
  });

  it('needed, under Strict Mode: the mount asks twice at once, the second try is the one more, and it stops (3 in all, never a loop)', async () => {
    expect(await mount(failing(), { needed: true, strict: true })).toEqual({ asked: 3, failed: true, gaveUp: true, arrived: false });
  });

  it('needed: while the second try is in flight, failed is set and gaveUp is not (the notice is not due yet)', async () => {
    const load = vi.fn<() => Promise<ComponentType>>().mockRejectedValueOnce(new Error('invented')).mockReturnValue(new Promise<ComponentType>(() => undefined));
    expect(await mount(load, { needed: true, strict: false })).toEqual({ asked: 2, failed: true, gaveUp: false, arrived: false });
  });

  it('not needed: asked once and not again, with failed set and gaveUp not (nobody is waiting for it)', async () => {
    expect(await mount(failing(), { needed: false, strict: false })).toEqual({ asked: 1, failed: true, gaveUp: false, arrived: false });
  });

  it('needed: when the second try comes, the component arrives and neither failed nor gaveUp is set', async () => {
    const load = vi.fn<() => Promise<ComponentType>>().mockRejectedValueOnce(new Error('invented')).mockResolvedValue(INVENTED);
    expect(await mount(load, { needed: true, strict: false })).toEqual({ asked: 2, failed: false, gaveUp: false, arrived: true });
  });

  it('needed: when the first fetch comes, it is asked for once', async () => {
    expect(await mount(vi.fn<() => Promise<ComponentType>>().mockResolvedValue(INVENTED), { needed: true, strict: false })).toEqual({ asked: 1, failed: false, gaveUp: false, arrived: true });
  });

  it('QLT-22: after it gave up, a need that goes false clears gaveUp, and the next need asks once more (one try per need, as before DEF-179)', async () => {
    const load = failing();
    expect(await mount(load, { needed: true, strict: false, thenNeeds: [false] })).toEqual({ asked: 2, failed: true, gaveUp: false, arrived: false });
    harness.reset();
    const again = failing();
    expect(await mount(again, { needed: true, strict: false, thenNeeds: [false, true] })).toEqual({ asked: 3, failed: true, gaveUp: true, arrived: false });
  });

  it('QLT-22: a need that stays true keeps gaveUp (the autosave notice does not go away)', async () => {
    expect(await mount(failing(), { needed: true, strict: false, thenNeeds: [true, true] })).toEqual({ asked: 2, failed: true, gaveUp: true, arrived: false });
  });

  it('after it gave up, "Try again" asks once more and, when that comes, clears both', async () => {
    const load = vi.fn<() => Promise<ComponentType>>().mockRejectedValueOnce(new Error('invented')).mockRejectedValueOnce(new Error('invented')).mockResolvedValue(INVENTED);
    expect(await mount(load, { needed: true, strict: false, thenRetry: true })).toEqual({ asked: 3, failed: false, gaveUp: false, arrived: true });
  });

  it('after it gave up, "Try again" that fails again asks once and gives up again (never a loop)', async () => {
    expect(await mount(failing(), { needed: true, strict: false, thenRetry: true })).toEqual({ asked: 4, failed: true, gaveUp: true, arrived: false });
  });
});
