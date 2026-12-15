'use client';

import { CircleAlert, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import Link from 'next/link';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { CustomerImportPreview, ImportPreviewRow } from '@/lib/masters/customer-import-preview';

import { CHOOSE_ANOTHER_FILE } from './customer-import-texts';
import {
  ACTIONS_REGION,
  BACK_TO_CUSTOMERS,
  CANCEL_IMPORT,
  CLEAR_FILTER,
  EMPTY_PANEL,
  FIELD_LABEL,
  HOW_READ_TITLE,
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
  moreShownText,
  nothingToImport,
  reasonSentence,
  showingText,
  summaryLines,
  tabCount,
  tiles,
  warningSentence,
  type PreviewTab,
} from './customer-import-preview-texts';

/**
 * SCR-28's second step, "Check the preview" (STORY-14.02 AC-5 to AC-8, AC-10; ux-spec 0.11.8; the mock-up SCR-28.html): the tiles, the summary notice, "How your file was read" and the six tabs. It shows the answer
 * and decides nothing; the password, the tick box and the Import button are story 14.03's, so the action bar holds "Cancel import" alone. There is no control that downloads the problem rows: the Admin fixes the file
 * and imports again (DL-748). The values come from the rows of the one answer; a reason never carries a cell value.
 *
 * Its code is fetched after the page is up (`useLazyComponent` in the screen; NFR-009): the Choose step, which every visit shows, has no use for it.
 */

type Row<K extends ImportPreviewRow['kind']> = Extract<ImportPreviewRow, { kind: K }>;

const EMPTY_CELL = <span className="text-ink-2">Empty</span>;
const valueOf = (value: string | null): ReactNode => (value === null || value === '' ? EMPTY_CELL : <span className="[overflow-wrap:anywhere]">{value}</span>);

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

function WarningNotes({ row }: { readonly row: Exclude<ImportPreviewRow, Row<'problem'>> }) {
  return (
    <>
      {row.warnings.map((warning) => (
        <Notice key={warning.code} tone="warn">
          <span className="font-semibold">
            Warning, row {row.excelRow}, {row.shortName}.
          </span>{' '}
          {warningSentence(warning, row)}
        </Notice>
      ))}
    </>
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
          <TableRow key={row.excelRow}>
            <TableCell className="font-mono">{row.excelRow}</TableCell>
            <TableCell className="font-mono">{row.shortName}</TableCell>
            <TableCell>
              <div className="font-semibold [overflow-wrap:anywhere]">{row.name}</div>
              <div className="text-label text-ink-2">{row.fields.customerType ?? 'No type'}</div>
            </TableCell>
            <TableCell>
              <div>{row.phones.length === 0 ? EMPTY_CELL : row.phones.join(', ')}</div>
              <div className="text-label [overflow-wrap:anywhere]">{valueOf(row.fields.email)}</div>
            </TableCell>
            <TableCell>{[row.fields.state, row.fields.pincode, row.fields.country].filter((part) => part !== null).join(' / ') || EMPTY_CELL}</TableCell>
            <TableCell className="font-mono">{valueOf(row.fields.gstin)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The phone row of a card: the numbers now (the removed ones marked) and after (the new ones marked), or "All phone numbers will be removed". */
function PhoneRow({ row }: { readonly row: Row<'update' | 'restore'> }) {
  const now = row.phones.entries.filter((entry) => entry.status !== 'new');
  const after = row.phones.entries.filter((entry) => entry.status !== 'removed');
  return (
    <TableRow>
      <TableCell>
        <div className="font-semibold">Mobile (phone numbers)</div>
        <div className="text-label text-ink-2">
          {now.length} now, {after.length} after
        </div>
      </TableCell>
      <TableCell>
        <ul className="flex flex-col gap-s-1">
          {now.map((entry) => (
            <li key={`now-${entry.number}`}>
              {entry.number}
              {entry.status === 'removed' ? <Badge tone="danger" className="ml-s-2">Will be removed</Badge> : null}
            </li>
          ))}
          {now.length === 0 ? <li>{EMPTY_CELL}</li> : null}
        </ul>
      </TableCell>
      <TableCell>
        {row.phones.allRemoved ? (
          <Badge tone="danger">All phone numbers will be removed</Badge>
        ) : (
          <ul className="flex flex-col gap-s-1">
            {after.map((entry) => (
              <li key={`after-${entry.number}`}>
                {entry.number}
                {entry.status === 'new' ? <Badge tone="success" className="ml-s-2">New</Badge> : null}
              </li>
            ))}
          </ul>
        )}
      </TableCell>
    </TableRow>
  );
}

/** One update or restore: a card with its header, the table of what changes and the foot. */
function ChangeCard({ row }: { readonly row: Row<'update' | 'restore'> }) {
  const titleId = useId();
  const restore = row.kind === 'restore';
  const nothing = row.changes.length === 0 && !row.phones.changed && row.spellingChange === null;
  return (
    <Card role="group" aria-labelledby={titleId} className={row.clearedFields > 0 || row.phones.removedCount > 0 ? 'border-l-4 border-l-accent-line' : undefined}>
      <CardHeader className="flex flex-wrap items-center gap-s-2">
        <CardTitle as="h3" id={titleId} className="[overflow-wrap:anywhere]">
          {row.name}
        </CardTitle>
        <Badge tone="neutral" className="font-mono">
          {row.shortName}
        </Badge>
        <span className="text-label text-ink-2">Excel row {row.excelRow}</span>
        {cardBadges(row).map((badge) => (
          <Badge key={badge.text} tone={badge.tone}>
            {badge.tone === 'warn' ? <Icon icon={CircleAlert} size="hint" /> : null}
            {badge.text}
          </Badge>
        ))}
      </CardHeader>
      <CardContent className="flex flex-col gap-s-3">
        {nothing ? (
          <p>No field changes. The customer comes back as it was.</p>
        ) : (
          <Table regionLabel={`Changes for ${row.name}`} caption={`What changes for ${row.name}`}>
            <TableHeader>
              <TableRow>
                <TableHead>Field</TableHead>
                <TableHead>{restore ? 'Held for the deleted customer' : 'In the portal now'}</TableHead>
                <TableHead>After the import</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {row.spellingChange === null ? null : (
                <TableRow>
                  <TableCell>
                    <div className="font-semibold">Short name</div>
                    <div className="text-label text-ink-2">Customer Code in your file</div>
                  </TableCell>
                  <TableCell className="font-mono">{row.spellingChange.from}</TableCell>
                  <TableCell>
                    <span className="font-mono">{row.spellingChange.to}</span> <Badge tone="neutral">Capital letters only</Badge>
                  </TableCell>
                </TableRow>
              )}
              {row.changes.map((change) => (
                <TableRow key={change.field}>
                  <TableCell className="font-semibold">{FIELD_LABEL[change.field]}</TableCell>
                  <TableCell>{valueOf(change.before)}</TableCell>
                  <TableCell>
                    {change.cleared ? <Badge tone="danger">Will be cleared</Badge> : valueOf(change.after)}
                    {change.before === null && change.after !== null ? <Badge tone="success" className="ml-s-2">New</Badge> : null}
                  </TableCell>
                </TableRow>
              ))}
              {row.phones.changed ? <PhoneRow row={row} /> : null}
            </TableBody>
          </Table>
        )}
        <WarningNotes row={row} />
      </CardContent>
      {restore || row.spellingChange !== null ? (
        <CardFooter className="flex-col items-start gap-s-1 text-label text-ink-2">
          {row.kind === 'restore' ? <p>{RATES_FOOT(row.ratesDiffer)}</p> : null}
          {row.spellingChange === null ? null : <p>{SPELLING_FOOT(row.spellingChange.to)}</p>}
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
                  <li key={`${reason.code}-${index}`} className="[overflow-wrap:anywhere]">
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

const GROUP_BADGE: Readonly<Record<'add' | 'update' | 'restore', string>> = { add: 'To add', update: 'To update', restore: 'To restore' };

function WarningTable({ rows }: { readonly rows: ReadonlyArray<Exclude<ImportPreviewRow, Row<'problem'> | Row<'noChange'>>> }) {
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
              <TableCell className="[overflow-wrap:anywhere]">{warningSentence(warning, row)}</TableCell>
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
            <TableCell className="font-mono">{row.shortName}</TableCell>
            <TableCell className="[overflow-wrap:anywhere]">{row.name}</TableCell>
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
  const visibleChanges = tab === 'update' && onlyClears ? changes.filter((row) => row.clearedFields > 0) : changes;
  const problems = rows.filter((row): row is Row<'problem'> => row.kind === 'problem');
  const warned = rows.filter((row): row is Exclude<ImportPreviewRow, Row<'problem'> | Row<'noChange'>> => row.kind !== 'problem' && row.kind !== 'noChange' && row.warnings.length > 0);
  const quiet = rows.filter((row): row is Row<'noChange'> => row.kind === 'noChange');
  return (
    <section aria-labelledby={`${filterId}-h`} className="flex flex-col gap-s-3 pt-s-4">
      <h3 id={`${filterId}-h`} className="text-section font-semibold text-ink">
        {PANEL_HEADING[tab]}
      </h3>
      <p className="text-ink-2">{PANEL_LINE[tab]}</p>
      {tab === 'update' && changes.some((row) => row.clearedFields > 0) ? (
        <div className="flex items-center gap-s-2">
          <Checkbox id={filterId} checked={onlyClears} onCheckedChange={(next) => setOnlyClears(next === true)} />
          <label htmlFor={filterId}>{CLEAR_FILTER}</label>
          <span role="status" className="sr-only">
            {onlyClears ? showingText(visibleChanges.length, changes.length) : ''}
          </span>
        </div>
      ) : null}
      {tab === 'add' ? <Paged items={adds} label="rows to add">{(shown) => <AddTable rows={shown} />}</Paged> : null}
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
      {tab === 'problems' ? <Paged items={problems} label="problem rows">{(shown) => <ProblemTable rows={shown} />}</Paged> : null}
      {tab === 'warnings' ? <Paged items={warned} label="warnings">{(shown) => <WarningTable rows={shown} />}</Paged> : null}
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
  /** "Choose another file" of the Nothing to import state: the same step as Cancel import, with no notice. */
  readonly onChooseAnother: () => void;
}

export function CustomerImportPreviewView({ preview, fileName, fileSize, onCancel, onChooseAnother }: PreviewViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [tab, setTab] = useState<PreviewTab>(() => firstTab(preview.totals));
  const summary = summaryLines(preview.totals);
  const read = howReadLines(preview.howRead);
  const nothing = nothingToImport(preview.totals);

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
        <>
          <Notice tone="info" title={NOTHING_TITLE} role="status">
            {NOTHING_TEXT}
          </Notice>
          <div className="flex flex-wrap gap-s-3">
            <Button asChild>
              <Link href="/masters/customers">{BACK_TO_CUSTOMERS}</Link>
            </Button>
            <Button variant="secondary" onClick={onChooseAnother}>
              {CHOOSE_ANOTHER_FILE}
            </Button>
          </div>
        </>
      ) : null}
      {nothing ? null : summary.length > 0 ? (
        <Notice tone="warn" title={SUMMARY_TITLE}>
          <ul className="list-disc pl-s-5">
            {summary.map((line) => (
              <li key={line.text}>
                {line.text}{' '}
                <button type="button" className="font-semibold underline" onClick={() => setTab(line.tab)}>
                  See {TAB_LABEL[line.tab].toLowerCase()}
                </button>
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}
      {read.length > 0 && !nothing ? (
        <Notice tone="info" title={HOW_READ_TITLE}>
          <ul className="list-disc pl-s-5">
            {read.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Notice>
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
      <div role="region" aria-label={ACTIONS_REGION} className="flex flex-wrap items-center gap-s-3 border-t border-border pt-s-4">
        <Button variant="secondary" onClick={onCancel}>
          <Icon icon={X} />
          {CANCEL_IMPORT}
        </Button>
      </div>
      )}
    </>
  );
}
