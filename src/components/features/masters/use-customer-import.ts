'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { PASSWORD_REQUIRED_MESSAGE } from '@/lib/auth/sign-in-validation';
import { confirmRefusalOf, sendImportConfirm, previewRefusalOf, sendImportPreview, type PreviewRefusal } from '@/lib/masters/customer-import-client';
import { CUSTOMER_IMPORT_MAX_FILE_BYTES } from '@/lib/masters/customer-import-limits';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';
import type { CustomerImportResult } from '@/lib/masters/customer-import-result';

import { LOCKED_PASSWORD, WRONG_PASSWORD } from './customer-import-confirm-texts';
import { NOT_XLSX_AFTER, OLD_XLS_AFTER } from './customer-import-texts';

/**
 * The state of SCR-28's first step (STORY-14.02): the file the Admin chose, the check that runs when they press Preview import, and what came back. The file lives in the browser's memory only and is sent only when
 * the Admin presses the button; the preview and its token are held in this state and are gone when the page is left (ADR-023: the server keeps nothing). The type and size are checked here to give the answer
 * at once, and again by the server, which decides.
 */

export type ImportNotice = 'cancelled' | 'expired';

export type ImportPhase =
  | { readonly step: 'choose'; readonly problem: string | null; /** Why the Admin is back at Choose after a preview: they cancelled it, or its 30 minutes ran out (SCR-28). */ readonly notice?: ImportNotice }
  | { readonly step: 'chosen' }
  | { readonly step: 'reading' }
  | { readonly step: 'refused'; readonly refusal: PreviewRefusal }
  | { readonly step: 'failed' }
  | { readonly step: 'preview'; readonly preview: CustomerImportPreview }
  /** The import was applied (or the first confirm's result is shown again). The preview is kept for the "Applied and previewed" table and the rows' details. */
  | { readonly step: 'result'; readonly result: CustomerImportResult; readonly preview: CustomerImportPreview };

/**
 * The confirm's own state over the preview (STORY-14.03; the mock-up's states "Password at Confirm", "Wrong password", "Too many wrong passwords", "Importing", "Import failed" and "Preview out of date"). The password is in
 * the dialog's box and in the one request; it is **not** held here.
 */
export interface ConfirmState {
  readonly dialog: 'closed' | 'password' | 'importing';
  /** The sentence under the password box, or null. */
  readonly passwordError: string | null;
  /** Too many wrong passwords: the box is off. */
  readonly locked: boolean;
  /** "We could not finish the import.": the preview and Import are still there. */
  readonly failed: boolean;
  /** "The file or the data changed since the preview.": Import is not available; "Preview again" is. */
  readonly outOfDate: boolean;
}

const CLOSED: ConfirmState = { dialog: 'closed', passwordError: null, locked: false, failed: false, outOfDate: false };

const MEGABYTE = 1024 * 1024;
const KILOBYTE = 1024;

/** "48 KB" or "1.4 MB". */
export function fileSizeText(bytes: number): string {
  return bytes >= MEGABYTE ? `${(bytes / MEGABYTE).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / KILOBYTE))} KB`;
}

/** Why a chosen file is refused at once, or `null` when it may be sent. The server checks all of it again. */
export function problemWithChosenFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xls')) return `"${file.name}" ${OLD_XLS_AFTER}`;
  if (!name.endsWith('.xlsx')) return `"${file.name}" ${NOT_XLSX_AFTER}`;
  if (file.size > CUSTOMER_IMPORT_MAX_FILE_BYTES) return `"${file.name}" is ${fileSizeText(file.size)}. The limit is 1 MB. Split the file and import each part.`;
  return null;
}

export interface CustomerImportState {
  readonly phase: ImportPhase;
  readonly file: File | null;
  readonly choose: (file: File | null) => void;
  readonly remove: () => void;
  readonly preview: () => void;
  /** "Cancel import" on the preview: back to Choose with the file and the preview dropped. Nothing was sent to be saved, so nothing is undone. */
  readonly cancel: () => void;
  readonly confirm: ConfirmState;
  /** "Import N customers" on the preview: opens the password dialog. */
  readonly openConfirm: () => void;
  /** "Cancel" in the dialog: closes it with nothing sent (not while importing). */
  readonly closeConfirm: () => void;
  /** The dialog's "Import N customers": sends the password with the file and the token. */
  readonly confirmImport: (password: string) => void;
  /** "Preview again" of the out-of-date state: back to the chosen file, to press Preview import. */
  readonly previewAgain: () => void;
}

export interface CustomerImportOptions {
  /** A 403 of the confirm: the person is no longer an Admin; the page is drawn again and the server answers SCR-26. Default: reload the page. */
  readonly onForbidden?: () => void;
}

