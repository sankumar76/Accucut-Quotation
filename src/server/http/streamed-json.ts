/**
 * A JSON answer sent as a stream, in chunks of 1 MiB (STORY-14.02; sizing r7 3.2, "Preview answer"). A 2,000-row preview with old and new values can pass the web host's 4.5 MB cap on a **non-streamed**
 * response; a streamed one is exempt, so the preview is always streamed and there is one code path for both set-ups (ADR-021).
 *
 * The answer is serialised once and held as bytes: the preview is bounded by the 2,000-row limit, so this is not a stream of unbounded size, only one that is cut into pieces the host lets through.
 * `onLastByte` is called when the last piece has been handed to the reader, which is the end of the route's own work for the timing line (NFR-037, sizing 5.1).
 */

export const STREAM_CHUNK_BYTES = 1_048_576;

export function streamedJsonBody(data: unknown, onLastByte?: () => void): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let at = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = Math.min(at + STREAM_CHUNK_BYTES, bytes.byteLength);
      if (next > at) controller.enqueue(bytes.subarray(at, next));
      at = next;
      if (at >= bytes.byteLength) {
        controller.close();
        onLastByte?.();
      }
    },
  });
}
