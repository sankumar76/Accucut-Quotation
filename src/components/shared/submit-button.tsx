'use client';

import { useContext, useEffect, useState } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/cn';

import { FormHeldContext } from './form-held-context';

/** What a submit button takes: everything the shared `Button` takes, except what makes it not a submit button of a form (`type`, `asChild`). */
export type SubmitButtonProps = Omit<Extract<ButtonProps, { readonly asChild?: false }>, 'type' | 'asChild' | 'form' | 'formAction' | 'formMethod' | 'formEncType' | 'formTarget'>;

/**
 * The submit button of a `GuardedForm` (DEF-205, AQP-572, DL-663): the shared `Button` with `type="submit"`, drawn disabled while the form is only server HTML. A press, and Enter in a
 * field, before React has hydrated the form would be submitted by the browser itself, by GET, with every field in the address; a disabled default button makes the browser submit nothing.
 * It is a file of its own, and not a change to `Button`, because `Button` must stay a module that a server component can import (the review page, the system pages): reading the context makes
 * a module a client one. ESLint refuses `<Button type="submit">` anywhere else, so a submit button cannot be drawn that is not held.
 *
 * Its release does not animate (DEF-208, AQP-576, DL-669 (2)): `Button` fades its colours over 200 ms, and from the disabled look that fade was a grey-to-colour flash on every page load, and an axe scan inside
 * it read a mid-fade `color-contrast`. A button that the server drew carries `transition-none` until two frames after its form has released it, so the change of colour is one step; it then has the `Button`
 * transitions again (hover, press). The two frames are a render and a style calculation with `transition-none` on both sides of the change, so the browser starts no transition; removing the class changes no colour.
 */
export function SubmitButton({ disabled, className, ...props }: SubmitButtonProps) {
  const held = useContext(FormHeldContext);
  // A button drawn by the client (not held) is settled at once. One drawn by the server starts unsettled and is settled two frames after its form releases it.
  const [settled, setSettled] = useState(!held);
  useEffect(() => {
    if (held || settled) return undefined;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [held, settled]);
  return (
    // eslint-disable-next-line no-restricted-syntax -- the one place a submit Button is drawn (DEF-205)
    <Button {...props} type="submit" disabled={held || disabled === true} className={cn(className, settled ? undefined : 'transition-none')} />
  );
}
