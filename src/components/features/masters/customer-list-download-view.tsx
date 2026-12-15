'use client';

import { Download } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { Button } from '@/components/ui/button';

import {
  BUSY_BODY,
  BUSY_TITLE,
  CARD_FAILED_BODY,
  cardDownloadedBody,
  DOWNLOAD_AGAIN,
  DOWNLOAD_LABEL,
  downloadedTitle,
  FAILED_TITLE,
  HELP_TEMPLATE_LINE,
  LIST_FAILED_BODY,
  listDownloadedBody,
  PREPARING_LABEL,
  templateLine,
  TRY_AGAIN,
  type DownloadPlace,
} from './customer-list-download-texts';
import type { CustomerListDownload, CustomerListDownloadState } from './use-customer-list-download';

/**
 * The customer list's download control and its notices (STORY-14.04, AQP-585 AC-8, AC-9; ux-spec 0.11.6 and 0.11.8; mock-ups SCR-12.html and SCR-28.html): the one secondary button, drawn the same in all four places
 * (the header of SCR-12, the card of every preview, the file help's details and the whole-file refusal page), and the notice each state needs. It decides nothing: the state is `useCustomerListDownload`'s.
 *
 * While the list is prepared the button is **disabled and busy** with a spinner and says "Preparing the list" (`Button loading`); a disabled button gives up focus, so when the answer arrives focus is put back on it
 * (only if it was not moved elsewhere in the meantime). On the preview's card the label follows the state: "Download again" after a download, "Try again" after a failure.
 */

export interface CustomerListDownloadButtonProps {
  readonly download: CustomerListDownloadState;
  readonly place: DownloadPlace;
  /** The id of the line that describes the button (SCR-12's note under the Search box). */
  readonly describedBy?: string;
  readonly className?: string;
}

function labelOf(state: CustomerListDownload, place: DownloadPlace): string {
  if (state.step === 'preparing') return PREPARING_LABEL;
  if (place !== 'card') return DOWNLOAD_LABEL;
  if (state.step === 'downloaded') return DOWNLOAD_AGAIN;
  return state.step === 'failed' ? TRY_AGAIN : DOWNLOAD_LABEL;
}

export function CustomerListDownloadButton({ download, place, describedBy, className }: CustomerListDownloadButtonProps) {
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
      {labelOf(state, place)}
    </Button>
  );
}

export interface CustomerListDownloadNoticeProps {
  readonly state: CustomerListDownload;
  readonly place: DownloadPlace;
}

/**
 * The notice of a finished download, or nothing: Downloaded (a polite status: on the list page and the preview's card the file's name and what it holds; on the refusal page and in the file help only the line that says what
 * it holds and that it is the template, with no title), Failed (an alert) and Portal busy (an info status, the server's 503 with Retry-After).
 */
export function CustomerListDownloadNotice({ state, place }: CustomerListDownloadNoticeProps) {
  if (state.step === 'downloaded') {
    if (place === 'help' || place === 'refusal') {
      return (
        <Notice tone="success" role="status">
          {templateLine(state.count)}
        </Notice>
      );
    }
    return (
      <Notice tone="success" title={downloadedTitle(state.fileName)} role="status">
        {place === 'card' ? cardDownloadedBody(state.count) : listDownloadedBody(state.count)}
      </Notice>
    );
  }
  if (state.step === 'failed') {
    return (
      <Notice tone="danger" title={FAILED_TITLE} role="alert">
        {place === 'card' ? CARD_FAILED_BODY : LIST_FAILED_BODY}
      </Notice>
    );
  }
  if (state.step === 'busy') {
    return (
      <Notice tone="info" title={BUSY_TITLE} role="status">
        {BUSY_BODY}
      </Notice>
    );
  }
  return null;
}

/** What the details "What the file must look like" add after the table (AQP-585 AC-8; mock-up SCR-28.html): the button, a notice if it failed, and the line that says the current list is also the template. */
export function CustomerListHelpDownload({ download }: { readonly download: CustomerListDownloadState }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-s-3">
        <CustomerListDownloadButton download={download} place="help" />
      </div>
      <CustomerListDownloadNotice state={download.state} place="help" />
      <p className="text-label text-ink-2">{HELP_TEMPLATE_LINE}</p>
    </>
  );
}
