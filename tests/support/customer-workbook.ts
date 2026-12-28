import ExcelJS from 'exceljs';

/**
 * The invented customer workbook generator (STORY-14.02, AQP-599; sizing r7 3.3.2 (c) and (d); test strategy section 13.1). **Every workbook in a test is built here, at run time, in memory, from
 * invented data.** No `.xlsx` is ever committed (a CI check fails the build if one is added outside `docs/reference/`), and the delivery lead's own workbook is never opened, copied or quoted: what
 * this file knows of its shape is the format facts of DL-738 and DL-744 and the counts of the profile, nothing else.
 *
 * It is a shared helper of 14.02, 14.03, 14.04 and 14.05, so it builds three things:
 *   - `recordShapedRows(count)`: the rows of a workbook **shaped like the record**: S.No as numbers; Pincode mostly number cells with a few text ones (one with a leading zero); Mobile a mix of number
 *     cells (some shown as `#,##0`), text cells holding two numbers and blanks; some Email cells as hyperlink cells; some blank GSTINs; some Countries that are only digits; a few short GSTINs.
 *     For 186 rows the counts are those of the profile (88 Mobile filled, of which 77 number cells, 55 Email, 125 GSTIN, 45 digit-only Countries, 3 short GSTINs, one two-number Mobile cell).
 *   - `buildCustomerWorkbook(...)`: the bytes of a workbook, in the exact format of record by default (`styled`), or with no styling at all, with the options that make a file hostile or odd on purpose:
 *     a missing, renamed or duplicated heading, an extra headed column, a column with data and no heading, shuffled columns, other sheets, a different sheet name.
 *   - `INVENTED_HEADINGS`: the 11 headings in the order of the record. **This is the test's own copy**, so a change to the product's table (`CUSTOMER_IMPORT_HEADINGS`) is found by the tests, not hidden by them.
 */

/** The 11 columns of the record, in order: key, heading and the column's stored width (DL-744 (5)). */
export const INVENTED_COLUMNS = [
  { key: 'sNo', heading: 'S.No', width: 5.44140625 },
  { key: 'shortName', heading: 'Customer Code', width: 15.109375 },
  { key: 'name', heading: 'Customer Name', width: 53.109375 },
  { key: 'customerType', heading: 'Customer Type', width: 20.109375 },
  { key: 'address', heading: 'Address', width: 72.5546875 },
  { key: 'state', heading: 'State', width: 15.88671875 },
  { key: 'pincode', heading: 'Pincode', width: 11.44140625 },
  { key: 'country', heading: 'Country', width: 18.88671875 },
  { key: 'mobile', heading: 'Mobile', width: 38 },
  { key: 'email', heading: 'Email', width: 41 },
  { key: 'gstin', heading: 'GSTIN', width: 29 },
] as const;
export type InventedColumnKey = (typeof INVENTED_COLUMNS)[number]['key'];
export const INVENTED_HEADINGS: ReadonlyArray<string> = INVENTED_COLUMNS.map((column) => column.heading);

/** A cell: any value ExcelJS can hold, or a value with the number format its cell shows it in (`#,##0` for a Mobile number the way Excel shows it). */
export type InventedCell = ExcelJS.CellValue | { readonly value: ExcelJS.CellValue; readonly numFmt: string };

/** One data row: a value for each column it sets. A column it leaves out is an empty cell; `sNo` is filled with the row's number when it is not given. */
export type InventedRow = Partial<Record<InventedColumnKey, InventedCell>>;

export interface ExtraColumn {
  /** The heading in row 1, or `null` for a column with no heading. */
  readonly heading: string | null;
  /** The cell of each data row, in order. */
  readonly values: ReadonlyArray<ExcelJS.CellValue>;
}

