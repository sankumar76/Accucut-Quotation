import type { Page } from '@playwright/test';

/**
 * Holds back or fails ONE lazily loaded script of the page, found by what it contains and never by its file name (the bundler renames chunks on every build). Shared by
 * `estimate-leave-loading.spec.ts` (DEF-178). Every other script goes through untouched. No tests here.
 *
 * The script is read first (`route.fetch`), so its text can be looked at; a script that the matcher does not recognise is handed on with the body that was read.
 */

const SCRIPT_URL = /\/_next\/static\/.*\.js(\?.*)?$/;

/** Does this script text belong to a chunk? Decided on string literals of the module, which survive a bundler's renaming and minifying, never on a file name or a module path. */
export type ChunkMatcher = (scriptText: string) => boolean;

/** The leave guard's chunk: the name of the history entry the guard pushes (`leave-guard.ts`), a literal that is in no script of the first load. */
export const isGuardChunk: ChunkMatcher = (text) => text.includes('leaveGuardEntryAbove');
/**
 * The autosave's chunk (`use-autosave.ts`): the tab-hide listener's event name and the call of the 30-second tick, both as quoted literals. The two together are in no other script of the page: the part form's own
 * comment names the tick but not the event, and the shell's `pagehide` listener is not the event named here.
 */
export const isAutosaveChunk: ChunkMatcher = (text) => /["']visibilitychange["']/.test(text) && /\.flush\(\s*["']auto["']\s*\)/.test(text);

/** `hold`: the script waits until `release()`. `fail`: the first `times` requests for it are refused (`Infinity` for every one), and any later one goes through. */
export type ChunkPlan = { readonly kind: 'hold' } | { readonly kind: 'fail'; readonly times: number };

export class ChunkGate {
  /** How many times the page asked for the marked script. */
  attempts = 0;
  /** How many requests for the marked script have been refused so far. */
  failures = 0;
  /**
   * How many requests for the marked script were made AFTER an earlier one had been refused, that is, how often the page asked again once it knew the first try had failed. The requests of one mount that are made
   * together (React Strict Mode runs a mount's effect twice on the development server, so a first try is two requests) do not count: none of them is made after the other has failed.
   */
  askedAgain = 0;
  /** One line for each request for the marked script, in the order they were answered: its number, when (ms since the first), how many refusals had been made when it was asked, and its address. For a failure message. */
  readonly log: string[] = [];
  private firstAt = 0;
  /** How many scripts of the page were looked at, so a matcher that finds nothing can be told from a page that loaded nothing. */
  scriptsSeen = 0;
  private readonly waiting: Array<() => void> = [];
  private released = false;

  constructor(
    private readonly matches: ChunkMatcher,
    private readonly plan: ChunkPlan,
  ) {}

  async install(page: Page): Promise<void> {
    await page.route(SCRIPT_URL, async (route) => {
      const failuresWhenAsked = this.failures;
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
      this.scriptsSeen += 1;
      if (!this.matches(text)) {
        await route.fulfill({ response, body: text }).catch(() => undefined);
        return;
      }
      this.attempts += 1;
      if (failuresWhenAsked > 0) this.askedAgain += 1;
      if (this.firstAt === 0) this.firstAt = Date.now();
      this.log.push(`#${this.attempts} +${Date.now() - this.firstAt}ms after ${failuresWhenAsked} refusal(s): ${new URL(route.request().url()).pathname}`);
      if (this.plan.kind === 'fail' && this.attempts <= this.plan.times) {
        await route.abort('failed').catch(() => undefined);
        this.failures += 1;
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
