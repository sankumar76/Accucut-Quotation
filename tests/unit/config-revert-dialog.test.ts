import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LockedMessage, RevertActionButton, RevertDetails, RevertLead, TitleIcon } from '@/components/features/config/revert-body';
import { RevertedNoticeBody } from '@/components/features/config/revert-result-notice';
import { checkDoneLine, PASSWORD_HINT } from '@/components/features/config/revert-texts';
import type { RevertedCheckpoint } from '@/lib/config/checkpoints-client';
import type { RevertPhase } from '@/lib/config/checkpoints-phase';
import { dialogShape, dialogState, focusTargetAfterAnswer, listIsStaleAfterPreview, movesFocusToSafeButton, phaseAfterPreview, readyShape, retryKeepingFocus, titleKind, type DialogState, type PreviewPhase, type PrimaryKind } from '@/lib/config/revert-dialog-model';
import { readRevertPreview, type RevertPreview } from '@/lib/config/revert-preview-client';
import { STEP_UP_SHARED_LOCK_SENTENCE } from '@/lib/auth/step-up';

/**
 * AQP-674 (C3-5), AC-C35-1 to AC-C35-4 and AC-C35-6, without a browser: every state of the revert dialog, as pure rules (which state it is, what it offers) and as static markup (the words each state draws), and the notice
 * after a revert. The dialog is a portal, which static markup does not draw, so its body parts are drawn here and the dialog itself (focus, keys, widths, axe) is `tests/e2e/checkpoints.spec.ts`. The words are written out
 * here from the UX spec 0.88, not imported from the product, so a changed sentence fails a test. Every name and every number is invented. **No rate, price, formula or snapshot value is in any answer or any sentence.**
 */

const STATE = 'a'.repeat(64);
const ID = '00000000-0000-4000-8000-0ddd00000002';
const COUNTS = (changed: number, added: number, removed: number) => ({ changed, added, removed });
const MASTERS = { processRates: COUNTS(2, 0, 0), customerRates: COUNTS(0, 0, 0), materials: COUNTS(1, 1, 1), treatments: COUNTS(0, 2, 0), exchangeRates: COUNTS(3, 0, 0) };

const preview = (overrides: Partial<RevertPreview> = {}): RevertPreview => ({
  checkpoint: { id: ID, name: 'Invented Before Insert', scope: 'configuration-and-masters' },
  outcome: 'ready',
  base: { version: 9, masterState: STATE },
  configuration: { copiedFrom: 7, newVersion: 10 },
  masters: MASTERS,
  estimates: { draft: 2, prepared: 1, lockedBlocked: 2 },
  refusals: null,
  ...overrides,
});

const answered = (value: RevertPreview): PreviewPhase => ({ kind: 'answered', preview: value });
const CONFIRM: RevertPhase = { kind: 'confirm' };

const text = (node: Parameters<typeof renderToStaticMarkup>[0]): string => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,:])/g, '$1').trim();

function draw(state: DialogState, value: RevertPreview | null, message: string | null = null): string {
  return text(createElement('div', null, createElement(RevertLead, { state, preview: value, message }), createElement(RevertDetails, { state, preview: value })));
}

