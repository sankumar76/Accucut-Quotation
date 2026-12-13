'use client';

import { useEffect, useRef, useState } from 'react';

import { RATE_KEY_PREFIX } from '@/lib/masters/customer-form';

import { rateInputId } from './customer-rates-table';
import {
  ADD_PHONE_ID,
  RECORD_FIELD_IDS,
  RECORD_LABELS,
  phoneInputId,
} from './customer-record-texts';
import {
  addPhoneBlockedMessage,
  EMPTY_RECORD_VALUES,
  PHONES_KEY,
  RECORD_FIELDS,
  phoneEntriesOf,
  phoneKey,
  phoneRowProblem,
  phoneWarning,
  recordFieldProblem,
  recordFieldWarning,
  recordValuesOf,
  withoutRecordMessage,
  type PhoneEntry,
  type RecordField,
  type RecordMessages,
  type RecordSource,
  type RecordValues,
} from '@/lib/masters/customer-record-form';

/**
 * What the details and the phone list of a customer hold while a person types them (CR-04 story 14.01; SCR-27 "Interactions"): the nine values, the phone rows, the error messages, the warnings (amber, on blur,
 * never blocking) and the sentence the polite live region announces. Shared by the New customer page and the edit mode of the customer page, so the two behave alike. It decides nothing: the rules are the lib's
 * (`customer-record-form.ts`), which uses the functions the server states them with.
 *
 * Where focus goes (ux-spec): after Add phone number, into the new input; after Remove, to the next row's input or, when none is left, to Add phone number. It is moved by an effect after the row is in the page, and
 * never while a person types.
 */

/** The error summary's element id: after a refusal focus goes to it (its first line says how many things need fixing), and each of its links moves focus to its field (SQR-07, ux-spec SCR-27). */
export const ERROR_SUMMARY_ID = 'customer-error-summary';

/** The element id of a control by the key of its message. */
export function controlIdOf(key: string): string {
  const field = RECORD_FIELDS.find((name) => name === key);
  if (field !== undefined) return RECORD_FIELD_IDS[field];
  if (key.startsWith('phone:')) return phoneInputId(key.slice('phone:'.length));
  return ADD_PHONE_ID;
}

/** The element id of a control by the key of its message: a detail or a phone row (`controlIdOf`), or a rate by `rate:<ID>`. */
export function controlIdFor(key: string): string {
  return key.startsWith(RATE_KEY_PREFIX) ? rateInputId(key.slice(RATE_KEY_PREFIX.length)) : controlIdOf(key);
}

export function useCustomerRecordForm(source: RecordSource | null) {
  const [values, setValues] = useState<RecordValues>(() => recordValuesOf(source));
  const [entries, setEntries] = useState<ReadonlyArray<PhoneEntry>>(() => phoneEntriesOf(source?.phones ?? []));
  const [messages, setMessages] = useState<RecordMessages>({});
  const [warnings, setWarnings] = useState<Readonly<Record<string, string>>>({});
  const [announcement, setAnnouncement] = useState('');
  const [nextKey, setNextKey] = useState(0);
  /** The control that takes focus once the rows are in the page (a ref, because it is read after a render and never drawn). */
  const focusId = useRef<string | null>(null);

  // Focus is moved after the rows have changed, never while a person types (the rows only change on Add, Remove and Undo).
  useEffect(() => {
    const id = focusId.current;
    if (id === null) return;
    focusId.current = null;
    document.getElementById(id)?.focus();
  }, [entries]);

  function setWarning(key: string, message: string | null, label: string): void {
    setWarnings((current) => {
      if (message === null) return Object.fromEntries(Object.entries(current).filter(([name]) => name !== key));
      return { ...current, [key]: message };
    });
    if (message !== null) setAnnouncement(`${label}: ${message}`);
  }

  function setField(field: RecordField, value: string): void {
    setValues((current) => ({ ...current, [field]: value }));
    setMessages((current) => withoutRecordMessage(current, field));
  }

  /** A format rule runs when the person leaves the field, and only for something typed; "required" is judged on Save (ux-spec section 6.0). */
  function blurField(field: RecordField): void {
    const value = values[field];
    if (value.trim() !== '') {
      const problem = recordFieldProblem(field, value);
      if (problem !== null) setMessages((current) => ({ ...current, [field]: problem }));
    }
    setWarning(field, recordFieldWarning(field, value)?.message ?? null, RECORD_LABELS[field]);
  }

  function setPhone(key: string, text: string): void {
    setEntries((current) => current.map((entry) => (entry.key === key ? { ...entry, text } : entry)));
    setMessages((current) => withoutRecordMessage(withoutRecordMessage(current, phoneKey(key)), PHONES_KEY));
  }

  function blurPhone(key: string, position: number): void {
    const entry = entries.find((candidate) => candidate.key === key);
    if (entry === undefined || entry.text.trim() === '') return setWarning(phoneKey(key), null, '');
    // The format rule of a row (one number per row, no control character, 30 characters) is shown when the person leaves it, as for the details (SQR-04).
    const problem = phoneRowProblem(entry.text);
    if (problem !== null) setMessages((current) => ({ ...current, [phoneKey(key)]: problem }));
    setWarning(phoneKey(key), phoneWarning(entry.text)?.message ?? null, `Phone number ${position}`);
  }

  function addPhone(): void {
    if (addPhoneBlockedMessage(entries) !== null) return;
    const key = `n${nextKey}`;
    setNextKey((count) => count + 1);
    setEntries((current) => [...current, { key, text: '', saved: false, removed: false }]);
    focusId.current = phoneInputId(key);
  }

  /** A saved number is marked and kept until Save (Undo brings it back); a new row that was never saved is simply dropped. */
  function removePhone(key: string): void {
    const index = entries.findIndex((entry) => entry.key === key);
    const entry = entries[index];
    if (entry === undefined) return;
    setEntries((current) => (entry.saved ? current.map((row) => (row.key === key ? { ...row, removed: true } : row)) : current.filter((row) => row.key !== key)));
    setMessages((current) => withoutRecordMessage(current, phoneKey(key)));
    setWarning(phoneKey(key), null, '');
    // Focus: the next row's input, else the Add button (ux-spec "Interactions").
    const following = entries.slice(index + 1).find((candidate) => !candidate.removed);
    focusId.current = following === undefined ? ADD_PHONE_ID : phoneInputId(following.key);
  }

  function undoRemove(key: string): void {
    // At 10 numbers an Undo would make eleven, which Save refuses and which would leave focus on a disabled Add (SQR-13): the button is disabled then, and this is the same rule for a caller that is not the button.
    if (addPhoneBlockedMessage(entries) !== null) return;
    setEntries((current) => current.map((entry) => (entry.key === key ? { ...entry, removed: false } : entry)));
    focusId.current = phoneInputId(key);
  }

  /** Replaces everything with a customer the server sent (after a save), or with the empty form. */
  function adopt(next: RecordSource | null): void {
    setValues(next === null ? EMPTY_RECORD_VALUES : recordValuesOf(next));
    setEntries(phoneEntriesOf(next?.phones ?? []));
    setMessages({});
    setWarnings({});
    setAnnouncement('');
  }

  return {
    values,
    entries,
    messages,
    warnings,
    announcement,
    setMessages,
    setField,
    blurField,
    setPhone,
    blurPhone,
    addPhone,
    removePhone,
    undoRemove,
    adopt,
  };
}

export type CustomerRecordFormState = ReturnType<typeof useCustomerRecordForm>;
