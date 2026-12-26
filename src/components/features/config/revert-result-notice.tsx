'use client';

import { useEffect, useRef } from 'react';

import { Notice } from '@/components/shared/notice';
import { Button } from '@/components/ui/button';
import type { RevertedCheckpoint } from '@/lib/config/checkpoints-client';

import {
  countsLine,
  ESTIMATES_UNCHANGED,
  LIST_LABELS,
  MASTERS_ONLY_LINE,
  MASTERS_RESTORED_LINE,
  resultEstimateSentences,
  revertedTitle,
  UNDO_AFTER,
  UNDO_AFTER_CONFIGURATION_ONLY,
  UNDO_LINK,
  UNDO_QUESTION,
} from './revert-texts';

/**
 * The success notice after a revert (CR-03, AQP-674 C3-5; AC-C35-3, AC-C35-4; ux-spec 0.88 SCR-21 item 4): a polite status at the top that says where the configuration is now, the revert's own counts (counted again inside
 * it, so they can differ from the dialog's estimate counts by a Calculate made in between), and the **Undo this revert** link, which opens the same revert dialog for the automatic checkpoint. A configuration only
 * revert has no counts. **Counts only**: no rate, price, formula or figure (NFR-002). Focus moves to it when it appears, because the button that opened the dialog may be gone.
 */

export interface RevertedNoticeViewProps {
  readonly name: string;
  /** The configuration version the screen showed as current when the revert was made: it is the one that stays when the revert made no version. */
  readonly baseVersion: number;
  readonly result: RevertedCheckpoint;
  readonly onUndo: (byKeyboard: boolean) => void;
  readonly undoPressed: boolean;
}

/** The body of the notice, as markup with no hook, so it is tested as static markup. */
export function RevertedNoticeBody({ name, baseVersion, result, onUndo, undoPressed }: RevertedNoticeViewProps) {
  const madeVersion = result.configuration !== null;
  const { masters, estimates } = result;
  // The revert's answer may carry no estimate counts (the server wires them later): the constant sentence is true for every revert of a checkpoint with master data, the count sentences follow only when they are known.
  const sentences = estimates === null ? [] : resultEstimateSentences(estimates);
  return (
    <Notice tone="success" title={revertedTitle(name, result.configuration?.version ?? baseVersion, madeVersion)}>
      {masters === null ? null : (
        <>
          <span className="block">{madeVersion ? MASTERS_RESTORED_LINE : MASTERS_ONLY_LINE}</span>
          <ul className="my-s-1 flex list-disc flex-col gap-s-1 pl-s-5">
            {LIST_LABELS.map(([key, label]) => (
              <li key={key}>{countsLine(label, masters[key])}</li>
            ))}
          </ul>
          <span className="block">{[ESTIMATES_UNCHANGED, ...sentences].join(' ')}</span>
        </>
      )}
      <span className="mt-s-2 block">
        {UNDO_QUESTION}
        <Button variant="ghost" className="inline-flex px-s-1 underline" data-action="undo" aria-haspopup="dialog" {...(undoPressed ? ({ 'aria-busy': true } as const) : {})} onClick={(event) => onUndo(event.detail === 0)}>
          {UNDO_LINK}
        </Button>
        {result.scope === 'configuration-only' ? UNDO_AFTER_CONFIGURATION_ONLY : UNDO_AFTER}
      </span>
    </Notice>
  );
}

export function RevertedNoticeView(props: RevertedNoticeViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const { result } = props;
  useEffect(() => {
    box.current?.focus();
  }, [result]);
  return (
    <div ref={box} tabIndex={-1} className="rounded-md outline-none">
      <RevertedNoticeBody {...props} />
    </div>
  );
}
