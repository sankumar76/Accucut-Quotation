import { describe, expect, it } from 'vitest';

import { PayloadTooLargeError } from '@/lib/errors';
import { PASSWORD_INPUT_CEILING } from '@/lib/users/validation';
import { boundaryOf, confirmFormOf, MalformedUploadError, readLeadingTextPart } from '@/server/http/upload';

/**
 * STORY-14.03 AC-2 (AQP-612, sizing r7 3.6.1, ADR-023 decision 3): the leading `password` part of the confirm's body is read **alone, within 8 KiB**, before anything else of the body is examined. These tests
 * feed crafted bodies, a chunk at a time and byte by byte, and prove what the reader accepts (exactly one well-formed first part) and what it refuses (a preamble, a filename, another name, a part that does not
 * end within 8 KiB, bytes that are not UTF-8): each is `MalformedUploadError` and the stream is cancelled. Every value here is invented.
 */

const BOUNDARY = 'invented-boundary-0123';
const TYPE = `multipart/form-data; boundary=${BOUNDARY}`;
const CRLF = '\r\n';
const encoder = new TextEncoder();
const MAX = 8_192;
const OPTIONS = { name: 'password', maxBytes: MAX } as const;

const bytesOf = (text: string): Uint8Array => encoder.encode(text);

/** A body as a browser writes a form of text parts and one file part, in the order given. */
function bodyOf(parts: ReadonlyArray<{ readonly name: string; readonly value: string; readonly filename?: string }>, boundary = BOUNDARY): Uint8Array {
  const text = parts
    .map((part) => `--${boundary}${CRLF}Content-Disposition: form-data; name="${part.name}"${part.filename === undefined ? '' : `; filename="${part.filename}"`}${CRLF}${CRLF}${part.value}${CRLF}`)
    .join('');
  return bytesOf(`${text}--${boundary}--${CRLF}`);
}

const confirmBody = (password = 'invented-password-1'): Uint8Array =>
  bodyOf([
    { name: 'password', value: password },
    { name: 'acknowledged', value: '{"clearedFields":0,"removedNumbers":0}' },
    { name: 'file', value: 'PK-invented-bytes', filename: 'example-customers.xlsx' },
  ]);

/** A stream of the body cut into pieces of `size` bytes, counting what was pulled and whether it was cancelled. */
function streamOf(body: Uint8Array, size = body.byteLength) {
  let at = 0;
  let pulled = 0;
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (at >= body.byteLength) return controller.close();
        const chunk = body.slice(at, at + size);
        at += chunk.byteLength;
        pulled += chunk.byteLength;
        controller.enqueue(chunk);
      },
      cancel() {
        cancelled = true;
      },
    },
    { highWaterMark: 0 },
  );
  return { stream, pulled: () => pulled, cancelled: () => cancelled };
}

describe('the boundary of the content type', () => {
  it('reads a plain and a quoted boundary', () => {
    expect(boundaryOf(`multipart/form-data; boundary=${BOUNDARY}`)).toBe(BOUNDARY);
    expect(boundaryOf(`multipart/form-data; boundary="${BOUNDARY}"`)).toBe(BOUNDARY);
    expect(boundaryOf(`Multipart/Form-Data;boundary=${BOUNDARY}; charset=utf-8`)).toBe(BOUNDARY);
  });

  it('refuses a content type that is not multipart form data, has no boundary, or has a boundary the format does not allow (AC-2)', () => {
    expect(boundaryOf('application/json')).toBeNull();
    expect(boundaryOf('multipart/form-data')).toBeNull();
    expect(boundaryOf('multipart/form-data; boundary=')).toBeNull();
    expect(boundaryOf(`multipart/form-data; boundary=${'a'.repeat(71)}`)).toBeNull();
    expect(boundaryOf('multipart/form-data; boundary="has a space "')).toBeNull();
  });
});

