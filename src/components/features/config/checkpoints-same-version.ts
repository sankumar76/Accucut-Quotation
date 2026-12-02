import type { CheckpointRow, CurrentVersion } from '@/lib/config/checkpoints-client';

import type { ReadStatus } from '../masters/use-read-again';

/**
 * When SCR-21 says "the fields and formulas have not changed since checkpoint ..." (AQP-528, DL-528 C1). A checkpoint names the latest configuration version and stores none of its own (FR-078), so a second
 * checkpoint of an unchanged version names the same version. The notice shows only when the read is settled (`ready`: not loading, not error, even with the rows of an earlier read still on screen), both the rows and
 * the current version are here, and at least one listed row names the current version. It names the FIRST such row in list order: the list is newest first, so that is the newest, and it is not sorted again. The seed
 * checkpoint counts. It decides nothing about saving: Save stays enabled and the request is the same.
 */

export interface SameVersion {
  readonly name: string;
  readonly number: number;
}

export function sameVersionCheckpoint({
  status,
  rows,
  current,
}: {
  readonly status: ReadStatus;
  readonly rows: ReadonlyArray<CheckpointRow> | null;
  readonly current: CurrentVersion | null;
}): SameVersion | null {
  if (status !== 'ready' || rows === null || current === null) return null;
  const first = rows.find((row) => row.versionNumber === current.number);
  return first === undefined ? null : { name: first.name, number: current.number };
}
