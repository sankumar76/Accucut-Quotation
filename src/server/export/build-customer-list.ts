import ExcelJS from 'exceljs';

import { CUSTOMER_SHEET_FORMAT, customerSheetCells } from '../../lib/masters/customer-sheet-format';

import type { CustomerListModel } from './customer-list-model';

/**
 * The writer of the customer list's download (STORY-14.04, AQP-585 AC-5 and AC-6; ADR-023 decision 7; sizing r7 3.3.2 (a)): a second write boundary of ExcelJS beside `build-workbook.ts`, run in the export
 * thread so the request thread never runs ExcelJS. **Every value comes from `CUSTOMER_SHEET_FORMAT`**; nothing here is a number of its own.
 *
 * The sheet `Customer Master`, gridlines on, no frozen pane, no merge. Row 1 is the 11 headings with the header style; each customer is one row below it. **Every written row, the header included, has the
 * custom height** (so with no customer the file is the header row only), and **every cell A to K of every data row carries the data style, empty cells included**, so the borders run unbroken. Borders are
 * thin on four sides with no colour set (automatic), wrap is off, and the number format is never set (General). The autofilter covers the written rows, `A1:K<n+1>`.
 *
 * **Only plain cells** (DL-624 (4)): S.No is a number cell; every other value is a string cell or an empty cell. A string is set as a string, so one that begins with `=`, `+`, `-` or `@` is the shared string it is
 * and opens as text; no apostrophe is added (it would change the value and break the round trip). No formula, hyperlink or rich text is ever created: ExcelJS makes one only from an object value, and none is passed.
 * The workbook's creator and last-modified-by are the fixed product name, never a person's.
 */

const HEADER_ROW = 1;

/** The style of a cell: the properties ExcelJS takes, from the shared format. The border has a style and no colour, so it is written as automatic. */
function applyStyle(cell: ExcelJS.Cell, header: boolean): void {
  const format = CUSTOMER_SHEET_FORMAT;
  const side = { style: format.borderStyle };
  cell.font = { ...(header ? format.headerStyle.font : format.dataStyle.font), color: { argb: (header ? format.headerStyle.font : format.dataStyle.font).color.argb } };
  if (header) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: format.headerStyle.fill.argb } };
  cell.alignment = { ...format.alignment };
  cell.border = { top: side, left: side, bottom: side, right: side };
}

export async function buildCustomerList(model: CustomerListModel): Promise<Uint8Array<ArrayBuffer>> {
  const format = CUSTOMER_SHEET_FORMAT;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = format.author;
  workbook.lastModifiedBy = format.author;
  const sheet = workbook.addWorksheet(format.sheetName, { views: [{ showGridLines: true }] });

  format.columns.forEach((column, index) => {
    sheet.getColumn(index + 1).width = column.width;
  });

  const header = sheet.getRow(HEADER_ROW);
  format.columns.forEach((column, index) => {
    const cell = header.getCell(index + 1);
    cell.value = column.heading;
    applyStyle(cell, true);
  });
  header.height = format.rowHeight;

  model.customers.forEach((customer, index) => {
    const row = sheet.getRow(HEADER_ROW + 1 + index);
    customerSheetCells(customer, index + 1).forEach((value, position) => {
      const cell = row.getCell(position + 1);
      if (value !== null) cell.value = value;
      applyStyle(cell, false);
    });
    row.height = format.rowHeight;
  });

  sheet.autoFilter = format.autoFilterOf(model.customers.length);

  // `writeBuffer` answers a Node `Buffer`, which may sit on a pooled `ArrayBuffer`; a copy is a plain `Uint8Array` that owns its bytes, so it can be handed over a thread boundary and sent as it is.
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
