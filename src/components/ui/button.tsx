'use client';

import type { VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { Slot } from 'radix-ui';
import { useContext, type ComponentProps } from 'react';

import { cn } from '@/lib/cn';
import { ICON_SIZE } from '@/lib/design-tokens';

import { buttonVariants } from './button-variants';
import { FormHeldContext } from './form-held-context';

type NativeButton = ComponentProps<'button'>;

/**
 * On a real `<button>` only (UX spec 7.3.1 rule 9, DEF-010): no iOS copy bubble or magnifier on a long press. It is not
 * in `buttonVariants` because a link drawn as a button (`asChild`) keeps the link menu (open in a new tab, copy the
 * link). Chromium does not implement `-webkit-touch-callout`; only a check on an iPhone shows its effect.
 */
const NO_TOUCH_CALLOUT ='[-webkit-touch-callout:none]';

/**
 * `loading` and `disabled` need a real `<button>`: `asChild` renders the child (a link) with the button's look and
 * can not carry them, so the type refuses the combination instead of dropping the props (QLT-09).
 */
export type ButtonProps = VariantProps<typeof buttonVariants> &
  (
    | (NativeButton & {
        /** Render a `<button>`. */
        readonly asChild?: false;
        /** Shows a spinner, sets `aria-busy` and disables the button; the label is the verb in the present tense. */
        readonly loading?: boolean;
      })
    | (Omit<NativeButton, 'disabled'> & {
        /** Render the child element (a link, say) with the button's look. */
        readonly asChild: true;
        readonly loading?: never;
        readonly disabled?: never;
      })
  );

/**
 * shadcn/ui Button: one size and four variants (primary, secondary, ghost, danger) plus the icon squares.
 * An icon-only button needs an accessible name (`aria-label`).
 *
 * A submit button inside a form that the server drew and React has not yet hydrated is disabled, in the server's HTML too (`FormHeldContext`, DEF-205, DL-663): a press made
 * before the page is interactive would otherwise be submitted by the browser itself, by GET, with every field in the address.
 */
export function Button({ variant, size, asChild = false, loading = false, className, children, disabled, type, ...props }: ButtonProps) {
  const formIsHeld = useContext(FormHeldContext);
  const classes = cn(buttonVariants({ variant, size }), className);
  // The size is on the element so a test can tell the 36 px row button from a full-size one by what it is.
  const dataSize = size ?? 'default';

  if (asChild) {
    return (
      <Slot.Root data-slot="button" data-size={dataSize} className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      data-size={dataSize}
      type={type ?? 'button'}
      className={cn(classes, NO_TOUCH_CALLOUT)}
      disabled={disabled === true || loading || (type === 'submit' && formIsHeld)}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle size={ICON_SIZE.default} className="animate-spin" /> : null}
      {children}
    </button>
  );
}
