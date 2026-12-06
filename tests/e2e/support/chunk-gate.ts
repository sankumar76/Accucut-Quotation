import type { Page } from '@playwright/test';

/**
 * Holds back or fails ONE lazily loaded script of the page, found by what it contains and never by its file name (the bundler renames chunks on every build). Shared by `estimate-leave-loading.spec.ts`
 * (DEF-178) and `estimate-autosave-retry.spec.ts` (DEF-179). Every other script goes through untouched. No tests here.
 *
 * The script is read first (`route.fetch`), so its text can be looked at; a script that the matcher does not recognise is handed on with the body that was read.
 */

const SCRIPT_URL = /\/_next\/static\/.*\.js(\?.*)?$/;

/**
 * The development server's chunk loader asks for a script AGAIN by itself when a request for it fails (its `onChunkLoadError`), before it tells the page the script could not be had. That second request is the bundler's,
 * not the page asking again, so it is told apart by who started it (the browser's own network log names the caller) and is never counted as the page's second try. The name is the loader's own and is not minified in development.
 */
const BUNDLER_REPEAT = /onChunkLoadError/;
const ASKER_WAIT_MS = 2_000;

/** Does this script text belong to the chunk? Decided on string literals of the module, which survive a bundler's renaming and minifying, never on a file name or a module path. */
export type ChunkMatcher = (scriptText: string) => boolean;

/**
 * The leave guard's chunk: the selector of the row's form that only `leave-guard.ts` holds, with its brackets (the row itself writes the attribute without them), a literal that is in no script of the first load.
 * The name of the history entry would not do: the first-load fallback writes it too since DEF-180 (DL-573).
 */
export const isGuardChunk: ChunkMatcher = (text) => text.includes('[data-part-form]');
/**
 * The autosave's chunk (`use-autosave.ts`): the tab-hide listener's event name and the call of the 30-second tick, both as quoted literals. The two together are in no other script of the page: the part form's own
 * comment names the tick but not the event, and the shell's `pagehide` listener is not the event named here.
 */
