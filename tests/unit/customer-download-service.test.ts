import { describe, expect, it, vi } from 'vitest';

import { ExportBusyError } from '@/lib/errors';
import type { CustomerListRow } from '@/lib/masters/customer-sheet-format';
import { createCustomerDownloadService, type DownloadCaller } from '@/server/services/customer-download-service';
import { createAuditService } from '@/server/services/audit-service';
import { AUDIT_EVENTS } from '@/server/services/audit-events';
import type { CustomerDownloadMethods } from '@/server/repositories/customer-download-repository';
import type { TransactionRunner } from '@/server/repositories/transaction';

import { assertCustomerListFormat } from '../support/customer-list-readback';
import { createFakeAuditWorld } from '../support/fake-audit';
import { inProcessBuilder } from '../support/in-process-builder';
import { createLateFailingRunner } from '../support/late-failure-runner';

/**
 * STORY-14.04 (AQP-585) AC-1 and AC-3 (T2, T3): the customer list's download service with in-memory stand-ins. (The Admin-only rule is the route's, from the manifest, and `customer-download-route.test.ts` has it.) A busy pool is 503 before the read; one
 * audit entry **before** the file is handed back, in **the transaction of the read it describes** (architecture section 6, STORY-10.18: the entry commits with its change, or not at all), with no customer value; an entry that
 * cannot be written is 503 and **no file leaves**; a failed build writes no entry. Every name is invented.
 */

