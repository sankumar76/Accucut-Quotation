'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

import { moreShownText, nounFor, PAGE_SIZE, showingText, showMoreText, type PagedNoun } from './paged-texts';

/**
 * A list of rows in pages of 50: "Show 50 more" (the real number when fewer remain) shows the next page and tells a screen reader how many came. The children draw the rows they are given, so a table and its cards
 * page together. A caller that filters the rows gives it a `key` of the filter, so paging starts again at the first 50. The last press removes the button, so focus goes to the line that counts the rows.
 */
export function Paged<T>({
  items,
  children,
  noun,
  of,
  countsWithNoun = false,
  footerClassName,
}: {
  readonly items: ReadonlyArray<T>;
  readonly children: (shown: ReadonlyArray<T>) => ReactNode;
  /** What one of them is called, for the button's accessible name and the announcement. */
  readonly noun: PagedNoun;
  /** Which list's they are, where the noun does not say: "Show 50 more rows of <of>". */
  readonly of?: string;
  /** Whether the count line names them too: "Showing 50 of 186 customers." */
  readonly countsWithNoun?: boolean;
  /** The spacing of the line that holds the button, where the list sits in a card without padding of its own. */
  readonly footerClassName?: string;
}) {
  const [count, setCount] = useState(PAGE_SIZE);
  const [announced, setAnnounced] = useState('');
  const line = useRef<HTMLSpanElement>(null);
  const focusLine = useRef(false);
  const shown = items.slice(0, count);
  const rest = items.length - shown.length;
  const next = Math.min(PAGE_SIZE, rest);
  useEffect(() => {
    if (!focusLine.current) return;
    focusLine.current = false;
    line.current?.focus();
  }, [count]);
  return (
    <>
      {children(shown)}
      {rest > 0 || count > PAGE_SIZE ? (
        <div className={cn('flex flex-wrap items-center gap-s-3', footerClassName)}>
          {rest > 0 ? (
            <Button
              variant="secondary"
              onClick={() => {
                focusLine.current = next === rest;
                setCount(count + PAGE_SIZE);
                setAnnounced(moreShownText(next, noun));
              }}
            >
              {showMoreText(next)}
              <span className="sr-only">
                {' '}
                {nounFor(next, noun)}
                {of === undefined ? '' : ` of ${of}`}
              </span>
            </Button>
          ) : null}
          <span ref={line} tabIndex={-1} className="text-label text-ink-2">
            {showingText(shown.length, items.length, countsWithNoun ? noun : undefined)}
          </span>
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {/* A new element for each press: the same words twice ("50 more customers shown") are read twice. */}
        {announced === '' ? null : <span key={count}>{announced}</span>}
      </p>
    </>
  );
}
