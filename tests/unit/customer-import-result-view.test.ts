import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PasswordForm } from '@/components/features/masters/customer-import-confirm-dialog';
import { resultWords } from '@/components/features/masters/customer-import-confirm-texts';
import { CustomerImportResultView } from '@/components/features/masters/customer-import-result-view';
import { Dialog } from '@/components/ui/dialog';
import type { ConfirmState } from '@/components/features/masters/use-customer-import';
import type { CustomerImportPreview, ImportPreviewRow } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';

/**
 * The result step of SCR-28 and the password dialog's form, rendered to markup (STORY-14.03 AC-3, AC-8; ux-spec 0.45; the mock-up states "Result: done", "Result: some skipped", "Result shown again", "Password at
 * Confirm", "Wrong password", "Too many wrong passwords" and "Importing"). Every name, Code and number is invented.
 */

const TOTALS = {
  rowsRead: 20,
  toAdd: 5,
  toUpdate: 5,
  toRestore: 2,
  noChange: 2,
  problemRows: 6,
  rowsWithWarnings: 5,
  clearedFields: 4,
  customersWithClearedFields: 2,
  removedNumbers: 4,
  customersWithRemovedNumbers: 2,
  spellingChanges: 1,
};

const restoreRow = (excelRow: number, shortName: string, ratesDiffer: number, spellingChange: { from: string; to: string } | null): ImportPreviewRow => ({
  kind: 'restore',
  excelRow,
  shortName,
  name: `Example ${shortName} Ltd`,
  storedName: `Example ${shortName} Ltd`,
  warnings: [],
  spellingChange,
  changes: [{ field: 'country', before: null, after: '123456', cleared: false }],
  phones: { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false },
  clearedFields: 0,
  ratesDiffer,
});

const PREVIEW: CustomerImportPreview = {
  version: 2,
  token: 'invented.token',
  previewId: '22222222-2222-4222-8222-222222222222',
  previewedAt: '2026-12-14T10:00:00.000Z',
  expiresAt: '2026-12-14T10:30:00.000Z',
  totals: TOTALS,
  howRead: { ignoredColumns: [], shortNameReadAsCode: false },
  rows: [restoreRow(6, 'EXSPRING', 2, null), restoreRow(7, 'ExLathe', 0, { from: 'EXLATHE', to: 'ExLathe' })],
};

const APPLIED = { added: 5, updated: 4, restored: 2, noChange: 2, skipped: 7, clearedFields: 2, removedNumbers: 3, rowsWithWarnings: 1 };
const RESULT: CustomerImportResult = {
  version: 2,
  replayed: false,
  previewId: PREVIEW.previewId,
  fileName: 'example-customers.xlsx',
  previewed: { toAdd: 5, toUpdate: 5, restored: 2, noChange: 2, problemRows: 6, clearedFields: 4, removedNumbers: 4 },
  applied: APPLIED,
  added: [{ excelRow: 2, shortName: 'EXGEAR', name: 'Example Gears Pvt Ltd' }],
  restored: [
    { excelRow: 6, shortName: 'EXSPRING', name: 'Example Springs Ltd' },
    { excelRow: 7, shortName: 'ExLathe', name: 'Example Lathes Pvt Ltd' },
  ],
  skipped: [
    { excelRow: 9, shortName: 'EXBOLT', name: 'Example Bolts Co', reasons: [{ code: 'P11', column: 'Customer Code' }] },
    { excelRow: 16, shortName: null, name: 'Example Seals Ltd', reasons: [{ code: 'P01', column: 'Customer Code' }] },
    { excelRow: 18, shortName: 'EXRELAY', name: 'Example Relays Ltd', reasons: [{ code: 'P09', column: 'Email', several: true }], emailCell: 'sales@example.invalid; stores@example.invalid' },
  ],
  warnings: [{ excelRow: 7, shortName: 'ExLathe', code: 'W03', column: 'Country' }],
};

const html = (result: CustomerImportResult, more: { downloadedFileName?: string | null } = {}) =>
  renderToStaticMarkup(createElement(CustomerImportResultView, { result, preview: PREVIEW, onChooseAnother: () => undefined, ...more }));

