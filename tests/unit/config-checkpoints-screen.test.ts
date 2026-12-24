import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { SaveForm } from '@/components/features/config/checkpoints-screen';
import { CheckpointsList } from '@/components/features/config/checkpoints-table';
import {
  CHOOSE_ANOTHER_NAME,
  DELETED_CHECKPOINTS_LINK,
  DO_NOT_SAVE,
  NOTHING_SAVED,
  KEEP_LABEL,
  PASSWORD_HINT,
  PASSWORD_LABEL,
  REVERT_EFFECTS,
  REVERT_LABEL,
  revertLead,
  revertTitle,
  SAME_STATE_TITLE,
  sameStateSentence,
  SAVE_ANYWAY,
  SAVE_HINT,
  VERSION_HELP,
} from '@/components/features/config/checkpoints-texts';
import { DELETED_CHECKPOINTS_PATH } from '@/lib/config/checkpoint';
import type { SaveCheckpoint } from '@/components/features/config/use-save-checkpoint';
import type { CheckpointRow } from '@/lib/config/checkpoints-client';
import { revertedMessage } from '@/lib/config/checkpoint';

/**
 * STORY-08.06 AC-3 and AC-10 without a browser: what SCR-21 draws from the rows the server sends (the columns, the Revert on every row but the current one, the seed checkpoint with no person, the table in its own named
 * region and a card for each row) and the revert dialog's states (what a revert does, the password, the notices). The words are written out here from the UX spec and the story, not imported from the product, so a
 * changed sentence fails a test. The layouts at 360, 768 and 1366 px, axe, focus and the keyboard are `tests/e2e/checkpoints.spec.ts`. Every name is invented.
 */

const row = (overrides: Partial<CheckpointRow> = {}): CheckpointRow => ({
  id: '00000000-0000-4000-8000-0ddd00000002',
  name: 'Invented Before Insert',
  versionId: '00000000-0000-4000-8000-0ccc00000007',
  versionNumber: 7,
  savedAt: '2026-11-01T11:30:00.000Z',
  savedBy: 'Invented Admin',
  kind: 'MANUAL',
  scope: 'configuration-and-masters',
  current: false,
  protected: false,
  ...overrides,
});

const ROWS: ReadonlyArray<CheckpointRow> = [
  row({ id: '00000000-0000-4000-8000-0ddd00000003', name: 'Invented Current', versionNumber: 9, current: true }),
  row({ id: '00000000-0000-4000-8000-0ddd00000004', name: 'Invented Automatic', versionNumber: 9, kind: 'AUTO_BEFORE_REVERT' }),
  row(),
  row({ id: '00000000-0000-4000-8000-0ddd00000001', name: 'Original configuration', versionNumber: 1, savedAt: '2026-10-20T04:30:00.000Z', savedBy: null, scope: 'configuration-only', protected: true }),
];

const render = (props: Partial<Parameters<typeof CheckpointsList>[0]> = {}): string =>
  renderToStaticMarkup(createElement(CheckpointsList, { rows: ROWS, onRevert: () => undefined, pressedRowId: null, ...props }));

describe('AC-3: the table (mock-up SCR-21)', () => {
  it('heads the table Checkpoint and Saved, with an action column named for a screen reader, in a named, focusable, scrollable region, and has no "What it holds" column', () => {
    const html = render();
    for (const heading of ['Checkpoint', 'Saved']) expect(html).toContain(`>${heading}</th>`);
    expect(html).not.toContain('What it holds');
    expect(html).toContain('<span class="sr-only">Actions</span>');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Saved checkpoints, scrollable"');
    expect(html).toContain('tabindex="0"');
  });

  it('shows each row with its name, time in IST, person and configuration version', () => {
    const html = render();
    expect(html).toContain('Invented Before Insert');
    expect(html).toContain('01/11/2026, 17:00 IST');
    expect(html).toContain('by Invented Admin');
    expect(html).toContain('Configuration version 7');
  });

  it('shows the original checkpoint as made when the portal was installed, with its date under it, and no "by" line and no hidden words about a person (ux-spec 0.88)', () => {
    const html = render();
    expect(html).toContain('Made when the portal was installed');
    expect(html).toContain('20/10/2026, 10:00 IST');
    expect(html).not.toContain('No person');
    // The card's line ends with the time: nothing follows it for this row, and the table cell holds the time under the words.
    expect(html).toContain('Saved Made when the portal was installed, 20/10/2026, 10:00 IST</p>');
    expect(html).toMatch(/<span>Made when the portal was installed<\/span><div class="[^"]*">20\/10\/2026, 10:00 IST<\/div>/);
    expect(html).not.toContain('—');
  });

  it('also draws a card for each checkpoint, for a phone, with the same words', () => {
    const html = render();
    expect(html).toContain('<ul aria-label="Saved checkpoints"');
    expect(html.match(/<li /g)).toHaveLength(ROWS.length);
    expect(html).toContain('Saved Made when the portal was installed, 20/10/2026, 10:00 IST');
  });
});

