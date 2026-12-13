import { describe, expect, it } from 'vitest';

import { CUSTOMER_AUDIT_DETAILS } from '@/lib/masters/customer-details';
import { AUDIT_EVENTS, CUSTOMER_DETAIL_WORDS, type AuditEventName } from '@/server/services/audit-events';
import { createAuditService } from '@/server/services/audit-service';

import { createFakeAuditWorld } from '../support/fake-audit';

/**
 * CR-04 story 14.01 (AQP-582, AQP-589; AC-7; sizing r7 3.7): what a customer's audit entry keeps. `details` names the fields that changed, exactly nine of them, one word each on SCR-16; the state keeps the Code and the
 * Name and no other value; `via: 'import'` is optional; an entry written before CR-04 (key `contact`) still reads. Every value is invented.
 */

const WORDS = (name: AuditEventName, before: unknown, after: unknown, objectType = 'customer') => AUDIT_EVENTS[name].describeStored(before, after, objectType);
const ACTOR = { actorId: '00000000-0000-4000-8000-abcdef000001', actorLabel: 'Invented Admin', requestId: 'req-0a0b0c0d' } as const;
const OBJECT = { id: '00000000-0000-4000-8000-000800000c02', label: 'Example Pumps Pvt Ltd' } as const;

const STATE = { name: 'Example Pumps Pvt Ltd', shortName: 'EXPUMP', details: ['address', 'phones'], rates: [] };

const attempt = async (event: 'master.created' | 'master.edited', before: unknown, after: unknown) => {
  const world = createFakeAuditWorld();
  const service = createAuditService({ audit: world.audit });
  const error = await world.transactions
    .run((tx) => service.record(tx, { ...ACTOR, event, object: OBJECT, objectType: 'customer', before, after } as Parameters<typeof service.record>[1]))
    .then(
      () => null,
      (thrown: unknown) => thrown,
    );
  return { error, kept: world.audit.committed };
};

describe('AC-7: the nine names of `details` and the nine words of SCR-16', () => {
  it('matches the nine pairs of the table of the architecture note, one to one (name is not one of them)', () => {
    expect(CUSTOMER_DETAIL_WORDS).toEqual({
      shortName: 'Code',
      customerType: 'Customer type',
      address: 'Address',
      state: 'State',
      pincode: 'Pincode',
      country: 'Country',
      email: 'E-mail',
      gstin: 'GSTIN',
      phones: 'Phone numbers',
    });
    expect(Object.keys(CUSTOMER_DETAIL_WORDS)).toEqual([...CUSTOMER_AUDIT_DETAILS]);
    expect(CUSTOMER_AUDIT_DETAILS).toHaveLength(9);
  });

  it('reads a hand edit as "<Name> (<Code>) to <Name> (<Code>). Fields changed: Address, Phone numbers" and shows no other value', () => {
    // SQR-10: the names of the fields are on the after side only, as SCR-16 reads "<Name> (<Code>) → <Name> (<Code>). Fields changed: Address, Phone numbers".
    expect(WORDS('master.edited', STATE, STATE)).toEqual({
      before: 'Example Pumps Pvt Ltd (EXPUMP)',
      after: 'Example Pumps Pvt Ltd (EXPUMP). Fields changed: Address, Phone numbers',
    });
    const renamed = { ...STATE, name: 'Example Pumps India', shortName: 'ExPump', details: ['shortName'] };
    expect(WORDS('master.edited', { ...STATE, details: ['shortName'] }, renamed)).toEqual({
      before: 'Example Pumps Pvt Ltd (EXPUMP)',
      after: 'Example Pumps India (ExPump). Fields changed: Code',
    });
  });

  it('reads an add with the fields it was given as "Fields given", not "Fields changed" (SQR-10)', () => {
    expect(WORDS('master.created', null, STATE)).toEqual({ before: 'Not added', after: 'Example Pumps Pvt Ltd (EXPUMP). Fields given: Address, Phone numbers' });
  });

  it('reads a restore by import as "Deleted → Restored by import. Fields the file changed: ...", and with no field "Restored by import." (SQR-10, SCR-16)', () => {
    expect(WORDS('master.restored', STATE, STATE)).toEqual({ before: 'Deleted', after: 'Restored by import. Fields the file changed: Address, Phone numbers' });
    expect(WORDS('master.restored', { ...STATE, details: [] }, { ...STATE, details: [] })).toEqual({ before: 'Deleted', after: 'Restored by import.' });
  });

  it('reads an entry with no field named as the name and the Code only', () => {
    expect(WORDS('master.edited', { ...STATE, details: [] }, { ...STATE, details: [] })).toEqual({ before: 'Example Pumps Pvt Ltd (EXPUMP)', after: 'Example Pumps Pvt Ltd (EXPUMP)' });
  });

  it('still reads an entry written before CR-04, with the key `contact`', () => {
    expect(WORDS('master.created', null, { name: 'Invented Works', shortName: 'INV', contact: ['phone', 'email'], rates: [] })).toEqual({ before: 'Not added', after: 'Invented Works (INV); Contact: Phone, E-mail' });
  });
});

describe('AC-7: the strict schema', () => {
  it('keeps a `master.created` with and without `via`, and a `master.edited` with details', async () => {
    for (const [event, before, after] of [
      ['master.created', null, STATE],
      ['master.created', null, { ...STATE, via: 'import' }],
      ['master.edited', STATE, STATE],
      ['master.edited', { ...STATE, details: [] }, { ...STATE, details: ['customerType', 'gstin'] }],
    ] as const) {
      const { error, kept } = await attempt(event, before, after);
      expect(error, JSON.stringify(after)).toBeNull();
      expect(kept).toHaveLength(1);
    }
  });

  it('refuses a value in place of a field name, an unknown name (name itself, phone), any other `via`, and an extra key, and keeps nothing', async () => {
    for (const bad of [
      { ...STATE, details: ['00000 00001'] },
      { ...STATE, details: ['name'] },
      { ...STATE, details: ['phone'] },
      { ...STATE, details: ['fax'] },
      { ...STATE, via: 'hand' },
      { ...STATE, via: true },
      { ...STATE, email: 'a@example.invalid' },
      { ...STATE, address: 'Plot 0' },
    ]) {
      const { error, kept } = await attempt('master.created', null, bad);
      expect(error, JSON.stringify(bad)).toMatchObject({ reason: 'shape', where: 'after' });
      expect(kept).toEqual([]);
    }
  });
});
