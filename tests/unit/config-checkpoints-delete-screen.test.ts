import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { revertMoment } from '@/components/features/config/delete-checkpoint-texts';
import { DeleteCheckpointPanel } from '@/components/features/config/delete-checkpoint-view';
import { CheckpointsList } from '@/components/features/config/checkpoints-table';
import type { DeleteCheckpointState, DeleteCheckpointTarget } from '@/components/features/config/use-delete-checkpoint';
import type { DeletePhase } from '@/lib/config/checkpoint-delete-phase';
import type { CheckpointRow } from '@/lib/config/checkpoints-client';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-5, AC-C37-6 and AC-C37-9 without a browser: what the delete dialog of SCR-21 draws in each state and which rows have a Delete button. The words are written out here from ux-spec 0.87 item 5 and
 * the mock-up, not imported, so a changed sentence fails a test. The layouts at 360, 768 and 1366 px, axe, focus and the keyboard are `tests/e2e/checkpoints-delete.spec.ts`. Every name is invented.
 */

// Radix's dialog parts need the dialog around them, which is drawn in a portal and not on the server: plain elements stand in for them, so the words and the states of the panel are what is read.
vi.mock('@/components/ui/alert-dialog', async () => {
  const { createElement: h } = await import('react');
  const part = (tag: string) => (props: { children?: React.ReactNode; disabled?: boolean }) => h(tag, props.disabled === true ? { disabled: true } : {}, props.children);
  return {
    AlertDialogHeader: part('div'),
    AlertDialogFooter: part('div'),
    AlertDialogTitle: part('h2'),
    // The description is the one element the dialog's accessible description is read from.
    AlertDialogDescription: (props: { children?: React.ReactNode }) => h('div', { 'data-description': '' }, props.children),
    AlertDialogCancel: part('button'),
  };
});

const TARGET: DeleteCheckpointTarget = { id: '00000000-0000-4000-8000-0ddd00000002', name: 'Invented Before Insert', current: false, automatic: false, savedAt: '2026-11-02T06:00:00.000Z' };

const panel = (phase: DeletePhase, options: { target?: Partial<DeleteCheckpointTarget>; passwordError?: string | null } = {}): string => {
  const state: Pick<DeleteCheckpointState, 'phase' | 'passwordError' | 'submit'> = { phase, passwordError: options.passwordError ?? null, submit: () => Promise.resolve() };
  return renderToStaticMarkup(createElement(DeleteCheckpointPanel, { target: { ...TARGET, ...options.target }, state }));
};
const decoded = (html: string): string => html.replaceAll('&quot;', '"').replaceAll('&#x27;', "'");

describe('AC-C37-6: the dialog\'s words (ux-spec 0.87 item 5)', () => {
  const html = decoded(panel({ kind: 'confirm' }));

  it('is titled with the name, in straight quotes, and says where the checkpoint goes and that its record is kept', () => {
    expect(html).toContain('Delete checkpoint "Invented Before Insert"?');
    expect(html).toContain('The checkpoint moves to Deleted checkpoints. It is no longer in the list, and you cannot revert to it until you restore it there. Its record is kept for the audit trail.');
  });

  it('lists the four lines, the last of which says the name stays taken (DL-959)', () => {
    for (const line of [
      'You can restore it from Deleted checkpoints.',
      'The configuration, the master data and every estimate stay as they are.',
      'The delete is written to the audit log.',
      'The name "Invented Before Insert" stays taken while the checkpoint is in Deleted checkpoints, so a new checkpoint cannot use it.',
    ]) {
      expect(html).toContain(line);
    }
  });

  it('never says erased, permanently or cannot be restored, and never says the name can be used again', () => {
    for (const phrase of ['erased', 'permanently', 'cannot be restored', 'can be used again', 'used at once', 'free again']) expect(html.toLowerCase(), phrase).not.toContain(phrase);
  });

  it('asks for the password with the mock-up\'s hint, with "Keep checkpoint" and "Delete checkpoint" (a verb, never OK), the safe one first', () => {
    expect(html).toContain('Your password');
    expect(html).toContain('The password you sign in with. It is asked each time.');
    expect(html.indexOf('Keep checkpoint')).toBeGreaterThan(-1);
    expect(html.indexOf('Keep checkpoint')).toBeLessThan(html.indexOf('Delete checkpoint</button>'));
    expect(html).not.toContain('>OK<');
  });

  it('draws no warning for an ordinary checkpoint', () => {
    expect(html).not.toContain('matches the current state');
    expect(html).not.toContain('is the undo for the revert');
  });
});

