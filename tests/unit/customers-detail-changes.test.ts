import { describe, expect, it } from 'vitest';

import { changedAuditDetails, detailChangesFrom, type CustomerDetails } from '@/lib/masters/customers';

/**
 * CR-04 story 14.01 (AQP-582, AQP-589; AC-2, AC-5, AC-6, AC-7): `detailChangesFrom` with the five new details and the phone list, the one rule of the form, the route and the import, and the nine names the audit
 * entry keeps for a change. Every value is invented.
 */

const BEFORE: CustomerDetails = {
  name: 'Example Pumps Pvt Ltd',
  shortName: 'EXPUMP',
  phone: '00000 00001, 00000 00002',
  email: 'sales@example.invalid',
  address: 'Plot 0, Example Road',
  customerType: 'Primary',
  state: 'Examplestate',
  pincode: '000000',
  country: 'Exland',
  gstin: '00AAAAA0000A1Z0',
  phones: ['00000 00001', '00000 00002'],
};

describe('detailChangesFrom with the new details (AC-5)', () => {
  it('reports no change for the same values, with surrounding spaces, "" for a null, and GSTIN in either letter case', () => {
    expect(detailChangesFrom(BEFORE, { customerType: ' Primary ', state: 'Examplestate', pincode: '000000', country: 'Exland', gstin: '00aaaaa0000a1z0', phones: ['00000 00001', '00000 00002'] })).toEqual({});
    expect(detailChangesFrom({ ...BEFORE, state: null }, { state: '' })).toEqual({});
    expect(detailChangesFrom({ ...BEFORE, state: undefined }, { state: '   ' })).toEqual({});
  });

  it('reports each changed detail with its stored form: trimmed, null when emptied, GSTIN in capital letters', () => {
    expect(detailChangesFrom(BEFORE, { customerType: ' Secondary ', state: '', pincode: '000001', country: 'Otherland', gstin: '00bbbbb0000b1z0' })).toEqual({
      customerType: 'Secondary',
      state: null,
      pincode: '000001',
      country: 'Otherland',
      gstin: '00BBBBB0000B1Z0',
    });
    expect(detailChangesFrom(BEFORE, { gstin: '' })).toEqual({ gstin: null });
  });

  it('treats a field the caller does not give as unchanged, and a value that was not carried as empty', () => {
    expect(detailChangesFrom(BEFORE, {})).toEqual({});
    expect(detailChangesFrom({ ...BEFORE, customerType: undefined, phones: undefined }, { customerType: 'Primary', phones: ['00000 00001'] })).toEqual({ customerType: 'Primary', phones: ['00000 00001'] });
  });

  it('reports a phone list that differs by one number, by its order, or by being emptied, and the list as it will be stored', () => {
    expect(detailChangesFrom(BEFORE, { phones: ['00000 00001', '00000 00002', '00000 00003'] })).toEqual({ phones: ['00000 00001', '00000 00002', '00000 00003'] });
    expect(detailChangesFrom(BEFORE, { phones: ['00000 00002', '00000 00001'] })).toEqual({ phones: ['00000 00002', '00000 00001'] });
    expect(detailChangesFrom(BEFORE, { phones: [] })).toEqual({ phones: [] });
    expect(detailChangesFrom(BEFORE, { phones: ['00000 00001'] })).toEqual({ phones: ['00000 00001'] });
  });

  it('drops an empty row, trims and keeps an exact repeat once before it compares, so those alone are not a change', () => {
    expect(detailChangesFrom(BEFORE, { phones: [' 00000 00001 ', '', '00000 00002', '   ', '00000 00001'] })).toEqual({});
  });

  it('keeps the capitals-only change of the Code as a change (AC-6)', () => {
    expect(detailChangesFrom(BEFORE, { shortName: 'ExPump' })).toEqual({ shortName: 'ExPump' });
    expect(detailChangesFrom(BEFORE, { shortName: ' EXPUMP ' })).toEqual({});
  });

  it('still reports the name and the legacy contact fields as before', () => {
    expect(detailChangesFrom(BEFORE, { name: 'Example Pumps India', email: '', address: 'Plot 1' })).toEqual({ name: 'Example Pumps India', email: null, address: 'Plot 1' });
  });
});

describe('changedAuditDetails (AC-7)', () => {
  it('names the fields that changed, in the order of the nine, and never the name or a value', () => {
    expect(changedAuditDetails({ name: 'Example Pumps India', gstin: '00BBBBB0000B1Z0', phones: ['00000 00009'], address: 'Plot 1', shortName: 'ExPump' })).toEqual(['shortName', 'address', 'gstin', 'phones']);
    expect(changedAuditDetails({ customerType: null, state: 'x', pincode: 'x', country: 'x', email: null })).toEqual(['customerType', 'state', 'pincode', 'country', 'email']);
  });

  it('names nothing for a change of the name alone or for no change, and counts the legacy `phone` as the phone numbers', () => {
    expect(changedAuditDetails({ name: 'Example Pumps India' })).toEqual([]);
    expect(changedAuditDetails({})).toEqual([]);
    expect(changedAuditDetails({ phone: '00000 00001' })).toEqual(['phones']);
  });
});
