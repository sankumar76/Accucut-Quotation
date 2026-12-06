'use client';

import { useMemo, useState, type ReactNode } from 'react';

import { nodeKindLabel } from '@/lib/estimate/node-kinds';
import type { Completeness } from '@/lib/estimates/tree-client';
import type { CostsView } from '@/server/views/schemas/costs';

import { ReviewTree } from '../estimate-review/review-tree';

import { ReviewTreeColumn, useReviewColumnsWidth } from './review-tree-column';

export interface ReviewTreeLockedProps {
  readonly code: string;
  readonly state: CostsView['state'];
  readonly letters: CostsView['letters'];
  readonly nodes: CostsView['nodes'];
  readonly warned: ReadonlyArray<string>;
  readonly selectedSlNo: string | null;
  /** Each row's status by its ID (slice 1): an input fact the page read, never a figure. Absent when that read failed. */
  readonly completeness?: Readonly<Record<string, Completeness>> | undefined;
  /** The person's ID, which the stored width of the tree is kept under (AQP-426). */
  readonly userId: string;
  /** The open row's inputs block, drawn by the page on the server (read-only): it keeps its place and its form while the tree around it takes the Engineer's shape. */
  readonly form: ReactNode;
}

/**
 * The tree of an estimate that cannot be edited (Approved, Quoted or ignored) where it belongs at each width (DEF-174 slice 3b): the read-only server tree (`ReviewTree`, the same rows as before) inside the Engineer's
 * column (`TreeColumn`: the persistent panel with the Tree width resize from 1024 px, the tablet's button, the phone's drawer). A thin client shell fetches this after the page is up, so none of it is in the first
 * load; the page's own server tree and form are what the first paint shows until it arrives. The island of an estimate that can be edited (`ReviewTreeEditor`) does the same around its own tree.
 */
export function ReviewTreeLocked({ code, state, letters, nodes, warned, selectedSlNo, completeness, userId, form }: ReviewTreeLockedProps) {
  const [resize, mark] = useReviewColumnsWidth(userId);
  const [announcement, setAnnouncement] = useState('');
  const warnedIds = useMemo(() => new Set(warned), [warned]);
  const selected = selectedSlNo === null ? undefined : nodes.find((node) => node.slNo === selectedSlNo);
  return (
    <div ref={mark} className="contents">
      <ReviewTreeColumn
        selected={selected === undefined ? null : { slNo: selected.slNo, name: selected.name, kindLabel: nodeKindLabel(selected, nodes) }}
        resize={resize}
        announce={setAnnouncement}
        controlsReady
        renderTree={({ headAction, framed }) => <ReviewTree code={code} state={state} letters={letters} nodes={nodes} warned={warnedIds} selectedSlNo={selectedSlNo} completeness={completeness} framed={framed} {...(headAction === undefined ? {} : { headAction })} />}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {form}
    </div>
  );
}
