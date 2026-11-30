import { assertNever } from '../../lib/assert-never';
import { columnLetterToIndex } from '../../lib/columns';
import { Decimal, type Value } from '../../lib/decimal';
import type { FieldDefinition } from '../../lib/fields/field-schema';
import { fieldLetter, findFieldByKey } from '../../lib/fields/registry';
import type { ConfigDocument } from '../../lib/fields/schema';
import { MATERIAL_IN_DRAWING_KEY, MATERIAL_RATE_KEY } from '../../lib/fields/types';
import { FormulaError, formulaRateValue, parseFormula, type Expression, type FormulaReference } from '../../lib/formula';
import { nodesOf, type BinaryOperator } from '../../lib/formula/ast';

import { FORMULA_SHEET_NAME } from './export-columns';
import type { ExportCell, ExportFormulaCell, ExportFormulaSheet, ExportRow } from './export-model';
import { FIRST_NODE_ROW } from './product-cells';
import { inTreeOrder, numberOf, type StoredExportRow } from './rows';

/**
 * The formula tab's cells (AQP-518, CR-02 item 3): each calculated column of a part row, M to BK in the seed, as a live Excel formula over **that row's own cells**, with the figure the calculation stored as the cell's
 * cached result, so the file shows the same numbers as the values tab before Excel recalculates anything. A **pure** function of the registry, the calculation's master snapshot and the stored row, so a test calls it
 * with no database and compares it with the formula evaluator.
 *
 * **Where the formulas come from.** The registry's own formula of the field, parsed by the engine (`parseFormula`), never a formula written here: a column whose formula is edited by an Admin follows, and so does a
 * re-lettered one. Found by field ID, never by letter (coding standards section 10).
 *
 * **What becomes a cell reference and what a number.** A reference to a typed number or flag, to a calculated column or to Material Rate / Kg (I) is a reference to that cell of the same row, so a person who changes
 * a typed number sees the figures follow. A rate of the Process Master, a value of the Material Master row of the part's material and an exchange rate are **numbers written into the formula**, as the calculation read
 * them (the calculation's own snapshot: a percentage rate already divided by 100, as `formulaRateValue` does for the evaluator). They are cost figures, and the file is for the Lead and the Admin alone (NFR-002).
 *
 * **Same answers as the evaluator.** Its "no figure" (a division by zero, a missing rate, a missing exchange rate) spreads through every operator, `MIN`, `MAX`, `ROUND` and a comparison, and shows as an empty cell. In
 * Excel an error spreads the same way, so a formula that can fail is wrapped in `IFERROR(..., "")` and shows empty: a division by a number that is not 0 and a formula over typed cells alone are left bare. A missing
 * constant is `NA()`, an error like a division by zero. A calculated cell that shows empty holds the text `""`, which Excel would treat as a number in a comparison and ignore in `MIN` and `MAX`, so a reference to one
 * is written `(M2 + 0)` in those places, where it fails as the evaluator's missing figure does. `ROUND` is Excel's own, which rounds a tie away from zero as the evaluator's does. `IF` runs only the branch taken in both.
 *
 * **What stays a value.** A column whose formula cannot be written this way is not here (`valueOnlyLetters`) and its cells are the stored figures, as in the values tab: a total of a column (`SUM`), a field of the
 * estimate and not of the row, a reference to a word or a picture. A row with **no stored figure at all** is left as values too: it is not calculated (an assembly with nothing typed, CR-02 item 1), and a formula would
 * make Excel show a figure the calculation never made. Row 2's BL, BN and BO and the footer are the estimate's figures and stay values.
 *
 * **Text is text** (NFR-027): this module writes formulas from the registry, numbers and cell references only. Nothing a person typed goes into one.
 */

/** The three numbers of a Material Master row, as the calculation's snapshot holds them. */
export interface MaterialMaster {
  readonly materialInDrawing: string;
  readonly pricePerKg: string;
  readonly specificGravity: string;
  readonly scrapRate: string;
}

