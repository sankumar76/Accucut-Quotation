'use client';

import { useContext } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';

import { FormHeldContext } from './form-held-context';

/** What a submit button takes: everything the shared `Button` takes, except what makes it not a submit button of a form (`type`, `asChild`). */
export type SubmitButtonProps = Omit<Extract<ButtonProps, { readonly asChild?: false }>, 'type' | 'asChild'>;

/**
 * The submit button of a `GuardedForm` (DEF-205, AQP-572, DL-663): the shared `Button` with `type="submit"`, drawn disabled while the form is only server HTML. A press, and Enter in a
 * field, before React has hydrated the form would be submitted by the browser itself, by GET, with every field in the address; a disabled default button makes the browser submit nothing.
 * It is a file of its own, and not a change to `Button`, because `Button` must stay a module that a server component can import (the review page, the system pages): reading the context makes
 * a module a client one. ESLint refuses `<Button type="submit">` anywhere else, so a submit button cannot be drawn that is not held.
 */
export function SubmitButton({ disabled, ...props }: SubmitButtonProps) {
  const held = useContext(FormHeldContext);
  return (
    // eslint-disable-next-line no-restricted-syntax -- the one place a submit Button is drawn (DEF-205)
    <Button {...props} type="submit" disabled={held || disabled === true} />
  );
}
