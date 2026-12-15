import 'server-only';

import { z } from 'zod';

import { loadOriginEnv } from '../../lib/env';
import { AppError, ExportBusyError, ForbiddenError, isAppError, PASSWORD_CHANGE_REQUIRED_CODE } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { requireUser, type AuthenticatedUser } from '../auth/session';

import { isSameOriginRequest } from './origin-check';
import {
  internalProblem,
  malformedProblem,
  malformedUploadProblem,
  newRequestId,
  NO_STORE,
  originRefusedProblem,
  problemFromAppError,
  problemResponse,
  REQUEST_ID_HEADER,
  validationProblem,
} from './problem';
import { allowsRole, findRoute, isStateChanging, type HttpMethod } from './route-manifest';
import { fileResponse, STORED_FILE_SHAPE } from './file-response';
import { serializeSessionCookie, type ResponseCookie } from './set-cookie';
import { streamedJsonBody } from './streamed-json';
import { boundaryOf, checkDeclaredBodyLength, confirmFormOf, MalformedUploadError, readLeadingTextPart, readUpload, type TooLarge, type UploadedFile } from './upload';

/**
 * The only way to declare an API handler (STORY-01.02 AC-1; architecture sections 4.1, 6 and 8). Every handler in
 * `src/app/api/v1/**` is `export const GET = withRoute({ ... })`, and an architecture test fails a route file that is
 * not. In this order, and nothing earlier can be skipped:
 *
 *   1. a state-changing request must come from the portal's own origin (CSRF);
 *   2. the session: `requireUser()` reads `users` on every request, so a deactivated person is refused at once (401); a person who
 *      still has to set a new password (FR-004) is refused with 403 `PASSWORD_CHANGE_REQUIRED` on every route whose row is not
 *      `mustChangeAllowed` (STORY-01.05 AC-5);
 *   3. the role, taken from the route's row in the manifest, before anything is looked up or parsed (CR-33): a role the
 *      row does not list gets 403 with a fixed body, whatever ID was asked for;
 *   4. the input: query, path parameters and body are parsed with the zod schemas given (400 malformed, 422 invalid). A route that takes one uploaded file (`upload`,
 *      STORY-05.07) reads it here, within a hard cap on the bytes read (413), after the role and before the handler;
 *   5. the handler;
 *   6. the answer is parsed with its own strict schema, so a field the schema does not name never leaves (NFR-002). A route that serves a stored file (`download`) answers with
 *      the file and the fixed headers of `file-response.ts` instead of JSON; its schema holds the file's type and bytes.
 *
 * Every answer, success or problem, carries `Cache-Control: private, no-store` and a request ID; every failure is the
 * `application/problem+json` of `problem.ts`, with nothing technical in it. Server Actions are not used (ADR-010).
 *
 * A public route (sign-in, health) does not go through this yet: next-auth's route has its own CSRF token, and the
 * health route arrives with its story, which adds the public form of this wrapper.
 */

export interface HandlerContext<Query, Body, Params> {
  readonly user: AuthenticatedUser;
  readonly query: Query;
  readonly body: Body;
  readonly params: Params;
  readonly requestId: string;
  readonly request: Request;
  /** Puts a session cookie on the answer (STORY-01.05 AC-3: the fresh session after a password change). Sent with the success answer only. */
  readonly setSessionCookie: (cookie: ResponseCookie) => void;
  /** The one file of a route declared with `upload` or `passwordFirstUpload`, read within its cap; undefined for every other route. */
  readonly upload: UploadedFile | undefined;
  /** The text of the `acknowledged` part of a route declared with `passwordFirstUpload`; undefined for every other route. */
  readonly acknowledged: string | undefined;
}

/** The first part of a body is a password, at most this many bytes with its framing (a password is at most 1,024 characters, up to four bytes each, plus the boundary line and the header). */
const PASSWORD_PART_WINDOW_BYTES = 4_096 + 512;

