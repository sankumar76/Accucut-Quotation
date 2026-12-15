'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type RefObject } from 'react';

import { useFocusOnRefusal } from '@/components/shared/use-focus-on-refusal';
import { installLeaveGuard, type LeaveGuardHandle } from '@/lib/estimates/leave-guard';
import { registerLeaveGuard, type LeaveRequest } from '@/lib/estimates/leave-registry';
import { createSaveGate } from '@/lib/estimates/save-gate';
import { changedRateInputs, initialRateInputs, rateEditProblems, rateErrorKey, RATE_KEY_PREFIX, serverEditErrors, withoutEditError, type RateInputs } from '@/lib/masters/customer-form';
import { mustTellGuardAddress } from '@/lib/masters/customer-leave-address';
import { recordChanges, recordFieldOrder, recordProblems, serverRecordErrors } from '@/lib/masters/customer-record-form';
import { updateCustomer, type CustomerRow, type ResetResult } from '@/lib/masters/customers-client';

import type { CustomerConfirmDialogsProps } from './customer-confirm-dialogs';
import type { CustomerResetDialogProps } from './customer-reset-dialog';
import { NOTHING_TO_SAVE } from './customer-record-texts';
import { customerSavedNotice, FAILED_SAVE_CUSTOMER_MESSAGE, FAILED_WRITE_KEEPS_FORM_BODY, resetNotice } from './customer-texts';
import { focusOpener } from './master-opener';
import type { PageNotice } from './master-texts';
import { controlIdOf, ERROR_SUMMARY_ID, useCustomerRecordForm } from './use-customer-record-form';
import { useDialogOpener } from './use-dialog-opener';
import { useArrival } from './use-edit-in-address';

/**
 * What the customer page (SCR-27) holds and does, apart from how it looks (CR-04 story 14.01, AQP-594 and AQP-595): the customer as the server last sent it, whether the page is read-only or the form, what is typed
 * (the nine details, the phone rows and every rate), the messages, the notice, the two confirmations (short name, leaving) and the reset dialog. The page only draws it.
 *
 * Read-only first: the customer opens in view mode, and `Edit customer` (or `?edit=1` on arrival, the pencil of the list, which is taken off the address at once) opens the form. One Save writes the details, the phone numbers and the rates in one request, which the server
 * writes in one transaction with one audit entry (BR-097). Like the old edit page it does not read the customer again after a save or a reset: both answer with the customer as it is now, and that answer
 * replaces what is on screen.
 *
 * **Focus.** After a refusal, to the error summary, whose links go to each control with a message (never while a person types, DL-135); after a save, to the success notice; after Cancel, to the page's heading; after the reset dialog closes,
 * to the Reset button.
 */

/** What a failed save says: the title, and the sentence under it. */
export interface SaveFailure {
  readonly title: string;
  readonly body: string | null;
}

/** The reset dialog's code: a bare `import()` that the loader can try again after a failure. */
const loadConfirmDialogs = () => import('./customer-confirm-dialogs').then((module) => module.CustomerConfirmDialogs);
const loadResetDialog = () => import('./customer-reset-dialog').then((module) => module.CustomerResetDialog);

function focusHeading(): void {
  const heading = document.querySelector('h1');
  if (heading === null) return;
  heading.setAttribute('tabindex', '-1');
  heading.focus();
}

/** The two notices that take focus. The page component owns the refs (a hook's ref cannot be read while drawing), the hook focuses them. */
export interface CustomerPageRefs {
  readonly notice: RefObject<HTMLDivElement | null>;
  readonly failure: RefObject<HTMLDivElement | null>;
}

