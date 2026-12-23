import { describe, expect, it } from 'vitest';

import { fileResponse } from '@/server/http/file-response';

/**
 * The one addition to the file response of STORY-14.04: a route may add headers (the number of customers in the customer list). They are set first, so no route can replace a header the response fixes (the type, the
 * length, `nosniff`, `no-store`, the disposition, the policy and the request ID).
 */

const FILE = { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', bytes: new Uint8Array([1, 2, 3]), fileName: 'Customer-Master-2026-12-12-1430.xlsx' };

describe('fileResponse with extra headers', () => {
  it('adds them to the fixed ones', () => {
    const response = fileResponse({ ...FILE, headers: { 'X-Customer-Count': '7' } }, 'req-0a0b0c0d');
    expect(response.headers.get('X-Customer-Count')).toBe('7');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('never lets one replace a fixed header, whatever its case', () => {
    const response = fileResponse({ ...FILE, headers: { 'content-type': 'text/html', 'Cache-Control': 'public', 'x-content-type-options': 'sniff', 'Content-Disposition': 'inline', 'X-Request-Id': 'forged' } }, 'req-0a0b0c0d');
    expect(response.headers.get('Content-Type')).toBe(FILE.mime);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Content-Disposition')).toMatch(/^attachment; /u);
    expect(response.headers.get('X-Request-Id')).toBe('req-0a0b0c0d');
  });

  it('adds nothing when a route gives none', () => {
    const names = [...fileResponse(FILE, 'req-0a0b0c0d').headers.keys()].sort();
    expect(names).not.toContain('x-customer-count');
  });
});
