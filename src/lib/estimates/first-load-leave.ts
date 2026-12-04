import { registerLeaveGuard, type LeaveRequest } from './leave-registry';
import type { SaveGate } from './save-gate';

/**
 * What stands in for the estimate page's leave guard until the guard's code has arrived, or when it never does (DEF-178, DL-555; STORY-05.08 AC-4). The guard (`leave-guard.tsx`) is a separate script fetched after
 * the page is up, and the part form's fields are another, so the fields can be typed into before the guard is there. With no guard registered `askToLeave` answers yes at once, and nothing listens for a closing
 * tab, so what was typed and is not saved would go with no word. This is the small first-load fallback that closes that window, **for the three ways out that do not need the guard's dialog**:
 * - choosing another part and Sign out, which ask through the registry: the saves in flight finish first, and if a value is still unsaved the browser's own `confirm` asks, in the words of the leave dialog;
 * - a reload or a closing tab, which the browser's own prompt answers (`beforeunload`), exactly as the guard's does.
 * The workspace installs it on mount and withdraws it when the guard's code is there: the guard then registers itself and puts its own listeners on, and answers with its dialog. It stays for as long as the
 * guard is not there, so it also holds when the guard's script failed (the existing notice says so as well). It holds no React and no estimate, and imports only the registry.
 */

/** How long a full page load that the person has chosen (Sign out) is let through the browser's prompt, as the guard does (`FULL_LOAD_GRACE_MS` of `leave-guard.ts`, which is not imported: it is a heavy file). */
export const FIRST_LOAD_FULL_LOAD_GRACE_MS = 5_000;

/** What the fallback reads from the page's save gate: the same facts the guard reads, so there is one answer. */
export type FirstLoadGate = Pick<SaveGate, 'isDirty' | 'settle' | 'discardUnsaved'>;

/** The parts of `window` the fallback uses. */
export interface FirstLoadWindow {
  readonly addEventListener: (type: 'beforeunload', listener: (event: Event) => void) => void;
  readonly removeEventListener: (type: 'beforeunload', listener: (event: Event) => void) => void;
  /** The browser's own question: true is "OK" (leave), false is "Cancel" (stay). */
  readonly confirm: (message: string) => boolean;
  readonly setTimeout: (handler: () => void, milliseconds: number) => unknown;
}

export interface FirstLoadLeaveOptions {
  readonly gate: FirstLoadGate;
  readonly win: FirstLoadWindow;
  /** What the `confirm` says. */
  readonly message: string;
}

/** Puts the fallback on the registry and the window. Answers the way to take it off again, which leaves a guard that registered meanwhile in place. */
export function installFirstLoadLeave({ gate, win, message }: FirstLoadLeaveOptions): () => void {
  let letFullLoadThrough = false;

  const go = (request: LeaveRequest): void => {
    if (request.fullLoad === true) {
      // The sign-out that follows is a full page load, which the browser would warn about a second time.
      letFullLoadThrough = true;
      win.setTimeout(() => {
        letFullLoadThrough = false;
      }, FIRST_LOAD_FULL_LOAD_GRACE_MS);
    }
    request.proceed();
  };

  const ask = (request: LeaveRequest): void => {
    // The saves in flight finish first: most of the time that is all that was unsaved, and the person is not asked about work that is already safe.
    void gate.settle().then((clean) => {
      if (clean) {
        go(request);
        return;
      }
      if (win.confirm(message)) {
        // The typing is given up by the person's choice: nothing of it is unsaved from here.
        gate.discardUnsaved();
        go(request);
      } else {
        request.cancel();
      }
    });
  };

  const onBeforeUnload = (event: Event): void => {
    if (letFullLoadThrough || !gate.isDirty()) return;
    event.preventDefault();
    // Some browsers still read `returnValue` to decide whether to show the prompt.
    Reflect.set(event, 'returnValue', '');
  };

  const withdraw = registerLeaveGuard(ask);
  win.addEventListener('beforeunload', onBeforeUnload);
  return () => {
    withdraw();
    win.removeEventListener('beforeunload', onBeforeUnload);
  };
}
