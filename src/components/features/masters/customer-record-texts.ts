import type { RecordField } from '@/lib/masters/customer-record-form';
import { CUSTOMER_SHORT_NAME_MAX_LENGTH } from '@/lib/masters/customers';
import { formatIstDate, formatIstTime } from '@/lib/time';
import type { CustomerOrigin } from '@/lib/masters/customer-origin';

import type { PageNotice } from './master-texts';

/**
 * The words of the customer page (SCR-27) and of the New customer page, exactly as ux-spec 0.11.7 gives them (CR-04 story 14.01; the mock-up is the design of record, DL-754). One file, so a word is changed
 * in one place and a test can pin it. The messages of the fields are the lib's (`customer-details.ts`, `customers.ts`), not written again here.
 */

export const NEW_CUSTOMER_TITLE = 'New customer';
export const NEW_CUSTOMER_DESCRIPTION = 'Only Short name and Customer name are required. All rates start at the current defaults.';
export const NEW_CUSTOMER_PAGE_TITLE = 'New customer';

export const EDIT_CUSTOMER = 'Edit customer';
export const EDITING_BADGE = 'Editing';
export const CUSTOMER_DETAILS_TITLE = 'Customer details';
export const PHONES_CARD_ID = 'customer-phones-title';
export const phonesTitle = (count: number): string => `Phone numbers (${count})`;
export const PHONES_EDIT_HINT = 'Up to 10 phone numbers. They are the Mobile column of your Excel list. Nothing is saved until you save the customer.';
export const DETAILS_EDIT_HINT = 'Only Short name and Customer name are required.';
export const NOT_ENTERED = 'Not entered';
export const NO_PHONES_YET = 'No phone numbers yet.';
export const LOADING_CUSTOMER = 'Loading customer';

/** The labels of the nine details, as the ux-spec table gives them. */
export const RECORD_LABELS: Readonly<Record<RecordField, string>> = {
  shortName: 'Short name',
  name: 'Customer name',
  customerType: 'Customer type',
  address: 'Address',
  state: 'State',
  pincode: 'Pincode',
  country: 'Country',
  email: 'E-mail',
  gstin: 'GSTIN',
};

export const RECORD_HINTS: Readonly<Partial<Record<RecordField, string>>> = {
  shortName: `Up to ${CUSTOMER_SHORT_NAME_MAX_LENGTH} characters, unique. It starts the Excel file name. It is the Customer Code of your Excel list.`,
  customerType: 'Any text, for example Primary.',
  address: 'Up to 500 characters. You can use more than one line.',
  email: 'One address. It is the Email column of your Excel list.',
  gstin: '15 characters. It is saved in capital letters.',
};

/** The element id of each detail and of the phone controls: unique on the page, so a label, a message and focus find their control. */
export const RECORD_FIELD_IDS: Readonly<Record<RecordField, string>> = {
  shortName: 'customer-short-name',
  name: 'customer-name',
  customerType: 'customer-type',
  address: 'customer-address',
  state: 'customer-state',
  pincode: 'customer-pincode',
  country: 'customer-country',
  email: 'customer-email',
  gstin: 'customer-gstin',
};
export const phoneInputId = (key: string): string => `customer-phone-${key}`;
export const ADD_PHONE_ID = 'customer-add-phone';
/** The sentence beside the disabled Add (and Undo) at 10 numbers: the buttons name it as their description, so a screen reader says why they do nothing (SQR-13). */
export const PHONES_LIMIT_ID = 'customer-phones-limit';

export const phoneLabel = (position: number): string => `Phone number ${position}`;
export const ADD_PHONE = 'Add phone number';
export const removePhoneLabel = (position: number): string => `Remove phone number ${position}`;
export const undoRemoveLabel = (position: number): string => `Undo removing phone number ${position}`;
export const UNDO = 'Undo';
export const NEW_BADGE = 'New';
export const removedPhoneText = (position: number, number: string): string => `Phone number ${position}, ${number}, will be removed when you save.`;

export const NOTHING_TO_SAVE: PageNotice = { tone: 'info', title: 'Nothing to save.', text: 'You have not changed any detail, phone number or rate.' };

export const SAVE_BAR_CLEAN = 'Nothing changed yet.';
/** The status of the action bar on the New customer page (SCR-27 "New customer"). */
export const SAVE_BAR_NEW = 'Not saved yet.';
/** The label of the action bar's region, on both pages (SCR-27). */
export const CUSTOMER_ACTIONS_LABEL = 'Customer actions';
export const SAVE_BAR_DIRTY = 'You have unsaved changes.';
export const ERROR_SUMMARY_TITLE = (count: number): string => `${count} ${count === 1 ? 'thing needs' : 'things need'} fixing.`;

export const KEEP_EDITING = 'Keep editing';
export const LEAVE_TITLE = 'Leave without saving?';
export const leaveBody = (name: string): string => `You have unsaved changes to ${name}. If you leave now, they are lost.`;
export const LEAVE_CONFIRM = 'Leave without saving';

export const CHANGE_SHORT_NAME = 'Change short name';
export const shortNameTitle = (from: string, to: string): string => `Change the short name from ${from} to ${to}?`;
export const shortNameBody = (from: string, to: string): string =>
  `Excel file names made after this start with ${to}. A later import whose file still says ${from} adds a new customer; it does not update this one.`;
export const shortNameCapitalsBody = (from: string, to: string): string =>
  `Only the capital letters change. It is the same short name, so an import still finds this customer. Excel file names made after this start with ${to}; earlier files keep ${from}.`;

export const ADDED_BY_IMPORT = 'Added by an import on';
export const RESTORED_BY_IMPORT = 'Brought back by an import on';
export const importStamp = (at: Date): string => `${formatIstDate(at)} at ${formatIstTime(at).replace(/ IST$/, '')}`;
export function originTitle(origin: CustomerOrigin): string {
  return `${origin.kind === 'added' ? ADDED_BY_IMPORT : RESTORED_BY_IMPORT} ${importStamp(origin.at)}.`;
}
export const ORIGIN_ADDED_BODY =
  'Every rate is at the current default, so estimates for this customer use the default rates until you set its own below. An import never sets rates.';
export const ORIGIN_RESTORED_BODY =
  'This customer had been deleted. Its details now come from the file. Its rates are as they were before it was deleted. The change is in the audit log.';
export const ALL_DEFAULT_RATES_SENTENCE = ORIGIN_ADDED_BODY;

export const FAILED_LOAD_TITLE = 'We could not load this customer';
export const TRY_AGAIN = 'Try again';