describe('AC-C35-1: which state the dialog is in, and what it offers', () => {
  it('opens in Checking: no password, Revert disabled, the safe button first', () => {
    const state = dialogState({ kind: 'checking' }, CONFIRM, false);
    expect(state).toBe('checking');
    expect(dialogShape(state, CONFIRM)).toEqual({ cancel: 'keep', primary: 'revert-disabled', password: false });
  });

  it('a failed check (503 or no answer) offers Try again, no password, and Try again goes back to Checking', () => {
    const state = dialogState(phaseAfterPreview({ status: 'failed' }), CONFIRM, false);
    expect(state).toBe('check-failed');
    expect(dialogShape(state, CONFIRM)).toEqual({ cancel: 'keep', primary: 'try-again', password: false });
  });

  it('a ready answer draws the password and Revert; a pause disables Revert but keeps the field drawn', () => {
    const state = dialogState(answered(preview()), CONFIRM, false);
    expect(dialogShape(state, CONFIRM)).toEqual({ cancel: 'keep', primary: 'revert', password: true });
    expect(dialogShape(state, { kind: 'locked', message: 'x' })).toEqual({ cancel: 'keep', primary: 'revert-disabled', password: true });
    expect(dialogShape(state, { kind: 'saving' })).toMatchObject({ primary: 'revert', password: true });
  });

  it('the answers "nothing to revert" and "refused" have one button, Back to the list, and no password (AC-C35-2)', () => {
    for (const outcome of ['nothing-to-revert', 'refused'] as const) {
      const state = dialogState(answered(preview({ outcome })), CONFIRM, false);
      expect(state).toBe(outcome);
      expect(dialogShape(state, CONFIRM)).toEqual({ cancel: 'back', primary: null, password: false });
    }
  });

  it('a revert refused because the base changed shows its own state with Back to the list and no password', () => {
    const state = dialogState(answered(preview()), { kind: 'changed' }, false);
    expect(state).toBe('changed');
    expect(dialogShape(state, { kind: 'changed' })).toEqual({ cancel: 'back', primary: null, password: false });
  });

  it('a refusal of the revert itself, or a lost answer, is "stopped" with Close', () => {
    for (const revert of [{ kind: 'stopped', message: 'x' }, { kind: 'unconfirmed' }] as const) {
      const state = dialogState(answered(preview()), revert, false);
      expect(state).toBe('stopped');
      expect(dialogShape(state, revert)).toEqual({ cancel: 'close', primary: null, password: false });
    }
  });

  it('a check that answers 404 is "undo deleted" for the undo of a revert, and the server\'s sentence for any other checkpoint (AC-C35-4)', () => {
    const gone = phaseAfterPreview({ status: 'refused', httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND', title: 'That checkpoint is not in the list.', fields: {}, body: {} });
    expect(dialogState(gone, CONFIRM, true)).toBe('undo-deleted');
    expect(dialogState(gone, CONFIRM, false)).toBe('gone');
    expect(dialogShape('undo-deleted', CONFIRM)).toEqual({ cancel: 'back', primary: 'open-deleted', password: false });
    expect(dialogShape('gone', CONFIRM)).toEqual({ cancel: 'back', primary: null, password: false });
    // Any other refusal of the check for an undo is the server's sentence, not the undo words.
    const forbidden = phaseAfterPreview({ status: 'refused', httpStatus: 403, code: 'FORBIDDEN', title: 'No.', fields: {}, body: {} });
    expect(dialogState(forbidden, CONFIRM, true)).toBe('gone');
  });

  it('QLT-06 (#1213): a check that answers 404 for a checkpoint of the list means the list is out of date and is read again; an undo point, any other refusal and any other answer do not', () => {
    const refusal = (httpStatus: number) => phaseAfterPreview({ status: 'refused', httpStatus, code: 'X', title: 'Invented sentence.', fields: {}, body: {} });
    expect(listIsStaleAfterPreview(refusal(404), false)).toBe(true);
    // The undo point has its own words, and the notice that offers it stays as it is.
    expect(listIsStaleAfterPreview(refusal(404), true)).toBe(false);
    expect(listIsStaleAfterPreview(refusal(403), false)).toBe(false);
    expect(listIsStaleAfterPreview(refusal(409), false)).toBe(false);
    expect(listIsStaleAfterPreview(phaseAfterPreview({ status: 'failed' }), false)).toBe(false);
    expect(listIsStaleAfterPreview({ kind: 'checking' }, false)).toBe(false);
    expect(listIsStaleAfterPreview(answered(preview()), false)).toBe(false);
  });

  it('the title is Revert to "<name>"? in every state except the refusal, nothing to revert and the deleted undo point', () => {
    const kinds = (['checking', 'check-failed', 'ready', 'changed', 'stopped', 'gone'] as const).map((state) => titleKind(state));
    expect(new Set(kinds)).toEqual(new Set(['revert']));
    expect(titleKind('refused')).toBe('refused');
    expect(titleKind('nothing-to-revert')).toBe('nothing');
    expect(titleKind('undo-deleted')).toBe('undo-deleted');
  });
});

describe('AC-C35-1: the check is only a read, and its answer is read strictly', () => {
  const answer = (status: number, body: unknown): typeof fetch => () => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } }));
  const BODY = { ...preview() };

  it('asks with a GET for the checkpoint\'s own address and sends no body and no password', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(200, BODY)(url, init);
    };
    expect(await readRevertPreview(ID, doFetch)).toEqual({ status: 'ok', value: BODY });
    expect(sent?.url).toBe(`/api/v1/config/checkpoints/${ID}/revert-preview`);
    expect(sent?.init?.method).toBe('GET');
    expect(sent?.init?.body).toBeUndefined();
  });

  it('keeps the opaque master state as it came and reads null for a configuration only checkpoint', async () => {
    const configurationOnly = preview({ checkpoint: { id: ID, name: 'Original configuration', scope: 'configuration-only' }, base: { version: 9, masterState: null }, masters: null, estimates: null });
    expect(await readRevertPreview(ID, answer(200, configurationOnly))).toEqual({ status: 'ok', value: configurationOnly });
  });

  it('says "failed" for a busy portal (503), no answer, and an answer of the wrong shape', async () => {
    expect(await readRevertPreview(ID, answer(503, { type: 'about:blank', title: 'busy', status: 503, code: 'DATABASE_BUSY' }))).toEqual({ status: 'failed' });
    expect(await readRevertPreview(ID, () => Promise.reject(new Error('offline')))).toEqual({ status: 'failed' });
    for (const broken of [{ outcome: 'maybe' }, { base: { version: 9, masterState: 'not-a-hash' } }, { masters: { processRates: COUNTS(1, 0, 0) } }, { estimates: { draft: -1, prepared: 0, lockedBlocked: 0 } }, { checkpoint: { id: ID, name: 'x', scope: 'all' } }]) {
      expect(await readRevertPreview(ID, answer(200, { ...BODY, ...broken }))).toEqual({ status: 'failed' });
    }
    // A refused outcome must carry its groups.
    expect(await readRevertPreview(ID, answer(200, { ...BODY, outcome: 'refused', refusals: null }))).toEqual({ status: 'failed' });
  });

  it('a 404 is a refusal with the server\'s own sentence (the undo point was deleted)', async () => {
    const result = await readRevertPreview(ID, answer(404, { type: 'about:blank', title: 'That checkpoint is not in the list.', status: 404, code: 'CHECKPOINT_NOT_FOUND' }));
    expect(result).toMatchObject({ status: 'refused', httpStatus: 404, code: 'CHECKPOINT_NOT_FOUND' });
  });
});

