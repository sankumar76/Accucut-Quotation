import { describe, expect, it } from 'vitest';

import { isPrice, priceDifference } from '@/lib/estimate/approve-price';
import { validateNumberInput } from '@/lib/estimate/validation';
import { rateProblem, rateText } from '@/lib/masters/customers';
import { exchangeRateProblem, normaliseExchangeRate } from '@/lib/masters/exchange-rates';
import { normaliseDecimalText, withLeadingZero } from '@/lib/masters/master-rules';
import { materialNumberProblem, normaliseMaterialNumber, specificGravityProblem } from '@/lib/masters/materials';
import { defaultValueProblem } from '@/lib/masters/process-items';
import { updateCustomerBodySchema } from '@/server/views/schemas/customers';
import { approveBodySchema } from '@/server/views/schemas/estimates';
import { putExchangeRatesBodySchema } from '@/server/views/schemas/exchange-rates';
import { createMaterialBodySchema } from '@/server/views/schemas/materials';
import { createProcessItemBodySchema, propagationBodySchema } from '@/server/views/schemas/process-items';

/**
 * AQP-523: a number typed with no digit before the point (".5") is 0.5, everywhere a decimal is typed. One shared normaliser (`withLeadingZero`) gives the zero, and every path
 * runs it before the unchanged pattern: the estimate input form and its server check, the four masters (screen rule and server schema), the approve price (dialog and schema) and
 * the default propagation. The patterns are not loosened, so a malformed text is refused as before, and "5." (a trailing point) is refused on both sides, as it always was.
 */

const ID = '00000000-0000-4000-8000-0aaa00000001';
const MALFORMED = ['.', '..5', '1.2.3', 'abc', '-.5', '5.', '.5.', '. 5', '1e3', '.005', '.123'] as const;
const PROCESS_ITEM = { name: 'Cutting', unit: 'per kg' } as const;
const MATERIAL = { materialInDrawing: 'Plate', materialConsidered: 'Steel', specificGravity: '7.8', scrapRate: '1' } as const;

describe('withLeadingZero', () => {
  it.each([
    ['.5', '0.5'],
    ['0.5', '0.5'],
    ['5', '5'],
    ['5.', '5.'],
    ['-.5', '-.5'],
    ['', ''],
    ['abc', 'abc'],
    ['..5', '0..5'],
    ['.', '0.'],
  ])('%j becomes %j: only a leading point gets a zero, nothing else is touched', (typed, expected) => {
    expect(withLeadingZero(typed)).toBe(expected);
  });

  it('is stored canonical: ".5" is "0.50" like "0.5" and "00.50"', () => {
    expect(normaliseDecimalText('.5')).toBe('0.50');
    expect(normaliseDecimalText(' .5 ')).toBe('0.50');
    expect(normaliseDecimalText('0.5')).toBe(normaliseDecimalText('00.50'));
    expect(rateText('.25')).toBe('0.25');
    expect(normaliseExchangeRate('.5')).toBe('0.50');
    expect(normaliseMaterialNumber('.07')).toBe('0.07');
  });
});

describe('check 1: every path accepts ".5" and keeps it canonical', () => {
  it('the estimate input form: ".5" is stored as 0.50 and blank still clears', () => {
    expect(validateNumberInput('.5')).toEqual({ ok: true, value: '0.50' });
    expect(validateNumberInput(' .5 ')).toEqual({ ok: true, value: '0.50' });
    expect(validateNumberInput('')).toEqual({ ok: true, value: null });
  });

  it('the masters screens: a rate, a default value, a price or scrap rate, a specific gravity and an exchange rate', () => {
    expect(rateProblem('.5')).toBeNull();
    expect(defaultValueProblem('.5')).toBeNull();
    expect(materialNumberProblem('.5')).toBeNull();
    expect(specificGravityProblem('.5')).toBeNull();
    expect(exchangeRateProblem('.5')).toBeNull();
  });

  it('the masters servers: the schema hands on the canonical text, not the typed one', () => {
    expect(createProcessItemBodySchema.parse({ ...PROCESS_ITEM, defaultValue: ' .5 ' }).defaultValue).toBe('0.5');
    expect(updateCustomerBodySchema.parse({ rates: [{ processItemId: ID, value: '.25' }] }).rates?.[0]?.value).toBe('0.25');
    expect(putExchangeRatesBodySchema.parse({ usd: '.5', eur: '83.5' })).toEqual({ usd: '0.5', eur: '83.5' });
    const material = createMaterialBodySchema.parse({ ...MATERIAL, pricePerKg: '.5', specificGravity: '.9', scrapRate: '.1' });
    expect([material.pricePerKg, material.specificGravity, material.scrapRate]).toEqual(['0.5', '0.9', '0.1']);
  });

  it('the approve price: the dialog and the schema accept ".5" and the schema hands on "0.5"', () => {
    expect(isPrice('.5')).toBe(true);
    expect(approveBodySchema.parse({ calculationId: ID, price: '.5' }).price).toBe('0.5');
  });

  it('the default propagation: the new default is read the same way', () => {
    expect(propagationBodySchema.parse({ newDefault: '.5', choices: [] }).newDefault).toBe('0.5');
  });
});

describe('check 2 and 4: a malformed text is refused as before, and "5." is refused the same way on both sides', () => {
  it.each(MALFORMED)('%j is refused on the screen and at the server', (text) => {
    expect(validateNumberInput(text).ok).toBe(false);
    expect(isPrice(text)).toBe(false);
    for (const problem of [rateProblem, defaultValueProblem, materialNumberProblem, specificGravityProblem, exchangeRateProblem]) expect(problem(text)).not.toBeNull();
    expect(createProcessItemBodySchema.safeParse({ ...PROCESS_ITEM, defaultValue: text }).success).toBe(false);
    expect(updateCustomerBodySchema.safeParse({ rates: [{ processItemId: ID, value: text }] }).success).toBe(false);
    expect(putExchangeRatesBodySchema.safeParse({ usd: text, eur: '83.5' }).success).toBe(false);
    expect(createMaterialBodySchema.safeParse({ ...MATERIAL, pricePerKg: text }).success).toBe(false);
    expect(approveBodySchema.safeParse({ calculationId: ID, price: text }).success).toBe(false);
    expect(propagationBodySchema.safeParse({ newDefault: text, choices: [] }).success).toBe(false);
  });

  it('".0" is still a zero where a value above 0 is needed', () => {
    expect(specificGravityProblem('.0')).not.toBeNull();
  });
});

describe('check 3: rounding and precision are unchanged', () => {
  it('a price of ".5" is the price 0.50: the same difference from a total as "0.5" and "0.50"', () => {
    expect(priceDifference('0.5', '0.50')).toBeNull();
    expect(priceDifference('0.5', '12.00')).toEqual({ direction: 'lower', amount: '11.50' });
    expect(priceDifference(withLeadingZero('.55'), '0.50')).toEqual({ direction: 'higher', amount: '0.05' });
  });

  it('more than two decimals and more than twelve digits are still refused', () => {
    expect(isPrice('.555')).toBe(false);
    expect(validateNumberInput('.005').ok).toBe(false);
    expect(approveBodySchema.safeParse({ calculationId: ID, price: '.555' }).success).toBe(false);
    expect(isPrice('1234567890123.5')).toBe(false);
  });

  it('digits are kept as typed: ".07" is 0.07 and ".10" is 0.10', () => {
    expect(validateNumberInput('.07')).toEqual({ ok: true, value: '0.07' });
    expect(validateNumberInput('.10')).toEqual({ ok: true, value: '0.10' });
  });
});
