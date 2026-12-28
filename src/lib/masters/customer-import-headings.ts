import { CUSTOMER_IMPORT_MERGED_RANGES_NAMED } from './customer-import-limits';
import type { ImportRefusal } from './customer-import-preview';

/**
 * The header rule of the customer import (STORY-14.02 AC-3; BR-091 with DL-624 (1)'s two additions; sizing r7 3.3; DL-738 (b)). **The header row decides what a file is, never its styling.** Pure and
 * without ExcelJS: the reader (`src/server/export/read-customer-workbook.ts`) hands it the text of row 1, and it answers with the column of each field or with the refusal of the whole file.
 *
 * All 11 headings are required, matched in any column without regard to capital letters or surrounding spaces. The one synonym, `Customer Short Name` for `Customer Code`, is accepted on input and
 * never written (ASSUMPTION-83); the list is closed. A required heading that is missing refuses the file (a renamed heading is a missing one, so a lost column can never be read as blanks that clear
 * a field for every customer); one that appears twice refuses it (the pair of the heading and its synonym counts as the heading, named once); a column with no heading that holds data refuses it; an extra column with its own
 * heading is ignored and named. Nothing here looks at a width, font, fill, border, autofilter, row height, number format, column order or another sheet (DL-738 (b)).
 */

/** The name of the sheet, compared without regard to capital letters or surrounding spaces. */
export const CUSTOMER_IMPORT_SHEET_NAME = 'Customer Master';

/** The columns of the record by key. `sNo` is required but its cells are never read. */
export const IMPORT_COLUMN_KEYS = ['sNo', 'shortName', 'name', 'customerType', 'address', 'state', 'pincode', 'country', 'mobile', 'email', 'gstin'] as const;
export type ImportColumnKey = (typeof IMPORT_COLUMN_KEYS)[number];
/** The ten columns whose cells are read into a customer. */
export type ImportDataKey = Exclude<ImportColumnKey, 'sNo'>;
export const IMPORT_DATA_KEYS: ReadonlyArray<ImportDataKey> = IMPORT_COLUMN_KEYS.filter((key): key is ImportDataKey => key !== 'sNo');

export interface ImportHeading {
  readonly key: ImportColumnKey;
  /** The exact heading, as the download writes it. */
  readonly heading: string;
  /** Other headings read as this one, on input only. Only `Customer Code` has one. */
  readonly synonyms: ReadonlyArray<string>;
}

/** The one table of the 11 headings, in the order of the record (sizing 3.3, "The one table in lib"). */
export const CUSTOMER_IMPORT_HEADINGS: ReadonlyArray<ImportHeading> = [
  { key: 'sNo', heading: 'S.No', synonyms: [] },
  { key: 'shortName', heading: 'Customer Code', synonyms: ['Customer Short Name'] },
  { key: 'name', heading: 'Customer Name', synonyms: [] },
  { key: 'customerType', heading: 'Customer Type', synonyms: [] },
  { key: 'address', heading: 'Address', synonyms: [] },
  { key: 'state', heading: 'State', synonyms: [] },
  { key: 'pincode', heading: 'Pincode', synonyms: [] },
  { key: 'country', heading: 'Country', synonyms: [] },
  { key: 'mobile', heading: 'Mobile', synonyms: [] },
  { key: 'email', heading: 'Email', synonyms: [] },
  { key: 'gstin', heading: 'GSTIN', synonyms: [] },
];

/** A heading or a sheet name as it is compared: surrounding spaces and capital letters do not matter. */
export function normaliseHeading(text: string): string {
  return text.trim().toLowerCase();
}

/** The column of the record a heading text names, by its own words or its synonym; none for a column of the Admin's own. */
function headingEntry(text: string): ImportHeading | undefined {
  const wanted = normaliseHeading(text);
  return CUSTOMER_IMPORT_HEADINGS.find((entry) => normaliseHeading(entry.heading) === wanted || entry.synonyms.some((synonym) => normaliseHeading(synonym) === wanted));
}

