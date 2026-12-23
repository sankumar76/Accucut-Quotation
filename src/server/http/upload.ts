import { PayloadTooLargeError } from '../../lib/errors';
import { PICTURE_TOO_LARGE_CODE, UPLOAD_TOO_LARGE_MESSAGE } from '../../lib/images/picture-rules';

/**
 * Reading one uploaded file with a **hard cap on the bytes read** (STORY-05.07 "Careful"; NFR-005; coding standards section 7 "stream large payloads"). `request.formData()` buffers
 * the whole body before anyone can look at it, so a huge upload would use up the process's memory first. So the body is read here, as a stream, and **reading stops the moment
 * more than `maxBytes` have arrived**: the rest is never taken from the connection (the stream is cancelled) and nothing is parsed. The `Content-Length` header is only a shortcut that
 * refuses an honest oversized upload before it starts; it is **never trusted**: a header that is missing, smaller than the truth or a lie changes nothing, because the stream is
 * counted anyway.
 *
 * Only what fits the cap is handed to the platform's multipart parser, from memory, so the parser's own buffering is bounded by the same number. The form must hold exactly one entry,
 * a file under the name `file`; anything else (a second field, a text under that name, a body that is not multipart) is "malformed". What the file is, and whether it is a picture, is
 * not decided here: that is `lib/images`, which reads its bytes.
 */

/** The name of the form field that carries the file. */
export const UPLOAD_FIELD = 'file';

/** The file as it was sent: its name as the browser gave it (not yet safe to show) and its bytes. */
export interface UploadedFile {
  readonly name: string;
  readonly bytes: Uint8Array<ArrayBuffer>;
}

/** The body is not one multipart upload of one file: not multipart, no boundary, cut short, another field, or no file. The wrapper answers 400. */
export class MalformedUploadError extends Error {
  constructor() {
    super('The upload is not one file in a multipart form.');
    this.name = 'MalformedUploadError';
  }
}

const MULTIPART_TYPE = /^multipart\/form-data\s*;/i;
const DIGITS_ONLY = /^\d{1,15}$/;

const pictureTooLarge = (): PayloadTooLargeError => new PayloadTooLargeError(UPLOAD_TOO_LARGE_MESSAGE, { code: PICTURE_TOO_LARGE_CODE });

/**
 * Makes the 413 of a body over the cap. The picture upload's words are the default; another upload (the customer import, STORY-14.02) gives its own, because its message must name its own limit and say what to do.
 */
export type TooLarge = () => PayloadTooLargeError;

/** Joins the chunks that were read into one array of exactly `total` bytes. */
function joined(chunks: ReadonlyArray<Uint8Array>, total: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return bytes;
}

/**
 * Reads a body as a stream and stops, with a 413, as soon as more than `maxBytes` bytes have arrived. The stream is cancelled, so the remainder is not read. A request with no body
 * is read as empty.
 */
export async function readBodyWithin(body: ReadableStream<Uint8Array> | null, maxBytes: number, tooLarge: TooLarge = pictureTooLarge): Promise<Uint8Array<ArrayBuffer>> {
  if (body === null) return new Uint8Array(0);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      // The rest is not wanted: cancelling tells the sender's end to stop, and nothing more is held.
      await reader.cancel().catch(() => undefined);
      throw tooLarge();
    }
    chunks.push(value);
  }
  return joined(chunks, total);
}

/** The declared length, when there is one: a header that is not a plain number is malformed, one over the cap is refused before a byte is read. */
function checkDeclaredLength(request: Request, maxBytes: number, tooLarge: TooLarge): void {
  const declared = request.headers.get('content-length');
  if (declared === null) return;
  if (!DIGITS_ONLY.test(declared.trim())) throw new MalformedUploadError();
  if (Number(declared) > maxBytes) throw tooLarge();
}

/** The one file of a multipart form, or `MalformedUploadError`. */
async function fileOf(bytes: Uint8Array<ArrayBuffer>, contentType: string): Promise<UploadedFile> {
  let entries: Array<[string, FormDataEntryValue]>;
  try {
    entries = [...(await new Response(bytes, { headers: { 'content-type': contentType } }).formData()).entries()];
  } catch {
    throw new MalformedUploadError();
  }
  const [only] = entries;
  if (entries.length !== 1 || only === undefined || only[0] !== UPLOAD_FIELD || typeof only[1] === 'string') throw new MalformedUploadError();
  return { name: only[1].name, bytes: new Uint8Array(await only[1].arrayBuffer()) };
}

/**
 * The one file of a multipart request, read within `maxBodyBytes` (the whole body, the framing included). Throws `PayloadTooLargeError` (413) over the cap and
 * `MalformedUploadError` for a body that is not one file.
 */
