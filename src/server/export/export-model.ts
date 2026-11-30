import { z } from 'zod';

/**
 * The plain data the workbook is built from (ADR-012, architecture section 4.6; STORY-07.01 AC-1, AC-4, AC-5).
 *
 * `build-workbook.ts` takes **only** this and nothing else, so the library behind it (ExcelJS, TD-01) can be swapped without touching a caller, and so the model can cross into a `worker_threads`
 * thread by structured clone: it holds strings, numbers and `null`, no function, no class and no Decimal.
 *
 * **A cell is a string, a number or empty, and a string is always text.** A `rows` cell is never a formula, so no value a person typed (a part's name, its remarks, a customer's name) can become
 * one: a value that starts with `=`, `+`, `-` or `@` is written as the string it is (GitHub issue 394, NFR-027). A number is the stored figure at full precision, shown through its column's format.
 *
 * **The one place a formula can be is the `formulaSheet`** (AQP-518, CR-02 item 3): a second tab with the same layout, whose calculated cells are live Excel formulas over the same row's cells, each with the stored
 * figure as its cached result. A formula is a separate type (`ExportFormulaCell`), made only by `formula-cells.ts` from the registry's own formulas and numbers, never from text a person typed, and the schema
 * below refuses one that holds anything but the characters of such a formula.
 *
 * **A picture is bytes and a column** (STORY-07.02 AC-4): the model lists each distinct picture once (`pictures`) and a row names its picture by place in that list (`picture`), so a picture used by two
 * rows is held and written once. The bytes are the stored file as it was received. The model is the only thing the thread is given, so the thread reads no database and holds nothing else.
 */

/** One column of the sheet, in the order of the registry. Its letter is derived from the registry's position (`fieldLetter`), never written by hand. */
export interface ExportColumn {
  /** The Excel letter, `A` to `BO` in the seed. */
  readonly letter: string;
  /** The header text: the registry's label. */
  readonly header: string;
  /** Excel's column width, in characters (the registry's `width`). */
  readonly width: number;
  /** The Excel number format of the column's cells (the registry's `numFmt`): `#,##0.00`, a currency format, `@` for text. */
  readonly numFmt: string;
}

/** A string is text, always. A number is a figure at full precision. `null` is an empty cell (a divide by zero is an empty cell, ADR-012). */
export type ExportCell = string | number | null;

/** The kinds of picture a workbook can embed. A WebP cannot be embedded: the browser converts it to a PNG or a JPEG before upload and the server refuses one that arrives unconverted (see `image-batches.ts`). */
export const PICTURE_EXTENSIONS = ['png', 'jpeg', 'gif'] as const;
export type PictureExtension = (typeof PICTURE_EXTENSIONS)[number];

/** One picture to embed: its kind and its bytes as stored. */
export interface ExportPicture {
  readonly extension: PictureExtension;
  readonly bytes: Uint8Array;
}

/** One row of the sheet below the header: the cells by column letter. A letter with no entry is an empty cell. */
export interface ExportRow {
  readonly cells: Readonly<Record<string, ExportCell>>;
  /** The place in `pictures` of the picture embedded in this row's cell of `pictureColumn`. Absent or `null` is no picture (the cell stays empty). */
  readonly picture?: number | null | undefined;
}

/**
 * The one row below the parts that is not a part (STORY-07.03 AC-3; D-05): the total Tool Cost, with its label. `row` is the sheet's own row number (13 for 10 parts), decided by `product-cells.ts`, so the
 * writer does no arithmetic of its own; a cell is a string or a number like any other, never a formula.
 */
export interface ExportFooter {
  readonly row: number;
  readonly cells: Readonly<Record<string, ExportCell>>;
}

/**
 * One calculated cell of the formula tab (AQP-518): the formula as Excel reads it (without the leading `=`), and the figure the calculation stored, which is what the cell shows until Excel recalculates it. `null` is
 * no figure: the cell shows empty, as the same cell of the values tab does (a divide by zero is an empty cell, ADR-012).
 */
export interface ExportFormulaCell {
  readonly formula: string;
  readonly result: number | null;
}

/**
 * The second tab (AQP-518): the same header, columns, pictures and footer as the first, and the same cells except where `rows` has a formula. `rows` has one entry for each of the model's rows, in the same order,
 * and an entry names only the cells that are formulas, by column letter: every other cell of the row is the value of the first tab's row.
 */
export interface ExportFormulaSheet {
  readonly sheetName: string;
  readonly rows: ReadonlyArray<Readonly<Record<string, ExportFormulaCell>>>;
}