// The one log line (an audit entry that could not be written) is checked by the integration test; here it would only be noise.
vi.mock('@/lib/logger', () => ({ logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const ADMIN: DownloadCaller = { actorId: '00000000-0000-4000-8000-0000000000a1', actorLabel: 'Meera Iyer', requestId: 'req-1' };
const NOW = new Date('2026-12-12T09:00:00.000Z');

const customer = (shortName: string, name: string, overrides: Partial<CustomerListRow> = {}): CustomerListRow => ({
  shortName,
  name,
  customerType: null,
  address: null,
  state: null,
  pincode: null,
  country: null,
  phones: [],
  email: null,
  gstin: null,
  ...overrides,
});

function world(options: { customers?: ReadonlyArray<CustomerListRow>; refuse?: () => Error | null; failAudit?: boolean; failBuild?: boolean; failCommit?: boolean } = {}) {
  const fakeAudit = createFakeAuditWorld();
  // A failing audit write: the append of the entry is refused, the read and the build before it are not.
  const audit = createAuditService({ audit: options.failAudit === true ? { ...fakeAudit.audit, append: () => Promise.reject(new Error('the database is down')) } : fakeAudit.audit });
  const builder = inProcessBuilder(undefined, options.refuse === undefined ? undefined : () => options.refuse?.() ?? null);
  const reads = vi.fn<CustomerDownloadMethods['readActiveForDownload']>(() => Promise.resolve(options.customers ?? [customer('EXPUMP', 'Example Pumps Pvt Ltd'), customer('EXVALVE', 'Example Valves Ltd')]));
  // A failing commit: the shared late-failure runner (#130) throws from the outermost transaction after its work has finished, which rolls it back.
  const transactions: TransactionRunner = options.failCommit === true ? createLateFailingRunner(fakeAudit.transactions, new Error('the connection was lost at the commit')) : fakeAudit.transactions;
  const place = builder.admit.bind(builder);
  if (options.failBuild === true) {
    builder.admit = (count) => {
      const taken = place(count);
      return { ...taken, buildCustomerList: () => Promise.reject(new Error('a thread ended')) };
    };
  }
  const service = createCustomerDownloadService({ customers: { readActiveForDownload: reads }, builder, audit, transactions, clock: { now: () => NOW }, newId: () => '00000000-0000-4000-8000-0000000000f1' });
  return { service, fakeAudit, builder, reads };
}

describe('AC-1: what the download holds', () => {
  it('reads the active customers, builds the list in the thread\'s place and gives the file with its dated name and the number of customers', async () => {
    const customers = [customer('EXPUMP', 'Example Pumps Pvt Ltd', { phones: ['00000 00001', '00000 00002'] }), customer('EXVALVE', 'Example Valves Ltd')];
    const { service, builder, reads } = world({ customers });
    const file = await service.download(ADMIN);
    expect(file.fileName).toBe('Customer-Master-2026-12-12-1430.xlsx');
    expect(file.count).toBe(2);
    expect(file.mime).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(reads).toHaveBeenCalledTimes(1);
    expect(builder.builtLists).toHaveLength(1);
    await assertCustomerListFormat(file.bytes, customers);
  });

  it('with no customer at all gives the headings only, and still writes its entry', async () => {
    const { service, fakeAudit } = world({ customers: [] });
    const file = await service.download(ADMIN);
    expect(file.count).toBe(0);
    await assertCustomerListFormat(file.bytes, []);
    expect(fakeAudit.audit.committed).toHaveLength(1);
  });

  it('takes one place of the pool and gives it back, whatever happens', async () => {
    const ok = world();
    await ok.service.download(ADMIN);
    expect(ok.builder.admitted).toEqual([0]);
    expect(ok.builder.open()).toBe(0);
    const failing = world({ failBuild: true });
    await expect(failing.service.download(ADMIN)).rejects.toThrow('a thread ended');
    expect(failing.builder.open()).toBe(0);
  });

  it('answers 503 EXPORT_BUSY with a Retry-After when the pool is busy, before anything is read or written', async () => {
    const { service, reads, fakeAudit } = world({ refuse: () => new ExportBusyError() });
    await expect(service.download(ADMIN)).rejects.toMatchObject({ code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 });
    expect(reads).not.toHaveBeenCalled();
    expect(fakeAudit.audit.committed).toHaveLength(0);
  });
});

describe('AC-3: every download is audited, with no value', () => {
  it('writes exactly one customer.list.downloaded entry, object type customer-list, a fresh UUID, with who, the number and the file name only', async () => {
    const canary = 'EXCANARYVALUE';
    const { service, fakeAudit } = world({ customers: [customer('EXPUMP', canary, { address: canary, email: `${canary}@example.invalid`, gstin: canary, phones: [canary] })] });
    const file = await service.download(ADMIN);
    const [entry, ...others] = fakeAudit.audit.committed;
    expect(others).toEqual([]);
    expect(entry).toMatchObject({
      event: 'customer.list.downloaded',
      objectType: 'customer-list',
      objectId: '00000000-0000-4000-8000-0000000000f1',
      objectLabel: 'Customer list',
      actorId: ADMIN.actorId,
      actorLabel: 'Meera Iyer',
      before: null,
      after: { customers: 1, fileName: file.fileName },
    });
    // No Code, name, address, e-mail, GSTIN or number in the entry, in any column.
    expect(JSON.stringify(entry)).not.toContain(canary);
    expect(JSON.stringify(entry)).not.toContain('EXPUMP');
  });

  it('uses a new ID for every download', async () => {
    const ids = ['00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f2'];
    const fakeAudit = createFakeAuditWorld();
    const service = createCustomerDownloadService({
      customers: { readActiveForDownload: () => Promise.resolve([]) },
      builder: inProcessBuilder(),
      audit: createAuditService({ audit: fakeAudit.audit }),
      transactions: fakeAudit.transactions,
      clock: { now: () => NOW },
      newId: () => ids.shift() ?? 'none',
    });
    await service.download(ADMIN);
    await service.download(ADMIN);
    expect(fakeAudit.audit.committed.map((row) => row.objectId)).toEqual(['00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f2']);
  });

  it('reads, builds and writes the entry in the one transaction, and the file is given back only after it commits', async () => {
    const order: string[] = [];
    const fakeAudit = createFakeAuditWorld();
    const builder = inProcessBuilder();
    const admit = builder.admit.bind(builder);
    builder.admit = (count) => {
      const place = admit(count);
      return {
        ...place,
        buildCustomerList: async (model) => {
          order.push('build');
          return place.buildCustomerList(model);
        },
      };
    };
    const service = createCustomerDownloadService({
      customers: {
        readActiveForDownload: (tx) => {
          order.push(tx === undefined ? 'read outside a transaction' : 'read');
          return Promise.resolve([customer('EXPUMP', 'Example Pumps Pvt Ltd')]);
        },
      },
      builder,
      audit: createAuditService({ audit: fakeAudit.audit }),
      transactions: {
        run: async (work, options) => {
          order.push('transaction opens');
          const result = await fakeAudit.transactions.run(work, options);
          order.push('transaction commits');
          return result;
        },
      },
      clock: { now: () => NOW },
      newId: () => '00000000-0000-4000-8000-0000000000f1',
    });
    await service.download(ADMIN);
    order.push('file given back');
    expect(order).toEqual(['transaction opens', 'read', 'build', 'transaction commits', 'file given back']);
  });

  it('hands the transaction it opened to the read, so the entry describes the snapshot the file was built from', async () => {
    const { service, reads } = world();
    await service.download(ADMIN);
    expect(reads).toHaveBeenCalledTimes(1);
    expect(reads.mock.calls[0]?.[0]).toEqual({ kind: 'database-transaction' });
  });

  it('when the entry cannot be written the answer is 503 EXPORT_BUSY with a Retry-After and no file leaves', async () => {
    const { service } = world({ failAudit: true });
    const outcome = await service.download(ADMIN).then(
      (file) => ({ file }),
      (error: unknown) => ({ error }),
    );
    expect(outcome).not.toHaveProperty('file');
    expect(outcome).toMatchObject({ error: { code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 } });
  });

  it('when the transaction fails at its commit, after the read, the build and the entry, the answer is 503 EXPORT_BUSY with a Retry-After, no file leaves and no entry is kept (AC-3, SQR-585-05)', async () => {
    const { service, fakeAudit } = world({ failCommit: true });
    const outcome = await service.download(ADMIN).then(
      (file) => ({ file }),
      (error: unknown) => ({ error }),
    );
    expect(outcome).not.toHaveProperty('file');
    expect(outcome).toMatchObject({ error: { code: 'EXPORT_BUSY', httpStatus: 503, retryAfterSeconds: 10 } });
    expect(fakeAudit.audit.committed).toHaveLength(0);
  });

  it('when the build fails no entry is written: there was no download', async () => {
    const { service, fakeAudit } = world({ failBuild: true });
    await expect(service.download(ADMIN)).rejects.toThrow('a thread ended');
    expect(fakeAudit.audit.committed).toHaveLength(0);
  });

  it('is registered as a wired event with a words line that names the number and the file and nothing else', () => {
    const event = AUDIT_EVENTS['customer.list.downloaded'];
    expect(event.status).toBe('wired');
    expect(event.objectType).toBe('customer-list');
    expect(event.category).toBe('customer_download');
    expect(event.describe(null, { customers: 7, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }, 'customer-list')).toEqual({ before: '—', after: 'Downloaded 7 active customers as Customer-Master-2026-12-12-1430.xlsx' });
    expect(event.describe(null, { customers: 1, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }, 'customer-list').after).toBe('Downloaded 1 active customer as Customer-Master-2026-12-12-1430.xlsx');
    expect(event.describe(null, { customers: 0, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }, 'customer-list').after).toBe('Downloaded 0 active customers as Customer-Master-2026-12-12-1430.xlsx');
    // A count of 1,000 or more has its thousands comma (ux-spec 0.11.18 part 2 (a), (e)).
    expect(event.describe(null, { customers: 1240, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }, 'customer-list').after).toBe('Downloaded 1,240 active customers as Customer-Master-2026-12-12-1430.xlsx');
    expect(event.describe(null, { customers: 999, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }, 'customer-list').after).toBe('Downloaded 999 active customers as Customer-Master-2026-12-12-1430.xlsx');
  });

  it('refuses an entry whose file name is anything but the dated name, so no customer value can be put into it', () => {
    const after = AUDIT_EVENTS['customer.list.downloaded'].after;
    expect(after.safeParse({ customers: 2, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }).success).toBe(true);
    for (const fileName of ['Example-Pumps.xlsx', 'Customer-Master-EXPUMP.xlsx', 'Customer-Master-2026-12-12-1430.xlsx ', '../Customer-Master-2026-12-12-1430.xlsx', '']) {
      expect(after.safeParse({ customers: 2, fileName }).success, fileName).toBe(false);
    }
    expect(after.safeParse({ customers: 2, fileName: 'Customer-Master-2026-12-12-1430.xlsx', code: 'EXPUMP' }).success).toBe(false);
    expect(after.safeParse({ customers: -1, fileName: 'Customer-Master-2026-12-12-1430.xlsx' }).success).toBe(false);
  });
});