export interface WorkbookOptions {
  /** Name of the sheet that holds the customers. Default `Customer Master`. */
  readonly sheetName?: string;
  /** The exact format of record (DL-738, DL-744): fonts, fills, borders, widths, row heights, autofilter. Default `true`. `false` writes plain cells with no styling at all. */
  readonly styled?: boolean;
  /** Headings left out together with their column: `['Mobile']` is a file that has lost its Mobile column. */
  readonly omit?: ReadonlyArray<string>;
  /** Headings that are written under another text: `{ 'Customer Code': 'Customer Short Name' }`, `{ Mobile: 'Mobile No.' }`. The key is the record's heading. */
  readonly rename?: Readonly<Record<string, string>>;
  /** Columns written a second time, to the right of the others, under the heading given (the record's heading of the column it copies is the key). */
  readonly duplicate?: Readonly<Record<string, string>>;
  /** Columns after the last, each with its own heading (ignored by the import) or with none (refused if it holds data). */
  readonly extra?: ReadonlyArray<ExtraColumn>;
  /** The order of the record's columns, by key. Default: the record's order. Keys not named keep their place after the ones named. */
  readonly order?: ReadonlyArray<InventedColumnKey>;
  /** Other sheets, written before and after the customer sheet with a line of invented text each. */
  readonly otherSheets?: ReadonlyArray<string>;
  /** Rows of the sheet that are written with no cell at all, as blank spaced rows. `[3]` leaves the third data row empty. */
  readonly emptyRows?: ReadonlyArray<number>;
  /** Merged ranges of the customer sheet (`['E3:F3']`), made after the values are written, as a person merges cells: the first cell's value is what stays. */
  readonly merges?: ReadonlyArray<string>;
}

const HEADER_FILL = 'FF4A7085';
const ROW_HEIGHT = 24.9;
const THIN: Partial<ExcelJS.Borders> = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
const CENTRED: Partial<ExcelJS.Alignment> = { horizontal: 'center', vertical: 'middle', wrapText: false };

function cellValueOf(cell: InventedCell): { value: ExcelJS.CellValue; numFmt: string | undefined } {
  if (typeof cell === 'object' && cell !== null && 'numFmt' in cell && 'value' in cell && !(cell instanceof Date)) {
    return { value: (cell as { value: ExcelJS.CellValue }).value, numFmt: (cell as { numFmt: string }).numFmt };
  }
  return { value: cell as ExcelJS.CellValue, numFmt: undefined };
}

