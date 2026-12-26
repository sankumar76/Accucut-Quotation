'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

import { useLazyComponent } from '../estimate-workspace/use-lazy-component';

import type { ReviewTreeEditorProps } from './review-tree-editor';
import type { ReviewTreeLockedProps } from './review-tree-locked';

/** The island's code: a bare `import()` behind the type-only import above, so none of it is in the scripts the page names (NFR-009; the budget counts what the HTML names). Asked for as soon as the shell has mounted. */
const loadEditor = () => import('./review-tree-editor').then((module) => module.ReviewTreeEditor);

/** The locked tree's code (DEF-174 slice 3b): the same kind of bare `import()`, for an estimate that cannot be edited. */
const loadLocked = () => import('./review-tree-locked').then((module) => module.ReviewTreeLocked);

/** Nothing to subscribe to: the store only tells the server's draw from the browser's. */
const subscribeNever = (): (() => void) => () => {};

/**
 * A second `<title>` with the page's own words, kept while the page is (DEF-237, AQP-664). A press on a parts-tree row is a soft navigation (`?row=`), and Next.js keys its head by the search as well as the path, so its
 * `<title>` is removed and a new one is mounted, which can arrive later: the tab title was empty in between and the route announcer read the page heading. The page itself is not keyed by the search, so this one stays,
 * and the tab title is never empty. It is drawn in the browser only: the HTML the server sends holds one title. After hydration this one comes first, because React places each new `<title>` before the existing one;
 * after a row pick Next's new one is first again. Both hold the same text, so the order never matters.
 */
function KeptTabTitle({ title }: { readonly title: string }) {
  const inBrowser = useSyncExternalStore(subscribeNever, () => true, () => false);
  return inBrowser ? <title>{title}</title> : null;
}

/** What a shell is given beside its island's props: the page's title as a tab shows it. */
interface TabTitled {
  readonly tabTitle: string;
}

/**
 * The thin shell between the review page and the editing island (DEF-131 stage 2T; UX ruling `lead-admin-edit-inputs-2026-11-27.md` 4.7 (c)). The page draws the read-only tree and the inputs block of the open row on the
 * server (`children`), so the first paint is the one the Lead had before editing existed, with every figure; as soon as the island's code has arrived it takes their place, starting from the same row. If the code does not
 * come the read-only page stays as it was drawn (the first load of this route has no room for a line that says so). The shell holds no figure and no function of the page's: it passes the island its props and nothing else.
 */
export function ReviewEditShell({ children, tabTitle, ...island }: ReviewTreeEditorProps & TabTitled & { readonly children: ReactNode }) {
  const { Component: Editor, gaveUp } = useLazyComponent<ReviewTreeEditorProps>(loadEditor, true);
  // The code is not coming: the first paint's tree is shown at every width, and its dead stand-in buttons are not (QLT-05; SCR-05: when a part does not load the page still works).
  const drawn = gaveUp ? <div data-column-gave-up="" className="contents">{children}</div> : children;
  return (
    <>
      <KeptTabTitle title={tabTitle} />
      {Editor !== null ? <Editor {...island} /> : drawn}
    </>
  );
}

/** The same for an estimate that cannot be edited: the page's server tree and form until the locked tree's code arrives, then the tree in the Engineer's column around the same form (DEF-174 slice 3b). */
export function ReviewLockedShell({ tree, form, tabTitle, ...locked }: Omit<ReviewTreeLockedProps, 'form'> & TabTitled & { readonly tree: ReactNode; readonly form: ReactNode }) {
  const { Component: Locked, gaveUp } = useLazyComponent<ReviewTreeLockedProps>(loadLocked, true);
  const first = (
    <>
      {tree}
      {form}
    </>
  );
  const drawn = gaveUp ? <div data-column-gave-up="" className="contents">{first}</div> : first;
  return (
    <>
      <KeptTabTitle title={tabTitle} />
      {Locked !== null ? <Locked {...locked} form={form} /> : drawn}
    </>
  );
}
