import { describe, expect, it } from 'vitest';

import { fieldLetter } from '@/lib/fields/registry';
import type { ExportRow } from '@/server/export/export-model';
import { productLetters } from '@/server/export/product-cells';
import { summaryFiguresOf } from '@/server/export/summary-figures';
import { exportSummarySchema } from '@/server/views/schemas/export';

import { seedConfig, seedFieldAt } from '../support/seed-config';

/**
 * AQP-516 (CR-02 item 1), the demo finding: the export page of an estimate with a Main Assembly and a Part under it was the error boundary "We could not load the export". A calculation made under the new rule records an assembly
 * row with no outputs and the file writes it blank outside its eight fields (QLT-15), so its Tool Cost cell (BM) and its price (BG) are empty. `summaryFiguresOf` read BM through `requiredDecimal`, which throws on an empty
 * cell, and the page does not catch it. An empty cell is now "no figure" for the row (a dash on SCR-10), as BG already was; the Part beside it, the totals and the footer are as they were. Every value is invented.
 */

const document = seedConfig;
const letters = productLetters(document);
const SL_NO = fieldLetter(seedFieldAt('A'));
const COUNT = fieldLetter(seedFieldAt('H'));
const PRICE = fieldLetter(seedFieldAt('BG'));

const partRow: ExportRow = { cells: { [SL_NO]: '1.1', [COUNT]: 3, [PRICE]: 12.5, [letters.toolCost]: 4, [letters.bl]: 12.5, [letters.bn]: 0, [letters.bo]: null } };
// A row of a calculation made under CR-02 item 1: the Sl. No and the count are its own fields; the price and the Tool Cost are not, so they are empty.
const assemblyRow: ExportRow = { cells: { [SL_NO]: '1', [COUNT]: 1, [PRICE]: null, [letters.toolCost]: null, [letters.bl]: null, [letters.bn]: null, [letters.bo]: null } };
const footer = { row: 4, cells: { [letters.toolCost]: 4 } };

describe('the summary of the export, over an assembly row with no figures', () => {
  it('says "no figure" for the assembly\'s price and Tool Cost and keeps the Part\'s, instead of failing', () => {
    // The first row holds BL2, BN2 and BO2 (once, in row 2): the assembly is the first row of the tree, so they are on it in a file; here the row after it carries the Part's own cells.
    const figures = summaryFiguresOf({ document, rows: [{ cells: { ...assemblyRow.cells, [letters.bl]: 12.5, [letters.bn]: 0 } }, partRow], footer, approval: null });
    expect(figures.rows).toEqual([
      { slNo: '1', count: '1', bg: null, toolCost: null },
      { slNo: '1.1', count: '3', bg: '12.5', toolCost: '4' },
    ]);
    expect(figures.totals.toolCostTotal).toBe('4');
    expect(figures.reconciliation.columnSum).toBe('12.5');
  });

  it('is an answer the strict schema of the page takes', () => {
    const figures = summaryFiguresOf({ document, rows: [{ cells: { ...assemblyRow.cells, [letters.bl]: 12.5, [letters.bn]: 0 } }, partRow], footer, approval: null });
    const answer = {
      fileName: 'Invented.xlsx',
      partCount: 2,
      pictureCount: 0,
      columns: { first: 'A', last: 'BO', count: 67 },
      rows: [
        { slNo: '1', name: '', count: null },
        { slNo: '1.1', name: 'Invented', count: '3' },
      ],
      state: 'current',
      figures,
      warning: null,
      download: null,
    };
    // The schema is read as a whole by the service; here only the figures' part is judged, so a refusal for another member is not what is looked for.
    const parsed = exportSummarySchema.safeParse(answer);
    const problems = parsed.success ? [] : parsed.error.issues.filter((issue) => issue.path[0] === 'figures');
    expect(problems).toEqual([]);
  });

  it('still refuses a row with no count (the count is an input of every kind) and a footer with no total, which are faults in the model', () => {
    const noCount: ExportRow = { cells: { ...partRow.cells, [COUNT]: null } };
    expect(() => summaryFiguresOf({ document, rows: [noCount], footer, approval: null })).toThrow('A cell of the file holds no number.');
    expect(() => summaryFiguresOf({ document, rows: [partRow], footer: { row: 3, cells: {} }, approval: null })).toThrow('A cell of the file holds no number.');
  });
});
