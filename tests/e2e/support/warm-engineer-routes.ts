import type { Browser, TestInfo } from '@playwright/test';

import { defined } from '../../support/defined';

// `useFreshAddress` is a helper of this suite whose name starts with `use` but is not a React hook; the alias keeps the hooks rule from reading it as one.
import { useFreshAddress as setFreshAddress } from './auth';
import { engineerWithEstimate, signInAs } from './calculated-estimate';

/**
 * Asks the development server for the routes a spec is about to need, once, **before** its cases, so the first case a worker runs does not spend its own 30 s on the server's first compile of each
 * route (AQP-340, AQP-397: 2 to 3 s a route, one after the other; the set-up project warms only a few pages, `auth.setup.ts`). It is the spec-local warm-up of `estimate-fasteners.spec.ts`: an Engineer of
 * its own with an estimate, signed in on a context of its own, and a plain GET of each path. It asserts nothing and sets no timeout: what a path answers is not its subject, and the hook has the budget
 * of any hook. `paths` gets the Engineer's estimate ID and task code, so the paths are those of a real estimate.
 */
export async function warmEngineerRoutes(browser: Browser, testInfo: TestInfo, paths: (estimate: { readonly id: string; readonly code: string }) => ReadonlyArray<string>): Promise<void> {
  const { owner, code } = await engineerWithEstimate(testInfo);
  const context = await browser.newContext({ baseURL: defined(testInfo.project.use.baseURL, 'the base URL of the project') });
  try {
    await setFreshAddress(context);
    const page = await context.newPage();
    await signInAs(page, owner);
    for (const path of paths({ id: owner.id, code })) await page.request.get(path);
  } finally {
    await context.close();
  }
}