function letterOf(column: number): string {
  let n = column;
  let letters = '';
  while (n > 0) {
    const remainder = (n - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

interface Placed {
  readonly heading: string | null;
  readonly widthOf: number | undefined;
  readonly read: (row: InventedRow, rowNumber: number) => InventedCell;
}

function placedColumns(options: WorkbookOptions): Placed[] {
  const omit = new Set(options.omit ?? []);
  const rename = options.rename ?? {};
  const named = options.order ?? [];
  const ordered = [...named.map((key) => INVENTED_COLUMNS.find((column) => column.key === key)), ...INVENTED_COLUMNS.filter((column) => !named.includes(column.key))].filter(
    (column): column is (typeof INVENTED_COLUMNS)[number] => column !== undefined,
  );
  const placed: Placed[] = ordered
    .filter((column) => !omit.has(column.heading))
    .map((column) => ({
      heading: rename[column.heading] ?? column.heading,
      widthOf: column.width,
      read: (row, rowNumber) => (column.key === 'sNo' && row.sNo === undefined ? rowNumber : (row[column.key] ?? null)),
    }));
  for (const [source, heading] of Object.entries(options.duplicate ?? {})) {
    const column = INVENTED_COLUMNS.find((candidate) => candidate.heading === source);
    if (column === undefined) throw new Error(`The generator has no column headed "${source}" to duplicate.`);
    placed.push({ heading, widthOf: column.width, read: (row) => row[column.key] ?? null });
  }
  for (const extra of options.extra ?? []) {
    placed.push({ heading: extra.heading, widthOf: undefined, read: (_row, rowNumber) => extra.values[rowNumber - 1] ?? null });
  }
  return placed;
}

function styleSheet(sheet: ExcelJS.Worksheet, columns: number, lastRow: number): void {
  for (let rowNumber = 1; rowNumber <= lastRow; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    row.height = ROW_HEIGHT;
    for (let column = 1; column <= columns; column += 1) {
      const cell = row.getCell(column);
      cell.border = THIN;
      cell.alignment = CENTRED;
      cell.font =
        rowNumber === 1
          ? { name: 'Cambria', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
          : { name: 'Cambria', size: 10, color: { argb: 'FF000000' } };
      if (rowNumber === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    }
  }
  sheet.autoFilter = `A1:${letterOf(columns)}${lastRow}`;
}

/**
 * The bytes of an invented customer workbook. Rows are written from row 2; the heading row is row 1. A workbook with no rows holds the headings only (the shape of the download with no customers).
 */
export async function buildCustomerWorkbook(rows: ReadonlyArray<InventedRow>, options: WorkbookOptions = {}): Promise<Uint8Array<ArrayBuffer>> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Invented Test Generator';
  const others = options.otherSheets ?? [];
  const target = options.sheetName ?? 'Customer Master';
  const sheets = [
    ...others.slice(0, 1).map((name) => ({ name, isTarget: false })),
    { name: target, isTarget: true },
    ...others.slice(1).map((name) => ({ name, isTarget: false })),
  ];
  const placed = placedColumns(options);
  const empty = new Set(options.emptyRows ?? []);

  for (const { name, isTarget } of sheets) {
    const sheet = workbook.addWorksheet(name);
    if (!isTarget) {
      sheet.getCell('A1').value = 'Invented sheet, nothing to read here.';
      continue;
    }
    placed.forEach((column, index) => {
      if (column.heading !== null) sheet.getCell(1, index + 1).value = column.heading;
      if (column.widthOf !== undefined && options.styled !== false) sheet.getColumn(index + 1).width = column.widthOf;
    });
    rows.forEach((row, rowIndex) => {
      if (empty.has(rowIndex + 1)) return;
      placed.forEach((column, index) => {
        const { value, numFmt } = cellValueOf(column.read(row, rowIndex + 1));
        if (value === null) return;
        const cell = sheet.getCell(rowIndex + 2, index + 1);
        cell.value = value;
        if (numFmt !== undefined) cell.numFmt = numFmt;
      });
    });
    if (options.styled !== false) styleSheet(sheet, placed.length, rows.length + 1);
    for (const range of options.merges ?? []) sheet.mergeCells(range);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer.byteLength);
  bytes.set(new Uint8Array(buffer));
  return bytes;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Rows shaped like the record
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** The profile of the record, as counts of 186 rows (DL-738: counts only). Other sizes keep the proportions. */
const PROFILE_ROWS = 186;
const PROFILE = {
  mobileNumberCells: 77,
  mobileTextCells: 11,
  mobileFormatted: 5,
  email: 55,
  emailHyperlinks: 20,
  gstin: 125,
  gstinShort: 3,
  countryDigits: 45,
  pincodeText: 3,
} as const;

/** Whether row `index` (0-based) is among `k` rows chosen evenly out of `n`, starting from a phase so that two different choices do not pick the same rows. Exactly `k` rows are chosen. */
function chosen(index: number, k: number, n: number, phase: number): boolean {
  const at = (index + phase) % n;
  return Math.floor(((at + 1) * k) / n) > Math.floor((at * k) / n);
}

const scaled = (count: number, rows: number): number => Math.round((count * rows) / PROFILE_ROWS);
const pad = (value: number, width: number): string => String(value).padStart(width, '0');

/** An invented GSTIN of the 15-character shape: two digits, five letters, four digits, a letter, a letter or digit, `Z`, a letter or digit. */
export function inventedGstin(index: number): string {
  return `22EXPMP${pad(index % 10_000, 4)}A1Z5`;
}

/**
 * `count` invented customers, as the rows of a workbook shaped like the record. Codes `EX0001`, `EX0002`, ... (at most 6 characters, under the limit of 10), names `Example Customer 0001 Pvt Ltd`
 * (unique), addresses under `example.invalid`. Deterministic: the same count gives the same rows, so a test can name a row.
 */
export function recordShapedRows(count: number): InventedRow[] {
  const mobileNumbers = scaled(PROFILE.mobileNumberCells, count);
  const mobileTexts = scaled(PROFILE.mobileTextCells, count);
  const mobileFormatted = Math.min(scaled(PROFILE.mobileFormatted, count), mobileNumbers);
  const emails = scaled(PROFILE.email, count);
  const hyperlinks = Math.min(scaled(PROFILE.emailHyperlinks, count), emails);
  const gstins = scaled(PROFILE.gstin, count);
  const shortGstins = Math.min(scaled(PROFILE.gstinShort, count), gstins);
  const countryDigits = scaled(PROFILE.countryDigits, count);
  const pincodeTexts = Math.min(scaled(PROFILE.pincodeText, count), count);

  const rows: InventedRow[] = [];
  let mobileSeen = 0;
  let numberSeen = 0;
  let emailSeen = 0;
  let gstinSeen = 0;
  let pincodeTextSeen = 0;
  let twoNumberCellPlaced = false;
  for (let index = 0; index < count; index += 1) {
    const number = index + 1;
    const code = `EX${pad(number, 4)}`;
    const row: Record<string, InventedCell> = {
      shortName: code,
      name: `Example Customer ${pad(number, 4)} Pvt Ltd`,
      customerType: number % 3 === 0 ? 'Dealer' : 'Direct',
      address: `${number} Example Road, Example Town`,
      state: 'Exampleland',
      country: chosen(index, countryDigits, count, 7) ? '123456' : 'India',
    };
    // Pincode: mostly number cells (an Excel cell cannot keep a leading zero), a few text cells, one of them with a leading zero.
    if (chosen(index, pincodeTexts, count, 11)) {
      row.pincode = pincodeTextSeen === 0 ? '012345' : String(560_000 + number);
      pincodeTextSeen += 1;
    } else {
      row.pincode = 560_000 + number;
    }
    // Mobile: number cells (some formatted `#,##0`), text cells (one holds two numbers with a separator), and blanks.
    if (chosen(index, mobileNumbers + mobileTexts, count, 3)) {
      mobileSeen += 1;
      if (mobileSeen <= mobileNumbers) {
        const digits = 1_000_000_000 + number;
        row.mobile = numberSeen < mobileFormatted ? { value: digits, numFmt: '#,##0' } : digits;
        numberSeen += 1;
      } else if (!twoNumberCellPlaced) {
        row.mobile = `00000 ${pad(number, 5)}, 11111 ${pad(number, 5)}`;
        twoNumberCellPlaced = true;
      } else {
        row.mobile = `00000 ${pad(number, 5)}`;
      }
    }
    if (chosen(index, emails, count, 5)) {
      const address = `contact${pad(number, 4)}@example.invalid`;
      row.email = emailSeen < hyperlinks ? { text: address, hyperlink: `mailto:${address}` } : address;
      emailSeen += 1;
    }
    if (chosen(index, gstins, count, 13)) {
      row.gstin = gstinSeen < shortGstins ? inventedGstin(number).slice(0, 12) : inventedGstin(number);
      gstinSeen += 1;
    }
    rows.push(row as InventedRow);
  }
  return rows;
}

/** A named, hand-made row for tests that need one customer in one state: spreads over a default `EXPUMP` so a test says only what is different. */
export function inventedRow(overrides: InventedRow = {}): InventedRow {
  return {
    shortName: 'EXPUMP',
    name: 'Example Pumps Pvt Ltd',
    customerType: 'Direct',
    address: '1 Example Road, Example Town',
    state: 'Exampleland',
    pincode: '560001',
    country: 'India',
    mobile: '00000 00000',
    email: 'sales@example.invalid',
    gstin: '22EXPMP0001A1Z5',
    ...overrides,
  };
}