export function useCustomerPage(initial: CustomerRow, startInEdit: boolean, initialNotice: PageNotice | null, refs: CustomerPageRefs) {
  const router = useRouter();
  const { notice: noticeRef, failure: failureRef } = refs;
  // The form opens when the address the router holds says so as well as the payload: a page restored by Back is drawn from the payload of its first arrival with the plain address (SQR-29).
  const arrival = useArrival(startInEdit, initialNotice);
  const opened = arrival.opened;
  const [customer, setCustomer] = useState<CustomerRow>(initial);
  const [mode, setMode] = useState<'view' | 'edit'>(opened ? 'edit' : 'view');
  const [inputs, setInputs] = useState<RateInputs>(() => initialRateInputs(initial.rates));
  const [notice, setNotice] = useState<PageNotice | null>(arrival.notice);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** Set once this page has saved or reset the customer: that entry is now its latest, so the origin line (read from the entry before it) no longer holds. */
  const [changedHere, setChangedHere] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [shortNameOpen, setShortNameOpen] = useState(false);
  /** The way out the "Leave without saving?" dialog is asking about (Cancel, a link, Back, Sign out); `null` while it is closed. */
  const [leaveRequest, setLeaveRequest] = useState<LeaveRequest | null>(null);
  /** The portal's own leave guard (`lib/estimates/leave-guard.ts`) reads what is unsaved from a gate; this page marks it while the form differs from the customer. */
  const [gate] = useState(createSaveGate);
  const guard = useRef<LeaveGuardHandle | null>(null);
  /** The request the person answered "Leave without saving": the dialog closing after that answer is not a "Keep editing". */
  const answered = useRef<LeaveRequest | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  // A page opened with the "was added" notice takes focus to it, as after a save does (SQR-17): the person who pressed Add lands on the words that say it worked.
  const [noticeFocus, setNoticeFocus] = useState<number>(arrival.noticeFocus);
  const record = useCustomerRecordForm(customer);
  const confirmLoader = useDialogOpener<CustomerConfirmDialogsProps>({ id: 'customer-confirm-dialogs', load: loadConfirmDialogs });
  const resetLoader = useDialogOpener<CustomerResetDialogProps>({ id: 'customer-reset-dialog', load: loadResetDialog });

  const showErrors = useFocusOnRefusal<string>(
    [...recordFieldOrder(record.entries), ...customer.rates.map((rate) => rateErrorKey(rate.processItemId))],
    () => document.getElementById(ERROR_SUMMARY_ID)?.focus(),
    record.setMessages,
  );

  const changes = recordChanges(customer, record.values, record.entries);
  const rateChanges = changedRateInputs(customer.rates, inputs);
  const dirty = mode === 'edit' && (Object.keys(changes).length > 0 || rateChanges.length > 0);

  // The "was added" notice arrives as a query on the address; the address is cleaned at once so a reload does not say it again.
  // `?edit=1` is read the same way (ux-spec 0.51, SCR-27 "The address of the page, and a reload"): an instruction to open the form, taken off the address on arrival, so the page's own history entry and the leave
  // guard's extra entry always share the one read-only address, and Back, Forward and a reload return to it (SQR-29). A reload of an open form shows the page read-only; the browser's own question still warns first.
  // The entry's own `history.state` is passed on, so Next's patched `replaceState` hands the call straight to the browser and the router is not told: it keeps `?edit=1` until the next traversal. That is deliberate. A call
  // with no state makes the router restore its tree for the new address, and after it Back with typed text reloaded the page on a tablet width (CI run 49180298381, customers.spec.ts "Keep editing"). What the router holds
  // is read only at arrival and after a traversal (`useArrival`), and a traversal gives it the address of the entry, which is the plain one.
  useEffect(() => {
    if (arrival.notice !== null || opened) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [arrival.notice, opened]);

  // Every way out of a form with unsaved changes asks (AC-5): a reload or a closed tab (the browser's own prompt), a link of the page, the side menu, the top bar, the Back button, and Sign out. The guard is the
  // portal's own, the one the estimate page uses; it holds nothing while the page is read-only or the form matches the customer.
  //
  // It is installed once, for the life of the page, and told the address the page is on (`committed()`) as the estimate page does. Installed only when the form turns dirty, it would come after the gate's one
  // "something is unsaved" notice, the notice that makes it push its extra history entry, so Back would leave the page and lose what was typed (SQR-03).
  const askLeave = useEffectEvent((request: LeaveRequest): void => {
    if (!dirty) return request.proceed();
    openConfirm(() => setLeaveRequest(request));
  });
  useEffect(() => {
    const handle = installLeaveGuard({
      env: { win: window, doc: document },
      gate,
      ask: (request) => askLeave(request),
      navigate: (href, replace) => (replace ? router.replace(href) : router.push(href)),
    });
    guard.current = handle;
    handle.committed();
    const withdraw = registerLeaveGuard((request) => askLeave(request));
    return () => {
      withdraw();
      handle.remove();
      guard.current = null;
    };
  }, [gate, router]);
  // The form turning dirty: with no guard entry on top the guard first learns the address the page is on now, then the gate says something is unsaved and the guard pushes its entry. The address no longer changes
  // after arrival (the query is taken off at once, above), so this only re-reads the same address; it is never told when the form turns clean or while its own entry is on top (see `mustTellGuardAddress`).
  useEffect(() => {
    if (mustTellGuardAddress(dirty, window.history.state)) guard.current?.committed();
    gate.mark('customer', 'form', dirty);
  }, [gate, dirty]);

  // After a save is accepted, focus goes to the success notice, once it is in the page; a failure without a field goes to its notice.
  useEffect(() => {
    if (noticeFocus > 0) noticeRef.current?.focus();
  }, [noticeFocus, noticeRef]);
  useEffect(() => {
    if (failure !== null) failureRef.current?.focus();
  }, [failure, failureRef]);

  function startEdit(): void {
    record.adopt(customer);
    setInputs(initialRateInputs(customer.rates));
    setNotice(null);
    setFailure(null);
    setAttempted(false);
    setMode('edit');
    requestAnimationFrame(() => document.getElementById(controlIdOf('shortName'))?.focus());
  }

  function leaveEdit(): void {
    record.adopt(customer);
    setInputs(initialRateInputs(customer.rates));
    setFailure(null);
    setAttempted(false);
    setLeaveRequest(null);
    setMode('view');
    requestAnimationFrame(focusHeading);
  }

  /** A confirmation opens once its code is in the page (the first press fetches it; a second press while it loads does nothing). */
  function openConfirm(prepare: () => void): void {
    confirmLoader.press({ itemId: null, action: 'confirm' }, false, prepare);
  }

  /** Cancel: nothing typed leaves at once; something typed asks first, like any other way out. */
  function cancel(): void {
    if (dirty) openConfirm(() => setLeaveRequest({ proceed: leaveEdit, cancel: () => undefined, samePage: true }));
    else leaveEdit();
  }

  /** "Leave without saving": what is typed is given up and the way out the person took goes ahead (Sign out is a full load, which the browser's own prompt would question a second time). */
  function confirmLeave(): void {
    const request = leaveRequest;
    if (request === null) return;
    answered.current = request;
    setLeaveRequest(null);
    gate.discardUnsaved();
    if (request.fullLoad === true) guard.current?.allowFullLoad();
    request.proceed();
  }

  /** "Keep editing": the way out is called off and what is typed stays. */
  function keepEditing(): void {
    if (leaveRequest === null || answered.current === leaveRequest) return;
    leaveRequest.cancel();
    setLeaveRequest(null);
  }

  /** Replaces what is on screen with the customer the server sent, and refreshes the router's cached copies of the page (QLT-02). */
  function adopt(next: CustomerRow, keepDetails = false): void {
    setCustomer(next);
    setInputs(initialRateInputs(next.rates));
    if (!keepDetails) record.adopt(next);
    record.setMessages((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(RATE_KEY_PREFIX))));
    router.refresh();
  }

  function setRate(processItemId: string, value: string): void {
    setInputs((current) => ({ ...current, [processItemId]: value }));
    record.setMessages((current) => withoutEditError(current, rateErrorKey(processItemId)));
  }

  async function send(): Promise<void> {
    setSubmitting(true);
    const outcome = await updateCustomer(customer.id, { ...changes, ...(rateChanges.length > 0 ? { rates: rateChanges } : {}) });
    setSubmitting(false);
    if (outcome.status === 'ok') {
      setChangedHere(true);
      adopt(outcome.value);
      setMode('view');
      setAttempted(false);
      setNotice(customerSavedNotice(outcome.value.name));
      return setNoticeFocus((count) => count + 1);
    }
    const fromServer =
      outcome.status === 'refused' ? { ...serverRecordErrors(outcome.fields, record.entries), ...serverEditErrors(outcome.fields, rateChanges) } : {};
    if (Object.keys(fromServer).length > 0) {
      setAttempted(true);
      return showErrors(fromServer);
    }
    setFailure(
      outcome.status === 'refused' && outcome.httpStatus === 409
        ? { title: outcome.title, body: null }
        : { title: FAILED_SAVE_CUSTOMER_MESSAGE, body: FAILED_WRITE_KEEPS_FORM_BODY },
    );
  }

  /** Save: the checks first, then "nothing to save", then the short-name confirmation, then the one request. */
  async function save(event: FormEvent<HTMLFormElement>, confirmedShortName = false): Promise<void> {
    event.preventDefault();
    if (submitting) return;
    setFailure(null);
    setNotice(null);
    const found = { ...recordProblems(record.values, record.entries), ...rateEditProblems(customer.rates, inputs) };
    setAttempted(Object.keys(found).length > 0);
    showErrors(found);
    if (Object.keys(found).length > 0) return;
    if (Object.keys(changes).length === 0 && rateChanges.length === 0) return setNotice(NOTHING_TO_SAVE);
    if (changes.shortName !== undefined && !confirmedShortName) return openConfirm(() => setShortNameOpen(true));
    await send();
  }

  async function confirmShortName(): Promise<void> {
    setShortNameOpen(false);
    await send();
  }

  function onReset(byKeyboard: boolean): void {
    const opened = resetLoader.press({ itemId: null, action: 'reset' }, byKeyboard, () => setResetOpen(true));
    if (!opened) return;
    setNotice(null);
    setFailure(null);
  }

  /** The server reset the rates: close, adopt its customer (what was typed in a rate is replaced; the details stay), and say how many were replaced. */
  function onResetDone(result: ResetResult): void {
    setResetOpen(false);
    if (result.count > 0) setChangedHere(true);
    adopt(result.customer, true);
    setNotice(resetNotice(result.customer.name, result.count));
  }

  /** Radix returns focus only to a trigger, and this dialog has none: the opener is remembered here. */
  function onResetCloseAutoFocus(event: Event): void {
    event.preventDefault();
    focusOpener(resetLoader.opener.current);
  }

  return {
    customer,
    mode,
    inputs,
    notice,
    failure,
    submitting,
    attempted,
    dirty,
    changedHere,
    record,
    shortName: { open: shortNameOpen, from: customer.shortName, to: record.values.shortName.trim(), setOpen: setShortNameOpen, confirm: confirmShortName },
    confirm: { loader: confirmLoader.loader },
    leave: { open: leaveRequest !== null, keep: keepEditing, confirm: confirmLeave },
    reset: { open: resetOpen, setOpen: setResetOpen, loader: resetLoader.loader, pressed: resetLoader.pressed, onReset, onDone: onResetDone, onCloseAutoFocus: onResetCloseAutoFocus },
    startEdit,
    cancel,
    save,
    setRate,
  };
}

export type CustomerPageState = ReturnType<typeof useCustomerPage>;
