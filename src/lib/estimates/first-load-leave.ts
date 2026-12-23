import { adoptableMark, GUARD_MARK } from './leave-entry-mark';
import { registerLeaveGuard, type LeaveRequest } from './leave-registry';
import { clickFactsOf, otherPageLinkOf } from './leaving-link';
import type { SaveGate } from './save-gate';

/**
 * What stands in for the estimate page's leave guard until the guard's code has arrived, or when it never does (DEF-178, DL-555; STORY-05.08 AC-4). The guard (`leave-guard.tsx`) is a separate script fetched after
 * the page is up, and the part form's fields are another, so the fields can be typed into before the guard is there. With no guard registered `askToLeave` answers yes at once, and nothing listens for a closing
 * tab, so what was typed and is not saved would go with no word. This is the small first-load fallback that closes that window, **for the four ways out that do not need the guard's dialog**:
 * - choosing another part and Sign out, which ask through the registry: the saves in flight finish first, and if a value is still unsaved the browser's own `confirm` asks, in the words of the leave dialog;
 * - a link inside the portal that leads to another page (the menu, the bell, the logo, "Change password"), taken in the capture phase before Next's link sees it, as the guard's listener does (QLT-01); if the person goes,
 *   the same link is pressed again for them, so the router takes them there as it would have;
 * - a reload or a closing tab, which the browser's own prompt answers (`beforeunload`), exactly as the guard's does;
 * - the Back and Forward buttons (DEF-180, AQP-546). A browser does not let a page cancel either, so, as the guard does, while something is unsaved ONE extra history entry of the same address is put on top of the page's own.
 *   Back then lands on the page's own entry, which the router draws again as it is, and the person is asked there: the extra entry is put back at once, so another Back asks as well; "Cancel" stays, "OK" goes two steps back, to the page before. The push cuts off what was forward of the page, so
 *   Forward has nowhere to go while something is unsaved. It is the guard's idea in its smallest form (its history handling, which also keeps a link and a fragment apart, is not copied), and it goes when the guard's code is there.
 * The workspace installs it on mount and withdraws it when the guard's code is there: the guard then registers itself and puts its own listeners on, and answers with its dialog. It stays for as long as the
 * guard is not there, so it also holds when the guard's script failed (the existing notice says so as well). It holds no React and no estimate, and imports only the registry.
 */

/** How long a full page load that the person has chosen (Sign out) is let through the browser's prompt, as the guard does (`FULL_LOAD_GRACE_MS` of `leave-guard.ts`, which is not imported: it is a heavy file). */
export const FIRST_LOAD_FULL_LOAD_GRACE_MS = 5_000;

/** What the fallback reads from the page's save gate: the same facts the guard reads, so there is one answer. */
export type FirstLoadGate = Pick<SaveGate, 'isDirty' | 'settle' | 'discardUnsaved' | 'subscribe'>;

/** The parts of `window` the fallback uses. */
export interface FirstLoadWindow {
  readonly addEventListener: (type: 'beforeunload' | 'popstate', listener: (event: Event) => void) => void;
  readonly removeEventListener: (type: 'beforeunload' | 'popstate', listener: (event: Event) => void) => void;
  /** The browser's own question: true is "OK" (leave), false is "Cancel" (stay). */
  readonly confirm: (message: string) => boolean;
  readonly setTimeout: (handler: () => void, milliseconds: number) => unknown;
  /** Where the page is: a link is taken only when it leads to another page. */
  readonly location: { readonly href: string; readonly origin: string };
  /** The history: the state of the entry the page is on, the extra entry, and the way back one step or two. */
  readonly history: { readonly state: unknown; readonly pushState: (state: unknown, title: string) => void; readonly back: () => void; readonly go: (delta: number) => void };
}

/** The parts of `document` the fallback uses: the capture-phase click listener. */
export interface FirstLoadDocument {
  readonly addEventListener: (type: 'click', listener: (event: Event) => void, capture: boolean) => void;
  readonly removeEventListener: (type: 'click', listener: (event: Event) => void, capture: boolean) => void;
}

export interface FirstLoadLeaveOptions {
  readonly gate: FirstLoadGate;
  readonly win: FirstLoadWindow;
  readonly doc: FirstLoadDocument;
  /** What the `confirm` says. */
  readonly message: string;
}

