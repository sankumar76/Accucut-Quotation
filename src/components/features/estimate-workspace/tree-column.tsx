'use client';

import { GitBranch } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { FirstOpenFailure } from '@/components/shared/first-open-failure';
import { Icon } from '@/components/shared/icon';
import { useFirstOpen } from '@/components/shared/use-first-open';
import { useViewport } from '@/components/shared/use-viewport';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { EARLY_INTENT_ATTRIBUTE } from '@/lib/ui/early-intent';

import { closeFocusTarget } from './close-focus-target';
import { TREE_HIDE } from './estimate-texts';
import { PART_FORM_TITLE_ID } from './field-ids';
import { leaveAsking } from './leave-asking';
import { createRowPresses, rowPressOf, type RowPress } from './row-press';
import type { PartsTreeDrawerProps } from './parts-tree-drawer';
import { LazyTreeResizeHandle, LazyTreeWidthMenu } from './tree-resize-slots';
import { TREE_COLUMN_ID, useMounted, type TreeWidth } from './use-tree-width';

export interface TreeColumnProps {
  /** The words of the button that shows the tree on a phone and on a tablet while the panel is closed: `TreeButtonLabel`, which names the open part. */
  readonly label: ReactNode;
  /** The tree's live region: the width controls say a reset there. */
  readonly announce: (text: string) => void;
  /** Chooses a part, called by `open` before the drawer closes. Absent where the rows choose themselves (the review's rows are links). */
  readonly select?: (id: string) => void;
  /** Enter on a part: its form takes the focus. On a phone the drawer closes first, and the focus goes to the form when it has. */
  readonly onOpenPart: () => void;
  /** The width of the column and what changes it (AQP-426): from 1024 px, in the browser, the column has its resize handle and the head its "Tree width" button. */
  readonly resize: TreeWidth;
  /** True once the part form has shown (or there is no part to show it for): only then are the handle's and the menu's code fetched, so it never competes with the form's. Their places are kept meanwhile. */
  readonly controlsReady: boolean;
  /** The panel beside or above the form, with the "Tree width" button for its head from 1024 px (`undefined` below). `open` is what a press on a part calls. */
  readonly renderPanel: (column: { readonly headAction: ReactNode | undefined; readonly open: (id: string, byKeyboard: boolean) => void }) => ReactNode;
  /** The panel in the phone drawer, which is a surface of its own: `open` closes the drawer and hands the focus on. */
  readonly renderDrawerPanel: (column: { readonly open: (id: string, byKeyboard: boolean) => void }) => ReactNode;
  /** Classes for the column from 1024 px, where the page lays it out (the Engineer's flex row, the review's grid). */
  readonly desktopClassName?: string;
  /** The tablet's panel closes when a part is chosen (the review, DEF-174 slice 3b: the form is then in view, as after the drawer on a phone). The Engineer's panel stays open, as the person left it. */
  readonly collapseOnOpen?: boolean;
  /** The rows are links that the page follows itself (the review's), not buttons that call `open`: a press with the primary button on a row's own link (`data-row-link`; the row's other links, such as the cost details, leave the page and are not it) is noted, and the tablet's panel or the phone's drawer closes once the row has really been chosen (see `openRowKey`). */
  readonly rowLinks?: boolean;
  /** The open row (its number), for `rowLinks`: the column closes after a row press once this has become the pressed row. */
  readonly openRowKey?: string | null;
  /** Asked once when the column has mounted: true if the person pressed a stand-in for the phone's "Parts tree" button before the column's code arrived, so the drawer opens as if it had been the real button (QLT-05). */
  readonly takePressBeforeArrival?: () => boolean;
  /** Called once the tablet's panel has collapsed after a row was chosen (`collapseOnOpen`): the page moves what the collapse left under a sticky bar into view (the review's form block, DL-594 (2b)). */
  readonly afterCollapse?: () => void;
  /** Classes for the box that holds the panel (the review's panel is sticky, so the box must be as tall as the column). */
  readonly panelClassName?: string;
}

