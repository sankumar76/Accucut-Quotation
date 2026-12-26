import { CircleAlert, Info, RotateCcw, TriangleAlert, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { Icon } from '@/components/shared/icon';
import { Notice } from '@/components/shared/notice';
import { SubmitButton } from '@/components/shared/submit-button';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DELETED_CHECKPOINTS_PATH } from '@/lib/config/checkpoint';
import { readyShape, type DialogState, type PrimaryKind, type TitleKind } from '@/lib/config/revert-dialog-model';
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
  OPEN_DELETED,
  openEstimatesLine,
  REFUSED_LEAD,
  REVERT_LABEL,
  REVERTING_LABEL,
  TRY_AGAIN,
  UNCHANGED_LABEL,
  UNDO_DELETED_ALERT,
  UNDO_DELETED_LINE,
  UNDO_HEADING,
  UNDO_LINE,
} from './revert-texts';
import { RefusedDetails } from './revert-refusals';

/**
 * What the revert dialog of SCR-21 draws apart from its frame (CR-03, AQP-674 C3-5; ux-spec 0.88 item 3; the SCR-21 mock-up): the icon beside the title, the words and table of each state, the message of a pause and the
 * main button. No state of its own and no dialog part, so each state is tested as static markup. **Counts, names of lists and numbers of versions only**: the preview holds no rate, price, formula or snapshot value (NFR-002), and nothing here asks for one. `RevertLead` is the sentence (or the notice)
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

const TITLE_ICONS: Readonly<Record<TitleKind, LucideIcon>> = { revert: RotateCcw, refused: TriangleAlert, nothing: Info, 'undo-deleted': TriangleAlert };

/** The icon beside the title, as the mock-up draws it for each kind of title. The words say the same, so it is hidden from a screen reader. */
export function TitleIcon({ kind }: { readonly kind: TitleKind }) {
  return <Icon icon={TITLE_ICONS[kind]} size="large" className="shrink-0" />;
}

const PLACEHOLDER_ROWS = 4;

/** While the portal checks: the status line over grey rows in place of the counts (the mock-up's four rows of three lines). The caller marks its box `aria-busy`. */
function Checking() {
  return (
    <>
      <p role="status">{CHECKING_LINE}</p>
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
        <div key={index} aria-hidden="true" className="flex items-center gap-s-4 border-b border-border p-s-4">
          <Skeleton className="h-s-4 flex-[2]" />
          <Skeleton className="h-s-4 flex-1" />
          <Skeleton className="h-s-4 flex-1" />
        </div>
      ))}
    </>
  );
}

/** The sentence, or the notice, that opens every state and is the dialog's description. */
export function RevertLead({ state, preview, message, afterPassword = false }: RevertBodyProps) {
  switch (state) {
    case 'checking':
      return <Checking />;
    case 'check-failed':
      return (
        <Notice tone="danger" title={CHECK_FAILED_TITLE}>
          {CHECK_FAILED_LINE}
        </Notice>
      );
    case 'changed':
      return (
        <Notice tone="warn" icon={TriangleAlert} role="alert" title={CHANGED_TITLE}>
          {CHANGED_LINE}
        </Notice>
      );
    case 'undo-deleted':
      return (
        <Notice tone="warn" icon={TriangleAlert} role="alert" title={UNDO_DELETED_ALERT}>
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

const LIST_CLASSES = 'flex list-disc flex-col gap-s-2 pl-s-5 text-ink';
const NUMBER_CELL = 'text-right whitespace-nowrap tabular-nums';
const HEADING = 'font-semibold text-ink';

/** The counts, one row per list, in the standard table (the mock-up's `.table`). A real 0 is written 0; an exchange rate is never added or removed, so its two columns are 0 (the server's counts say so). */
export function CountsTable({ masters }: { readonly masters: RevertMasterCounts }) {
  return (
    <Table regionLabel={COUNTS_REGION_LABEL} caption={COUNTS_CAPTION}>
      <TableHeader>
        <TableRow>
          <TableHead>{COUNTS_HEADINGS.list}</TableHead>
          <TableHead className="text-right">{COUNTS_HEADINGS.changed}</TableHead>
          <TableHead className="text-right">{COUNTS_HEADINGS.added}</TableHead>
          <TableHead className="text-right">{COUNTS_HEADINGS.removed}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {LIST_LABELS.map(([key, label]) => (
          <TableRow key={key}>
            <TableHead scope="row" className="bg-transparent text-body tracking-normal text-ink normal-case">
              {label}
            </TableHead>
            <TableCell className={NUMBER_CELL}>{masters[key].changed}</TableCell>
            <TableCell className={NUMBER_CELL}>{masters[key].added}</TableCell>
            <TableCell className={NUMBER_CELL}>{masters[key].removed}</TableCell>
          </TableRow>
        ))}
      </TableBody>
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
      <h3 className={HEADING}>{CHANGES_LABEL}</h3>
      <ul className={LIST_CLASSES}>
        <ConfigurationLine preview={preview} />
        <li>{MASTER_COUNTS_LINE}</li>
      </ul>
      {masters === null ? null : <CountsTable masters={masters} />}
      <h3 className={HEADING}>{UNCHANGED_LABEL}</h3>
      <ul className={LIST_CLASSES}>
        <li>{NOT_TOUCHED_LINE}</li>
        {open === null ? null : <li>{open}</li>}
        {locked === null ? null : <li>{locked}</li>}
        <li>{NOT_PART_LINE}</li>
      </ul>
      <h3 className={HEADING}>{UNDO_HEADING}</h3>
      <p className="text-ink">{UNDO_LINE}</p>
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

/** The pause after too many wrong passwords: a red message under the password field, read out at once. The field is not marked as wrong: nothing that was typed is at fault. */
export function LockedMessage({ message }: { readonly message: string }) {
  return (
    <p role="alert" className="flex items-start gap-s-1 text-label font-semibold text-danger">
      <Icon icon={CircleAlert} size="hint" className="mt-px shrink-0" />
      {message}
    </p>
  );
}

export interface RevertActionButtonProps {
  readonly kind: PrimaryKind;
  /** The revert is under way. */
  readonly pending: boolean;
  readonly emptyPassword: boolean;
  readonly onRetry: () => void;
}

/** The button beside the safe one: Revert, Try again, the link to Deleted checkpoints, or none. */
export function RevertActionButton({ kind, pending, emptyPassword, onRetry }: RevertActionButtonProps) {
  if (kind === 'revert' || kind === 'revert-disabled') {
    return (
      <SubmitButton loading={pending} disabled={kind === 'revert-disabled' || emptyPassword}>
        {pending ? null : <Icon icon={RotateCcw} />}
        {pending ? REVERTING_LABEL : REVERT_LABEL}
      </SubmitButton>
    );
  }
  if (kind === 'try-again') {
    return (
      <Button type="button" onClick={onRetry}>
        <Icon icon={RotateCcw} />
        {TRY_AGAIN}
      </Button>
    );
  }
  if (kind === 'open-deleted') {
    return (
      <Button asChild variant="secondary">
        <Link href={DELETED_CHECKPOINTS_PATH}>{OPEN_DELETED}</Link>
      </Button>
    );
  }
  return null;
}
