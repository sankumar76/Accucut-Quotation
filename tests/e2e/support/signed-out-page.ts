import type { Browser, BrowserContext, Page, TestInfo } from '@playwright/test';

// `useFreshAddress` is a helper of this suite whose name starts with `use` but is not a React hook; the alias keeps the hooks rule from reading it as one.
import { useFreshAddress as setFreshAddress } from './auth';
import { traceWrites } from './write-trace'; // [AQP-561 writes]

/**
 * A context and a page of a serial group's own, for a group of cases that share one page with its set-up in the group's `beforeAll` (DEF-158, DEF-187; the pattern of `leave-guard-history.spec.ts`): the project's width and
 * touch setting, **no stored sign-in** (the group signs in as a person of its own, as `openForm` does), and a client address of its own, so the sign-in limit of one run never counts against another. The caller closes the context in `afterAll`.
 */
export async function signedOutPage(browser: Browser, testInfo: TestInfo): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const { baseURL, viewport, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(hasTouch === undefined ? {} : { hasTouch }),
  });
  await setFreshAddress(context);
  traceWrites(context); // [AQP-561 writes]
  return { context, page: await context.newPage() };
}
