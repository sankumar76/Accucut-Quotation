import type { ReactNode } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { ColumnTag } from '@/components/shared/column-tag';
import { cn } from '@/lib/cn';
import type { RevertRefusals } from '@/lib/config/revert-preview-client';

import {
  andMoreLine,
  FIELDS_WITHOUT_RATE_HEADING,
  FIELDS_WITHOUT_RATE_LINE,
  materialInUseRow,
  MATERIALS_IN_USE_HEADING,
  MATERIALS_IN_USE_LINE,
  nameCollisionRow,
  NAME_COLLISIONS_HEADING,
  NAME_COLLISIONS_LINE,
} from './revert-texts';

/**
 * The refusal groups of the revert dialog, judged before the password is checked (CR-03, AQP-674 C3-5; AC-C35-2; ux-spec 0.88 item 3; ADR-022 Addendum 1 point 5). A group is drawn only when its `total` is above 0, lists the rows the server
 * sent (at most 10, in name order) by name and count only, and ends with "and N more" when `total` is larger than the rows. A row is a name the Admin typed, or a field as its column tag and label (SCR-21 mock-up): never a value (NFR-002).
 */

interface GroupProps {
  readonly heading: string;
  readonly line: string;
  readonly total: number;
  readonly rows: ReadonlyArray<{ readonly key: string; readonly content: ReactNode }>;
}

function Group({ heading, line, total, rows }: GroupProps) {
  if (total <= 0) return null;
  const more = total - rows.length;
  return (
    <section className="flex flex-col gap-s-2">
      <h3 className="font-semibold text-ink">{heading}</h3>
      <p className="text-ink-2">{line}</p>
      <ul className={cn('flex list-disc flex-col gap-s-1 pl-s-5 text-ink', BREAK_LONG_NAMES)}>
        {rows.map((row) => (
          <li key={row.key}>{row.content}</li>
        ))}
      </ul>
      {more > 0 ? <p className="text-ink-2">{andMoreLine(more)}</p> : null}
    </section>
  );
}

export function RefusedDetails({ refusals }: { readonly refusals: RevertRefusals }) {
  const { materialsInUse, nameCollisions, fieldsWithoutRate } = refusals;
  const materialRows = materialsInUse.rows.map((row) => ({ key: row.name, content: materialInUseRow(row.name, row.openEstimates) }));
  const nameRows = nameCollisions.rows.map((row) => ({ key: `${row.list} ${row.name}`, content: nameCollisionRow(row.list, row.name) }));
  const fieldRows = fieldsWithoutRate.rows.map((row) => ({
    key: row.letter,
    content: (
      <>
        <ColumnTag letter={row.letter} />
        {` ${row.label}`}
      </>
    ),
  }));
  return (
    <>
      <Group heading={MATERIALS_IN_USE_HEADING} line={MATERIALS_IN_USE_LINE} total={materialsInUse.total} rows={materialRows} />
      <Group heading={NAME_COLLISIONS_HEADING} line={NAME_COLLISIONS_LINE} total={nameCollisions.total} rows={nameRows} />
      <Group heading={FIELDS_WITHOUT_RATE_HEADING} line={FIELDS_WITHOUT_RATE_LINE} total={fieldsWithoutRate.total} rows={fieldRows} />
    </>
  );
}
