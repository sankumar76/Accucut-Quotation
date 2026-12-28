'use client';

import { ArrowLeft, History, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState, ErrorState, SkeletonBlock } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

import { DeletedCheckpointsList } from './deleted-checkpoints-table';
import {
  BACK_LABEL,
  CHECKPOINTS_PATH,
  DELETED_DESCRIPTION,
  DELETED_TITLE,
  DIALOG_FAILED_LINE,
  EMPTY_DESCRIPTION,
  EMPTY_TITLE,
  ERROR_DESCRIPTION,
  ERROR_RETRY,
  ERROR_TITLE,
  GONE_LINE,
  goneTitle,
  FOOTNOTE,
  FOOTNOTE_AUTOMATIC,
  FOOTNOTE_MATCHES,
  LIST_TITLE,
  LOADING_LABEL,
  MATCHES_CURRENT_TAG,
  AUTOMATIC_TAG,
  OPEN_LIST_LINK,
  PURGE_DIALOG_FAILED_LINE,
  PURGED_LINE,
  purgedTitle,
  RESTORED_LINE,
  restoredTitle,
} from './deleted-checkpoints-texts';
import { useCheckpointPurge, type CheckpointPurge } from './use-checkpoint-purge';
import { useCheckpointRestore, type CheckpointRestore } from './use-checkpoint-restore';
import { useDeletedCheckpoints, type DeletedCheckpointsData } from './use-deleted-checkpoints';

/**
 * Deleted checkpoints (CR-03, AQP-678; FR-142; ux-spec SCR-21 items 11 and 12; mock-up states `bin`, `binempty`, `binloading`, `binerror`): the list of the checkpoints the Admin deleted, each with Restore, and the dialog that
 * asks for the Admin's password (fetched on the first press, not in the first load, NFR-009). The page has checked the role and sent nothing; the screen asks the route itself, so its Loading and Error states are real:
 * the skeleton after 300 ms, and "We could not load the deleted checkpoints" with "Try again". It decides nothing: the names, the labels, the words of a refusal and the restore are the server's. There is
 * deliberately no `loading.tsx` beside the page (it would turn the 403 of a refused role into a streamed 200, QLT-72). A Restore or a Delete permanently that finds its checkpoint gone (404) is said here, in a warning
 * above the list that takes focus (AQP-690), as the checkpoints page says it for Delete.
 */

const SKELETON_ROWS = 3;
export const RESTORED_NOTICE_ID = 'deleted-checkpoints-restored';
export const PURGED_NOTICE_ID = 'deleted-checkpoints-purged';
export const GONE_NOTICE_ID = 'deleted-checkpoints-gone';

/** The dialog, once its code is here (not in the first load, NFR-009). The checkpoint it is about stays set after it closes, so its text does not change while the panel fades out. */
function RestoreDialogHost({ restore }: { readonly restore: CheckpointRestore }) {
  const Dialog = restore.loader.Overlay;
  if (Dialog === null || restore.target === null) return null;
  return <Dialog open={restore.open} onOpenChange={restore.setOpen} target={restore.target} onRestored={restore.onRestored} onGone={restore.onGone} onStale={restore.onStale} onCloseAutoFocus={restore.onCloseAutoFocus} />;
}

/** The Delete permanently dialog, once its code is here (not in the first load, NFR-009). */
function PurgeDialogHost({ purge }: { readonly purge: CheckpointPurge }) {
  const Dialog = purge.loader.Overlay;
  if (Dialog === null || purge.target === null) return null;
  return <Dialog open={purge.open} onOpenChange={purge.setOpen} target={purge.target} onPurged={purge.onPurged} onGone={purge.onGone} onStale={purge.onStale} onCloseAutoFocus={purge.onCloseAutoFocus} />;
}