export interface ExportModel {
  /** The name of the sheet of values. */
  readonly sheetName: string;
  readonly columns: ReadonlyArray<ExportColumn>;
  /** The rows below the header row, from row 2: one per node in depth-first order (STORY-07.02). Empty for a file of the header alone. */
  readonly rows: ReadonlyArray<ExportRow>;
  /** The footer row of the total Tool Cost (STORY-07.03). Absent is none. */
  readonly footer?: ExportFooter | undefined;
  /** The distinct pictures of the rows. Absent is none. */
  readonly pictures?: ReadonlyArray<ExportPicture> | undefined;
  /** The letter of the column the pictures are embedded in (the registry's `image` field). Required when a row has a picture. */
  readonly pictureColumn?: string | undefined;
  /** The tab of formulas (AQP-518). Absent is a file of the one tab of values. */
  readonly formulaSheet?: ExportFormulaSheet | undefined;
}

const cellSchema = z.union([z.string(), z.number(), z.null()]);

/**
 * The shape of an `ExportModel`, checked where it arrives in the thread (`thread-protocol.ts`): the thread takes its input from `workerData`, which is `unknown` to the type system, so the model is read
 * through this schema and not assumed. Strict, so a key it does not name is refused. A sheet name is at most 31 characters and holds none of `\ / ? * [ ] :` (Excel's own rule).
 */
const columnLetterSchema = z.string().regex(/^[A-Z]{1,10}$/);
const pictureSchema = z.strictObject({ extension: z.enum(PICTURE_EXTENSIONS), bytes: z.instanceof(Uint8Array) });
const sheetNameSchema = z.string().min(1).max(31).regex(/^[^\\/?*[\]:]+$/);

/** Excel's own limit on the length of a formula, in characters. */
const MAX_FORMULA_LENGTH = 8192;
/**
 * What a formula of the file may hold: capital letters (cell letters and function names), digits, the operators, brackets, commas, points and spaces, and the empty text `""` that `IFERROR` falls back to. No
 * other quote, no sheet name, no `=`, no `!`: so a formula cannot reach outside its own row's cells or hold a word anyone typed.
 */
const FORMULA_CHARACTERS = /^[A-Z0-9+\-*/(),.<>= "]+$/;
const formulaSchema = z
  .string()
  .max(MAX_FORMULA_LENGTH)
  .regex(FORMULA_CHARACTERS)
  .refine((formula) => !formula.replaceAll('""', '').includes('"'), 'A formula holds no text but the empty text.');
const formulaCellSchema = z.strictObject({ formula: formulaSchema, result: z.number().nullable() });

export const exportModelSchema = z
  .strictObject({
    sheetName: sheetNameSchema,
    columns: z.array(z.strictObject({ letter: columnLetterSchema, header: z.string(), width: z.number().positive().max(255), numFmt: z.string().min(1) })).min(1),
    rows: z.array(z.strictObject({ cells: z.record(z.string(), cellSchema), picture: z.number().int().min(0).nullable().optional() })),
    footer: z.strictObject({ row: z.number().int().min(2), cells: z.record(z.string(), cellSchema) }).optional(),
    pictures: z.array(pictureSchema).optional(),
    pictureColumn: columnLetterSchema.optional(),
    formulaSheet: z.strictObject({ sheetName: sheetNameSchema, rows: z.array(z.record(columnLetterSchema, formulaCellSchema)) }).optional(),
  })
  .superRefine((model, context) => {
    // The footer must sit below the last node row: a footer on a node row would write over a part.
    if (model.footer !== undefined && model.footer.row <= model.rows.length + 1) {
      context.addIssue({ code: 'custom', path: ['footer', 'row'], message: 'The footer is not below the last row.' });
    }
    // The tab of formulas has an entry for each row and a name of its own: two sheets of one name cannot be written.
    if (model.formulaSheet !== undefined) {
      if (model.formulaSheet.rows.length !== model.rows.length) context.addIssue({ code: 'custom', path: ['formulaSheet', 'rows'], message: 'The formula tab does not have a row for each row.' });
      if (model.formulaSheet.sheetName.toLowerCase() === model.sheetName.toLowerCase()) context.addIssue({ code: 'custom', path: ['formulaSheet', 'sheetName'], message: 'The two sheets have one name.' });
    }
    // A row's picture must be one the model holds and must have a column to go in: a model that names neither is refused whole, never half written.
    const held = model.pictures?.length ?? 0;
    model.rows.forEach((row, index) => {
      if (row.picture === undefined || row.picture === null) return;
      if (row.picture >= held) context.addIssue({ code: 'custom', path: ['rows', index, 'picture'], message: 'The row names a picture the model does not hold.' });
      if (model.pictureColumn === undefined) context.addIssue({ code: 'custom', path: ['rows', index, 'picture'], message: 'The model has no column for pictures.' });
    });
  });

/** The MIME type of an `.xlsx` file. */
export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