describe('AC-C35-1: the words of each state before the password', () => {
  it('Checking says it only checks, and draws no password', () => {
    expect(draw('checking', null)).toBe('Checking what this revert would change. This check does not change anything.');
  });

  it('a failed check says it was only a check, that nothing was changed and that the password was not asked for', () => {
    expect(draw('check-failed', null)).toBe(
      'We could not check what this revert would change. The portal is busy or did not answer. This was only a check: nothing was changed, and your password was not asked for. Try again.',
    );
  });

  it('a checkpoint with master data and a new version: the copy line, the counts for the five lists, the estimate words and the undo line', () => {
    const words = draw('ready', preview());
    expect(words).toContain('The fields and formulas and the master data go back to the way they were when this checkpoint was saved. It is done in one step: either all of it changes, or none of it.');
    expect(words).toContain('Fields and formulas: version 7 is copied as a new version 10.');
    expect(words).toContain('Master data, as counts. No value is shown here.');
    expect(words).toContain('Master data this revert changes, counts only');
    for (const list of ['Process rates', 'Customer rates', 'Materials', 'Treatment / Color list', 'Exchange rates']) expect(words).toContain(list);
    expect(words).toContain('Estimates, approvals and the audit log are not touched. Nothing is recalculated.');
    expect(words).toContain('2 Draft estimates and 1 Prepared estimate use master data that changes. They keep their figures until their next Calculate, which uses the restored values.');
    expect(words).toContain('2 estimates that are Approved or Quoted use a material that is removed. They keep their figures, but they cannot be unlocked until that material is back.');
    expect(words).toContain('Customer names and contact details, and the mail settings, are not part of a checkpoint and stay as they are.');
    expect(words).toContain('Before it changes anything, the portal saves the current state as an automatic checkpoint. Revert to that one to undo this revert.');
  });

  it('draws a real 0 as 0, one count per column and row, in the order Changed, Added, Removed', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: preview() }));
    expect(html).toContain('>Changed</th>');
    expect(html).toContain('>Added</th>');
    expect(html).toContain('>Removed</th>');
    expect(html.match(/<td /g)).toHaveLength(15);
    expect(html).toMatch(/<td data-slot="table-cell" class="[^"]*text-right[^"]*tabular-nums[^"]*">0<\/td>/);
  });

  it('heads the first column "Master list" and keeps the caption for a screen reader only, as the SCR-21 mock-up does', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: preview() }));
    expect(html).toContain('>Master list</th>');
    expect(html).not.toContain('>List</th>');
    expect(html).toContain('<caption class="sr-only">Master data this revert changes, counts only</caption>');
  });

  it('puts the counts table in a named scrolling region that takes focus, as the SCR-21 mock-up does', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: preview() }));
    expect(html).toMatch(/<div [^>]*role="region" aria-label="Master data this revert changes, counts only, scrollable" tabindex="0"[^>]*><table [^>]*><caption class="sr-only">/);
  });

  it('draws the counts table in the standard table style: the shared head and cell parts, numbers right, row names in body text', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: preview() }));
    expect(html.match(/<th data-slot="table-head" scope="col"/g)).toHaveLength(4);
    expect(html.match(/<th data-slot="table-head" scope="row" class="[^"]*normal-case[^"]*"/g)).toHaveLength(5);
    expect(html.match(/<td data-slot="table-cell" class="px-s-4 py-s-3 [^"]*"/g)).toHaveLength(15);
    expect(html).toMatch(/<table data-slot="table" class="w-full border-collapse text-body">/);
    expect(html).toMatch(/scope="col" class="[^"]*uppercase[^"]*text-right[^"]*">Changed/);
  });

  it('heads the undo line "Undo" for a checkpoint with master data, and not for a configuration only one, whose undo line is the last point of its list', () => {
    const undo = 'Before it changes anything, the portal saves the current state as an automatic checkpoint.';
    for (const value of [preview(), preview({ configuration: null })]) expect(renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: value }))).toMatch(new RegExp('>Undo</h3><p class="text-ink">' + undo));
    const only = preview({ checkpoint: { id: ID, name: 'Original configuration', scope: 'configuration-only' }, masters: null, estimates: null });
    expect(renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: only }))).not.toContain('>Undo</h3>');
  });

  it('draws headings, lists and lines as the parts of one column, in ink, with no wrapping sections', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'ready', preview: preview() }));
    expect(html).not.toContain('<section');
    expect(html.match(/<ul class="flex list-disc flex-col gap-s-2 pl-s-5 text-ink[ "]/g)).toHaveLength(2);
    // The column headings are muted in the standard table; the text around it is not.
    expect(html).not.toMatch(/<(p|ul|li|h3) [^>]*text-ink-2/);
  });

  it('says the password hint of the SCR-21 mock-up', () => {
    expect(PASSWORD_HINT).toBe('The password you sign in with. It is asked each time.');
  });

  it('draws the estimate lines in the singular, and only when their count is above 0', () => {
    expect(draw('ready', preview({ estimates: { draft: 1, prepared: 0, lockedBlocked: 1 } }))).toContain('1 Draft estimate uses master data that changes. It keeps its figures until its next Calculate, which uses the restored values.');
    expect(draw('ready', preview({ estimates: { draft: 0, prepared: 1, lockedBlocked: 0 } }))).toContain('1 Prepared estimate uses master data that changes. It keeps its figures until its next Calculate, which uses the restored values.');
    expect(draw('ready', preview({ estimates: { draft: 1, prepared: 0, lockedBlocked: 1 } }))).toContain('1 estimate that is Approved or Quoted uses a material that is removed. It keeps its figures, but it cannot be unlocked until that material is back.');
    const none = draw('ready', preview({ estimates: { draft: 0, prepared: 0, lockedBlocked: 0 } }));
    expect(none).not.toContain('Draft estimate');
    expect(none).not.toContain('Approved or Quoted');
    expect(none).toContain('Estimates, approvals and the audit log are not touched.');
  });

  it('says "Approved or Quoted" for the locked count and never "Approved" alone', () => {
    const words = draw('ready', preview());
    expect(words).not.toMatch(/Approved estimates?\b(?! or)/);
    expect(words).toContain('Approved or Quoted');
  });

  it('a master data only revert (the fields and formulas are the same) does not promise a new version', () => {
    const value = preview({ configuration: null });
    expect(readyShape(value)).toBe('masters-only');
    const words = draw('ready', value);
    expect(words).toContain('The master data goes back to the way it was when this checkpoint was saved. The fields and formulas are the same as they are now, so they do not change. It is done in one step: either all of it changes, or none of it.');
    expect(words).toContain('Fields and formulas: no change. The configuration stays at version 9, and no new version is made.');
    expect(words).not.toContain('is copied as a new version');
  });

  it('"Nothing to revert" for a checkpoint with master data says what the revert does and nothing about how the two states compare (0.88)', () => {
    const words = draw('nothing-to-revert', preview({ outcome: 'nothing-to-revert', configuration: null, masters: null, estimates: null }));
    expect(words).toBe('Nothing to revert. A revert to this checkpoint would change nothing.');
    expect(words).not.toContain('same as the current state');
    expect(words).not.toContain('master data are the same');
  });

  it('"Nothing to revert" for a configuration only checkpoint speaks of fields and formulas only', () => {
    const value = preview({ outcome: 'nothing-to-revert', checkpoint: { id: ID, name: 'Original configuration', scope: 'configuration-only' }, base: { version: 9, masterState: null }, configuration: null, masters: null, estimates: null });
    expect(draw('nothing-to-revert', value)).toBe(
      'Nothing to revert. The fields and formulas of "Original configuration" are the same as they are now. This checkpoint holds the configuration only, so there is no master data to restore either.',
    );
  });
});

