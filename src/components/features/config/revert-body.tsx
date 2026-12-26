import { Notice } from '@/components/shared/notice';
import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { Table } from '@/components/ui/table';
import { cn } from '@/lib/cn';
import { readyShape, type DialogState } from '@/lib/config/revert-dialog-model';
import type { RevertMasterCounts, RevertPreview, RevertRefusals } from '@/lib/config/revert-preview-client';

import {
  CHANGED_LINE,
  CHANGED_TITLE,
  CHANGES_LABEL,
  CHECK_FAILED_LINE,
  CHECK_FAILED_TITLE,
  CHECKING_LINE,
  CONFIG_ONLY_DRAFTS,
  CONFIG_ONLY_LINE,
  CONFIG_ONLY_NOT_TOUCHED,
  CONFIG_ONLY_TITLE,
  copiedLine,
  COUNTS_CAPTION,
  COUNTS_HEADINGS,
  COUNTS_REGION_LABEL,
  LATE_REFUSED_LEAD,
  LEAD_FULL,
  LEAD_MASTERS_ONLY,
  LIST_LABELS,
  lockedEstimatesLine,
  MASTER_COUNTS_LINE,
  noConfigurationChangeLine,
  NOT_PART_LINE,
  NOT_TOUCHED_LINE,
  NOTHING_LEAD,
  NOTHING_MASTERS,
  nothingConfigurationOnly,
  openEstimatesLine,
  REFUSED_LEAD,
  UNCHANGED_LABEL,
  UNDO_DELETED_ALERT,
  UNDO_DELETED_LINE,
  UNDO_LINE,
} from './revert-texts';
import { RefusedDetails } from './revert-refusals';

/**
 * What the revert dialog of SCR-21 draws between its title and its password (CR-03, AQP-674 C3-5; ux-spec 0.88 item 3). Pure markup of the preview's answer: no hook, no Radix part, so each state is tested as static
 * markup. **Counts, names of lists and numbers of versions only**: the preview holds no rate, price, formula or snapshot value (NFR-002), and nothing here asks for one. `RevertLead` is the sentence (or the notice)
 * that the dialog names as its description; `RevertDetails` is what follows it.
 */

export interface RevertBodyProps {
  readonly state: DialogState;
  /** The answered check, when there is one (ready, nothing to revert, refused). */
  readonly preview: RevertPreview | null;
  /** The server's sentence for a check that was refused, or the revert's own refusal. */
  readonly message: string | null;
  /** True for a refusal that came after the password was sent: the words then say it was not checked. */
  readonly afterPassword?: boolean;
}

/** The sentence, or the notice, that opens every state and is the dialog's description. */
export function RevertLead({ state, preview, message, afterPassword = false }: RevertBodyProps) {
  switch (state) {
    case 'checking':
      return <>{CHECKING_LINE}</>;
    case 'check-failed':
      return (
        <Notice tone="danger" title={CHECK_FAILED_TITLE}>
          {CHECK_FAILED_LINE}
        </Notice>
      );
    case 'changed':
      return (
        <Notice tone="warn" role="alert" title={CHANGED_TITLE}>
          {CHANGED_LINE}
        </Notice>
      );
    case 'undo-deleted':
      return (
        <Notice tone="warn" role="alert" title={UNDO_DELETED_ALERT}>
          {UNDO_DELETED_LINE}
        </Notice>
      );
    case 'stopped':
    case 'gone':
      return <Notice tone="danger">{message}</Notice>;
    case 'refused':
      return <>{afterPassword ? LATE_REFUSED_LEAD : REFUSED_LEAD}</>;
    case 'nothing-to-revert':
      return preview !== null && preview.checkpoint.scope === 'configuration-only' ? (
        <Notice tone="info" title={NOTHING_LEAD}>
          {nothingConfigurationOnly(preview.checkpoint.name)}
        </Notice>
      ) : (
        <Notice tone="info" title={NOTHING_LEAD}>
          {NOTHING_MASTERS}
        </Notice>
      );
    case 'ready':
      if (preview === null) return null;
      if (readyShape(preview) === 'configuration-only') {
        return (
          <Notice tone="info" title={CONFIG_ONLY_TITLE}>
            {CONFIG_ONLY_LINE}
          </Notice>
        );
      }
      return <>{readyShape(preview) === 'masters-only' ? LEAD_MASTERS_ONLY : LEAD_FULL}</>;
  }
}

const LIST_CLASSES = 'flex list-disc flex-col gap-s-1 pl-s-5 text-ink-2';

