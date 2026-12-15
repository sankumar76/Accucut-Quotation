'use client';

import { Download } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { Button } from '@/components/ui/button';

import {
  BUSY_BODY,
  BUSY_TITLE,
  DOWNLOAD_LABEL,
  downloadedTitle,
  FAILED_TITLE,
  LIST_FAILED_BODY,
  listDownloadedBody,
  PREPARING_LABEL,
} from './customer-list-download-texts';
import type { CustomerListDownload, CustomerListDownloadState } from './use-customer-list-download';

/**
 * The customer list's download control and its notices (STORY-14.04, AQP-585 AC-8, AC-9; ux-spec 0.11.6 and 0.11.8; mock-ups SCR-12.html and SCR-28.html): the one secondary button, drawn the same in all four places
 * (the header of SCR-12, the card of every preview, the file help's details and the whole-file refusal page), and the notice each state needs. It decides nothing: the state is `useCustomerListDownload`'s.
 * This file is in the first load of the list page (SCR-12, NFR-009), so it holds only what that page says: the words only the import screen draws are in `customer-import-download-view.tsx`, which passes them in.
 *
 * While the list is prepared the button is **disabled and busy** with a spinner and says "Preparing the list" (`Button loading`); a disabled button gives up focus, so when the answer arrives focus is put back on it
 * (only if it was not moved elsewhere in the meantime). On the preview's card the label follows the state: "Download again" after a download, "Try again" after a failure (`labels`, the card's alone).
 */

/** The words of the button after a download and after a failure, for the place that changes them (the preview's card). */
export interface ButtonLabels {
  readonly downloaded: string;
  readonly failed: string;
}

export interface CustomerListDownloadButtonProps {
  readonly download: CustomerListDownloadState;
  /** Overrides the label after a download and after a failure (the preview's card: "Download again", "Try again"). */
  readonly labels?: ButtonLabels;
  /** The id of the line that describes the button (SCR-12's note under the Search box). */
  readonly describedBy?: string;
  readonly className?: string;
}

function labelOf(state: CustomerListDownload, labels: ButtonLabels | undefined): string {
  if (state.step === 'preparing') return PREPARING_LABEL;
  if (labels === undefined) return DOWNLOAD_LABEL;
  if (state.step === 'downloaded') return labels.downloaded;
  return state.step === 'failed' ? labels.failed : DOWNLOAD_LABEL;
}

export function CustomerListDownloadButton({ download, labels, describedBy, className }: CustomerListDownloadButtonProps) {
  const { state, press } = download;
  const preparing = state.step === 'preparing';
  const button = useRef<HTMLButtonElement>(null);
  const wasPreparing = useRef(false);

  useEffect(() => {
    if (wasPreparing.current && !preparing) {
      const focused = document.activeElement;
      if (focused === null || focused === document.body || focused === button.current) button.current?.focus();
    }
    wasPreparing.current = preparing;
  }, [preparing]);

  return (
    <Button ref={button} variant="secondary" loading={preparing} onClick={press} className={className} {...(describedBy === undefined ? {} : { 'aria-describedby': describedBy })}>
      {preparing ? null : <Icon icon={Download} />}
      {labelOf(state, labels)}
    </Button>
  );
}

/** What a place says after a download and after a failure; the busy notice is the same everywhere. */
export interface DownloadWords {
  /** The success notice: a title (the list and the card name the file; the refusal page and the file help have none) and the body. */
  readonly downloaded: (fileName: string, count: number | null) => { readonly title?: string; readonly body: string };
  readonly failedBody: string;
}

/** The list page's words: the file's name, then what it holds and that the download is in the audit log. */
export const LIST_WORDS: DownloadWords = {
  downloaded: (fileName, count) => ({ title: downloadedTitle(fileName), body: listDownloadedBody(count) }),
  failedBody: LIST_FAILED_BODY,
};

export interface CustomerListDownloadNoticeProps {
  readonly state: CustomerListDownload;
  readonly words: DownloadWords;
}

/**
 * The notices of a finished download: Downloaded (inside the one polite status that is always in the page: on the list page and the preview's card the file's name and what it holds; on the refusal page and in the
 * file help only the line that says what it holds and that it is the template, with no title), Failed (an alert, outside the status) and Portal busy (an info status, the server's 503 with Retry-After, outside it).
 */
export function CustomerListDownloadNotice({ state, words }: CustomerListDownloadNoticeProps) {
  const done = state.step === 'downloaded' ? words.downloaded(state.fileName, state.count) : null;
  return (
    <>
      {/* One polite status, in the page from the first render and empty until a line arrives: a status that is inserted together with its text is announced unreliably (ux-spec 0.11.18 part 1 (a); QLT-03). The notice inside has no role of its own, so a reader does not say it twice. Nothing here takes focus: the button keeps it. */}
      <div role="status">
        {done === null ? null : (
          <Notice tone="success" role="none" {...(done.title === undefined ? {} : { title: done.title })}>
            {done.body}
          </Notice>
        )}
      </div>
      {state.step === 'failed' ? (
        <Notice tone="danger" title={FAILED_TITLE} role="alert">
          {words.failedBody}
        </Notice>
      ) : null}
      {state.step === 'busy' ? (
        <Notice tone="info" title={BUSY_TITLE} role="status">
          {BUSY_BODY}
        </Notice>
      ) : null}
    </>
  );
}