export interface RouteOptions<Output extends z.ZodType, Query extends z.ZodType, Body extends z.ZodType, Params extends z.ZodType> {
  /** The route's path as written in the manifest, for example `/api/v1/me`. */
  readonly route: string;
  readonly method: HttpMethod;
  /** Query string, one value per name. */
  readonly query?: Query;
  /** JSON body. Parsed only when the schema is given. */
  readonly body?: Body;
  /**
   * The body is a choice the caller may leave out (STORY-05.12: Calculate's `{acknowledge}`): an empty body is read as `undefined` and the schema decides whether that is allowed. Without it an empty body
   * is 400, as before. Only with `body`.
   */
  readonly optionalBody?: true;
  /**
   * A body that does not fit its schema is 400 `MALFORMED_REQUEST` and not the 422 of a form (STORY-05.12 AC-5): the body is a stated choice, not a value a person can correct field by field, and
   * the answer names no field and echoes nothing. Only with `body`.
   */
  readonly badBodyIs400?: true;
  /** Path parameters of a dynamic route. */
  readonly params?: Params;
  /** One uploaded file in a multipart body (STORY-05.07), read within `maxBodyBytes` in all, framing included. Not with `body`. */
  readonly upload?: {
    readonly maxBodyBytes: number;
    /** The 413 of a body over the cap, with the route's own words (the customer import names its limit and says to split the file). Default: the picture upload's. */
    readonly tooLarge?: TooLarge;
    /** A body that is not one upload is 400 `MALFORMED_UPLOAD` (the customer import, ADR-023 decision 8) and not the 400 `MALFORMED_REQUEST` of the picture upload. */
    readonly malformedIsUpload?: true;
  };
  /**
   * A multipart body of three parts in a fixed order, `password`, `acknowledged`, `file` (the customer import's confirm; STORY-14.03 AC-2, DL-739, ADR-023 decision 3). **The password is read from the first part and checked
   * before any other byte of the body is taken from the connection**: a wrong password is answered (422 or 429) and the stream is cancelled. A body that does not begin with that part is 400 `MALFORMED_UPLOAD` and no attempt
   * is counted. Only after the password does the rest of the body come in, within `maxBodyBytes` counted from the first byte, and the platform's own parser must agree with the first reading. The handler gets the file as
   * `upload` and the second part as `acknowledged`. Not with `body` or `upload`.
   */
  readonly passwordFirstUpload?: {
    readonly maxBodyBytes: number;
    readonly tooLarge: TooLarge;
    /** Checks the password of the signed-in person (the shared step-up check): resolves when it is right, throws `StepUpFailed` or `StepUpLocked` when it is not. */
    readonly verifyPassword: (who: { readonly user: AuthenticatedUser; readonly requestId: string }, password: string) => Promise<void>;
  };
  /** The answer is a stored file, not JSON: the handler returns `{ mime, bytes }`, `output` holds its schema, and the answer carries the fixed headers of `file-response.ts`. */
  readonly download?: true;
  /** The answer. Use `z.strictObject` so an unknown key is an error. */
  readonly output: Output;
  /**
   * The answer is JSON **sent as a stream** in chunks of 1 MiB (the customer import's preview: a 2,000-row answer can pass the web host's cap on a non-streamed response). The answer is still parsed with its
   * strict schema first. `onLastByte` is called when the last chunk has been handed over, with the time the handler started and the time the last byte was given (`performance.now()`), for the timing line of NFR-037.
   * It is given the parsed answer so a line can say how many rows it held; it must never log the answer itself.
   */
  readonly stream?: { readonly onLastByte?: (event: { readonly answer: z.output<Output>; readonly startedAt: number; readonly finishedAt: number }) => void };
  /** Default 200. With 204 the answer has no body: the output schema is `z.undefined()` and the handler returns nothing. */
  readonly status?: number;
  handler(context: HandlerContext<z.output<Query>, z.output<Body>, z.output<Params>>): z.input<Output> | Promise<z.input<Output>>;
}

/** What Next.js passes a route handler as its second argument. */
export interface NextRouteContext {
  readonly params: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}

/**
 * What `withRoute` returns: the handler Next.js calls, and the one schema its answer is parsed with. The schema is exposed
 * so the tests can hold every route an Engineer may call to "exactly one strict response schema" by reading the handler
 * itself, with no list to keep in step (STORY-01.03 AC-2, AC-6).
 */
export interface RouteHandler {
  (request: Request, context?: NextRouteContext): Promise<Response>;
  readonly responseSchema: z.ZodType;
}

const NO_INPUT = z.undefined();
const DEFAULT_STATUS = 200;
const NO_CONTENT_STATUS = 204;
const UNAUTHORIZED_STATUS = 401;

class InputRefused extends Error {
  constructor(readonly response: Response) {
    super('The input was refused.');
    this.name = 'InputRefused';
  }
}

class ResponseSchemaError extends Error {
  constructor(readonly route: string, readonly paths: ReadonlyArray<string>) {
    super(`The response of ${route} did not match its schema.`);
    this.name = 'ResponseSchemaError';
  }
}

/**
 * What the log may say about a failure: its class name, its application code when it has one and, for a response that
 * did not fit its schema, the names of the fields that did not. Never the message, stack or cause (STD-01).
 */
function describeFailure(error: unknown): { readonly errorName: string; readonly errorCode: string | undefined; readonly schemaPaths?: ReadonlyArray<string> } {
  const base = { errorName: error instanceof Error ? error.name : 'NonError', errorCode: isAppError(error) ? error.code : undefined };
  return error instanceof ResponseSchemaError ? { ...base, schemaPaths: error.paths } : base;
}

