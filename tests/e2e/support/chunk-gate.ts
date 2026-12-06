import type { Page } from '@playwright/test';

/**
 * Holds back ONE lazily loaded script of the page, found by what it contains and never by its file name (the bundler renames chunks on every build). Shared by `estimate-leave-loading.spec.ts` (DEF-178).
 * Every other script goes through untouched. No tests here.
 *
 * The script is read first (`route.fetch`), so its text can be looked at; a script that the matcher does not recognise is handed on with the body that was read.
 */

const SCRIPT_URL = /\/_next\/static\/.*\.js(\?.*)?$/;

/** Does this script text belong to the chunk? Decided on a string literal of the module, which survives a bundler's renaming and minifying, never on a file name or a module path. */
export type ChunkMatcher = (scriptText: string) => boolean;

/**
 * The leave guard's chunk: the selector of the row's form that only `leave-guard.ts` holds, with its brackets (the row itself writes the attribute without them), a literal that is in no script of the first load.
 * The name of the history entry would not do: the first-load fallback writes it too since DEF-180 (DL-573).
 */
export const isGuardChunk: ChunkMatcher = (text) => text.includes('[data-part-form]');

export class ChunkGate {
  private readonly waiting: Array<() => void> = [];
  private released = false;

  constructor(private readonly matches: ChunkMatcher) {}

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
      if (this.matches(text) && !this.released) await new Promise<void>((resolve) => this.waiting.push(resolve));
      await route.fulfill({ response, body: text }).catch(() => undefined);
    });
  }

  /** Lets the held script go, and every later request for it. */
  release(): void {
    this.released = true;
    this.waiting.splice(0).forEach((resolve) => resolve());
  }
}
