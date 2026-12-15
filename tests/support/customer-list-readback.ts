import ExcelJS from 'exceljs';
import { expect } from 'vitest';

import { CUSTOMER_SHEET_FORMAT, customerSheetCells, type CustomerListRow } from '@/lib/masters/customer-sheet-format';

import { loadWorkbook, readXlsxParts } from './xlsx-parts';

/**
 * The read-back of the customer download (STORY-14.04, AQP-585 AC-5 and AC-6; test strategy section 13.2 "Export read-back"): **every output point of the format of record**, asserted on a workbook that ExcelJS
 * loads from the bytes (`load(buffer)`, never the streaming reader), and on the XML inside the file for what ExcelJS would hide (a formula, a hyperlink, a rich-text run). One function, used by the writer's unit
 * test and by the integration test of the whole download, so the two cannot check different things. Invented data only.
 */

const THIN_NO_COLOUR = { style: 'thin' };

function assertBorders(cell: ExcelJS.Cell, where: string): void {
  const { border } = cell;
  for (const side of ['top', 'left', 'bottom', 'right'] as const) {
    // A thin border on all four sides, and **no colour attribute** (automatic): the side holds the style and nothing else.
    expect(border[side], `${where} ${side} border`).toEqual(THIN_NO_COLOUR);
  }
}

function assertStyle(cell: ExcelJS.Cell, where: string, header: boolean): void {
  const style = header ? CUSTOMER_SHEET_FORMAT.headerStyle : CUSTOMER_SHEET_FORMAT.dataStyle;
  expect(cell.font.name, `${where} font`).toBe(style.font.name);
  expect(cell.font.size, `${where} size`).toBe(style.font.size);
  expect(cell.font.bold === true, `${where} bold`).toBe(header);
  expect(cell.font.color, `${where} font colour`).toEqual(style.font.color);
  if (header) {
    expect(cell.fill, `${where} fill`).toMatchObject({ type: 'pattern', pattern: 'solid', fgColor: { argb: CUSTOMER_SHEET_FORMAT.headerStyle.fill.argb } });
  } else {
    // No fill: nothing, or the pattern `none` that ExcelJS reads back for a cell with no fill.
    expect(cell.fill === undefined || (cell.fill.type === 'pattern' && cell.fill.pattern === 'none'), `${where} has no fill`).toBe(true);
  }
  expect(cell.alignment.horizontal, `${where} horizontal`).toBe('center');
  expect(cell.alignment.vertical, `${where} vertical`).toBe('middle');
  expect(cell.alignment.wrapText === true, `${where} wrap`).toBe(false);
  assertBorders(cell, where);
  expect(cell.numFmt ?? 'General', `${where} number format`).toBe('General');
}

/** What a cell holds, as the read-back sees it: a plain string, a number or nothing. A formula, a hyperlink or a rich-text value is a failure. */
function plainValue(cell: ExcelJS.Cell, where: string): string | number | null {
  expect([ExcelJS.ValueType.Number, ExcelJS.ValueType.String, ExcelJS.ValueType.Null], `${where} is a plain cell, not a formula, a hyperlink or rich text`).toContain(cell.type);
  const { value } = cell;
  expect(value === null || typeof value === 'string' || typeof value === 'number', `${where} holds a plain value`).toBe(true);
  return value as string | number | null;
}

