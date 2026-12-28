'use client';

import { useEffect, useRef } from 'react';

import Link from 'next/link';

import { Notice } from '@/components/shared/notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import type { CustomerImportPreview, ImportPreviewRow } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';

import {
  ADDED_LINE,
  addedTitle,
  COMPARE_CAPTION,
  COMPARE_LINE,
  COMPARE_REGION,
  COMPARE_ROWS,
  COMPARE_TITLE,
  compareBadge,
  IMPORT_ANOTHER,
  MISTAKE_LEAD,
  MISTAKE_TEXT,
  REPLAYED_TEXT,
  REPLAYED_TITLE,
  RESTORED_LINE,
  restoredRates,
  restoredTitle,
  RESULT_TILES,
  resultWords,
  savedWarningSentence,
  SKIPPED_LINE,
  SKIPPED_TITLE,
  UNCHANGED,
  UNDO_FIRST_AFTER,
  UNDO_SECOND,
  UNDO_THIRD,
  UNDO_TITLE,
  warningsLine,
  WARNINGS_TITLE,
} from './customer-import-confirm-texts';
import { reasonSentence } from './customer-import-preview-texts';
import { BACK_TO_CUSTOMERS } from './customer-import-texts';
import { CardList, TableAndCards, valueOf, WRAP } from './customer-import-preview-view';

/**
 * SCR-28's third step, "Result" (STORY-14.03 AC-8; ux-spec 0.45; the mock-up SCR-28.html states "Result: done", "Result: some skipped" and "Result shown again"): what was saved, beside what the preview showed, the customers
 * added and brought back by their short names, the rows that were skipped and why, and the rows saved with a warning. The values are the answer's: a Name and a Code are the customer's own, the e-mail cell is only the one a
 * skipped row quotes. The rates and the spelling change of a restored customer are the preview's (the same answer the Admin checked; the server does not repeat them).
 *
 * "If this import was wrong" is drawn only when the Admin downloaded the list before this import and the screen knows its file name (story 14.04 gives it as `downloadedFileName`); without it the card is not drawn.
 * There is no control that downloads the skipped rows: the Admin fixes the file and imports again (DL-748).
 */

export interface ResultViewProps {
  readonly result: CustomerImportResult;
  readonly preview: CustomerImportPreview;
  /** The file name of the list downloaded before this import (story 14.04), for the "If this import was wrong" card. `null` or absent: no card. */
  readonly downloadedFileName?: string | null;
  readonly onChooseAnother: () => void;
}

type Restore = Extract<ImportPreviewRow, { kind: 'restore' }>;

const restoreRowOf = (preview: CustomerImportPreview, excelRow: number): Restore | null => {
  const row = preview.rows.find((one) => one.excelRow === excelRow && one.kind === 'restore');
  return row?.kind === 'restore' ? row : null;
};

/** The Country the file gave a row, for the W03 sentence that quotes it. */
function countryOfRow(preview: CustomerImportPreview, excelRow: number): string | null {
  const row = preview.rows.find((one) => one.excelRow === excelRow);
  if (row === undefined) return null;
  if (row.kind === 'add') return row.fields.country;
  if (row.kind === 'update' || row.kind === 'restore') return row.changes.find((change) => change.field === 'country')?.after ?? null;
  return null;
}

