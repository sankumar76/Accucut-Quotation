import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { BREAK_LONG_NAMES } from './break-long-names';

/**
 * A heading copied from row 1 of a workbook (UX spec 0.55 section 0.11.15 part 2). It is not a status, so it is not a `Badge` (a full pill, sans, with an icon): it is set in the mono face, to be compared letter by letter
 * with the person's own file, with a small radius that keeps it apart from a status badge. At least `--chip-h` (28 px) high, not fixed, so a wrapped chip grows; it is not a control, so the 44 px of `--control-h` does not
 * apply. The text wraps at its spaces first, and a heading with no space wraps at any letter (`overflow-wrap: anywhere`, which also lowers the chip's minimum width so the list item can shrink; UX spec 0.56). It is never cut (WCAG 1.4.10, 360 px). A `danger` chip is a fault: the words that say so are part of the text, since colour is never the only mark.
 */
const headingChipVariants = cva(cn('inline-flex min-h-(--chip-h) items-center rounded-sm border px-s-2 font-mono text-label font-medium whitespace-normal', BREAK_LONG_NAMES), {
  variants: {
    tone: {
      neutral: 'border-border-strong bg-surface text-ink',
      danger: 'border-danger bg-danger-soft text-danger-ink',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export interface HeadingChipProps extends VariantProps<typeof headingChipVariants> {
  readonly children: ReactNode;
}

/** One heading in a list; put it inside a plain `li`. */
export function HeadingChip({ tone, children }: HeadingChipProps) {
  return <span className={cn(headingChipVariants({ tone }))}>{children}</span>;
}