/** A mark that is set by a press and taken once by the effect that follows it. A closure, not a ref, so the `open` handed to the panels does not read a ref during render. */
function createFlag(): { readonly set: () => void; readonly take: () => boolean } {
  let marked = false;
  return {
    set: () => {
      marked = true;
    },
    take: () => {
      const was = marked;
      marked = false;
      return was;
    },
  };
}

/** The row whose title should take the focus once it is on screen (QLT-20): kept until that row is the open one. A closure, not a ref, so nothing reads a ref during the render. */
function createTitleWish(): { readonly want: (row: string) => void; readonly peek: () => string | null; readonly drop: () => void } {
  let row: string | null = null;
  return {
    want: (next) => {
      row = next;
    },
    peek: () => row,
    drop: () => {
      row = null;
    },
  };
}

const DRAWER_FAILURE_ID = 'parts-tree-first-open-failure';
const DRAWER_FAILURE_MESSAGE = 'The parts tree did not open. Check your connection and try again.';

/** The drawer's code: a bare `import()` behind a type-only import above, so a failed request can be tried again and none of it is in the first load (AQP-188, NFR-009, ADR-016 E1). */
const loadDrawer = () => import('./parts-tree-drawer').then((module) => module.PartsTreeDrawer);

/** The part a press in the drawer chose, kept until the drawer has closed and the focus is placed. A closure, not a ref, so the `open` handed to the panels is not a function that reads a ref during the render. */
function createCloseFocus(): { readonly set: (next: { readonly id: string; readonly byKeyboard: boolean }) => void; readonly take: () => { readonly id: string; readonly byKeyboard: boolean } | null } {
  let opened: { readonly id: string; readonly byKeyboard: boolean } | null = null;
  return {
    set: (next) => {
      opened = next;
    },
    take: () => {
      const taken = opened;
      opened = null;
      return taken;
    },
  };
}

/**
 * The parts tree where it belongs at each width (STORY-05.02 AC-9; UX spec SCR-05 "Responsive"), for the Engineer's workspace and the Lead's and the Admin's review (DEF-174 slice 3b): from 1024 px a persistent panel
 * beside the form; from 768 px a collapsible panel that the "Parts tree" button shows and hides; below 768 px that button opens the tree as a left drawer (`PartsTreeDrawer`) with a scrim and a focus trap. The tree is one
 * component in one place at a time, so its ids and roles are never in the page twice. What the tree holds survives the panel closing, because the tree's state lives in the page that renders this, not in the drawer.
 *
 * The drawer is not in the first load (AQP-188, ADR-016 E1): its code is fetched on the first press of the button, through the loader every overlay uses (`useFirstOpen`), and stays mounted afterwards. The button is
 * plain and owns `open`; a press before the page was interactive is kept (`data-early-intent`). Nothing of the drawer is requested at 768 px or wider. This file holds no figure and takes none (NFR-002): the panels are elements.
 */
