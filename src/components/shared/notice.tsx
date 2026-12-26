import { CircleCheck, CircleX, Clock, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Alert, AlertDescription, AlertTitle, type AlertTone } from '@/components/ui/alert';
import { cn } from '@/lib/cn';

import { BREAK_LONG_NAMES } from './break-long-names';
import { Icon } from './icon';

const TONE_ICON: Readonly<Record<AlertTone, LucideIcon>> = {
  info: Info,
  success: CircleCheck,
  warn: Clock,
  danger: CircleX,
};

/** Errors interrupt (`alert`); a saved message is polite (`status`); neutral and amber notices are plain text. */
const TONE_ROLE: Readonly<Record<AlertTone, 'alert' | 'status' | undefined>> = {
  info: undefined,
  success: 'status',
  warn: undefined,
  danger: 'alert',
};

export interface NoticeProps {
  readonly tone: AlertTone;
  /** Bold first line. Optional: a short notice can be one sentence in `children`. */
  readonly title?: string;
  readonly children?: ReactNode;
  /** Another icon than the tone's, where a mock-up draws one (the warning triangle of the revert dialog, SCR-21). */
  readonly icon?: LucideIcon;
  /** Overrides the default live-region role of the tone. `'none'` draws no role at all, for a notice inside a live region that is already in the page (a status inside a status is read twice). */
  readonly role?: 'alert' | 'status' | 'none';
  readonly className?: string;
  /** Lets a script put focus on the notice itself (an error summary does this after a refusal): both are given, or neither. */
  readonly focusId?: string;
}

/**
 * A notice (UX spec section 6.0 "States", STORY-10.02 AC-5): an icon, a thick left border and written text,
 * so an error or a warning is never shown by colour alone. Danger announces itself with `role="alert"` and
 * success with `role="status"`. Every notice wraps an unbroken name (`BREAK_LONG_NAMES`, ux-spec 6.0 "Names wrap"; AQP-275, DEF-030), so no
 * caller adds the class.
 */
export function Notice({ tone, title, children, icon, role, className, focusId }: NoticeProps) {
  const glyph = icon ?? TONE_ICON[tone];
  const liveRole = role === 'none' ? undefined : (role ?? TONE_ROLE[tone]);
  return (
    <Alert tone={tone} role={liveRole} className={cn(BREAK_LONG_NAMES, focusId === undefined ? undefined : 'outline-none', className)} {...(focusId === undefined ? {} : { id: focusId, tabIndex: -1 })}>
      <Icon icon={glyph} className="mt-s-1 shrink-0" />
      <AlertDescription>
        {title === undefined ? null : <AlertTitle>{title}</AlertTitle>}
        {children}
      </AlertDescription>
    </Alert>
  );
}
