'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { previewRefusalOf, sendImportPreview, type PreviewRefusal } from '@/lib/masters/customer-import-client';
import { CUSTOMER_IMPORT_MAX_FILE_BYTES } from '@/lib/masters/customer-import-limits';
import type { CustomerImportPreview } from '@/lib/masters/customer-import-preview';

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
  | { readonly step: 'preview'; readonly preview: CustomerImportPreview };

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
}

export function useCustomerImport(): CustomerImportState {
  const [phase, setPhase] = useState<ImportPhase>({ step: 'choose', problem: null });
  const [file, setFile] = useState<File | null>(null);
  const running = useRef(false);
  const shown = phase.step === 'preview' ? phase.preview : null;
  const previewedAt = shown?.previewedAt ?? null;
  const previewExpiresAt = shown?.expiresAt ?? null;

  // A preview is kept for 30 minutes and then discarded (ADR-023, NFR-041): when the time is up the screen drops it and says so, so the Admin chooses the file again. The server checks the time of the token too.
  // The delay is the server's own interval (`expiresAt` less `previewedAt`) counted from the moment the answer is shown, never against this browser's clock, which may be wrong by hours.
  useEffect(() => {
    if (previewedAt === null || previewExpiresAt === null) return;
    const life = Math.max(0, new Date(previewExpiresAt).getTime() - new Date(previewedAt).getTime());
    const timer = setTimeout(() => {
      setFile(null);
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
    setPhase({ step: 'choose', problem: null, notice: 'cancelled' });
  }, []);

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

  return { phase, file, choose, remove, preview, cancel };
}