describe('AC-C35-6: Configuration only is one note in the dialog, and nothing else says it', () => {
  const only = preview({ checkpoint: { id: ID, name: 'Original configuration', scope: 'configuration-only' }, base: { version: 9, masterState: null }, configuration: { copiedFrom: 1, newVersion: 10 }, masters: null, estimates: null });

  it('has the one notice, the four lines, no count table and no estimate counts', () => {
    expect(readyShape(only)).toBe('configuration-only');
    const words = draw('ready', only);
    expect(words).toContain('Configuration only: master data is not changed.');
    expect(words).toContain('This checkpoint holds the fields and formulas only. Only the fields and formulas go back; the rates, materials and lists stay as they are now.');
    expect(words).toContain('Fields and formulas: version 1 is copied as a new version 10.');
    expect(words).toContain('Estimates are not touched. Approved estimates keep the layout and values they were approved with.');
    expect(words).toContain('A draft estimate uses the reverted layout from its next calculation.');
    expect(words).toContain('Before it changes anything, the portal saves the current state as an automatic checkpoint. Revert to that one to undo this revert.');
    expect(words).not.toContain('counts only');
    expect(words).not.toContain('Process rates');
    expect(words).not.toMatch(/Draft estimates? use/);
  });

  it('is said nowhere on a master data checkpoint', () => {
    expect(draw('ready', preview())).not.toContain('Configuration only');
  });
});

