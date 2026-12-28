import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The deadline time of the assign and reassign screens as the time field draws it (AQP-524, DL-525): three spinbuttons (hours, minutes, AM or PM) named after the field's label, and a hidden input that holds the
 * 24-hour "HH:mm" the form keeps. A test types the time as a person does, and reads the value back from the hidden input. Nothing here imports server code, so a Playwright spec may import it.
 */

const LABEL = 'Deadline time';

/** The hours box: the one the label's `for` names. */
export const deadlineHours = (page: Page): Locator => page.getByRole('spinbutton', { name: `${LABEL}, hours` });

/** The minutes box. */
export const deadlineMinutes = (page: Page): Locator => page.getByRole('spinbutton', { name: `${LABEL}, minutes` });

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * Types a 24-hour "HH:mm" into the field: the hours and minutes with two digits each (a leading 0 where needed, so each box moves on by itself) and the letter A or P for AM or PM. The first box is focused (its text is selected on
 * focus), not clicked, so the typed digits replace what is there.
 */
export async function fillDeadlineTime(page: Page, time: string): Promise<void> {
  const [hours24, minutes] = time.split(':').map(Number);
  if (hours24 === undefined || minutes === undefined || Number.isNaN(hours24) || Number.isNaN(minutes)) throw new Error(`"${time}" is not an HH:mm time.`);
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  await deadlineHours(page).focus();
  await page.keyboard.type(`${two(hours12)}${two(minutes)}${hours24 >= 12 ? 'P' : 'A'}`);
}

/** The 24-hour value the form holds for the field (`''` for none). */
export async function expectDeadlineTime(page: Page, time: string): Promise<void> {
  await expect(page.locator('input[name="deadlineTime"]')).toHaveValue(time);
}
