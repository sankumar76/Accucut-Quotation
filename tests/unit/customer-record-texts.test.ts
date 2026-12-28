import { describe, expect, it } from 'vitest';

import {
  ERROR_SUMMARY_TITLE,
  leaveBody,
  ORIGIN_ADDED_BODY,
  originTitle,
  PHONES_EDIT_HINT,
  phonesTitle,
  RECORD_FIELD_IDS,
  RECORD_LABELS,
  removedPhoneText,
  shortNameBody,
  shortNameCapitalsBody,
  shortNameTitle,
} from '@/components/features/masters/customer-record-texts';
import { RECORD_FIELDS } from '@/lib/masters/customer-record-form';

/** CR-04 story 14.01 (SCR-27, ux-spec 0.11.7): the words of the customer page, one assertion per row of the spec. Invented data only. */

describe('the labels and ids of the nine details', () => {
  it('has one label and one unique element id for each detail', () => {
    expect(Object.keys(RECORD_LABELS).sort()).toEqual([...RECORD_FIELDS].sort());
    const ids = RECORD_FIELDS.map((field) => RECORD_FIELD_IDS[field]);
    expect(new Set(ids).size).toBe(RECORD_FIELDS.length);
  });

  it('names the fields as the spec does', () => {
    expect(RECORD_LABELS).toMatchObject({ shortName: 'Short name', name: 'Customer name', customerType: 'Customer type', gstin: 'GSTIN', pincode: 'Pincode' });
  });
});

describe('titles and sentences', () => {
  it('counts the numbers in the card title', () => {
    expect(phonesTitle(0)).toBe('Phone numbers (0)');
    expect(phonesTitle(2)).toBe('Phone numbers (2)');
  });

  it('says under the phone numbers card that nothing is saved until the customer is, as the mock-up SCR-27 does', () => {
    expect(PHONES_EDIT_HINT).toBe('Up to 10 phone numbers. They are the Mobile column of your Excel list. Nothing is saved until you save the customer.');
  });

  it('names a number that goes away when the page is saved', () => {
    expect(removedPhoneText(2, '+99 555 0101')).toBe('Phone number 2, +99 555 0101, will be removed when you save.');
  });

  it('says one thing or several things need fixing', () => {
    expect(ERROR_SUMMARY_TITLE(1)).toBe('1 thing needs fixing.');
    expect(ERROR_SUMMARY_TITLE(3)).toBe('3 things need fixing.');
  });

  it('asks before the Short name changes, and says what a capitals-only change means (BR-095, DL-741)', () => {
    expect(shortNameTitle('SMPL', 'SMPL2')).toBe('Change the short name from SMPL to SMPL2?');
    expect(shortNameBody('SMPL', 'SMPL2')).toBe(
      'Excel file names made after this start with SMPL2. A later import whose file still says SMPL adds a new customer; it does not update this one.',
    );
    expect(shortNameCapitalsBody('smpl', 'SMPL')).toContain('Only the capital letters change.');
  });

  it('names the customer in the leave dialog', () => {
    expect(leaveBody('Sample Traders')).toBe('You have unsaved changes to Sample Traders. If you leave now, they are lost.');
  });
});

describe('where the customer came from', () => {
  it('writes the import stamp in IST with no zone letters, for an add and for a restore', () => {
    const at = new Date('2026-12-12T09:00:00.000Z');
    expect(originTitle({ kind: 'added', at })).toMatch(/^Added by an import on \d{2}\/\d{2}\/\d{4} at \d{1,2}:\d{2}.*\.$/);
    expect(originTitle({ kind: 'restored', at })).toMatch(/^Brought back by an import on /);
    expect(originTitle({ kind: 'added', at })).not.toContain('IST');
  });

  it('says an import never sets rates', () => {
    expect(ORIGIN_ADDED_BODY).toContain('An import never sets rates.');
  });
});
