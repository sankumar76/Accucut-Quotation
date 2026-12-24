'use client';

import { CircleCheck, History, Undo2, User } from 'lucide-react';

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
  RESTORE_ROW_LABEL,
  restoreRowAriaLabel,
  savedLine,
  TABLE_CAPTION,
  TABLE_REGION_LABEL,
} from './deleted-checkpoints-texts';

/**
 * The rows of Deleted checkpoints (CR-03, AQP-678; mock-up SCR-21 state `bin`): a table from 768 px, where it scrolls inside its own named, focusable region and never the page, and a card for each checkpoint below it.
 * It draws the rows it is given and decides nothing: **Matches the current state** is the server's flag (`row.matchesCurrent`). The kind is an icon and a word, **Manual** or **Automatic**, never colour alone.
 * Restore opens the dialog of the screen and is named for the checkpoint ("Restore checkpoint Before AY insert"). The other action of a deleted row, Delete permanently, is the next story's (C3-9).
 */

export interface DeletedCheckpointsTableProps {
  readonly rows: ReadonlyArray<DeletedCheckpointRow>;
  readonly onRestore: (row: DeletedCheckpointRow, byKeyboard: boolean) => void;
  /** The row whose dialog's code is still loading: its Restore keeps its pressed look and says it is busy (UX spec 7.3.1 rule 11). */
  readonly pressedRowId: string | null;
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
              <RestoreButton row={row} onRestore={props.onRestore} pressed={props.pressedRowId === row.id} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** A card for each checkpoint below 768 px: the name, its labels, when it was saved and deleted and by whom, then Restore. */
function DeletedCards(props: DeletedCheckpointsTableProps) {
  return (
    <ul aria-label={CARDS_LABEL} className="flex flex-col">
      {props.rows.map((row) => (
        <li key={row.id} data-item-id={row.id} className="flex flex-col gap-s-2 border-b border-border p-s-4 last:border-b-0">
          <span className={cn('min-w-0 font-semibold text-ink', BREAK_LONG_NAMES)}>{row.name}</span>
          <Tags row={row} />
          <p className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>{savedLine(formatIst(new Date(row.savedAt)), row.savedBy)}</p>
          <p className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>{deletedLine(formatIst(new Date(row.deletedAt)), row.deletedBy)}</p>
          <RestoreButton row={row} onRestore={props.onRestore} pressed={props.pressedRowId === row.id} />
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
