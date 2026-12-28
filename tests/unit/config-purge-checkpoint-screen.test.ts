import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import type { Outcome } from '@/lib/api-client';
import { restoreLockedLine } from '@/lib/config/checkpoint-restore';
import { purgeDeletedCheckpoint, type Purged } from '@/lib/config/deleted-checkpoints-client';
import { phaseAfterPurge, type RestorePhase } from '@/lib/config/deleted-checkpoints-phase';
import { CHECKPOINT_BUSY_CODE, CHECKPOINT_NOT_FOUND_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '@/lib/errors';
import { PurgePanel } from '@/components/features/config/purge-checkpoint-dialog';
import type { PurgeTarget } from '@/components/features/config/use-purge';

// Radix draws an alert dialog through a portal, which a render without a browser does not reach: the parts the panel uses are plain elements here, so the test sees the panel's own words and states. That the dialog is a
// real `alertdialog` (focus on the safe button, Escape) is checked in a browser, `tests/e2e/checkpoints-purge.spec.ts`, and the file's use of `AlertDialogContent` is checked below.
vi.mock('@/components/ui/alert-dialog', async () => {
  const { createElement: h } = await import('react');
  const part = (tag: string, extra: Record<string, unknown> = {}) => (props: { children?: unknown; disabled?: boolean }) => h(tag, { ...extra, ...(props.disabled === true ? { disabled: true } : {}) }, props.children as never);
  return {
    AlertDialog: (props: { children?: unknown }) => h('div', null, props.children as never),
    AlertDialogContent: part('div', { role: 'alertdialog' }),
    AlertDialogHeader: part('div'),
    AlertDialogFooter: part('div'),
    AlertDialogTitle: part('h2'),
    AlertDialogDescription: part('p'),
    AlertDialogCancel: part('button', { type: 'button' }),
  };
});

const { AlertDialog } = await import('@/components/ui/alert-dialog');

/**
 * CR-03 C3-9 (AQP-679), AC-C39-3 (the dialog's two warnings and its states) and AC-C39-8 (the words) without a browser: the browser's side of the DELETE route, what the Delete permanently dialog shows after each answer of
 * the server (pure rules), and what the dialog draws in each state. The words are written out here from the UX spec (item 11.3 and 12, mock-up SCR-21 states `purge`, `purgecurrent`, `purgeauto`, `purgepwerr`,
 * `purgelocked`, `purging`, `purgebusy`), not imported from the product, so a changed sentence fails a test. The layouts at 360, 768 and 1366 px, focus, axe and the whole flow are `tests/e2e/checkpoints-purge.spec.ts`.
 * Every name is invented.
 */

const ID = '00000000-0000-4000-8000-0ddd00000021';
const TARGET: PurgeTarget = { id: ID, name: 'Invented Before Nesting', matchesCurrent: false, automatic: false, savedAt: '2026-10-29T11:50:00.000Z' };

const answer = (status: number, body: unknown): typeof fetch => () =>
  Promise.resolve(new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } }));
const refused = (httpStatus: number, code: string, title: string): Outcome<Purged> => ({ status: 'refused', httpStatus, code, title, fields: {}, body: {} });

describe('AC-C39-3: the call', () => {
  it('deletes by checkpoint ID with DELETE and the password in the body of the one request, and reads a 204 as done', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(204, null)(url, init);
    };
    expect(await purgeDeletedCheckpoint(ID, 'Invented-pw-1', doFetch)).toEqual({ status: 'ok', value: true });
    expect(sent?.url).toBe(`/api/v1/config/checkpoints/deleted/${ID}`);
    expect(sent?.init?.method).toBe('DELETE');
    expect(JSON.parse(String(sent?.init?.body))).toEqual({ password: 'Invented-pw-1' });
  });

  it('turns a refusal into the server\'s code and sentence, and an answer with a body that should have none into a failure', async () => {
    expect(await purgeDeletedCheckpoint(ID, 'x', answer(422, { type: 'about:blank', title: 'That password is not correct.', status: 422, code: STEP_UP_FAILED_CODE }))).toMatchObject({ status: 'refused', httpStatus: 422, code: STEP_UP_FAILED_CODE });
    expect(await purgeDeletedCheckpoint(ID, 'x', answer(409, { type: 'about:blank', title: 'busy', status: 409, code: CHECKPOINT_BUSY_CODE }))).toMatchObject({ status: 'refused', code: CHECKPOINT_BUSY_CODE });
    expect(await purgeDeletedCheckpoint(ID, 'x', answer(200, { anything: true }))).toEqual({ status: 'failed' });
  });
});

