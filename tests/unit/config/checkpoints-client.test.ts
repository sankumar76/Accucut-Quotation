import { describe, expect, it } from 'vitest';

import { listCheckpoints, readCurrentVersion, revertToCheckpoint, saveCheckpoint } from '@/lib/config/checkpoints-client';
import { phaseAfterRevert, phaseAfterSave, type RevertPhase } from '@/lib/config/checkpoints-phase';
import type { Outcome } from '@/lib/api-client';
import { REVERT_BASE_CHANGED_CODE, REVERT_REFUSED_CODE, STEP_UP_FAILED_CODE, STEP_UP_LOCKED_CODE } from '@/lib/errors';

/**
 * STORY-08.06 AC-2 to AC-4, AC-7, AC-10: the browser's side of the three routes, and what the screen shows after each answer, as pure rules with no browser. The server decides everything (the role, the target, the
 * base version, the password); these files only turn its answers into values the screen can show. Every name is invented.
 */

const ROW = { id: '00000000-0000-4000-8000-0ddd00000001', name: 'Before AY insert', versionNumber: 7, savedAt: '2026-11-01T11:30:00.000Z', savedBy: 'Invented Admin', kind: 'MANUAL', scope: 'configuration-and-masters', current: false, protected: false } as const;

const UNDO = '00000000-0000-4000-8000-0ddd00000008';
const ANSWER = { scope: 'configuration-and-masters', configuration: { copiedFrom: 7, version: 9 }, masters: null, estimates: null, undoCheckpointId: UNDO };
const COUNTS = { changed: 2, added: 0, removed: 1 };
const MASTERS = { processRates: COUNTS, customerRates: COUNTS, materials: COUNTS, treatments: COUNTS, exchangeRates: { changed: 1, added: 0, removed: 0 } };
const ESTIMATES = { draft: 2, prepared: 1, lockedBlocked: 3 };

const answer = (status: number, body: unknown): typeof fetch => () => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } }));
const problem = (status: number, code: string, title: string, extra: Record<string, unknown> = {}): typeof fetch => answer(status, { type: 'about:blank', title, status, code, ...extra });

describe('the three calls', () => {
  it('reads the list, a row by row, and refuses an answer that is not a list of rows', async () => {
    expect(await listCheckpoints(answer(200, { checkpoints: [ROW] }))).toEqual({ status: 'ok', value: [ROW] });
    expect(await listCheckpoints(answer(200, { checkpoints: [{ ...ROW, versionNumber: 'seven' }] }))).toEqual({ status: 'failed' });
    // The flags of the server are required, and read as the server sends them (AQP-670).
    for (const broken of [{ kind: 'OTHER' }, { scope: 'everything' }, { current: 'yes' }, { protected: 1 }]) expect(await listCheckpoints(answer(200, { checkpoints: [{ ...ROW, ...broken }] }))).toEqual({ status: 'failed' });
    expect(await listCheckpoints(answer(200, { checkpoints: [{ ...ROW, kind: 'AUTO_BEFORE_REVERT', scope: 'configuration-only', current: true, protected: true }] }))).toMatchObject({ status: 'ok' });
    expect(await listCheckpoints(answer(200, { rows: [] }))).toEqual({ status: 'failed' });
  });

  it('reads the current version line', async () => {
    const line = { number: 9, savedBy: null, savedAt: '2026-11-02T06:00:00.000Z', estimatesInUse: 3 };
    expect(await readCurrentVersion(answer(200, line))).toEqual({ status: 'ok', value: line });
    expect(await readCurrentVersion(answer(200, { number: '9' }))).toEqual({ status: 'failed' });
  });

  it('saves a name and sends it in the body', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(201, ROW)(url, init);
    };
    expect(await saveCheckpoint('Before AY insert', false, doFetch)).toEqual({ status: 'ok', value: ROW });
    expect(sent?.url).toBe('/api/v1/config/checkpoints');
    expect(sent?.init?.method).toBe('POST');
    expect(JSON.parse(String(sent?.init?.body))).toEqual({ name: 'Before AY insert', confirmSameState: false });
  });

  it('sends the confirmation of a same-state warning when it is asked to', async () => {
    let sent: RequestInit | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = init;
      return answer(201, ROW)(url, init);
    };
    await saveCheckpoint('Before AY insert', true, doFetch);
    expect(JSON.parse(String(sent?.body))).toEqual({ name: 'Before AY insert', confirmSameState: true });
  });

  it('reverts by checkpoint ID with the password, the base version and the base master state in the body, and reads the answer', async () => {
    let sent: { url: string; init: RequestInit | undefined } | undefined;
    const doFetch: typeof fetch = (url, init) => {
      sent = { url: String(url), init };
      return answer(200, ANSWER)(url, init);
    };
    expect(await revertToCheckpoint(ROW.id, 'Invented-pw-1', 8, null, doFetch)).toEqual({ status: 'ok', value: { scope: 'configuration-and-masters', configuration: { copiedFrom: 7, version: 9 }, masters: null, estimates: null, undoCheckpointId: UNDO } });
    expect(sent?.url).toBe(`/api/v1/config/checkpoints/${ROW.id}/revert`);
    expect(JSON.parse(String(sent?.init?.body))).toEqual({ password: 'Invented-pw-1', baseVersion: 8, baseMasterState: null });
    await revertToCheckpoint(ROW.id, 'Invented-pw-1', 8, 'a'.repeat(64), doFetch);
    expect(JSON.parse(String(sent?.init?.body))).toMatchObject({ baseMasterState: 'a'.repeat(64) });
  });

  it('reads a master data only answer, which made no version (configuration null)', async () => {
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, configuration: null }))).toEqual({ status: 'ok', value: { scope: 'configuration-and-masters', configuration: null, masters: null, estimates: null, undoCheckpointId: UNDO } });
  });

  it('reads the revert\'s own counts per list and for the estimates (AC-C35-3), and refuses a count of the wrong shape', async () => {
    const answered = await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, masters: MASTERS, estimates: ESTIMATES }));
    expect(answered).toEqual({ status: 'ok', value: { scope: 'configuration-and-masters', configuration: { copiedFrom: 7, version: 9 }, masters: MASTERS, estimates: ESTIMATES, undoCheckpointId: UNDO } });
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, masters: { ...MASTERS, materials: { changed: -1, added: 0, removed: 0 } } }))).toEqual({ status: 'failed' });
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, estimates: { draft: 1 } }))).toEqual({ status: 'failed' });
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, scope: 'everything' }))).toEqual({ status: 'failed' });
  });

  it('says "failed" for an answer that is not the revert\'s', async () => {
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { version: 9 }))).toEqual({ status: 'failed' });
    expect(await revertToCheckpoint(ROW.id, 'x', 8, null, answer(200, { ...ANSWER, configuration: { copiedFrom: 'seven', version: 9 } }))).toEqual({ status: 'failed' });
  });
});

