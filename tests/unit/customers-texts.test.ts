import { describe, expect, it } from 'vitest';

import { customerAddedNotice, editDescription, RATES_HINT, RESET_TYPED_NOTE, resetDescription, resetNotice } from '@/components/features/masters/customer-texts';

/**
 * ux-spec v0.25, SCR-12 (AQP-142, product-owner's amended AC-2 and the Should about typed rates in the reset): the words, one assertion per row.
 * The percent rule itself (`rateProblem`) is in `customers-lib.test.ts`; the dialog's accessible description and the notices on the page are in
 * `tests/e2e/customers.spec.ts`.
 */

describe('the notice after an add says what the saved rates are (SQR-06, ux-spec 0.50)', () => {
  it.each([
    [0, 'Invented Works was added. Every rate starts at the current default. The change is in the audit log.'],
    [1, 'Invented Works was added. 1 rate differs from the defaults. The change is in the audit log.'],
    [2, 'Invented Works was added. 2 rates differ from the defaults. The change is in the audit log.'],
  ])('with %i rates that differ', (differ, text) => {
    expect(customerAddedNotice('Invented Works', differ)).toEqual({ tone: 'success', text });
  });

  it('uses the plural rule of the page header', () => {
    expect(editDescription(1)).toBe('1 rate differs from the defaults.');
    expect(editDescription(2)).toBe('2 rates differ from the defaults.');
  });
});

describe('the rates hint (ux-spec v0.25, ruling 1)', () => {
  it('says percent rates are plain numbers, with a whole and a decimal example, and no full stop', () => {
    expect(RATES_HINT).toBe('Percent rates are typed as plain numbers: 12 means 12%, 12.5 means 12.5%');
  });
});

describe('the reset dialog (ux-spec v0.25, ruling 2)', () => {
  it('paragraph 1, no saved rate differs: says no saved value will be replaced', () => {
    expect(resetDescription(15, 0)).toBe('All 15 rates already equal the current Process master values, so no saved value will be replaced.');
  });

  it('paragraph 1, some differ: unchanged, with the count of values replaced', () => {
    expect(resetDescription(15, 3)).toBe('All 15 rates return to the current Process master values. The 3 values this customer has now are replaced:');
    expect(resetDescription(15, 1)).toBe('All 15 rates return to the current Process master values. The 1 value this customer has now is replaced:');
  });

  it('paragraph 2, always shown: a rate typed and not yet saved is replaced too, and the details stay as typed', () => {
    expect(RESET_TYPED_NOTE).toBe('A rate value you have typed on this page and not yet saved is replaced too. The customer details and phone numbers stay as typed. Approved estimates are not affected.');
  });
});

describe('the notice after a reset (ux-spec v0.25, ruling 2)', () => {
  it('N replaced: unchanged', () => {
    expect(resetNotice('Invented Works', 2)).toEqual({ tone: 'success', text: 'Invented Works was reset to the defaults. 2 rates were replaced.' });
    expect(resetNotice('Invented Works', 1)).toEqual({ tone: 'success', text: 'Invented Works was reset to the defaults. 1 rate was replaced.' });
  });

  it('none replaced: the title is unchanged, and the sentence says no saved value was replaced and that the rate boxes show the defaults', () => {
    expect(resetNotice('Invented Works', 0)).toEqual({
      tone: 'info',
      title: 'Invented Works is already at the defaults.',
      text: 'Every saved rate already equals its current default, so no saved value was replaced. The rate boxes show the defaults.',
    });
  });
});