describe('AC-C39-3: what the dialog shows after each answer (the Restore\'s, with the same codes)', () => {
  it('a delete that worked closes the dialog', () => {
    expect(phaseAfterPurge({ status: 'ok', value: true })).toEqual({ purged: true });
  });

  it('a wrong password stays in the confirm state with the words under the field, and nothing is stale', () => {
    expect(phaseAfterPurge(refused(422, STEP_UP_FAILED_CODE, 'That password is not correct.'))).toEqual({ phase: { kind: 'confirm' }, passwordError: 'That password is not correct. Try again.', stale: false });
  });

  it('a block says the checkpoint is still in Deleted checkpoints, then that other password actions are paused', () => {
    expect(phaseAfterPurge(refused(429, STEP_UP_LOCKED_CODE, 'Too many wrong passwords. Try again in 15 minutes.'))).toEqual({
      phase: {
        kind: 'locked',
        message:
          'Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.',
      },
      passwordError: null,
      stale: false,
    });
  });

  it('a busy checkpoint keeps the dialog open; a checkpoint that is gone (404) is the screen\'s to tell; a lost answer is stale and unconfirmed', () => {
    expect(phaseAfterPurge(refused(409, CHECKPOINT_BUSY_CODE, 'This checkpoint is in use by another change. Try again.'))).toEqual({ phase: { kind: 'busy' }, passwordError: null, stale: false });
    expect(phaseAfterPurge(refused(404, CHECKPOINT_NOT_FOUND_CODE, 'That checkpoint is not in Deleted checkpoints.'))).toEqual({ gone: true });
    expect(phaseAfterPurge(refused(404, 'ANOTHER_CODE', 'Not found.'))).toEqual({ gone: true });
    expect(phaseAfterPurge({ status: 'failed' })).toEqual({ phase: { kind: 'unconfirmed' }, passwordError: null, stale: true });
  });

  it('any other refusal stays in the dialog with the server\'s sentence, and the list is not out of date', () => {
    expect(phaseAfterPurge(refused(409, 'ANOTHER_CODE', 'The checkpoint cannot be deleted.'))).toEqual({ phase: { kind: 'stopped', message: 'The checkpoint cannot be deleted.' }, passwordError: null, stale: false });
  });
});

const panel = (phase: RestorePhase, options: { passwordError?: string | null; target?: Partial<PurgeTarget> } = {}): string =>
  // The panel is the dialog's content, which needs the dialog's context for its title and its cancel button; the portal is not drawn without a browser, so the panel is placed in the root alone.
  renderToStaticMarkup(
    createElement(AlertDialog, { open: true }, createElement(PurgePanel, { target: { ...TARGET, ...options.target }, state: { phase, passwordError: options.passwordError ?? null, submit: () => Promise.resolve() } })),
  );

