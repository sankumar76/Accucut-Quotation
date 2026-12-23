import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildWorkbook } from '@/server/export/build-workbook';
import { createConfigRepository } from '@/server/repositories/config-repository';
import { createDownloadRepository } from '@/server/repositories/download-repository';
import { createExportRepository } from '@/server/repositories/export-repository';
import { createImageRepository } from '@/server/repositories/image-repository';
import { createConfigVersionCache, getCurrentVersion, getVersionById } from '@/server/services/config-service';
import { createExportService, type ExportService } from '@/server/services/export-service';

import { type CalculationDatabase, idOf, openCalculationDatabase } from '../../support/calculation-database';
import { completePartInputs } from '../../support/complete-part';
import { defined } from '../../support/defined';
import { inProcessBuilder } from '../../support/in-process-builder';
import { SEED_PROCESS_ITEMS } from '../../support/seed-config';
import { loadWorkbook } from '../../support/xlsx-parts';

/**
 * AQP-516 (CR-02 item 1), the demo finding: the export page of an estimate with a **Main Assembly and a Part under it**, calculated under the new rule, was the error boundary "We could not load the export". A
 * calculation made under the new rule records an assembly row with no outputs and the file writes it blank outside its eight fields, so the summary's read of the row's Tool Cost threw. Against real PostgreSQL as
 * the runtime role: an Engineer's Calculate stores the record, the export service answers the summary and the file to the Lead and to the Admin, and the file is read back. The Engineer is refused as before.
 * Every name and number is invented.
 */

let db: CalculationDatabase;
let exporter: ExportService;
let customerId: string;

const lead = () => ({ id: db.personId, role: 'LEAD' as const });
const admin = () => ({ id: db.personId, role: 'ADMIN' as const });
const engineer = () => ({ id: db.engineerId, role: 'ENGINEER' as const });

beforeAll(async () => {
  db = await openCalculationDatabase();
  const configurations = createConfigRepository(db.prisma);
  const cache = createConfigVersionCache();
  exporter = createExportService({
    header: createExportRepository(db.prisma),
    downloads: createDownloadRepository(db.prisma),
    nodes: db.nodes,
    calculations: db.calculations,
    approvals: db.approvals,
    images: createImageRepository(db.prisma),
    configuration: { current: () => getCurrentVersion(configurations, cache), byId: (id) => getVersionById(configurations, id, cache) },
    transactions: db.transactions,
    builder: inProcessBuilder(buildWorkbook),
    clock: { now: () => new Date('2026-11-30T12:00:00.000Z') },
  });
  // A customer whose 15 rates are all 0, so the calculation has everything it needs and the figures are plain.
  const customer = await db.owner.query<{ id: string }>("INSERT INTO customers (name, short_name) VALUES ('Invented assembly customer', left(md5('Invented assembly customer'), 10)) RETURNING id::text");
  customerId = defined(customer.rows[0]).id;
  for (const item of SEED_PROCESS_ITEMS) await db.owner.query('INSERT INTO customer_rates (customer_id, process_item_id, value) VALUES ($1::uuid, $2::uuid, 0)', [customerId, item.id]);
}, 120_000);

afterAll(async () => {
  await db.close();
});

/** The real shape: a Main Assembly (holding every input as stored data, as an older estimate's assembly does) with a Part under it, calculated by the Engineer. */
async function calculatedAssemblyWithAPart(): Promise<string> {
  const estimateId = await db.addEstimate({ engineer: true, customerId });
  const inputs = (name: string): Record<string, unknown> => ({ ...completePartInputs(), [idOf('E')]: db.materialOneId, [idOf('D')]: name });
  const root = await db.addPart(estimateId, { nodeKind: 'MAIN_ASSEMBLY', sortIndex: 0, inputs: inputs('Invented assembly') });
  await db.addPart(estimateId, { parentId: root, nodeKind: 'PART', sortIndex: 0, inputs: inputs('Invented part') });
  await db.service.calculate(engineer(), estimateId);
  return estimateId;
}

describe('the export of a Main Assembly with a Part under it, calculated under the new rule', () => {
  it.each([
    ['Lead', lead],
    ['Admin', admin],
  ])('as %s: the summary says "no figure" for the assembly row and has the Part\'s figures, and the file is made with both tabs', async (_role, viewer) => {
    const estimateId = await calculatedAssemblyWithAPart();

    const summary = await exporter.getSummary(viewer(), estimateId);
    expect(summary.state).toBe('current');
    expect(summary.rows.map((row) => row.slNo)).toEqual(['1', '1.1']);
    const [assembly, part] = defined(summary.figures).rows;
    // The assembly has no figures of its own: no price and no Tool Cost. The Part has both.
    expect([assembly?.slNo, assembly?.bg, assembly?.toolCost]).toEqual(['1', null, null]);
    expect(part?.slNo).toBe('1.1');
    expect(part?.bg).not.toBeNull();
    expect(part?.toolCost).not.toBeNull();

    const { bytes } = await exporter.getFile(viewer(), estimateId);
    const workbook = await loadWorkbook(bytes);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Quotation', 'With formulas']);
    const sheet = defined(workbook.getWorksheet('Quotation'));
    // Row 2 is the assembly, row 3 the Part: the price column (BG) is empty on the first and a number on the second.
    expect(sheet.getCell('BG2').value ?? null).toBeNull();
    expect(typeof sheet.getCell('BG3').value).toBe('number');
    // The summary's totals are the file's own cells (the blank assembly row counts as nothing in either), and its BG column adds up to BL as the file's does.
    const { totals, cells, reconciliation } = defined(summary.figures);
    expect(Number(sheet.getCell(cells.bl).value)).toBe(Number(defined(totals.bl)));
    expect(Number(sheet.getCell(cells.toolCostTotal).value)).toBe(Number(totals.toolCostTotal));
    expect(totals.bn === null ? null : Number(totals.bn)).toBe(sheet.getCell(cells.bn).value === null ? null : Number(sheet.getCell(cells.bn).value));
    expect(reconciliation.matches).toBe(true);
  });

  it('still refuses the Engineer, for the summary and for the file', async () => {
    const estimateId = await calculatedAssemblyWithAPart();
    await expect(exporter.getSummary(engineer(), estimateId)).rejects.toMatchObject({ httpStatus: 403 });
    await expect(exporter.getFile(engineer(), estimateId)).rejects.toMatchObject({ httpStatus: 403 });
  });
});