export async function assertCustomerListFormat(bytes: Uint8Array, customers: ReadonlyArray<CustomerListRow>): Promise<ExcelJS.Worksheet> {
  const workbook = await loadWorkbook(bytes);
  const format = CUSTOMER_SHEET_FORMAT;
  const count = customers.length;

  // The one sheet, its name, the author.
  expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([format.sheetName]);
  expect(workbook.creator).toBe(format.author);
  expect(workbook.lastModifiedBy).toBe(format.author);
  const sheet = workbook.worksheets[0];
  if (sheet === undefined) throw new Error('The workbook has no sheet.');

  // Row 1: the 11 headings in A to K; the widths, each custom, to full precision.
  expect(format.columns.map((column, index) => sheet.getRow(1).getCell(index + 1).value)).toEqual(format.columns.map((column) => column.heading));
  format.columns.forEach((column, index) => {
    expect(sheet.getColumn(index + 1).width, `width of column ${column.heading}`).toBe(column.width);
  });

  // Every written row, the header included, has the custom height; there is no row below the last customer.
  expect(sheet.rowCount).toBe(count + 1);
  for (let rowNumber = 1; rowNumber <= count + 1; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    expect(row.height, `height of row ${rowNumber}`).toBe(format.rowHeight);
  }

  // Header and data styles on every cell A to K, empty cells included; the cell types.
  for (let column = 1; column <= format.columns.length; column += 1) assertStyle(sheet.getRow(1).getCell(column), `header ${column}`, true);
  customers.forEach((customer, index) => {
    const row = sheet.getRow(index + 2);
    const expected = customerSheetCells(customer, index + 1);
    format.columns.forEach((column, position) => {
      const cell = row.getCell(position + 1);
      const where = `row ${index + 2} ${column.heading}`;
      assertStyle(cell, where, false);
      expect(plainValue(cell, where), where).toEqual(expected[position]);
      // S.No is a number cell; every other field is a string cell or an empty cell (Pincode and Mobile are text, never numbers).
      if (column.key === 'sNo') expect(typeof cell.value, where).toBe('number');
      else expect(['string', 'object'].includes(typeof cell.value) && (cell.value === null || typeof cell.value === 'string'), where).toBe(true);
    });
  });

  // The autofilter, no merged cell, gridlines on, no frozen pane.
  const filter = sheet.autoFilter;
  expect(typeof filter === 'string' ? filter : `${filter?.from}:${filter?.to}`.replace(/[{}]/gu, '')).toBe(format.autoFilterOf(count));
  expect(Object.keys((sheet.model as { merges?: Record<string, unknown> }).merges ?? {})).toEqual([]);
  expect(sheet.views).toHaveLength(1);
  expect(sheet.views[0]?.showGridLines).not.toBe(false);
  expect(sheet.views[0]?.state === undefined || sheet.views[0].state === 'normal').toBe(true);

  // The XML: no `<f>`, no hyperlink, no rich-text run, no number format other than General, and no frozen pane or merge, whatever ExcelJS reads back.
  const parts = readXlsxParts(bytes);
  const sheetXml = [...parts].filter(([name]) => name.startsWith('xl/worksheets/sheet')).map(([, text]) => text).join('\n');
  expect(sheetXml).not.toMatch(/<f[ >/]/u);
  expect(sheetXml).not.toContain('<hyperlink');
  expect(sheetXml).not.toContain('<mergeCell');
  expect(sheetXml).not.toContain('<pane');
  // Each width and each height is a custom one, as the file stores it (ExcelJS does not give that flag back).
  const columns = [...sheetXml.matchAll(/<col [^>]*>/gu)].map((match) => match[0]);
  expect(columns).toHaveLength(format.columns.length);
  format.columns.forEach((column, index) => expect(columns[index], `column ${column.heading}`).toContain(`width="${column.width}" customWidth="1"`));
  const rows = [...sheetXml.matchAll(/<row [^>]*>/gu)].map((match) => match[0]);
  expect(rows).toHaveLength(count + 1);
  for (const row of rows) expect(row).toContain(`ht="${format.rowHeight}" customHeight="1"`);
  const sharedStrings = parts.get('xl/sharedStrings.xml') ?? '';
  expect(sharedStrings).not.toMatch(/<r>|<rPh/u);
  expect([...parts.keys()].some((name) => name.includes('hyperlink') || name.includes('/_rels/sheet'))).toBe(false);
  expect(parts.get('xl/styles.xml') ?? '').not.toContain('<numFmt ');
  return sheet;
}
