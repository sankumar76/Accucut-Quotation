import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  ADDRESS_MAX_LENGTH,
  canonicalGstin,
  canonicalPhoneList,
  COUNTRY_MAX_LENGTH,
  CR04_CHECK_KIND,
  CUSTOMER_AUDIT_DETAILS,
  CUSTOMER_TYPE_MAX_LENGTH,
  customerDetailProblem,
  customerWarningFor,
  customerWarnings,
  EMAIL_MAX_LENGTH,
  EMAIL_SEVERAL_MESSAGE,
  GSTIN_MAX_LENGTH,
  isCr04Problem,
  PHONE_MAX_LENGTH,
  PHONES_LIMIT_MESSAGE,
  PHONES_MAX_COUNT,
  ADDRESS_CONTROL_MESSAGE,
  controlCharacterMessage,
  phoneEntryProblem,
  PHONE_CONTROL_MESSAGE,
  PHONE_ONE_PER_ROW_MESSAGE,
  phonesProblem,
  phonesRemoved,
  PINCODE_MAX_LENGTH,
  splitPhoneList,
  STATE_MAX_LENGTH,
  tooLongMessage,
} from '@/lib/masters/customer-details';
import { emailProblem, EMAIL_FORMAT_MESSAGE } from '@/lib/masters/customers';

/**
 * CR-04 story 14.01 (AQP-582, AQP-589; AC-2, AC-7; sizing r7 sections 2.3, 3.3.2 and 3.7): the pure rules of the customer's new details, which the form, the routes and the import all
 * use (BR-092). Every value is invented (`00000 00000` numbers, EXPUMP, example.invalid).
 */

describe('AC-2: the limits are the ones of the field table, and the messages are its exact words', () => {
  it('has Type 40, Address 500, State 60, Pincode 10, Country 60, E-mail 254, GSTIN 20, a phone entry 30 and 10 numbers', () => {
    expect([CUSTOMER_TYPE_MAX_LENGTH, ADDRESS_MAX_LENGTH, STATE_MAX_LENGTH, PINCODE_MAX_LENGTH, COUNTRY_MAX_LENGTH, EMAIL_MAX_LENGTH, GSTIN_MAX_LENGTH, PHONE_MAX_LENGTH, PHONES_MAX_COUNT]).toEqual([
      40, 500, 60, 10, 60, 254, 20, 30, 10,
    ]);
  });

  it('says "Use N characters or fewer." with the limit of the field, and the 10-number sentence of the card', () => {
    expect(tooLongMessage(40)).toBe('Use 40 characters or fewer.');
    expect(PHONES_LIMIT_MESSAGE).toBe('A customer can have up to 10 phone numbers.');
  });

  it.each([
    ['customerType', CUSTOMER_TYPE_MAX_LENGTH],
    ['address', ADDRESS_MAX_LENGTH],
    ['state', STATE_MAX_LENGTH],
    ['pincode', PINCODE_MAX_LENGTH],
    ['country', COUNTRY_MAX_LENGTH],
    ['gstin', GSTIN_MAX_LENGTH],
  ] as const)('accepts %s at its limit, refuses one more, and never judges the value cut (trimmed first)', (field, limit) => {
    expect(customerDetailProblem(field, 'x'.repeat(limit))).toBeNull();
    expect(customerDetailProblem(field, ` ${'x'.repeat(limit)} `)).toBeNull();
    expect(customerDetailProblem(field, 'x'.repeat(limit + 1))).toBe(tooLongMessage(limit));
    expect(customerDetailProblem(field, '')).toBeNull();
  });

  it('keeps the address limit at 500 (raised from 300, code only) and checks a phone entry at 30 after trimming', () => {
    expect(customerDetailProblem('address', 'a'.repeat(300))).toBeNull();
    expect(phoneEntryProblem('9'.repeat(30))).toBeNull();
    expect(phoneEntryProblem(` ${'9'.repeat(30)} `)).toBeNull();
    expect(phoneEntryProblem('9'.repeat(31))).toBe(tooLongMessage(30));
    expect(phoneEntryProblem('')).toBeNull();
  });

  it('refuses an eleventh phone number and allows ten, counted after the empty rows are dropped', () => {
    const ten = Array.from({ length: 10 }, (_, index) => `00000 0000${index}`);
    expect(phonesProblem(ten)).toBeNull();
    expect(phonesProblem([...ten, '00000 00010'])).toBe(PHONES_LIMIT_MESSAGE);
    expect(phonesProblem([...ten, '', '   '])).toBeNull();
  });

  it('says "Enter one e-mail address. A customer has one." when the box holds two addresses, whatever the separator, and the format sentence for one wrong address', () => {
    expect(EMAIL_SEVERAL_MESSAGE).toBe('Enter one e-mail address. A customer has one.');
    for (const several of ['a@example.invalid; b@example.invalid', 'a@example.invalid, b@example.invalid', 'a@example.invalid b@example.invalid', 'a@example.invalid\nb@example.invalid', 'a@example.invalid/b@example.invalid', 'a@example.invalid;b@example.invalid']) {
      expect(emailProblem(several), several).toBe(EMAIL_SEVERAL_MESSAGE);
    }
    expect(emailProblem('not-an-address')).toBe(EMAIL_FORMAT_MESSAGE);
    expect(emailProblem('name@@company.com')).toBe(EMAIL_FORMAT_MESSAGE);
    expect(emailProblem('a@example.invalid')).toBeNull();
    expect(emailProblem('')).toBeNull();
    expect(emailProblem(`${'a'.repeat(EMAIL_MAX_LENGTH)}@example.invalid`)).toBe(tooLongMessage(EMAIL_MAX_LENGTH));
  });
});

