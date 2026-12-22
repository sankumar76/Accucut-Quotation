import type { ImportCell } from './customer-import-cells';
import type { ImportDataKey } from './customer-import-headings';
import type { ImportHowRead, ImportRefusal } from './customer-import-preview';

/**
 * What the workbook reader hands back (STORY-14.02; sizing r7 3.3): the parsed rows of the sheet, or the refusal of the whole file. It is plain data (no class, no function), because it
 * crosses from the reading thread to the portal as a structured clone. Every cell has been read by `readCellValue`, so what follows holds text, empty or "unreadable" and never an ExcelJS value.
 *
 * A row holds the ten data columns by key. S.No is required in the header and its cells are never read.
 */

export interface RawImportRow {
  /** The row's number in the Excel sheet (row 1 is the headings, so the first customer is row 2). */
  readonly excelRow: number;
  readonly cells: Readonly<Record<ImportDataKey, ImportCell>>;
}

export type WorkbookReading =
  | { readonly outcome: 'refused'; readonly refusal: ImportRefusal }
  | { readonly outcome: 'read'; readonly howRead: ImportHowRead; readonly rows: ReadonlyArray<RawImportRow> };
