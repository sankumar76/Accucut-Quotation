'use client';

import { CircleCheck, History, Lock } from 'lucide-react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { Icon } from '@/components/shared/icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import type { CheckpointRow } from '@/lib/config/checkpoints-client';
import { formatIst } from '@/lib/time';

import {
  ALWAYS_KEPT_TAG,
  ALWAYS_KEPT_TITLE,
  AUTOMATIC_TAG,
  CARDS_LABEL,
  configurationVersionLine,
  CURRENT_VERSION_TAG,
  REVERT_ROW_LABEL,
  SEED_MADE,
  TABLE_CAPTION,
  TABLE_REGION_LABEL,
} from './checkpoints-texts';

/**
 * The rows of SCR-21 (STORY-08.06 AC-3, AC-10; CR-03 AQP-670; mock-up SCR-21): a table from 768 px, where it scrolls inside its own named, focusable region and never the page, and a card for each checkpoint below it. It
 * draws the rows it is given and decides nothing: **Current** is the server's flag (`row.current`: the checkpoint holds the configuration and the master data as they are now), and there is no Revert on that row. **Automatic** tags a
 * checkpoint the portal made before a revert, and **Always kept** the original one. Revert opens the dialog of the screen and is named for the checkpoint it reverts to ("Revert to Before AY insert"). The original
 * checkpoint has no person: the time column says it was made when the portal was installed and gives its date under that, as the mock-up draws it (ux-spec 0.88); no "by" line and no hidden words are drawn for it. The screen
 * branches on the server's `protected` flag and never on whether a name is there.
 */

export interface CheckpointsTableProps {
  readonly rows: ReadonlyArray<CheckpointRow>;
  readonly onRevert: (row: CheckpointRow, byKeyboard: boolean) => void;
  /** The row whose dialog's code is still loading: its Revert keeps its pressed look and says it is busy (UX spec 7.3.1 rule 11). */
  readonly pressedRowId: string | null;
}

/** The tags under a name: Current, Automatic, Always kept (an icon and words, never colour alone). */
function Tags({ row }: { readonly row: CheckpointRow }) {
  const automatic = row.kind === 'AUTO_BEFORE_REVERT';
  if (!row.current && !automatic && !row.protected) return null;
  return (
    <div className="mt-s-1 flex flex-wrap gap-s-2">
      {row.current ? (
        <Badge tone="success">
          <Icon icon={CircleCheck} size="badge" />
          {CURRENT_VERSION_TAG}
        </Badge>
      ) : null}
      {automatic ? (
        <Badge tone="neutral">
          <Icon icon={History} size="badge" />
          {AUTOMATIC_TAG}
        </Badge>
      ) : null}
      {row.protected ? (
        <Badge tone="neutral" title={ALWAYS_KEPT_TITLE}>
          <Icon icon={Lock} size="badge" />
          {ALWAYS_KEPT_TAG}
        </Badge>
      ) : null}
    </div>
  );
}

/** "by <name>" for a checkpoint a person saved. The original checkpoint (the server's `protected` flag) has no such line: its time column says it was made when the portal was installed. */
function SavedBy({ row }: { readonly row: CheckpointRow }) {
  if (row.protected || row.savedBy === null) return null;
  return <>by {row.savedBy}</>;
}

function RevertButton({ row, onRevert, pressed }: { readonly row: CheckpointRow; readonly onRevert: CheckpointsTableProps['onRevert']; readonly pressed: boolean }) {
  return (
    <Button
      variant="secondary"
      className="self-start"
      data-action="revert"
      aria-haspopup="dialog"
      {...(pressed ? ({ 'aria-busy': true } as const) : {})}
      onClick={(event) => onRevert(row, event.detail === 0)}
    >
      {REVERT_ROW_LABEL}
      <span className="sr-only"> to {row.name}</span>
    </Button>
  );
}

/** The action cell: Revert on every row but the one the server says is Current. */
function RowAction({ row, onRevert, pressedRowId }: Omit<CheckpointsTableProps, 'rows'> & { readonly row: CheckpointRow }) {
  if (row.current) return null;
  return <RevertButton row={row} onRevert={onRevert} pressed={pressedRowId === row.id} />;
}

function CheckpointsTable(props: CheckpointsTableProps) {
  return (
    <Table regionLabel={TABLE_REGION_LABEL} caption={TABLE_CAPTION}>
      <TableHeader>
        <TableRow>
          <TableHead>Checkpoint</TableHead>
          <TableHead>Saved</TableHead>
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
              <span>{row.protected ? SEED_MADE : formatIst(new Date(row.savedAt))}</span>
              <div className="text-label text-ink-2">{row.protected ? formatIst(new Date(row.savedAt)) : <SavedBy row={row} />}</div>
              <div className="text-label text-ink-2">{configurationVersionLine(row.versionNumber)}</div>
            </TableCell>
            <TableCell className="align-top">
              <RowAction row={row} onRevert={props.onRevert} pressedRowId={props.pressedRowId} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** A card for each checkpoint below 768 px: the name, its tags, when and by whom, the configuration version, then Revert. */
function CheckpointCards(props: CheckpointsTableProps) {
  return (
    <ul aria-label={CARDS_LABEL} className="flex flex-col">
      {props.rows.map((row) => (
        <li key={row.id} data-item-id={row.id} className="flex flex-col gap-s-2 border-b border-border p-s-4 last:border-b-0">
          <span className={cn('min-w-0 font-semibold text-ink', BREAK_LONG_NAMES)}>{row.name}</span>
          <Tags row={row} />
          <p className={cn('text-label text-ink-2', BREAK_LONG_NAMES)}>
            Saved {row.protected ? `${SEED_MADE}, ` : ''}
            {formatIst(new Date(row.savedAt))}
            {row.protected ? null : ' '}
            <SavedBy row={row} />
          </p>
          <p className="text-label text-ink-2">{configurationVersionLine(row.versionNumber)}</p>
          <RowAction row={row} onRevert={props.onRevert} pressedRowId={props.pressedRowId} />
        </li>
      ))}
    </ul>
  );
}

export function CheckpointsList(props: CheckpointsTableProps) {
  return (
    <>
      <div className="hidden md:block">
        <CheckpointsTable {...props} />
      </div>
      <div className="md:hidden">
        <CheckpointCards {...props} />
      </div>
    </>
  );
}
