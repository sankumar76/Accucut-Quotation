import { describe, expect, it, vi } from 'vitest';

import { useCustomerRecordForm } from '@/components/features/masters/use-customer-record-form';
import { PHONE_CONTROL_MESSAGE, PHONE_ONE_PER_ROW_MESSAGE } from '@/lib/masters/customer-details';
import { phoneKey, phoneRowProblem, type RecordSource } from '@/lib/masters/customer-record-form';

import { renderHook } from '../support/hook-harness';

// The hook is run with the harness (no DOM, no test renderer): a state setter stores the value and `render()` gives the next result.
vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof import('react')>()), ...(await import('../support/hook-harness')).reactHooks }));

/** STORY-14.01 SQR-04 (ux-spec 0.50, SCR-27): a phone row holding two numbers, or a control character, is refused with a message under the row when the person leaves it, not only on Save. Invented data only. */

const SOURCE: RecordSource = {
  name: 'Sample Traders',
  shortName: 'SMPL',
  email: null,
  address: null,
  customerType: null,
  state: null,
  pincode: null,
  country: null,
  gstin: null,
  phones: ['+99 555 0101', '+99 555 0102'],
};

function opened() {
  const hook = renderHook(useCustomerRecordForm, SOURCE);
  const first = hook.render();
  const second = first.entries[1];
  if (second === undefined) throw new Error('the sample customer has two numbers');
  return { hook, second };
}

describe('the message of a phone row (SQR-04)', () => {
  it('is the separator message for two numbers in one row, the control message for a control character, and none for an empty row or a plain number', () => {
    expect(phoneRowProblem('+99 555 0152, +99 555 0153')).toBe(PHONE_ONE_PER_ROW_MESSAGE);
    expect(phoneRowProblem('+99 555 01\u000052')).toBe(PHONE_CONTROL_MESSAGE);
    expect(phoneRowProblem('   ')).toBeNull();
    expect(phoneRowProblem('+99 555 0152')).toBeNull();
  });
});

describe('leaving a phone row (SQR-04)', () => {
  it('shows the one-per-row message under the row, keeps what was typed, and clears the message at the next key', () => {
    const { hook, second } = opened();
    const typed = '+99 555 0152, +99 555 0153';
    hook.render().setPhone(second.key, typed);
    hook.render().blurPhone(second.key, 2);
    const after = hook.render();
    expect(after.messages[phoneKey(second.key)]).toBe(PHONE_ONE_PER_ROW_MESSAGE);
    expect(after.entries[1]?.text).toBe(typed);

    after.setPhone(second.key, '+99 555 0152');
    expect(hook.render().messages[phoneKey(second.key)]).toBeUndefined();
  });

  it('shows no message for a number that is fine, and none for an empty row', () => {
    const { hook, second } = opened();
    hook.render().setPhone(second.key, '+99 555 0152');
    hook.render().blurPhone(second.key, 2);
    expect(hook.render().messages[phoneKey(second.key)]).toBeUndefined();
    hook.render().setPhone(second.key, '');
    hook.render().blurPhone(second.key, 2);
    expect(hook.render().messages[phoneKey(second.key)]).toBeUndefined();
  });
});
