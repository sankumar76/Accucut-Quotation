import type { WorkbookReading } from '../../lib/masters/customer-import-reading';

import { buildCustomerList } from './build-customer-list';
import { buildCustomerListTaskSchema, isBuildCustomerListTask } from './customer-list-model';
import { buildWorkbook } from './build-workbook';
import { exportModelSchema } from './export-model';
import { readCustomerWorkbook } from './read-customer-workbook';

/**
 * What the export thread does (ADR-012; STORY-07.01 AC-5), as a function of two plain arguments so a test calls it in process: the thread entry (`src/worker/export-thread.ts`) only hands it
 * `parentPort` and `workerData`, because code that runs inside `new Worker()` is invisible to the coverage tool (test strategy section 11) and so holds no logic.
 *
 * The model comes in as `workerData`, which is `unknown`: it is read through its schema (`exportModelSchema`), never assumed. The file goes out as one message with its bytes **transferred** (no copy of
 * a file that can be about 100 MB), and a failure goes out as a message that carries the **kind** of the failure and nothing else: an error's text can hold what a person typed (coding standards section 4).
 */

/** The messages the thread sends its parent. */
export type ThreadMessage =
  | { readonly ok: true; readonly bytes: Uint8Array<ArrayBuffer> }
  | { readonly ok: true; readonly reading: WorkbookReading }
  | { readonly ok: false; readonly errorName: string };

/**
 * A third task, **writing the customer list** (STORY-14.04, `build-customer-list.ts`), is told apart by its own `task` member (`customer-list-model.ts`) and read through its strict schema like the estimate's model.
 *
 * The second task of the thread (STORY-14.02, sizing r7 3.2): **reading** an uploaded customer workbook. It is told apart from a build by its `task` member, which an `ExportModel` does not have. The thread is given
 * the bytes and never a path, and answers with the parsed rows or the refusal of the whole file (`read-customer-workbook.ts`).
 */
export const READ_CUSTOMER_WORKBOOK_TASK = 'read-customer-workbook';

export interface ReadCustomerWorkbookTask {
  readonly task: typeof READ_CUSTOMER_WORKBOOK_TASK;
  readonly bytes: Uint8Array;
}

function isReadTask(data: unknown): data is ReadCustomerWorkbookTask {
  return typeof data === 'object' && data !== null && 'task' in data && data.task === READ_CUSTOMER_WORKBOOK_TASK && 'bytes' in data && data.bytes instanceof Uint8Array;
}

/** The part of `MessagePort` the thread uses. */
export interface ThreadPort {
  postMessage(message: ThreadMessage, transfer?: ArrayBuffer[]): void;
}

const INVALID_MODEL = 'InvalidModel';

export async function runExportThread(port: ThreadPort, data: unknown): Promise<void> {
  if (isReadTask(data)) {
    try {
      port.postMessage({ ok: true, reading: await readCustomerWorkbook(data.bytes) });
    } catch (error) {
      port.postMessage({ ok: false, errorName: error instanceof Error ? error.name : 'NonError' });
    }
    return;
  }
  if (isBuildCustomerListTask(data)) {
    const task = buildCustomerListTaskSchema.safeParse(data);
    if (!task.success) {
      port.postMessage({ ok: false, errorName: INVALID_MODEL });
      return;
    }
    try {
      const bytes = await buildCustomerList(task.data);
      port.postMessage({ ok: true, bytes }, [bytes.buffer]);
    } catch (error) {
      port.postMessage({ ok: false, errorName: error instanceof Error ? error.name : 'NonError' });
    }
    return;
  }
  const model = exportModelSchema.safeParse(data);
  if (!model.success) {
    port.postMessage({ ok: false, errorName: INVALID_MODEL });
    return;
  }
  try {
    const bytes = await buildWorkbook(model.data);
    port.postMessage({ ok: true, bytes }, [bytes.buffer]);
  } catch (error) {
    port.postMessage({ ok: false, errorName: error instanceof Error ? error.name : 'NonError' });
  }
}