/** A heading squashed for the rename guess: lower case, with everything that is not a letter or a digit taken out (spaces, dots, hyphens, underscores, slashes). */
function squashHeading(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

export interface RenameGuess {
  /** The heading of the template that is missing. */
  readonly missing: string;
  /** The extra heading of the file, as the file has it, that may be that heading renamed. */
  readonly extra: string;
}

/**
 * Which extra heading of the file may be a missing heading renamed (ux-spec 0.11.14 part 1, SQR-583-05). An extra heading E may be a rename of the missing heading M when its squashed text equals M's, or M's followed
 * by exactly `no` or `number`. Nothing else counts (no prefix, abbreviation or synonym). The missing headings are taken in template order; one matching extra heading gives one guess, none or two or more give none
 * for that heading, since the screen never chooses between candidates (two columns with the same text are two candidates). Words only: it never changes what `decideHeader` accepts, so it can never make a file
 * acceptable or read a lost column as empty cells.
 */
export function renameGuesses(missing: ReadonlyArray<string>, extra: ReadonlyArray<string>): RenameGuess[] {
  const guesses: RenameGuess[] = [];
  for (const heading of CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading).filter((one) => missing.includes(one))) {
    const wanted = squashHeading(heading);
    const candidates = extra.filter((one) => {
      const squashed = squashHeading(one);
      return squashed === wanted || squashed === `${wanted}no` || squashed === `${wanted}number`;
    });
    const [only] = candidates;
    if (candidates.length === 1 && only !== undefined) guesses.push({ missing: heading, extra: only });
  }
  return guesses;
}