export const isAutosaveChunk: ChunkMatcher = (text) => /["']visibilitychange["']/.test(text) && /\.flush\(\s*["']auto["']\s*\)/.test(text);

/**
 * `hold`: every request for the script waits until `release()`.
 * `refuse-first-try`: a request the PAGE asks before any of its requests has been refused is refused (React Strict Mode may make two at a mount on the development server, and both are the first try), and the first one the
 * page asks AFTER a refusal (the second try) waits until `release('refuse' | 'pass')`; any later one is refused. The bundler's own repeat of a refused request (`BUNDLER_REPEAT`) is always refused and is not the page asking.
 */
export type ChunkPlan = { readonly kind: 'hold' } | { readonly kind: 'refuse-first-try' };

export class ChunkGate {
  /** How many times the page asked for the marked script. */
  attempts = 0;
  /** How many requests for the marked script have been refused so far. */
  failures = 0;
  /** How many requests the PAGE made for the marked script AFTER one of its own had been refused: how often the page asked again once it knew a try had failed. The bundler's own repeat of a refused request is not counted, and the two requests of a Strict Mode mount are both the first try. */
  askedAgain = 0;
  /** How many scripts of the page were looked at, so a matcher that finds nothing can be told from a page that loaded nothing. */
  scriptsSeen = 0;
  /** One line for each request for the marked script, in the order it was asked: its number, when (ms since the first), how many refusals had been made when it was asked, and its address. */
  readonly log: string[] = [];
  /** True while the second try is waiting for `release`. */
  retryWaiting = false;
  /** Who asked: for each request for a script, in the order it was made, the calls (function@file:line) that made it, read from the browser's own network log. For a failure message. */
  private readonly askers = new Map<string, string[]>();
  /** How many requests for each script the route has seen so far: the n-th one is the n-th the browser's network log reports for that address, which says who asked. */
  private readonly seenOf = new Map<string, number>();
  /** How many of the page's own requests (not the bundler's repeat) for the marked script have been refused. */
  private pageFailures = 0;
  private matchedPath = '';
  private firstAt = 0;
  private readonly waiting: Array<(outcome: 'refuse' | 'pass') => void> = [];
  private released = false;
  private retryHeld = false;

  constructor(
    private readonly matches: ChunkMatcher,
    private readonly plan: ChunkPlan = { kind: 'hold' },
  ) {}

  async install(page: Page): Promise<void> {
    // The browser's own network log says what started each request (Chromium only, as every project here is).
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    // The chunk loader is promise based, so the callers that matter are the async ones: the browser keeps them only when asked.
    await cdp.send('Debugger.enable');
    await cdp.send('Debugger.setAsyncCallStackDepth', { maxDepth: 32 });
    cdp.on('Network.requestWillBeSent', (event) => {
      const path = new URL(event.request.url).pathname;
      if (!SCRIPT_URL.test(event.request.url)) return;
      const frames: string[] = [];
      for (let stack = event.initiator.stack; stack !== undefined && frames.length < 10; stack = stack.parent) {
        frames.push(...stack.callFrames.slice(0, 5).map((frame) => `${frame.functionName === '' ? '(anonymous)' : frame.functionName}@${frame.url.split('/').pop() ?? ''}:${frame.lineNumber}`));
        frames.push('|');
      }
      this.askers.set(path, [...(this.askers.get(path) ?? []), `${event.initiator.type} ${frames.join(' < ')}`]);
    });
    await page.route(SCRIPT_URL, async (route) => {
      const address = new URL(route.request().url()).pathname;
      const nth = this.seenOf.get(address) ?? 0;
      this.seenOf.set(address, nth + 1);
      const refusalsWhenAsked = this.failures;
      const pageRefusalsWhenAsked = this.pageFailures;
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
      this.matchedPath = new URL(route.request().url()).pathname;
      const repeat = this.plan.kind === 'refuse-first-try' && BUNDLER_REPEAT.test(await this.askerOf(address, nth));
      if (!repeat && pageRefusalsWhenAsked > 0) this.askedAgain += 1;
      if (this.firstAt === 0) this.firstAt = Date.now();
      this.log.push(`#${this.attempts} +${Date.now() - this.firstAt}ms after ${refusalsWhenAsked} refusal(s)${repeat ? ' (the bundler repeating a refused request)' : ''}: ${address}`);

      let outcome: 'refuse' | 'pass' = 'pass';
      if (this.plan.kind === 'hold') {
        if (!this.released) await new Promise<void>((resolve) => this.waiting.push(() => resolve()));
      } else if (repeat || pageRefusalsWhenAsked === 0) {
        outcome = 'refuse';
      } else if (!this.retryHeld && !this.released) {
        this.retryHeld = true;
        this.retryWaiting = true;
        outcome = await new Promise<'refuse' | 'pass'>((resolve) => this.waiting.push(resolve));
        this.retryWaiting = false;
      } else {
        outcome = 'refuse';
      }
      if (outcome === 'refuse') {
        this.failures += 1;
        if (!repeat) this.pageFailures += 1;
        await route.abort('failed').catch(() => undefined);
        return;
      }
      await route.fulfill({ response, body: text }).catch(() => undefined);
    });
  }

  /** Who asked for the n-th request for this script, as the browser's network log has it. The log's event and the route's call are separate messages, so it may come a moment later. Empty if it never did. */
  private async askerOf(address: string, nth: number): Promise<string> {
    const until = Date.now() + ASKER_WAIT_MS;
    for (;;) {
      const asker = this.askers.get(address)?.[nth];
      if (asker !== undefined || Date.now() > until) return asker ?? '';
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /** The log and who asked for each request, for a failure message. */
  report(): string {
    const askers = (this.askers.get(this.matchedPath) ?? []).map((asker, index) => `#${index + 1} ${asker}`);
    return [...this.log, 'asked by, in order:', ...askers].join('\n');
  }

  /** Lets what waits go (`hold`: the script comes), or, for `refuse-first-try`, answers the waiting second try as asked. Every later request for a held script goes through. */
  release(outcome: 'refuse' | 'pass' = 'pass'): void {
    if (this.plan.kind === 'hold') this.released = true;
    this.waiting.splice(0).forEach((resolve) => resolve(outcome));
  }
}
