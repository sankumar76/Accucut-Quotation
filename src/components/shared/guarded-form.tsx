'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type FormEvent } from 'react';

import { FormHeldContext } from '@/components/ui/form-held-context';
import { pullBrowserValuesIntoState } from '@/lib/ui/pull-form-values';

const subscribeToNothing = (): (() => void) => () => undefined;

export type GuardedFormProps = Omit<ComponentProps<'form'>, 'action' | 'method' | 'encType' | 'target' | 'onSubmit' | 'ref'> & {
  /** Called for every submit. `GuardedForm` has already called `preventDefault`; a caller's own call is harmless. */
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

/**
 * The only place a `<form>` is drawn (DEF-205, AQP-572, RISK-050, CWE-598; ESLint refuses a bare `<form>`). A form drawn by the server is on screen before React has hydrated it, and a
 * press of it then is submitted by the browser itself: by GET, to its own address, with every named field in the query string. A password would reach the address bar, the history,
 * the server and proxy logs, and the `Referer` of later requests. Three layers keep that from happening; each holds without the others.
 *   1. `src/lib/security/csp.ts` sets `form-action 'none'`: a browser that honours it refuses every native form submission of a page, GET or POST, and sends nothing.
 *   2. This component always renders `method="post"` and never an `action`, so a submission the policy does not catch (a host that drops the header, an old browser) sends the fields in the body, not the address.
 *   3. While the form is only server HTML its submit buttons are disabled (`FormHeldContext`, read by `Button`), so a press, and Enter in a field, send nothing: a form with a disabled default
 *      button is not submitted by Enter. When the form is hydrated it first brings the values typed or autofilled meanwhile into React's state (`pullBrowserValuesIntoState`: React keeps such text in the
 *      field but not in its state), and then enables the buttons, so one press sends what is on screen.
 * Every guarded form carries `data-guarded-form`, so a sweep of the server's HTML can tell it from a bare one. A form drawn only after hydration (a dialog, a lazily loaded part) was never server HTML, so it starts enabled and pulls nothing.
 */
export function GuardedForm({ onSubmit, children, ...props }: GuardedFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  // `getServerSnapshot` is used for the server render and for the hydration render, `getSnapshot` for a form mounted by the client: true exactly when the form is server HTML.
  const isServerHtml = useSyncExternalStore(subscribeToNothing, () => false, () => true);
  const [wasServerHtml] = useState(isServerHtml);
  const [held, setHeld] = useState(wasServerHtml);

  useEffect(() => {
    if (!wasServerHtml) return undefined;
    // A timer, not the effect itself: outside React's own commit each dispatched event is handled and flushed before the next control is looked at, so a form whose handlers
    // read the state they were drawn with (a `setValues({ ...values, ... })`) does not overwrite one pulled value with the next.
    const timer = setTimeout(() => {
      if (formRef.current !== null) pullBrowserValuesIntoState(formRef.current);
      setHeld(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [wasServerHtml]);

  return (
    // eslint-disable-next-line no-restricted-syntax -- the one place a <form> is drawn (DEF-205)
    <form
      {...props}
      ref={formRef}
      method="post"
      data-guarded-form=""
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(event);
      }}
    >
      <FormHeldContext value={held}>{children}</FormHeldContext>
    </form>
  );
}