/** The counts, one row per list. A real 0 is written 0; an exchange rate is never added or removed, so its two columns are 0 (the server's counts say so). */
export function CountsTable({ masters }: { readonly masters: RevertMasterCounts }) {
  return (
    <Table regionLabel={COUNTS_REGION_LABEL} caption={COUNTS_CAPTION} className="text-left text-label">
      <thead>
        <tr className="border-b border-border text-ink-2">
          <th scope="col" className="py-s-1 pr-s-2 font-semibold">
            {COUNTS_HEADINGS.list}
          </th>
          <th scope="col" className="px-s-2 py-s-1 text-right font-semibold">
            {COUNTS_HEADINGS.changed}
          </th>
          <th scope="col" className="px-s-2 py-s-1 text-right font-semibold">
            {COUNTS_HEADINGS.added}
          </th>
          <th scope="col" className="py-s-1 pl-s-2 text-right font-semibold">
            {COUNTS_HEADINGS.removed}
          </th>
        </tr>
      </thead>
      <tbody>
        {LIST_LABELS.map(([key, label]) => (
          <tr key={key} className="border-b border-border last:border-b-0">
            <th scope="row" className={cn('py-s-1 pr-s-2 font-normal text-ink', BREAK_LONG_NAMES)}>
              {label}
            </th>
            <td className="px-s-2 py-s-1 text-right tabular-nums">{masters[key].changed}</td>
            <td className="px-s-2 py-s-1 text-right tabular-nums">{masters[key].added}</td>
            <td className="py-s-1 pl-s-2 text-right tabular-nums">{masters[key].removed}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function ConfigurationLine({ preview }: { readonly preview: RevertPreview }) {
  return <li>{preview.configuration === null ? noConfigurationChangeLine(preview.base.version) : copiedLine(preview.configuration.copiedFrom, preview.configuration.newVersion)}</li>;
}

/** A configuration only checkpoint: four lines, no counts and no estimate counts (the preview returns none for this kind). */
function ConfigurationOnlyDetails({ preview }: { readonly preview: RevertPreview }) {
  return (
    <ul className={LIST_CLASSES}>
      <ConfigurationLine preview={preview} />
      <li>{CONFIG_ONLY_NOT_TOUCHED}</li>
      <li>{CONFIG_ONLY_DRAFTS}</li>
      <li>{UNDO_LINE}</li>
    </ul>
  );
}

/** A checkpoint that holds master data: what changes (the configuration line, the counts), what does not (the estimate words), and the undo. */
function MastersDetails({ preview }: { readonly preview: RevertPreview }) {
  const { masters, estimates } = preview;
  const open = estimates === null ? null : openEstimatesLine(estimates);
  const locked = estimates === null ? null : lockedEstimatesLine(estimates);
  return (
    <>
      <section className="flex flex-col gap-s-2">
        <h3 className="font-semibold text-ink">{CHANGES_LABEL}</h3>
        <ul className={LIST_CLASSES}>
          <ConfigurationLine preview={preview} />
          <li>{MASTER_COUNTS_LINE}</li>
        </ul>
        {masters === null ? null : <CountsTable masters={masters} />}
      </section>
      <section className="flex flex-col gap-s-2">
        <h3 className="font-semibold text-ink">{UNCHANGED_LABEL}</h3>
        <ul className={LIST_CLASSES}>
          <li>{NOT_TOUCHED_LINE}</li>
          {open === null ? null : <li>{open}</li>}
          {locked === null ? null : <li>{locked}</li>}
          <li>{NOT_PART_LINE}</li>
        </ul>
      </section>
      <p className="text-ink-2">{UNDO_LINE}</p>
    </>
  );
}

/** What follows the lead: the detail of a ready revert, or the refusal groups. Nothing in the other states. */
export function RevertDetails({ state, preview, refusals = null }: Pick<RevertBodyProps, 'state' | 'preview'> & { readonly refusals?: RevertRefusals | null }) {
  // The groups of a refusal after the password come with the revert's answer (`refusals`), those of a refusal at the check with the check's (QLT-05 of issue 1213).
  if (state === 'refused') {
    const groups = refusals ?? preview?.refusals ?? null;
    return groups === null ? null : <RefusedDetails refusals={groups} />;
  }
  if (preview === null) return null;
  if (state !== 'ready') return null;
  return readyShape(preview) === 'configuration-only' ? <ConfigurationOnlyDetails preview={preview} /> : <MastersDetails preview={preview} />;
}
