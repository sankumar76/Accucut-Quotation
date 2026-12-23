import { describe, expect, it } from 'vitest';

import { Decimal } from '@/lib/decimal';
import { scopeByNodeId } from '@/lib/estimate/assembly-fields';
import { toInternalForm } from '@/lib/formula';
import { referenceContext } from '@/lib/fields/registry';
import type { ConfigDocument } from '@/lib/fields/schema';
import { createFormulaTranslator, formulaSheetOf, type FormulaMasters } from '@/server/export/formula-cells';
import { exportRowsOf, type StoredExportRow } from '@/server/export/rows';

import { defined } from '../../support/defined';
import { ROW } from '../../support/row-oracle';
import { cloneSeedConfig, SEED_PROCESS_ITEMS, seedConfig, seedFieldAt } from '../../support/seed-config';
import { storedRowOf, type StoredRowOptions } from '../../support/stored-row';

/**
 * The formula tab's cells (AQP-518, CR-02 item 3): each calculated column of a part row as an Excel formula over the same row's cells, with the stored figure as its cached result. Every value is invented.
 *
 * **Same answer as the evaluator.** The row is calculated by the real row calculator (`stored-row.ts`), stored, turned into the values tab's cells by `exportRowsOf` and into the formula tab's by the translator. A
 * small reader of the formulas the translator writes (below: numbers, cell references, `+ - * /`, the comparisons, `IF`, `IFERROR`, `MIN`, `MAX`, `ROUND`, `NA`) then works each one out the way Excel does,
 * including that an error spreads and that a cell holding the empty text is text, and its answer must equal the stored figure the evaluator made: a number to 9 digits, or "no figure" as the empty text.
 */

// ---- A reader of the formulas, with Excel's rules where they matter here ---------------------------------

class ExcelError {
  constructor(readonly what: string) {}
}
type Answer = number | '' | ExcelError;

type Node =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'text' }
  | { readonly kind: 'cell'; readonly address: string }
  | { readonly kind: 'neg'; readonly operand: Node }
  | { readonly kind: 'arith'; readonly op: '+' | '-' | '*' | '/'; readonly left: Node; readonly right: Node }
  | { readonly kind: 'call'; readonly name: string; readonly args: ReadonlyArray<Node>; readonly compare?: { readonly op: string; readonly left: Node; readonly right: Node } };