describe('AC-C37-5: the two warnings, the current-state one first', () => {
  it('a checkpoint that matches the current state says what that means while it is deleted', () => {
    const html = decoded(panel({ kind: 'confirm' }, { target: { current: true } }));
    expect(html).toContain('This checkpoint matches the current state. After you change anything, you cannot go back to it while it is deleted. You can restore it from Deleted checkpoints.');
    expect(html).not.toContain('is the undo for the revert');
  });

  it('an automatic checkpoint names the revert it undoes by its date and time, as dd/mm/yyyy hh:mm with no comma, no IST and no dash', () => {
    const html = decoded(panel({ kind: 'confirm' }, { target: { automatic: true, savedAt: '2026-11-02T06:00:00.000Z' } }));
    expect(html).toContain('This checkpoint is the undo for the revert of 02/11/2026 11:30. While it is deleted, you cannot undo that revert. You can restore it from Deleted checkpoints.');
  });

  it('one that is both says both, the current-state one first', () => {
    const html = decoded(panel({ kind: 'confirm' }, { target: { current: true, automatic: true } }));
    expect(html.indexOf('matches the current state')).toBeGreaterThan(-1);
    expect(html.indexOf('matches the current state')).toBeLessThan(html.indexOf('is the undo for the revert'));
  });

  it('writes the moment of the revert in IST without a comma or a label', () => {
    expect(revertMoment('2026-11-02T06:00:00.000Z')).toBe('02/11/2026 11:30');
    expect(revertMoment('2026-11-02T18:29:00.000Z')).toBe('02/11/2026 23:59');
  });
});

describe('QLT-06: the accessible description holds the warnings first, and the opening paragraph is not there twice', () => {
  /** The text of the element the dialog is described by. */
  const described = (html: string): string => {
    const start = html.indexOf('<div data-description="">');
    expect(start, 'the description element').toBeGreaterThan(-1);
    // The description ends at the list of effects, which is outside it.
    const end = html.indexOf('<ul', start);
    return html.slice(start, end).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  };
  const LEAD = 'The checkpoint moves to Deleted checkpoints. It is no longer in the list';

  it('says the current-state warning, then the undo warning, then the opening paragraph, and the paragraph is on the page once', () => {
    const html = decoded(panel({ kind: 'confirm' }, { target: { current: true, automatic: true } }));
    const text = described(html);
    expect(text.indexOf('matches the current state')).toBeGreaterThan(-1);
    expect(text.indexOf('matches the current state')).toBeLessThan(text.indexOf('is the undo for the revert'));
    expect(text.indexOf('is the undo for the revert')).toBeLessThan(text.indexOf(LEAD));
    expect(html.split(LEAD).length - 1).toBe(1);
    expect(html).not.toContain('sr-only');
  });

  it('holds only the opening paragraph for an ordinary checkpoint', () => {
    const html = decoded(panel({ kind: 'confirm' }));
    expect(described(html)).toContain(LEAD);
    expect(html.split(LEAD).length - 1).toBe(1);
  });
});

