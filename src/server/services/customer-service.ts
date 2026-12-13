import {
  ConflictError,
  CUSTOMER_IN_USE_CODE,
  FieldValidationError,
  MasterInUseError,
  NAME_TAKEN_CODE,
  NotFoundError,
  type FieldProblem,
} from '../../lib/errors';
import {
  canonicalGstin,
  canonicalPhoneList,
  customerDetailProblem,
  phoneEntryProblem,
  phonesProblem,
  splitPhoneList,
  type CustomerAuditDetail,
} from '../../lib/masters/customer-details';
import { customerOriginFrom, type CustomerOrigin } from '../../lib/masters/customer-origin';
import {
  canonicalCustomerName,
  canonicalShortName,
  changedAuditDetails,
  contactValue,
  CUSTOMER_FIELD_NAMES,
  CUSTOMER_NAME_TAKEN_MESSAGE,
  customerFieldProblem,
  detailChangesFrom,
  SHORT_NAME_TAKEN_MESSAGE,
  differsFromDefault,
  rateProblem,
  rateText,
  type CustomerFields,
} from '../../lib/masters/customers';
import {
  MasterConstraintError,
  type CustomerDetailRecord,
  type CustomerPageRecord,
  type CustomerOptionRecord,
  type CustomerRateRecord,
  type CustomerRateValue,
  type CustomerSummaryRecord,
  type MasterRepository,
  type NewCustomer,
} from '../repositories/master-repository';
import type { Transaction, TransactionRunner } from '../repositories/transaction';

import type { AuditContext, AuditService } from './audit-service';

/**
 * The Customer Master (STORY-02.02; FR-011, FR-012, FR-013; architecture sections 4.1, 5.1, 6 and 8): the Admin keeps the customers and each customer's
 * own value for every Process Master item. Who may call it is decided before it is reached (`withRoute`, the manifest, BR-004); this file holds the
 * rules that stay true whoever asks:
 *
 *   - **A short name is required and unique ignoring letter case over every customer, a deleted one's included** (CR-01 item 6, AQP-390): the database's index is the judge, matched by its
 *     index name, and the refusal is a 422 under `shortName` that names no other customer. It is kept as typed (trimmed), and is read through the join wherever it is shown, never copied.
 *   - **A name is required and unique ignoring letter case** (AC-1), stored in one canonical form (compatibility forms folded, surrounding spaces removed,
 *     runs of spaces made one). The database's index is the judge of uniqueness, so two requests that race for one name cannot both win. The phone, the
 *     e-mail address and the address are optional; an e-mail address, if given, must look like one.
 *   - **A new customer copies the Process Master's current defaults** (SPEC section 4.2 rule 1, AC-1): one rate row per item, in the same transaction.
 *   - **A rate is a number of 0 or more with up to 2 decimals, a percent rate included** (AC-2 as amended, SPEC D-24). A rate that is not one of the customer's
 *     (an item deleted since the page was read) is a 409; nothing is written.
 *   - **Reset to defaults** (AC-3) sets every rate that differs back to the item's current default and answers with the count; a customer that already
 *     has every default is a count of 0 and writes nothing. It is idempotent.
 *   - **A save or a reset that changes nothing writes no change and no entry** (AC-2, AC-6).
 *   - **Delete is soft and guarded** (STORY-02.07; A-13, BR-053): a customer that a Draft or Prepared estimate has is refused with a 409 that names those estimates
 *     (the first ten and the count), and nothing changes. An Approved estimate does not count: it keeps the customer's name and its own figures (NFR-026). The
 *     customer's row is locked `FOR UPDATE` and **then** the estimates are read, so a request that is choosing this very customer (it holds the row `FOR SHARE`,
 *     `estimate-repository.ts`) and the delete serialise: either the delete waits and then sees the estimate, or the choice waits and then finds no customer. Both
 *     orders hold the customer's row last and take no estimate or task row here, so there is no cycle with the estimate service's lock order (AC-5).
 *
 * Each change is one method here and **one transaction** (STORY-01.07; architecture section 6, DEF-017): the change and its audit entry are written
 * together with the same `tx`, so the entry exists exactly when the change does, and a refused change writes none. The entries are `master.created`,
 * `master.edited` and `master.deleted` with `object_type` `customer` (architecture section 8, the AQP-142 ruling: a reset is `master.edited` too). The state is
 * `{ name, shortName, details, rates }`: the short name (CR-01 item 6; it is not contact data, so its value is kept), the names of the fields given or changed (never their values) and the rates that changed, all of them on a create. Every change
 * takes the Process Master's table lock first and then the customer's row, in that order everywhere (PRF-01), so a customer's change cannot wait on the
 * add or the delete of a Process Master item (AC-4), which takes the same lock first, and a customer added while an item is added cannot miss its rate.
 */

