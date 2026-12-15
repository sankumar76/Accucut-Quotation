import { PayloadTooLargeError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { CUSTOMER_IMPORT_MAX_FILE_BYTES, IMPORT_FILE_TOO_LARGE_CODE, IMPORT_FILE_TOO_LARGE_MESSAGE } from '@/lib/masters/customer-import-preview';
import { customerImportResultSchema } from '@/lib/masters/customer-import-result';
import { CUSTOMER_IMPORT_TOKEN_HEADER } from '@/lib/masters/customer-import-token';
import { getCustomerImportConfirmer, getStepUpService } from '@/server/composition';
import { MalformedUploadError } from '@/server/http/upload';
import { withRoute } from '@/server/http/with-route';

/** Reading the file again and writing every good row in one transaction (30 s at most, sizing r7 3.6) fits a minute on both set-ups. Next.js reads these two names from the route module. */
export const runtime = 'nodejs';
export const maxDuration = 60;

const ROUTE = '/api/v1/customers/import/confirm';

/**
 * `POST /api/v1/customers/import/confirm` (STORY-14.03 AC-1 to AC-9; sizing r7 3.6, 3.6.1; ADR-023 decisions 3 to 7; DL-739): the customer import's write. **Admin only, refused before a byte of the body is read.**
 * The body is the multipart form `password`, `acknowledged`, `file`, in that order, with the preview's token in the header `Import-Preview-Token`. **The password is read from the first part and checked with the shared
 * step-up check before anything else of the body is examined** (`passwordFirstUpload` of `withRoute`): a wrong password is 422 (429 when blocked) and the rest of the body is never taken, so nothing is said about
 * the token or the file. After it, the file is read again and the good rows are written in one transaction, or nothing is (`customer-import-confirm-service.ts`).
 *
 * The answer is the result, streamed and `no-store`, and never logged. The one log line has the route, the request ID, the actor and the counts: no Code, name, value, file name, token or password (NFR-041).
 */
export const POST = withRoute({
  route: ROUTE,
  method: 'POST',
  passwordFirstUpload: {
    maxBodyBytes: CUSTOMER_IMPORT_MAX_FILE_BYTES,
    tooLarge: () => new PayloadTooLargeError(IMPORT_FILE_TOO_LARGE_MESSAGE, { code: IMPORT_FILE_TOO_LARGE_CODE }),
    verifyPassword: (who, password) => getStepUpService().verifyStepUp({ user: { id: who.user.id }, requestId: who.requestId }, password),
  },
  output: customerImportResultSchema,
  stream: {
    onLastByte: ({ answer, startedAt, finishedAt }) => {
      logger.info({ route: ROUTE, rows: answer.applied.added + answer.applied.updated + answer.applied.restored + answer.applied.noChange + answer.applied.skipped, ms: Math.round(finishedAt - startedAt) }, 'customer import confirm timing');
    },
  },
  handler: async ({ user, upload, acknowledged, request, requestId }) => {
    // `withRoute` reads the form for a route that declares `passwordFirstUpload`; reaching here without it is a mistake in the code.
    if (upload === undefined || acknowledged === undefined) throw new MalformedUploadError();
    const result = await getCustomerImportConfirmer().confirm(
      { actorId: user.id, actorLabel: user.name, requestId },
      { token: request.headers.get(CUSTOMER_IMPORT_TOKEN_HEADER), acknowledged, fileName: upload.name, bytes: upload.bytes },
    );
    logger.info({ route: ROUTE, requestId, actorId: user.id, replayed: result.replayed, applied: result.applied }, 'customer import confirm summary');
    return result;
  },
});