/** The letters of a column number: 1 is A, 11 is K, 12 is L, 27 is AA. */
export function columnLetters(column: number): string {
  let rest = column;
  let letters = '';
  while (rest > 0) {
    const remainder = (rest - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    rest = Math.floor((rest - 1) / 26);
  }
  return letters;
}

/** One cell of row 1: its column (from 1) and its heading text, or `null` when the cell is empty. */
export interface HeaderCell {
  readonly column: number;
  readonly text: string | null;
}

/** A merged range as ExcelJS writes it, `E3:F3` (a sheet name before it is not part of it). */
const MERGED_RANGE = /([A-Z]+)([0-9]+):([A-Z]+)([0-9]+)$/u;

const columnNumber = (letters: string): number => [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);

/**
 * The refusal for merged cells, or `null` (step 6b of ADR-023 11.3, before the header checks; ux-spec 0.94). ExcelJS gives every cell of a merged range the first cell's value, so a merge would copy one value into
 * cells the Admin never typed. A range refuses the file when it covers one of the ten data columns, in row 1 or below, or spans two or more columns from row 1, wherever it starts (Excel keeps only the first cell's
 * text, so it always hides a heading). A column is a data column when its row-1 text, read through any merge, is a data heading or the synonym. So a merged heading gives this refusal and not "heading missing" or
 * "heading twice". A merge in one column only, in S.No or in an ignored column, does not count. The answer holds positions only, never a cell's value.
 */
export function mergedCellsRefusal(merges: ReadonlyArray<string>, headings: ReadonlyArray<HeaderCell>): ImportRefusal | null {
  const dataColumns = headings.filter((cell) => cell.text !== null && (headingEntry(cell.text)?.key ?? 'sNo') !== 'sNo').map((cell) => cell.column);
  const faulty = merges
    .flatMap((merge) => {
      const found = MERGED_RANGE.exec(merge);
      if (found === null) return [];
      const [range, left = '', top, right = ''] = found;
      const [from, to] = [columnNumber(left), columnNumber(right)];
      const acrossHeadings = Number(top) === 1 && from !== to;
      return acrossHeadings || dataColumns.some((column) => column >= from && column <= to) ? [{ range, top: Number(top), left: from }] : [];
    })
    .sort((a, b) => a.top - b.top || a.left - b.left);
  if (faulty.length === 0) return null;
  return { code: 'IMPORT_MERGED_CELLS', ranges: faulty.slice(0, CUSTOMER_IMPORT_MERGED_RANGES_NAMED).map((entry) => entry.range), count: faulty.length };
}

export interface HeaderAccepted {
  readonly ok: true;
  /** The column (from 1) of each of the 11 fields. */
  readonly columns: Readonly<Record<ImportColumnKey, number>>;
  /** Columns with a heading of their own that is not in the template: ignored, and named (in the order of the file). */
  readonly ignored: ReadonlyArray<{ readonly column: number; readonly heading: string }>;
  /** Columns without a heading: ignored when every cell under them is empty, refused otherwise (`unnamedColumnRefusal`). */
  readonly unnamedColumns: ReadonlyArray<number>;
  /** `Customer Short Name` stood in place of `Customer Code`. */
  readonly synonymUsed: boolean;
}
export interface HeaderRefused {
  readonly ok: false;
  readonly refusal: ImportRefusal;
}
export type HeaderDecision = HeaderAccepted | HeaderRefused;

/** Is every key given a value? (The type guard that lets a record built field by field be used as a whole one, with no type assertion.) */
export function hasEveryKey<K extends string, V>(keys: ReadonlyArray<K>, record: Partial<Record<K, V>>): record is Record<K, V> {
  return keys.every((key) => record[key] !== undefined);
}

/**
 * Decides row 1. Missing headings are checked first, then headings that appear twice (a file that has lost a column and doubled another says what is missing, which is the one thing that could
 * clear data). The refusals carry the headings concerned and nothing else: the template's own spelling for a missing or a repeated one (a synonym that is repeated alone is named as the synonym; the heading with its synonym is one pair, flagged `synonymPair`), the file's own spelling for an extra one.
 */
export function decideHeader(cells: ReadonlyArray<HeaderCell>): HeaderDecision {
  const byHeading = new Map<ImportColumnKey, Array<{ column: number; synonym: boolean }>>();
  const ignored: Array<{ column: number; heading: string }> = [];
  const unnamedColumns: number[] = [];
  for (const cell of cells) {
    if (cell.text === null || cell.text.trim() === '') {
      unnamedColumns.push(cell.column);
      continue;
    }
    const wanted = normaliseHeading(cell.text);
    const match = headingEntry(cell.text);
    if (match === undefined) {
      ignored.push({ column: cell.column, heading: cell.text.trim() });
      continue;
    }
    const found = byHeading.get(match.key) ?? [];
    found.push({ column: cell.column, synonym: normaliseHeading(match.heading) !== wanted });
    byHeading.set(match.key, found);
  }

  const columns: Partial<Record<ImportColumnKey, number>> = {};
  let synonymUsed = false;
  for (const entry of CUSTOMER_IMPORT_HEADINGS) {
    const [only] = byHeading.get(entry.key) ?? [];
    if (only === undefined) continue;
    columns[entry.key] = only.column;
    if (only.synonym) synonymUsed = true;
  }

  if (!hasEveryKey(IMPORT_COLUMN_KEYS, columns)) {
    const missing = CUSTOMER_IMPORT_HEADINGS.filter((entry) => !byHeading.has(entry.key)).map((entry) => entry.heading);
    return { ok: false, refusal: { code: 'IMPORT_HEADING_MISSING', missing, extra: ignored.map((entry) => entry.heading) } };
  }

  // A heading that is doubled is named as the file has it: when every column of the group is the synonym ("Customer Short Name" twice), the synonym is named, not a "Customer Code" that is not in the file (SQR-583-18).
  const twice = CUSTOMER_IMPORT_HEADINGS.filter((entry) => (byHeading.get(entry.key)?.length ?? 0) > 1).map((entry) => {
    const found = byHeading.get(entry.key) ?? [];
    return found.every((one) => one.synonym) ? (entry.synonyms[0] ?? entry.heading) : entry.heading;
  });
  if (twice.length > 0) {
    // The synonym counts as the heading it stands for, so the pair is named "Customer Code" once. `synonymPair` says that the file holds the heading and its synonym, which the screen words differently from one heading twice.
    const code = byHeading.get('shortName') ?? [];
    const synonymPair = code.some((entry) => entry.synonym) && code.some((entry) => !entry.synonym);
    return { ok: false, refusal: { code: 'IMPORT_HEADING_TWICE', headings: twice, ...(synonymPair ? { synonymPair: true as const } : {}) } };
  }

  return { ok: true, columns, ignored, unnamedColumns, synonymUsed };
}

/** The refusal for columns without a heading that hold data, or `null` when there are none. `columnsWithData` are column numbers (from 1). */
export function unnamedColumnRefusal(unnamedColumns: ReadonlyArray<number>, columnsWithData: ReadonlySet<number>): ImportRefusal | null {
  const holding = unnamedColumns.filter((column) => columnsWithData.has(column));
  if (holding.length === 0) return null;
  return { code: 'IMPORT_COLUMN_UNNAMED', columns: holding.map(columnLetters) };
}
