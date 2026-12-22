import { buildZip, type ZipEntry } from './zip-writer';

/**
 * Hostile customer workbooks, built at run time from invented parts (STORY-14.02 AC-2; DL-645 (5); risk R-C4-3). A real `.xlsx` is a zip of a few small XML parts; these write the parts by hand so a test
 * controls exactly what the archive's **directory claims** and what its entries really hold. Nothing is written to disk and no `.xlsx` is committed.
 */

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const CONTENT_TYPES = `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
const ROOT_RELS = `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
const WORKBOOK = `${XML}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Customer Master" sheetId="1" r:id="rId1"/></sheets></workbook>`;
const WORKBOOK_RELS = `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;

const HEADINGS = ['S.No', 'Customer Code', 'Customer Name', 'Customer Type', 'Address', 'State', 'Pincode', 'Country', 'Mobile', 'Email', 'GSTIN'];
const COLUMN_LETTERS = 'ABCDEFGHIJK';

const headerRow = (): string => `<row r="1">${HEADINGS.map((heading, index) => `<c r="${COLUMN_LETTERS[index]}1" t="inlineStr"><is><t>${heading}</t></is></c>`).join('')}</row>`;

/** One invented customer row: the Code, the Name and a number, in the three columns that matter. */
const customerRow = (row: number): string =>
  `<row r="${row}"><c r="B${row}" t="inlineStr"><is><t>EX${row}</t></is></c><c r="C${row}" t="inlineStr"><is><t>Example Customer ${row}</t></is></c><c r="I${row}"><v>${1_000_000_000 + row}</v></c></row>`;

export interface MinimalWorkbookOptions {
  /** How many customer rows the sheet holds (from Excel row 2). Default 1. */
  readonly rows?: number;
  /** Entries added to the archive besides the five parts of a workbook (a `../` name, a sibling-prefix name). */
  readonly extraEntries?: ReadonlyArray<ZipEntry>;
  /** What the central directory states for the sheet's uncompressed size, if not the truth: a lie. */
  readonly declaredSheetSize?: number;
}

/** A minimal, valid `.xlsx` made by hand: one sheet "Customer Master" with the 11 headings and invented rows. */
export function minimalWorkbook(options: MinimalWorkbookOptions = {}): Uint8Array<ArrayBuffer> {
  const rows = options.rows ?? 1;
  const chunks: string[] = [headerRow()];
  for (let row = 2; row <= rows + 1; row += 1) chunks.push(customerRow(row));
  const sheet = enc(`${XML}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${chunks.join('')}</sheetData></worksheet>`);
  return buildZip([
    { name: '[Content_Types].xml', data: enc(CONTENT_TYPES) },
    { name: '_rels/.rels', data: enc(ROOT_RELS) },
    { name: 'xl/workbook.xml', data: enc(WORKBOOK) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc(WORKBOOK_RELS) },
    { name: 'xl/worksheets/sheet1.xml', data: sheet, ...(options.declaredSheetSize === undefined ? {} : { declaredSize: options.declaredSheetSize }) },
    ...(options.extraEntries ?? []),
  ]);
}

/**
 * An archive with a `../` entry name, a name that climbs out through a folder, and a name that only shares a prefix with a real part (`xl-evil/` beside `xl/`): invented names that a reader which
 * extracts to a file system could be tricked by. The portal never extracts, so it is read as an ordinary workbook, and nothing is written outside memory.
 */
export function traversalWorkbook(): Uint8Array<ArrayBuffer> {
  const marker = enc('invented marker: this must never be written to a disk');
  return minimalWorkbook({
    extraEntries: [
      { name: '../invented-escape-marker.txt', data: marker },
      { name: 'xl/worksheets/../../../invented-escape-marker-2.txt', data: marker },
      { name: 'xl-invented/worksheets/sheet1.xml', data: marker },
      { name: '/invented-absolute-marker.txt', data: marker },
    ],
  });
}

/**
 * A bomb whose directory lies: the sheet holds `rows` rows, which is far more than its small size suggests, and the directory declares it 100 bytes. It passes the directory check (the cheap one) and is
 * stopped only by the ceilings of the thread it is read in (heap and time).
 */
export function lyingBomb(rows: number): Uint8Array<ArrayBuffer> {
  return minimalWorkbook({ rows, declaredSheetSize: 100 });
}