describe('AC-C32-2: the tags and the Revert come from the server\'s flags, and the screen compares nothing', () => {
  it('tags the row the server says is Current, and draws no Revert on it, whatever its version number is', () => {
    const html = render({ rows: [row({ name: 'Invented Flagged', versionNumber: 3, current: true }), row({ id: '00000000-0000-4000-8000-0ddd00000009', name: 'Invented Same Number', versionNumber: 3 })] });
    expect(html.match(/>Current</g)).toHaveLength(2);
    expect(html).not.toContain('Revert<span class="sr-only"> to Invented Flagged</span>');
    expect(html).toContain('Revert<span class="sr-only"> to Invented Same Number</span>');
  });

  it('draws Revert, named for the checkpoint, on every other row (once in the table and once in the card)', () => {
    const html = render();
    expect(html.match(/>Revert</g)).toHaveLength(3 * 2);
    expect(html).toContain('Revert<span class="sr-only"> to Invented Before Insert</span>');
    expect(html).toContain('Revert<span class="sr-only"> to Original configuration</span>');
    expect(html).toContain('Revert<span class="sr-only"> to Invented Automatic</span>');
    expect(html).not.toContain('Revert<span class="sr-only"> to Invented Current</span>');
  });

  it('tags an automatic checkpoint "Automatic" and the original one "Always kept" (with its title), and nothing else', () => {
    const html = render();
    expect(html.match(/>Automatic</g)).toHaveLength(2);
    expect(html.match(/>Always kept</g)).toHaveLength(2);
    expect(html).toContain('title="The original configuration is always kept"');
    expect(render({ rows: [row()] })).not.toMatch(/>(Current|Automatic|Always kept)</);
  });

  it('marks each Revert for the opener that returns focus to it: data-action, and the row\'s data-item-id', () => {
    const html = render();
    expect(html).toContain('data-action="revert"');
    expect(html).toContain('data-item-id="00000000-0000-4000-8000-0ddd00000002"');
    expect(html).toContain('aria-haspopup="dialog"');
  });

  it('keeps the pressed row\'s Revert busy while the dialog\'s code loads, and no other', () => {
    const html = render({ pressedRowId: ROWS[2]?.id ?? null });
    expect(html.match(/aria-busy="true"/g)).toHaveLength(2);
  });
});

describe('AC-C32-4: the words of the same-state warning (the screen is drawn in the browser, tests/e2e/checkpoints.spec.ts)', () => {
  it('says "are the same as", names the earlier checkpoint and asks about the new name, and has the two buttons of the mock-up', () => {
    expect(SAME_STATE_TITLE).toBe('This state already has a checkpoint.');
    expect(sameStateSentence('After rework column', 'Quote batch 12')).toBe('The fields, formulas and master data are the same as in checkpoint "After rework column". Save "Quote batch 12" anyway?');
    expect([SAVE_ANYWAY, DO_NOT_SAVE]).toEqual(['Save anyway', 'Do not save']);
  });

  it('the help line says that a checkpoint also holds the master data, and that a change to it makes no version', () => {
    expect(VERSION_HELP).toBe(
      "A new version is made only when a formula is changed, a field is added or deleted, or you revert. A checkpoint also holds the master data: process rates, materials, exchange rates, the Treatment / Color list and each customer's own rates. A change to master data does not make a new version.",
    );
    expect(SAVE_HINT).toBe('A checkpoint saves the configuration and the master data as they are now. It never changes an estimate.');
  });
});