describe('AC-2: the warnings W01 to W04 never refuse, and say "It will be saved as typed."', () => {
  it('W01: GSTIN not in the GSTIN format (2 digits, 5 letters, 4 digits, a letter, 1 to 9 or a letter, Z, a letter or digit), judged on the capital-letter form', () => {
    expect(customerWarningFor('gstin', '00AAAAA0000A1Z0')).toBeNull();
    expect(customerWarningFor('gstin', '00aaaaa0000a1z0')).toBeNull();
    expect(customerWarningFor('gstin', ' 00AAAAA0000A1Z0 ')).toBeNull();
    expect(customerWarningFor('gstin', '')).toBeNull();
    for (const bad of ['00AAAAA0000A1Z', '00AAAAA0000A0Z0', '00AAAAA0000A1X0', '0AAAAAA0000A1Z0', '00AAAAA0000A1Z0X']) {
      expect(customerWarningFor('gstin', bad), bad).toEqual({ code: 'W01', message: 'This is not 15 characters in the GSTIN format. It will be saved as typed.' });
    }
  });

  it('W02: Pincode that is filled and is not exactly 6 digits', () => {
    expect(customerWarningFor('pincode', '000000')).toBeNull();
    expect(customerWarningFor('pincode', ' 000000 ')).toBeNull();
    expect(customerWarningFor('pincode', '')).toBeNull();
    for (const bad of ['00000', '0000000', '00000A', '000 000']) {
      expect(customerWarningFor('pincode', bad), bad).toEqual({ code: 'W02', message: 'This is not 6 digits. It will be saved as typed.' });
    }
  });

  it('W03: Country that is made only of digits', () => {
    expect(customerWarningFor('country', 'Exland')).toBeNull();
    expect(customerWarningFor('country', 'Exland 2')).toBeNull();
    expect(customerWarningFor('country', '')).toBeNull();
    expect(customerWarningFor('country', '000000')).toEqual({ code: 'W03', message: 'This is only digits. Check that it is a country and not a pincode. It will be saved as typed.' });
  });

  it('W04: a phone entry with more than 15 digits or a letter, with the sentence of each case', () => {
    expect(customerWarningFor('phone', '+99 555 0111')).toBeNull();
    expect(customerWarningFor('phone', '000000000000000')).toBeNull();
    expect(customerWarningFor('phone', '')).toBeNull();
    expect(customerWarningFor('phone', '0000000000000000')).toEqual({ code: 'W04', message: 'This has more than 15 digits, so it may be two numbers run together. It will be saved as typed.' });
    expect(customerWarningFor('phone', '00000 00000 00000 0')).toEqual({ code: 'W04', message: 'This has more than 15 digits, so it may be two numbers run together. It will be saved as typed.' });
    expect(customerWarningFor('phone', '00000 00000 ext')).toEqual({ code: 'W04', message: 'This contains a letter. It will be saved as typed.' });
  });

  it('lists the warnings of a whole record as { field, code }, one per phone entry that has one, for the answer of the routes', () => {
    expect(
      customerWarnings({ gstin: '00AAAAA0000A1Z', pincode: '00000', country: '000000', phones: ['00000 00001', '0000000000000000', 'call'] }),
    ).toEqual([
      { field: 'gstin', code: 'W01' },
      { field: 'pincode', code: 'W02' },
      { field: 'country', code: 'W03' },
      { field: 'phones', code: 'W04' },
      { field: 'phones', code: 'W04' },
    ]);
    expect(customerWarnings({ gstin: null, pincode: null, country: null, phones: [] })).toEqual([]);
  });
});