export async function readUpload(request: Request, maxBodyBytes: number, tooLarge: TooLarge = pictureTooLarge): Promise<UploadedFile> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!MULTIPART_TYPE.test(contentType)) throw new MalformedUploadError();
  checkDeclaredLength(request, maxBodyBytes, tooLarge);
  return fileOf(await readBodyWithin(request.body, maxBodyBytes, tooLarge), contentType);
}

// ---- The leading part (STORY-14.03 AC-2; sizing r7 3.6.1; ADR-023 decision 3) ------------------------------------------------------------------------------------------------------------------------

/**
 * The customer import's confirm puts the Admin's password in the **first part** of its multipart body and reads it **before anything else of the body is examined** (DL-739): the step-up check comes first, so a
 * wrong password costs the portal no parsing and says nothing about the file or the token. `readLeadingTextPart` reads the stream only until the end of that first part, within `maxBytes`; what arrived in the same
 * chunk after it is held, unexamined. The rest of the body is taken from the connection only after the password was accepted (`readWhole`), under the same cap counted **from the first byte**, and then the platform's
 * own parser must agree with this reader (`confirmFormOf`): two parsers reading one body differently would be the gap (R-C4-11).
 *
 * Anything that is not exactly one well-formed first part is `MalformedUploadError` (400 `MALFORMED_UPLOAD`) with its fixed message and **no attempt is counted**: a body that does not begin with the delimiter (no
 * preamble), a part with a filename or another header, a part not named as asked, a part that does not end within `maxBytes`, or a value that is not valid UTF-8. The stream is cancelled on every refusal.
 */

const BOUNDARY_PARAMETER = /;\s*boundary=(?:"([^"]*)"|([^;\s]*))/i;
/** RFC 2046: a boundary is 1 to 70 characters of `bchars`, and does not end in a space. */
const BOUNDARY_VALUE = /^[0-9A-Za-z'()+_,\-./:=? ]{0,69}[0-9A-Za-z'()+_,\-./:=?]$/;
const CRLF = '\r\n';
const encoder = new TextEncoder();
const FIRST_PART_HEADERS_END = encoder.encode(`${CRLF}${CRLF}`);

/** The boundary of a `multipart/form-data` content type, or `null` when it is not one, has none, or has one the format does not allow. */
export function boundaryOf(contentType: string): string | null {
  if (!MULTIPART_TYPE.test(contentType)) return null;
  const match = BOUNDARY_PARAMETER.exec(contentType);
  const boundary = match?.[1] ?? match?.[2] ?? '';
  return BOUNDARY_VALUE.test(boundary) ? boundary : null;
}

/** The first part of a body, read alone: its text, and the means to read the rest of the body or to give it up. */
export interface LeadingTextPart {
  readonly value: string;
  /** The whole body: the bytes held so far, then the rest of the stream, **counted from the first byte** within `maxBytes` (413 over it, the stream cancelled). */
  readWhole(maxBytes: number, tooLarge?: TooLarge): Promise<Uint8Array<ArrayBuffer>>;
  /** Stops reading: the rest of the body is never taken from the connection. Harmless to call twice, or after the body was read. */
  cancel(): Promise<void>;
}

/** The index where `needle` first occurs in `haystack` at or after `from`, or -1. */
function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, from = 0): number {
  const last = haystack.byteLength - needle.byteLength;
  for (let at = from; at <= last; at += 1) {
    let same = true;
    for (let offset = 0; offset < needle.byteLength; offset += 1) {
      if (haystack[at + offset] !== needle[offset]) {
        same = false;
        break;
      }
    }
    if (same) return at;
  }
  return -1;
}

const startsWith = (bytes: Uint8Array, prefix: Uint8Array): boolean => bytes.byteLength >= prefix.byteLength && prefix.every((byte, at) => bytes[at] === byte);

/**
 * Judges what has been read so far: `null` while the first part is not complete yet, its text when it is, and `MalformedUploadError` as soon as the bytes cannot be a well-formed first part. Called after each chunk,
 * so a refusal comes at the earliest byte that proves it.
 */
