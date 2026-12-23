import { expect, type Page, type Request } from '@playwright/test';

/**
 * Holds back EVERY script of the app (not one chunk, as `chunk-gate.ts` does), so a page is the server's HTML alone until `release()`: the state a person is in
 * when they press a form before React has hydrated it (DEF-205, AQP-572). Stylesheets, fonts and images are not held. Used by `pre-hydration-submit.spec.ts`. No tests here.
 *
 * Navigate with `waitUntil: 'commit'`: the `load` event waits for the held scripts.
 */

const APP_SCRIPT = /\/_next\/static\/.*\.js(\?.*)?$/;

export interface HeldScripts {
  /** Lets every held script go, and every later one. */
  release(): void;
}

export async function holdAppScripts(page: Page): Promise<HeldScripts> {
  const waiting: Array<() => void> = [];
  let released = false;
  await page.route(APP_SCRIPT, async (route) => {
    if (!released) await new Promise<void>((resolve) => waiting.push(resolve));
    await route.continue();
  });
  return {
    release() {
      released = true;
      waiting.splice(0).forEach((resolve) => resolve());
    },
  };
}

/** The inverse of `waitUntilHydrated`: read once, not waited for. React puts its `__reactProps$` key on a DOM node only when it owns it. */
export async function expectNotHydrated(page: Page, selector: string): Promise<void> {
  const hydrated = await page.evaluate((css) => {
    const element = document.querySelector(css);
    return element === null ? null : Object.keys(element).some((key) => key.startsWith('__reactProps$'));
  }, selector);
  expect(hydrated, `${selector} is in the page and React has not hydrated it`).toBe(false);
}

/** What a page did from the moment `watchPage` was called: every request, every main-frame navigation, and every Content Security Policy violation the page reported. */
export interface PageWatch {
  readonly requests: Request[];
  readonly navigations: string[];
  /** The `violatedDirective` of each `securitypolicyviolation` event of the page. Lost when the page navigates (the page is then a new one). */
  violations(): Promise<string[]>;
}

export async function watchPage(page: Page): Promise<PageWatch> {
  const requests: Request[] = [];
  const navigations: string[] = [];
  page.on('request', (request) => requests.push(request));
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    Reflect.set(window, '__cspViolations', seen);
    document.addEventListener('securitypolicyviolation', (event) => seen.push(event.violatedDirective));
  });
  return {
    requests,
    navigations,
    violations: async () => {
      const found: unknown = await page.evaluate(() => Reflect.get(window, '__cspViolations'));
      return Array.isArray(found) ? found.filter((entry): entry is string => typeof entry === 'string') : [];
    },
  };
}

/** The ways a typed value can be written into an address: as typed, percent-encoded, and form-encoded (a space as a plus). */
function spellings(value: string): string[] {
  return [value, encodeURIComponent(value), new URLSearchParams({ v: value }).toString().slice(2)];
}

/**
 * A1 of DEF-205: no field value reaches a URL by any path. Neither a request address nor a navigation contains a typed value (in any spelling) or a `name=` of a field of the form.
 */
export function expectNoFieldInAnyAddress(watch: PageWatch, values: ReadonlyArray<string>, fieldNames: ReadonlyArray<string>): void {
  const addresses = [...watch.requests.map((request) => request.url()), ...watch.navigations];
  for (const address of addresses) {
    for (const value of values) for (const spelling of spellings(value)) expect(address, `an address holds the typed value ${JSON.stringify(value)}`).not.toContain(spelling);
    for (const name of fieldNames) expect(address, `an address holds the field ${name}=`).not.toMatch(new RegExp(`[?&]${name}=`));
  }
}
