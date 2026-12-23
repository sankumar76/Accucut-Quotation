import type { Page, TestInfo } from '@playwright/test';

import { APPROVED_PRICE_LABEL } from '../../support/approved-price-forbidden';

/**
 * AQP-547 (DEF-181), probe (d): what the Engineer's page held at the moment a test about it failed. Until now a failure left nothing behind (the run's artefact list is empty), so a "Test timeout" at
 * the no-price check could not be told from a page that really held the price. After a test that did not pass, this attaches the page's HTML (`page.content()`) and prints **one line** of counts
 * to the log, which is where a CI run's failure can be read:
 *
 *   [AQP-547 evidence] <project> | attempt <n> | <case> | <path> | <what was read>
 *
 * The line says only counts and yes or no: how many times the price (in each form) and the name of the figure stand in the HTML, and whether the locked notice does. It prints no price and no
 * address. It changes nothing the case does, asserts nothing and sets no timeout: a page that is gone is reported as gone, not as a second failure.
 */
const EVIDENCE = '[AQP-547 evidence]';

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

/**
 * Call it from an `afterEach` of the cases that load the Engineer's page. `prices` are the forms of the price the case looks for (as typed in the case, never printed).
 */
export async function attachEngineerPageOnFailure(page: Page, testInfo: TestInfo, prices: ReadonlyArray<string>): Promise<void> {
  if (testInfo.status === testInfo.expectedStatus) return;
  const prefix = `${EVIDENCE} ${testInfo.project.name} | attempt ${String(testInfo.retry + 1)} | ${testInfo.title.slice(0, 60)}`;
  try {
    const html = await page.content();
    await testInfo.attach('engineer-page.html', { body: html, contentType: 'text/html' });
    const path = new URL(page.url()).pathname.replace(/\/Q-[\w-]+/, '/{code}');
    const priceCounts = prices.map((price, index) => `price form ${String(index + 1)}: ${String(countOf(html, price))}`).join(', ');
    process.stdout.write(
      `${prefix} | ${path} | html ${String(html.length)} chars | ${priceCounts} | "${APPROVED_PRICE_LABEL}": ${String(countOf(html, APPROVED_PRICE_LABEL))} | "Approved and locked.": ${String(countOf(html, 'Approved and locked.'))}\n`,
    );
  } catch (error) {
    process.stdout.write(`${prefix} | the page's HTML could not be read: ${(error instanceof Error ? error.message : String(error)).split('\n')[0]?.slice(0, 120) ?? ''}\n`);
  }
}