describe('the words of the result notice (ux-spec 0.45)', () => {
  it('"Import finished." in green when nothing was skipped, with the groups and the matched customers', () => {
    expect(resultWords({ added: 5, updated: 5, restored: 2, noChange: 2, skipped: 0 })).toEqual({
      title: 'Import finished.',
      text: '12 customers were saved: 5 added, 5 updated and 2 brought back. 2 customers already matched the file. The changes are in the audit log.',
      tone: 'success',
    });
  });

  it('"Import finished. 7 rows were skipped." in amber with the way on', () => {
    expect(resultWords({ added: 5, updated: 4, restored: 2, noChange: 2, skipped: 7 })).toEqual({
      title: 'Import finished. 7 rows were skipped.',
      text: '11 customers were saved: 5 added, 4 updated and 2 brought back. 2 customers already matched the file. Fix the skipped rows in your file and import it again: rows that are already saved will show as no change. The changes are in the audit log.',
      tone: 'warn',
    });
  });

  it('says one row and one customer in the singular, and says so when nothing was saved', () => {
    expect(resultWords({ added: 1, updated: 0, restored: 0, noChange: 1, skipped: 1 }).title).toBe('Import finished. 1 row was skipped.');
    expect(resultWords({ added: 1, updated: 0, restored: 0, noChange: 1, skipped: 0 }).text).toContain('1 customer was saved');
    expect(resultWords({ added: 0, updated: 0, restored: 0, noChange: 3, skipped: 2 }).text).toContain('No customer was changed.');
  });
});