/** What the list card shows: the error with "Try again", the skeleton, the empty state, or the rows with their footnote. */
function ListBody({ data, restore, purge }: { readonly data: DeletedCheckpointsData; readonly restore: CheckpointRestore; readonly purge: CheckpointPurge }) {
  if (data.status === 'error' && data.rows === null) {
    return (
      <ErrorState
        title={ERROR_TITLE}
        description={ERROR_DESCRIPTION}
        focusOnMount
        action={
          <Button variant="secondary" onClick={() => void data.refresh()}>
            <Icon icon={RotateCcw} />
            {ERROR_RETRY}
          </Button>
        }
      />
    );
  }
  if (data.rows === null) return <SkeletonBlock rows={SKELETON_ROWS} label={LOADING_LABEL} />;
  if (data.rows.length === 0) return <EmptyState icon={<Icon icon={History} size="state" />} title={EMPTY_TITLE} description={EMPTY_DESCRIPTION} />;
  return (
    <>
      <DeletedCheckpointsList
        rows={data.rows}
        onRestore={(row, byKeyboard) => {
          purge.clearPurged();
          restore.onRestore(row, byKeyboard);
        }}
        onPurge={(row, byKeyboard) => {
          restore.clearRestored();
          purge.onPurge(row, byKeyboard);
        }}
        pressedRowId={restore.pressedRowId}
        pressedPurgeRowId={purge.pressedRowId}
      />
      <p className="px-s-5 pb-s-4 pt-s-3 text-label text-ink-2">
        {FOOTNOTE} <strong>{MATCHES_CURRENT_TAG}</strong> {FOOTNOTE_MATCHES} <strong>{AUTOMATIC_TAG}</strong> {FOOTNOTE_AUTOMATIC}
      </p>
    </>
  );
}

export function DeletedCheckpointsScreen() {
  const data = useDeletedCheckpoints();
  const { read } = data;
  // Each hook ignores a press while the other's dialog code is loading, read when the button is pressed (the later `const` is initialised by then).
  const restore = useCheckpointRestore({ readAgain: data.refresh, listFailed: data.status === 'error', otherPending: () => purge.loader.pending });
  const purge = useCheckpointPurge({ readAgain: data.refresh, listFailed: data.status === 'error', otherPending: () => restore.loader.pending });
  const restored = restore.restored;
  const purged = purge.purged;
  // Only one of the two can hold this at a time: a press on a row clears the other verb's notice.
  const goneName = restored?.kind === 'gone' ? restored.name : purged?.kind === 'gone' ? purged.name : null;

  // The first read starts when the screen opens: the status is `loading` already, so nothing is set first.
  useEffect(() => {
    void read();
  }, [read]);

  // When the dialog closed by itself its button is gone with its row: the notice that says what happened takes focus, so it is read and the next Tab is in the page.
  useEffect(() => {
    if (restored !== null) document.getElementById(restored.kind === 'gone' ? GONE_NOTICE_ID : RESTORED_NOTICE_ID)?.focus();
  }, [restored]);
  useEffect(() => {
    if (purged !== null) document.getElementById(purged.kind === 'gone' ? GONE_NOTICE_ID : PURGED_NOTICE_ID)?.focus();
  }, [purged]);

  return (
    <>
      <p>
        <Button asChild variant="ghost">
          <Link href={CHECKPOINTS_PATH}>
            <Icon icon={ArrowLeft} />
            {BACK_LABEL}
          </Link>
        </Button>
      </p>
      <PageHeader title={DELETED_TITLE} description={DELETED_DESCRIPTION} />
      {restored?.kind !== 'restored' ? null : (
        <Notice tone="success" title={restoredTitle(restored.result.name)} focusId={RESTORED_NOTICE_ID}>
          <span className="block">{RESTORED_LINE}</span>
          <span className="block">
            <Link href={CHECKPOINTS_PATH} className="font-semibold text-primary-ink underline underline-offset-2">
              {OPEN_LIST_LINK}
            </Link>
          </span>
        </Notice>
      )}
      {purged?.kind !== 'purged' ? null : (
        <Notice tone="success" title={purgedTitle(purged.name)} focusId={PURGED_NOTICE_ID}>
          {PURGED_LINE}
        </Notice>
      )}
      {goneName === null ? null : (
        <Notice tone="warn" role="alert" title={goneTitle(goneName)} focusId={GONE_NOTICE_ID}>
          {GONE_LINE}
        </Notice>
      )}
      {restore.loader.failed ? <Notice tone="danger">{DIALOG_FAILED_LINE}</Notice> : null}
      {purge.loader.failed ? <Notice tone="danger">{PURGE_DIALOG_FAILED_LINE}</Notice> : null}
      <Card aria-busy={data.status === 'loading' || undefined} aria-labelledby="deleted-list-title">
        <CardHeader>
          <CardTitle id="deleted-list-title">{LIST_TITLE}</CardTitle>
        </CardHeader>
        <ListBody data={data} restore={restore} purge={purge} />
      </Card>
      <RestoreDialogHost restore={restore} />
      <PurgeDialogHost purge={purge} />
    </>
  );
}