/**
 * Who the request is, for the log line of a failure (STORY-10.09a AC-1, NFR-024). `run` sets `userId` the moment `requireUser()` answers, and `handle` reads it in its `catch`: the
 * user is a local of `run`, which the `catch` cannot see. It is the user's ID and nothing else (never a name or an e-mail address, NFR-028), and it stays absent for a request that
 * never got a user (signed out, session ended, a refused origin).
 */
interface RequestWho {
  userId?: string;
}

/** The field of a failure log line that names the user, present only when the person was signed in. */
function whoFields(who: RequestWho): { readonly userId?: string } {
  return who.userId === undefined ? {} : { userId: who.userId };
}

/** The headers of an answer: `no-store`, the request ID and any cookies the handler set. */
function answerHeaders(requestId: string, cookies: ReadonlyArray<string>): Headers {
  const headers = new Headers({ 'Cache-Control': NO_STORE, [REQUEST_ID_HEADER]: requestId });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return headers;
}

function jsonResponse(body: unknown, status: number, requestId: string, cookies: ReadonlyArray<string>): Response {
  return Response.json(body, { status, headers: answerHeaders(requestId, cookies) });
}

function noContentResponse(requestId: string, cookies: ReadonlyArray<string>): Response {
  return new Response(null, { status: NO_CONTENT_STATUS, headers: answerHeaders(requestId, cookies) });
}

function queryOf(request: Request): Record<string, string> {
  return Object.fromEntries(new URL(request.url).searchParams);
}

async function bodyOf(request: Request, requestId: string, optional: boolean): Promise<unknown> {
  try {
    // A body that is a choice (`optionalBody`) may be absent: an empty body is read as nothing, and the schema says whether nothing is allowed.
    if (optional) {
      const text = await request.text();
      return text.trim() === '' ? undefined : JSON.parse(text);
    }
    return await request.json();
  } catch {
    throw new InputRefused(problemResponse(malformedProblem(requestId)));
  }
}

/** The one file of an upload, or the 400 of a body that is not one (a body over the cap is the 413 of `readUpload`). */
async function uploadOf(request: Request, upload: NonNullable<RouteOptions<z.ZodType, z.ZodType, z.ZodType, z.ZodType>['upload']>, requestId: string): Promise<UploadedFile> {
  try {
    return await readUpload(request, upload.maxBodyBytes, upload.tooLarge);
  } catch (error) {
    if (error instanceof MalformedUploadError) throw new InputRefused(problemResponse(upload.malformedIsUpload === true ? malformedUploadProblem(requestId) : malformedProblem(requestId)));
    throw error;
  }
}

/** The body of a `passwordFirstUpload` route: the password first, then (only if it was right) the rest. */
async function passwordFirstOf(
  request: Request,
  options: NonNullable<RouteOptions<z.ZodType, z.ZodType, z.ZodType, z.ZodType>['passwordFirstUpload']>,
  user: AuthenticatedUser,
  requestId: string,
): Promise<{ readonly file: UploadedFile; readonly acknowledged: string }> {
  const malformed = (): InputRefused => new InputRefused(problemResponse(malformedUploadProblem(requestId)));
  const contentType = request.headers.get('content-type') ?? '';
  const boundary = boundaryOf(contentType);
  if (boundary === null) throw malformed();
  try {
    checkDeclaredBodyLength(request, options.maxBodyBytes, options.tooLarge);
    const leading = await readLeadingTextPart(request.body, boundary, { name: 'password', maxBytes: PASSWORD_PART_WINDOW_BYTES });
    try {
      await options.verifyPassword({ user, requestId }, leading.value);
    } catch (error) {
      await leading.cancel();
      throw error;
    }
    const bytes = await leading.readWhole(options.maxBodyBytes, options.tooLarge);
    const form = await confirmFormOf(bytes, contentType, leading.value);
    return { file: form.file, acknowledged: form.acknowledged };
  } catch (error) {
    if (error instanceof MalformedUploadError) throw malformed();
    throw error;
  }
}

function parseInput(schema: z.ZodType, value: unknown, requestId: string, refusal: 'validation' | 'malformed' = 'validation'): unknown {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new InputRefused(problemResponse(refusal === 'malformed' ? malformedProblem(requestId) : validationProblem(parsed.error, requestId)));
  return parsed.data;
}

export function withRoute<
  Output extends z.ZodType,
  Query extends z.ZodType = z.ZodUndefined,
  Body extends z.ZodType = z.ZodUndefined,
  Params extends z.ZodType = z.ZodUndefined,