describe('the table of the checks: problem or warning is one line each (CR04_CHECK_KIND)', () => {
  it('holds P01 to P11 as problems (P07 is retired and not re-used) and W01 to W04 as warnings', () => {
    expect(Object.keys(CR04_CHECK_KIND).sort()).toEqual(['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P08', 'P09', 'P10', 'P11', 'W01', 'W02', 'W03', 'W04']);
    for (const code of ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P08', 'P09', 'P10', 'P11'] as const) expect(CR04_CHECK_KIND[code], code).toBe('problem');
    for (const code of ['W01', 'W02', 'W03', 'W04'] as const) expect(CR04_CHECK_KIND[code], code).toBe('warning');
    expect(isCr04Problem('P08')).toBe(true);
    expect(isCr04Problem('W04')).toBe(false);
  });
});

describe('SQR-04: one phone row is one number; a separator is refused as typed, never split or cut', () => {
  it('says the approved sentence', () => {
    expect(PHONE_ONE_PER_ROW_MESSAGE).toBe('Enter one phone number per row. Use Add phone number for the next one.');
  });

  it.each([[','], [';'], ['/'], ['\n'], ['\r'], ['\r\n']])('refuses a row that holds the separator %j, however short the row is', (separator) => {
    expect(phoneEntryProblem(`00000 00001${separator}00000 00002`)).toBe(PHONE_ONE_PER_ROW_MESSAGE);
    expect(phoneEntryProblem(`+99 555 01${separator}02`)).toBe(PHONE_ONE_PER_ROW_MESSAGE);
  });

  it('names the separator before the length: a long row with a slash is "one per row"', () => {
    expect(phoneEntryProblem(`${'1'.repeat(20)} / ${'2'.repeat(20)}`)).toBe(PHONE_ONE_PER_ROW_MESSAGE);
  });

  it('keeps a space, a hyphen, a bracket, a dot and a leading + in one number (they are not separators)', () => {
    for (const number of ['+99 555 0110', '(00000) 00-001', '00000.00000', '00000 00001 ext 5']) expect(phoneEntryProblem(number)).toBeNull();
  });

  it('refuses a control or hidden character in a row with its own sentence, and a line break with the one-per-row one', () => {
    expect(phoneEntryProblem('+99 555 01\u000001')).toBe(PHONE_CONTROL_MESSAGE);
    expect(phoneEntryProblem('+99 555\t0101')).toBe(PHONE_CONTROL_MESSAGE);
    expect(phoneEntryProblem('+99 555\u200b0101')).toBe(PHONE_CONTROL_MESSAGE);
    expect(PHONE_CONTROL_MESSAGE).toBe('Enter the phone number without hidden characters or other control characters.');
  });

  it('round trip: for every accepted row, the form list and the one split of the joined cell are the same list', () => {
    const rows = [' +99 555 0101 ', '', '(00000) 00-001', '+99 555 0101', '00000.00000', '+99 555 0102 ext 5'];
    expect(rows.filter((row) => phoneEntryProblem(row) !== null)).toEqual([]);
    expect(splitPhoneList(canonicalPhoneList(rows).join(', '))).toEqual(canonicalPhoneList(rows));
  });
});

describe('SQR-15: one control-character rule for every detail, the address allowing line breaks', () => {
  it.each([
    ['customerType', 'customer type'],
    ['state', 'state'],
    ['pincode', 'pincode'],
    ['country', 'country'],
    ['gstin', 'GSTIN'],
  ] as const)('%s refuses a line break, a tab, NUL and a zero-width space in the approved words', (field, words) => {
    expect(controlCharacterMessage(words)).toBe(`Enter the ${words} without line breaks, hidden characters or other control characters.`);
    for (const bad of ['a\nb', 'a\tb', 'a\u0000b', 'a\u200bb', 'a\u202eb']) expect(customerDetailProblem(field, bad)).toBe(controlCharacterMessage(words));
    expect(customerDetailProblem(field, 'a b')).toBeNull();
  });

  it('lets the address hold several lines (CR, LF) and refuses any other control or hidden character', () => {
    expect(customerDetailProblem('address', 'Plot 0\nInvented Road\r\nInvented City')).toBeNull();
    for (const bad of ['a\tb', 'a\u0000b', 'a\u200bb']) expect(customerDetailProblem('address', bad)).toBe(ADDRESS_CONTROL_MESSAGE);
  });

  it('judges the length first: a value that is too long says so, as before', () => {
    expect(customerDetailProblem('state', `${'x'.repeat(60)}\n`)).toBeNull();
    expect(customerDetailProblem('state', `${'x'.repeat(61)}\u0000`)).toBe(tooLongMessage(60));
  });
});

describe('SQR-05: the trim of the SQL and of TypeScript is one set', () => {
  const SPACE_CLASS = '[\\t\\n\\v\\f\\r \\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]';
  const WHITE_SPACE = ['\t', '\n', '\v', '\f', '\r', ' ', '\u00A0', '\u1680', '\u2028', '\u2029', '\u202F', '\u205F', '\u3000', '\uFEFF', ...Array.from({ length: 11 }, (_, index) => String.fromCharCode(0x2000 + index))];

  it('String.prototype.trim removes exactly the characters the SQL class lists', () => {
    for (const character of WHITE_SPACE) expect(`${character}1${character}`.trim(), JSON.stringify(character)).toBe('1');
    // The characters next to the ranges are not white space, in TypeScript or in SQL: U+200B (zero width space), U+180E (Mongolian vowel separator) and U+0085 stay.
    for (const character of ['\u200B', '\u180E', '\u0085']) expect(`${character}1`.trim()).toBe(`${character}1`);
  });

  it('the migration and the resync script write that class, in the trim and in the CHECK', () => {
    for (const file of ['prisma/migrations/20261222120000_customer_master_details/migration.sql', 'scripts/sql/cr04-phone-resync.sql']) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).toContain(`'^${SPACE_CLASS}+|${SPACE_CLASS}+$'`);
      expect(text, file).not.toContain("'^\\s+|\\s+$'");
    }
    expect(readFileSync('prisma/migrations/20261222120000_customer_master_details/migration.sql', 'utf8')).toContain(`"number" !~ '^${SPACE_CLASS}*$'`);
  });
});

