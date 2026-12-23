import { expect, test, type Locator, type Page } from "@playwright/test";

import { readEstimateState, useFreshAddress } from "./support/auth";
import { waitUntilHydrated } from "./support/design-system";
import { approveThroughTheApi, preparedEstimate } from "./support/sent-back";

/**
 * THROWAWAY PROBE, never merged (test plan 0.2.4; `docs/07-qa/g8-regression-summary.md` section 13; DEF-168, AQP-534; DL-535 (4)). After a good send-back, and after the 409 redraw, where does the first Tab press land at
 * 360x800, 768x1024 and 1366x768 in Chromium? It prints one `DEF-168 READING` line per test and width (six lines in all) and asserts the two trigger conditions of SC 2.4.3 (Focus Order, Level A): the first Tab
 * must not land on the skip link, and must land inside `main#main`. It does NOT assert that something has focus before the Tab (`active.id !== ''`): that fails today by design and is the permanent assertion after
 * G8. The set-up copies `estimate-send-back.spec.ts` (its local helpers are not exported). Every name and path is invented.
 */

test.use({ storageState: { cookies: [], origins: [] } });

// A client address of this test's own, so the sign-in limit of one run never counts against another.
test.beforeEach(async ({ context }) => {
  await useFreshAddress(context);
});

const REASON =
  "The cutting length of the base plate is not what the drawing says.";

const sendBackButton = (page: Page) => page.locator("#review-send-back");
const dialogOf = (page: Page, code: string) =>
  page.getByRole("alertdialog", { name: `Send back ${code} to the Engineer` });
const reasonOf = (dialog: Locator) => dialog.locator("#unlock-reason");
const submitOf = (dialog: Locator) =>
  dialog.getByRole("button", { name: /^(Send back|Sending back)$/ });
const badgeOf = (page: Page) =>
  page.locator('[data-slot="status-badge"]').first();

/** A Prepared estimate (calculated by its Engineer through the API), opened as the Lead of the test, with the Send back button on and its script live. */
async function openedPrepared(
  page: Page,
  testInfo: Parameters<typeof preparedEstimate>[1],
) {
  const prepared = await preparedEstimate(page, testInfo);
  const response = await page.goto(`/estimates/${prepared.code}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `Estimate ${prepared.code}`,
  );
  await expect(badgeOf(page)).toContainText("Prepared");
  await expect(sendBackButton(page)).toBeEnabled();
  await waitUntilHydrated(page, "#review-send-back");
  return prepared;
}

async function openDialog(page: Page, code: string): Promise<Locator> {
  await sendBackButton(page).click();
  const dialog = dialogOf(page, code);
  await expect(dialog).toBeVisible();
  return dialog;
}

/** What has keyboard focus now: the element's tag, id, role, accessible name and place. Read in the page, and it moves nothing. */
const reading = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el === null)
      return {
        tag: "none",
        id: "",
        role: "",
        name: "",
        text: "",
        inMain: false,
        isSkipLink: false,
      };
    const implicitRoles: Record<string, string> = {
      A: el.hasAttribute("href") ? "link" : "",
      BUTTON: "button",
      INPUT: "textbox",
      TEXTAREA: "textbox",
      SELECT: "combobox",
      SUMMARY: "button",
      MAIN: "main",
      H1: "heading",
      BODY: "",
    };
    const labelledBy = (el.getAttribute("aria-labelledby") ?? "")
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    const labels =
      "labels" in el
        ? Array.from((el as HTMLInputElement).labels ?? [])
            .map((label) => label.textContent?.trim() ?? "")
            .join(" ")
        : "";
    const text = (el.textContent ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 40);
    return {
      tag: el.tagName,
      id: el.id,
      role: el.getAttribute("role") ?? implicitRoles[el.tagName] ?? "",
      name:
        (el.getAttribute("aria-label") ?? "") || labelledBy || labels || text,
      text,
      inMain: el.closest("main#main") !== null,
      isSkipLink: el.matches('a[href="#main"]'),
    };
  });

/** Reads what has focus now (BODY means focus was lost), presses Tab once, reads where it landed, and prints the line QA reads from the log. */
async function readFirstTab(page: Page, label: string) {
  const active = await reading(page);
  await page.keyboard.press("Tab");
  const firstTab = await reading(page);
  // eslint-disable-next-line no-console -- the reading of DEF-168 (the first Tab after a send-back), read from the CI log
  console.log(
    `DEF-168 READING ${label} width=${String(page.viewportSize()?.width)} active=${JSON.stringify(active)} firstTab=${JSON.stringify(firstTab)}`,
  );
  return { active, firstTab };
}

test.describe("DEF-168: where the first Tab lands after a send-back", () => {
  test("after a good send-back the first Tab does not land on the skip link and lands inside main", async ({
    page,
  }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(dialog).toHaveCount(0);
    await expect(badgeOf(page)).toContainText("Draft");
    // The page is drawn again: its way on is Recalculate.
    await expect(page.locator("#review-calculate")).toHaveText("Recalculate");
    expect(await readEstimateState(owner.id)).toEqual({
      status: "DRAFT",
      calculations: 1,
    });

    const { firstTab } = await readFirstTab(page, "good-send-back");
    // The trigger of SC 2.4.3: red means the first Tab restarted at the top of the page.
    expect(firstTab.isSkipLink, "the first Tab landed on the skip link").toBe(
      false,
    );
    expect(
      firstTab.inMain,
      "the first Tab landed outside main (top bar, or the document)",
    ).toBe(true);
  });

  test("after the 409 redraw (approved in another window) the first Tab does not land on the skip link and lands inside main", async ({
    page,
  }, testInfo) => {
    const { code, owner } = await openedPrepared(page, testInfo);
    const dialog = await openDialog(page, code);
    // The same Lead presses Approve and lock in another window: the estimate is Approved.
    expect(await approveThroughTheApi(page, owner.id)).toBe(200);
    await reasonOf(dialog).fill(REASON);
    await submitOf(dialog).click();
    await expect(page.locator("#review-approved-notice")).toBeVisible();
    await expect(dialog).toHaveCount(0);

    const { firstTab } = await readFirstTab(page, "409-redraw");
    expect(firstTab.isSkipLink, "the first Tab landed on the skip link").toBe(
      false,
    );
    expect(
      firstTab.inMain,
      "the first Tab landed outside main (top bar, or the document)",
    ).toBe(true);
  });
});