export function useCustomerImport(options: CustomerImportOptions = {}): CustomerImportState {
  const [phase, setPhase] = useState<ImportPhase>({ step: 'choose', problem: null });
  const [file, setFile] = useState<File | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(CLOSED);
  const running = useRef(false);
  const importing = useRef(false);
  const shown = phase.step === 'preview' ? phase.preview : null;
  const previewedAt = shown?.previewedAt ?? null;
  const previewExpiresAt = shown?.expiresAt ?? null;

  // A preview is kept for 30 minutes and then discarded (ADR-023, NFR-041): when the time is up the screen drops it and says so, so the Admin chooses the file again. The server checks the time of the token too.
  // The delay is the server's own interval (`expiresAt` less `previewedAt`) counted from the moment the answer is shown, never against this browser's clock, which may be wrong by hours.
  useEffect(() => {
    if (previewedAt === null || previewExpiresAt === null) return;
    const life = Math.max(0, new Date(previewExpiresAt).getTime() - new Date(previewedAt).getTime());
    const timer = setTimeout(() => {
      // An import under way is judged by the server (which checks the time of the token itself): the screen does not drop it from under the request.
      if (importing.current) return;
      setFile(null);
      setConfirm(CLOSED);
      setPhase({ step: 'choose', problem: null, notice: 'expired' });
    }, life);
    return () => clearTimeout(timer);
  }, [previewedAt, previewExpiresAt]);

  const choose = useCallback((chosen: File | null) => {
    if (chosen === null) return;
    const problem = problemWithChosenFile(chosen);
    setFile(problem === null ? chosen : null);
    setPhase(problem === null ? { step: 'chosen' } : { step: 'choose', problem });
  }, []);

  const remove = useCallback(() => {
    setFile(null);
    setPhase({ step: 'choose', problem: null });
  }, []);

  const cancel = useCallback(() => {
    setFile(null);
    setConfirm(CLOSED);
    setPhase({ step: 'choose', problem: null, notice: 'cancelled' });
  }, []);

  const openConfirm = useCallback(() => {
    if (importing.current) return;
    setConfirm({ ...CLOSED, dialog: 'password' });
  }, []);

  const closeConfirm = useCallback(() => {
    if (importing.current) return;
    setConfirm((current) => ({ ...current, dialog: 'closed', passwordError: null, locked: false }));
  }, []);

  const previewAgain = useCallback(() => {
    setConfirm(CLOSED);
    setPhase({ step: 'chosen' });
  }, []);

  const onForbidden = options.onForbidden;
  const confirmImport = useCallback(
    (password: string) => {
      if (importing.current || file === null || phase.step !== 'preview') return;
      if (password === '') {
        // Nothing is sent: the server would count an empty password as a failed attempt.
        setConfirm((current) => ({ ...current, passwordError: PASSWORD_REQUIRED_MESSAGE }));
        return;
      }
      importing.current = true;
      setConfirm({ ...CLOSED, dialog: 'importing' });
      const { preview: held } = phase;
      const acknowledged = JSON.stringify({ clearedFields: held.totals.clearedFields, removedNumbers: held.totals.removedNumbers });
      void sendImportConfirm({ file, password, acknowledged, token: held.token })
        .then((outcome) => {
          if (outcome.status === 'ok') {
            setFile(null);
            setConfirm(CLOSED);
            setPhase({ step: 'result', result: outcome.value, preview: held });
            return;
          }
          if (outcome.status === 'failed') return setConfirm({ ...CLOSED, failed: true });
          const refusal = confirmRefusalOf(outcome.httpStatus, outcome.code);
          switch (refusal.kind) {
            case 'wrong-password':
              return setConfirm({ ...CLOSED, dialog: 'password', passwordError: WRONG_PASSWORD });
            case 'locked':
              return setConfirm({ ...CLOSED, dialog: 'password', passwordError: LOCKED_PASSWORD, locked: true });
            case 'expired':
              setFile(null);
              setConfirm(CLOSED);
              return setPhase({ step: 'choose', problem: null, notice: 'expired' });
            case 'out-of-date':
              return setConfirm({ ...CLOSED, outOfDate: true });
            case 'forbidden':
              setConfirm({ ...CLOSED, failed: true });
              return (onForbidden ?? (() => window.location.reload()))();
            default:
              return setConfirm({ ...CLOSED, failed: true });
          }
        })
        .finally(() => {
          importing.current = false;
        });
    },
    [file, phase, onForbidden],
  );

  const preview = useCallback(() => {
    if (file === null || running.current) return;
    running.current = true;
    setPhase({ step: 'reading' });
    void sendImportPreview(file)
      .then((outcome) => {
        if (outcome.status === 'ok') setPhase({ step: 'preview', preview: outcome.value });
        else if (outcome.status === 'refused') {
          const refusal = previewRefusalOf(outcome.code, outcome.title, outcome.body);
          // A refused upload (over 1 MB, or not one upload) and a refused file (its layout or its size of sheet) would be refused again if sent again, so the file is dropped from memory and Preview import is off
          // (ux-spec 0.11.8 "File rejected: type or size"; 0.11.14 part 3). A busy portal, a failure and an answer with no words keep it: pressing Preview import again is the retry the notice asks for (part 5).
          if (refusal.kind === 'too-large' || refusal.kind === 'malformed-upload' || refusal.kind === 'file') setFile(null);
          setPhase({ step: 'refused', refusal });
        }
        else setPhase({ step: 'failed' });
      })
      .finally(() => {
        running.current = false;
      });
  }, [file]);

  return { phase, file, choose, remove, preview, cancel, confirm, openConfirm, closeConfirm, confirmImport, previewAgain };
}
