'use client';

import { useEffect, useRef, type MutableRefObject } from 'react';

import { focusTargetAfterRemoval } from './redraw-focus';

/**
 * The focus bookkeeping the action buttons of SCR-06 share (WCAG 2.2 SC 2.4.3; DEF-171): where focus goes when the dialog is gone, and what the button does with it when the page is drawn again WITHOUT it.
 *
 * The ref holds the id of the place the press is going to (the button's own id until a press names one). When the button leaves the page with the redraw, its cleanup hands focus to that place if it is drawn, else to the
 * first notice of the order that says what is true now, else the heading (`focusTargetAfterRemoval`). When the redraw the press started is in and the button is STILL drawn (a lost answer, or "Show the new figures"),
 * the press is over and the ref goes back to the button's own id, so a later removal of the button, caused by something else, does not move focus (review QLT-01 of DEF-171). `pending` is the refresh's `isPending`:
 * the redraw is in when it turns false; a button the redraw took away is gone by then and runs its cleanup instead.
 */
export function useRedrawFocus(id: string, pending: boolean): MutableRefObject<string> {
  const focusAfter = useRef<string>(id);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending) focusAfter.current = id;
    wasPending.current = pending;
  }, [pending, id]);

  // The button leaves the page with the page being drawn again, taking the dialog and focus with it: hand focus to the place the person is going to.
  useEffect(
    () => () => {
      if (focusAfter.current !== id) focusTargetAfterRemoval(focusAfter.current)?.focus();
    },
    [id],
  );

  return focusAfter;
}