export function TreeColumn({ label, announce, select, onOpenPart, resize, controlsReady, renderPanel, renderDrawerPanel, desktopClassName = 'lg:w-(--tree-w) lg:shrink-0', panelClassName, collapseOnOpen = false, rowLinks = false, openRowKey = null, takePressBeforeArrival, afterCollapse }: TreeColumnProps) {
  const viewport = useViewport();
  // The handle and the button are drawn from 1024 px and only once the page is in the browser: the server assumes `desktop`, and a separator it drew would be announced at the wrong size on a phone (UX-AC-15.11).
  const resizable = useMounted() && viewport === 'desktop';
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerButton = useRef<HTMLButtonElement>(null);
  // Enter or a tap on a part in the drawer closes it, and the focus then goes to the form, not back to the "Parts tree" button: to its first field after Enter, to the form's title after a tap (no keyboard for a finger).
  const [closeFocus] = useState(createCloseFocus);
  const first = useFirstOpen<PartsTreeDrawerProps>({ id: 'parts-tree', load: loadDrawer, onOpen: () => setDrawerOpen(true) });
  // Once, when the column has mounted: the press it replays was made before it existed.
  const replayed = useRef(false);
  useEffect(() => {
    if (replayed.current) return;
    replayed.current = true;
    if (takePressBeforeArrival?.() === true && viewport === 'phone') first.activate(false);
  }, [takePressBeforeArrival, viewport, first]);
  // The panel has collapsed after a row was chosen: the layout has moved under the person, so the page is asked to bring its form block clear of the sticky bars (after the frame in which the collapse is drawn).
  const [collapsed] = useState(createFlag);
  const scrollAfterCollapse = useRef(afterCollapse);
  useEffect(() => {
    scrollAfterCollapse.current = afterCollapse;
  });
  useEffect(() => {
    if (panelOpen || !collapsed.take()) return;
    const frame = window.requestAnimationFrame(() => scrollAfterCollapse.current?.());
    return () => window.cancelAnimationFrame(frame);
  }, [panelOpen, collapsed]);
  const open = (id: string, byKeyboard: boolean): void => {
    select?.(id);
    if (viewport === 'phone') {
      closeFocus.set({ id, byKeyboard });
      setDrawerOpen(false);
    } else {
      if (collapseOnOpen && viewport === 'tablet') {
        collapsed.set();
        setPanelOpen(false);
      }
      onOpenPart();
    }
  };
  // A row's own link (`rowLinks`, the review's) is followed by the page itself, so nothing here may take it away before its own handling has run (the panel unmounted during the press made the browser load the address in full,
  // QLT-01). The press is only NOTED on the window in the capture phase (no state change, nothing unmounts), and the column closes after the row has really been chosen (ux-expert, DL-594 note (4)): when the open row becomes
  // the pressed one, or, for a press of the row that is already open, when the link's own handling is done (the bubble phase, which a press the leave guard took over never reaches: "Keep editing" leaves everything open).
  const [presses] = useState(createRowPresses);
  const [titleWish] = useState(createTitleWish);
  const phone = viewport === 'phone';
  /** A press chose a row: the drawer closes (below 768 px the form's title is to take the focus once that row is on screen, if the focus is still free), or the panel collapses. */
  const openByPress = (press: RowPress): void => {
    if (phone) titleWish.want(press.row);
    open(press.id, false);
  };
  // The title takes the focus only while the focus is on the "Parts tree" button or on the page itself, never from a field and never while it is still in the closing drawer (ux-expert, QLT-20).
  const placeTitleFocus = (): void => {
    const row = titleWish.peek();
    if (row === null || row !== latest.current.openRowKey) return;
    const active = document.activeElement;
    if (active instanceof Element && active.closest('[role="dialog"]') !== null) return;
    titleWish.drop();
    if (active === null || active === document.body || active === drawerButton.current) document.getElementById(PART_FORM_TITLE_ID)?.focus();
  };
  const latest = useRef({ openByPress, openRowKey, phone, placeTitleFocus });
  useEffect(() => {
    latest.current = { openByPress, openRowKey, phone, placeTitleFocus };
  });
  useEffect(() => {
    if (!rowLinks) return;
    let task: number | undefined;
    const note = (event: MouseEvent): void => {
      // "Keep editing" leaves everything as it was: the press the guard took over is forgotten, so it cannot fire later when the open row next becomes that row by another route (QLT-18).
      if (event.target instanceof Element && event.target.closest('[data-leave-keep]') !== null) presses.clear();
      const press = rowPressOf(event, window.location.href);
      presses.note(press);
      // Below 768 px the drawer closes one task after this press has been dispatched: the link has handled it by then, and a row whose read is held, or one the guard took over, no longer leaves a modal drawer over the form. The
      // guard's own state is read when that task runs (it is set in the task of the press, before the saves settle and before its dialog is drawn): while it is asking, the drawer stays (QLT-20).
      if (press === null || !latest.current.phone) return;
      window.clearTimeout(task);
      task = window.setTimeout(() => {
        const closing = presses.afterDispatch(leaveAsking.get());
        if (closing !== null) latest.current.openByPress(closing);
      }, 0);
    };
    const escape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && leaveAsking.get()) presses.clear();
    };
    // From 768 px: a press of the row that is already open is done when the link's own handling is (the bubble phase, which a press the leave guard took over never reaches).
    const settle = (): void => {
      if (latest.current.phone) return;
      const press = presses.settled(latest.current.openRowKey);
      if (press !== null) latest.current.openByPress(press);
    };
    // The guard stopped asking ("Leave without saving"): the press it kept closes the drawer, though the open row may not have changed. "Keep editing" has forgotten it already.
    const stopListening = leaveAsking.subscribe(() => {
      if (leaveAsking.get() || !latest.current.phone) return;
      const closing = presses.guardEnded();
      if (closing !== null) latest.current.openByPress(closing);
    });
    window.addEventListener('click', note, true);
    window.addEventListener('click', settle);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.clearTimeout(task);
      stopListening();
      window.removeEventListener('click', note, true);
      window.removeEventListener('click', settle);
      window.removeEventListener('keydown', escape, true);
    };
  }, [rowLinks, presses]);
  useEffect(() => {
    const press = presses.arrived(openRowKey);
    if (press !== null) latest.current.openByPress(press);
    else latest.current.placeTitleFocus();
  }, [openRowKey, presses]);
  // The button's place is held from the first paint at 1024 px and wider (the server draws the desktop shape): a box, then the button in it once the form has shown (DL-391 (1)).
  const headAction = viewport === 'desktop' ? <LazyTreeWidthMenu resize={resize} announce={announce} ready={resizable && controlsReady} /> : undefined;

  if (viewport === 'phone') {
    const Drawer = first.Overlay;
    return (
      <>
        <div className="relative">
          <Button
            ref={drawerButton}
            variant="secondary"
            className="w-full justify-start"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            aria-busy={first.pending || undefined}
            aria-describedby={first.failed ? DRAWER_FAILURE_ID : undefined}
            {...{ [EARLY_INTENT_ATTRIBUTE]: 'parts-tree' }}
            onClick={(event) => first.activate(event.detail === 0)}
          >
            {label}
          </Button>
          {first.failed ? <FirstOpenFailure id={DRAWER_FAILURE_ID} message={DRAWER_FAILURE_MESSAGE} align="left" /> : null}
        </div>
        {Drawer === null ? null : (
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            onCloseAutoFocus={(event) => {
              // Radix has no trigger to return focus to, so the button gets it back here, unless a part was chosen: then the form takes it (after Enter its first field, here; after a tap its title, which the drawer asks for with the id this returns).
              event.preventDefault();
              const opened = closeFocus.take();
              if (opened === null) {
                drawerButton.current?.focus();
                return null;
              }
              // The review draws the form's title above the form (not inside it), so the helper that looks for it inside the part's form would never find it: the title takes the focus here (DL-594 (2a), QLT-20).
              if (rowLinks) {
                // Back on the button first, never on the page, but only when the focus is lost: the row's arrival may have put it on the title already, and it is not taken from there (DEF-240). Then on the title if the row is
                // already on screen and nothing else has taken the focus (otherwise the arrival of the row does it).
                if (closeFocusTarget(document.activeElement, document.body) === 'button') drawerButton.current?.focus();
                latest.current.placeTitleFocus();
                return null;
              }
              if (!opened.byKeyboard) return opened.id;
              onOpenPart();
              return null;
            }}
          >
            {renderDrawerPanel({ open })}
          </Drawer>
        )}
      </>
    );
  }

  return (
    <div id={TREE_COLUMN_ID} className={cn('relative flex min-w-0 flex-col gap-s-3', desktopClassName)}>
      {viewport === 'tablet' ? (
        <Button variant="secondary" className="justify-start" aria-expanded={panelOpen} aria-controls="parts-tree-panel" onClick={() => setPanelOpen((current) => !current)}>
          {panelOpen ? (
            <>
              <Icon icon={GitBranch} />
              {TREE_HIDE}
            </>
          ) : (
            label
          )}
        </Button>
      ) : null}
      {viewport === 'desktop' || panelOpen ? (
        <div id="parts-tree-panel" className={cn('min-w-0', panelClassName)}>
          {renderPanel({ headAction, open })}
        </div>
      ) : null}
      {/* Outside the panel and after it, so the handle is next in the tab order after the tree's last control, and is not inside anything that scrolls or clips (UX-AC-15.2). */}
      {resizable ? <LazyTreeResizeHandle resize={resize} announce={announce} ready={controlsReady} /> : null}
    </div>
  );
}