const OBJECT_TYPE = 'customer';
const NOT_FOUND_MESSAGE = 'Customer not found.';
const RATES_CHANGED_MESSAGE = 'The rates changed while this page was open. Reload the page and try again.';
const RATES_CHANGED_CODE = 'RATES_CHANGED';

/** What a request may ask to change: the details, and the rates to set. */
export interface CustomerChanges extends CustomerFields {
  readonly rates?: ReadonlyArray<CustomerRateValue> | undefined;
}

/** A customer as its page and its routes carry it (CR-04): the record with its five new details and its phone numbers in saved order. */
export interface CustomerFullRecord extends CustomerPageRecord {
  readonly phones: ReadonlyArray<string>;
}

/**
 * What an add may carry. `phones` is the list as typed; the legacy `phone` (older callers) is read as a list through the one split. `rates` are the rates typed on the New customer page (SCR-27, DL-754), the
 * same shape and rules as an edit's: only those that differ from the default need be sent, and every rate left out starts at the current default, which the server copies.
 */
export interface NewCustomerInput extends NewCustomer {
  readonly phones?: ReadonlyArray<string> | undefined;
  readonly rates?: ReadonlyArray<CustomerRateValue> | undefined;
}

/** What an add writes besides the details: the numbers in typed order and the rates to set. */
interface NewCustomerExtras {
  readonly phones: ReadonlyArray<string>;
  readonly rates: ReadonlyArray<CustomerRateValue> | undefined;
}

/** The answer of a reset: the customer as it is now, and how many rates were replaced. */
export interface CustomerResetResult {
  readonly customer: CustomerFullRecord;
  readonly count: number;
}

export interface CustomerOperations {
  /** The listed customers for SCR-12, with how many rates differ from the default. Admin only (the route says so). */
  listCustomers(): Promise<ReadonlyArray<CustomerSummaryRecord>>;
  /** The customers as a choice, for every role: ID and name, and no contact detail or rate (AC-5). */
  listCustomerOptions(): Promise<ReadonlyArray<CustomerOptionRecord>>;
  /**
   * The rates a customer added now would start with, in the Process Master's order, each at its current default (`value` is the default): the rows of the rates card of the New customer page (SCR-27, DL-754).
   * A plain read of the Process Master; the add itself copies the defaults again, under the Process Master's lock.
   */
  listDefaultRates(): Promise<ReadonlyArray<CustomerRateRecord>>;
  /** One listed customer with its rates, for SCR-12's edit page. 404 for an unknown or deleted ID. */
  getCustomer(id: string): Promise<CustomerFullRecord>;
  /**
   * Where the customer came from, for the page's origin line (CR-04, sizing 4.4): read from its latest audit entry only, `null` for a hand add, a customer older than CR-04, a customer with no entry, or any
   * customer changed since. A plain read of one indexed row.
   */
  getCustomerOrigin(id: string): Promise<CustomerOrigin | null>;
  /** Refused with a 422 naming the field for a name that is blank, too long or taken, an e-mail address that does not look like one, or a value over its limit; nothing is stored. */
  createCustomer(context: AuditContext, input: NewCustomerInput): Promise<CustomerFullRecord>;
  /** `changes` has at least one field (the route's schema sees to that). A save that changes nothing writes no entry. 404 for an unknown or deleted ID. */
  updateCustomer(context: AuditContext, id: string, changes: CustomerChanges): Promise<CustomerFullRecord>;
  /** Every rate back to the current default; the count of the rates replaced (0 writes no entry). 404 for an unknown or deleted ID. */
  resetCustomerRates(context: AuditContext, id: string): Promise<CustomerResetResult>;
  /**
   * Soft-deletes the customer and writes one `master.deleted` entry in the same transaction. Refused with `MasterInUseError` (409, naming the estimates) while a
   * Draft or Prepared estimate has the customer; 404 for an unknown or already deleted ID. Nothing is written when it is refused.
   */
  deleteCustomer(context: AuditContext, id: string): Promise<void>;
}

