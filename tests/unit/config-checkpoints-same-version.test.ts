import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { sameVersionCheckpoint } from '@/components/features/config/checkpoints-same-version';
import { SaveForm } from '@/components/features/config/checkpoints-screen';
import type { SaveCheckpoint } from '@/components/features/config/use-save-checkpoint';
import { sameVersionNotice, VERSION_HELP, VERSION_HELP_MASTER_DATA, VERSION_HELP_START } from '@/components/features/config/checkpoints-texts';
import type { CheckpointRow, CurrentVersion } from '@/lib/config/checkpoints-client';

/**
 * AQP-528 (DL-528): SCR-21 "Same version already saved" without a browser. The rule that shows the notice (every hidden case, and the first row in list order that names the current version), the two texts, and where
 * they sit in the save form (the order, the roles, `aria-describedby`). The words are written out here from the UX spec, not imported, so a changed sentence fails a test. The long name at 360, 768 and 1366 px and axe
 * are `tests/e2e/checkpoints.spec.ts`. Every name is invented.
 */

const row = (id: number, name: string, versionNumber: number, savedBy: string | null = 'Invented Admin'): CheckpointRow => ({
  id: `00000000-0000-4000-8000-0ddd${String(id).padStart(8, '0')}`,
  name,
  versionId: `00000000-0000-4000-8000-0ccc${String(versionNumber).padStart(8, '0')}`,
  versionNumber,
  savedAt: '2026-11-01T11:30:00.000Z',
  savedBy,
});

const CURRENT: CurrentVersion = { number: 9, savedBy: 'Invented Admin', savedAt: '2026-11-02T06:00:00.000Z', estimatesInUse: 3 };
const ON_NINE = row(3, 'Invented After Rework', 9);
const ON_SEVEN = row(2, 'Invented Before Insert', 7);
const SEED = row(1, 'Original configuration', 1, null);

const read = (overrides: Partial<Parameters<typeof sameVersionCheckpoint>[0]> = {}) =>
  sameVersionCheckpoint({ status: 'ready', rows: [ON_NINE, ON_SEVEN, SEED], current: CURRENT, ...overrides });

describe('AC-1: the notice names the first listed checkpoint on the current version', () => {
  it('names a checkpoint on the current version, and the current version', () => {
    expect(read()).toEqual({ name: 'Invented After Rework', number: 9 });
  });

  it('names the FIRST such row in list order when several are on the current version (the list is newest first, so the newest), and does not sort', () => {
    const older = row(4, 'Invented Older Same Version', 9);
    const newer = row(5, 'Invented Newer Same Version', 9);
    expect(read({ rows: [newer, older, ON_SEVEN] })?.name).toBe('Invented Newer Same Version');
    // List order, not alphabetical and not by time: the row that comes first wins.
    expect(read({ rows: [older, newer] })?.name).toBe('Invented Older Same Version');
  });

  it('counts the seed checkpoint (saved by no person) when it names the current version', () => {
    expect(read({ rows: [ON_SEVEN, SEED], current: { ...CURRENT, number: 1 } })).toEqual({ name: 'Original configuration', number: 1 });
  });

  it('names a checkpoint that is not first in the list when only a later row is on the current version', () => {
    expect(read({ rows: [ON_SEVEN, ON_NINE] })?.name).toBe('Invented After Rework');
  });

  it('passes the name as listed: not trimmed, not shortened, not changed', () => {
    const long = 'x'.repeat(100);
    expect(read({ rows: [row(6, long, 9)] })?.name).toBe(long);
  });
});

describe('AC-3: the notice is hidden in every other case', () => {
  it('is hidden when no listed checkpoint is on the current version', () => {
    expect(read({ rows: [ON_SEVEN, SEED] })).toBeNull();
  });

  it('is hidden while the list is read (the first read, and the read after every save or revert)', () => {
    expect(read({ status: 'loading' })).toBeNull();
  });

  it('is hidden on an error, even with the rows of the last good read still on screen', () => {
    expect(read({ status: 'error' })).toBeNull();
  });

  it('is hidden before the first read has brought the rows or the current version', () => {
    expect(read({ rows: null })).toBeNull();
    expect(read({ current: null })).toBeNull();
    expect(read({ status: 'loading', rows: null, current: null })).toBeNull();
  });

  it('is hidden for an empty list', () => {
    expect(read({ rows: [] })).toBeNull();
  });
});

