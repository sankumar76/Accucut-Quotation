'use client';

import { CircleAlert, History, RotateCcw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { FormField } from '@/components/shared/form-field';
import { FIELD_BOX, HINT_TEXT } from '@/components/shared/form-layout';
import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, ErrorState, SkeletonBlock } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { CurrentVersion } from '@/lib/config/checkpoints-client';
import { CHECKPOINT_NAME_MAX_LENGTH, DELETED_CHECKPOINTS_PATH } from '@/lib/config/checkpoint';
import { formatIst } from '@/lib/time';

import { CheckpointsList } from './checkpoints-table';
import {
  CHECKPOINTS_DESCRIPTION,
  CHECKPOINTS_TITLE,
  CHOOSE_ANOTHER_NAME,
  CURRENT_LOADING_LABEL,
  CURRENT_TITLE,
  DELETED_CHECKPOINTS_LINK,
  DIALOG_FAILED_LINE,
  DO_NOT_SAVE,
  EMPTY_DESCRIPTION,
  EMPTY_TITLE,
  ERROR_RETRY,
  ERROR_TITLE,
  estimatesInUseLine,
  LEGEND_AUTOMATIC,
  LEGEND_CURRENT,
  LEGEND_KEPT,
  LIST_TITLE,
  LOADING_LABEL,
  NOTHING_SAVED,
  REVERTED_TITLE,
  SAME_STATE_TITLE,
  sameStateSentence,
  SAVE_ANYWAY,
  SAVE_BUTTON,
  SAVE_HINT,
  SAVE_LABEL,
  SAVE_PLACEHOLDER,
  SAVED_TITLE,
  SAVING_BUTTON,
  SEED_SAVED_BY,
  UNDO_LABEL,
  VERSION_HELP,
} from './checkpoints-texts';
import { DELETE_DIALOG_FAILED_LINE, DELETED_LINE, deletedTitle, GONE_LINE, goneTitle } from './delete-checkpoint-texts';
import { OPEN_BUTTON } from './deleted-checkpoints-texts';
import { useCheckpointData, type CheckpointData } from './use-checkpoint-data';
import { DELETE_NOTICE_ID, useCheckpointsDelete, type CheckpointsDelete } from './use-checkpoints-delete';
import { useCheckpointsRevert, type CheckpointsRevert } from './use-checkpoints-revert';
import { useSaveCheckpoint, type SaveCheckpoint } from './use-save-checkpoint';
import { revertedMessage } from '@/lib/config/checkpoint';
import { GuardedForm } from '@/components/shared/guarded-form';
import { SubmitButton } from '@/components/shared/submit-button';

/**
 * SCR-21 "Checkpoints and versions" (STORY-08.06 AC-2, AC-3, AC-7, AC-10): the current configuration card with the form that saves a checkpoint, the list of checkpoints newest first with a Revert on each row but the
 * one that names the current version, and the revert dialog (fetched on the first press, not in the first load, NFR-009). The page has checked the role and sent nothing; the screen asks the three routes itself, so its
 * Loading and Error states are real: the skeleton after 300 ms, and "We could not load the checkpoints" with "Try again". It decides nothing: the names, the versions, the words of a refusal and the revert are the
 * server's. There is deliberately no `loading.tsx` beside the page (it would turn the 403 of a refused role into a streamed 200, QLT-72).
 */

const SKELETON_ROWS = 4;
const CURRENT_SKELETON_ROWS = 3;
const NAME_ID = 'checkpoint-name';
const HELP_ID = `${NAME_ID}-help`;
const ERROR_ID = `${NAME_ID}-error`;
const SAME_STATE_NOTICE_ID = 'checkpoint-same-state';