describe('AC-C35-2: the refusals before the password', () => {
  const refusals = {
    materialsInUse: { total: 14, rows: Array.from({ length: 10 }, (_, index) => ({ name: `Invented Sheet ${String(index + 1).padStart(2, '0')}`, openEstimates: index === 0 ? 1 : 2 })) },
    nameCollisions: { total: 1, rows: [{ list: 'treatments' as const, name: 'Textured grey' }] },
    fieldsWithoutRate: { total: 2, rows: [{ letter: 'AW', label: 'Foam Cost' }, { letter: 'AX', label: 'Soft Anodize Cost' }] },
  };
  const refused = preview({ outcome: 'refused', configuration: null, masters: null, estimates: null, refusals });

  it('says the revert has not started and the password was not asked for, then the three groups with names only', () => {
    const words = draw('refused', refused);
    expect(words).toContain('The revert has not started, and your password was not asked for. Fix the points below, then try again.');
    expect(words).toContain('A material that this checkpoint does not have is in use');
    expect(words).toContain('Open estimates (Draft or Prepared) still use it, so it cannot be removed.');
    expect(words).toContain('Invented Sheet 01: used by 1 open estimate');
    expect(words).toContain('Invented Sheet 02: used by 2 open estimates');
    expect(words).toContain('A name would be used twice');
    expect(words).toContain('Treatment "Textured grey": a treatment with this name was added since');
    expect(words).toContain('A field reads a rate that the Process master no longer has');
    // DEF-242 (ux-spec 0.92): adding the rate again does not help, so the line says what does (the older checkpoint with master data, then this one).
    expect(words).toContain(
      "This checkpoint holds the configuration only, so its fields are checked against today's Process master. Adding the rate again does not help, because the portal treats it as a new rate. First revert to a checkpoint saved with master data while the rate still existed, then to this one. The first revert changes the master data too. If neither the list nor Deleted checkpoints has such a checkpoint, this one cannot be reverted to.",
    );
    expect(words).not.toContain('Add the missing rate again');
    expect(words).toContain('AW Foam Cost');
    expect(words).toContain('AX Soft Anodize Cost');
  });

  it('shows the column letter of a field as the shared column tag, read as "Excel column AW", as the SCR-21 mock-up does', () => {
    const html = renderToStaticMarkup(createElement(RevertDetails, { state: 'refused', preview: refused }));
    expect(html).toMatch(/<li><span class="[^"]*bg-nav[^"]*"><span class="sr-only">Excel column <\/span>AW<\/span> Foam Cost<\/li>/);
    expect(html).toMatch(/<li><span class="[^"]*bg-nav[^"]*"><span class="sr-only">Excel column <\/span>AX<\/span> Soft Anodize Cost<\/li>/);
  });

  it('QLT-05 (#1213): a refusal that comes after the password is the same state: the same words and the same groups, taken from the revert\'s answer, with no password field and Revert, and focus on the safe button', () => {
    const late: RevertPhase = { kind: 'refused', refusals };
    const state = dialogState(answered(preview()), late, false);
    expect(state).toBe('refused');
    expect(dialogShape(state, late)).toEqual({ cancel: 'back', primary: null, password: false });
    expect(focusTargetAfterAnswer(state, late, null)).toBe('safe-button');
    // The check had said "ready", so it holds no groups: they come from the answer of the revert.
    const html = text(createElement(RevertDetails, { state, preview: preview(), refusals }));
    expect(html).toContain('Invented Sheet 01: used by 1 open estimate');
    expect(html).toContain('Treatment "Textured grey": a treatment with this name was added since');
    expect(html).toContain('AW Foam Cost');
    // The password was typed this time, so the sentence says it was not checked (the delivery lead's words, 2026-12-25).
    expect(text(createElement(RevertLead, { state, preview: preview(), message: null, afterPassword: true }))).toBe('The revert has not started, and your password was not checked. Fix the points below, then try again.');
  });

  it('ends a group with "and N more" when the total is larger than the rows, and not otherwise', () => {
    const words = draw('refused', refused);
    expect(words).toContain('and 4 more. Fix these first, then try again to see the rest.');
    expect(words.match(/and \d+ more/g)).toHaveLength(1);
  });

  it('draws a group only when its total is above 0', () => {
    const only = preview({ outcome: 'refused', refusals: { ...refusals, materialsInUse: { total: 0, rows: [] }, nameCollisions: { total: 0, rows: [] } }, configuration: null, masters: null, estimates: null });
    const words = draw('refused', only);
    expect(words).not.toContain('A material that this checkpoint does not have is in use');
    expect(words).not.toContain('A name would be used twice');
    expect(words).toContain('A field reads a rate that the Process master no longer has');
  });

  it('is the same markup with no password field or confirm button in any refusal state', () => {
    const html = renderToStaticMarkup(createElement('div', null, createElement(RevertLead, { state: 'refused', preview: refused, message: null }), createElement(RevertDetails, { state: 'refused', preview: refused })));
    expect(html).not.toContain('<input');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('<form');
  });

  it('titles the refusal "Cannot revert to \\"<name>\\" yet"', () => {
    expect(titleKind('refused')).toBe('refused');
  });
});