export interface CustomerDependencies {
  readonly masters: MasterRepository;
  readonly transactions: TransactionRunner;
  readonly audit: AuditService;
}

/** The rates an audit entry lists, with the value each has in the state it describes. */
function ratesState(rates: ReadonlyArray<CustomerRateRecord>, valueOf: (rate: CustomerRateRecord) => string) {
  return rates.map((rate) => ({ processItemId: rate.processItemId, name: rate.name, unit: rate.unit, value: valueOf(rate) }));
}

/**
 * What an audit entry keeps of a customer (`customerState` in `audit-events.ts`): the Code and the Name (the only values), the **names** of the fields given or changed, and the rates listed. Never a phone number,
 * an e-mail address, an address or any other value (AC-7, DL-742). `via: 'import'` is the import's mark; a hand add has none.
 */
function auditState(customer: { readonly name: string; readonly shortName: string }, details: ReadonlyArray<CustomerAuditDetail>, rates: ReturnType<typeof ratesState>) {
  return { name: customer.name, shortName: customer.shortName, details: [...details], rates };
}

/** The names of the fields a customer holds a value for (a create or a delete lists them; the Code is always given and is not named). */
function givenDetails(customer: CustomerPageRecord, phones: ReadonlyArray<string>): ReadonlyArray<CustomerAuditDetail> {
  const given: CustomerAuditDetail[] = [];
  if (customer.customerType !== null) given.push('customerType');
  if (customer.address !== null) given.push('address');
  if (customer.state !== null) given.push('state');
  if (customer.pincode !== null) given.push('pincode');
  if (customer.country !== null) given.push('country');
  if (customer.email !== null) given.push('email');
  if (customer.gstin !== null) given.push('gstin');
  if (phones.length > 0) given.push('phones');
  return given;
}

/** The legacy `customers.phone`: the numbers joined with ", ", the text the download writes (BR-098), so the previous image shows every number. `null` for none. */
export function joinedPhones(phones: ReadonlyArray<string>): string | null {
  return phones.length === 0 ? null : phones.join(', ');
}

/** A page record with its numbers, read in the caller's transaction when there is one. */
async function withPhones(masters: MasterRepository, customer: CustomerPageRecord, tx?: Transaction): Promise<CustomerFullRecord> {
  return { ...customer, phones: await masters.phonesOfCustomer(customer.id, tx) };
}

/** The part of an audit entry that every change shares: who, which request, and what the object is called. */
function entryFor(context: AuditContext, customer: CustomerDetailRecord) {
  return { ...context, objectType: OBJECT_TYPE, object: { id: customer.id, label: customer.name } };
}

function nameTaken(): FieldValidationError {
  return new FieldValidationError([{ field: 'name', message: CUSTOMER_NAME_TAKEN_MESSAGE }], { code: NAME_TAKEN_CODE });
}

function shortNameTaken(): FieldValidationError {
  return new FieldValidationError([{ field: 'shortName', message: SHORT_NAME_TAKEN_MESSAGE }], { code: NAME_TAKEN_CODE });
}

/** Runs a write and gives the database's rules for names and short names their words. Any other failure passes on untouched. */
async function withNameRule<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof MasterConstraintError && error.constraint === 'customer-name') throw nameTaken();
    if (error instanceof MasterConstraintError && error.constraint === 'customer-short-name') throw shortNameTaken();
    throw error;
  }
}

/** The five new details: a length limit and no other rule (the address, the e-mail and the names have their own checks above). */
const LIMITED_FIELDS = ['customerType', 'state', 'pincode', 'country', 'gstin'] as const;

/** The server's own refusal of the details the screen or the schema would have refused; only the fields given are judged. One rule with the form (BR-092). */
function assertDetails(given: CustomerFields & { readonly phones?: ReadonlyArray<string> | undefined }): void {
  const found: FieldProblem[] = CUSTOMER_FIELD_NAMES.flatMap((field) => {
    const value = given[field];
    const message = value === undefined ? null : customerFieldProblem(field, value ?? '');
    return message === null ? [] : [{ field, message }];
  });
  for (const field of LIMITED_FIELDS) {
    const value = given[field];
    const message = value === undefined || value === null ? null : customerDetailProblem(field, value);
    if (message !== null) found.push({ field, message });
  }
  if (given.phones !== undefined) {
    const list = canonicalPhoneList(given.phones);
    list.forEach((number, index) => {
      const message = phoneEntryProblem(number);
      if (message !== null) found.push({ field: `phones.${index}`, message });
    });
    const tooMany = phonesProblem(list);
    if (tooMany !== null) found.push({ field: 'phones', message: tooMany });
  }
  if (found.length > 0) throw new FieldValidationError(found);
}

