'use client';

import { Lock, Minus, Pencil, Plus, TriangleAlert, Undo2, X, type LucideIcon } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/cn';
import type { CustomerImportPreview, ImportPreviewRow, ImportWarning } from '@/lib/masters/customer-import-preview';

import { barSummary, IMPORT_BUTTON_ID, importButtonText, NOTHING_TO_WRITE, OUT_OF_DATE_BAR, PREVIEW_AGAIN, TICK_TO_CONTINUE, tickBoxText } from './customer-import-confirm-texts';
import { CustomerImportDownloadCard } from './customer-import-download-card';
import { CHOOSE_ANOTHER_FILE } from './customer-import-texts';
import type { ConfirmState } from './use-customer-import';
import {
  ACTIONS_REGION,
  BACK_TO_CUSTOMERS,
  CANCEL_IMPORT,
  CLEAR_FILTER,
  EMPTY_PANEL,
  FIELD_LABEL,
  HOW_READ_TITLE,
  NO_FIELD_CLEARED,
  NO_ROW_LOSES_DATA,
  NOTHING_TEXT,
  NOTHING_TITLE,
  PAGE_SIZE,
  PANEL_HEADING,
  PANEL_LINE,
  PREVIEW_HEADING,
  RATES_FOOT,
  SHOW_MORE,
  SPELLING_FOOT,
  SUMMARY_TITLE,
  TAB_LABEL,
  TAB_ORDER,
  cardBadges,
  fileLine,
  firstTab,
  howReadLines,
  losesData,
  moreShownText,
  nothingToImport,
  reasonSentence,
  showingText,
  summaryLines,
  tabCount,
  tiles,
  warningSentence,
  type CardBadgeIcon,
  type PreviewTab,
} from './customer-import-preview-texts';
import type { CustomerListDownloadState } from './use-customer-list-download';

/**
 * SCR-28's second step, "Check the preview" (STORY-14.02 AC-5 to AC-8, AC-10; ux-spec 0.11.8; the mock-up SCR-28.html): the tiles, the summary notice, "How your file was read" and the six tabs. It shows the answer
 * and decides nothing; the action bar holds the tick box (only when the preview clears a field or removes a phone number), "Cancel import" and "Import N customers", which opens the password dialog of the screen
 * (STORY-14.03). There is no control that downloads the problem rows: the Admin fixes the file and imports again (DL-748). The values come from the rows of the one answer; a reason never carries a cell value.
 *
 * Its code is fetched after the page is up (`useLazyComponent` in the screen; NFR-009): the Choose step, which every visit shows, has no use for it.
 */

type Row<K extends ImportPreviewRow['kind']> = Extract<ImportPreviewRow, { kind: K }>;

const EMPTY_CELL = <span className="text-ink-2">Empty</span>;
const NOT_ENTERED = <span className="text-ink-2">Not entered</span>;
export const valueOf = (value: string | null): ReactNode => (value === null || value === '' ? EMPTY_CELL : <span className="[overflow-wrap:anywhere]">{value}</span>);

