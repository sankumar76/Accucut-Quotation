import { COMPANY_AND_PRODUCT_NAME } from '../product-name';

import { CUSTOMER_IMPORT_HEADINGS, CUSTOMER_IMPORT_SHEET_NAME, type ImportColumnKey } from './customer-import-headings';

/**
 * The format of record of the customer download (STORY-14.04, AQP-585 AC-5; ADR-023 decision 7; sizing r7 3.3.2 (a); DL-738 as completed by DL-744): **one pure constant that is the single source of every value**
 * for the writer (`src/server/export/build-customer-list.ts`) and for the read-back test. The download is also the template, so with no customers it is the header row only. Output is an **exact match**; the
 * import follows the header rule only and never looks at any of this (`customer-import-headings.ts`).
 *
 * Every written row, the header included, has the height `rowHeight` with a custom height. Every cell A to K of every data row carries the data style, **empty cells included**, so the borders run unbroken. In
 * both styles the borders are thin on four sides with **no colour attribute** (automatic) and wrap is off; the data font colour is **explicit** `FF000000` (not automatic). The number format is General everywhere
 * (the `#,##0` of the original is never written, because Mobile is text). `bestFit` is recorded in the original and is not an exact point (DL-744): it is not set.
 *
 * Pure and without ExcelJS: the headings come from the import's table (`CUSTOMER_IMPORT_HEADINGS`), so the two cannot drift apart, and only the widths are added here.
 */

/** The width of each column as it is stored (`<col width>`), full precision, each a custom width (DL-744 (5)). */
const WIDTH_OF: Readonly<Record<ImportColumnKey, number>> = {
  sNo: 5.44140625,
  shortName: 15.109375,
  name: 53.109375,
  customerType: 20.109375,
  address: 72.5546875,
  state: 15.88671875,
  pincode: 11.44140625,
  country: 18.88671875,
  mobile: 38,
  email: 41,
  gstin: 29,
};

export interface SheetColumn {
  readonly key: ImportColumnKey;
  /** The canonical heading. Only the canonical headings are written, never the synonym. */
  readonly heading: string;
  readonly width: number;
}

interface FontStyle {
  readonly name: string;
  readonly size: number;
  readonly bold?: boolean;
  /** The explicit ARGB colour. */
  readonly color: { readonly argb: string };
}

/** The last column of the sheet: K. */
const LAST_COLUMN_LETTER = 'K';

function deepFreeze<T extends object>(value: T): T {
  for (const member of Object.values(value)) if (typeof member === 'object' && member !== null) deepFreeze(member);
  return Object.freeze(value);
}

export const CUSTOMER_SHEET_FORMAT = deepFreeze({
  /** The one sheet. */
  sheetName: CUSTOMER_IMPORT_SHEET_NAME,
  columns: CUSTOMER_IMPORT_HEADINGS.map((entry): SheetColumn => ({ key: entry.key, heading: entry.heading, width: WIDTH_OF[entry.key] })),
  /** The height of every written row, the header included, as a custom height. */
  rowHeight: 24.9,
  /** Header cells: Cambria 10, bold, white on a solid fill. */
  headerStyle: {
    font: { name: 'Cambria', size: 10, bold: true, color: { argb: 'FFFFFFFF' } } satisfies FontStyle,
    fill: { argb: 'FF4A7085' },
  },
  /** Data cells: Cambria 10, explicit black. */
  dataStyle: {
    font: { name: 'Cambria', size: 10, color: { argb: 'FF000000' } } satisfies FontStyle,
  },
  /** Both styles: centred both ways, wrap off. */
  alignment: { horizontal: 'center', vertical: 'middle', wrapText: false } as const,
  /** Both styles: a thin border on all four sides with no colour set. */
  borderStyle: 'thin' as const,
  /** Every cell. */
  numberFormat: 'General',
  /** The workbook's creator and last-modified-by: a fixed product name, never a person's. */
  author: COMPANY_AND_PRODUCT_NAME,
  /** The autofilter of a sheet with `customers` data rows: `A1:K<n+1>`, and `A1:K1` with none. */
  autoFilterOf: (customers: number): string => `A1:${LAST_COLUMN_LETTER}${customers + 1}`,
});

/**
 * One customer as the download writes it: what the import can set or clear, and all the phone numbers in saved order. **No rate and no ID**; Class Confidential (NFR-002, NFR-041), so this type is read by
 * the Admin-only download and nothing else.
 */
export interface CustomerListRow {
  readonly shortName: string;
  readonly name: string;
  readonly customerType: string | null;
  readonly address: string | null;
  readonly state: string | null;
  readonly pincode: string | null;
  readonly country: string | null;
  readonly phones: ReadonlyArray<string>;
  readonly email: string | null;
  readonly gstin: string | null;
}

/** The separator of the Mobile cell (BR-098). */
export const MOBILE_SEPARATOR = ', ';

/** A cell the writer sets: text, a number (S.No only) or `null` for an empty cell. Never a formula, a hyperlink or rich text, and no `'` prefix (it would change the value and break the round trip). */
export type SheetCell = string | number | null;

/**
 * The 11 cells A to K of a customer, `serialNumber` being its place in the list (1, 2, ...). S.No is the only number cell: **Pincode and Mobile are text** (so a leading zero survives and the file round-trips),
 * Mobile is the numbers joined with `, ` in saved order (empty with none), and every other field is text or empty. The order follows `CUSTOMER_SHEET_FORMAT.columns`.
 */
export function customerSheetCells(customer: CustomerListRow, serialNumber: number): ReadonlyArray<SheetCell> {
  const phones = customer.phones.join(MOBILE_SEPARATOR);
  const byKey: Readonly<Record<ImportColumnKey, SheetCell>> = {
    sNo: serialNumber,
    shortName: customer.shortName,
    name: customer.name,
    customerType: customer.customerType,
    address: customer.address,
    state: customer.state,
    pincode: customer.pincode,
    country: customer.country,
    mobile: phones === '' ? null : phones,
    email: customer.email,
    gstin: customer.gstin,
  };
  return CUSTOMER_SHEET_FORMAT.columns.map((column) => byKey[column.key]);
}