/** Puts the fallback on the registry and the window. Answers the way to take it off again, which leaves a guard that registered meanwhile in place. */
export function installFirstLoadLeave({ gate, win, doc, message }: FirstLoadLeaveOptions): () => void {
  let letFullLoadThrough = false;
  /** The one request being asked about: a newer one ends it, as the guard does, so the person is never asked twice (QLT-02). */
  let pending: LeaveRequest | null = null;
  /** True while the link the person chose is pressed again for them, so the listener below lets that press through. */
  let pressingAgain = false;
  /** True while the extra history entry is on top of the page's own. One that is there already (the page was reloaded or returned to, with its state kept) and is marked for this page is taken as it is (DL-573). */
  let armed = adoptableMark(win.history.state, win.location.href) !== null;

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

  /** Puts the extra history entry on top of the page's own when something is unsaved and there is none: the same address, and the router's own state with the mark, which the router draws as it is when Back lands on the entry below. */
  const arm = (): void => {
    if (armed || !gate.isDirty()) return;
    const state: unknown = win.history.state;
    win.history.pushState(typeof state === 'object' && state !== null ? { ...state, [GUARD_MARK]: win.location.href } : state, '');
    armed = true;
  };

  const ask = (request: LeaveRequest): void => {
    pending?.cancel();
    pending = request;
    // The saves in flight finish first: most of the time that is all that was unsaved, and the person is not asked about work that is already safe.
    void gate.settle().then((clean) => {
      // A newer request has taken this one's place (and ended it): it is the one that asks.
      if (pending !== request) return;
      pending = null;
      if (clean || !gate.isDirty()) {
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

  const onPopState = (): void => {
    const state: unknown = win.history.state;
    // Only the landing on the page's own entry below the extra one is the person's Back: the router's state is an object without the mark. A fragment entry has no state, and the extra entry has the mark.
    if (!armed || typeof state !== 'object' || state === null || GUARD_MARK in state) return;
    armed = false;
    // Nothing is unsaved and no save is in flight: the press is passed on.
    if (!gate.isDirty()) {
      win.history.back();
      return;
    }
    // The extra entry goes back on BEFORE the question, so another Back asks as well whatever happens to this one (QLT-13). Two steps back from it are the page's own entry and the one before it.
    arm();
    ask({ proceed: () => win.history.go(-2), cancel: () => undefined });
  };

  const onBeforeUnload = (event: Event): void => {
    if (letFullLoadThrough || !gate.isDirty()) return;
    event.preventDefault();
    // Some browsers still read `returnValue` to decide whether to show the prompt.
    Reflect.set(event, 'returnValue', '');
  };

  const onClick = (event: Event): void => {
    // `defaultPrevented` is not read: this listener is in the capture phase on the document, so no handler of the page has run yet and it cannot be set, as with the guard's own click listener (QLT-09).
    if (pressingAgain || !gate.isDirty()) return;
    // Another row of this page is the page's own to ask about (through the registry); only a link to another page is taken here.
    const anchor = otherPageLinkOf(clickFactsOf(event), win.location);
    if (anchor === null) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    ask({
      proceed: () => {
        pressingAgain = true;
        try {
          // The link is an element, which presses itself; it is read as what it is and never assumed.
          const press: unknown = Reflect.get(anchor, 'click');
          if (typeof press === 'function') Reflect.apply(press, anchor, []);
        } finally {
          pressingAgain = false;
        }
      },
      cancel: () => undefined,
    });
  };

  const withdraw = registerLeaveGuard(ask);
  const unsubscribe = gate.subscribe(arm);
  win.addEventListener('beforeunload', onBeforeUnload);
  win.addEventListener('popstate', onPopState);
  doc.addEventListener('click', onClick, true);
  arm();
  return () => {
    // A request still waiting for the saves in flight is ended, so that it never asks once the guard is here (QLT-10).
    pending?.cancel();
    pending = null;
    withdraw();
    unsubscribe();
    win.removeEventListener('beforeunload', onBeforeUnload);
    win.removeEventListener('popstate', onPopState);
    doc.removeEventListener('click', onClick, true);
  };
}