describe('splitPhoneList: the one split of the import, the form and the download (BR-099, ASSUMPTION-82)', () => {
  it('keeps one number as one entry and trims it', () => {
    expect(splitPhoneList('00000 00001')).toEqual(['00000 00001']);
    expect(splitPhoneList('  00000 00001  ')).toEqual(['00000 00001']);
  });

  it.each([[','], [';'], ['/'], ['\n'], ['\r'], ['\r\n']])('splits two numbers at the separator %j', (separator) => {
    expect(splitPhoneList(`00000 00001${separator}00000 00002`)).toEqual(['00000 00001', '00000 00002']);
  });

  it('keeps a space, a hyphen, a bracket, a dot and a leading + inside the number', () => {
    expect(splitPhoneList('+99 555 0110')).toEqual(['+99 555 0110']);
    expect(splitPhoneList('00000.00000')).toEqual(['00000.00000']);
  });

  it('drops empty pieces, keeps the first copy of an exact repeat and keeps the order', () => {
    expect(splitPhoneList('00000 00002, ,00000 00001;;00000 00002 / 00000 00003')).toEqual(['00000 00002', '00000 00001', '00000 00003']);
    expect(splitPhoneList('00000 00001,00000 00001')).toEqual(['00000 00001']);
  });

  it('does not treat a different spelling of a number as a repeat (exact text only)', () => {
    expect(splitPhoneList('00000 00001, 0000000001')).toEqual(['00000 00001', '0000000001']);
  });

  it('gives an empty list for nothing, spaces or separators only, and never cuts a long piece or a long list', () => {
    expect(splitPhoneList('')).toEqual([]);
    expect(splitPhoneList('  ,; / \n ')).toEqual([]);
    expect(splitPhoneList('9'.repeat(40))).toEqual(['9'.repeat(40)]);
    const twelve = Array.from({ length: 12 }, (_, index) => `0000${index + 10}`).join(',');
    expect(splitPhoneList(twelve)).toHaveLength(12);
  });
});

describe('canonical forms', () => {
  it('keeps GSTIN in capital letters, trimmed, and an empty one as null', () => {
    expect(canonicalGstin(' 00aaaaa0000a1z0 ')).toBe('00AAAAA0000A1Z0');
    expect(canonicalGstin('   ')).toBeNull();
    expect(canonicalGstin(null)).toBeNull();
  });

  it('trims each phone entry, drops an empty row without a message, keeps an exact repeat once and keeps the order', () => {
    expect(canonicalPhoneList([' 00000 00002 ', '', '   ', '00000 00001', '00000 00002'])).toEqual(['00000 00002', '00000 00001']);
    expect(canonicalPhoneList([])).toEqual([]);
  });

  it('names the numbers a new list takes away from the stored one, by exact text, in the stored order', () => {
    expect(phonesRemoved(['00000 00001', '00000 00002', '00000 00003'], ['00000 00003', '00000 00001'])).toEqual(['00000 00002']);
    expect(phonesRemoved(['00000 00001'], [])).toEqual(['00000 00001']);
    expect(phonesRemoved([], ['00000 00001'])).toEqual([]);
    expect(phonesRemoved(['00000 00001'], ['00000 00001'])).toEqual([]);
  });
});

describe('AC-7: the nine names of the audit entry', () => {
  it('are exactly shortName, customerType, address, state, pincode, country, email, gstin and phones, and name is not one of them', () => {
    expect([...CUSTOMER_AUDIT_DETAILS]).toEqual(['shortName', 'customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin', 'phones']);
    expect(CUSTOMER_AUDIT_DETAILS).not.toContain('name');
  });
});
