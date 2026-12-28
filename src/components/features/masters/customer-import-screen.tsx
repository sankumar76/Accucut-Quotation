'use client';

import { CircleAlert, File, Folder, Search, Upload, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, type ComponentType } from 'react';

import { useLazyComponent } from '@/components/features/estimate-workspace/use-lazy-component';

import { HeadingChip } from '@/components/shared/heading-chip';
import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { useDelayedSpinner } from '@/components/shared/use-delayed-spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import type { PreviewRefusal } from '@/lib/masters/customer-import-client';
import type { ImportRefusal } from '@/lib/masters/customer-import-preview';
import { IMPORT_FILE_TOO_LARGE_MESSAGE } from '@/lib/masters/customer-import-limits';

import { FileLayoutHelp } from './customer-import-file-help';
import { CustomerImportDownloadNotice, CustomerListHelpDownload } from './customer-import-download-view';
import { CustomerListDownloadButton } from './customer-list-download-view';
import { resetBefore, useCustomerListDownload, type CustomerListDownload, type CustomerListDownloadState } from './use-customer-list-download';
import {
  announcement,
  BACK_TO_CUSTOMERS,
  BUSY_TEXT,
  CANCELLED_TEXT,
  BUSY_TITLE,
  CANCEL,
  CHECKING_BUTTON,
  CHECKING_TEXT,
  CHECKING_TITLE,
  CHOOSE_ANOTHER_FILE,
  CHOOSE_FILE,
  CHOOSE_FIRST,
  COULD_NOT_CHECK_TEXT,
  COULD_NOT_CHECK_TITLE,
  DROP_HINT,
  DROP_TITLE,
  EXPIRED_TEXT,
  EXPIRED_TITLE,
  FILE_CARD_TITLE,
  HOW_IT_WORKS,
  HOW_IT_WORKS_TITLE,
  IMPORT_DESCRIPTION,
  IMPORT_STEPS,
  IMPORT_TITLE,
  MALFORMED_UPLOAD_TEXT,
  OPEN_AUDIT_LOG,
  PREVIEW_BUTTON,
  REFUSED_TITLE,
  REMOVE_FILE,
  RESULT_NOT_SHOWN_TEXT,
  RESULT_NOT_SHOWN_TITLE,
  SHORT_HINT,
  refusalDetail,
  refusalSentence,
  type RefusalGroup,
} from './customer-import-texts';
import type { ConfirmDialogProps } from './customer-import-confirm-dialog';
import { IMPORT_FAILED_TEXT, IMPORT_FAILED_TITLE, OUT_OF_DATE_TEXT, OUT_OF_DATE_TITLE } from './customer-import-confirm-texts';
import type { PreviewViewProps } from './customer-import-preview-view';
import type { ResultViewProps } from './customer-import-result-view';
import { fileSizeText, useCustomerImport, type ImportPhase } from './use-customer-import';

/**
 * SCR-28 "Customer import", the first step (STORY-14.02 AC-1, AC-2; ux-spec 0.11.8 and 0.11.14): choose an `.xlsx`, press Preview import and read what the portal made of it. It sends the file to the preview route and
 * shows the answer; it decides nothing and saves nothing (the confirm is story 14.03). The page is the Admin's alone: the route and the page both refuse another role before this screen is built.
 *
 * A whole-file refusal replaces the file box and "How this import works" with the refusal page: the step list, the notice, the card "What does not match" where one is drawn, and "Choose another file" (0.11.14 part 3).
 */

/** The preview step's code is fetched after the page is up, by a bare `import()` (NFR-009: the page is held to 200 KB of first-load JavaScript, and the Choose step needs none of the six tabs). */
const loadPreviewView = (): Promise<ComponentType<PreviewViewProps>> => import('./customer-import-preview-view').then((module) => module.CustomerImportPreviewView);

/** The password dialog and the result are fetched after the page is up too: the dialog as soon as a preview is shown (it opens on the press of Import), the result when there is one. */
const loadConfirmDialog = (): Promise<ComponentType<ConfirmDialogProps>> => import('./customer-import-confirm-dialog').then((module) => module.CustomerImportConfirmDialog);
const loadResultView = (): Promise<ComponentType<ResultViewProps>> => import('./customer-import-result-view').then((module) => module.CustomerImportResultView);

const stepIndex = (phase: ImportPhase): number => (phase.step === 'result' ? 2 : phase.step === 'preview' ? 1 : 0);

