import { describe, expect, it } from 'vitest';

import { APPROVED_PRICE_LABEL, approvedPriceForbidden } from '../support/approved-price-forbidden';
import { scanResponse, scanResponses, type RecordedResponse } from '../support/scanner';

/**
 * AQP-547 (DEF-181, NFR-002), probe (a): the list that the Engineer's approved-estimate scan (`tests/e2e/approve-engineer-no-price.spec.ts`) hands to the scanner finds the Approved Quote Price in
 * both forms a screen prints it in, and its name, in a page, in the payload inside a page, in a JSON answer and in a payload fetched with `RSC: 1`; it finds the calculated total; and it reports
 * nothing on a page that holds only typed numbers. A scan that cannot find a planted price would make a green run mean nothing, so these tests fail first. Every value is invented.
 */

const PRICE = '48271.37';
const GROUPED = '48,271.37';
const TOTAL = '9254.60';
const { forbidden, skippedFigures } = approvedPriceForbidden(PRICE, [TOTAL]);

function response(overrides: Partial<RecordedResponse> = {}): RecordedResponse {
  return {
    label: 'GET /estimates/{code} (page, Engineer)',
    url: 'https://portal.example.test/estimates/Q-0000-0001',
    status: 200,
    headers: { 'content-type': 'text/html' },
    body: '<html><body>Approved and locked.</body></html>',
    ...overrides,
  };
}

const foundIn = (planted: RecordedResponse): string[] => [...new Set(scanResponse(planted, forbidden).map((finding) => finding.found))];

describe('the Engineer approved-price list', () => {
  it('finds nothing in the Engineer\'s own page, which says only "Approved and locked."', () => {
    expect(scanResponses([response()], forbidden)).toEqual([]);
  });

  it('finds the price as plain digits and with its grouping, in a page', () => {
    expect(foundIn(response({ body: `<p>${PRICE}</p>` }))).toEqual([PRICE]);
    expect(foundIn(response({ body: `<p>₹ ${GROUPED}</p>` }))).toEqual([GROUPED]);
  });

  it('finds the name of the figure', () => {
    expect(foundIn(response({ body: `<dt>${APPROVED_PRICE_LABEL}</dt>` }))).toEqual([APPROVED_PRICE_LABEL]);
  });

  it('finds the price in a JSON answer', () => {
    expect(foundIn(response({ headers: { 'content-type': 'application/json' }, body: `{"nodes":[],"approvedPrice":"${PRICE}"}` }))).toEqual([PRICE]);
  });

  it('finds the price in the payload inside a page, and in a payload fetched with RSC: 1', () => {
    const flight = `0:{"quoted":{"price":"${PRICE}"}}\n`;
    const page = `<script>self.__next_f.push([1,${JSON.stringify(flight)}])</script>`;
    expect(scanResponse(response({ body: page }), forbidden).map((finding) => [finding.place, finding.found])).toContainEqual(['decoded RSC payload', PRICE]);
    expect(foundIn(response({ headers: { 'content-type': 'text/x-component' }, body: flight }))).toEqual([PRICE]);
  });

  it('finds a payload that is split across two pushes, which the raw page does not hold in one piece', () => {
    const page = `<script>self.__next_f.push([1,"{\\"price\\":\\"48271"])</script><script>self.__next_f.push([1,".37\\"}"])</script>`;
    expect(page).not.toContain(PRICE);
    expect(scanResponse(response({ body: page }), forbidden).map((finding) => [finding.place, finding.found])).toEqual([['decoded RSC payload', PRICE]]);
  });

  it('finds the calculated total, which the price was set against, as digits and with its grouping', () => {
    expect(foundIn(response({ body: `<span>${TOTAL}</span>` }))).toEqual([TOTAL]);
    expect(foundIn(response({ body: '<span>9,254.60</span>' }))).toEqual(['9,254.60']);
  });

  it('does not report numbers an Engineer typed: it holds values and a name, never a rule about digits (FR-008)', () => {
    const typed = '{"inputs":[{"fieldId":"f1","value":"1250.00"},{"fieldId":"f2","value":"12.50"},{"fieldId":"f3","value":"₹ 40"}]}';
    expect(scanResponses([response({ headers: { 'content-type': 'application/json' }, body: typed })], forbidden)).toEqual([]);
  });

  it('leaves out a figure too short to tell from a typed value, and says so', () => {
    const short = approvedPriceForbidden(PRICE, ['100.00', TOTAL]);
    expect(short.skippedFigures).toEqual(['100.00']);
    expect(short.forbidden.map((entry) => entry.text)).not.toContain('100.00');
    expect(skippedFigures).toEqual([]);
  });

  it('lists each text once', () => {
    const texts = forbidden.map((entry) => entry.text);
    expect(new Set(texts).size).toBe(texts.length);
  });
});