/** The current configuration card (AC-3): the version, who saved it and when (IST), and how many estimates use it. */
function CurrentCard({ current }: { readonly current: CurrentVersion | null }) {
  return (
    <Card aria-labelledby="current-title">
      <CardHeader>
        <CardTitle id="current-title">{CURRENT_TITLE}</CardTitle>
      </CardHeader>
      <CardContent>
        {current === null ? (
          <SkeletonBlock rows={CURRENT_SKELETON_ROWS} label={CURRENT_LOADING_LABEL} />
        ) : (
          <dl className="grid grid-cols-[auto_1fr] gap-x-s-4 gap-y-s-2">
            <dt className="text-ink-2">Version</dt>
            <dd className="font-semibold text-ink">{current.number}</dd>
            <dt className="text-ink-2">Saved</dt>
            <dd>
              {formatIst(new Date(current.savedAt))}
              {current.savedBy === null ? ` (${SEED_SAVED_BY.toLowerCase()})` : ` by ${current.savedBy}`}
            </dd>
            <dt className="text-ink-2">In use by</dt>
            <dd>{estimatesInUseLine(current.estimatesInUse)}</dd>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * The form that saves a checkpoint (AC-2; CR-03 AQP-670): one labelled name field, the hint, the help line on what makes a version, the sentence when the name is refused (with the danger notice "Choose a different name."
 * above the form, and, when the server says the name is in Deleted checkpoints, the link to it: DL-959, ux-spec 0.87), the same-state warning when the portal says a
 * checkpoint holds this state already, and the buttons. The warning is the server's answer to Save (409 `CHECKPOINT_SAME_STATE`, naming the checkpoint): the screen compares nothing. While it shows, Save checkpoint is
 * replaced by **Save anyway** and **Do not save**, and focus is on the warning. The help line and the error are drawn here, not by `FormField`, because the spec puts the help line between the hint and the error; the
 * field names its hint, the help line and the error, in that order.
 */
export function SaveForm({ save }: { readonly save: SaveCheckpoint }) {
  const warningRef = useRef<HTMLDivElement>(null);
  const warned = save.sameState !== null;
  // The warning is an alert that takes focus when it appears, so it is read before anything is pressed.
  useEffect(() => {
    if (warned) warningRef.current?.focus();
  }, [warned]);
  return (
    <GuardedForm
      noValidate
      className="flex flex-col gap-s-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save.submit();
      }}
    >
      {save.nameRefusal === null ? null : (
        <Notice tone="danger" title={CHOOSE_ANOTHER_NAME}>
          <span className="block">{NOTHING_SAVED}</span>
          {save.nameRefusal.inDeleted ? (
            <span className="block">
              <Link href={DELETED_CHECKPOINTS_PATH} className="font-semibold text-primary-ink underline underline-offset-2">
                {DELETED_CHECKPOINTS_LINK}
              </Link>
            </span>
          ) : null}
        </Notice>
      )}
      <div className={FIELD_BOX}>
        <FormField id={NAME_ID} label={SAVE_LABEL} hint={SAVE_HINT}>
          {(control) => (
            <Input
              {...control}
              ref={save.inputRef}
              name="name"
              autoComplete="off"
              placeholder={SAVE_PLACEHOLDER}
              maxLength={CHECKPOINT_NAME_MAX_LENGTH * 2}
              value={save.name}
              onChange={(event) => save.setName(event.target.value)}
              aria-describedby={[control['aria-describedby'], HELP_ID, save.error === null ? undefined : ERROR_ID].filter((id) => id !== undefined).join(' ')}
              aria-invalid={save.error === null ? undefined : true}
            />
          )}
        </FormField>
        <p id={HELP_ID} className={HINT_TEXT}>
          {VERSION_HELP}
        </p>
        {save.error === null ? null : (
          <p id={ERROR_ID} className="flex items-start gap-s-1 text-label font-semibold text-danger">
            <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
            {save.error}
          </p>
        )}
      </div>
      {save.sameState === null ? null : (
        <div ref={warningRef} id={SAME_STATE_NOTICE_ID} role="alert" tabIndex={-1} className="outline-none">
          <Notice tone="warn" title={SAME_STATE_TITLE} role="none">
            {sameStateSentence(save.sameState.earlierName, save.sameState.newName)}
          </Notice>
        </div>
      )}
      {save.sameState === null ? (
        <SubmitButton className="self-start" loading={save.saving}>
          {save.saving ? SAVING_BUTTON : SAVE_BUTTON}
        </SubmitButton>
      ) : (
        <div className="flex flex-wrap gap-s-2">
          <SubmitButton loading={save.saving}>{save.saving ? SAVING_BUTTON : SAVE_ANYWAY}</SubmitButton>
          <Button type="button" variant="secondary" disabled={save.saving} onClick={save.dismissSameState}>
            {DO_NOT_SAVE}
          </Button>
        </div>
      )}
    </GuardedForm>
  );
}

/**
 * What stands above the cards: a saved or unconfirmed save (polite or alert), the success of a revert with its undo (AC-7), the notice after a delete (CR-03 C3-7: the checkpoint moved to Deleted checkpoints, with the link
 * to it, or was not in the list any more) and the line for a dialog whose code did not arrive.
 */
function Notices({ save, revert, removal }: { readonly save: SaveCheckpoint; readonly revert: CheckpointsRevert; readonly removal: CheckpointsDelete }) {
  const { notice } = revert;
  return (
    <>
      {save.notice === null ? null : (
        <Notice tone={save.notice.tone} {...(save.notice.tone === 'success' ? { title: SAVED_TITLE } : {})}>
          {save.notice.text}
        </Notice>
      )}
      {notice === null ? null : (
        <Notice tone="success" title={REVERTED_TITLE}>
          <span className="block">{revertedMessage(notice.copiedFrom, notice.version)}</span>
          <Button variant="secondary" className="mt-s-2" data-action="undo" aria-haspopup="dialog" {...(revert.undoPressed ? ({ 'aria-busy': true } as const) : {})} onClick={(event) => revert.onUndo(event.detail === 0)}>
            <Icon icon={History} />
            {UNDO_LABEL}
          </Button>
        </Notice>
      )}
      {removal.notice === null ? null : removal.notice.kind === 'deleted' ? (
        <Notice tone="success" title={deletedTitle(removal.notice.name)} focusId={DELETE_NOTICE_ID}>
          <span className="block">{DELETED_LINE}</span>
          <span className="block">
            <Link href={DELETED_CHECKPOINTS_PATH} className="font-semibold text-primary-ink underline underline-offset-2">
              {DELETED_CHECKPOINTS_LINK}
            </Link>
          </span>
        </Notice>
      ) : (
        <Notice tone="warn" role="alert" title={goneTitle(removal.notice.name)} focusId={DELETE_NOTICE_ID}>
          {GONE_LINE}
        </Notice>
      )}
      {revert.loader.failed ? <Notice tone="danger">{DIALOG_FAILED_LINE}</Notice> : null}
      {removal.loader.failed ? <Notice tone="danger">{DELETE_DIALOG_FAILED_LINE}</Notice> : null}
    </>
  );
}

/** The dialog, once its code is here (not in the first load, NFR-009). The version it is about stays set after it closes, so its text does not change while the panel fades out. */
function RevertDialogHost({ revert }: { readonly revert: CheckpointsRevert }) {
  const Dialog = revert.loader.Overlay;
  if (Dialog === null || revert.target === null) return null;
  return <Dialog open={revert.open} onOpenChange={revert.setOpen} target={revert.target} baseVersion={revert.base} onReverted={revert.onReverted} onStale={revert.onStale} onCloseAutoFocus={revert.onCloseAutoFocus} />;
}

/** The delete dialog, once its code is here (not in the first load, NFR-009). The checkpoint it is about stays set after it closes, so its text does not change while the panel fades out. */
function DeleteDialogHost({ removal }: { readonly removal: CheckpointsDelete }) {
  const Dialog = removal.loader.Overlay;
  if (Dialog === null || removal.target === null) return null;
  return <Dialog open={removal.open} onOpenChange={removal.setOpen} target={removal.target} onDeleted={removal.onDeleted} onGone={removal.onGone} onStale={removal.onStale} onCloseAutoFocus={removal.onCloseAutoFocus} />;
}

/** What the list card shows: the error with "Try again", the skeleton, the empty state, or the rows. */
function ListBody({ data, revert, removal }: { readonly data: CheckpointData; readonly revert: CheckpointsRevert; readonly removal: CheckpointsDelete }) {
  if (data.status === 'error' && data.rows === null) {
    return (
      <ErrorState
        title={ERROR_TITLE}
        focusOnMount
        action={
          <Button onClick={() => void data.refresh()}>
            <Icon icon={RotateCcw} />
            {ERROR_RETRY}
          </Button>
        }
      />
    );
  }
  if (data.rows === null || data.current === null) return <SkeletonBlock rows={SKELETON_ROWS} label={LOADING_LABEL} />;
  if (data.rows.length === 0) return <EmptyState icon={<Icon icon={History} size="state" />} title={EMPTY_TITLE} description={EMPTY_DESCRIPTION} />;
  return (
    <>
      <CheckpointsList rows={data.rows} onRevert={revert.onRevert} pressedRowId={revert.pressedRowId} onDelete={removal.onDelete} pressedDeleteId={removal.pressedId} />
      <p className="px-s-5 pb-s-4 pt-s-3 text-label text-ink-2">
        <strong>Current</strong> {LEGEND_CURRENT} <strong>Automatic</strong> {LEGEND_AUTOMATIC} {LEGEND_KEPT}
      </p>
    </>
  );
}

export function CheckpointsScreen() {
  const data = useCheckpointData();
  const { read } = data;
  const save = useSaveCheckpoint({ onChanged: () => void data.refresh() });
  const revert = useCheckpointsRevert({ readAgain: data.refresh, listFailed: data.status === 'error', currentNumber: data.current?.number ?? null });
  const removal = useCheckpointsDelete({ readAgain: data.refresh, listFailed: data.status === 'error' });

  // The first read starts when the screen opens: the status is `loading` already, so nothing is set first.
  useEffect(() => {
    void read();
  }, [read]);

  return (
    <>
      <PageHeader title={CHECKPOINTS_TITLE} description={CHECKPOINTS_DESCRIPTION} />
      <Notices save={save} revert={revert} removal={removal} />
      <div className="flex flex-col gap-s-4 lg:flex-row lg:items-start">
        <div className="flex flex-col gap-s-4 lg:w-[22rem] lg:shrink-0">
          <CurrentCard current={data.current} />
          <Card>
            <CardContent>
              <SaveForm save={save} />
            </CardContent>
          </Card>
        </div>
        <Card className="min-w-0 flex-1" aria-busy={data.status === 'loading' || undefined}>
          <CardHeader>
            <CardTitle>{LIST_TITLE}</CardTitle>
            <Button asChild variant="secondary" className="ml-auto h-(--control-h-row)">
              <Link href={DELETED_CHECKPOINTS_PATH}>
                <Icon icon={Trash2} />
                {OPEN_BUTTON}
              </Link>
            </Button>
          </CardHeader>
          <ListBody data={data} revert={revert} removal={removal} />
        </Card>
      </div>
      <RevertDialogHost revert={revert} />
      <DeleteDialogHost removal={removal} />
    </>
  );
}