describe('AC-1, AC-4: the words', () => {
  it('says what has not changed, names the checkpoint in straight double quotes and both versions in numbers without separators', () => {
    expect(sameVersionNotice('Invented After Rework', 9)).toBe(
      'The fields and formulas have not changed since checkpoint "Invented After Rework" (version 9). A new checkpoint will name version 9 too.',
    );
    expect(sameVersionNotice('Invented', 1234)).toBe('The fields and formulas have not changed since checkpoint "Invented" (version 1234). A new checkpoint will name version 1234 too.');
  });

  it('never says "Nothing has changed" (DL-528 (B): master data, users and estimates can change without a new version)', () => {
    expect(sameVersionNotice('Invented', 9).toLowerCase()).not.toContain('nothing has changed');
    expect(VERSION_HELP.toLowerCase()).not.toContain('nothing has changed');
  });

  it('gives one help line of two sentences, the second kept apart so CR-03 can replace it', () => {
    expect(VERSION_HELP_START).toBe('A new version is made only when a formula is changed, a field is added or deleted, or you revert.');
    expect(VERSION_HELP_MASTER_DATA).toBe('Master data, such as process rates, materials and exchange rates, is not part of a checkpoint, so a revert does not change it.');
    expect(VERSION_HELP).toBe(`${VERSION_HELP_START} ${VERSION_HELP_MASTER_DATA}`);
  });
});

const save = (overrides: Partial<SaveCheckpoint> = {}): SaveCheckpoint => ({
  name: '',
  setName: () => undefined,
  error: null,
  notice: null,
  saving: false,
  inputRef: { current: null },
  submit: () => Promise.resolve(),
  ...overrides,
});

const render = (props: { readonly sameVersion?: { name: string; number: number } | null; readonly save?: SaveCheckpoint } = {}): string =>
  renderToStaticMarkup(createElement(SaveForm, { save: props.save ?? save(), sameVersion: props.sameVersion ?? null }));

/** Static markup writes a double quote as &quot;. */
const NOTICE = 'The fields and formulas have not changed since checkpoint "Invented After Rework" (version 9). A new checkpoint will name version 9 too.'.replaceAll('"', '&quot;');
const HELP = 'A new version is made only when a formula is changed, a field is added or deleted, or you revert. Master data, such as process rates, materials and exchange rates, is not part of a checkpoint, so a revert does not change it.';
const SAVE_HINT = 'A checkpoint names the configuration as it is now. It never changes an estimate.';

describe('AC-2, AC-4: where the help line and the notice sit in the save form', () => {
  it('always shows the help line, one paragraph, with an id the field names after its own hint', () => {
    const html = render();
    expect(html.match(new RegExp(`<p id="checkpoint-name-help"[^>]*>${HELP}</p>`))).not.toBeNull();
    expect(html).toContain('aria-describedby="checkpoint-name-hint checkpoint-name-help"');
    expect(html).not.toContain('role="status"');
  });

  it('draws, top to bottom, the label, the field, the existing hint, the help line, the notice and the button', () => {
    const html = render({ sameVersion: { name: 'Invented After Rework', number: 9 } });
    const order = ['<label', '<input', SAVE_HINT, HELP, NOTICE, '<button'].map((part) => html.indexOf(part));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('shows the notice as a polite status, not an alert, with no title, no button of its own and nothing focusable', () => {
    const html = render({ sameVersion: { name: 'Invented After Rework', number: 9 } });
    const notice = html.match(/<div data-slot="alert"[^>]*role="status"[^>]*>.*?<\/div><\/div>/)?.[0] ?? '';
    expect(notice).toContain(NOTICE);
    expect(notice).not.toContain('role="alert"');
    expect(notice).not.toContain('data-slot="alert-title"');
    expect(notice).not.toMatch(/<button|tabindex|href=/);
    expect(notice).toContain('border-info-line');
    expect(notice).not.toContain('danger');
    expect(html.match(/role="status"/g)).toHaveLength(1);
  });

  it('shows no notice when the rule gives none, and keeps the help line', () => {
    const html = render({ sameVersion: null });
    expect(html).not.toContain(NOTICE);
    expect(html).not.toContain('role="status"');
    expect(html).toContain(HELP);
  });

  it('keeps Save and the request unchanged: the button is the same with and without the notice', () => {
    const button = (html: string): string => html.match(/<button[^>]*>.*?<\/button>/)?.[0] ?? '';
    const withNotice = button(render({ sameVersion: { name: 'Invented After Rework', number: 9 } }));
    // The server draws every submit button held until its form is hydrated (DEF-205), so `disabled` is in both; the notice adds nothing to it, and the browser test judges the enabled button.
    expect(withNotice).toContain('type="submit"');
    expect(withNotice).toBe(button(render()));
  });

  it('puts the field error after the help line and before the notice, and the field names hint, help and error in that order', () => {
    const html = render({ save: save({ error: 'Enter a name for this checkpoint.' }), sameVersion: { name: 'Invented After Rework', number: 9 } });
    const order = [SAVE_HINT, HELP, 'Enter a name for this checkpoint.', NOTICE].map((part) => html.indexOf(part));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain('aria-describedby="checkpoint-name-hint checkpoint-name-help checkpoint-name-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('id="checkpoint-name-error"');
  });

  it('has no error line and no aria-invalid when there is no error', () => {
    const html = render();
    expect(html).not.toContain('checkpoint-name-error');
    expect(html).not.toContain('aria-invalid="');
  });
});
