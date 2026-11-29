import type { PartItem } from './tree-client';

/**
 * The plain rules of the review's editing island (DEF-131 stage 2T; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7): which figures a row of the tree the island holds has, the address of the chosen row and what to
 * say when the open row was removed by someone else. No component and no request, so each rule is a table in a unit test, and no figure is read here: a figure is only ever carried from the page's rows to the same row.
 */

/**
 * The rows of the tree the island holds (the server's tree, read by `usePartsTree`), each with what the page knows of it, joined **by the row's ID** and never by its place or its number: a row added a moment ago has
 * no row on the page yet (`null`: a dash and no count), and a row that was moved or renumbered keeps its own. A row the page holds but the tree does not (deleted a moment ago) is not in the answer. The tree is the one
 * source of which rows there are, in what order and under which name (a rename shows at once); the page is the source of the figures.
 */
export function joinRows<R extends { readonly id: string }>(items: ReadonlyArray<PartItem>, page: ReadonlyArray<R>): ReadonlyMap<string, R | null> {
  const byId = new Map(page.map((row) => [row.id, row] as const));
  return new Map(items.map((item) => [item.id, byId.get(item.id) ?? null] as const));
}

/**
 * The address of the page with the chosen row in it (`?row=<Sl. No>`, 4.7 (c)): the other parts of the address stay, so a reload and a shared link open the same row. The island writes this with
 * `history.replaceState` and no navigation.
 */
export function addressWithRow(href: string, slNo: string): string {
  const url = new URL(href);
  url.searchParams.set('row', slNo);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Writes the open row into the address of the page, with no navigation and no new history entry (4.7 (c)). **The state is `null`, never the entry's own `history.state`** (DEF-131 stage 2T, QLT-811-01): Next's patched
 * `replaceState` hands a call that carries Next's own state (`__NA`) straight to the browser and never tells the router, so `useSearchParams` kept the old row, the leave guard (which pushes its entry only when the
 * address is the row the router committed last) never armed on the new row, and a Back lost what was typed without asking. A call with no state of its own is recorded as the router's address, with its state added,
 * and the router then commits the row, which the guard is told of (`committed()`).
 */
export function writeRowAddress(env: { readonly location: { readonly href: string }; readonly history: { readonly replaceState: (state: unknown, title: string, url: string) => void } }, slNo: string): void {
  // The address already names the row (a row link took the page there): nothing is written. A write that carries no state is handed to the router, and while the router has a navigation of its own in flight (a second link the
  // leave guard queued behind the first) it would be taken for the address the page is at, and the navigation would never land.
  if (new URL(env.location.href).searchParams.get('row') === slNo) return;
  env.history.replaceState(null, '', addressWithRow(env.location.href, slNo));
}

/** What the open row was when the person last looked at it: enough to say it is gone. */
export interface OpenRow {
  readonly id: string;
  readonly slNo: string;
}

/**
 * Whether the row that was open is gone and nobody here removed it (ED-27): the tree has been read again and the open row is not in it, and it is not one of the rows this person's own delete took. Then the block falls
 * back to the row the tree now offers, and the island says so once. A row that is only renumbered is still there (it is found by its ID), so a move or a delete of another row never says it.
 */
export function removedElsewhere(open: OpenRow | null, tree: ReadonlyArray<PartItem>, ownRemovedIds: ReadonlyArray<string>): boolean {
  if (open === null || tree.length === 0) return false;
  return !tree.some((item) => item.id === open.id) && !ownRemovedIds.includes(open.id);
}

/**
 * The row the island opens because the address names it (a link taken through the leave guard, Back, Forward), or null for "stay where it is" (QLT-811-01): the address names no row of the tree, names the open row, or
 * **something is typed and not saved** (`dirty`). Opening another row unmounts the form that holds the text, so a dirty island keeps its row and puts the row's number back in the address instead.
 */
/**
 * The data a row opened by the router's own navigation starts its form from (DL-496 (4)): the page that navigation drew carries the seed of the row its address names, so the form takes it and reads nothing (the revision rule
 * of the form still applies: a seed whose revision is not the row's is not the start). Another row's seed is none, and a row the island opens itself (an add, a move that renumbers) has none: it is read.
 */
export function seedOpenedBy<S extends { readonly partId: string }>(seed: S | undefined, rowId: string): S | undefined {
  return seed !== undefined && seed.partId === rowId ? seed : undefined;
}

export interface AddressFollow {
  readonly rowParam: string | null;
  /** The address as it was when the island last looked at it (not moved while the guard holds the fields). */
  readonly seenRow: string | null;
  /** The leave guard holds the form's fields: a row's write is owed or it is stepping off its history entry. */
  readonly held: boolean;
  /** A refresh of the page is in flight, or is being drawn: it commits the address it was started with. */
  readonly refreshing: boolean;
  readonly items: ReadonlyArray<{ readonly id: string; readonly slNo: string }>;
  readonly selectedId: string | null;
  /** Something is typed and not saved in the open row (`hasUnsaved`): a save in flight is not that. */
  readonly hasUnsaved: boolean;
}

/**
 * What the island does with the address as it is now: the row it has looked at (`seen`) and the row it opens (`open`, or null for "stay"). **While the guard holds the form's fields the address is not looked at**: it passes
 * through the page's own older entry (the guard's step off its history entry lands there before the router writes the row's address), which is not a row the person chose, and following it would open the row that was
 * there, then the row that was asked for, unmounting the form between. What the address is when the hold ends is followed then, because `seen` was not moved.
 */
export function followAddress({ rowParam, seenRow, held, refreshing, items, selectedId, hasUnsaved }: AddressFollow): { readonly seen: string | null; readonly open: string | null } {
  if (held || rowParam === seenRow) return { seen: seenRow, open: null };
  // An address that arrives with a refresh of the page is not a row the person chose: a `router.refresh()` that commits late writes the address it was started with over the island's own row, and following that would open the
  // neighbour that now has the number (DEF-150 on the island). It is seen, and changes no row.
  if (refreshing) return { seen: rowParam, open: null };
  return { seen: rowParam, open: rowNamedByAddress(rowParam, items, selectedId, hasUnsaved) };
}

export function rowNamedByAddress(rowParam: string | null, items: ReadonlyArray<{ readonly id: string; readonly slNo: string }>, selectedId: string | null, dirty: boolean): string | null {
  if (rowParam === null || dirty) return null;
  const named = items.find((item) => item.slNo === rowParam);
  return named !== undefined && named.id !== selectedId ? named.id : null;
}