function Steps({ current }: { readonly current: number }) {
  return (
    <ol className="flex flex-wrap gap-s-4 text-body" aria-label="Import steps">
      {IMPORT_STEPS.map((label, index) => (
        <li key={label} {...(index === current ? { 'aria-current': 'step' as const } : {})} className={index === current ? 'font-semibold text-ink' : 'text-ink-2'}>
          <span className="font-mono">{index + 1}</span> {label}
        </li>
      ))}
    </ol>
  );
}

/** The id of the notice that says why the check did not give a preview: focus moves to it when it appears, so a keyboard or screen-reader user is taken to the reason (AC-10). */
const NOTICE_ID = 'import-check-notice';

function refusalNotice(refusal: PreviewRefusal) {
  if (refusal.kind === 'busy') {
    return (
      <Notice tone="info" title={BUSY_TITLE} role="status" focusId={NOTICE_ID}>
        {BUSY_TEXT}
      </Notice>
    );
  }
  if (refusal.kind === 'file') {
    return (
      <Notice tone="danger" title={REFUSED_TITLE} focusId={NOTICE_ID}>
        {refusalSentence(refusal.refusal)}
      </Notice>
    );
  }
  // Any other refusal (a code the screen has no words for) is said in the spec's one sentence, never in the server's title.
  if (refusal.kind === 'other') {
    return (
      <Notice tone="danger" title={COULD_NOT_CHECK_TITLE} focusId={NOTICE_ID}>
        {COULD_NOT_CHECK_TEXT}
      </Notice>
    );
  }
  return null;
}

/**
 * In place of the result when its view did not load (ux-spec 0.94, "Result not shown"): the import is saved, so this is a warning that says where to see it, with no "try again" (a reload would lose the result).
 */
function resultNotShown(onLeave: () => void) {
  return (
    <>
      <Notice tone="warn" title={RESULT_NOT_SHOWN_TITLE} focusId={NOTICE_ID}>
        {RESULT_NOT_SHOWN_TEXT}
      </Notice>
      <div className="flex flex-wrap gap-s-3">
        <Button asChild>
          <Link href="/audit">{OPEN_AUDIT_LOG}</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/masters/customers" onClick={onLeave}>
            {BACK_TO_CUSTOMERS}
          </Link>
        </Button>
      </div>
    </>
  );
}

/** The refusals whose card carries the primary button in its foot (the three header refusals, as drawn); the others have it in a row under the card (or alone). */
const HEADER_REFUSALS: ReadonlyArray<ImportRefusal['code']> = ['IMPORT_HEADING_MISSING', 'IMPORT_HEADING_TWICE', 'IMPORT_COLUMN_UNNAMED'];

/**
 * The refusals that offer the current list beside "Choose another file" (ux-spec 0.11.14 part 8; AQP-585 AC-8): the file's own layout is what is wrong, and the current list is the template that has the right one. Not "too many
 * rows" or "cannot be opened": the template does not help there.
 */
const TEMPLATE_REFUSALS: ReadonlyArray<ImportRefusal['code']> = ['IMPORT_HEADING_MISSING', 'IMPORT_HEADING_TWICE', 'IMPORT_COLUMN_UNNAMED', 'IMPORT_SHEET_MISSING', 'IMPORT_NO_ROWS', 'IMPORT_MERGED_CELLS'];

function ChooseAnotherButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <Button onClick={onClick}>
      <Icon icon={Folder} />
      {CHOOSE_ANOTHER_FILE}
    </Button>
  );
}

