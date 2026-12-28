import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { Outcome } from '@/lib/api-client';
import { restoreLockedLine } from '@/lib/config/checkpoint-restore';
import { listDeletedCheckpoints, restoreDeletedCheckpoint, type DeletedCheckpointRow, type RestoredCheckpoint } from '@/lib/config/deleted-checkpoints-client';
import { phaseAfterRestore, type RestorePhase } from '@/lib/config/deleted-checkpoints-phase';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '@/lib/errors';
import { DeletedCheckpointsList } from '@/components/features/config/deleted-checkpoints-table';
import { DeletedCheckpointsScreen } from '@/components/features/config/deleted-checkpoints-screen';
import { RestorePanel } from '@/components/features/config/restore-checkpoint-dialog';
import { Dialog } from '@/components/ui/dialog';

/**
 * CR-03 C3-8 (AQP-678), AC-C38-1, AC-C38-2 and AC-C38-6 without a browser: the browser's side of the two routes, what the Restore dialog shows after each answer of the server (pure rules), what the Deleted checkpoints
 * table draws from the rows the server sends (the columns, the labels in icon and words, Restore named for its checkpoint, the table in its own named region and a card for each row), and the dialog's states. The
 * words are written out here from the UX spec (item 11 and 12, mock-up SCR-21), not imported from the product, so a changed sentence fails a test. The layouts at 360, 768 and 1366 px, axe, focus and the keyboard are
 * `tests/e2e/checkpoints-deleted.spec.ts`. Every name is invented.
 */

const ID = '00000000-0000-4000-8000-0ddd00000011';
const ROW: DeletedCheckpointRow = {
  id: ID,
  name: 'Invented Before Nesting',
  versionNumber: 7,
  savedAt: '2026-10-29T11:50:00.000Z',
  savedBy: 'Invented Admin',
  deletedAt: '2026-11-02T08:10:00.000Z',
  deletedBy: 'Invented Deleter',
  kind: 'MANUAL',
  scope: 'configuration-and-masters',
  matchesCurrent: false,
};
const ROWS: ReadonlyArray<DeletedCheckpointRow> = [
  { ...ROW, id: '00000000-0000-4000-8000-0ddd00000012', name: 'Invented Matches Now', matchesCurrent: true },
  { ...ROW, id: '00000000-0000-4000-8000-0ddd00000013', name: "Before revert to 'Invented', 28/10/2026, 16:10 IST", kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-only' },
  ROW,
  { ...ROW, id: '00000000-0000-4000-8000-0ddd00000014', name: 'Invented Nobody Saved', savedBy: null },
];

const answer = (status: number, body: unknown): typeof fetch => () => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } }));
const problem = (status: number, code: string, title: string): typeof fetch => answer(status, { type: 'about:blank', title, status, code });
const refused = (httpStatus: number, code: string, title: string): Outcome<RestoredCheckpoint> => ({ status: 'refused', httpStatus, code, title, fields: {}, body: {} });