>(options: RouteOptions<Output, Query, Body, Params>): RouteHandler;
export function withRoute(options: RouteOptions<z.ZodType, z.ZodType, z.ZodType, z.ZodType>): RouteHandler {
  const row = findRoute(options.route, options.method);
  // A handler with no row, or on a public row, is a mistake in the code, found when the module loads and by the tests.
  if (row === undefined) throw new Error(`withRoute: ${options.method} ${options.route} is not in the route manifest.`);
  if (row.roles === 'public') throw new Error(`withRoute: ${options.route} is public; this wrapper is for routes that need a session.`);
  const allowed = row;

  async function run(request: Request, context: NextRouteContext | undefined, requestId: string, who: RequestWho): Promise<Response> {
    if ((isStateChanging(request.method) || isStateChanging(options.method)) && !isSameOriginRequest(request.headers, loadOriginEnv().APP_ORIGIN)) {
      return problemResponse(originRefusedProblem(requestId));
    }
    const user = await requireUser();
    who.userId = user.id;
    if (user.mustChangePassword && allowed.mustChangeAllowed !== true) {
      throw new ForbiddenError('Set a new password to continue.', { code: PASSWORD_CHANGE_REQUIRED_CODE });
    }
    if (!allowsRole(allowed, user.role)) throw new ForbiddenError();

    const query = parseInput(options.query ?? NO_INPUT, options.query === undefined ? undefined : queryOf(request), requestId);
    const params = parseInput(options.params ?? NO_INPUT, options.params === undefined ? undefined : await context?.params, requestId);
    const body = parseInput(
      options.body ?? NO_INPUT,
      options.body === undefined ? undefined : await bodyOf(request, requestId, options.optionalBody === true),
      requestId,
      options.badBodyIs400 === true ? 'malformed' : 'validation',
    );

    const first = options.passwordFirstUpload === undefined ? undefined : await passwordFirstOf(request, options.passwordFirstUpload, user, requestId);
    const upload = first?.file ?? (options.upload === undefined ? undefined : await uploadOf(request, options.upload, requestId));

    const cookies: string[] = [];
    const setSessionCookie = (cookie: ResponseCookie): void => void cookies.push(serializeSessionCookie(cookie));
    const startedAt = performance.now();
    const result = await options.handler({ user, query, body, params, requestId, request, setSessionCookie, upload, acknowledged: first?.acknowledged });
    const answer = options.output.safeParse(result);
    if (!answer.success) throw new ResponseSchemaError(options.route, answer.error.issues.map((issue) => issue.path.join('.')));
    if (options.download === true) {
      const file = STORED_FILE_SHAPE.safeParse(answer.data);
      if (!file.success) throw new ResponseSchemaError(options.route, []);
      return fileResponse(file.data, requestId);
    }
    const status = options.status ?? DEFAULT_STATUS;
    if (status === NO_CONTENT_STATUS) {
      // A 204 has no body: whatever the handler returned would be dropped, so returning anything is a mistake in the code.
      if (answer.data !== undefined) throw new ResponseSchemaError(options.route, []);
      return noContentResponse(requestId, cookies);
    }
    if (options.stream !== undefined) {
      const { onLastByte } = options.stream;
      const headers = answerHeaders(requestId, cookies);
      headers.set('Content-Type', 'application/json');
      const body = streamedJsonBody(answer.data, onLastByte === undefined ? undefined : () => onLastByte({ answer: answer.data, startedAt, finishedAt: performance.now() }));
      return new Response(body, { status, headers });
    }
    return jsonResponse(answer.data, status, requestId, cookies);
  }

  async function handle(request: Request, context?: NextRouteContext): Promise<Response> {
    const requestId = newRequestId();
    const who: RequestWho = {};
    try {
      return await run(request, context, requestId, who);
    } catch (error) {
      if (error instanceof InputRefused) return error.response;
      if (error instanceof AppError) {
        const body = problemFromAppError(error, requestId);
        if (body.status >= 500) logger.error({ requestId, route: options.route, method: options.method, ...whoFields(who), ...describeFailure(error) }, 'route failed');
        else if (body.status === UNAUTHORIZED_STATUS) logger.debug({ requestId, route: options.route, method: options.method }, 'signed-out request');
        else logger.warn({ requestId, route: options.route, method: options.method, status: body.status, code: body.code }, 'route refused');
        return problemResponse(body, error instanceof ExportBusyError ? { 'Retry-After': String(error.retryAfterSeconds) } : {});
      }
      // The log gets the kind of failure and the request ID, and the body only what went wrong in general. Neither carries the
      // message, the stack or the cause: they can hold an e-mail address, a value from a query or a rate (coding standards section 4).
      logger.error({ requestId, route: options.route, method: options.method, ...whoFields(who), ...describeFailure(error) }, 'route failed unexpectedly');
      return problemResponse(internalProblem(requestId));
    }
  }

  return Object.assign(handle, { responseSchema: options.output });
}
