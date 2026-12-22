'use client';

import { useSyncExternalStore } from 'react';

import { treeWidthFloor, TREE_WIDTH_TOUCH_QUERY } from '@/lib/ui/tree-width-gestures';

/**
 * The least width of the parts tree for the pointer in use (DL-819 F-1): 300 px on a touch screen from 1024 px, the mouse's least otherwise. Only the resize controls (the handle and the "Tree width" menu) read it, and they
 * load after the page is up, so none of this is in the first load. What is drawn does not wait for it: the style sheet holds the same floor in CSS (`globals.css`, the touch block).
 */

/** Before the browser is asked (the server render), the screen is taken to be a mouse's: the floor is the mouse's. */
export const TREE_TOUCH_SERVER_SNAPSHOT = false;

/** Tells the subscriber when the touch test changes (the window is resized across 1024 px, or the pointer of the device changes), and returns the way to stop. */
export function subscribeToTouch(onChange: () => void): () => void {
  const query = matchMedia(TREE_WIDTH_TOUCH_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Whether the screen is a touch screen from 1024 px right now. */
export const touchSnapshot = (): boolean => matchMedia(TREE_WIDTH_TOUCH_QUERY).matches;

/** The floor for this screen, and for the room the workspace gives (where the room is shorter than the floor needs, the room wins). */
export function useTreeWidthFloor(workspaceWidth: number | null): number {
  const touch = useSyncExternalStore(subscribeToTouch, touchSnapshot, () => TREE_TOUCH_SERVER_SNAPSHOT);
  return treeWidthFloor(touch, workspaceWidth);
}
