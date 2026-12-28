import ExcelJS from 'exceljs';

import { readCellValue, type ImportCell } from '../../lib/masters/customer-import-cells';
import {
  CUSTOMER_IMPORT_SHEET_NAME,
  columnLetters,
  decideHeader,
  hasEveryKey,
  IMPORT_DATA_KEYS,
  mergedCellsRefusal,
  normaliseHeading,
  unnamedColumnRefusal,
  type HeaderCell,
  type ImportDataKey,
} from '../../lib/masters/customer-import-headings';
import { CUSTOMER_IMPORT_MAX_ROWS, type ImportRefusal } from '../../lib/masters/customer-import-preview';
import type { RawImportRow, WorkbookReading } from '../../lib/masters/customer-import-reading';

import { inflateWithinBudget } from './inflate-within-budget';

/**
 * The reading boundary of ExcelJS (STORY-14.02; ADR-012 amended: "two ExcelJS boundaries: write (`build-workbook.ts`) and read (this file)"). It runs **in the export thread** (`thread-protocol.ts`),
 * with a ceiling on its heap and its time, so a hostile archive whose directory lies ends only that thread (sizing 3.2, R-C4-3).
 *
 * **Master's reader condition (DL-645 (5), GHSA-2756-j7rr-9464), as built:**
 *   - the workbook is read by `workbook.xlsx.load(buffer)`, **in memory**. In exceljs 4.4.0 that call opens the archive with JSZip, not unzipper (`tests/security/customer-import-reader-rules.test.ts` reads the
 *     installed exceljs and proves it);
 *   - **no `unzipper` is imported here or anywhere in `src`, and the streaming reader (`stream.xlsx.WorkbookReader`, which is the one that uses unzipper) is never used** (a static test fails the build);
 *   - **nothing touches the disk**: the thread is given the bytes, never a path; there is no `Extract`, no temporary file and no file-system import in this file. An entry name such as `../x` is never resolved
 *     against a file system, because no entry is ever written anywhere.
 *
 * Only the header rule decides what a file is (`decideHeader`); this file never looks at a width, font, fill, border, autofilter, row height, number format or column order (DL-738 (b)). Hidden rows are
 * data and are read. A row whose ten data cells are all empty is skipped and not counted (BR-090). The cell values are read by `readCellValue` and **never leave this file as an ExcelJS value, and never as
 * part of an error**: a failure here is the kind of the failure and nothing else (coding standards section 4).
 */

const unreadable: WorkbookReading = { outcome: 'refused', refusal: { code: 'IMPORT_FILE_UNREADABLE' } };

const refused = (refusal: ImportRefusal): WorkbookReading => ({ outcome: 'refused', refusal });

/** The text of a heading cell. A heading that cannot be read as text (a date, an error) is still a heading, named by its column, so a file is never refused for the way its heading is typed. */
function headingText(cell: ImportCell, column: number): string | null {
  if (cell.kind === 'text') return cell.text;
  return cell.kind === 'unreadable' ? `Column ${columnLetters(column)}` : null;
}

export async function readCustomerWorkbook(bytes: Uint8Array): Promise<WorkbookReading> {
  // The archive's directory is its own claim and may lie, so every entry is inflated under a running cap before ExcelJS sees the bytes: a bomb is refused here, as a file that cannot be opened.
  if (!inflateWithinBudget(bytes).ok) return unreadable;
  const workbook = new ExcelJS.Workbook();
  try {
    // ExcelJS types its input as an `ArrayBuffer`-shaped `Buffer` and hands it to JSZip, which takes an ArrayBuffer. The upload is under 1 MB, so the one exact-length copy `slice()` makes is cheap.
    await workbook.xlsx.load(bytes.slice().buffer);
  } catch {
    // Not an `.xlsx`, damaged, or protected with a password: one answer, and no detail of why (it could hold a name from the file).
    return unreadable;
  }

  // ExcelJS accepts any zip. An archive with no sheet at all is not a workbook, which is a file that cannot be opened and not a workbook that lacks the sheet.
  if (workbook.worksheets.length === 0) return unreadable;

  const wanted = normaliseHeading(CUSTOMER_IMPORT_SHEET_NAME);
  const sheet = workbook.worksheets.find((candidate) => normaliseHeading(candidate.name) === wanted);
  if (sheet === undefined) return refused({ code: 'IMPORT_SHEET_MISSING', sheetNames: workbook.worksheets.map((candidate) => candidate.name) });

  const headings: HeaderCell[] = [];
  const headerRow = sheet.getRow(1);
  for (let column = 1; column <= sheet.columnCount; column += 1) {
    headings.push({ column, text: headingText(readCellValue(headerRow.getCell(column).value), column) });
  }
  // Before the header checks: a merged heading reads as a heading twice or as one missing. `model` is asked for only when there is a merge, since it builds the whole sheet.
  const merged = sheet.hasMerges ? mergedCellsRefusal(sheet.model.merges, headings) : null;
  if (merged !== null) return refused(merged);
  const header = decideHeader(headings);
  if (!header.ok) return refused(header.refusal);

  const columnOf = header.columns;
  const rows: RawImportRow[] = [];
  const unnamedWithData = new Set<number>();
  let customers = 0;
  sheet.eachRow({ includeEmpty: false }, (row, excelRow) => {
    if (excelRow === 1) return;
    for (const column of header.unnamedColumns) {
      if (readCellValue(row.getCell(column).value).kind !== 'empty') unnamedWithData.add(column);
    }
    const cells: Partial<Record<ImportDataKey, ImportCell>> = {};
    let anyData = false;
    for (const key of IMPORT_DATA_KEYS) {
      const cell = readCellValue(row.getCell(columnOf[key]).value);
      cells[key] = cell;
      if (cell.kind !== 'empty') anyData = true;
    }
    if (!anyData || !hasEveryKey(IMPORT_DATA_KEYS, cells)) return;
    customers += 1;
    // Rows past the limit are counted, so the refusal can say how many the sheet has, but are not kept.
    if (customers <= CUSTOMER_IMPORT_MAX_ROWS) rows.push({ excelRow, cells });
  });

  const unnamed = unnamedColumnRefusal(header.unnamedColumns, unnamedWithData);
  if (unnamed !== null) return refused(unnamed);
  if (customers === 0) return refused({ code: 'IMPORT_NO_ROWS' });
  if (customers > CUSTOMER_IMPORT_MAX_ROWS) return refused({ code: 'IMPORT_TOO_MANY_ROWS', rows: customers, limit: CUSTOMER_IMPORT_MAX_ROWS });

  return { outcome: 'read', howRead: { ignoredColumns: header.ignored.map((entry) => entry.heading), shortNameReadAsCode: header.synonymUsed }, rows };
}