describe('the two calls', () => {
  it('reads the list row by row, and refuses an answer that is not a list of rows or has a flag of the wrong type', async () => {
    expect(await listDeletedCheckpoints(answer(200, { checkpoints: [ROW] }))).toEqual({ status: 'ok', value: [ROW] });
    expect(await listDeletedCheckpoints(answer(200, { checkpoints: [] }))).toEqual({ status: 'ok', value: [] });
    for (const broken of [{ versionNumber: 'seven' }, { kind: 'OTHER' }, { scope: 'everything' }, { matchesCurrent: 'yes' }, { deletedBy: 4 }, { deletedAt: null }]) {
      expect(await listDeletedCheckpoints(answer(200, { checkpoints: [{ ...ROW, ...broken }] })), JSON.stringify(broken)).toEqual({ status: 'failed' });
    }
    expect(await listDeletedCheckpoints(answer(200, { rows: [] }))).toEqual({ status: 'failed' });
  });

  it('asks for the list with GET and no body', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    await listDeletedCheckpoints((url, init) => {
      sent = { url: String(url), init };
      return answer(200, { checkpoints: [] })(url, init);
    });
    expect(sent?.url).toBe('/api/v1/config/checkpoints/deleted');
    expect(sent?.init?.method).toBe('GET');
    expect(sent?.init?.body).toBeUndefined();
  });

  it('restores by checkpoint ID with the password in the body of the one request, and reads the answer', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(200, { checkpoint: { id: ID, name: 'Invented Before Nesting', versionId: ID } })(url, init);
    };
    expect(await restoreDeletedCheckpoint(ID, 'Invented-pw-1', doFetch)).toEqual({ status: 'ok', value: { id: ID, name: 'Invented Before Nesting' } });
    expect(sent?.url).toBe(`/api/v1/config/checkpoints/deleted/${ID}/restore`);
    expect(sent?.init?.method).toBe('POST');
    expect(JSON.parse(String(sent?.init?.body))).toEqual({ password: 'Invented-pw-1' });
    expect(await restoreDeletedCheckpoint(ID, 'x', answer(200, { checkpoint: {} }))).toEqual({ status: 'failed' });
  });

  it('turns a refusal into the server\'s code and sentence', async () => {
    expect(await restoreDeletedCheckpoint(ID, 'x', problem(422, STEP_UP_FAILED_CODE, 'That password is not correct.'))).toMatchObject({ status: 'refused', httpStatus: 422, code: STEP_UP_FAILED_CODE });
    expect(await restoreDeletedCheckpoint(ID, 'x', problem(409, CHECKPOINT_BUSY_CODE, 'busy'))).toMatchObject({ status: 'refused', code: CHECKPOINT_BUSY_CODE });
  });
});

describe('AC-C38-2: what the Restore dialog shows after each answer', () => {
  it('a restore that worked closes the dialog with the checkpoint\'s name', () => {
    expect(phaseAfterRestore({ status: 'ok', value: { id: ID, name: 'Invented' } })).toEqual({ restored: { id: ID, name: 'Invented' } });
  });

  it('a wrong password stays in the confirm state with the words under the field, and nothing is stale', () => {
    expect(phaseAfterRestore(refused(422, STEP_UP_FAILED_CODE, 'That password is not correct.'))).toEqual({ phase: { kind: 'confirm' }, passwordError: 'That password is not correct. Try again.', stale: false });
  });

  it('a block says the checkpoint is still in Deleted checkpoints, then that other password actions are paused', () => {
    const change = phaseAfterRestore(refused(429, STEP_UP_LOCKED_CODE, 'Too many wrong passwords. Try again in 15 minutes.'));
    expect(change).toEqual({
      phase: {
        kind: 'locked',
        message:
          'Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.',
      },
      passwordError: null,
      stale: false,
    });
  });

  it('a busy checkpoint keeps the dialog open to try again; a checkpoint that is gone (404) is the screen\'s to tell; a lost answer is stale and unconfirmed', () => {
    expect(phaseAfterRestore(refused(409, CHECKPOINT_BUSY_CODE, 'This checkpoint is in use by another change. Try again.'))).toEqual({ phase: { kind: 'busy' }, passwordError: null, stale: false });
    expect(phaseAfterRestore(refused(404, CHECKPOINT_NOT_FOUND_CODE, 'That checkpoint is not in Deleted checkpoints.'))).toEqual({ gone: true });
    expect(phaseAfterRestore(refused(404, 'ANOTHER_CODE', 'Not found.'))).toEqual({ gone: true });
    expect(phaseAfterRestore({ status: 'failed' })).toEqual({ phase: { kind: 'unconfirmed' }, passwordError: null, stale: true });
  });

  it('any other refusal stays in the dialog with the server\'s sentence, and the list is not out of date', () => {
    expect(phaseAfterRestore(refused(409, 'ANOTHER_CODE', 'The checkpoint cannot be restored.'))).toEqual({ phase: { kind: 'stopped', message: 'The checkpoint cannot be restored.' }, passwordError: null, stale: false });
  });
});

const table = (props: Partial<Parameters<typeof DeletedCheckpointsList>[0]> = {}): string =>
  renderToStaticMarkup(createElement(DeletedCheckpointsList, { rows: ROWS, onRestore: () => undefined, onPurge: () => undefined, pressedRowId: null, pressedPurgeRowId: null, ...props }));