const TOKEN = /\s*(\d+(?:\.\d+)?|[A-Z]+\d+|[A-Z]+(?=\()|""|<>|>=|<=|[-+*/(),<>=])/y;

function parse(text: string): Node {
  const tokens: string[] = [];
  for (let position = 0; position < text.length; ) {
    TOKEN.lastIndex = position;
    const match = TOKEN.exec(text);
    if (match === null) {
      if (text.slice(position).trim() === '') break;
      throw new Error(`The reader cannot read "${text}".`);
    }
    tokens.push(defined(match[1]));
    position = TOKEN.lastIndex;
  }
  let at = 0;
  const peek = (): string | undefined => tokens[at];
  const take = (expected?: string): string => {
    const token = tokens[at];
    if (token === undefined || (expected !== undefined && token !== expected)) throw new Error(`Expected ${expected ?? 'a token'} in "${text}".`);
    at += 1;
    return token;
  };
  function additive(): Node {
    let left = term();
    for (let op = peek(); op === '+' || op === '-'; op = peek()) {
      take();
      left = { kind: 'arith', op, left, right: term() };
    }
    return left;
  }
  function term(): Node {
    let left = unary();
    for (let op = peek(); op === '*' || op === '/'; op = peek()) {
      take();
      left = { kind: 'arith', op, left, right: unary() };
    }
    return left;
  }
  function unary(): Node {
    if (peek() === '-') {
      take();
      return { kind: 'neg', operand: unary() };
    }
    return primary();
  }
  function primary(): Node {
    const token = take();
    if (token === '(') {
      const inner = additive();
      take(')');
      return inner;
    }
    if (token === '""') return { kind: 'text' };
    if (/^\d/.test(token)) return { kind: 'number', value: Number(token) };
    if (/^[A-Z]+\d+$/.test(token)) return { kind: 'cell', address: token };
    take('(');
    const args: Node[] = [];
    let compare: { op: string; left: Node; right: Node } | undefined;
    if (token === 'NA') {
      take(')');
      return { kind: 'call', name: token, args };
    }
    for (;;) {
      const first = additive();
      const op = peek();
      if (token === 'IF' && args.length === 0 && op !== undefined && ['>', '>=', '<', '<=', '=', '<>'].includes(op)) {
        take();
        compare = { op, left: first, right: additive() };
      } else {
        args.push(first);
      }
      if (peek() === ',') {
        take();
        continue;
      }
      break;
    }
    take(')');
    return compare === undefined ? { kind: 'call', name: token, args } : { kind: 'call', name: token, args, compare };
  }
  const root = additive();
  if (at !== tokens.length) throw new Error(`Unread characters in "${text}".`);
  return root;
}

/** The cells of one sheet row as Excel sees them: a formula cell is worked out, another cell is its value, and an empty cell is a blank, which a formula reads as 0. */
function readerOf(cells: Readonly<Record<string, { formula: string } | number | string | null>>, rowNumber: number) {
  const memo = new Map<string, Answer>();
  function cell(address: string): Answer {
    const letter = address.slice(0, address.length - String(rowNumber).length);
    if (!address.endsWith(String(rowNumber))) throw new Error(`The formula reads ${address}, which is not in its own row.`);
    const known = memo.get(letter);
    if (known !== undefined) return known;
    const content = cells[letter];
    const answer: Answer = content === undefined || content === null ? 0 : typeof content === 'object' ? answerOf(parse(content.formula)) : content === '' ? '' : typeof content === 'number' ? content : new ExcelError('#VALUE!');
    memo.set(letter, answer);
    return answer;
  }
  const asNumber = (value: Answer): number | ExcelError => (value instanceof ExcelError ? value : value === '' ? new ExcelError('#VALUE!') : value);
  function compare(op: string, left: Answer, right: Answer): boolean | ExcelError {
    if (left instanceof ExcelError) return left;
    if (right instanceof ExcelError) return right;
    // Excel puts text above every number.
    const rank = (value: number | ''): number => (value === '' ? 1 : 0);
    const order = rank(left) !== rank(right) ? rank(left) - rank(right) : left === '' ? 0 : Number(left) - Number(right);
    switch (op) {
      case '>':
        return order > 0;
      case '>=':
        return order >= 0;
      case '<':
        return order < 0;
      case '<=':
        return order <= 0;
      case '=':
        return order === 0;
      default:
        return order !== 0;
    }
  }
  function answerOf(node: Node): Answer {
    switch (node.kind) {
      case 'number':
        return node.value;
      case 'text':
        return '';
      case 'cell':
        return cell(node.address);
      case 'neg': {
        const operand = asNumber(answerOf(node.operand));
        return operand instanceof ExcelError ? operand : -operand;
      }
      case 'arith': {
        const left = asNumber(answerOf(node.left));
        const right = asNumber(answerOf(node.right));
        if (left instanceof ExcelError) return left;
        if (right instanceof ExcelError) return right;
        if (node.op === '/') return right === 0 ? new ExcelError('#DIV/0!') : left / right;
        return node.op === '+' ? left + right : node.op === '-' ? left - right : left * right;
      }
      case 'call':
        return call(node);
      default:
        throw new Error('unreachable');
    }
  }
  function call(node: Extract<Node, { kind: 'call' }>): Answer {
    switch (node.name) {
      case 'NA':
        return new ExcelError('#N/A');
      case 'IFERROR': {
        const first = answerOf(defined(node.args[0]));
        return first instanceof ExcelError ? answerOf(defined(node.args[1])) : first;
      }
      case 'IF': {
        const { compare: condition } = node;
        if (condition === undefined) throw new Error('IF without a comparison');
        const holds = compare(condition.op, answerOf(condition.left), answerOf(condition.right));
        if (holds instanceof ExcelError) return holds;
        // Only the branch taken is worked out, as in Excel.
        return answerOf(defined(node.args[holds ? 0 : 1]));
      }
      case 'MIN':
      case 'MAX': {
        const figures: number[] = [];
        for (const argument of node.args) {
          const value = answerOf(argument);
          if (value instanceof ExcelError) return value;
          // A cell holding text is left out of MIN and MAX; text given in any other way is an error.
          if (value === '') {
            if (argument.kind === 'cell') continue;
            return new ExcelError('#VALUE!');
          }
          figures.push(value);
        }
        return figures.length === 0 ? 0 : node.name === 'MIN' ? Math.min(...figures) : Math.max(...figures);
      }
      case 'ROUND': {
        const value = asNumber(answerOf(defined(node.args[0])));
        const places = asNumber(answerOf(defined(node.args[1])));
        if (value instanceof ExcelError) return value;
        if (places instanceof ExcelError) return places;
        // Excel rounds a tie away from zero.
        return new Decimal(value).toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toNumber();
      }
      default:
        throw new Error(`The reader does not know ${node.name}.`);
    }
  }
  return (formula: string): Answer => answerOf(parse(formula));
}

// ---- The worlds the tests make ---------------------------------------------------------------------------------

const NODE = (n: number): string => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

interface World {
  readonly document: ConfigDocument;
  readonly stored: StoredExportRow;
  readonly valueCells: Record<string, string | number | null>;
  readonly formulas: ReturnType<ReturnType<typeof createFormulaTranslator>['cellsOf']>;
  readonly valueOnlyLetters: ReadonlyArray<string>;
  readonly masters: FormulaMasters;
}

function worldOf(options: StoredRowOptions = {}, masters?: Partial<FormulaMasters>, translateWith?: ConfigDocument): World {
  const document = options.document ?? seedConfig;
  const record = storedRowOf(options);
  const stored: StoredExportRow = { nodeId: NODE(1), parentId: null, sortIndex: 0, slNo: '1', inputs: record.inputs, imageId: null, outputs: record.outputs };
  const [only] = exportRowsOf({ document, rows: [stored], materials: record.snapshot.materials, pictureIndexOf: () => undefined });
  const valueCells = defined(only).cells;
  const allMasters: FormulaMasters = { rates: record.snapshot.rates, exchangeRates: record.snapshot.exchangeRates, materials: record.snapshot.materials, ...masters };
  const translator = createFormulaTranslator(translateWith ?? document, allMasters);
  return { document, stored, valueCells, formulas: translator.cellsOf(stored, valueCells, 2), valueOnlyLetters: translator.valueOnlyLetters, masters: allMasters };
}

/** Every formula of the row, worked out as Excel does, against the stored figure of the evaluator. */
function expectSameAsEvaluator(world: World): void {
  const read = readerOf({ ...world.valueCells, ...world.formulas }, 2);
  for (const [letter, cell] of Object.entries(world.formulas)) {
    const stored = world.valueCells[letter];
    const answer = read(cell.formula);
    if (stored === null || stored === undefined) {
      expect(answer, `${letter} ${cell.formula}`).toBe('');
      expect(cell.result, letter).toBeNull();
    } else {
      expect(answer, `${letter} ${cell.formula}`).not.toBeInstanceOf(ExcelError);
      expect(Math.abs(Number(answer) - Number(stored)), `${letter} ${cell.formula} gives ${String(answer)}, the evaluator ${String(stored)}`).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(Number(stored))));
      expect(cell.result, letter).toBe(stored);
    }
  }
}

