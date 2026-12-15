import { PayloadTooLargeError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import {
  CUSTOMER_IMPORT_MAX_FILE_BYTES,
  customerImportPreviewSchema,
  IMPORT_FILE_TOO_LARGE_CODE,
  IMPORT_FILE_TOO_LARGE_MESSAGE,
} from '@/lib/masters/customer-import-preview';
import { reasonCodeCounts } from '@/lib/masters/customer-import-plan';
import { getCustomerImportService } from '@/server/composition';
import { MalformedUploadError } from '@/server/http/upload';
import { withRoute } from '@/server/http/with-route';

/** Reading a file takes under a second and the preview is a read, so a minute is a wide margin on both set-ups (sizing r7 3.2). Next.js reads these two names from the route module. */
export const runtime = 'nodejs';
export const maxDuration = 60;

const ROUTE = '/api/v1/customers/import/preview';

/**
 * `POST /api/v1/customers/import/preview` (STORY-14.02 AC-1, AC-2, AC-9, AC-10; sizing r7 3.1, 3.2, 3.5): the customer import's first step. **Admin only, refused before a byte of the body is read** (the role check of
 * `withRoute` runs before the upload is read; a Lead or an Engineer gets 403, a signed-out caller 401). The one multipart part `file` is read within 1 MB **while it is being read** (413 with a message that gives the
 * limit and says to split the file); a body that is not one upload is 400 `MALFORMED_UPLOAD` (ADR-023 decision 8: its own code, so the screen can show "Upload not readable").
 *
 * It reads and checks the file and **writes nothing and keeps nothing**: the answer is the preview and a signed token, streamed, `no-store`, and never logged. The one log line is the timing of NFR-037
 * (the route, the number of rows and the milliseconds from the handler's start to the last byte; the time spent waiting for the upload is not in it because the body is read before the handler starts), and one
 * summary line (the route, the request ID, the actor, the counts and the reason codes with their counts). Neither holds a value, a Code, a name or a file name (NFR-041).
 */
export const POST = withRoute({
  route: ROUTE,
  method: 'POST',
  upload: {
    maxBodyBytes: CUSTOMER_IMPORT_MAX_FILE_BYTES,
    tooLarge: () => new PayloadTooLargeError(IMPORT_FILE_TOO_LARGE_MESSAGE, { code: IMPORT_FILE_TOO_LARGE_CODE }),
    malformedIsUpload: true,
  },
  output: customerImportPreviewSchema,
  stream: {
    onLastByte: ({ answer, startedAt, finishedAt }) => {
      logger.info({ route: ROUTE, rows: answer.totals.rowsRead, ms: Math.round(finishedAt - startedAt) }, 'customer import preview timing');
    },
  },
  handler: async ({ user, upload, requestId }) => {
    // `withRoute` reads the upload for a route that declares one; reaching here without it is a mistake in the code.
    if (upload === undefined) throw new MalformedUploadError();
    const preview = await getCustomerImportService().preview({ actorId: user.id }, upload.bytes);
    logger.info({ route: ROUTE, requestId, actorId: user.id, totals: preview.totals, reasonCodes: reasonCodeCounts(preview.rows) }, 'customer import preview summary');
    return preview;
  },
});