describe('the leading text part (AC-2)', () => {
  it('reads the password of a confirm body, whole and in pieces of any size down to one byte', async () => {
    for (const size of [1, 2, 7, 64, 100_000]) {
      const lead = await readLeadingTextPart(streamOf(confirmBody(), size).stream, BOUNDARY, OPTIONS);
      expect(lead.value).toBe('invented-password-1');
    }
  });

  it('reads a password with a space, a quotation mark and a non-ASCII letter exactly as it was sent', async () => {
    const password = 'inv ented "pass" éè ₹ 1';
    const lead = await readLeadingTextPart(streamOf(confirmBody(password)).stream, BOUNDARY, OPTIONS);
    expect(lead.value).toBe(password);
  });

  it('reads an empty password (the step-up says it is wrong; the reader does not judge it)', async () => {
    const lead = await readLeadingTextPart(streamOf(confirmBody('')).stream, BOUNDARY, OPTIONS);
    expect(lead.value).toBe('');
  });

  it('reads a password of the ceiling length, which is far inside 8 KiB even in UTF-8', async () => {
    const password = '₹'.repeat(PASSWORD_INPUT_CEILING);
    const lead = await readLeadingTextPart(streamOf(confirmBody(password)).stream, BOUNDARY, OPTIONS);
    expect(lead.value).toBe(password);
  });

  it('holds the bytes read so far and hands them back first when the rest is read, so the body is counted from its first byte', async () => {
    const body = confirmBody();
    const lead = await readLeadingTextPart(streamOf(body, 50).stream, BOUNDARY, OPTIONS);
    const whole = await lead.readWhole(1_000_000);
    expect([...whole]).toEqual([...body]);
  });

  it('refuses a body that does not start with the delimiter: a preamble, even one line (AC-2)', async () => {
    const body = bytesOf(`preamble${CRLF}`);
    const joined = new Uint8Array([...body, ...confirmBody()]);
    const { stream, cancelled } = streamOf(joined);
    await expect(readLeadingTextPart(stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    expect(cancelled()).toBe(true);
  });

  it('refuses a first part that has a filename (AC-2)', async () => {
    const body = bodyOf([{ name: 'password', value: 'x', filename: 'password.txt' }]);
    const { stream, cancelled } = streamOf(body);
    await expect(readLeadingTextPart(stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    expect(cancelled()).toBe(true);
  });

  it('refuses a first part that is not named password, and a file part first (AC-2)', async () => {
    await expect(readLeadingTextPart(streamOf(bodyOf([{ name: 'acknowledged', value: '{}' }])).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    await expect(readLeadingTextPart(streamOf(bodyOf([{ name: 'file', value: 'x', filename: 'a.xlsx' }, { name: 'password', value: 'p' }])).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(
      MalformedUploadError,
    );
  });

  it('refuses a first part with another header, a header spelled differently, or no header at all', async () => {
    const cases = [
      `--${BOUNDARY}${CRLF}Content-Disposition: form-data; name="password"${CRLF}Content-Type: text/plain${CRLF}${CRLF}x${CRLF}--${BOUNDARY}--${CRLF}`,
      `--${BOUNDARY}${CRLF}Content-Disposition: attachment; name="password"${CRLF}${CRLF}x${CRLF}--${BOUNDARY}--${CRLF}`,
      `--${BOUNDARY}${CRLF}${CRLF}x${CRLF}--${BOUNDARY}--${CRLF}`,
      `--${BOUNDARY}${CRLF}Content-Disposition: form-data; name=password${CRLF}${CRLF}x${CRLF}--${BOUNDARY}--${CRLF}`,
    ];
    for (const text of cases) await expect(readLeadingTextPart(streamOf(bytesOf(text)).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
  });

  it('refuses a first part that does not end within 8 KiB, and stops reading there (AC-2)', async () => {
    const body = bodyOf([{ name: 'password', value: 'a'.repeat(MAX + 100) }, { name: 'file', value: 'x', filename: 'a.xlsx' }]);
    const { stream, cancelled, pulled } = streamOf(body, 1_024);
    await expect(readLeadingTextPart(stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    expect(cancelled()).toBe(true);
    // At most the 8 KiB window and the chunk that crossed it were taken from the connection.
    expect(pulled()).toBeLessThanOrEqual(MAX + 1_024);
  });

  it('refuses a value that is not valid UTF-8 (a fatal decoder), where a lenient one would turn it into a replacement character (AC-2)', async () => {
    const head = bytesOf(`--${BOUNDARY}${CRLF}Content-Disposition: form-data; name="password"${CRLF}${CRLF}`);
    const tail = bytesOf(`${CRLF}--${BOUNDARY}--${CRLF}`);
    const body = new Uint8Array([...head, 0xff, 0xfe, 0x41, ...tail]);
    const { stream, cancelled } = streamOf(body);
    await expect(readLeadingTextPart(stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    expect(cancelled()).toBe(true);
  });

  it('refuses an empty body and a body that ends before the first part does', async () => {
    await expect(readLeadingTextPart(null, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    await expect(readLeadingTextPart(streamOf(new Uint8Array(0)).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
    await expect(readLeadingTextPart(streamOf(bytesOf(`--${BOUNDARY}${CRLF}Content-Disposition: form-data; name="password"${CRLF}${CRLF}cut`)).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(
      MalformedUploadError,
    );
  });

  it('refuses a first part whose end delimiter is followed by anything but a new line or the closing dashes', async () => {
    const text = `--${BOUNDARY}${CRLF}Content-Disposition: form-data; name="password"${CRLF}${CRLF}x${CRLF}--${BOUNDARY}junk`;
    await expect(readLeadingTextPart(streamOf(bytesOf(text)).stream, BOUNDARY, OPTIONS)).rejects.toBeInstanceOf(MalformedUploadError);
  });

  it('does not take the rest of the stream from the connection once the first part is read: only what arrived in that chunk is held (AC-2)', async () => {
    const big = new Uint8Array(500_000);
    const body = new Uint8Array([...confirmBody(), ...big]);
    const { stream, pulled, cancelled } = streamOf(body, 1_000);
    const lead = await readLeadingTextPart(stream, BOUNDARY, OPTIONS);
    expect(pulled()).toBeLessThan(MAX);
    await lead.cancel();
    expect(cancelled()).toBe(true);
    // A second cancel is harmless.
    await expect(lead.cancel()).resolves.toBeUndefined();
  });

  it('refuses the rest of the body over the cap, counted from the first byte, with the 413 of the route (AC-2)', async () => {
    const body = confirmBody();
    const lead = await readLeadingTextPart(streamOf(body, 40).stream, BOUNDARY, OPTIONS);
    await expect(lead.readWhole(body.byteLength - 1, () => new PayloadTooLargeError('invented too large'))).rejects.toBeInstanceOf(PayloadTooLargeError);
  });
});

describe('the platform parser must agree with the first-part reader (AC-2, R-C4-11)', () => {
  const agree = (bytes: Uint8Array, password = 'invented-password-1') => confirmFormOf(new Uint8Array(bytes), TYPE, password);

  it('gives the acknowledged text and the file of exactly three entries in order', async () => {
    const form = await agree(confirmBody());
    expect(form.acknowledged).toBe('{"clearedFields":0,"removedNumbers":0}');
    expect(form.file.name).toBe('example-customers.xlsx');
    expect(new TextDecoder().decode(form.file.bytes)).toBe('PK-invented-bytes');
  });

  it('refuses a body whose password is not the one that was verified', async () => {
    await expect(agree(confirmBody('another-invented-password'))).rejects.toBeInstanceOf(MalformedUploadError);
  });

  it('refuses two, four or reordered entries, a second password, an acknowledged that is a file, and a file that is text', async () => {
    const ack = { name: 'acknowledged', value: '{}' };
    const pw = { name: 'password', value: 'invented-password-1' };
    const file = { name: 'file', value: 'x', filename: 'a.xlsx' };
    const bad = [
      [pw, file],
      [pw, ack, file, { name: 'extra', value: 'x' }],
      [pw, file, ack],
      [pw, ack, file, pw],
      [pw, { name: 'acknowledged', value: 'x', filename: 'a.json' }, file],
      [pw, ack, { name: 'file', value: 'x' }],
      [pw, ack],
    ];
    for (const parts of bad) await expect(agree(bodyOf(parts))).rejects.toBeInstanceOf(MalformedUploadError);
  });

  it('refuses a body the parser cannot read at all', async () => {
    await expect(agree(bytesOf('not a multipart body'))).rejects.toBeInstanceOf(MalformedUploadError);
  });
});
