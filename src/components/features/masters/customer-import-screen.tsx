'use client';

import { FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef } from 'react';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import type { PreviewRefusal } from '@/lib/masters/customer-import-client';
import type { ImportRefusal } from '@/lib/masters/customer-import-preview';
import { IMPORT_FILE_TOO_LARGE_MESSAGE } from '@/lib/masters/customer-import-limits';

import {
  BUSY_TEXT,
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
  FILE_CARD_TITLE,
  HOW_IT_WORKS,
  HOW_IT_WORKS_TITLE,
  IMPORT_DESCRIPTION,
  IMPORT_STEPS,
  IMPORT_TITLE,
  MALFORMED_UPLOAD_TEXT,
  PREVIEW_BUTTON,
  REFUSED_TITLE,
  REMOVE_FILE,
  SHORT_HINT,
  refusalDetail,
  refusalSentence,
} from './customer-import-texts';
import { fileSizeText, useCustomerImport, type ImportPhase } from './use-customer-import';

/**
 * SCR-28 "Customer import", the first step (STORY-14.02 AC-1, AC-2; ux-spec 0.11.8): choose an `.xlsx`, press Preview import and read what the portal made of it. It sends the file to the preview route and shows the
 * answer; it decides nothing and saves nothing (the confirm is story 14.03). The page is the Admin's alone: the route and the page both refuse another role before this screen is built.
 */

const stepIndex = (phase: ImportPhase): number => (phase.step === 'preview' ? 1 : 0);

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

/** The headings, sheets and columns a refusal points at, as chips (red is what is wrong, plain is only named), with the sentence that explains them and the way on: choose another file. */
function RefusalDetails({ refusal, onChooseAnother }: { readonly refusal: ImportRefusal; readonly onChooseAnother: () => void }) {
  const detail = refusalDetail(refusal);
  const groups = (
    <div className="flex flex-col gap-s-4">
      {detail.groups.map((group) => (
        <div key={group.label || 'chips'} className="flex flex-col gap-s-2">
          {group.label === '' ? null : <p className="font-semibold">{group.label}</p>}
          <ul className="flex flex-wrap gap-s-2">
            {group.chips.map((chip, position) => (
              <li key={`${position}-${chip.text}`}>
                <Badge tone={chip.tone === 'danger' ? 'danger' : 'neutral'}>{chip.text}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {detail.note === null ? null : <p className="text-ink-2">{detail.note}</p>}
    </div>
  );
  return (
    <div className="flex flex-col gap-s-4">
      {detail.groups.length === 0 ? null : detail.title === null ? (
        groups
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{detail.title}</CardTitle>
          </CardHeader>
          <CardContent>{groups}</CardContent>
        </Card>
      )}
      <div>
        <Button variant="secondary" onClick={onChooseAnother}>
          {CHOOSE_ANOTHER_FILE}
        </Button>
      </div>
    </div>
  );
}

/** The text under the drop zone when the server refused the upload itself (too large, or not readable as an upload); the file card shows it as the field's error. */
function uploadProblem(phase: ImportPhase): string | null {
  if (phase.step === 'choose') return phase.problem;
  if (phase.step === 'refused' && phase.refusal.kind === 'too-large') return IMPORT_FILE_TOO_LARGE_MESSAGE;
  if (phase.step === 'refused' && phase.refusal.kind === 'malformed-upload') return MALFORMED_UPLOAD_TEXT;
  return null;
}

export function CustomerImportScreen() {
  const { phase, file, choose, remove, preview } = useCustomerImport();
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const problem = uploadProblem(phase);
  const reading = phase.step === 'reading';
  const showChosen = file !== null && problem === null;
  const noticeShows = phase.step === 'failed' || (phase.step === 'refused' && (phase.refusal.kind === 'file' || phase.refusal.kind === 'busy' || phase.refusal.kind === 'other'));

  // Focus goes to the notice when a check ends without a preview, once for each answer: the phase is a new object for each one, and nothing here runs while the Admin types or chooses.
  useEffect(() => {
    if (noticeShows) document.getElementById(NOTICE_ID)?.focus();
  }, [phase, noticeShows]);

  return (
    <>
      <PageHeader title={IMPORT_TITLE} description={IMPORT_DESCRIPTION} />
      <Steps current={stepIndex(phase)} />
      {phase.step === 'failed' ? (
        <Notice tone="danger" title={COULD_NOT_CHECK_TITLE} focusId={NOTICE_ID}>
          {COULD_NOT_CHECK_TEXT}
        </Notice>
      ) : null}
      {phase.step === 'refused' ? refusalNotice(phase.refusal) : null}
      {phase.step === 'refused' && phase.refusal.kind === 'file' ? (
        <RefusalDetails
          refusal={phase.refusal.refusal}
          onChooseAnother={() => {
            remove();
            input.current?.click();
          }}
        />
      ) : null}
      <Notice tone="warn" title={HOW_IT_WORKS_TITLE}>
        <ul className="list-disc pl-s-5">
          {HOW_IT_WORKS.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </Notice>
      <Card aria-labelledby="import-file-title">
        <CardHeader>
          <CardTitle id="import-file-title">{FILE_CARD_TITLE}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-s-4">
          <div role="group" aria-label="Customer file" className={cn('flex flex-wrap items-center gap-s-4 rounded-lg border border-dashed p-s-4', problem === null ? 'border-border' : 'border-danger')}>
            <Icon icon={FileSpreadsheet} />
            <div className="flex min-w-0 flex-1 flex-col gap-s-1">
              {showChosen ? (
                <>
                  <span className="font-semibold [overflow-wrap:anywhere]">{file.name}</span>
                  <span className="text-label text-ink-2">{fileSizeText(file.size)}</span>
                </>
              ) : (
                <>
                  <span className="font-semibold">{problem === null ? DROP_TITLE : null}</span>
                  {problem === null ? null : (
                    <span id={hintId} role="alert" className="text-danger [overflow-wrap:anywhere]">
                      {problem}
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
                {REMOVE_FILE}
                <span className="sr-only"> {file.name}</span>
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => input.current?.click()}>
                {CHOOSE_FILE}
              </Button>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button variant="secondary" asChild>
            <Link href="/masters/customers">{CANCEL}</Link>
          </Button>
          <span className="flex-1" />
          {file === null ? <span className="text-label text-ink-2">{CHOOSE_FIRST}</span> : null}
          <Button disabled={file === null || reading} {...(reading ? { 'aria-busy': true } : {})} onClick={preview}>
            {reading ? CHECKING_BUTTON : PREVIEW_BUTTON}
          </Button>
        </CardFooter>
      </Card>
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