/** The seed with some formulas replaced, given in display form (as an Admin writes them). */
function probeOf(changes: Readonly<Record<string, string>>): ConfigDocument {
  const document = cloneSeedConfig();
  const context = referenceContext(document, SEED_PROCESS_ITEMS);
  return {
    ...document,
    fields: document.fields.map((field) => {
      const letterOf = Object.keys(changes).find((letter) => seedFieldAt(letter).id === field.id);
      return letterOf === undefined || field.kind !== 'output' ? field : { ...field, formula: toInternalForm(defined(changes[letterOf]), context) };
    }),
  };
}

describe('AQP-518: the formulas of the seed registry, as Excel works them out, equal the evaluator', () => {
  it('writes a formula for every calculated column of a part row and leaves the product columns and the typed cells alone', () => {
    const { formulas, valueOnlyLetters } = worldOf();
    expect(valueOnlyLetters).toEqual([]);
    // M, O, AH, AI, AK to AO, AQ to AT, AV to AZ, BA to BK: every calculated column of the part row. Typed cells and BL, BN and BO are not formulas.
    expect(Object.keys(formulas)).toEqual(['M', 'O', 'AH', 'AI', 'AK', 'AL', 'AM', 'AN', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK']);
    for (const letter of ['H', 'J', 'AP', 'AU', 'BL', 'BM', 'BN', 'BO']) expect(formulas[letter], letter).toBeUndefined();
  });

  it('is the figure of the invented row in every cell: 29 formulas, each equal to the evaluator and carrying its stored figure as the cached result', () => {
    expectSameAsEvaluator(worldOf());
  });

  it('writes the formula in A1 form over the row\'s own cells, with the rates, the material and the exchange rates as numbers (a percentage rate as its fraction)', () => {
    const { formulas } = worldOf();
    const text = (letter: string): string => defined(formulas[letter]).formula;
    // M = (L * K * J * Material-Specific-Gravity) / 1000000: the gravity 7.85 is the material's own number; dividing by a number that is not 0 cannot fail, so no guard.
    expect(text('M')).toBe('L2 * K2 * J2 * 7.85 / 1000000');
    expect(text('AH')).toBe('J2 * K2 * 2 / 645');
    // AL = P * Cutting-Rate-per-Sec (0.5); AK = (M * I) - (O * Material-Scrap-Rate); both read a cell or a calculated cell that may be empty, so they are guarded.
    expect(text('AL')).toBe('P2 * 0.5');
    expect(text('AK')).toBe('IFERROR(M2 * I2 - O2 * 25, "")');
    // BD = BB * OH Profit %: typed 12 as a percentage, written as 0.12.
    expect(text('BD')).toBe('IFERROR(BB2 * 0.12, "")');
    // O = IF(Material-Specific-Gravity > 0, M - N, 0) keeps its IF.
    expect(text('O')).toBe('IFERROR(IF(7.85 > 0, M2 - N2, 0), "")');
    // BH = ExchangeRate-USD is the number the calculation used.
    expect(text('BH')).toBe('80');
    // BJ = BG / BH divides by a cell: when it is 0 the cell shows empty, as the evaluator's figure does.
    expect(text('BJ')).toBe('IFERROR(BG2 / BH2, "")');
  });

  it('writes the row\'s own sheet row in every reference', () => {
    const { stored, valueCells, document, masters } = worldOf();
    const at = createFormulaTranslator(document, masters).cellsOf(stored, valueCells, 17);
    expect(defined(at['AK']).formula).toBe('IFERROR(M17 * I17 - O17 * 25, "")');
    for (const cell of Object.values(at)) expect(cell.formula).not.toMatch(/[A-Z]2\b/);
  });

  it('reads the material price from the cell I when the cell shows it, and from the snapshot\'s number when the hidden "Not applicable" material leaves it empty', () => {
    expect(defined(worldOf().formulas['AK']).formula).toContain('I2');
    const hidden = worldOf({ material: 'not-applicable' });
    expect(hidden.valueCells['I']).toBeNull();
    expect(defined(hidden.formulas['AK']).formula).toBe('IFERROR(M2 * 0 - O2 * 0, "")');
    expectSameAsEvaluator(hidden);
  });

  describe('a figure the evaluator cannot work out is an empty cell in Excel too, not #DIV/0!', () => {
    it('a division by 0: an exchange rate of 0 leaves BJ and BK empty with the empty text as the cached result', () => {
      const world = worldOf({ exchange: { usd: '0', eur: '90' } });
      expect(world.valueCells['BJ']).toBeNull();
      expect(defined(world.formulas['BJ']).result).toBeNull();
      expect(readerOf({ ...world.valueCells, ...world.formulas }, 2)(defined(world.formulas['BJ']).formula)).toBe('');
      expect(world.valueCells['BK']).not.toBeNull();
      expectSameAsEvaluator(world);
    });

    it('an exchange rate never saved: BH, BI, BJ and BK are empty', () => {
      const world = worldOf({ exchange: { usd: null, eur: null } });
      for (const letter of ['BH', 'BI', 'BJ', 'BK']) expect(world.valueCells[letter], letter).toBeNull();
      expect(defined(world.formulas['BH']).formula).toBe('IFERROR(NA(), "")');
      expectSameAsEvaluator(world);
    });

    it('a rate the calculation had no value for is a missing figure, written as NA() inside the guard', () => {
      const world = worldOf({}, { rates: [] });
      expect(defined(world.formulas['AL']).formula).toBe('IFERROR(P2 * NA(), "")');
      expect(readerOf({ ...world.valueCells, ...world.formulas }, 2)(defined(world.formulas['AL']).formula)).toBe('');
    });
  });

  describe('a formula the registry has now is the formula written (an Admin can edit them)', () => {
    it('ROUND is Excel\'s own and rounds a tie away from zero, for a positive and a negative one', () => {
      const probe = probeOf({ BC: 'ROUND(J / 8, 2)', AZ: 'ROUND(-J / 8, 2)' });
      const world = worldOf({ document: probe, row: { ...ROW, J: '1' } });
      expect(defined(world.formulas['BC']).formula).toBe('ROUND(J2 / 8, 2)');
      expect(defined(world.formulas['AZ']).formula).toBe('ROUND(-J2 / 8, 2)');
      // 1 / 8 is 0.125, a tie: 0.13, and -0.13 for its negative.
      expect(world.valueCells['BC']).toBe(0.13);
      expect(world.valueCells['AZ']).toBe(-0.13);
      expectSameAsEvaluator(world);
    });

    it('a comparison and a MAX that read a calculated cell with no figure give no figure, where Excel would call the empty text a number and skip it', () => {
      const probe = probeOf({ BK: 'IF(BJ > 0, MAX(BJ, 1), MIN(BJ, 2))' });
      const zero = worldOf({ document: probe, exchange: { usd: '0', eur: '90' } });
      expect(zero.valueCells['BJ']).toBeNull();
      expect(zero.valueCells['BK']).toBeNull();
      // Written plainly, "" > 0 is true in Excel and MAX would skip the empty cell: the reference is made to fail instead.
      expect(defined(zero.formulas['BK']).formula).toBe('IFERROR(IF((BJ2 + 0) > 0, MAX((BJ2 + 0), 1), MIN((BJ2 + 0), 2)), "")');
      expectSameAsEvaluator(zero);
      expectSameAsEvaluator(worldOf({ document: probe }));
    });

    it('IF runs only the branch it takes: a division by 0 in the other branch does not spread', () => {
      const probe = probeOf({ BC: 'IF(H > 0, 1, J / (H - H))' });
      const world = worldOf({ document: probe });
      expect(world.valueCells['BC']).toBe(1);
      expectSameAsEvaluator(world);
    });

    it('brackets are written only where the tree needs them: a - (b - c) and a / (b * c) keep theirs, (a - b) - c and (a * b) / c do not', () => {
      const probe = probeOf({ BC: 'J - (K - L)', AZ: 'J / (K * L)', BF: '(J - K) - L', BE: '(J * K) / L' });
      const { formulas } = worldOf({ document: probe });
      expect(defined(formulas['BC']).formula).toBe('J2 - (K2 - L2)');
      expect(defined(formulas['AZ']).formula).toBe('IFERROR(J2 / (K2 * L2), "")');
      expect(defined(formulas['BF']).formula).toBe('J2 - K2 - L2');
      expect(defined(formulas['BE']).formula).toBe('IFERROR(J2 * K2 / L2, "")');
    });
  });

  describe('a column that cannot be written as a formula stays a value, and so does every column that reads it', () => {
    it('a formula that reads a word (a text input) is not translated, and the columns after it that read its figure are not either', () => {
      // The row is calculated with the seed; the formulas are written from a registry whose BC reads Description.
      const world = worldOf({}, undefined, probeOf({ BC: 'D + 1' }));
      expect(world.valueOnlyLetters).toEqual(expect.arrayContaining(['BC', 'BG', 'BJ', 'BK']));
      for (const letter of world.valueOnlyLetters) expect(world.formulas[letter], letter).toBeUndefined();
      expect(world.formulas['M']).toBeDefined();
      expectSameAsEvaluator(world);
    });
  });

  describe('a row with no stored figure is not calculated', () => {
    it('has no formula at all, as the values tab has no figure', () => {
      const { stored, valueCells, document, masters } = worldOf();
      const bare: StoredExportRow = { ...stored, outputs: {} };
      expect(createFormulaTranslator(document, masters).cellsOf(bare, valueCells, 2)).toEqual({});
    });
  });

  it('holds only the characters of a formula: no text a person typed can reach one (NFR-027)', () => {
    const { formulas } = worldOf({ row: ROW });
    for (const [letter, cell] of Object.entries(formulas)) expect(cell.formula, letter).toMatch(/^[A-Z0-9+\-*/(),.<>= "]+$/);
  });
});

describe('AQP-518: the formula tab of a whole calculation', () => {
  it('has one entry for each row of the values tab in the same order, and writes each row for its own sheet row', () => {
    const record = storedRowOf();
    const rows: StoredExportRow[] = [
      { nodeId: NODE(3), parentId: null, sortIndex: 1, slNo: '2', inputs: record.inputs, imageId: null, outputs: record.outputs },
      { nodeId: NODE(2), parentId: NODE(1), sortIndex: 0, slNo: '1.1', inputs: record.inputs, imageId: null, outputs: record.outputs },
      { nodeId: NODE(1), parentId: null, sortIndex: 0, slNo: '1', inputs: record.inputs, imageId: null, outputs: record.outputs },
    ];
    const valueRows = exportRowsOf({ document: seedConfig, rows, materials: record.snapshot.materials, pictureIndexOf: () => undefined });
    expect(valueRows.map((row) => row.cells['A'])).toEqual(['1', '1.1', '2']);
    const sheet = formulaSheetOf(seedConfig, { rows, materials: record.snapshot.materials, rates: record.snapshot.rates, exchangeRates: record.snapshot.exchangeRates }, valueRows);
    expect(sheet.sheetName).toBe('With formulas');
    expect(sheet.rows).toHaveLength(3);
    expect(sheet.rows.map((row) => defined(row['AK']).formula)).toEqual(['IFERROR(M2 * I2 - O2 * 25, "")', 'IFERROR(M3 * I3 - O3 * 25, "")', 'IFERROR(M4 * I4 - O4 * 25, "")']);
  });

  it('CR-02 item 1 (QLT-21): an Assembly row recorded without figures is blank outside its eight fields on both tabs, and an Assembly row of an older calculation is as it was on both', () => {
    const record = storedRowOf();
    const scopeOf = scopeByNodeId(seedConfig, [
      { id: NODE(1), nodeKind: 'MAIN_ASSEMBLY' },
      { id: NODE(2), nodeKind: 'MAIN_ASSEMBLY' },
    ]);
    const rows: StoredExportRow[] = [
      { nodeId: NODE(1), parentId: null, sortIndex: 0, slNo: '1', inputs: record.inputs, imageId: null, outputs: {} },
      { nodeId: NODE(2), parentId: null, sortIndex: 1, slNo: '2', inputs: record.inputs, imageId: null, outputs: record.outputs },
    ];
    const valueRows = exportRowsOf({ document: seedConfig, rows, materials: record.snapshot.materials, pictureIndexOf: () => undefined, scopeOf });
    const sheet = formulaSheetOf(seedConfig, { rows, materials: record.snapshot.materials, rates: record.snapshot.rates, exchangeRates: record.snapshot.exchangeRates }, valueRows);
    // The new record: the values tab is empty outside the eight, and the formula tab has no formula for the row.
    for (const letter of ['J', 'T', 'V', 'AK', 'BG']) expect(valueRows[0]?.cells[letter], letter).toBeNull();
    expect(sheet.rows[0]).toEqual({});
    // The older record: the same cells and formulas as a row of any other kind.
    for (const letter of ['J', 'V']) expect(valueRows[1]?.cells[letter], letter).not.toBeNull();
    expect(defined(sheet.rows[1]?.['AK']).formula).toContain('M3');
  });
});