describe('the result step', () => {
  const markup = html(RESULT);

  it('has a heading that can take focus, the amber notice and the five tiles with the applied numbers', () => {
    expect(markup).toMatch(/<h2[^>]*tabindex="-1"[^>]*>Result<\/h2>/);
    expect(markup).toContain('Import finished. 7 rows were skipped.');
    for (const label of ['Added', 'Updated', 'Brought back', 'No change', 'Skipped']) expect(markup).toContain(`>${label}<`);
  });

  it('shows the applied totals beside the previewed ones, with Lower and Higher where they differ', () => {
    expect(markup).toContain('Applied and previewed');
    for (const row of ['Customers added', 'Customers updated', 'Customers brought back', 'Fields cleared', 'Phone numbers removed', 'Rows skipped']) expect(markup).toContain(row);
    // Updated 5 previewed, 4 applied: lower. Skipped 6 previewed, 7 applied: higher. Added 5 and 5: no badge.
    expect(markup.match(/Lower/g)).toHaveLength(3);
    expect(markup.match(/Higher/g)).toHaveLength(1);
  });

  it('takes all six previewed figures from the server answer and none from the preview the page holds (ADR-023 12.1)', () => {
    const wrong = { ...PREVIEW, totals: { ...TOTALS, toAdd: 901, toUpdate: 902, toRestore: 903, clearedFields: 904, removedNumbers: 905, problemRows: 906 } };
    const answer = { ...RESULT, previewed: { toAdd: 11, toUpdate: 12, restored: 13, noChange: 0, problemRows: 16, clearedFields: 14, removedNumbers: 15 } };
    const shown = renderToStaticMarkup(createElement(CustomerImportResultView, { result: answer, preview: wrong, onChooseAnother: () => undefined }));
    for (const figure of [11, 12, 13, 14, 15, 16]) expect(shown).toMatch(new RegExp(`font-mono[^>]*>${String(figure)}</td>`));
    for (const figure of [901, 902, 903, 904, 905, 906]) expect(shown).not.toContain(String(figure));
  });

  it('draws the three P11 sentences in the Skipped rows card, one for each kind of change after the preview (ux-spec 0.60, 0.61)', () => {
    const skipped = [
      { excelRow: 9, shortName: 'EXBOLT', name: 'Example Bolts Co', reasons: [{ code: 'P11' as const, column: 'Customer Name', taken: true as const }] },
      { excelRow: 10, shortName: 'EXPUMP', name: 'Example Pumps Co', reasons: [{ code: 'P11' as const, column: 'Customer Code', was: 'problem' as const, now: 'add' as const }] },
      { excelRow: 11, shortName: 'EXGEAR', name: 'Example Gears Co', reasons: [{ code: 'P11' as const, column: 'Customer Code' }] },
    ];
    const shown = html({ ...RESULT, skipped });
    expect(shown).toContain('this name was taken by another customer in the meantime. Check the Customers list and import this row again.');
    expect(shown).toContain('this row was to be skipped, and it would now be added. Preview the file again and import this row.');
    expect(shown).toContain('this customer was changed or deleted in the meantime. Check the Customers list and import this row again.');
  });

  it('lists the customers added and brought back by their short names, with the rates and the spelling of a restore', () => {
    expect(markup).toContain('Customers added (1)');
    expect(markup).toContain('Each starts at the current default rates. Each is in the audit log.');
    expect(markup).toContain('EXGEAR');
    expect(markup).toContain('Customers brought back (2)');
    expect(markup).toContain('Each is in the audit log as &quot;restored by import&quot;.');
    expect(markup).toContain('2 rates differ from the defaults, as they were');
    expect(markup).toContain('Every rate at its default, as it was');
    expect(markup).toContain('Unchanged');
    expect(markup).toMatch(/Changed from <span[^>]*>EXLATHE<\/span> to <span[^>]*>ExLathe<\/span>/);
    expect(markup).toContain('Added or brought back by mistake?');
    expect(markup).toContain('Delete the customer by hand on the Customers list. Importing a copy does not delete it again.');
  });

  it('lists each skipped row with its Excel row, its Code (or Empty), its name and why, the P11 one in its own words and the e-mail cell quoted', () => {
    expect(markup).toContain('Skipped rows');
    expect(markup).toContain('Fix these rows in your file and import it again. Rows that are already saved will show as no change.');
    expect(markup).toContain('Why it was skipped');
    expect(markup).toContain('Changed after the preview: this customer was changed or deleted in the meantime. Check the Customers list and import this row again.');
    expect(markup).toContain('Customer Code is empty.');
    expect(markup).toContain('Email has more than one e-mail address (&quot;sales@example.invalid; stores@example.invalid&quot;).');
    expect(markup).toContain('>Empty<');
  });

  it('lists the rows saved with a warning, quoting the country the file gave', () => {
    expect(markup).toContain('Imported with a warning');
    expect(markup).toContain('1 row was saved as typed. Correct it in your file or on the customer&#x27;s page. Each line gives the Excel row, the Short name and the column.');
    expect(markup).toContain('Row 7, ExLathe, Country: Country is only digits (123456). Check that it is a country and not a pincode.');
  });

  it('ends with Back to customers and Import another file, and holds no download of the skipped rows (DL-748)', () => {
    expect(markup).toContain('Back to customers');
    expect(markup).toContain('Import another file');
    expect(markup).not.toMatch(/Download/i);
  });

  it('draws "If this import was wrong" only when the downloaded copy has a name (the seam of story 14.04)', () => {
    expect(markup).not.toContain('If this import was wrong');
    const withName = html(RESULT, { downloadedFileName: 'Customer-Master-2026-12-12-1430.xlsx' });
    expect(withName).toContain('If this import was wrong');
    expect(withName).toContain('Customer-Master-2026-12-12-1430.xlsx');
    expect(withName).toContain('Customers this import added or brought back stay when you import the copy. They are listed above.');
  });

  it('says first, for a repeated confirm, that this is the result of the first one', () => {
    const again = html({ ...RESULT, replayed: true });
    expect(again).toContain('This is the result of your first confirm.');
    expect(again).toContain('The import was already applied, so it was not applied again. Nothing more was changed.');
    expect(markup).not.toContain('first confirm');
  });

  it('leaves out the groups that are empty: an import that only added has no brought-back table, no skipped table and no warnings', () => {
    const quiet = html({ ...RESULT, applied: { ...APPLIED, restored: 0, skipped: 0 }, restored: [], skipped: [], warnings: [] });
    expect(quiet).not.toContain('Customers brought back (');
    expect(quiet).not.toContain('Skipped rows');
    expect(quiet).not.toContain('Imported with a warning');
    expect(quiet).toContain('Customers added (1)');
  });
});