describe('AC-C39-3 and AC-C39-8: the Delete permanently dialog (mock-up states purge, purgecurrent, purgeauto, purgepwerr, purgelocked, purging, purgebusy)', () => {
  it('asks the question with the name, says what it does in the UX words (the honest backup words, never "erased everywhere"), and asks for the password', () => {
    const html = panel({ kind: 'confirm' });
    expect(html).toContain('Delete &quot;Invented Before Nesting&quot; permanently?');
    expect(html).toContain('This deletes the checkpoint permanently. It can no longer be restored in the portal.');
    for (const line of [
      'The checkpoint is removed from the live database. Backup copies made before now still hold it, and restoring one of those backups brings it back.',
      'Any master-data copy saved with it is erased too, unless another checkpoint, in the list or in Deleted checkpoints, uses the same copy. A shared copy stays until the last checkpoint that uses it is deleted permanently.',
      'The configuration, the master data and every estimate stay as they are.',
      'This is written to the audit log. Earlier entries about the checkpoint stay as they were written.',
    ]) {
      expect(html).toContain(line);
    }
    expect(html).not.toMatch(/erased everywhere/i);
    expect(html).toContain('Your password');
    expect(html).toContain('The password you sign in with. It is asked each time.');
    expect(html).toContain('Keep it in Deleted checkpoints');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>(<[^>]*>)*\s*Delete permanently/);
  });

  it('is an alertdialog in the product: the file draws its content with AlertDialogContent, and the Delete permanently dialog is not the Restore\'s Dialog', () => {
    const source = readFileSync('src/components/features/config/purge-checkpoint-dialog.tsx', 'utf8');
    expect(source).toMatch(/<AlertDialogContent\b/);
    expect(source).not.toMatch(/components\/ui\/dialog'/);
  });

  it('shows no warning for an ordinary checkpoint', () => {
    const html = panel({ kind: 'confirm' });
    expect(html).not.toContain('matches the current state');
    expect(html).not.toContain('is the undo for the revert');
  });

  it('a checkpoint that matches the current state shows the delivery lead\'s sentence, exact', () => {
    const html = panel({ kind: 'confirm' }, { target: { matchesCurrent: true } });
    expect(html).toContain('This checkpoint matches the current state. After you change anything you cannot go back to it.');
    expect(html).not.toContain('is the undo for the revert');
  });

  it('an automatic checkpoint shows the undo sentence with the saved time as dd/mm/yyyy hh:mm, no comma and no IST', () => {
    const html = panel({ kind: 'confirm' }, { target: { automatic: true, savedAt: '2026-10-28T10:40:00.000Z' } });
    expect(html).toContain('This checkpoint is the undo for the revert of 28/10/2026 16:10. After you delete it you cannot undo that revert.');
    expect(html).not.toContain('16:10 IST');
  });

  it('a row that is both shows both, the current-state sentence first', () => {
    const html = panel({ kind: 'confirm' }, { target: { matchesCurrent: true, automatic: true, savedAt: '2026-10-28T10:40:00.000Z' } });
    const current = html.indexOf('This checkpoint matches the current state.');
    const undo = html.indexOf('This checkpoint is the undo for the revert of');
    expect(current).toBeGreaterThanOrEqual(0);
    expect(undo).toBeGreaterThan(current);
  });

  it('shows a refused password under the field, tied to it', () => {
    const html = panel({ kind: 'confirm' }, { passwordError: 'That password is not correct. Try again.' });
    expect(html).toContain('That password is not correct. Try again.');
    expect(html).toContain('aria-invalid="true"');
  });

  it('a block is an alert, with the field and the danger button off', () => {
    const html = panel({ kind: 'locked', message: restoreLockedLine('Too many wrong passwords. Try again in 15 minutes.') });
    expect(html).toContain('role="alert"');
    expect(html).toContain('Too many wrong passwords. Try again in 15 minutes. The checkpoint is still in Deleted checkpoints. Other actions that ask for your password are paused for that time too.');
    expect(html).toMatch(/<input[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(<[^>]*>)*\s*Delete permanently/);
  });

  it('while deleting, the danger button reads Deleting and is busy, and the status is polite', () => {
    const html = panel({ kind: 'saving' });
    expect(html).toContain('Deleting');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Deleting the checkpoint. Please wait.');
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
    const html = panel({ kind: 'stopped', message: 'The checkpoint cannot be deleted.' });
    expect(html).toContain('The checkpoint cannot be deleted.');
    expect(html).not.toContain('name="password"');
    expect(html).toContain('Close');
  });

  it('a lost answer says in an alert that the portal did not answer, that it is not known whether the checkpoint was deleted permanently, and where to look (ux-spec SCR-21 item 7)', () => {
    const html = panel({ kind: 'unconfirmed' });
    expect(html).toContain('role="alert"');
    // A title and a body: the two are separate elements, so each is looked for by itself.
    expect(html).toContain('The portal did not answer.');
    expect(html).toContain('It is not known whether the checkpoint was deleted permanently. Look at Deleted checkpoints and the list before you try again.');
    expect(html).not.toContain('name="password"');
    expect(html).toContain('Close');
  });
});