/** What the calculation's own snapshot holds that a formula reads: the customer's rates, the two exchange rates and the materials, each as decimal text. */
export interface FormulaMasters {
  readonly rates: ReadonlyArray<{ readonly id: string; readonly name: string; readonly value: string }>;
  readonly exchangeRates: { readonly usd: string | null; readonly eur: string | null };
  readonly materials: ReadonlyArray<MaterialMaster>;
}

export interface FormulaTranslator {
  /** The letters of the calculated columns that are formulas in the tab. */
  readonly formulaLetters: ReadonlyArray<string>;
  /** The letters of calculated columns whose formula could not be written as an Excel formula: their cells are stored figures in both tabs. Empty for the seed registry. */
  readonly valueOnlyLetters: ReadonlyArray<string>;
  /** The formula cells of one part row, by column letter, for the row in sheet row `rowNumber`. `valueCells` are the row's cells of the values tab, whose figures are the cached results. */
  cellsOf(row: StoredExportRow, valueCells: Readonly<Record<string, ExportCell>>, rowNumber: number): Record<string, ExportFormulaCell>;
}

interface MaterialFigures {
  readonly pricePerKg: Value;
  readonly specificGravity: Value;
  readonly scrapRate: Value;
}

interface FormulaColumn {
  readonly fieldId: string;
  readonly letter: string;
  readonly expression: Expression;
}

interface RowContext {
  readonly rowNumber: number;
  readonly material: MaterialFigures;
  /** Material Rate / Kg (I) holds a number in this row, so a formula reads the cell; it is empty for the hidden "Not applicable" material. */
  readonly rateInCell: boolean;
}

/** Excel's own precedence of the four operators: a bracket is written only where the tree needs one. */
const PRECEDENCE: Readonly<Record<BinaryOperator, number>> = { '+': 1, '-': 1, '*': 2, '/': 2 };
/** Excel keeps 15 significant digits of a number it reads. */
const EXCEL_DIGITS = 15;
const MISSING = 'NA()';

const FIGURE_FAULT = 'A stored figure is not a number.';
/** A stored figure as the decimal it is; text that is not a plain decimal is a fault in the record (the same refusal as every cell of the file). */
function decimalOf(text: string): Decimal {
  numberOf(text, FIGURE_FAULT);
  return new Decimal(text);
}

function constantText(value: Value): string {
  if (value === null) return MISSING;
  const text = value.toSignificantDigits(EXCEL_DIGITS).toString();
  return value.isNegative() ? `(${text})` : text;
}

function parsedOrUndefined(formula: string): Expression | undefined {
  try {
    return parseFormula(formula, { form: 'internal' });
  } catch (error) {
    if (error instanceof FormulaError) return undefined;
    throw error;
  }
}