describe('AC-C35-3 and AC-C35-4: the stopped states', () => {
  it('"something changed" says it in its own words, and nothing was changed', () => {
    expect(draw('changed', preview())).toBe('Something changed since you opened this. Close this window and open Revert again to see the new counts. Nothing was changed.');
    expect(draw('changed', preview())).not.toContain('The configuration or the master data changed while this window was open');
  });

  it('a deleted undo point says so, how to get it back, and that no password was asked for', () => {
    expect(draw('undo-deleted', null)).toBe(
      'The checkpoint that would undo this revert was deleted. This revert cannot be undone from here. If the checkpoint is in Deleted checkpoints, restore it there first, then revert to it. If it was deleted permanently, it can no longer be restored in the portal. Nothing was changed, and your password was not asked for.',
    );
  });

  it('a refusal of the revert is shown in the server\'s sentence', () => {
    expect(draw('stopped', null, 'This checkpoint cannot be restored as it is.')).toBe('This checkpoint cannot be restored as it is.');
  });

  it('uses one pause sentence that is the shared constant of AC-CR3-37', () => {
    expect(STEP_UP_SHARED_LOCK_SENTENCE).toBe('Other actions that ask for your password are paused for that time too.');
  });
});

describe('AC-C35-3 and AC-C35-4: the notice after a revert', () => {
  const result = (overrides: Partial<RevertedCheckpoint> = {}): RevertedCheckpoint => ({
    scope: 'configuration-and-masters',
    configuration: { copiedFrom: 7, version: 10 },
    masters: { processRates: COUNTS(2, 0, 0), customerRates: COUNTS(0, 0, 0), materials: COUNTS(1, 1, 1), treatments: COUNTS(0, 2, 0), exchangeRates: COUNTS(3, 0, 0) },
    estimates: { draft: 2, prepared: 1, lockedBlocked: 2 },
    undoCheckpointId: '00000000-0000-4000-8000-0ddd00000008',
    ...overrides,
  });
  const notice = (value: RevertedCheckpoint, undoPressed = false): string =>
    text(createElement(RevertedNoticeBody, { name: 'Invented Before Insert', baseVersion: 9, result: value, onUndo: () => undefined, undoPressed }));

  it('says the configuration is now the new version, the revert\'s own counts, and the estimate words', () => {
    const words = notice(result());
    expect(words).toContain('Reverted to "Invented Before Insert". The configuration is now version 10.');
    expect(words).toContain('Master data restored, as counts:');
    expect(words).toContain('Process rates: 2 changed, 0 added, 0 removed');
    expect(words).toContain('Customer rates: 0 changed, 0 added, 0 removed');
    expect(words).toContain('Materials: 1 changed, 1 added, 1 removed');
    expect(words).toContain('Treatment / Color list: 0 changed, 2 added, 0 removed');
    expect(words).toContain('Exchange rates: 3 changed, 0 added, 0 removed');
    expect(words).toContain(
      'Estimates are unchanged. 2 Draft estimates and 1 Prepared estimate use the restored values from their next Calculate. 2 estimates that are Approved or Quoted cannot be unlocked until the material that was removed is back.',
    );
  });

  it('says the configuration stays at the shown version when no version was made ("unchanged")', () => {
    const words = notice(result({ configuration: null }));
    expect(words).toContain('Reverted to "Invented Before Insert". The configuration stays at version 9.');
    expect(words).toContain('The fields and formulas did not change, so no new version was made. Master data restored, as counts:');
    expect(words).not.toContain('The configuration is now version');
  });

  it('draws each estimate sentence only when its count is above 0, in the singular for one', () => {
    expect(notice(result({ estimates: { draft: 1, prepared: 0, lockedBlocked: 1 } }))).toContain(
      'Estimates are unchanged. 1 Draft estimate uses the restored values from its next Calculate. 1 estimate that is Approved or Quoted cannot be unlocked until the material that was removed is back.',
    );
    expect(notice(result({ estimates: { draft: 0, prepared: 0, lockedBlocked: 0 } }))).toContain('Estimates are unchanged.');
  });

  it('QLT-01: the server answer to a revert carries no estimate counts, and the notice still says the estimates are unchanged, and nothing more about them', () => {
    const words = notice(result({ estimates: null }));
    expect(words).toContain('Master data restored, as counts:');
    expect(words).toContain('Estimates are unchanged.');
    expect(words).not.toContain('Draft');
    expect(words).not.toContain('Prepared estimate');
    expect(words).not.toContain('Approved or Quoted');
  });

  it('a configuration only revert has no counts and no estimate lines', () => {
    const words = notice(result({ scope: 'configuration-only', masters: null, estimates: null }));
    expect(words).toContain('Reverted to "Invented Before Insert". The configuration is now version 10.');
    expect(words).not.toContain('Master data restored');
    expect(words).not.toContain('Estimates are unchanged');
  });

  it('DEF-242: a configuration only revert also says that its undo restores master data as it was just before, so later changes to it can be lost; a revert with master data does not say it', () => {
    const words = notice(result({ scope: 'configuration-only', masters: null, estimates: null }));
    expect(words).toContain(
      'Changed your mind? Undo this revert. It opens the revert dialog for the automatic checkpoint saved a moment ago. The undo also restores master data as it was just before this revert, so later changes to it can be lost.',
    );
    expect(notice(result())).not.toContain('later changes to it can be lost');
  });

  it('offers "Undo this revert" as the way back, which opens the dialog for the automatic checkpoint, and marks it busy while the dialog\'s code loads', () => {
    expect(notice(result())).toContain('Changed your mind? Undo this revert. It opens the revert dialog for the automatic checkpoint saved a moment ago.');
    expect(notice(result())).not.toContain('The undo also restores master data');
    const html = renderToStaticMarkup(createElement(RevertedNoticeBody, { name: 'x', baseVersion: 9, result: result(), onUndo: () => undefined, undoPressed: true }));
    expect(html).toContain('data-action="undo"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('Revert to the version from before');
  });

  it('is a polite status', () => {
    const html = renderToStaticMarkup(createElement(RevertedNoticeBody, { name: 'x', baseVersion: 9, result: result(), onUndo: () => undefined, undoPressed: false }));
    expect(html).toContain('role="status"');
  });
});

describe('AC-10 (QLT-02, QLT-04): where focus goes in the dialog', () => {
  it('a pause leaves the safe button focused (the field and Revert are disabled; ux-spec 0.88 item 3 and the mock-up: Keep the current state holds focus); a refused password goes back to the field', () => {
    expect(focusTargetAfterAnswer('ready', { kind: 'locked', message: 'x' }, null)).toBe('safe-button');
    expect(focusTargetAfterAnswer('ready', CONFIRM, 'That password is not correct. Try again.')).toBe('password');
  });

  it('the states that take away the password field and Revert put focus on the one button left; the others move nothing', () => {
    expect(focusTargetAfterAnswer('changed', { kind: 'changed' }, null)).toBe('safe-button');
    expect(focusTargetAfterAnswer('stopped', { kind: 'stopped', message: 'x' }, null)).toBe('safe-button');
    expect(focusTargetAfterAnswer('ready', CONFIRM, null)).toBeNull();
    expect(focusTargetAfterAnswer('checking', CONFIRM, null)).toBeNull();
  });

  it('Try again moves focus to Keep the current state before the check starts again, because the Try again button is gone as soon as the phase changes', () => {
    const calls: string[] = [];
    const keep = { focus: () => calls.push('focus keep') };
    retryKeepingFocus(keep, () => calls.push('retry'));
    expect(calls).toEqual(['focus keep', 'retry']);
  });

  it('Try again still retries when the safe button is not there', () => {
    const calls: string[] = [];
    retryKeepingFocus(null, () => calls.push('retry'));
    expect(calls).toEqual(['retry']);
  });

  it('focus moves to the one button the dialog still offers when a state arrives that removes the password field and Revert (something changed, a refusal after the password, no answer)', () => {
    const states: readonly DialogState[] = ['checking', 'check-failed', 'ready', 'nothing-to-revert', 'refused', 'changed', 'stopped', 'gone', 'undo-deleted'];
    expect(states.filter(movesFocusToSafeButton)).toEqual(['changed', 'stopped']);
  });
});

describe('the parts of the SCR-21 mock-up around the words', () => {
  const html = (node: Parameters<typeof renderToStaticMarkup>[0]): string => renderToStaticMarkup(node);
  const noop = (): void => undefined;

  it('puts the undo icon beside the title, a warning triangle for a refusal and a deleted undo point, and an information sign for nothing to revert', () => {
    const icon = (kind: 'revert' | 'refused' | 'nothing' | 'undo-deleted'): string => html(createElement(TitleIcon, { kind }));
    expect(icon('revert')).toContain('lucide-rotate-ccw');
    expect(icon('refused')).toContain('lucide-triangle-alert');
    expect(icon('undo-deleted')).toContain('lucide-triangle-alert');
    expect(icon('nothing')).toContain('lucide-info');
    expect(icon('revert')).toContain('aria-hidden="true"');
  });

  it('draws the warning notices (something changed, a deleted undo point) with the triangle, not the clock', () => {
    for (const state of ['changed', 'undo-deleted'] as const) {
      const markup = html(createElement(RevertLead, { state, preview: preview(), message: null }));
      expect(markup).toContain('lucide-triangle-alert');
      expect(markup).not.toContain('lucide-clock');
      expect(markup).toContain('role="alert"');
    }
  });

  it('draws Checking as a polite status line over four placeholder rows of three lines each', () => {
    const markup = html(createElement(RevertLead, { state: 'checking', preview: null, message: null }));
    expect(markup).toMatch(/^<p role="status">Checking what this revert would change\./);
    expect(markup.match(/data-slot="skeleton"/g)).toHaveLength(12);
    expect(markup.match(/border-b border-border p-s-4/g)).toHaveLength(4);
  });

  it('draws the pause as a red message of the password field that is read out, and does not mark the field as wrong', () => {
    const markup = html(createElement(LockedMessage, { message: 'Too many wrong passwords.' }));
    expect(markup).toMatch(/^<p role="alert" class="[^"]*text-danger[^"]*"><svg[\s\S]*<\/svg>Too many wrong passwords\.<\/p>$/);
  });

  it('draws Revert and Try again as primary buttons with the undo icon, Open Deleted checkpoints as a secondary link, and a spinner in place of the icon while reverting', () => {
    const button = (kind: PrimaryKind, pending = false): string => html(createElement(RevertActionButton, { kind, pending, emptyPassword: false, onRetry: noop }));
    for (const kind of ['revert', 'try-again'] as const) {
      expect(button(kind)).toContain('bg-primary');
      expect(button(kind)).not.toContain('bg-danger');
      expect(button(kind)).toContain('lucide-rotate-ccw');
    }
    expect(button('revert')).toContain('type="submit"');
    expect(button('revert')).not.toContain('disabled=""');
    expect(button('revert-disabled')).toContain('disabled=""');
    expect(html(createElement(RevertActionButton, { kind: 'revert', pending: false, emptyPassword: true, onRetry: noop }))).toContain('disabled=""');
    expect(button('revert', true)).toContain('Reverting');
    expect(button('revert', true)).not.toContain('lucide-rotate-ccw');
    expect(button('open-deleted')).toMatch(/^<a [^>]*class="[^"]*border-border-strong[^"]*" [^>]*href="\/config\/checkpoints\/deleted"|^<a [^>]*href="\/config\/checkpoints\/deleted"/);
    expect(button('open-deleted')).toContain('border-border-strong');
    expect(button(null)).toBe('');
  });

  it('keeps one wide width, 720 px, as the mock-up\'s wide dialog does', () => {
    const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');
    expect(read('src/app/globals.css')).toContain('--dialog-wide-w: 720px;');
    expect(read('src/components/features/config/revert-dialog.tsx')).toContain('<AlertDialogContent className="max-w-(--dialog-wide-w)"');
  });
});

describe('AC-C35-1 (QLT-03, the delivery lead\'s words of 2026-12-24): the polite status line is chosen from the state of the check', () => {
  const READY = 'The check is done. What this revert changes is below.';
  const NOTHING = 'The check is done. Nothing to revert.';
  const REFUSED = 'The check is done. Cannot revert yet. The points to fix are below.';

  const lineFor = (value: PreviewPhase, revert: RevertPhase = CONFIRM): string => checkDoneLine(dialogState(value, revert, false), revert.kind === 'refused');

  it('says each answer in its own words, and nothing in every other state', () => {
    expect(lineFor(answered(preview()))).toBe(READY);
    expect(lineFor(answered(preview({ checkpoint: { id: ID, name: 'Original configuration', scope: 'configuration-only' }, configuration: { copiedFrom: 1, newVersion: 10 }, masters: null, estimates: null })))).toBe(READY);
    expect(lineFor(answered(preview({ outcome: 'nothing-to-revert', configuration: null, masters: null, estimates: null })))).toBe(NOTHING);
    expect(lineFor(answered(preview({ outcome: 'refused', configuration: null, masters: null, estimates: null, refusals: { materialsInUse: { total: 0, rows: [] }, nameCollisions: { total: 0, rows: [] }, fieldsWithoutRate: { total: 1, rows: [{ letter: 'AW', label: 'Foam Cost' }] } } })))).toBe(REFUSED);
    expect(lineFor({ kind: 'checking' })).toBe('');
    expect(lineFor({ kind: 'check-failed' })).toBe('');
    expect(lineFor({ kind: 'gone', httpStatus: 404, message: 'That checkpoint is not in the list.' })).toBe('');
    expect(lineFor(answered(preview()), { kind: 'changed' })).toBe('');
    expect(lineFor(answered(preview()), { kind: 'stopped', message: 'x' })).toBe('');
    expect(lineFor(answered(preview()), { kind: 'unconfirmed' })).toBe('');
  });

  it('QLT-05 (#1213): a refusal that comes after the password changes the ready line to the line of a late refusal, which does not speak of the check', () => {
    const refusals = { materialsInUse: { total: 1, rows: [{ name: 'Invented Sheet 01', openEstimates: 1 }] }, nameCollisions: { total: 0, rows: [] }, fieldsWithoutRate: { total: 0, rows: [] } };
    expect(lineFor(answered(preview()), { kind: 'refused', refusals })).toBe('The revert has not started. The points to fix are below.');
  });

  it('stays the same through saving, a wrong password and a lockout, so it is not announced again', () => {
    const value = answered(preview());
    const phases: readonly RevertPhase[] = [CONFIRM, { kind: 'saving' }, CONFIRM, { kind: 'saving' }, { kind: 'locked', message: 'x' }];
    expect(phases.map((phase) => lineFor(value, phase))).toEqual([READY, READY, READY, READY, READY]);
  });
});