describe('the other states of the dialog (mock-up SCR-21)', () => {
  it('wrong password: the sentence is under the field', () => {
    expect(decoded(panel({ kind: 'confirm' }, { passwordError: 'That password is not correct. Try again.' }))).toContain('That password is not correct. Try again.');
  });

  it('too many attempts (AC-C37-9): the field and Delete are off, Keep checkpoint stays on, and the alert says the checkpoint is still in the list and then the shared sentence', () => {
    const html = decoded(
      panel({
        kind: 'locked',
        message: 'Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in the list. Other actions that ask for your password are paused for that time too.',
      }),
    );
    expect(html).toContain('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in the list. Other actions that ask for your password are paused for that time too.');
    expect(html).toMatch(/<input[^>]*type="password"[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>)[\s\S])*Delete checkpoint/);
    expect(html).not.toMatch(/<button[^>]*disabled[^>]*>Keep checkpoint/);
  });

  it('deleting: both buttons are off, Delete reads "Deleting" and is busy, and a polite status says to wait', () => {
    const html = decoded(panel({ kind: 'saving' }));
    expect(html).toContain('Deleting');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Deleting the checkpoint. Please wait.');
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Keep checkpoint/);
  });

  it('busy: the dialog stays open with the alert, and the password is asked again', () => {
    const html = decoded(panel({ kind: 'busy' }));
    expect(html).toContain('This checkpoint is being used by another change.');
    expect(html).toContain('Wait a moment, then try again.');
    expect(html).toContain('type="password"');
  });

  it('no answer: it says it is not known whether the checkpoint was deleted, and never says nothing was changed', () => {
    const html = decoded(panel({ kind: 'unconfirmed' }));
    expect(html).toContain('The portal did not answer.');
    expect(html).toContain('It is not known whether the checkpoint was deleted. Look at the list before you try again.');
    expect(html).not.toContain('Nothing was changed');
  });

  it('stopped: the server\'s sentence, and only Close (no password, no Delete)', () => {
    const html = decoded(panel({ kind: 'stopped', message: 'The original configuration cannot be deleted.' }));
    expect(html).toContain('The original configuration cannot be deleted.');
    expect(html).toContain('Close');
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain('Delete checkpoint</button>');
  });
});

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
  row({ id: '00000000-0000-4000-8000-0ddd00000003', name: 'Invented Current', current: true }),
  row({ id: '00000000-0000-4000-8000-0ddd00000004', name: 'Invented Automatic', kind: 'AUTO_BEFORE_REVERT' }),
  row(),
  row({ id: '00000000-0000-4000-8000-0ddd00000001', name: 'Original configuration', savedBy: null, scope: 'configuration-only', protected: true }),
];

const list = (extra: Partial<Parameters<typeof CheckpointsList>[0]> = {}): string =>
  decoded(renderToStaticMarkup(createElement(CheckpointsList, { rows: ROWS, onRevert: () => undefined, pressedRowId: null, onDelete: () => undefined, ...extra })));

describe('AC-C37-5: which rows have a Delete button (ux-spec 0.87 item 1)', () => {
  const html = list();

  it('every row but the original configuration has one, named for the checkpoint, on the table and on the card', () => {
    for (const name of ['Invented Current', 'Invented Automatic', 'Invented Before Insert']) {
      // The table's icon button and the card's button each carry the name for a screen reader.
      expect(html.split(`Delete checkpoint ${name}`).length - 1, name).toBe(1);
      expect(html.split(`checkpoint ${name}</span>`).length - 1, name).toBeGreaterThanOrEqual(2);
    }
  });

  it('the original configuration has none, and a row that is Current has Delete and no Revert', () => {
    expect(html).not.toContain('Delete checkpoint Original configuration');
    expect(html).not.toContain('checkpoint Original configuration</span>');
    expect(html).toContain('Always kept');
    expect(html.match(/data-action="delete"/g)?.length).toBe(6);
    expect(html.match(/data-action="revert"/g)?.length).toBe(6);
  });

  it('draws no Delete without the screen\'s handler', () => {
    expect(list({ onDelete: undefined })).not.toContain('data-action="delete"');
  });

  it('a Delete whose dialog is still loading keeps its pressed look and says it is busy', () => {
    const busy = list({ pressedDeleteId: '00000000-0000-4000-8000-0ddd00000004' });
    expect(busy.match(/data-action="delete"[^>]*aria-busy="true"|aria-busy="true"[^>]*data-action="delete"/g)?.length).toBe(2);
  });
});
