'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { isCapitalsOnlyChange } from '@/lib/masters/customer-record-form';

import { CHANGE_SHORT_NAME, KEEP_EDITING, LEAVE_CONFIRM, LEAVE_TITLE, leaveBody, shortNameBody, shortNameCapitalsBody, shortNameTitle } from './customer-record-texts';
import { BREAK_LONG_NAMES } from './master-texts';

/**
 * The two confirmations of the customer page (SCR-27): changing the short name (BR-095, DL-741), and leaving the form with unsaved changes. Both are alert dialogs with the safe choice, "Keep editing", focused first;
 * Escape closes them with nothing sent. They hold no state: the page says when they are open.
 */

export interface ShortNameDialogProps {
  readonly open: boolean;
  readonly from: string;
  readonly to: string;
  readonly onKeep: () => void;
  readonly onChange: () => void;
}

export function ShortNameChangeDialog({ open, from, to, onKeep, onChange }: ShortNameDialogProps) {
  const capitalsOnly = isCapitalsOnlyChange(from, to);
  return (
    <AlertDialog open={open} onOpenChange={(next) => (next ? undefined : onKeep())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className={BREAK_LONG_NAMES}>{shortNameTitle(from, to)}</AlertDialogTitle>
          <AlertDialogDescription className={BREAK_LONG_NAMES}>{capitalsOnly ? shortNameCapitalsBody(from, to) : shortNameBody(from, to)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{KEEP_EDITING}</AlertDialogCancel>
          <AlertDialogAction onClick={onChange}>{CHANGE_SHORT_NAME}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface LeaveDialogProps {
  readonly open: boolean;
  readonly name: string;
  readonly onKeep: () => void;
  readonly onLeave: () => void;
}

export function LeaveFormDialog({ open, name, onKeep, onLeave }: LeaveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => (next ? undefined : onKeep())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{LEAVE_TITLE}</AlertDialogTitle>
          <AlertDialogDescription className={BREAK_LONG_NAMES}>{leaveBody(name)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{KEEP_EDITING}</AlertDialogCancel>
          <AlertDialogAction onClick={onLeave}>{LEAVE_CONFIRM}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface CustomerConfirmDialogsProps {
  readonly shortName: ShortNameDialogProps;
  readonly leave: LeaveDialogProps;
}

/** Both confirmations in one module, so the page fetches their code once, the first time either is opened (NFR-009), and holds no overlay in its first load. */
export function CustomerConfirmDialogs({ shortName, leave }: CustomerConfirmDialogsProps) {
  return (
    <>
      <ShortNameChangeDialog {...shortName} />
      <LeaveFormDialog {...leave} />
    </>
  );
}