describe('AC-2: what the screen shows after a save', () => {
  it('a saved checkpoint is the saved notice with its name', async () => {
    expect(phaseAfterSave(await saveCheckpoint('x', false, answer(201, ROW)))).toEqual({ saved: ROW });
  });

  it('a name the server refuses is its sentence under the name field, for the empty, the long and the taken name alike', async () => {
    expect(phaseAfterSave(await saveCheckpoint('', false, problem(422, 'VALIDATION_FAILED', 'Check the form.', { errors: [{ field: 'name', message: 'Enter a name for this checkpoint.' }] })))).toEqual({ nameError: 'Enter a name for this checkpoint.' });
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', 'A checkpoint with this name already exists. Names must be unique.')))).toEqual({
      nameError: 'A checkpoint with this name already exists. Names must be unique.',
    });
  });

  it('a name in Deleted checkpoints is the same kind of refusal, with the place from the where member and not from the words (DL-959)', async () => {
    const IN_DELETED = 'A checkpoint with this name is in Deleted checkpoints.';
    const LISTED = 'A checkpoint with this name already exists. Names must be unique.';
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', IN_DELETED, { where: 'deleted' })))).toEqual({ nameError: IN_DELETED, inDeleted: true });
    // The place is the member's: other words with where deleted still say deleted, and the deleted words with where listed do not.
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', 'Another sentence.', { where: 'deleted' })))).toEqual({ nameError: 'Another sentence.', inDeleted: true });
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', IN_DELETED, { where: 'listed' })))).toEqual({ nameError: IN_DELETED });
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', LISTED)))).toEqual({ nameError: LISTED });
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_NAME_TAKEN', LISTED, { where: 'elsewhere' })))).toEqual({ nameError: LISTED });
  });

  it('a same-state refusal is the warning that names the earlier checkpoint, and it is not an error under the field (AC-C32-4)', async () => {
    const refused = problem(409, 'CHECKPOINT_SAME_STATE', 'This state already has a checkpoint.', { sameAs: { id: ROW.id, name: 'After rework column' } });
    expect(phaseAfterSave(await saveCheckpoint('x', false, refused))).toEqual({ sameState: { name: 'After rework column' } });
  });

  it('a same-state refusal that names nothing is said under the field in the words of the server, so the Admin is never shown a warning with an empty name', async () => {
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_SAME_STATE', 'This state already has a checkpoint.')))).toEqual({ nameError: 'This state already has a checkpoint.' });
    expect(phaseAfterSave(await saveCheckpoint('x', false, problem(409, 'CHECKPOINT_SAME_STATE', 'This state already has a checkpoint.', { sameAs: { id: ROW.id, name: '' } })))).toMatchObject({ nameError: expect.any(String) });
  });

  it('a lost answer says so and asks the screen to read the list again, because the save may have gone through', async () => {
    expect(phaseAfterSave({ status: 'failed' })).toMatchObject({ unconfirmed: true });
  });
});