describe('AC-C38-1: the table and the cards (mock-up SCR-21, state bin)', () => {
  it('has the four columns, a caption, and sits in its own named, focusable region', () => {
    const html = table();
    for (const heading of ['Checkpoint', 'Saved', 'Deleted']) expect(html).toContain(`>${heading}</th>`);
    expect(html).toContain('<span class="sr-only">Actions</span>');
    expect(html).toContain('Deleted checkpoints, newest deleted first');
    expect(html).toContain('aria-label="Deleted checkpoints, newest deleted first, scrollable"');
    expect(html).toContain('tabindex="0"');
  });

  it('shows each name whole, with Manual or Automatic as an icon and a word, and "Matches the current state" only where the server says so', () => {
    const html = table();
    expect(html).toContain('Invented Matches Now');
    expect(html).toContain("Before revert to &#x27;Invented&#x27;, 28/10/2026, 16:10 IST");
    expect(html).toContain('Manual');
    expect(html).toContain('Automatic');
    // Only the row the server marked: two renderings (table and cards) of one row.
    expect(html.match(/Matches the current state/g)).toHaveLength(2);
  });

  it('writes Saved and Deleted as IST times with the person, and no person for a checkpoint nobody saved', () => {
    const html = table();
    expect(html).toContain('29/10/2026, 17:20 IST');
    expect(html).toContain('02/11/2026, 13:40 IST');
    expect(html).toContain('by Invented Deleter');
    expect(html).toContain('Saved 29/10/2026, 17:20 IST by Invented Admin');
    expect(html).toContain('Deleted 02/11/2026, 13:40 IST by Invented Deleter');
    expect(html).toContain('Saved 29/10/2026, 17:20 IST<');
  });

  it('names each Restore for its checkpoint, in the table and in the card, and each Delete permanently by its visible words first (AC-C39-8)', () => {
    const html = table();
    for (const row of ROWS) {
      const name = row.name.replaceAll("'", '&#x27;');
      expect(html.match(new RegExp(`aria-label="Restore checkpoint ${name}"`, 'g'))).toHaveLength(2);
      expect(html.match(new RegExp(`aria-label="Delete permanently: ${name}"`, 'g'))).toHaveLength(2);
    }
    expect(html).toContain('data-action="restore"');
    expect(html).toContain('data-action="purge"');
    expect(html.match(/data-action="purge"/g)).toHaveLength(ROWS.length * 2);
  });

  it('draws Restore above Delete permanently, both 36 px high, in each row of the table and of the cards', () => {
    const html = table();
    expect(html.match(/<div class="flex flex-col items-start gap-s-2">/g)).toHaveLength(ROWS.length * 2);
    for (const group of html.split('<div class="flex flex-col items-start gap-s-2">').slice(1)) {
      expect(group.indexOf('data-action="restore"')).toBeGreaterThanOrEqual(0);
      expect(group.indexOf('data-action="restore"')).toBeLessThan(group.indexOf('data-action="purge"'));
      // 36 px: the row control token (the bare h-9 draws nothing in this theme)
      expect(group.match(/class="[^"]*\bh-\(--control-h-row\)[^"]*"/g)?.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('shows the busy look on the Restore whose dialog is still loading, and on no other', () => {
    const html = table({ pressedRowId: ID });
    expect(html.match(/aria-busy="true"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-busy="true"[^>]*data-action="restore"|data-action="restore"[^>]*aria-busy="true"/);
  });

  it('shows the busy look on the Delete permanently whose dialog is still loading, and on no other', () => {
    const html = table({ pressedPurgeRowId: ID });
    expect(html.match(/aria-busy="true"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-busy="true"[^>]*data-action="purge"|data-action="purge"[^>]*aria-busy="true"/);
  });

  it('draws a card for each row below 768 px', () => {
    const html = table();
    expect(html).toContain('aria-label="Deleted checkpoints"');
    expect(html.match(/<li /g)).toHaveLength(ROWS.length);
  });
});

const panel = (phase: RestorePhase, passwordError: string | null = null): string =>
  // The panel is the dialog's content, which needs the dialog's context for its title and its close button; the portal is not drawn without a browser, so the panel is placed in the root alone.
  renderToStaticMarkup(createElement(Dialog, { open: true }, createElement(RestorePanel, { target: { id: ID, name: 'Invented Before Nesting' }, state: { phase, passwordError, submit: () => Promise.resolve() }, keepRef: { current: null } })));

describe('AC-C38-2: the Restore dialog (mock-up states restore, restorepwerr, restorelocked, restoring, restorebusy)', () => {
  it('asks the question with the name, says what a restore does in the UX words, and asks for the password', () => {
    const html = panel({ kind: 'confirm' });
    expect(html).toContain('Restore checkpoint &quot;Invented Before Nesting&quot;?');
    expect(html).toContain('The checkpoint goes back in the list exactly as it was saved: the same name, the same date and time, and the same contents. Nothing is copied from the portal as it is now.');
    for (const line of ['You can revert to it again.', 'The fields and formulas, the master data and every estimate stay as they are now. A restore changes none of them.', 'The restore is written to the audit log.']) expect(html).toContain(line);
    expect(html).toContain('Your password');
    expect(html).toContain('The password you sign in with. It is asked each time.');
    expect(html).toContain('Keep it deleted');
    expect(html).toContain('Restore checkpoint');
  });

  it('never says erased or permanently', () => {
    for (const phase of [{ kind: 'confirm' }, { kind: 'saving' }, { kind: 'busy' }, { kind: 'locked', message: 'x' }] as const) expect(panel(phase)).not.toMatch(/erased|permanent/i);
  });

  it('shows a refused password under the field, tied to it', () => {
    const html = panel({ kind: 'confirm' }, 'That password is not correct. Try again.');
    expect(html).toContain('That password is not correct. Try again.');
    expect(html).toContain('aria-invalid="true"');
  });

  it('a block is an alert, with the field and the primary button off', () => {
    const html = panel({ kind: 'locked', message: restoreLockedLine('Too many wrong passwords. Try again in 15 minutes.') });
    expect(html).toContain('role="alert"');
    expect(html).toContain('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.');
    expect(html).toMatch(/<input[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(<[^>]*>)*\s*Restore checkpoint/);
  });

  it('while restoring, the primary reads Restoring and is busy, and the status is polite', () => {
    const html = panel({ kind: 'saving' });
    expect(html).toContain('Restoring');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Restoring the checkpoint. Please wait.');
    expect(html).toContain('role="status"');
  });

  it('a busy checkpoint shows its alert and keeps the password field', () => {
    const html = panel({ kind: 'busy' });
    expect(html).toContain('This checkpoint is being used by another change.');
    expect(html).toContain('Wait a moment, then try again.');
    expect(html).toContain('role="alert"');
    expect(html).toContain('name="password"');
  });

  it('a refusal that a repeat cannot cure is shown with the server\'s sentence, with no password field and a Close button', () => {
    const html = panel({ kind: 'stopped', message: 'The checkpoint cannot be restored.' });
    expect(html).toContain('The checkpoint cannot be restored.');
    expect(html).not.toContain('name="password"');
    expect(html).toContain('Close');
  });
});

describe('STD-02 of the CR-03 review: a Restore with no answer (ux-spec SCR-21 item 7)', () => {
  it('says in an alert that the portal did not answer, that it is not known whether the checkpoint was restored, and where to look', () => {
    const html = panel({ kind: 'unconfirmed' });
    expect(html).toContain('role="alert"');
    // A title and a body: the two are separate elements, so each is looked for by itself.
    expect(html).toContain('The portal did not answer.');
    expect(html).toContain('It is not known whether the checkpoint was restored. Look at Deleted checkpoints and the list before you try again.');
    expect(html).not.toContain('name="password"');
    expect(html).toContain('Close');
  });
});

describe('AC-C38-1: the page (mock-up SCR-21, state binloading as the page first draws)', () => {
  const html = renderToStaticMarkup(createElement(DeletedCheckpointsScreen));

  it('starts with the way back, then the one h1 and its description, and the card title', () => {
    const back = html.indexOf('href="/config/checkpoints"');
    expect(back).toBeGreaterThanOrEqual(0);
    expect(html.indexOf('Checkpoints</a>')).toBeGreaterThan(back);
    expect(back).toBeLessThan(html.indexOf('<h1'));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('>Deleted checkpoints</h1>');
    expect(html).toContain('Checkpoints you deleted wait here. Restore one to put it back in the list, or delete it permanently. Nothing here changes the configuration, the master data or any estimate.');
    expect(html).toContain('Checkpoints you deleted, newest first');
  });

  it('is busy before the first answer (the skeleton rows and their polite label come after 300 ms), with no restore button and no notice', () => {
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('data-action="restore"');
    expect(html).not.toContain('restored.');
  });
});