/** One labelled chip list: an `h3` and its HeadingChips (0.11.14 part 2, 0.11.15 part 2). */
function ChipGroup({ group }: { readonly group: RefusalGroup }) {
  return (
    <div className="flex flex-col gap-s-2">
      <h3 className="text-body font-semibold text-ink">{group.label}</h3>
      <ul className="flex flex-wrap gap-s-2">
        {group.chips.map((chip, position) => (
          <li key={`${position}-${chip.text}`}>
            <HeadingChip tone={chip.tone}>{chip.text}</HeadingChip>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The page of a whole-file refusal below the notice: the card "What does not match" with its groups (each label an `h3`) and the paragraph, and "Choose another file" as the primary button, in the card's foot for the
 * three header refusals and in a row under the card, or alone, for the others. No file box and no "How this import works" (0.11.14 part 3). In six refusals "Download the current list" is beside the primary button, with
 * the same words and states as elsewhere, and after a download the one line of what the list holds and that it is the template (0.11.14 part 8).
 */
export function RefusalPage({ refusal, onChooseAnother, download }: { readonly refusal: ImportRefusal; readonly onChooseAnother: () => void; readonly download: CustomerListDownloadState }) {
  const detail = refusalDetail(refusal);
  const inFoot = HEADER_REFUSALS.includes(refusal.code);
  const titleId = useId();
  const buttons = (
    <>
      <ChooseAnotherButton onClick={onChooseAnother} />
      {TEMPLATE_REFUSALS.includes(refusal.code) ? <CustomerListDownloadButton download={download} /> : null}
    </>
  );
  return (
    <>
      {detail.title === null ? null : (
        <Card role="region" aria-labelledby={titleId}>
          <CardHeader>
            <CardTitle id={titleId}>{detail.title}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-s-4">
            {detail.groups.map((group) => (
              <ChipGroup key={group.label} group={group} />
            ))}
            {/* The paragraph (the rename guess and the note) comes before the template list, as in the mock-up and 0.11.8 (SQR-583-25). */}
            {detail.note === null ? null : <p>{detail.note}</p>}
            {detail.template === null ? null : <ChipGroup group={detail.template} />}
          </CardContent>
          {inFoot ? <CardFooter>{buttons}</CardFooter> : null}
        </Card>
      )}
      {inFoot ? null : <div className="flex flex-wrap gap-s-3">{buttons}</div>}
      <CustomerImportDownloadNotice state={download.state} place="refusal" />
    </>
  );
}

/** The text under the drop zone when the server refused the upload itself (too large, or not readable as an upload); the file card shows it as the field's error. */
function uploadProblem(phase: ImportPhase): string | null {
  if (phase.step === 'choose') return phase.problem;
  if (phase.step === 'refused' && phase.refusal.kind === 'too-large') return IMPORT_FILE_TOO_LARGE_MESSAGE;
  if (phase.step === 'refused' && phase.refusal.kind === 'malformed-upload') return MALFORMED_UPLOAD_TEXT;
  return null;
}

/** The name of the copy that was downloaded before the import, for the result step's card "If this import was wrong" (AQP-585 AC-8 (d)); none while nothing was downloaded, or the download is under way or failed. */
function downloadedFileName(state: CustomerListDownload): string | null {
  return state.step === 'downloaded' ? state.fileName : null;
}

export function CustomerImportScreen() {
  const { phase, file, choose: chooseFile, remove: removeFile, preview: previewFile, cancel: cancelImport, confirm, openConfirm, closeConfirm, confirmImport, previewAgain } = useCustomerImport();
  // One download of the current list for the whole screen: the file help, the preview's card and the refusal page share it, so what one did is what the others show (story 14.04).
  const download = useCustomerListDownload();
  // The line belongs to the page on which the button was pressed (ux-spec 0.11.18 part 1, Lifetime): it goes back to idle when "Choose another file" is pressed (it removes the file), when a file is chosen, replaced or
  // removed, when Preview import is pressed, and when Cancel import or Back to customers is pressed. A refusal or a preview that comes later never opens with a line, a failure or a busy notice of an earlier page.
  const choose = resetBefore(download.reset, chooseFile);
  const remove = resetBefore(download.reset, removeFile);
  const preview = resetBefore(download.reset, previewFile);
  const cancel = resetBefore(download.reset, cancelImport);
  const { Component: PreviewView, failed: previewViewFailed } = useLazyComponent<PreviewViewProps>(loadPreviewView, phase.step === 'preview');
  const { Component: ConfirmDialog } = useLazyComponent<ConfirmDialogProps>(loadConfirmDialog, phase.step === 'preview');
  // `gaveUp`, not `failed`: `failed` is already true while the second try to load is on its way.
  const { Component: ResultView, gaveUp: resultViewGaveUp } = useLazyComponent<ResultViewProps>(loadResultView, phase.step === 'result');
  const input = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const focusChoose = useRef(false);
  const focusPreviewButton = useRef(false);
  const hintId = useId();
  const whyDisabledId = useId();
  const problem = uploadProblem(phase);
  const reading = phase.step === 'reading';
  // The spinner of the checking button shows only when the check takes longer than 300 ms (SQR-583-11).
  const checkingSlow = useDelayedSpinner(reading);
  const showChosen = file !== null && problem === null;
  const refusedFile = phase.step === 'refused' && phase.refusal.kind === 'file' ? phase.refusal.refusal : null;
  const confirmNotice = phase.step === 'preview' && (confirm.failed || confirm.outOfDate);
  const resultNotDrawn = phase.step === 'result' && ResultView === null && resultViewGaveUp;
  const noticeShows = resultNotDrawn || phase.step === 'failed' || confirmNotice || (phase.step === 'refused' && (phase.refusal.kind === 'file' || phase.refusal.kind === 'busy' || phase.refusal.kind === 'other'));

  // Focus goes to the notice when a check ends without a preview, once for each answer: the phase is a new object for each one, and nothing here runs while the Admin types or chooses.
  // After "Choose another file" the Choose state is back and focus goes to "Choose file"; the file dialog is not opened by itself (0.11.14 part 3).
  useEffect(() => {
    if (noticeShows) document.getElementById(NOTICE_ID)?.focus();
    else if (phase.step === 'choose' && (focusChoose.current || phase.notice === 'cancelled')) {
      focusChoose.current = false;
      chooseButton.current?.focus();
    } else if (phase.step === 'chosen' && focusPreviewButton.current) {
      // After "Preview again" the button that was pressed is gone: focus goes to "Preview import", the next thing the Admin presses (ux-spec 0.60 part 4).
      focusPreviewButton.current = false;
      previewButton.current?.focus();
    }
  }, [phase, noticeShows, confirm.failed, confirm.outOfDate]);

  return (
    <>
      <PageHeader title={IMPORT_TITLE} description={IMPORT_DESCRIPTION} />
      <Steps current={stepIndex(phase)} />
      {/* One polite live region for the whole page, drawn from the first render so that what it says when the preview appears is announced (0.11.8). */}
      <p role="status" className="sr-only">
        {phase.step === 'preview' ? announcement(phase.preview.totals) : ''}
      </p>
      {phase.step === 'choose' && phase.notice === 'cancelled' ? (
        <Notice tone="info" role="status">
          {CANCELLED_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'choose' && phase.notice === 'expired' ? (
        <Notice tone="info" title={EXPIRED_TITLE} role="status">
          {EXPIRED_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'preview' && confirm.failed ? (
        <Notice tone="danger" title={IMPORT_FAILED_TITLE} focusId={NOTICE_ID}>
          {IMPORT_FAILED_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'preview' && confirm.outOfDate ? (
        <Notice tone="warn" title={OUT_OF_DATE_TITLE} role="alert" focusId={NOTICE_ID}>
          {OUT_OF_DATE_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'failed' ? (
        <Notice tone="danger" title={COULD_NOT_CHECK_TITLE} focusId={NOTICE_ID}>
          {COULD_NOT_CHECK_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'refused' ? refusalNotice(phase.refusal) : null}
      {phase.step === 'result' ? (
        ResultView === null ? (
          resultViewGaveUp ? (
            resultNotShown(download.reset)
          ) : (
            <div aria-busy="true" className="flex flex-col gap-s-4">
              <Card className="flex flex-col gap-s-3 p-s-4">
                <Skeleton className="h-s-4 w-full" />
                <Skeleton className="h-s-4 w-full" />
              </Card>
            </div>
          )
        ) : (
          <ResultView
            result={phase.result}
            preview={phase.preview}
            downloadedFileName={downloadedFileName(download.state)}
            onChooseAnother={() => {
              focusChoose.current = true;
              remove();
            }}
          />
        )
      ) : null}
      {phase.step === 'preview' ? (
        PreviewView === null ? (
          <div aria-busy="true" className="flex flex-col gap-s-4">
            {previewViewFailed ? (
              <Notice tone="danger" title={COULD_NOT_CHECK_TITLE}>
                {COULD_NOT_CHECK_TEXT}
              </Notice>
            ) : (
              <Card className="flex flex-col gap-s-3 p-s-4">
                <Skeleton className="h-s-4 w-full" />
                <Skeleton className="h-s-4 w-full" />
              </Card>
            )}
          </div>
        ) : (
          <PreviewView preview={phase.preview} fileName={file?.name ?? 'the file'} fileSize={file === null ? '' : fileSizeText(file.size)} onCancel={cancel} download={download}
            confirm={confirm}
            onImport={openConfirm}
            onPreviewAgain={() => {
              focusPreviewButton.current = true;
              previewAgain();
            }}
            onChooseAnother={() => {
              focusChoose.current = true;
              remove();
            }}
          />
        )
      ) : phase.step === 'result' ? null : refusedFile === null ? (
        <>
          <Notice tone="warn" title={HOW_IT_WORKS_TITLE}>
            <ul className="list-disc pl-s-5">
              {HOW_IT_WORKS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Notice>
          <Card role="region" aria-labelledby="import-file-title">
            <CardHeader>
              <CardTitle id="import-file-title">{FILE_CARD_TITLE}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-s-4">
              <div
                role="group"
                aria-label="Customer file"
                className={cn(
                  // The three states of SCR-28 (SQR-583-33): dashed on white when empty, solid on the grey surface when a file is chosen, solid red on the red surface for a refused file.
                  'flex min-h-[88px] flex-wrap items-center gap-s-3 rounded-md border-2 p-s-3',
                  problem !== null ? 'border-solid border-danger bg-danger-soft' : showChosen ? 'border-solid border-border-strong bg-surface-2' : 'border-dashed border-border-strong bg-surface',
                )}
              >
                {/* The thumb follows the state, as in the mock-up: an upload arrow when empty, a file when chosen, an X for a refused file (SQR-583-27 (a)). */}
                <span className="flex size-[64px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-2 text-ink-2">
                  <Icon icon={showChosen ? File : problem === null ? Upload : X} size="state" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-s-1">
                  {showChosen ? (
                    <>
                      <span className="font-semibold [overflow-wrap:anywhere]">{file.name}</span>
                      <span className="text-label text-ink-2">{fileSizeText(file.size)}</span>
                    </>
                  ) : (
                    <>
                      {problem === null ? (
                        <span className="font-semibold">{DROP_TITLE}</span>
                      ) : (
                        <span id={hintId} role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
                          <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
                          <span className="[overflow-wrap:anywhere]">{problem}</span>
                        </span>
                      )}
                      <span className="text-label text-ink-2">{problem === null ? DROP_HINT : SHORT_HINT}</span>
                    </>
                  )}
                </div>
                <input
                  ref={input}
                  type="file"
                  className="sr-only"
                  tabIndex={-1}
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  aria-label="Customer file"
                  onChange={(event) => {
                    choose(event.target.files?.[0] ?? null);
                    event.target.value = '';
                  }}
                />
                {showChosen ? (
                  <Button variant="secondary" disabled={reading} onClick={remove}>
                    <Icon icon={X} />
                    {REMOVE_FILE}
                    <span className="sr-only"> {file.name}</span>
                  </Button>
                ) : (
                  <Button ref={chooseButton} variant="secondary" onClick={() => input.current?.click()}>
                    <Icon icon={Folder} />
                    {CHOOSE_FILE}
                  </Button>
                )}
              </div>
              <FileLayoutHelp>
                <CustomerListHelpDownload download={download} />
              </FileLayoutHelp>
            </CardContent>
            <CardFooter>
              <Button variant="secondary" asChild>
                <Link href="/masters/customers" onClick={download.reset}>
                  {CANCEL}
                </Link>
              </Button>
              <span className="flex-1" />
              <Button ref={previewButton} disabled={file === null || reading} loading={checkingSlow} {...(reading && !checkingSlow ? { 'aria-busy': true } : {})} {...(file === null ? { 'aria-describedby': whyDisabledId } : {})} onClick={preview}>
                {reading ? null : <Icon icon={Search} />}
                {reading ? CHECKING_BUTTON : PREVIEW_BUTTON}
              </Button>
              {/* After the button, as in the mock-up; the button names it as its description while it is disabled. */}
              {file === null ? (
                <span id={whyDisabledId} className="text-label text-ink-2">
                  {CHOOSE_FIRST}
                </span>
              ) : null}
            </CardFooter>
          </Card>
        </>
      ) : (
        <RefusalPage
          refusal={refusedFile}
          download={download}
          onChooseAnother={() => {
            focusChoose.current = true;
            remove();
          }}
        />
      )}
      {ConfirmDialog !== null && phase.step === 'preview' ? <ConfirmDialog state={confirm} totals={phase.preview.totals} onSubmit={confirmImport} onClose={closeConfirm} /> : null}
      {reading ? (
        <div aria-busy="true" className="flex flex-col gap-s-4">
          <p className="sr-only" role="status">
            Checking {file?.name ?? 'the file'}. This can take a few seconds.
          </p>
          <Notice tone="info" title={CHECKING_TITLE}>
            {CHECKING_TEXT}
          </Notice>
          <Card className="flex flex-col gap-s-3 p-s-4">
            <Skeleton className="h-s-4 w-full" />
            <Skeleton className="h-s-4 w-full" />
            <Skeleton className="h-s-4 w-full" />
          </Card>
        </div>
      ) : null}
    </>
  );
}