export function createFormulaTranslator(document: ConfigDocument, masters: FormulaMasters): FormulaTranslator {
  const fieldsById = new Map<string, FieldDefinition>(document.fields.map((field) => [field.id, field]));
  const rates = new Map<string, Value>(masters.rates.map((rate) => [rate.id, formulaRateValue(rate.name, decimalOf(rate.value))]));
  const exchange = { USD: masters.exchangeRates.usd === null ? null : decimalOf(masters.exchangeRates.usd), EUR: masters.exchangeRates.eur === null ? null : decimalOf(masters.exchangeRates.eur) };
  const materials = new Map<string, MaterialFigures>(
    masters.materials.map((material) => [
      material.materialInDrawing,
      { pricePerKg: decimalOf(material.pricePerKg), specificGravity: decimalOf(material.specificGravity), scrapRate: decimalOf(material.scrapRate) },
    ]),
  );
  const materialField = findFieldByKey(document, MATERIAL_IN_DRAWING_KEY);
  const rateField = findFieldByKey(document, MATERIAL_RATE_KEY);
  const rateLetter = rateField === undefined ? undefined : fieldLetter(rateField);

  /** A reference the tab can write: a cell of the same row, or a number. Anything else (a word, a picture, a field of the estimate) cannot take part in a row's formula. */
  function referenceCanBeWritten(reference: FormulaReference): boolean {
    if (reference.kind !== 'field') return true;
    const field = fieldsById.get(reference.id);
    if (field === undefined) return false;
    switch (field.kind) {
      case 'output':
        return field.rowScope === 'row';
      case 'input':
        return field.dataType === 'number' || field.dataType === 'flag';
      case 'auto':
        return field.key === MATERIAL_RATE_KEY;
      default:
        return assertNever(field, 'field');
    }
  }

  const canBeWritten = (expression: Expression): boolean => nodesOf(expression).every((node) => (node.kind === 'sum' ? false : node.kind !== 'reference' || referenceCanBeWritten(node.reference)));

  const candidates: FormulaColumn[] = [];
  const valueOnlyLetters: string[] = [];
  for (const field of [...document.fields].sort((a, b) => a.position - b.position)) {
    if (field.kind !== 'output' || field.rowScope !== 'row' || field.formula === null) continue;
    const expression = parsedOrUndefined(field.formula);
    if (expression !== undefined && canBeWritten(expression)) candidates.push({ fieldId: field.id, letter: fieldLetter(field), expression });
    else valueOnlyLetters.push(fieldLetter(field));
  }
  // A column that reads a calculated column which stays a value cannot be a formula either: that cell may be empty, which a formula reads as 0 where the evaluator has no figure. Taken out until none is left.
  const formulaIds = new Set(candidates.map((column) => column.fieldId));
  for (let changed = true; changed; ) {
    changed = false;
    for (const column of candidates) {
      if (!formulaIds.has(column.fieldId)) continue;
      const readsAValue = nodesOf(column.expression).some((node) => node.kind === 'reference' && node.reference.kind === 'field' && fieldsById.get(node.reference.id)?.kind === 'output' && !formulaIds.has(node.reference.id));
      if (readsAValue) {
        formulaIds.delete(column.fieldId);
        changed = true;
      }
    }
  }
  const columns = candidates.filter((column) => formulaIds.has(column.fieldId));
  valueOnlyLetters.push(...candidates.filter((column) => !formulaIds.has(column.fieldId)).map((column) => column.letter));
  valueOnlyLetters.sort((a, b) => columnLetterToIndex(a) - columnLetterToIndex(b));

  const isCalculatedCell = (reference: FormulaReference): boolean => reference.kind === 'field' && fieldsById.get(reference.id)?.kind === 'output';

  /** A calculated cell may hold the empty text, so a reference to one is written so that it fails, as the evaluator's missing figure does, wherever Excel would not (a comparison, `MIN`, `MAX`). */
  function mayHoldEmptyText(expression: Expression): boolean {
    switch (expression.kind) {
      case 'reference':
        return isCalculatedCell(expression.reference);
      case 'if':
        return mayHoldEmptyText(expression.whenTrue) || mayHoldEmptyText(expression.whenFalse);
      default:
        return false;
    }
  }

  function referenceText(reference: FormulaReference, context: RowContext): string {
    switch (reference.kind) {
      case 'field': {
        const field = fieldsById.get(reference.id);
        if (field === undefined) throw new Error('The formula reads a field the registry does not hold.');
        // The material's price is read from the cell when the cell shows it, and from the snapshot's number when the hidden "Not applicable" material leaves the cell empty: the evaluator read the number either way.
        if (field.kind === 'auto') return context.rateInCell && rateLetter !== undefined ? `${rateLetter}${String(context.rowNumber)}` : constantText(context.material.pricePerKg);
        return `${fieldLetter(field)}${String(context.rowNumber)}`;
      }
      case 'rate':
        return constantText(rates.get(reference.id) ?? null);
      case 'material':
        return constantText(context.material[reference.key]);
      case 'exchange':
        return constantText(exchange[reference.currency]);
      default:
        return assertNever(reference, 'reference');
    }
  }

  function operandText(child: Expression, parent: BinaryOperator, isRight: boolean, context: RowContext): string {
    const text = textOf(child, context);
    if (child.kind !== 'binary') return text;
    const own = PRECEDENCE[child.operator];
    const outer = PRECEDENCE[parent];
    return own < outer || (own === outer && isRight) ? `(${text})` : text;
  }

  function comparableText(expression: Expression, context: RowContext): string {
    const text = textOf(expression, context);
    return mayHoldEmptyText(expression) ? `(${text} + 0)` : text;
  }

  function textOf(expression: Expression, context: RowContext): string {
    switch (expression.kind) {
      case 'number':
        return constantText(expression.value);
      case 'reference':
        return referenceText(expression.reference, context);
      case 'negate':
        return expression.operand.kind === 'binary' ? `-(${textOf(expression.operand, context)})` : `-${textOf(expression.operand, context)}`;
      case 'binary':
        return `${operandText(expression.left, expression.operator, false, context)} ${expression.operator} ${operandText(expression.right, expression.operator, true, context)}`;
      case 'min':
        return `MIN(${expression.args.map((argument) => comparableText(argument, context)).join(', ')})`;
      case 'max':
        return `MAX(${expression.args.map((argument) => comparableText(argument, context)).join(', ')})`;
      case 'round':
        return `ROUND(${textOf(expression.value, context)}, ${String(expression.places)})`;
      case 'if': {
        const { condition } = expression;
        return `IF(${comparableText(condition.left, context)} ${condition.operator} ${comparableText(condition.right, context)}, ${textOf(expression.whenTrue, context)}, ${textOf(expression.whenFalse, context)})`;
      }
      case 'sum':
        throw new Error('A total of a column is not a formula of a row.');
      default:
        return assertNever(expression, 'expression');
    }
  }

  /** Whether Excel could fail where the evaluator has no figure: a division by anything but a number that is not 0, a reference to a calculated cell that may be empty, or a missing constant. */
  function canFail(expression: Expression, text: string): boolean {
    if (text.includes(MISSING)) return true;
    return nodesOf(expression).some(
      (node) =>
        (node.kind === 'binary' && node.operator === '/' && !(node.right.kind === 'number' && !node.right.value.isZero())) ||
        (node.kind === 'reference' && isCalculatedCell(node.reference)),
    );
  }

  function materialOf(row: StoredExportRow): MaterialFigures {
    const words = materialField === undefined ? undefined : row.inputs[materialField.id];
    const found = typeof words === 'string' ? materials.get(words) : undefined;
    if (found === undefined) throw new Error('The calculation record holds no material for a row.');
    return found;
  }

  return {
    formulaLetters: columns.map((column) => column.letter),
    valueOnlyLetters,
    cellsOf(row, valueCells, rowNumber) {
      const cells: Record<string, ExportFormulaCell> = {};
      // A row the calculation made no figure for is not calculated: the tab leaves it as the values tab has it.
      if (columns.every((column) => (row.outputs[column.fieldId] ?? null) === null)) return cells;
      const rateCell = rateLetter === undefined ? undefined : valueCells[rateLetter];
      const context: RowContext = { rowNumber, material: materialOf(row), rateInCell: typeof rateCell === 'number' };
      for (const column of columns) {
        const text = textOf(column.expression, context);
        const cached = valueCells[column.letter];
        cells[column.letter] = { formula: canFail(column.expression, text) ? `IFERROR(${text}, "")` : text, result: typeof cached === 'number' ? cached : null };
      }
      return cells;
    },
  };
}

/**
 * The tab of formulas for a calculation's rows: one entry for each row of the values tab, in the same order (`inTreeOrder`), each row's formulas written for its own sheet row (row 2 for the first part).
 * `valueRows` are the rows of the values tab as `exportRowsOf` and `withProductCells` made them.
 */
export function formulaSheetOf(document: ConfigDocument, figures: FormulaMasters & { readonly rows: ReadonlyArray<StoredExportRow> }, valueRows: ReadonlyArray<ExportRow>): ExportFormulaSheet {
  const translator = createFormulaTranslator(document, figures);
  const stored = inTreeOrder(figures.rows);
  return {
    sheetName: FORMULA_SHEET_NAME,
    rows: valueRows.map((valueRow, index) => {
      const row = stored[index];
      if (row === undefined) throw new Error('The values tab has a row the calculation does not.');
      return translator.cellsOf(row, valueRow.cells, FIRST_NODE_ROW + index);
    }),
  };
}
