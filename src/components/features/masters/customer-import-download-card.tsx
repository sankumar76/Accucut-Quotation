'use client';

import { useId } from 'react';

import { Card } from '@/components/ui/card';

import { AGAIN_LABELS, CustomerImportDownloadNotice } from './customer-import-download-view';
import { CARD_NOTE, CARD_TITLE, cardIntro, type CardTotals } from './customer-import-download-texts';
import { CustomerListDownloadButton } from './customer-list-download-view';
import type { CustomerListDownloadState } from './use-customer-list-download';

/**
 * "Download the current list first" (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.8; DL-735; mock-up SCR-28.html): the card of **every** preview that has something to import (not "Nothing to import"), between "How your file
 * was read" and the tabs, with a top rule in the primary colour so that it stands out. The way back from a wrong import is this copy: import it and the customers the import updated go back to how they were. The first
 * sentence names only what applies (cleared fields, removed numbers, customers brought back); the button is on the right from 768 px and under the text on a phone. Its three states are the download's: Downloaded
 * (a success notice and "Download again"), Failed (a danger notice and "Try again") and Portal busy. It decides nothing and holds no state: the screen's one `useCustomerListDownload` is passed in.
 */

export interface CustomerImportDownloadCardProps {
  readonly totals: CardTotals;
  readonly download: CustomerListDownloadState;
}

export function CustomerImportDownloadCard({ totals, download }: CustomerImportDownloadCardProps) {
  const titleId = useId();
  return (
    <Card role="region" aria-labelledby={titleId} className="border-t-4 border-t-primary">
      <div className="flex flex-wrap items-center gap-s-3 p-s-4 md:p-s-5">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-s-3">
          <h2 id={titleId} className="text-sub font-semibold text-ink">
            {CARD_TITLE}
          </h2>
          <p>{cardIntro(totals)}</p>
          <CustomerImportDownloadNotice state={download.state} place="card" />
          <p className="text-label text-ink-2">{CARD_NOTE}</p>
        </div>
        <CustomerListDownloadButton download={download} labels={AGAIN_LABELS} />
      </div>
    </Card>
  );
}