describe('AC-4 and AC-7: what the revert dialog shows after the answer', () => {
  const revert = async (fetcher: typeof fetch): Promise<ReturnType<typeof phaseAfterRevert>> => phaseAfterRevert(await revertToCheckpoint(ROW.id, 'pw', 8, null, fetcher));

  it('success is the new version and the undo, and nothing else', async () => {
    expect(await revert(answer(200, ANSWER))).toEqual({ reverted: { scope: 'configuration-and-masters', configuration: { copiedFrom: 7, version: 9 }, masters: null, estimates: null, undoCheckpointId: UNDO } });
  });

  it('a wrong password stays on the confirm state with the sentence and "Try again" under the field', async () => {
    expect(await revert(problem(422, STEP_UP_FAILED_CODE, 'That password is not correct.'))).toEqual({
      phase: { kind: 'confirm' } satisfies RevertPhase,
      passwordError: 'That password is not correct. Try again.',
      stale: false,
    });
  });

  it('a block (429) is its own state with the sentence that says the state is unchanged, and the shared pause sentence last (AC-C35-3, AC-CR3-37)', async () => {
    expect(await revert(problem(429, STEP_UP_LOCKED_CODE, 'Too many wrong passwords. Try again in 15 minutes.'))).toEqual({
      phase: { kind: 'locked', message: 'Too many wrong passwords. Try again in 15 minutes. The state is unchanged. Other actions that ask for your password are paused for that time too.' },
      passwordError: null,
      stale: false,
    });
  });

  it('a base that changed is its own state, with no sentence of the server\'s, and the dialog does not read the lists again (AC-C35-3)', async () => {
    expect(await revert(problem(409, REVERT_BASE_CHANGED_CODE, 'The configuration was changed while you were reverting.'))).toEqual({ phase: { kind: 'changed' }, passwordError: null, stale: false });
  });

  it('nothing to revert, an unusable target and a checkpoint that is gone are stopped with the server\'s sentence, and the lists are read again where they are out of date', async () => {
    expect(await revert(problem(409, 'NOTHING_TO_REVERT', 'A revert to this checkpoint would change nothing.'))).toMatchObject({ phase: { kind: 'stopped', message: 'A revert to this checkpoint would change nothing.' }, stale: true });
    // The server's title for this error type is generic; the sentences are in `errors`, one for each field, and the screen shows them all.
    expect(await revert(problem(422, 'VALIDATION_FAILED', 'Check the values and try again.', { errors: [{ field: 'AL Cutting Cost', message: 'AL Cutting Cost uses a rate that is no longer in the Process master.' }, { field: 'AM Notch Cost', message: 'AM Notch Cost uses a rate that is no longer in the Process master.' }] }))).toMatchObject({
      phase: { kind: 'stopped', message: 'AL Cutting Cost uses a rate that is no longer in the Process master. AM Notch Cost uses a rate that is no longer in the Process master.' },
      stale: false,
    });
    // A checkpoint that cannot be restored as it is: the title, no password asked, and the lists are not out of date (the names are in the answer's `refusals`, which the preview of C3-3b shows).
    expect(await revert(problem(422, REVERT_REFUSED_CODE, 'This checkpoint cannot be restored as it is.'))).toEqual({ phase: { kind: 'stopped', message: 'This checkpoint cannot be restored as it is.' }, passwordError: null, stale: false });
    expect(await revert(problem(404, 'CHECKPOINT_NOT_FOUND', 'That checkpoint is not in the list.'))).toMatchObject({ phase: { kind: 'stopped' }, stale: true });
  });

  it('QLT-05 (#1213): a refusal after the password that carries its groups shows them (the same groups as the check), and the lists are not out of date; a refusal whose groups are missing or of the wrong shape keeps the server\'s title', async () => {
    const refusals = {
      materialsInUse: { total: 1, rows: [{ name: 'Invented Sheet 01', openEstimates: 2 }] },
      nameCollisions: { total: 1, rows: [{ list: 'treatments' as const, name: 'Textured grey' }] },
      fieldsWithoutRate: { total: 1, rows: [{ letter: 'AW', label: 'Foam Cost' }] },
    };
    expect(await revert(problem(422, REVERT_REFUSED_CODE, 'This checkpoint cannot be restored as it is.', { refusals }))).toEqual({ phase: { kind: 'refused', refusals } satisfies RevertPhase, passwordError: null, stale: false });
    const wrong = { ...refusals, nameCollisions: { total: 1, rows: [{ list: 'machines', name: 'Invented' }] } };
    expect(await revert(problem(422, REVERT_REFUSED_CODE, 'This checkpoint cannot be restored as it is.', { refusals: wrong }))).toEqual({ phase: { kind: 'stopped', message: 'This checkpoint cannot be restored as it is.' }, passwordError: null, stale: false });
  });

  it('a lost answer is "unconfirmed" and asks for the lists to be read again, because the revert may have gone through', () => {
    const lost: Outcome<never> = { status: 'failed' };
    expect(phaseAfterRevert(lost)).toEqual({ phase: { kind: 'unconfirmed' }, passwordError: null, stale: true });
  });
});
