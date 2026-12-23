'use client';

import { DOWNLOAD_AGAIN, CARD_FAILED_BODY, cardDownloadedBody, HELP_TEMPLATE_LINE, TRY_AGAIN, templateLine, type ImportDownloadPlace } from './customer-import-download-texts';
import { downloadedTitle, LIST_FAILED_BODY } from './customer-list-download-texts';
import { CustomerListDownloadButton, CustomerListDownloadNotice, type ButtonLabels, type DownloadWords } from './customer-list-download-view';
import type { CustomerListDownload, CustomerListDownloadState } from './use-customer-list-download';

/**
 * What only the import screen (SCR-28) draws of the customer list's download (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.8 and 0.11.14): the words of the card of a preview, of the file help and of the refusal page, and
 * the file help's part. They are kept out of `customer-list-download-view.tsx` because that file is in the first load of the list page (SCR-12, NFR-009), which has no use for them.
 */

/** The button's words on the preview's card: "Download again" after a download, "Try again" after a failure. */
export const AGAIN_LABELS: ButtonLabels = { downloaded: DOWNLOAD_AGAIN, failed: TRY_AGAIN };

/** The card names the file and says to keep the copy; the file help and the refusal page say only what the list holds and that it is the template. */
const IMPORT_WORDS: Readonly<Record<ImportDownloadPlace, DownloadWords>> = {
  card: { downloaded: (fileName, count) => ({ title: downloadedTitle(fileName), body: cardDownloadedBody(count) }), failedBody: CARD_FAILED_BODY },
  help: { downloaded: (_fileName, count) => ({ body: templateLine(count) }), failedBody: LIST_FAILED_BODY },
  refusal: { downloaded: (_fileName, count) => ({ body: templateLine(count) }), failedBody: LIST_FAILED_BODY },
};

export function CustomerImportDownloadNotice({ state, place }: { readonly state: CustomerListDownload; readonly place: ImportDownloadPlace }) {
  return <CustomerListDownloadNotice state={state} words={IMPORT_WORDS[place]} />;
}

/** What the details "What the file must look like" add after the table (AQP-585 AC-8; mock-up SCR-28.html): the button, a notice if it failed, and the line that says the current list is also the template. */
export function CustomerListHelpDownload({ download }: { readonly download: CustomerListDownloadState }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-s-3">
        <CustomerListDownloadButton download={download} />
      </div>
      <CustomerImportDownloadNotice state={download.state} place="help" />
      <p className="text-label text-ink-2">{HELP_TEMPLATE_LINE}</p>
    </>
  );
}
