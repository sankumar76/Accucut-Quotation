import { buildCustomerList } from '../../src/server/export/build-customer-list';
import { buildWorkbook } from '../../src/server/export/build-workbook';
import type { CustomerListModel } from '../../src/server/export/customer-list-model';
import { readCustomerWorkbook } from '../../src/server/export/read-customer-workbook';
import type { ExportModel } from '../../src/server/export/export-model';
import type { ExportBuilder, ExportPlace } from '../../src/server/export/thread-runner';

/**
 * A builder for the tests that are not about the thread (STORY-07.02): the file is built in this process by `buildWorkbook`, and every place is free. `thread.test.ts` runs the real thread and the real
 * places. A test that wants to see the places passes `spy`, which is told each time a place is taken (with the part count it was asked for) and given back.
 */
export interface InProcessBuilder extends ExportBuilder {
  /** The part counts places were asked for, oldest first. */
  readonly admitted: number[];
  /** How many places were taken and not yet released. */
  open(): number;
  /** The models that were built, oldest first. */
  readonly built: ExportModel[];
  /** The customer lists that were built (STORY-14.04), oldest first. */
  readonly builtLists: CustomerListModel[];
}

export function inProcessBuilder(build: (model: ExportModel) => Promise<Uint8Array<ArrayBuffer>> = buildWorkbook, refuse?: (partCount: number) => Error | null): InProcessBuilder {
  const admitted: number[] = [];
  const built: ExportModel[] = [];
  const builtLists: CustomerListModel[] = [];
  let open = 0;
  return {
    admitted,
    built,
    builtLists,
    open: () => open,
    admit(partCount): ExportPlace {
      const refusal = refuse?.(partCount) ?? null;
      if (refusal !== null) throw refusal;
      admitted.push(partCount);
      open += 1;
      let released = false;
      return {
        build: (model) => {
          built.push(model);
          return build(model);
        },
        buildCustomerList: (model) => {
          builtLists.push(model);
          return buildCustomerList(model);
        },
        read: (bytes) => readCustomerWorkbook(bytes),
        release() {
          if (released) return;
          released = true;
          open -= 1;
        },
      };
    },
  };
}