/** A list of rows in pages of 50: "Show 50 more" shows the next page and tells a screen reader how many rows came. */
function Paged<T>({ items, children, label }: { readonly items: ReadonlyArray<T>; readonly children: (shown: ReadonlyArray<T>) => ReactNode; readonly label: string }) {
  const [count, setCount] = useState(PAGE_SIZE);
  const [announced, setAnnounced] = useState('');
  const shown = items.slice(0, count);
  const rest = items.length - shown.length;
  return (
    <>
      {children(shown)}
      {rest > 0 ? (
        <div className="flex flex-wrap items-center gap-s-3">
          <Button
            variant="secondary"
            onClick={() => {
              const next = Math.min(PAGE_SIZE, rest);
              setCount(count + PAGE_SIZE);
              setAnnounced(moreShownText(next));
            }}
          >
            {SHOW_MORE}
            <span className="sr-only"> rows of {label}</span>
          </Button>
          <span className="text-label text-ink-2">
            Showing {shown.length} of {items.length}.
          </span>
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {announced}
      </p>
    </>
  );
}

function WarningNote({ row, warning }: { readonly row: Exclude<ImportPreviewRow, Row<'problem'>>; readonly warning: ImportWarning }) {
  return (
    <Notice tone="warn">
      <span className="font-semibold">
        Warning, row {row.excelRow}, {row.shortName}.
      </span>{' '}
      {warningSentence(warning, row)}
    </Notice>
  );
}

function WarningNotes({ row }: { readonly row: Exclude<ImportPreviewRow, Row<'problem'>> }) {
  return (
    <>
      {row.warnings.map((warning) => (
        <WarningNote key={warning.code} row={row} warning={warning} />
      ))}
    </>
  );
}

/** The one place a value of the file's own wrapping rule lives: names, Codes, headings and sentences wrap at any letter (WCAG 1.4.10, 360 px). */
export const WRAP = '[overflow-wrap:anywhere]';

/** State, Pincode and Country that have a value, joined by a comma and a space; `null` when none has. */
const placesOf = (fields: Row<'add'>['fields']): string | null => [fields.state, fields.pincode, fields.country].filter((part) => part !== null).join(', ') || null;

/** The old value of a cleared field or a removed number: struck through, in the muted ink, so it is not read as what stays (not by colour alone; mock-up `.val-old`). */
function Old({ children }: { readonly children: ReactNode }) {
  return <span className={cn('text-ink-2 line-through decoration-1', WRAP)}>{children}</span>;
}

/** A badge whose words are long ("All phone numbers will be removed") may take two lines in a card 300 px wide, instead of clipping. */
const WRAP_BADGE = 'h-auto min-h-s-5 py-s-1 whitespace-normal';

const BADGE_ICON: Readonly<Record<CardBadgeIcon, LucideIcon>> = { alert: TriangleAlert, minus: Minus, edit: Pencil, undo: Undo2 };

/** A table from 768 px and the same rows as cards below it: the table is `display: none` on a phone (not hidden by sight alone), so a screen reader hears one of the two (ux-spec 0.57 part 10). */
export function TableAndCards({ table, cards }: { readonly table: ReactNode; readonly cards: ReactNode }) {
  return (
    <>
      <div className="max-md:hidden">{table}</div>
      {cards}
    </>
  );
}

/** The card list: an `ul` named like the table's caption, one `li` with the shared Card for each row, 16 px between them; shown below 768 px only. */
export function CardList({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <ul role="list" aria-label={label} className="flex list-none flex-col gap-s-4 p-0 md:hidden">
      {children}
    </ul>
  );
}

/** A value of a card line with its visually hidden label, so a value is never read with no name. */
function Line({ label, children, className }: { readonly label: string; readonly children: ReactNode; readonly className?: string }) {
  return (
    <div className={cn(WRAP, className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function AddTable({ rows }: { readonly rows: ReadonlyArray<Row<'add'>> }) {
  return (
    <Table regionLabel="Rows to add" caption="Customers the file adds">
      <TableHeader>
        <TableRow>
          <TableHead>Excel row</TableHead>
          <TableHead>Short name</TableHead>
          <TableHead>Customer name and type</TableHead>
          <TableHead>Mobile and Email</TableHead>
          <TableHead>State, Pincode and Country</TableHead>
          <TableHead>GSTIN</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <Fragment key={row.excelRow}>
            <TableRow className={row.warnings.length > 0 ? 'border-b-0' : undefined}>
              <TableCell className="font-mono">{row.excelRow}</TableCell>
              <TableCell className="font-mono">{row.shortName}</TableCell>
              <TableCell>
                <div className={cn('font-semibold', WRAP)}>{row.name}</div>
                <div className="text-label text-ink-2">{row.fields.customerType ?? 'No type'}</div>
              </TableCell>
              <TableCell>
                <div>{row.phones.length === 0 ? NOT_ENTERED : row.phones.join(', ')}</div>
                <div className={cn('text-label', WRAP)}>{row.fields.email ?? NOT_ENTERED}</div>
              </TableCell>
              <TableCell>{placesOf(row.fields) ?? NOT_ENTERED}</TableCell>
              <TableCell className="font-mono">{row.fields.gstin ?? NOT_ENTERED}</TableCell>
            </TableRow>
            {/* One note row for each warning, against its own row: an empty first cell, then the notice under the Short name column, with no top padding and no line above it (mock-up `row-note`, SQR-583-58 (e)). */}
            {row.warnings.map((warning, index) => (
              <TableRow key={warning.code} className={index < row.warnings.length - 1 ? 'border-b-0' : undefined}>
                <TableCell />
                <TableCell colSpan={5} className="pt-0">
                  <WarningNote row={row} warning={warning} />
                </TableCell>
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function AddCards({ rows }: { readonly rows: ReadonlyArray<Row<'add'>> }) {
  return (
    <CardList label="Customers the file adds">
      {rows.map((row) => {
        const places = placesOf(row.fields);
        return (
          <li key={row.excelRow}>
            <Card className="flex flex-col gap-s-3 p-s-4">
              <div className="flex items-start justify-between gap-s-2">
                <span className={cn('font-semibold', WRAP)}>{row.name}</span>
                <Badge tone="neutral" className="shrink-0 font-mono">
                  {row.shortName}
                </Badge>
              </div>
              <div className="text-label text-ink-2">
                Excel row {row.excelRow} · {row.fields.customerType ?? 'No type'}
              </div>
              <Line label="Mobile" className="font-mono">
                {row.phones.length === 0 ? (
                  NOT_ENTERED
                ) : (
                  <ul role="list" className="list-none p-0">
                    {row.phones.map((number) => (
                      <li key={number}>{number}</li>
                    ))}
                  </ul>
                )}
              </Line>
              {row.fields.email === null ? null : <Line label="Email">{row.fields.email}</Line>}
              {places === null ? null : <Line label="State, Pincode and Country">{places}</Line>}
              {row.fields.gstin === null ? null : (
                <Line label="GSTIN" className="font-mono">
                  {row.fields.gstin}
                </Line>
              )}
              {row.warnings.map((warning) => (
                <Notice key={warning.code} tone="warn">
                  <strong>Warning.</strong> {warningSentence(warning, row)}
                </Notice>
              ))}
            </Card>
          </li>
        );
      })}
    </CardList>
  );
}

/** One line of what changes in an update or a restore: the field, the value now, and the value after. The table's rows and the stacked list's items are both made from these, so the two cannot say different things. */
interface ChangeLine {
  readonly key: string;
  readonly name: string;
  readonly sub: string | null;
  readonly now: ReactNode;
  readonly after: ReactNode;
}

/** The phone line of a card: the numbers now (the removed ones marked) and after (the new ones marked), or "All phone numbers will be removed". */
function phoneLine(row: Row<'update' | 'restore'>): ChangeLine {
  const removed = new Set(row.phones.entries.filter((entry) => entry.status === 'removed').map((entry) => entry.number));
  const after = row.phones.entries.filter((entry) => entry.status !== 'removed');
  const fresh = row.phones.entries.some((entry) => entry.status === 'new');
  // Only the order differs: the same numbers, none new and none removed (the import saves the order, so the card appears, and says so).
  const orderOnly = removed.size === 0 && !fresh;
  return {
    key: 'phones',
    name: 'Mobile (phone numbers)',
    sub: orderOnly ? 'Same numbers, new order' : `${row.phones.stored.length} now, ${after.length} after`,
    now: (
      <ul className="flex flex-col gap-s-1">
        {row.phones.stored.map((number) => (
          <li key={`now-${number}`}>
            {removed.has(number) ? <Old>{number}</Old> : number}
            {removed.has(number) ? (
              <Badge tone="warn" className="ml-s-2">
                <Icon icon={Minus} size="hint" />
                Will be removed
              </Badge>
            ) : null}
          </li>
        ))}
        {row.phones.stored.length === 0 ? <li>{EMPTY_CELL}</li> : null}
      </ul>
    ),
    after: row.phones.allRemoved ? (
      <Badge tone="warn" className={WRAP_BADGE}>
        <Icon icon={TriangleAlert} size="hint" />
        All phone numbers will be removed
      </Badge>
    ) : (
      <ul className="flex flex-col gap-s-1">
        {after.map((entry) => (
          <li key={`after-${entry.number}`}>
            {entry.number}
            {entry.status === 'new' ? (
              <Badge tone="info" className="ml-s-2">
                <Icon icon={Plus} size="hint" />
                New
              </Badge>
            ) : null}
          </li>
        ))}
      </ul>
    ),
  };
}

/** The lines of a card in the order of the table: the spelling of the Code, each changed field, then the phone numbers. */
function changeLines(row: Row<'update' | 'restore'>): ReadonlyArray<ChangeLine> {
  const lines: ChangeLine[] = [];
  if (row.spellingChange !== null) {
    lines.push({
      key: 'spelling',
      name: 'Short name',
      sub: 'Customer Code in your file',
      now: <span className="font-mono">{row.spellingChange.from}</span>,
      after: (
        <>
          <span className="font-mono">{row.spellingChange.to}</span>{' '}
          <Badge tone="info">
            <Icon icon={Pencil} size="hint" />
            Capital letters only
          </Badge>
        </>
      ),
    });
  }
  for (const change of row.changes) {
    lines.push({
      key: change.field,
      name: FIELD_LABEL[change.field],
      sub: null,
      now: change.cleared ? <Old>{change.before}</Old> : valueOf(change.before),
      after: (
        <>
          {change.cleared ? (
            <Badge tone="warn">
              <Icon icon={TriangleAlert} size="hint" />
              Will be cleared
            </Badge>
          ) : (
            valueOf(change.after)
          )}
          {change.before === null && change.after !== null ? (
            <Badge tone="info" className="ml-s-2">
              <Icon icon={Plus} size="hint" />
              New
            </Badge>
          ) : null}
        </>
      ),
    });
  }
  if (row.phones.changed) lines.push(phoneLine(row));
  return lines;
}

/**
 * The table of what changes, from 768 px: three columns, the headings on one line (506 px at most, in a region of 710 px at the narrowest). It sits in a wrapper that is `display: none` below 768 px, so a screen reader hears
 * the table or the list and never both (ux-spec 0.59, 0.11.18 part 4).
 */
function ChangeTable({ row, lines, caption, nowHeading }: { readonly row: Row<'update' | 'restore'>; readonly lines: ReadonlyArray<ChangeLine>; readonly caption: string; readonly nowHeading: string }) {
  return (
    <div className="hidden md:block">
      <Table regionLabel={`Changes for ${row.name}`} caption={caption}>
        <TableHeader>
          <TableRow>
            <TableHead>Field</TableHead>
            <TableHead>{nowHeading}</TableHead>
            <TableHead>After the import</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line) => (
            <TableRow key={line.key}>
              <TableCell>
                <div className="font-semibold">{line.name}</div>
                {line.sub === null ? null : <div className="text-label text-ink-2">{line.sub}</div>}
              </TableCell>
              <TableCell>{line.now}</TableCell>
              <TableCell>{line.after}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * The same lines as a stacked list below 768 px (SQR-583-59; ux-spec 0.59, 0.11.18 part 4): the field name, then each value under its own label, so the After column, which holds the cell the Admin must read, never starts
 * off screen. One item for each line, in the table's order; no control, no scroll region, every text wraps at any letter. The text is as wide as the card less the content's 16 px on each side (278 px at 360).
 */
function ChangeList({ lines, caption, nowHeading }: { readonly lines: ReadonlyArray<ChangeLine>; readonly caption: string; readonly nowHeading: string }) {
  return (
    <ul role="list" aria-label={caption} className="list-none p-0 md:hidden">
      {lines.map((line) => (
        <li key={line.key} data-slot="change-item" className="flex flex-col gap-s-2 border-t border-border py-s-3 first:border-t-0 first:pt-0">
          <div>
            <p className={cn('font-semibold', WRAP)}>{line.name}</p>
            {line.sub === null ? null : <p className={cn('text-label text-ink-2', WRAP)}>{line.sub}</p>}
          </div>
          <dl className="flex flex-col gap-s-2">
            <div>
              <dt className="text-label font-semibold text-ink-2">{nowHeading}</dt>
              <dd className={WRAP}>{line.now}</dd>
            </div>
            <div>
              <dt className="text-label font-semibold text-ink-2">After the import</dt>
              <dd className={WRAP}>{line.after}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** One update or restore: a card with its header, the table (from 768 px) or the list (below it) of what changes, and the foot. */
function ChangeCard({ row }: { readonly row: Row<'update' | 'restore'> }) {
  const titleId = useId();
  const restore = row.kind === 'restore';
  const lines = changeLines(row);
  const nothing = row.changes.length === 0 && !row.phones.changed && row.spellingChange === null;
  const damages = losesData(row);
  const badges = cardBadges(row);
  const caption = `What changes for ${row.name}`;
  const nowHeading = restore ? 'Held for the deleted customer' : 'In the portal now';
  return (
    <Card role="group" aria-labelledby={titleId} className={damages ? 'border-accent-line shadow-[inset_4px_0_0_var(--accent)]' : undefined}>
      <CardHeader className="flex flex-wrap items-center gap-s-2">
        <CardTitle as="h3" id={titleId} className="[overflow-wrap:anywhere]">
          {row.name}
        </CardTitle>
        <Badge tone="neutral" className="font-mono">
          {row.shortName}
        </Badge>
        <span className="text-label text-ink-2">Excel row {row.excelRow}</span>
        {/* From 768 px the badges sit at the right edge of the row, and the amber cards are easy to find in a long list; below it they wrap under the name (mock-up `.spacer`, SQR-583-58 (f)). */}
        <span aria-hidden className="flex-auto" />
        {badges.map((badge) => (
          <Badge key={badge.text} tone={badge.tone}>
            <Icon icon={BADGE_ICON[badge.icon]} size="hint" />
            {badge.text}
          </Badge>
        ))}
        {damages ? null : <span className="text-label text-ink-2">{NO_FIELD_CLEARED}</span>}
      </CardHeader>
      <CardContent className="flex flex-col gap-s-3">
        {nothing ? (
          <p>No field changes. The customer comes back as it was.</p>
        ) : (
          <>
            <ChangeTable row={row} lines={lines} caption={caption} nowHeading={nowHeading} />
            <ChangeList lines={lines} caption={caption} nowHeading={nowHeading} />
          </>
        )}
        <WarningNotes row={row} />
      </CardContent>
      {restore || row.spellingChange !== null ? (
        <CardFooter className="flex-col items-start gap-s-1 text-label text-ink-2">
          {row.kind === 'restore' ? <p>{RATES_FOOT(row.ratesDiffer)}</p> : null}
          {row.spellingChange === null ? null : <p>{SPELLING_FOOT(row.spellingChange.from, row.spellingChange.to)}</p>}
        </CardFooter>
      ) : null}
    </Card>
  );
}

function ProblemTable({ rows }: { readonly rows: ReadonlyArray<Row<'problem'>> }) {
  return (
    <Table regionLabel="Problem rows" caption="Rows that are skipped, and why">
      <TableHeader>
        <TableRow>
          <TableHead>Excel row</TableHead>
          <TableHead>Short name</TableHead>
          <TableHead>Customer name</TableHead>
          <TableHead>Why it is skipped</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.excelRow}>
            <TableCell className="font-mono">{row.excelRow}</TableCell>
            <TableCell className="font-mono">{valueOf(row.shortName)}</TableCell>
            <TableCell>{valueOf(row.name)}</TableCell>
            <TableCell>
              <ul className="flex flex-col gap-s-1">
                {row.reasons.map((reason, index) => (
                  <li key={`${reason.code}-${index}`} className={WRAP}>
                    {reasonSentence(reason, row)}
                  </li>
                ))}
              </ul>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ProblemCards({ rows }: { readonly rows: ReadonlyArray<Row<'problem'>> }) {
  return (
    <CardList label="Rows that are skipped, and why">
      {rows.map((row) => (
        <li key={row.excelRow}>
          <Card className="flex flex-col gap-s-3 p-s-4">
            <div className="flex items-start justify-between gap-s-2">
              {row.name === null ? <span className="text-ink-2">No name</span> : <span className={cn('font-semibold', WRAP)}>{row.name}</span>}
              <Badge tone="neutral" className={cn('shrink-0', row.shortName === null ? undefined : 'font-mono')}>
                {row.shortName ?? 'No code'}
              </Badge>
            </div>
            <div className="text-label text-ink-2">Excel row {row.excelRow}</div>
            <ul aria-label="Why it is skipped" className="list-disc pl-s-5">
              {row.reasons.map((reason, index) => (
                <li key={`${reason.code}-${index}`} className={WRAP}>
                  {reasonSentence(reason, row)}
                </li>
              ))}
            </ul>
          </Card>
        </li>
      ))}
    </CardList>
  );
}

const GROUP_BADGE: Readonly<Record<'add' | 'update' | 'restore', string>> = { add: 'To add', update: 'To update', restore: 'To restore' };

type Warned = Exclude<ImportPreviewRow, Row<'problem'> | Row<'noChange'>>;

function WarningTable({ rows }: { readonly rows: ReadonlyArray<Warned> }) {
  return (
    <Table regionLabel="Warnings" caption="Rows that are imported with a warning">
      <TableHeader>
        <TableRow>
          <TableHead>Excel row</TableHead>
          <TableHead>Short name</TableHead>
          <TableHead>Column</TableHead>
          <TableHead>What to check</TableHead>
          <TableHead>Group</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.flatMap((row) =>
          row.warnings.map((warning) => (
            <TableRow key={`${row.excelRow}-${warning.code}`}>
              <TableCell className="font-mono">{row.excelRow}</TableCell>
              <TableCell className="font-mono">{row.shortName}</TableCell>
              <TableCell>{warning.column}</TableCell>
              <TableCell className={WRAP}>{warningSentence(warning, row)}</TableCell>
              <TableCell>
                <Badge tone="neutral">{GROUP_BADGE[row.kind]}</Badge>
              </TableCell>
            </TableRow>
          )),
        )}
      </TableBody>
    </Table>
  );
}

/** A card for each warning of a row: a row with two warnings has two cards, as the table has two rows. */
function WarningCards({ rows }: { readonly rows: ReadonlyArray<Warned> }) {
  return (
    <CardList label="Rows that are imported with a warning">
      {rows.flatMap((row) =>
        row.warnings.map((warning) => (
          <li key={`${row.excelRow}-${warning.code}`}>
            <Card className="flex flex-col gap-s-3 p-s-4">
              <div className="flex items-start justify-between gap-s-2">
                <span className={cn('font-mono font-semibold', WRAP)}>{row.shortName}</span>
                <Badge tone="neutral" className="shrink-0">
                  {GROUP_BADGE[row.kind]}
                </Badge>
              </div>
              <div className="text-label text-ink-2">
                Excel row {row.excelRow} · column {warning.column}
              </div>
              <p className={WRAP}>{warningSentence(warning, row)}</p>
            </Card>
          </li>
        )),
      )}
    </CardList>
  );
}

/** No change is a table at every width, as drawn: three short columns, and the Short name and the name wrap at any letter, so it needs no sideways scroll. */
function NoChangeTable({ rows }: { readonly rows: ReadonlyArray<Row<'noChange'>> }) {
  return (
    <Table regionLabel="Rows with no change" caption="Rows that already match the portal">
      <TableHeader>
        <TableRow>
          <TableHead>Excel row</TableHead>
          <TableHead>Short name</TableHead>
          <TableHead>Customer name</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.excelRow}>
            <TableCell className="font-mono">{row.excelRow}</TableCell>
            <TableCell className={cn('font-mono', WRAP)}>{row.shortName}</TableCell>
            <TableCell className={WRAP}>{row.name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** One tab's panel. Exported for the tests: the "No change" panel is never the first tab (a file with no change at all is the Nothing to import state), so only a direct render reaches it. */
export function PreviewPanel({ tab, rows }: { readonly tab: PreviewTab; readonly rows: ReadonlyArray<ImportPreviewRow> }) {
  const filterId = useId();
  const [onlyClears, setOnlyClears] = useState(false);
  const adds = rows.filter((row): row is Row<'add'> => row.kind === 'add');
  const changes = rows.filter((row): row is Row<'update' | 'restore'> => row.kind === 'update' || row.kind === 'restore');
  const anyLoses = changes.some(losesData);
  const visibleChanges = tab === 'update' && onlyClears ? changes.filter(losesData) : changes;
  const problems = rows.filter((row): row is Row<'problem'> => row.kind === 'problem');
  const warned = rows.filter((row): row is Exclude<ImportPreviewRow, Row<'problem'> | Row<'noChange'>> => row.kind !== 'problem' && row.kind !== 'noChange' && row.warnings.length > 0);
  const quiet = rows.filter((row): row is Row<'noChange'> => row.kind === 'noChange');
  return (
    <section aria-labelledby={`${filterId}-h`} className="flex flex-col gap-s-3 pt-s-4">
      <h3 id={`${filterId}-h`} className="text-section font-semibold text-ink">
        {PANEL_HEADING[tab]}
      </h3>
      <p className="text-ink-2">{PANEL_LINE[tab]}</p>
      {tab === 'update' && changes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-s-2">
          <Checkbox
            id={filterId}
            checked={onlyClears}
            disabled={!anyLoses}
            aria-describedby={anyLoses ? undefined : `${filterId}-why`}
            onCheckedChange={(next) => setOnlyClears(next === true)}
          />
          <label htmlFor={filterId}>{CLEAR_FILTER}</label>
          {anyLoses ? null : (
            <span id={`${filterId}-why`} className="text-label text-ink-2">
              {NO_ROW_LOSES_DATA}
            </span>
          )}
          <span role="status" className="sr-only">
            {onlyClears ? showingText(visibleChanges.length, changes.length) : ''}
          </span>
        </div>
      ) : null}
      {tab === 'add' ? <Paged items={adds} label="rows to add">{(shown) => <TableAndCards table={<AddTable rows={shown} />} cards={<AddCards rows={shown} />} />}</Paged> : null}
      {tab === 'update' || tab === 'restore' ? (
        <Paged key={String(onlyClears)} items={visibleChanges} label={PANEL_HEADING[tab].toLowerCase()}>
          {(shown) => (
            <div className="flex flex-col gap-s-3">
              {shown.map((row) => (
                <ChangeCard key={row.excelRow} row={row} />
              ))}
            </div>
          )}
        </Paged>
      ) : null}
      {tab === 'problems' ? <Paged items={problems} label="problem rows">{(shown) => <TableAndCards table={<ProblemTable rows={shown} />} cards={<ProblemCards rows={shown} />} />}</Paged> : null}
      {tab === 'warnings' ? <Paged items={warned} label="warnings">{(shown) => <TableAndCards table={<WarningTable rows={shown} />} cards={<WarningCards rows={shown} />} />}</Paged> : null}
      {tab === 'noChange' ? <Paged items={quiet} label="rows with no change">{(shown) => <NoChangeTable rows={shown} />}</Paged> : null}
      {rows.length === 0 ? <p>{EMPTY_PANEL[tab]}</p> : null}
    </section>
  );
}

const KIND_OF_TAB: Readonly<Record<Exclude<PreviewTab, 'warnings'>, ImportPreviewRow['kind']>> = { add: 'add', update: 'update', restore: 'restore', problems: 'problem', noChange: 'noChange' };

function rowsForTab(tab: PreviewTab, preview: CustomerImportPreview): ReadonlyArray<ImportPreviewRow> {
  if (tab === 'warnings') return preview.rows.filter((row) => row.kind !== 'problem' && row.kind !== 'noChange' && row.warnings.length > 0);
  return preview.rows.filter((row) => row.kind === KIND_OF_TAB[tab]);
}

export interface PreviewViewProps {
  readonly preview: CustomerImportPreview;
  readonly fileName: string;
  readonly fileSize: string;
  readonly onCancel: () => void;
  /** The confirm's own state: the bar is held while the dialog is open, and says "out of date" when the server said the preview changed. */
  readonly confirm: ConfirmState;
  /** "Import N customers": opens the password dialog. */
  readonly onImport: () => void;
  /** "Preview again" of the out-of-date bar. */
  readonly onPreviewAgain: () => void;
  /** "Choose another file" of the Nothing to import state: the same step as Cancel import, with no notice. */
  readonly onChooseAnother: () => void;
  /** The screen's one download of the current list (story 14.04), for the card above the tabs. */
  readonly download: CustomerListDownloadState;
}

/**
 * The action bar (SCR-28, "Import actions"): the tick box and its line when the preview clears a field or removes a phone number (UXQ-2), "Cancel import" and "Import N customers", which stays off until the box is
 * ticked. While the password dialog is open the bar is held and says what the import does; when the server said the preview is out of date, Import is gone and "Preview again" takes its place.
 */
function ImportBar({ preview, confirm, onCancel, onImport, onPreviewAgain }: Pick<PreviewViewProps, 'preview' | 'confirm' | 'onCancel' | 'onImport' | 'onPreviewAgain'>) {
  const { totals } = preview;
  const [ticked, setTicked] = useState(false);
  const tickId = useId();
  const whyId = useId();
  const customers = totals.toAdd + totals.toUpdate + totals.toRestore;
  const needsTick = totals.clearedFields > 0 || totals.removedNumbers > 0;
  const held = confirm.dialog !== 'closed';
  if (confirm.outOfDate) {
    return (
      <div role="region" aria-label={ACTIONS_REGION} className="flex flex-wrap items-center gap-s-3 border-t border-border pt-s-4">
        <span className="text-label text-ink-2">{OUT_OF_DATE_BAR}</span>
        <span className="flex-1" />
        <Button variant="secondary" onClick={onCancel}>
          <Icon icon={X} />
          {CANCEL_IMPORT}
        </Button>
        <Button onClick={onPreviewAgain}>{PREVIEW_AGAIN}</Button>
      </div>
    );
  }
  const blocked = held || customers === 0 || (needsTick && !ticked);
  const describedBy = needsTick && !ticked ? whyId : customers === 0 ? whyId : undefined;
  return (
    <div role="region" aria-label={ACTIONS_REGION} className="flex flex-wrap items-center gap-s-3 border-t border-border pt-s-4">
      {held ? (
        <span role="status" className="text-label text-ink-2">
          {barSummary(totals.toAdd, totals.toUpdate, totals.toRestore, totals.problemRows)}
        </span>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-s-1">
          {needsTick ? (
            <>
              <div className="flex items-start gap-s-2">
                <Checkbox id={tickId} checked={ticked} onCheckedChange={(next) => setTicked(next === true)} />
                <label htmlFor={tickId}>{tickBoxText(totals.clearedFields, totals.removedNumbers)}</label>
              </div>
              {ticked ? null : (
                <span id={whyId} className="pl-s-6 text-label text-ink-2">
                  {TICK_TO_CONTINUE}
                </span>
              )}
            </>
          ) : customers === 0 ? (
            <span id={whyId} className="text-label text-ink-2">
              {NOTHING_TO_WRITE}
            </span>
          ) : null}
        </div>
      )}
      {held ? <span className="flex-1" /> : null}
      <Button variant="secondary" disabled={held} onClick={onCancel}>
        <Icon icon={X} />
        {CANCEL_IMPORT}
      </Button>
      <Button id={IMPORT_BUTTON_ID} disabled={blocked} onClick={onImport} {...(describedBy === undefined || held ? {} : { 'aria-describedby': describedBy })}>
        <Icon icon={Lock} />
        {importButtonText(customers)}
      </Button>
    </div>
  );
}

export function CustomerImportPreviewView({ preview, fileName, fileSize, onCancel, confirm, onImport, onPreviewAgain, onChooseAnother, download }: PreviewViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [tab, setTab] = useState<PreviewTab>(() => firstTab(preview));
  const summary = summaryLines(preview);
  const read = howReadLines(preview.howRead);
  const nothing = nothingToImport(preview.totals);
  // The card of the current list stands only where a row is written (ux-spec 0.62, 0.11.21 part 2): not in "Nothing to import", and not in a preview of problem rows only, which writes nothing either.
  const writes = preview.totals.toAdd + preview.totals.toUpdate + preview.totals.toRestore > 0;

  // Focus goes to the heading when the preview appears, so a keyboard or screen-reader user starts at the top of step 2 (0.11.8).
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="sr-only">
        {PREVIEW_HEADING}
      </h2>
      <p className="text-ink-2">{fileLine(fileName, fileSize)}</p>
      <dl className="grid grid-cols-2 gap-s-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles(preview.totals).map((tile) => (
          <Card key={tile.label} className="p-s-3">
            <dt className="text-label text-ink-2">{tile.label}</dt>
            <dd className="text-section font-semibold text-ink">{tile.value}</dd>
          </Card>
        ))}
      </dl>
      {nothing ? (
        // No `role` of its own: the page's polite region already says "Preview ready: nothing to import." (ux-spec 0.57 part 9).
        <Notice tone="info" title={NOTHING_TITLE}>
          {NOTHING_TEXT}
        </Notice>
      ) : summary.length > 0 ? (
        <Notice tone="warn" title={SUMMARY_TITLE}>
          <ul className="list-disc pl-s-5">
            {summary.map((line) => (
              <li key={(line.lead ?? '') + line.rest}>
                {line.lead === null ? null : <strong>{line.lead}</strong>}
                {line.rest}{' '}
                {line.links.map((link, index) => (
                  <span key={link.tab}>
                    {index === 0 ? null : ', '}
                    <button type="button" className="cursor-pointer font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => setTab(link.tab)}>
                      {link.label}
                    </button>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}
      {read.length > 0 ? (
        <Notice tone="info" title={HOW_READ_TITLE}>
          <ul className="list-disc pl-s-5">
            {read.map((line) => (
              <li key={line} className={WRAP}>
                {line}
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}
      {writes ? <CustomerImportDownloadCard totals={preview.totals} download={download} /> : null}
      {nothing ? (
        <div className="flex flex-wrap gap-s-3">
          <Button asChild>
            <Link href="/masters/customers">{BACK_TO_CUSTOMERS}</Link>
          </Button>
          <Button variant="secondary" onClick={onChooseAnother}>
            {CHOOSE_ANOTHER_FILE}
          </Button>
        </div>
      ) : null}
      {nothing ? null : (
      <Tabs value={tab} onValueChange={(next) => setTab(TAB_ORDER.find((one) => one === next) ?? tab)}>
        <TabsList aria-label="Preview groups">
          {TAB_ORDER.map((one) => (
            <TabsTrigger key={one} value={one}>
              {TAB_LABEL[one]} {tabCount(one, preview.totals)}
            </TabsTrigger>
          ))}
        </TabsList>
        {TAB_ORDER.map((one) => (
          <TabsContent key={one} value={one}>
            <PreviewPanel tab={one} rows={rowsForTab(one, preview)} />
          </TabsContent>
        ))}
      </Tabs>
      )}
      {nothing ? null : (
      <ImportBar preview={preview} confirm={confirm} onCancel={onCancel} onImport={onImport} onPreviewAgain={onPreviewAgain} />
      )}
    </>
  );
}
