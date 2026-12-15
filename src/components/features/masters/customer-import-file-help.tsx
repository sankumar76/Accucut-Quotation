import type { ReactNode } from 'react';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { FILE_HELP_PARAGRAPH, FILE_HELP_SUMMARY, FILE_HELP_TABLE_TITLE, fileLayoutRows } from './customer-import-texts';

/**
 * "What the file must look like" (AQP-583 AC-11; ux-spec 0.11.8 "The file layout", 0.11.15 part 3; SCR-28 mock-up): a closed native `details` with no box of its own (the Choose card is the box), keeping the native open/closed marker, so it is keyboard-operable with no script (Enter or Space on the summary), with the
 * paragraph and the table of the 11 headings built from `CUSTOMER_IMPORT_HEADINGS`. The table is the shared `Table`, whose region is named and focusable, so it scrolls by keyboard inside its own box and never
 * sideways across the page (360 px).
 *
 * `children` is the place after the table for what story 14.04 adds: the `Download the current list` button and the sentences about the template (AQP-585 AC-8; `CustomerListHelpDownload`). With no children there is no button,
 * no placeholder and no gap.
 */
export function FileLayoutHelp({ children }: { readonly children?: ReactNode }) {
  const [before, sheet, after] = FILE_HELP_PARAGRAPH;
  return (
    <details>
      <summary className="min-h-(--control-h) cursor-pointer list-inside py-s-3 font-semibold text-ink">{FILE_HELP_SUMMARY}</summary>
      <div className="flex flex-col gap-s-3 pt-s-3">
        <p>
          {before}
          <strong>{sheet}</strong>
          {after}
        </p>
        <Table regionLabel={`${FILE_HELP_TABLE_TITLE}, scrollable`} caption={FILE_HELP_TABLE_TITLE}>
          <TableHeader>
            <TableRow>
              <TableHead>Heading</TableHead>
              <TableHead>What it holds</TableHead>
              <TableHead>Value required</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fileLayoutRows().map((row) => (
              <TableRow key={row.heading}>
                <TableHead scope="row" className="font-mono text-body font-semibold tracking-normal whitespace-nowrap text-ink normal-case">
                  {row.heading}
                </TableHead>
                <TableCell className="min-w-64 align-top">{row.holds}</TableCell>
                <TableCell className="align-top whitespace-nowrap">{row.valueRequired}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {children}
      </div>
    </details>
  );
}
