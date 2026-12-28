import { expect } from '@playwright/test';

import { useFreshAddress } from './support/auth';
import { leadWithTask } from './support/production-lead';
import { chooseRow, expectTreeControls } from './support/review-tree';
import { PRODUCTION_URL } from './support/servers';
import { test } from './support/test';

/**
 * DEF-237 (AQP-664; DL-905, DL-892 (4)): on SCR-06, choosing a row in the parts tree is a soft navigation (`?row=`), and on the **production server** (`next start`, the build every user gets) the tab title was empty for
 * 13 to 30 ms while it ran, so Next's route announcer read the page heading as well. The development server shows the same blank for longer (up to 855 ms) and so cannot stand for what a user gets.
 *
 * An init script records `document.title` on every change to the page's tree (the `<title>` going and coming is a change to \`<head>\`) and on every animation frame, from the moment the page is at rest until the last pick
 * has been drawn. The case asserts that the title was never empty, that it was the page's own title every time it was read, and, after each pick, that the address names the row and the title is still the page's. It
 * also asserts that the recorder did record (an empty log would pass for the wrong reason). Each record also holds the number of `<title>` elements and the titles that mutation removed or added: a failure shows
 * whether Next.js took its title away and nothing stood in (the review keeps a second one with the same words while the page is, `review-edit-shell.tsx`). The Lead of the set-up project and a task of the case's own are used as they are (no person made); every name is invented.
 */

test.use({ baseURL: PRODUCTION_URL, storageState: { cookies: [], origins: [] } });

// A client address of this case's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const PAGE_TITLE = 'Estimate · Accucut RFQ Portal';

interface TitleRecord {
  readonly at: number;
  readonly title: string;
  readonly why: 'mutation' | 'frame';
  /** How many `<title>` elements the document held, and what a mutation did to them (`-title`, `+title`, with the parent), so a failure says why. */
  readonly titles: number;
  readonly moved: string;
  /** The text of every `<title>` element of the head at that moment: each must be the page's own title, whichever of them the browser takes. */
  readonly headTitles: readonly string[];
}

interface TitleWatch {
  arm(): void;
  read(): TitleRecord[];
}

test.describe('DEF-237: the tab title on the production server', () => {
  test('choosing rows in the parts tree never empties the tab title, on any mutation or any frame', async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      const records: TitleRecord[] = [];
      let armed = false;
      const note = (why: TitleRecord['why'], moved = ''): void => {
        if (armed) records.push({ at: Math.round(performance.now()), title: document.title, why, titles: document.getElementsByTagName('title').length, moved, headTitles: [...document.querySelectorAll('head title')].map((element) => element.textContent ?? '') });
      };
      const titlesAmong = (nodes: NodeList, sign: string, parent: Node): string[] =>
        [...nodes].filter((node) => node.nodeName === 'TITLE').map(() => sign + 'title in ' + parent.nodeName.toLowerCase());
      // Every change to the page's tree: a `<title>` removed from the head and put back is two of these, and the title is read at each.
      new MutationObserver((list) => note('mutation', list.flatMap((change) => [...titlesAmong(change.removedNodes, '-', change.target), ...titlesAmong(change.addedNodes, '+', change.target)]).join(', '))).observe(document, { subtree: true, childList: true, characterData: true });
      const frame = (): void => {
        note('frame');
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      const watch: TitleWatch = {
        arm: () => {
          records.length = 0;
          armed = true;
        },
        read: () => records.slice(),
      };
      Object.assign(window, { __titleWatch: watch });
    });

    const { code } = await leadWithTask(page, testInfo);
    const response = await page.goto(`/estimates/${code}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(code);
    // The island has read the tree: the rows are the ones a person can choose.
    await expectTreeControls(page);
    await expect(page).toHaveTitle(PAGE_TITLE);
    await page.evaluate(() => (window as unknown as { __titleWatch: TitleWatch }).__titleWatch.arm());

    for (const slNo of ['1.1', '1.2', '1']) {
      await chooseRow(page, slNo);
      await expect(page).toHaveURL(new RegExp(`[?&]row=${slNo.replace('.', '\\.')}(&|#|$)`));
      await expect(page).toHaveTitle(PAGE_TITLE);
    }
    // Two more frames, so a title that went after the last pick's address was drawn is read too.
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

    const records = await page.evaluate(() => (window as unknown as { __titleWatch: TitleWatch }).__titleWatch.read());
    expect(records.length, 'the recorder recorded something').toBeGreaterThan(0);
    expect(records.filter((record) => record.title === ''), 'every moment the title was empty').toEqual([]);
    expect([...new Set(records.map((record) => record.title))]).toEqual([PAGE_TITLE]);
    expect(records.filter((record) => record.headTitles.some((text) => text !== PAGE_TITLE)), 'every moment a title element of the head held other words').toEqual([]);
  });
});