describe('DL-959: a refused name is a danger notice above the form, with the link only for a name in Deleted checkpoints (ux-spec 0.87)', () => {
  const form = (overrides: Partial<SaveCheckpoint>): string =>
    renderToStaticMarkup(
      createElement(SaveForm, {
        save: { name: 'Invented name', setName: () => undefined, error: null, nameRefusal: null, notice: null, sameState: null, saving: false, inputRef: { current: null }, submit: () => Promise.resolve(), dismissSameState: () => undefined, ...overrides },
      }),
    );

  it('has the words of the mock-up', () => {
    expect([CHOOSE_ANOTHER_NAME, NOTHING_SAVED, DELETED_CHECKPOINTS_LINK]).toEqual(['Choose a different name.', 'Nothing was saved.', 'Open Deleted checkpoints']);
  });

  it('draws no notice and no link while the name is not refused', () => {
    const html = form({});
    expect(html).not.toContain('Choose a different name.');
    expect(html).not.toContain('Open Deleted checkpoints');
  });

  it('draws the notice, the sentence under the field and no link for a name in the list', () => {
    const html = form({ error: 'A checkpoint with this name already exists. Names must be unique.', nameRefusal: { inDeleted: false } });
    expect(html).toContain('role="alert"');
    expect(html).toContain('Choose a different name.');
    expect(html).toContain('Nothing was saved.');
    expect(html).toContain('A checkpoint with this name already exists. Names must be unique.');
    expect(html).toContain('aria-invalid="true"');
    expect(html).not.toContain('Open Deleted checkpoints');
  });

  it('draws the link to Deleted checkpoints when the server said the name is there, whatever the sentence says', () => {
    const html = form({ error: 'Another sentence.', nameRefusal: { inDeleted: true } });
    expect(html).toContain('Open Deleted checkpoints');
    expect(html).toContain(`href="${DELETED_CHECKPOINTS_PATH}"`);
  });

  it('draws no link for the words of Deleted checkpoints when the server did not say deleted', () => {
    expect(form({ error: 'A checkpoint with this name is in Deleted checkpoints.', nameRefusal: { inDeleted: false } })).not.toContain('Open Deleted checkpoints');
  });
});

describe('AC-10: the words of the revert dialog (its states, focus and keys are tests/e2e/checkpoints.spec.ts: the dialog is a portal, which static markup does not draw)', () => {
  it('titles the dialog with the name of the checkpoint, or with the version when it has none (the undo)', () => {
    expect(revertTitle('Invented Before Insert', 7)).toBe('Revert to "Invented Before Insert"?');
    expect(revertTitle(null, 8)).toBe('Revert to version 8?');
  });

  it('says that it makes a new version that is a copy of the target', () => {
    expect(revertLead(7, 10)).toBe('This makes a new configuration version (version 10) that is a copy of version 7.');
  });

  it('says what a revert does, in four sentences: estimate data untouched, approved estimates keep theirs, a draft uses the new layout, it can be undone', () => {
    expect(REVERT_EFFECTS).toEqual([
      'Estimate data is not touched.',
      'Approved estimates keep the layout and values they were approved with.',
      'A draft estimate uses the reverted layout from its next calculation.',
      'You can undo it: the version you are on now stays in the history.',
    ]);
  });

  it('labels the password, hints what it is, and offers the safe choice first', () => {
    expect([PASSWORD_LABEL, PASSWORD_HINT, KEEP_LABEL, REVERT_LABEL]).toEqual(['Your password', 'The password you sign in with. A revert is checked with it each time.', 'Keep the current version', 'Revert']);
  });
});

describe('AC-7: the success words', () => {
  it('reads "Reverted to version 7. This is now configuration version 9."', () => {
    expect(revertedMessage(7, 9)).toBe('Reverted to version 7. This is now configuration version 9.');
  });
});
