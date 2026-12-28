import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { CheckpointsScreen, SaveForm } from '@/components/features/config/checkpoints-screen';
import { CheckpointsList } from '@/components/features/config/checkpoints-table';
import {
  CHECKPOINTS_META_DESCRIPTION,
  CHOOSE_ANOTHER_NAME,
  DELETED_CHECKPOINTS_LINK,
  DO_NOT_SAVE,
  NOTHING_SAVED,
  SAME_STATE_TITLE,
  sameStateSentence,
  SAVE_ANYWAY,
  SAVE_HINT,
  SAVE_UNCONFIRMED,
  SAVE_UNCONFIRMED_TITLE,
  VERSION_HELP,
} from '@/components/features/config/checkpoints-texts';
import { DELETED_CHECKPOINTS_PATH } from '@/lib/config/checkpoint';
import type { SaveCheckpoint } from '@/components/features/config/use-save-checkpoint';
import type { CheckpointRow } from '@/lib/config/checkpoints-client';

/**
 * STORY-08.06 AC-3 and AC-10 and AQP-674 AC-C35-5 without a browser: what SCR-21 draws from the rows the server sends (the columns, the marks, the Revert on every row but the Current one, the original checkpoint with no person,
 * the table in its own named region and a card for each row). The revert dialog's states and the notice after a revert are `config-revert-dialog.test.ts`. The words are written out here from the UX spec and the story, not
 * imported from the product, so a changed sentence fails a test. The layouts at 375, 768 and 1280 px, axe, focus and the keyboard are `tests/e2e/checkpoints.spec.ts`. Every name is invented.
 */

// The page as it is drawn once the current configuration has arrived: the read is the browser's, so the hook that holds it answers here.
vi.mock('@/components/features/config/use-checkpoint-data', () => ({
  useCheckpointData: () => ({
    status: 'ready',
    rows: [],
    current: { number: 9, savedAt: '2026-11-02T06:00:00.000Z', savedBy: 'Invented Admin', estimatesInUse: 3 },
    read: () => Promise.resolve(),
    refresh: () => Promise.resolve(),
  }),
}));

// The notice after a save is the save hook's: the test gives it one, and otherwise the hook is the product's own.
const saveHook = vi.hoisted(() => ({ notice: null as { tone: 'success' | 'danger'; text: string } | null }));
vi.mock('@/components/features/config/use-save-checkpoint', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/features/config/use-save-checkpoint')>();
  return {
    ...actual,
    useSaveCheckpoint: (inputs: Parameters<typeof actual.useSaveCheckpoint>[0]) => {
      const save = actual.useSaveCheckpoint(inputs);
      return saveHook.notice === null ? save : { ...save, notice: saveHook.notice };
    },
  };
});
// The page's metadata is read from the page itself; its server parts are not needed for that.
vi.mock('@/server/composition', () => new Proxy({}, { get: (_target, name) => (name === 'then' ? undefined : () => ({})) }));

const row = (overrides: Partial<CheckpointRow> = {}): CheckpointRow => ({
  id: '00000000-0000-4000-8000-0ddd00000002',
  name: 'Invented Before Insert',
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

describe('STD-01 of the CR-03 review: the page says that a checkpoint holds the master data (mock-up SCR-21)', () => {
  const html = renderToStaticMarkup(createElement(CheckpointsScreen));

  it('describes the page in the words of the mock-up', () => {
    expect(html).toContain('Save the configuration (fields and formulas) and the master data under a name, and go back to them later. Checkpoints never touch estimate data.');
  });

  it('has the mock-up\'s meta description', () => {
    expect(CHECKPOINTS_META_DESCRIPTION).toBe('Save named checkpoints of the configuration and master data, revert to one, delete one, and restore or delete permanently from Deleted checkpoints.');
  });

  it('calls the version on the current card "Configuration version": a version is only the configuration\'s', () => {
    expect(html).toMatch(/<dt[^>]*>Configuration version<\/dt><dd[^>]*>9<\/dd>/);
    expect(html).not.toMatch(/<dt[^>]*>Version<\/dt>/);
  });
});

describe('DEF-250 (AQP-695): the tab title and the save that got no answer (mock-up SCR-21)', () => {
  it('names the browser tab "Checkpoints", while the page\'s heading stays "Checkpoints and versions"', async () => {
    const { metadata } = await import('@/app/(portal)/config/checkpoints/page');
    expect(metadata.title).toBe('Checkpoints');
    expect(metadata.openGraph.title).toBe('Checkpoints · Accucut RFQ Portal');
    expect(renderToStaticMarkup(createElement(CheckpointsScreen))).toMatch(/<h1[^>]*>Checkpoints and versions<\/h1>/);
  });

  it('says a save with no answer in a title and a body', () => {
    expect(SAVE_UNCONFIRMED_TITLE).toBe('The portal did not answer.');
    expect(SAVE_UNCONFIRMED).toBe('It is not known whether the checkpoint was saved. Look at the list before you try again.');
    saveHook.notice = { tone: 'danger', text: SAVE_UNCONFIRMED };
    const html = renderToStaticMarkup(createElement(CheckpointsScreen));
    expect(html).toContain('role="alert"');
    expect(html).toContain('The portal did not answer.');
    expect(html).toContain('It is not known whether the checkpoint was saved. Look at the list before you try again.');
  });

  it('keeps the title "Saved" for a save that worked', () => {
    saveHook.notice = { tone: 'success', text: 'Checkpoint "Invented" saved.' };
    const html = renderToStaticMarkup(createElement(CheckpointsScreen));
    expect(html).toContain('>Saved</');
    expect(html).not.toContain('The portal did not answer.');
  });
});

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

  it('shows each row with its name, time in IST and person, and no "Configuration version" line (0.87: the version stays in the dialog, the notice and the audit log)', () => {
    const html = render();
    expect(html).toContain('Invented Before Insert');
    expect(html).toContain('01/11/2026, 17:00 IST');
    expect(html).toContain('by Invented Admin');
    expect(html).not.toContain('Configuration version');
  });

  it('shows the original checkpoint as made when the portal was installed, with its date under it, and no "by" line and no hidden words about a person (ux-spec 0.88)', () => {
    const html = render();
    expect(html).toContain('20/10/2026, 10:00 IST');
    expect(html).not.toContain('No person');
    // The card's line ends with the time: nothing follows it for this row, and the table cell holds the time under the words.
    expect(html).toContain('Saved Made when the portal was installed, 20/10/2026, 10:00 IST</p>');
    expect(html).toMatch(/<span>Made when the portal was installed<\/span><div class="[^"]*">20\/10\/2026, 10:00 IST<\/div>/);
    expect(html).not.toContain('—');
    const flagOnly = render({ rows: [row({ savedBy: null, protected: false })] });
    expect(flagOnly).not.toContain('Made when the portal was installed');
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
