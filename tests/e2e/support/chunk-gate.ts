import type { Page } from '@playwright/test';

/**
 * Holds back or fails ONE lazily loaded script of the page, found by what it contains and never by its file name (the bundler renames chunks on every build). Shared by
 * `estimate-leave-loading.spec.ts` (DEF-178). Every other script goes through untouched. No tests here.
 *
 * The script is read first (`route.fetch`), so its text can be looked at; a script that does not contain the marker is handed on with the body that was read.
 */

const SCRIPT_URL = /\/_next\/static\/.*\.js(\?.*)?$/;

/** A string that only the leave guard's chunk contains (`leave-guard.ts`: the name of the history entry the guard pushes). It is in no script of the first load. */
export const GUARD_CHUNK_MARKER = 'leaveGuardEntryAbove';
/** A name that only the autosave's chunk contains on the development server, which these specs run on: its module is listed by path in the chunk, and nothing else on the page names `use-autosave`. */
export const AUTOSAVE_CHUNK_MARKER = 'use-autosave';

export type ChunkPlan = { readonly kind: 'hold' } | { readonly kind: 'fail'; readonly times: number };

export class ChunkGate {
  /** How many times the page asked for the marked script. */
  attempts = 0;
  private readonly waiting: Array<() => void> = [];
  private released = false;

  constructor(
    private readonly marker: string,
    private readonly plan: ChunkPlan,
  ) {}

  async install(page: Page): Promise<void> {
    await page.route(SCRIPT_URL, async (route) => {
      let response;
      let text;
      try {
        response = await route.fetch();
        text = await response.text();
      } catch {
        // The page left before the script came: nothing to hand on.
        await route.abort().catch(() => undefined);
        return;
      }
      if (!text.includes(this.marker)) {
        await route.fulfill({ response, body: text }).catch(() => undefined);
        return;
      }
      this.attempts += 1;
      if (this.plan.kind === 'fail' && this.attempts <= this.plan.times) {
        await route.abort('failed').catch(() => undefined);
        return;
      }
      if (this.plan.kind === 'hold' && !this.released) await new Promise<void>((resolve) => this.waiting.push(resolve));
      await route.fulfill({ response, body: text }).catch(() => undefined);
    });
  }

  /** Lets the held script go, and every later request for it. */
  release(): void {
    this.released = true;
    this.waiting.splice(0).forEach((resolve) => resolve());
  }
}
