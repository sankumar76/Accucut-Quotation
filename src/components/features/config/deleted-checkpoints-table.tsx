'use client';

import { CircleCheck, History, Trash2, Undo2, User } from 'lucide-react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { Icon } from '@/components/shared/icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import type { DeletedCheckpointRow } from '@/lib/config/deleted-checkpoints-client';
import { formatIst } from '@/lib/time';

import {
  AUTOMATIC_TAG,
  CARDS_LABEL,
  deletedLine,
  MANUAL_TAG,
  MATCHES_CURRENT_TAG,
  PURGE_ROW_LABEL,
  purgeRowAriaLabel,
  RESTORE_ROW_LABEL,
  restoreRowAriaLabel,
  savedLine,
  TABLE_CAPTION,
  TABLE_REGION_LABEL,
} from './deleted-checkpoints-texts';

/**
 * The rows of Deleted checkpoints (CR-03, AQP-678; mock-up SCR-21 state `bin`): a table from 768 px, where it scrolls inside its own named, focusable region and never the page, and a card for each checkpoint below it.
 * It draws the rows it is given and decides nothing: **Matches the current state** is the server's flag (`row.matchesCurrent`). The kind is an icon and a word, **Manual** or **Automatic**, never colour alone.
 * Restore and Delete permanently, one above the other and both 36 px high, open the dialogs of the screen and are named for the checkpoint ("Restore checkpoint Before AY insert", "Delete permanently: Before AY insert").
 * Both are always offered (ux-spec SCR-21 item 11): a restore is never refused for its name, so no row needs a reason on it.
 */

export interface DeletedCheckpointsTableProps {
  readonly rows: ReadonlyArray<DeletedCheckpointRow>;
  readonly onRestore: (row: DeletedCheckpointRow, byKeyboard: boolean) => void;
  readonly onPurge: (row: DeletedCheckpointRow, byKeyboard: boolean) => void;
  /** The row whose Restore dialog's code is still loading: its Restore keeps its pressed look and says it is busy (UX spec 7.3.1 rule 11). */
  readonly pressedRowId: string | null;
  /** The same for Delete permanently. */
  readonly pressedPurgeRowId: string | null;
}

/** The labels under a name: Manual or Automatic always, and "Matches the current state" only when the server says so (an icon and words). */
function Tags({ row }: { readonly row: DeletedCheckpointRow }) {
  const automatic = row.kind === 'AUTO_BEFORE_REVERT';
  return (
    <div className="mt-s-1 flex flex-wrap gap-s-2">
      <Badge tone="neutral">
        <Icon icon={automatic ? History : User} size="badge" />
        {automatic ? AUTOMATIC_TAG : MANUAL_TAG}
      </Badge>
      {row.matchesCurrent ? (
        <Badge tone="info">
          <Icon icon={CircleCheck} size="badge" />
          {MATCHES_CURRENT_TAG}
        </Badge>
      ) : null}
    </div>
  );
}

function RestoreButton({ row, onRestore, pressed }: { readonly row: DeletedCheckpointRow; readonly onRestore: DeletedCheckpointsTableProps['onRestore']; readonly pressed: boolean }) {
  return (
    <Button
      variant="secondary"
      className="h-(--control-h-row) self-start"
      data-action="restore"
      aria-haspopup="dialog"
      aria-label={restoreRowAriaLabel(row.name)}
      {...(pressed ? ({ 'aria-busy': true } as const) : {})}
      onClick={(event) => onRestore(row, event.detail === 0)}
    >
      <Icon icon={Undo2} />
      {RESTORE_ROW_LABEL}
    </Button>
  );
}

function PurgeButton({ row, onPurge, pressed }: { readonly row: DeletedCheckpointRow; readonly onPurge: DeletedCheckpointsTableProps['onPurge']; readonly pressed: boolean }) {
  return (
    <Button
      variant="secondary"
      className="h-(--control-h-row) self-start"
      data-action="purge"
      aria-haspopup="dialog"
      aria-label={purgeRowAriaLabel(row.name)}
      {...(pressed ? ({ 'aria-busy': true } as const) : {})}
      onClick={(event) => onPurge(row, event.detail === 0)}
    >
      <Icon icon={Trash2} />
      {PURGE_ROW_LABEL}
    </Button>
  );
}

/** The two actions of a row, one above the other. */
function RowActions({ row, props }: { readonly row: DeletedCheckpointRow; readonly props: DeletedCheckpointsTableProps }) {
  return (
    <div className="flex flex-col items-start gap-s-2">
      <RestoreButton row={row} onRestore={props.onRestore} pressed={props.pressedRowId === row.id} />
      <PurgeButton row={row} onPurge={props.onPurge} pressed={props.pressedPurgeRowId === row.id} />
    </div>
  );
}

function SavedCell({ row }: { readonly row: DeletedCheckpointRow }) {
  return (
    <>
      <span>{formatIst(new Date(row.savedAt))}</span>
      {row.savedBy === null ? null : <div className="text-label text-ink-2">by {row.savedBy}</div>}
    </>
  );
}

function DeletedTable(props: DeletedCheckpointsTableProps) {
  return (
    <Table regionLabel={TABLE_REGION_LABEL} caption={TABLE_CAPTION}>
      <TableHeader>
        <TableRow>
          <TableHead>Checkpoint</TableHead>
          <TableHead>Saved</TableHead>
          <TableHead>Deleted</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.rows.map((row) => (
          <TableRow key={row.id} data-item-id={row.id}>
            <TableCell className={cn('align-top', BREAK_LONG_NAMES)}>
              <span className="font-semibold text-ink">{row.name}</span>
              <Tags row={row} />
            </TableCell>
            <TableCell className={cn('align-top', BREAK_LONG_NAMES)}>
              <SavedCell row={row} />
            </TableCell>
            <TableCell className={cn('align-top', BREAK_LONG_NAMES)}>
              <span>{formatIst(new Date(row.deletedAt))}</span>
              <div className="text-label text-ink-2">by {row.deletedBy}</div>
            </TableCell>
            <TableCell className="align-top">
              <RowActions row={row} props={props} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** A card for each checkpoint below 768 px: the name, its labels, when it was saved and deleted and by whom, then Restore and Delete permanently. */
function DeletedCards(props: DeletedCheckpointsTableProps) {
  return (
    <ul aria-label={CARDS_LABEL} className="flex flex-col">
      {props.rows.map((row) => (
        <li key={row.id} data-item-id={row.id} className="flex flex-col gap-s-2 border-b border-border p-s-4 last:border-b-0">
          <span className={cn('min-w-0 font-semibold text-ink', BREAK_LONG_NAMES)}>{row.name}</span>
          <Tags row={row} />
          <p className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>{savedLine(formatIst(new Date(row.savedAt)), row.savedBy)}</p>
          <p className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>{deletedLine(formatIst(new Date(row.deletedAt)), row.deletedBy)}</p>
          <RowActions row={row} props={props} />
        </li>
      ))}
    </ul>
  );
}

export function DeletedCheckpointsList(props: DeletedCheckpointsTableProps) {
  return (
    <>
      <div className="hidden md:block">
        <DeletedTable {...props} />
      </div>
      <div className="md:hidden">
        <DeletedCards {...props} />
      </div>
    </>
  );
}
