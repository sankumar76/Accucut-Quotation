'use client';

import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

import { moreShownText, PAGE_SIZE, SHOW_MORE } from './paged-texts';

/**
 * A list of rows in pages of 50: "Show 50 more" shows the next page and tells a screen reader how many rows came. The children draw the rows they are given, so a table and its cards
 * page together. A caller that filters the rows gives it a `key` of the filter, so paging starts again at the first 50.
 */
export function Paged<T>({
  items,
  children,
  label,
  footerClassName,
}: {
  readonly items: ReadonlyArray<T>;
  readonly children: (shown: ReadonlyArray<T>) => ReactNode;
  /** What the rows are, for the button's accessible name: "Show 50 more rows of <label>". */
  readonly label: string;
  /** The spacing of the line that holds the button, where the list sits in a card without padding of its own. */
  readonly footerClassName?: string;
}) {
  const [count, setCount] = useState(PAGE_SIZE);
  const [announced, setAnnounced] = useState('');
  const shown = items.slice(0, count);
  const rest = items.length - shown.length;
  return (
    <>
      {children(shown)}
      {rest > 0 ? (
        <div className={cn('flex flex-wrap items-center gap-s-3', footerClassName)}>
          <Button
            variant="secondary"
            onClick={() => {
              const next = Math.min(PAGE_SIZE, rest);
              setCount(count + PAGE_SIZE);
              setAnnounced(moreShownText(next));
            }}
          >
            {SHOW_MORE}
            <span className="sr-only"> rows of {label}</span>
          </Button>
          <span className="text-label text-ink-2">
            Showing {shown.length} of {items.length}.
          </span>
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {announced}
      </p>
    </>
  );
}