/** All six previewed figures come from the server's answer (`result.previewed`, derived from the verified token), never from the preview this page holds: nothing previewed is taken from the browser (ADR-023 12.1). A replay shows the first confirm's figures. */
function CompareTable({ result }: Pick<ResultViewProps, 'result'>) {
  const { applied, previewed } = result;
  const rows: ReadonlyArray<readonly [number, number]> = [
    [previewed.toAdd, applied.added],
    [previewed.toUpdate, applied.updated],
    [previewed.restored, applied.restored],
    [previewed.clearedFields, applied.clearedFields],
    [previewed.removedNumbers, applied.removedNumbers],
    [previewed.problemRows, applied.skipped],
  ];
  return (
    <Card role="region" aria-labelledby="import-compare-title">
      <CardHeader>
        <CardTitle id="import-compare-title">{COMPARE_TITLE}</CardTitle>
        <p className="text-label text-ink-2">{COMPARE_LINE}</p>
      </CardHeader>
      <Table regionLabel={COMPARE_REGION} caption={COMPARE_CAPTION}>
        <TableHeader>
          <TableRow>
            <TableHead>Total</TableHead>
            <TableHead className="text-right">Previewed</TableHead>
            <TableHead className="text-right">Applied</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([previewed, saved], index) => {
            const badge = compareBadge(previewed, saved);
            return (
              <TableRow key={COMPARE_ROWS[index]}>
                <TableHead scope="row" className="font-normal normal-case tracking-normal text-ink">
                  {COMPARE_ROWS[index]}
                </TableHead>
                <TableCell className="text-right font-mono">{previewed}</TableCell>
                <TableCell className={cn('text-right font-mono', badge === null ? undefined : 'font-semibold')}>
                  {saved}
                  {badge === null ? null : (
                    <>
                      {' '}
                      <Badge tone="warn">{badge}</Badge>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

function AddedCard({ result }: Pick<ResultViewProps, 'result'>) {
  const label = `Customers added, ${result.added.length}`;
  return (
    <Card role="region" aria-labelledby="import-added-title">
      <CardHeader>
        <CardTitle id="import-added-title">{addedTitle(result.added.length)}</CardTitle>
        <p className="text-label text-ink-2">{ADDED_LINE}</p>
      </CardHeader>
      <TableAndCards
        table={
          <Table regionLabel={`${label}, scrollable`} caption={label}>
            <TableHeader>
              <TableRow>
                <TableHead>Short name</TableHead>
                <TableHead>Customer name</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.added.map((row) => (
                <TableRow key={row.excelRow}>
                  <TableCell className="font-mono font-semibold">{row.shortName}</TableCell>
                  <TableCell className={WRAP}>{row.name}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
        cards={
          <CardList label={label}>
            {result.added.map((row) => (
              <li key={row.excelRow}>
                <Card className="flex flex-col gap-s-2 p-s-4">
                  <div className="flex items-start justify-between gap-s-2">
                    <span className={cn('font-semibold', WRAP)}>{row.name}</span>
                    <Badge tone="neutral" className="shrink-0 font-mono">
                      {row.shortName}
                    </Badge>
                  </div>
                </Card>
              </li>
            ))}
          </CardList>
        }
      />
    </Card>
  );
}

function RestoredCard({ result, preview }: Pick<ResultViewProps, 'result' | 'preview'>) {
  const label = `Customers brought back, ${result.restored.length}`;
  const details = result.restored.map((row) => ({ row, source: restoreRowOf(preview, row.excelRow) }));
  const spelling = (source: Restore | null) =>
    source?.spellingChange == null ? (
      <span className="text-ink-2">{UNCHANGED}</span>
    ) : (
      <>
        Changed from <span className="font-mono">{source.spellingChange.from}</span> to <span className="font-mono">{source.spellingChange.to}</span>
      </>
    );
  return (
    <Card role="region" aria-labelledby="import-restored-title">
      <CardHeader>
        <CardTitle id="import-restored-title">{restoredTitle(result.restored.length)}</CardTitle>
        <p className="text-label text-ink-2">{RESTORED_LINE}</p>
      </CardHeader>
      <TableAndCards
        table={
          <Table regionLabel={`${label}, scrollable`} caption={label}>
            <TableHeader>
              <TableRow>
                <TableHead>Short name</TableHead>
                <TableHead>Customer name</TableHead>
                <TableHead>Rates</TableHead>
                <TableHead>Short name spelling</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {details.map(({ row, source }) => (
                <TableRow key={row.excelRow}>
                  <TableCell className="font-mono font-semibold">{row.shortName}</TableCell>
                  <TableCell className={WRAP}>{row.name}</TableCell>
                  <TableCell>{source === null ? null : restoredRates(source.ratesDiffer)}</TableCell>
                  <TableCell>{spelling(source)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
        cards={
          <CardList label={label}>
            {details.map(({ row, source }) => (
              <li key={row.excelRow}>
                <Card className="flex flex-col gap-s-2 p-s-4">
                  <div className="flex items-start justify-between gap-s-2">
                    <span className={cn('font-semibold', WRAP)}>{row.name}</span>
                    <Badge tone="neutral" className="shrink-0 font-mono">
                      {row.shortName}
                    </Badge>
                  </div>
                  {source === null ? null : <div className="text-label text-ink-2">{restoredRates(source.ratesDiffer)}</div>}
                  {source?.spellingChange == null ? null : <div>Short name changed from <span className="font-mono">{source.spellingChange.from}</span> to <span className="font-mono">{source.spellingChange.to}</span></div>}
                </Card>
              </li>
            ))}
          </CardList>
        }
      />
    </Card>
  );
}

function SkippedCard({ result }: Pick<ResultViewProps, 'result'>) {
  const label = `Skipped rows, ${result.skipped.length} ${result.skipped.length === 1 ? 'row' : 'rows'}`;
  const reasons = (row: CustomerImportResult['skipped'][number]) => row.reasons.map((reason) => reasonSentence(reason, { emailCell: row.emailCell ?? null }));
  return (
    <Card role="region" aria-labelledby="import-skipped-title">
      <CardHeader>
        <CardTitle id="import-skipped-title">{SKIPPED_TITLE}</CardTitle>
        <p className="text-label text-ink-2">{SKIPPED_LINE}</p>
      </CardHeader>
      <TableAndCards
        table={
          <Table regionLabel={`${label}, scrollable`} caption={label}>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">Excel row</TableHead>
                <TableHead>Short name</TableHead>
                <TableHead>Customer name</TableHead>
                <TableHead>Why it was skipped</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.skipped.map((row) => (
                <TableRow key={row.excelRow}>
                  <TableCell className="text-right font-mono">{row.excelRow}</TableCell>
                  <TableCell className="font-mono font-semibold">{valueOf(row.shortName)}</TableCell>
                  <TableCell>{valueOf(row.name)}</TableCell>
                  <TableCell>
                    <ul className="flex flex-col gap-s-1">
                      {reasons(row).map((sentence) => (
                        <li key={sentence} className={WRAP}>
                          {sentence}
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
        cards={
          <CardList label={label}>
            {result.skipped.map((row) => (
              <li key={row.excelRow}>
                <Card className="flex flex-col gap-s-3 p-s-4">
                  <div className="flex items-start justify-between gap-s-2">
                    {row.name === null ? <span className="text-ink-2">No name</span> : <span className={cn('font-semibold', WRAP)}>{row.name}</span>}
                    <Badge tone="neutral" className={cn('shrink-0', row.shortName === null ? undefined : 'font-mono')}>
                      {row.shortName ?? 'No code'}
                    </Badge>
                  </div>
                  <div className="text-label text-ink-2">Excel row {row.excelRow}</div>
                  <ul aria-label="Why it was skipped" className="list-disc pl-s-5">
                    {reasons(row).map((sentence) => (
                      <li key={sentence} className={WRAP}>
                        {sentence}
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </CardList>
        }
      />
    </Card>
  );
}

export function CustomerImportResultView({ result, preview, downloadedFileName = null, onChooseAnother }: ResultViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const words = resultWords(result.applied);
  const { applied } = result;
  const tileValues = [applied.added, applied.updated, applied.restored, applied.noChange, applied.skipped];

  // Focus goes to the result's heading when it appears, so a keyboard or screen-reader user starts at the top of step 3.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="sr-only">
        Result
      </h2>
      {result.replayed ? (
        <Notice tone="info" title={REPLAYED_TITLE} role="status">
          {REPLAYED_TEXT}
        </Notice>
      ) : null}
      <Notice tone={words.tone} title={words.title} role="status">
        {words.text}
      </Notice>
      <dl className="grid grid-cols-2 gap-s-3 md:grid-cols-3 xl:grid-cols-5">
        {RESULT_TILES.map((label, index) => (
          <Card key={label} className="p-s-3">
            <dt className="text-label text-ink-2">{label}</dt>
            <dd className="text-section font-semibold text-ink">{tileValues[index]}</dd>
          </Card>
        ))}
      </dl>
      <CompareTable result={result} />
      {result.added.length > 0 ? <AddedCard result={result} /> : null}
      {result.restored.length > 0 ? <RestoredCard result={result} preview={preview} /> : null}
      {result.added.length + result.restored.length > 0 ? (
        <p>
          <strong>{MISTAKE_LEAD}</strong>
          {MISTAKE_TEXT}
        </p>
      ) : null}
      {downloadedFileName === null ? null : (
        <Card role="region" aria-labelledby="import-undo-title">
          <CardHeader>
            <CardTitle id="import-undo-title">{UNDO_TITLE}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-s-3">
            <p>
              Import the copy you downloaded before, <span className={cn('font-mono', WRAP)}>{downloadedFileName}</span>
              {UNDO_FIRST_AFTER}
            </p>
            <p>{UNDO_SECOND}</p>
            <p className="text-label text-ink-2">{UNDO_THIRD}</p>
          </CardContent>
        </Card>
      )}
      {result.skipped.length > 0 ? <SkippedCard result={result} /> : null}
      {result.warnings.length > 0 ? (
        <Card role="region" aria-labelledby="import-warnings-title">
          <CardHeader>
            <CardTitle id="import-warnings-title">{WARNINGS_TITLE}</CardTitle>
            <p className="text-label text-ink-2">{warningsLine(result.warnings.length)}</p>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-s-1">
              {result.warnings.map((warning) => (
                <li key={`${warning.excelRow}-${warning.code}-${warning.column ?? ''}`} className={WRAP}>
                  Row {warning.excelRow}, {warning.shortName ?? 'No code'}, {warning.column ?? 'Row'}: {savedWarningSentence(warning, countryOfRow(preview, warning.excelRow))}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      <div className="flex flex-wrap gap-s-3">
        <Button asChild>
          <Link href="/masters/customers">{BACK_TO_CUSTOMERS}</Link>
        </Button>
        <Button variant="secondary" onClick={onChooseAnother}>
          {IMPORT_ANOTHER}
        </Button>
      </div>
    </>
  );
}