describe("the password dialog's form (AC-3)", () => {
  /** What the lockout alert says (DEF-241, AQP-686): the server's sentence, then the one sentence every password dialog adds. Written out, not imported, so a changed sentence fails a test. */
const LOCKED_LINE = 'Too many wrong passwords. Try again in 15 minutes. Other actions that ask for your password are paused for that time too.';

const STATE: ConfirmState = { dialog: 'password', passwordError: null, locked: false, failed: false, outOfDate: false };
  const TOTALS_SHOWN = { toAdd: 5, toUpdate: 5, toRestore: 2, clearedFields: 4, removedNumbers: 4 };
  // The title and the description are parts of a Dialog and need its root; the panel itself is drawn in a portal, which the server render leaves out, so the form is rendered inside the root alone.
  const form = (state: ConfirmState) =>
    renderToStaticMarkup(createElement(Dialog, { open: true }, createElement(PasswordForm, { state, totals: TOTALS_SHOWN, onSubmit: () => undefined, onClose: () => undefined })));

  it('names what the import does and asks for the password, in a field that a password manager knows', () => {
    const markup = form(STATE);
    expect(markup).toContain('Confirm the import with your password');
    expect(markup).toContain('This import adds 5, updates 5 and brings back 2 customers, clears 4 fields and removes 4 phone numbers. Enter your password to continue.');
    expect(markup).toContain('Your password');
    expect(markup).toMatch(/autoComplete="current-password"/i);
    expect(markup).toContain('Import 12 customers');
    expect(markup).toContain('Cancel');
  });

  it('an empty password says "Enter your password.": the box is invalid, described by that sentence, and the sentence has no role (ux-spec 0.60 part 3, 0.61 part 4)', () => {
    const markup = form({ ...STATE, passwordError: 'Enter your password.' });
    const input = /<input[^>]*type="password"[^>]*>/.exec(markup)?.[0] ?? '';
    expect(input).toContain('aria-invalid="true"');
    const describedBy = /aria-describedby="([^"]+)"/.exec(input)?.[1] ?? '';
    expect(describedBy).not.toBe('');
    const message = new RegExp(`<p id="${describedBy}"([^>]*)>(.*?)</p>`, 's').exec(markup);
    expect(message?.[2]).toContain('Enter your password.');
    expect(message?.[2]?.replace(/<[^>]+>/g, '')).toBe('Enter your password.');
    // The message is not an alert: the form is drawn again for each answer, so focus on the box reads its description (the other step-up dialogs work the same way).
    expect(message?.[1]).not.toContain('role=');
    expect(markup).not.toContain('role="alert"');
  });

  it('the wrong-password message is described the same way and has no role either', () => {
    const markup = form({ ...STATE, passwordError: 'That password is not correct. Try again.' });
    const describedBy = /<input[^>]*aria-describedby="([^"]+)"/.exec(markup)?.[1] ?? '';
    expect(describedBy).not.toBe('');
    expect(markup).toMatch(new RegExp(`<p id="${describedBy}"[^>]*>(?:<svg.*?</svg>)?That password is not correct. Try again.</p>`, 's'));
    expect(markup).not.toContain('role="alert"');
  });

  it('a wrong password has its sentence under the box, marks it invalid and leaves the box empty', () => {
    const markup = form({ ...STATE, passwordError: 'That password is not correct. Try again.' });
    expect(markup).toContain('That password is not correct. Try again.');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toMatch(/<input[^>]*type="password"[^>]*value=""/);
  });

  it('a lockout turns the box off, says 15 minutes, has the muted 30-minute line and no Import button', () => {
    const markup = form({ ...STATE, passwordError: LOCKED_LINE, locked: true });
    expect(markup).toContain(LOCKED_LINE);
    expect(markup).toContain('The preview is kept for 30 minutes. If it has run out when you can try again, preview the file again.');
    expect(markup).toMatch(/<input[^>]*type="password"[^>]*disabled=""|<input[^>]*disabled=""[^>]*type="password"/);
    expect(markup).not.toContain('Import 12 customers');
  });

  it('the lockout message is the one message that keeps role="alert" (AC-2; ux-spec 0.62 part 3, DL-766): the box is off and cannot take focus, so nothing else would read it', () => {
    const markup = form({ ...STATE, passwordError: LOCKED_LINE, locked: true });
    const alerts = [...markup.matchAll(/<[a-z]+ ([^>]*role="alert"[^>]*)>(.*?)<\/p>/gs)];
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.[2]?.replace(/<[^>]+>/g, '')).toBe(LOCKED_LINE);
    // The disabled box is still described by it.
    const id = /id="([^"]+)"/.exec(alerts[0]?.[1] ?? '')?.[1] ?? '';
    expect(id).not.toBe('');
    expect(markup).toMatch(new RegExp(`<input[^>]*aria-describedby="${id}"`));
    // Neither of the other two messages has the role, so a screen reader hears each one once.
    expect(form({ ...STATE, passwordError: 'That password is not correct. Try again.' })).not.toContain('role="alert"');
    expect(form({ ...STATE, passwordError: 'Enter your password.' })).not.toContain('role="alert"');
  });

  it('the lockout sits in the one field as SCR-28 "pwlocked" draws it: the sentence under the box with the lock icon, the muted 30-minute line in the same field, and no aria-invalid on the disabled box (SQR-584-11)', () => {
    const markup = form({ ...STATE, passwordError: LOCKED_LINE, locked: true });
    // The field is the column that encloses the sentence: it is found by walking back over the divs before the alert, and it must be the form-field column (gap s-2) that also holds the label and the box.
    const alertAt = markup.indexOf('role="alert"');
    let depth = 0;
    let fieldAt = -1;
    for (const tag of [...markup.slice(0, alertAt).matchAll(/<div[\s>]|<\/div>/g)].reverse()) {
      depth += tag[0] === '</div>' ? 1 : -1;
      if (depth < 0) {
        fieldAt = tag.index;
        break;
      }
    }
    expect(fieldAt).toBeGreaterThanOrEqual(0);
    expect(markup.slice(fieldAt)).toMatch(/^<div class="flex min-w-0 flex-col gap-s-2">/);
    let end = fieldAt;
    depth = 0;
    for (const tag of markup.slice(fieldAt).matchAll(/<div[\s>]|<\/div>/g)) {
      depth += tag[0] === '</div>' ? -1 : 1;
      if (depth === 0) {
        end = fieldAt + tag.index + tag[0].length;
        break;
      }
    }
    const field = markup.slice(fieldAt, end);
    expect(field).toContain('<label');
    const input = /<input[^>]*type="password"[^>]*>/.exec(field)?.[0] ?? '';
    expect(input).toContain('disabled=""');
    expect(input).toContain('aria-describedby=');
    expect(markup).not.toMatch(/aria-invalid=/);
    // The alert, with the lock icon, and the muted line are in that field, after the box.
    const alert = /<p [^>]*role="alert"[^>]*>(.*?)<\/p>/s.exec(field);
    expect(alert?.[1]).toContain('lucide-lock');
    expect(alert?.[1]).not.toContain('lucide-circle-alert');
    expect(field.indexOf('role="alert"')).toBeGreaterThan(field.indexOf('<input'));
    expect(field).toContain('The preview is kept for 30 minutes. If it has run out when you can try again, preview the file again.');
    expect(markup.match(/role="alert"/g)).toHaveLength(1);
  });

  it('importing turns the box and Cancel off, says it is working and names the button "Importing"', () => {
    const markup = form({ ...STATE, dialog: 'importing' });
    expect(markup).toContain('Importing 12 customers. Please wait.');
    expect(markup).toContain('Importing');
    expect(markup).toContain('aria-busy="true"');
    expect((markup.match(/disabled=""/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
