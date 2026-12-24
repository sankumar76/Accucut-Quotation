import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { cn } from '@/lib/cn';
import type { RevertRefusals } from '@/lib/config/revert-preview-client';

import {
  andMoreLine,
  fieldWithoutRateRow,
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
 * The refusal groups of the revert dialog, before the password (CR-03, AQP-674 C3-5; AC-C35-2; ux-spec 0.88 item 3; ADR-022 Addendum 1 point 5). A group is drawn only when its `total` is above 0, lists the rows the server
 * sent (at most 10, in name order) by name and count only, and ends with "and N more" when `total` is larger than the rows. A row is a name the Admin typed, or the letter and label of a field: never a value (NFR-002).
 */

interface GroupProps {
  readonly heading: string;
  readonly line: string;
  readonly total: number;
  readonly rows: ReadonlyArray<string>;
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
          <li key={row}>{row}</li>
        ))}
      </ul>
      {more > 0 ? <p className="text-ink-2">{andMoreLine(more)}</p> : null}
    </section>
  );
}

export function RefusedDetails({ refusals }: { readonly refusals: RevertRefusals }) {
  const { materialsInUse, nameCollisions, fieldsWithoutRate } = refusals;
  return (
    <>
      <Group heading={MATERIALS_IN_USE_HEADING} line={MATERIALS_IN_USE_LINE} total={materialsInUse.total} rows={materialsInUse.rows.map((row) => materialInUseRow(row.name, row.openEstimates))} />
      <Group heading={NAME_COLLISIONS_HEADING} line={NAME_COLLISIONS_LINE} total={nameCollisions.total} rows={nameCollisions.rows.map((row) => nameCollisionRow(row.list, row.name))} />
      <Group heading={FIELDS_WITHOUT_RATE_HEADING} line={FIELDS_WITHOUT_RATE_LINE} total={fieldsWithoutRate.total} rows={fieldsWithoutRate.rows.map((row) => fieldWithoutRateRow(row.letter, row.label))} />
    </>
  );
}
