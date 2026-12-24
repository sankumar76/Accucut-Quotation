'use client';

import { useCallback, useRef, useState } from 'react';

import { SKELETON_DELAY_MS } from '@/components/shared/states';
import { useAfterDelay } from '@/components/shared/use-after-delay';
import { listDeletedCheckpoints, type DeletedCheckpointRow } from '@/lib/config/deleted-checkpoints-client';

import type { ReadStatus } from '../masters/use-read-again';

/**
 * What the Deleted checkpoints view reads from the server (CR-03, AQP-678): the list of the deleted checkpoints. Latest read wins (an older read that answers late is dropped, as in `useCheckpointData`), a failed read
 * keeps what was shown and sets the status to `error`, and the skeleton waits 300 ms when there is something to replace. The first read is started by the screen (`read()`, in an effect), so the status is `loading`
 * from the first render.
 */

export interface DeletedCheckpointsData {
  readonly status: ReadStatus;
  /** The rows of the last good read, newest deleted first, or `null` before the first one. */
  readonly rows: ReadonlyArray<DeletedCheckpointRow> | null;
  readonly showSkeleton: boolean;
  /** Reads the list and settles the status. Sets nothing before the answer: for the first read, whose status is already `loading`. */
  readonly read: () => Promise<void>;
  /** Reads the list again after a change or "Try again": the status goes to `loading` at once. */
  readonly refresh: () => Promise<void>;
}

export function useDeletedCheckpoints(): DeletedCheckpointsData {
  const [rows, setRows] = useState<ReadonlyArray<DeletedCheckpointRow> | null>(null);
  const [status, setStatus] = useState<ReadStatus>('loading');
  // The number of the newest read: an older read that answers late must not replace what a newer one showed.
  const newest = useRef(0);
  const showSkeleton = useAfterDelay(status === 'loading' && rows !== null, SKELETON_DELAY_MS);

  const read = useCallback(async (): Promise<void> => {
    newest.current += 1;
    const mine = newest.current;
    const answer = await listDeletedCheckpoints();
    if (mine !== newest.current) return;
    if (answer.status === 'ok') {
      setRows(answer.value);
      setStatus('ready');
    } else {
      setStatus('error');
    }
  }, []);

  const refresh = useCallback((): Promise<void> => {
    setStatus('loading');
    return read();
  }, [read]);

  return { status, rows, showSkeleton, read, refresh };
}
