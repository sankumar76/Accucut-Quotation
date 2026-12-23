import { describe, expect, it } from 'vitest';

import { PHONES_MAX_COUNT } from '@/lib/masters/customer-details';
import {
  addPhoneBlockedMessage,
  countedPhoneRows,
  EMPTY_RECORD_VALUES,
  isCapitalsOnlyChange,
  keptPhones,
  newCustomerBody,
  phoneEntriesOf,
  phoneKey,
  PHONES_KEY,
  recordChanges,
  recordFieldOrder,
  recordProblems,
  recordValuesOf,
  serverRecordErrors,
  withoutRecordMessage,
  type PhoneEntry,
  type RecordSource,
} from '@/lib/masters/customer-record-form';

/** STORY-14.01 AC-2, AC-3, AC-4, AC-5 (CR-04): the rules the customer page and the New customer page hold before anything is sent. Invented data only. */

const SOURCE: RecordSource = {
  name: 'Sample Traders',
  shortName: 'SMPL',
  email: 'accounts@example.test',
  address: 'Plot 1, Sample Road',
  customerType: 'Dealer',
  state: 'Sample State',
  pincode: '999001',
  country: 'India',
  gstin: null,
  phones: ['+99 555 0101', '+99 555 0102'],
};

const row = (key: string, text: string, removed = false): PhoneEntry => ({ key, text, saved: true, removed });

describe('the form values of a customer', () => {
  it('start empty for a new customer and as stored for an existing one, with an empty string for what is not given', () => {
    expect(recordValuesOf(null)).toEqual(EMPTY_RECORD_VALUES);
    const values = recordValuesOf(SOURCE);
    expect(values.gstin).toBe('');
    expect(values.customerType).toBe('Dealer');
    expect(values.shortName).toBe('SMPL');
  });

  it('give each saved number a row with a key of its own, in saved order', () => {
    const entries = phoneEntriesOf(SOURCE.phones);
    expect(entries.map((entry) => entry.text)).toEqual(['+99 555 0101', '+99 555 0102']);
    expect(new Set(entries.map((entry) => entry.key)).size).toBe(2);
    expect(entries.every((entry) => entry.saved && !entry.removed)).toBe(true);
  });
});

describe('the phone rows', () => {
  it('send the rows not removed, trimmed, without empty rows or exact repeats, in order (BR-099)', () => {
    const entries = [row('a', ' +99 555 0101 '), row('b', ''), row('c', '+99 555 0101'), row('d', '+99 555 0103'), row('e', '+99 555 0104', true)];
    expect(keptPhones(entries)).toEqual(['+99 555 0101', '+99 555 0103']);
  });

  it('count the rows not removed towards the limit, and block Add at the limit with the reason in words', () => {
    const nine = Array.from({ length: PHONES_MAX_COUNT - 1 }, (_, index) => row(`k${index}`, `+99 555 01${10 + index}`));
    expect(addPhoneBlockedMessage(nine)).toBeNull();
    const ten = [...nine, row('last', '+99 555 0199')];
    expect(countedPhoneRows(ten)).toBe(PHONES_MAX_COUNT);
    expect(addPhoneBlockedMessage(ten)).toEqual(expect.stringContaining(String(PHONES_MAX_COUNT)));
    expect(addPhoneBlockedMessage([...nine, row('last', '+99 555 0199', true)])).toBeNull();
  });
});

