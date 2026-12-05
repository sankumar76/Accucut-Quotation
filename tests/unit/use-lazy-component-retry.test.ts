import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLazyComponent } from '@/components/features/estimate-workspace/use-lazy-component';

/**
 * DEF-179 (AQP-545; DL-555 (B)): the hook that fetches the autosave asks for it again ONCE when the first fetch fails and `needed` is true, then stops with `failed` set (the page draws its notice from that). It
 * never asks in a loop, so a failing script is not hammered. The hook is run here against a minimal stand-in for React's `useState`, `useCallback` and `useEffect` (there is no DOM in this suite): a state that changes
 * draws again, an effect whose dependencies changed runs again after its clean-up, and `strict` runs a mount's effects twice (clean-up, then again), as React Strict Mode does on the development server. The browser
 * case that shows the notice itself is `tests/e2e/estimate-leave-loading.spec.ts`. Every name is invented.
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
async function mount(load: () => Promise<ComponentType>, { needed, strict }: { readonly needed: boolean; readonly strict: boolean }): Promise<Outcome> {
  const { state } = harness;
  let answer: LazyAnswer | null = null;
  const draw = (): void => {
    state.slotIndex = 0;
    state.effectIndex = 0;
    Probe({ load, needed, report: (reported) => void (answer = reported) });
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
  for (let turn = 0; turn < 40; turn += 1) {
    await Promise.resolve();
    await Promise.resolve();
    if (state.dirty) {
      state.dirty = false;
      draw();
      flush();
    }
  }
  const final = answer as LazyAnswer | null;
  return { asked: vi.mocked(load).mock.calls.length, failed: final?.failed ?? false, arrived: final?.Component != null };
}

const failing = () => vi.fn<() => Promise<ComponentType>>(() => Promise.reject(new Error('invented: the script did not come')));

describe('DEF-179: the lazy fetch of the autosave asks again once, then says it failed', () => {
  beforeEach(() => harness.reset());

  it('needed: the first fetch fails, it is asked for once more, that fails too, and it stops with failed set', async () => {
    expect(await mount(failing(), { needed: true, strict: false })).toEqual({ asked: 2, failed: true, arrived: false });
  });

  it('needed, under Strict Mode: the mount asks twice at once, the second try is the one more, and it stops (3 in all, never a loop)', async () => {
    expect(await mount(failing(), { needed: true, strict: true })).toEqual({ asked: 3, failed: true, arrived: false });
  });

  it('not needed: asked once and not again, with failed set (the behaviour before DEF-179)', async () => {
    expect(await mount(failing(), { needed: false, strict: false })).toEqual({ asked: 1, failed: true, arrived: false });
  });

  it('needed: when the second try comes, the component arrives and failed is cleared', async () => {
    const load = vi.fn<() => Promise<ComponentType>>().mockRejectedValueOnce(new Error('invented')).mockResolvedValue(INVENTED);
    expect(await mount(load, { needed: true, strict: false })).toEqual({ asked: 2, failed: false, arrived: true });
  });

  it('needed: when the first fetch comes, it is asked for once', async () => {
    expect(await mount(vi.fn<() => Promise<ComponentType>>().mockResolvedValue(INVENTED), { needed: true, strict: false })).toEqual({ asked: 1, failed: false, arrived: true });
  });
});