/** The phone list a request means: `phones`, or, from an older caller, the legacy `phone` read through the one split. `undefined` when it says nothing about the numbers. */
function wantedPhones(given: { readonly phone?: string | null | undefined; readonly phones?: ReadonlyArray<string> | undefined }): ReadonlyArray<string> | undefined {
  if (given.phones !== undefined) return given.phones;
  return given.phone === undefined ? undefined : splitPhoneList(contactValue(given.phone) ?? '');
}

/** The customer's details with these changes applied (a detail given as `null` is cleared). `phone` follows the list (the dual write). */
function withDetails(before: CustomerFullRecord, details: CustomerFields): Omit<CustomerFullRecord, 'rates'> {
  const phones = details.phones === undefined ? before.phones : details.phones;
  return {
    id: before.id,
    name: details.name ?? before.name,
    shortName: details.shortName ?? before.shortName,
    phone: details.phones === undefined ? before.phone : joinedPhones(phones),
    phones,
    email: details.email === undefined ? before.email : details.email,
    address: details.address === undefined ? before.address : details.address,
    customerType: details.customerType === undefined ? before.customerType : details.customerType,
    state: details.state === undefined ? before.state : details.state,
    pincode: details.pincode === undefined ? before.pincode : details.pincode,
    country: details.country === undefined ? before.country : details.country,
    gstin: details.gstin === undefined ? before.gstin : details.gstin,
  };
}

/** The messages for the typed values of rates, before anything is written: a number of 0 or more with up to 2 decimals. Each names `rates.<index>.value`. */
function rateValueProblems(wanted: ReadonlyArray<CustomerRateValue> | undefined): ReadonlyArray<FieldProblem> {
  return (wanted ?? []).flatMap((entry, index) => {
    const problem = rateProblem(entry.value);
    return problem === null ? [] : [{ field: `rates.${index}.value`, message: problem }];
  });
}

/** The rates to write: those whose typed value differs from the customer's, judged against the item's unit. Refuses a bad value (422) or a rate the customer lacks (409). */
function ratesToWrite(current: ReadonlyArray<CustomerRateRecord>, wanted: ReadonlyArray<CustomerRateValue> | undefined): ReadonlyArray<CustomerRateValue> {
  const byItem = new Map(current.map((rate) => [rate.processItemId.toLowerCase(), rate]));
  const problems: FieldProblem[] = [];
  const writes: CustomerRateValue[] = [];
  (wanted ?? []).forEach((entry, index) => {
    const rate = byItem.get(entry.processItemId.toLowerCase());
    if (rate === undefined) throw new ConflictError(RATES_CHANGED_MESSAGE, { code: RATES_CHANGED_CODE });
    const problem = rateProblem(entry.value);
    if (problem !== null) problems.push({ field: `rates.${index}.value`, message: problem });
    else if (rateText(entry.value) !== rateText(rate.value)) writes.push({ processItemId: rate.processItemId, value: rateText(entry.value) });
  });
  if (problems.length > 0) throw new FieldValidationError(problems);
  return writes;
}

/** The customer's rates with these values set. */
function withRates(rates: ReadonlyArray<CustomerRateRecord>, writes: ReadonlyArray<CustomerRateValue>): ReadonlyArray<CustomerRateRecord> {
  const values = new Map(writes.map((write) => [write.processItemId.toLowerCase(), write.value]));
  return rates.map((rate) => ({ ...rate, value: values.get(rate.processItemId.toLowerCase()) ?? rate.value }));
}

/** The rates an edit or a reset changed, from the state before and the state after. */
function changedRates(before: ReadonlyArray<CustomerRateRecord>, after: ReadonlyArray<CustomerRateRecord>) {
  const changed = before.flatMap((rate, index) => {
    const next = after[index];
    return next !== undefined && rateText(next.value) !== rateText(rate.value) ? [{ before: rate, after: next }] : [];
  });
  return {
    before: ratesState(changed.map((pair) => pair.before), (rate) => rate.value),
    after: ratesState(changed.map((pair) => pair.after), (rate) => rate.value),
  };
}