function firstPartOf(held: Uint8Array, boundary: string, name: string): { readonly value: string; readonly end: number } | null {
  const opening = encoder.encode(`--${boundary}${CRLF}`);
  // The body must start with the delimiter: no preamble. A prefix of it that is still arriving is not yet an error.
  const prefix = held.subarray(0, Math.min(held.byteLength, opening.byteLength));
  if (!startsWith(opening, prefix)) throw new MalformedUploadError();
  if (held.byteLength < opening.byteLength) return null;

  const headersEnd = indexOfBytes(held, FIRST_PART_HEADERS_END, opening.byteLength - CRLF.length);
  if (headersEnd < 0) return null;
  // Exactly one header, exactly `Content-Disposition: form-data; name="<name>"`: a filename, another header or another spelling is refused.
  const header = new TextDecoder('utf-8').decode(held.subarray(opening.byteLength, headersEnd));
  if (header.toLowerCase() !== `content-disposition: form-data; name="${name}"`) throw new MalformedUploadError();

  const valueStart = headersEnd + FIRST_PART_HEADERS_END.byteLength;
  const closing = encoder.encode(`${CRLF}--${boundary}`);
  const valueEnd = indexOfBytes(held, closing, valueStart);
  if (valueEnd < 0) return null;
  // After the delimiter comes a new line (another part follows) or the closing dashes; anything else is not a multipart body.
  const after = valueEnd + closing.byteLength;
  if (held.byteLength < after + 2) return null;
  const next = String.fromCharCode(held[after] ?? 0, held[after + 1] ?? 0);
  if (next !== CRLF && next !== '--') throw new MalformedUploadError();
  try {
    return { value: new TextDecoder('utf-8', { fatal: true }).decode(held.subarray(valueStart, valueEnd)), end: after + 2 };
  } catch {
    throw new MalformedUploadError();
  }
}

/**
 * Reads the first part of `body` as the text `options.name`, within `options.maxBytes`. See the section comment. `body` is the request's stream; `null` (no body) is malformed.
 */
export async function readLeadingTextPart(
  body: ReadableStream<Uint8Array> | null,
  boundary: string,
  options: { readonly name: string; readonly maxBytes: number },
): Promise<LeadingTextPart> {
  if (body === null) throw new MalformedUploadError();
  const reader = body.getReader();
  let finished = false;
  const cancel = async (): Promise<void> => {
    if (finished) return;
    finished = true;
    await reader.cancel().catch(() => undefined);
  };

  let held: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  let value: string | null = null;
  try {
    while (value === null) {
      const { done, value: chunk } = await reader.read();
      if (done) {
        finished = true;
        throw new MalformedUploadError();
      }
      held = joined([held, chunk], held.byteLength + chunk.byteLength);
      const first = firstPartOf(held, boundary, options.name);
      // The first part must be complete **within the window**; the chunk that crossed it is the most that was taken beyond it.
      if ((first === null ? held.byteLength : first.end) > options.maxBytes) throw new MalformedUploadError();
      value = first?.value ?? null;
    }
  } catch (error) {
    await cancel();
    throw error;
  }

  return {
    value,
    async readWhole(maxBytes, tooLarge = pictureTooLarge) {
      if (finished) throw new MalformedUploadError();
      const chunks: Uint8Array[] = [held];
      let total = held.byteLength;
      if (total > maxBytes) {
        await cancel();
        throw tooLarge();
      }
      for (;;) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        total += chunk.byteLength;
        if (total > maxBytes) {
          await cancel();
          throw tooLarge();
        }
        chunks.push(chunk);
      }
      finished = true;
      return joined(chunks, total);
    },
    cancel,
  };
}

/** What the platform's parser found in a confirm body: the `acknowledged` text and the file. */
export interface ConfirmForm {
  readonly acknowledged: string;
  readonly file: UploadedFile;
}

/**
 * The whole confirm body through the **platform's own multipart parser**, which must agree with `readLeadingTextPart` (R-C4-11): exactly three entries, in this order, `password` a string equal to the one that was
 * verified, `acknowledged` a string, `file` a file. Anything else is `MalformedUploadError` and nothing is written. The password is compared and not kept.
 */
export async function confirmFormOf(bytes: Uint8Array<ArrayBuffer>, contentType: string, verifiedPassword: string): Promise<ConfirmForm> {
  let entries: Array<[string, FormDataEntryValue]>;
  try {
    entries = [...(await new Response(bytes, { headers: { 'content-type': contentType } }).formData()).entries()];
  } catch {
    throw new MalformedUploadError();
  }
  const [password, acknowledged, file] = entries;
  if (entries.length !== 3 || password === undefined || acknowledged === undefined || file === undefined) throw new MalformedUploadError();
  if (password[0] !== 'password' || password[1] !== verifiedPassword) throw new MalformedUploadError();
  if (acknowledged[0] !== 'acknowledged' || typeof acknowledged[1] !== 'string') throw new MalformedUploadError();
  if (file[0] !== UPLOAD_FIELD || typeof file[1] === 'string') throw new MalformedUploadError();
  return { acknowledged: acknowledged[1], file: { name: file[1].name, bytes: new Uint8Array(await file[1].arrayBuffer()) } };
}

/** The declared length of a request against the cap (413 over it, 400 for a header that is not a number), exported for the routes that read their own body. */
export const checkDeclaredBodyLength = checkDeclaredLength;
