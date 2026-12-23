import { describe, expect, it } from 'vitest';

import { customerOriginFrom } from '@/lib/masters/customer-origin';

/**
 * CR-04 story 14.01 (AQP-582, AQP-594; AC-4; sizing r7 4.4): the origin line is read from the customer's latest audit entry only. Invented audit rows for each case the story names.
 */

const AT = new Date('2026-12-12T09:00:00Z');
const STATE = { name: 'Example Pumps Pvt Ltd', shortName: 'EXPUMP', details: [], rates: [] };

describe('customerOriginFrom', () => {
  it('says "added" for a master.created whose state has via import, with the entry time', () => {
    expect(customerOriginFrom({ event: 'master.created', after: { ...STATE, via: 'import' }, createdAt: AT })).toEqual({ kind: 'added', at: AT });
  });

  it('says "restored" for a master.restored', () => {
    expect(customerOriginFrom({ event: 'master.restored', after: { ...STATE, via: 'import' }, createdAt: AT })).toEqual({ kind: 'restored', at: AT });
  });

  it('shows no line for a customer added by hand (no via), and one written before CR-04 (key contact, no via)', () => {
    expect(customerOriginFrom({ event: 'master.created', after: STATE, createdAt: AT })).toBeNull();
    expect(customerOriginFrom({ event: 'master.created', after: { name: 'Invented Works', contact: ['phone'], rates: [] }, createdAt: AT })).toBeNull();
  });

  it('shows no line once a later entry is the latest: a hand edit, a reset, an import update, or a default change that moved a rate', () => {
    for (const after of [{ ...STATE, details: ['address'] }, { ...STATE, details: [] }, { ...STATE, via: 'import', details: ['state'] }]) {
      expect(customerOriginFrom({ event: 'master.edited', after, createdAt: AT })).toBeNull();
    }
    expect(customerOriginFrom({ event: 'master.deleted', after: null, createdAt: AT })).toBeNull();
  });

  it('shows no line and no error for a customer with no audit entry, and for a state that is not an object', () => {
    expect(customerOriginFrom(null)).toBeNull();
    expect(customerOriginFrom({ event: 'master.created', after: null, createdAt: AT })).toBeNull();
    expect(customerOriginFrom({ event: 'master.created', after: 'import', createdAt: AT })).toBeNull();
    expect(customerOriginFrom({ event: 'master.created', after: { ...STATE, via: 'hand' }, createdAt: AT })).toBeNull();
  });
});