/**
 * Takes the Process Master's lock (a customer added while an item is added cannot miss its rate), adds the customer with a rate for every item at its current default, sets the rates typed on the page that differ
 * from it, and writes its entry, all in the one transaction: a rate that cannot be set (an item that is gone) refuses the add and nothing is stored. The entry lists every rate with the value it was created with, as before.
 */
async function add(
  { masters, audit }: CustomerDependencies,
  tx: Transaction,
  context: AuditContext,
  input: NewCustomer,
  extras: NewCustomerExtras,
): Promise<CustomerFullRecord> {
  const { phones } = extras;
  await masters.lockProcessItems(tx);
  const created = await masters.createCustomer({ ...input, phone: joinedPhones(phones) }, tx);
  await masters.replaceCustomerPhones(created.id, phones, tx);
  const writes = ratesToWrite(created.rates, extras.rates);
  if (!(await masters.setCustomerRates(created.id, writes, tx))) throw new ConflictError(RATES_CHANGED_MESSAGE, { code: RATES_CHANGED_CODE });
  const rates = withRates(created.rates, writes);
  const after = auditState(created, givenDetails(created, phones), ratesState(rates, (rate) => rate.value));
  await audit.record(tx, { event: 'master.created', ...entryFor(context, created), before: null, after });
  return { ...created, phones, rates };
}

/** A save that changes nothing writes no change and no entry and answers with the customer as it is. */
async function change(
  { masters, audit }: CustomerDependencies,
  tx: Transaction,
  context: AuditContext,
  id: string,
  wanted: CustomerChanges,
): Promise<CustomerFullRecord> {
  await masters.lockProcessItems(tx);
  const found = await masters.findCustomerForUpdate(id, tx);
  if (found === null) throw new NotFoundError(NOT_FOUND_MESSAGE);
  const before = await withPhones(masters, found, tx);
  const details = detailChangesFrom(before, withoutLegacyPhone(wanted));
  const writes = ratesToWrite(before.rates, wanted.rates);
  if (Object.keys(details).length === 0 && writes.length === 0) return before;
  if (Object.keys(details).length > 0) await writeDetails(masters, tx, before.id, details);
  if (!(await masters.setCustomerRates(before.id, writes, tx))) throw new ConflictError(RATES_CHANGED_MESSAGE, { code: RATES_CHANGED_CODE });
  const after: CustomerFullRecord = { ...before, ...withDetails(before, details), rates: withRates(before.rates, writes) };
  const names = changedAuditDetails(details);
  const rates = changedRates(before.rates, after.rates);
  await audit.record(tx, {
    event: 'master.edited',
    ...entryFor(context, after),
    before: auditState(before, names, rates.before),
    after: auditState(after, names, rates.after),
  });
  return after;
}

/** An older caller's `phone` is read as the list it means, once, so the change rule sees only `phones`. */
function withoutLegacyPhone(wanted: CustomerChanges): CustomerChanges {
  const { phone, ...rest } = wanted;
  const phones = wantedPhones({ phone, phones: wanted.phones });
  return phones === undefined ? rest : { ...rest, phones };
}

/**
 * Writes the changed details of one customer and, when the numbers changed, the new list **and** the legacy `customers.phone` (the numbers joined with ", ") in the same statement that bumps `updated_at`
 * (the dual write, sizing 2.2 and 2.5): the previous image still shows every number, and the import's "changed since the preview" check sees a phone change.
 */
async function writeDetails(masters: MasterRepository, tx: Transaction, id: string, details: CustomerFields): Promise<void> {
  const { phones, ...columns } = details;
  const write = phones === undefined ? columns : { ...columns, phone: joinedPhones(phones) };
  if (!(await masters.updateCustomerDetails(id, write, tx))) throw new NotFoundError(NOT_FOUND_MESSAGE);
  if (phones !== undefined) await masters.replaceCustomerPhones(id, phones, tx);
}