describe('what is checked before a Save', () => {
  const entries = phoneEntriesOf(SOURCE.phones);

  it('passes a customer with only the Code and the Name given', () => {
    expect(recordProblems({ ...EMPTY_RECORD_VALUES, shortName: 'SMPL', name: 'Sample Traders' }, [])).toEqual({});
  });

  it('asks for the Code and the Name, each under its own control', () => {
    const found = recordProblems(EMPTY_RECORD_VALUES, []);
    expect(Object.keys(found).sort()).toEqual(['name', 'shortName']);
  });

  it('puts a refused e-mail under the E-mail field and a refused number under its own row, and nothing on a removed row', () => {
    const rows = [row('a', '+99 555 0101'), row('b', 'x'.repeat(100)), row('c', 'x'.repeat(100), true)];
    const found = recordProblems({ ...recordValuesOf(SOURCE), email: 'not an address' }, rows);
    expect(found['email']).toBeDefined();
    expect(found[phoneKey('b')]).toBeDefined();
    expect(found[phoneKey('c')]).toBeUndefined();
    expect(found[phoneKey('a')]).toBeUndefined();
  });

  it('puts the order of the controls as the page has them: details, the rows, then the list as a whole', () => {
    const order = recordFieldOrder(entries);
    expect(order.slice(0, 2)).toEqual(['shortName', 'name']);
    expect(order.slice(-3)).toEqual(['phone:s0', 'phone:s1', PHONES_KEY]);
    expect(entries.map((entry) => phoneKey(entry.key))).toEqual(['phone:s0', 'phone:s1']);
  });
});

describe('what a Save sends', () => {
  it('sends every detail trimmed, null for one left empty, and the kept numbers', () => {
    const body = newCustomerBody({ ...EMPTY_RECORD_VALUES, shortName: ' SMPL ', name: ' Sample Traders ', state: '  ' }, [row('a', ' +99 555 0101 ')]);
    expect(body).toMatchObject({ shortName: 'SMPL', name: 'Sample Traders', state: null, gstin: null, phones: ['+99 555 0101'] });
  });

  it('finds nothing changed on an untouched form, so the page says "nothing to save"', () => {
    expect(recordChanges(SOURCE, recordValuesOf(SOURCE), phoneEntriesOf(SOURCE.phones))).toEqual({});
  });

  it('finds only what changed: a detail, or the list when a number is removed or added', () => {
    const values = { ...recordValuesOf(SOURCE), state: 'Other State' };
    expect(recordChanges(SOURCE, values, phoneEntriesOf(SOURCE.phones))).toEqual({ state: 'Other State' });
    const removed = [row('s0', '+99 555 0101'), row('s1', '+99 555 0102', true)];
    expect(recordChanges(SOURCE, recordValuesOf(SOURCE), removed)).toEqual({ phones: ['+99 555 0101'] });
  });

  it('treats a cleared detail as a change to not given', () => {
    expect(recordChanges(SOURCE, { ...recordValuesOf(SOURCE), country: '' }, phoneEntriesOf(SOURCE.phones))).toEqual({ country: null });
  });
});

describe('the server messages', () => {
  it('go under the control they name, and a phone index goes to the row it was in what was sent', () => {
    const rows = [row('a', '+99 555 0101'), row('b', ''), row('c', '+99 555 0103')];
    const found = serverRecordErrors({ email: 'Bad e-mail', 'phones.1': 'Bad number', phones: 'Too many', unknown: 'x' }, rows);
    expect(found).toEqual({ email: 'Bad e-mail', [phoneKey('c')]: 'Bad number', [PHONES_KEY]: 'Too many' });
  });

  it('SQR-18: a repeat of an earlier row is not counted, as the list the server read does not have it either', () => {
    const rows = [row('a', '+99 555 0101'), row('b', ' +99 555 0101 '), row('c', '+99 555 0103, +99 555 0104')];
    expect(serverRecordErrors({ 'phones.1': 'Bad number' }, rows)).toEqual({ [phoneKey('c')]: 'Bad number' });
    expect(serverRecordErrors({ 'phones.0': 'Bad number' }, rows)).toEqual({ [phoneKey('a')]: 'Bad number' });
  });

  it('are cleared one at a time when the person changes that control', () => {
    expect(withoutRecordMessage({ email: 'a', name: 'b' }, 'email')).toEqual({ name: 'b' });
  });
});

describe('a change of the Code', () => {
  it('is capitals-only when only the case differs (BR-095, DL-741)', () => {
    expect(isCapitalsOnlyChange('smpl', 'SMPL')).toBe(true);
    expect(isCapitalsOnlyChange('SMPL', 'SMPL')).toBe(false);
    expect(isCapitalsOnlyChange('SMPL', 'OTHR')).toBe(false);
  });
});