/** Every rate that differs goes back to the current default; a customer with none that differ is a count of 0, with no change and no entry. */
async function reset(
  { masters, audit }: CustomerDependencies,
  tx: Transaction,
  context: AuditContext,
  id: string,
): Promise<CustomerResetResult> {
  await masters.lockProcessItems(tx);
  const before = await masters.findCustomerForUpdate(id, tx);
  if (before === null) throw new NotFoundError(NOT_FOUND_MESSAGE);
  const writes = before.rates.filter(differsFromDefault).map((rate) => ({ processItemId: rate.processItemId, value: rate.defaultValue }));
  if (writes.length === 0) return { customer: await withPhones(masters, before, tx), count: 0 };
  if (!(await masters.setCustomerRates(before.id, writes, tx))) throw new NotFoundError(NOT_FOUND_MESSAGE);
  const after: CustomerPageRecord = { ...before, rates: withRates(before.rates, writes) };
  const rates = changedRates(before.rates, after.rates);
  await audit.record(tx, {
    event: 'master.edited',
    ...entryFor(context, after),
    before: auditState(before, [], rates.before),
    after: auditState(after, [], rates.after),
  });
  return { customer: await withPhones(masters, after, tx), count: writes.length };
}

/**
 * The Process Master's lock first and the customer's row second (PRF-01, the same order as every other change), then the estimates that use the customer, then the
 * delete and its entry. The entry keeps what a create's does: the name, the names of the fields given (never their values) and every rate.
 */
async function remove({ masters, audit }: CustomerDependencies, tx: Transaction, context: AuditContext, id: string): Promise<void> {
  await masters.lockProcessItems(tx);
  const before = await masters.findCustomerForUpdate(id, tx);
  if (before === null) throw new NotFoundError(NOT_FOUND_MESSAGE);
  const open = await masters.findOpenEstimatesOfCustomer(before.id, tx);
  if (open.total > 0) throw new MasterInUseError(CUSTOMER_IN_USE_CODE, before.name, open.estimates, open.total);
  if (!(await masters.softDeleteCustomer(before.id, tx))) throw new NotFoundError(NOT_FOUND_MESSAGE);
  const state = auditState(before, givenDetails(before, before.phone === null ? [] : [before.phone]), ratesState(before.rates, (rate) => rate.value));
  await audit.record(tx, { event: 'master.deleted', ...entryFor(context, before), before: state, after: null });
}

/** The customer methods of the masters service. Nothing is read before the transaction opens, because no check needs the configuration. */
export function createCustomerOperations(dependencies: CustomerDependencies): CustomerOperations {
  const { masters, transactions } = dependencies;
  return {
    listCustomers: () => masters.listCustomers(),
    listCustomerOptions: () => masters.listCustomerOptions(),

    async listDefaultRates() {
      const items = await masters.listProcessItems();
      return items.map((item) => ({ processItemId: item.id, name: item.name, unit: item.unit, defaultValue: item.defaultValue, value: item.defaultValue }));
    },

    async getCustomer(id) {
      const customer = await masters.findCustomer(id);
      if (customer === null) throw new NotFoundError(NOT_FOUND_MESSAGE);
      return withPhones(masters, customer);
    },

    async getCustomerOrigin(id) {
      return customerOriginFrom(await masters.latestAuditEntryOfCustomer(id));
    },

    async createCustomer(context, input) {
      const phones = wantedPhones(input) ?? [];
      assertDetails({ ...input, phones });
      const typedRates = rateValueProblems(input.rates);
      if (typedRates.length > 0) throw new FieldValidationError(typedRates);
      const list = canonicalPhoneList(phones);
      const customer: NewCustomer = {
        name: canonicalCustomerName(input.name),
        shortName: canonicalShortName(input.shortName),
        phone: joinedPhones(list),
        email: contactValue(input.email),
        address: contactValue(input.address),
        customerType: contactValue(input.customerType),
        state: contactValue(input.state),
        pincode: contactValue(input.pincode),
        country: contactValue(input.country),
        gstin: canonicalGstin(input.gstin),
      };
      return withNameRule(() => transactions.run((tx) => add(dependencies, tx, context, customer, { phones: list, rates: input.rates })));
    },

    async updateCustomer(context, id, changes) {
      assertDetails({ ...changes, ...(wantedPhones(changes) === undefined ? {} : { phones: wantedPhones(changes) }) });
      return withNameRule(() => transactions.run((tx) => change(dependencies, tx, context, id, changes)));
    },

    resetCustomerRates: (context, id) => transactions.run((tx) => reset(dependencies, tx, context, id)),

    deleteCustomer: (context, id) => transactions.run((tx) => remove(dependencies, tx, context, id)),
  };
}
