'use client';

import { useCallback, useRef, useState } from 'react';

/**
 * The state of the customer list's download (STORY-14.04, AQP-585 AC-8; ux-spec 0.11.6 and 0.11.8): one press is one request; a press while one is under way is ignored. It decides nothing: who may download is the
 * server's, and the file is built there. The code that sends the request and offers the file (`lib/masters/customer-list-client.ts`) is fetched by a bare `import()` on the **first press**, so the page does not carry it
 * (NFR-009). A client that cannot be fetched is the same "could not prepare the list" as a network that fails, and the next press tries again.
 *
 * The screen of SCR-28 holds one of these for all its places (the preview's card, the file help, the refusal page), so what one of them did is what the others show, and the result step (story 14.03) can name the file
 * that was downloaded before the import: `state.fileName` is that copy's name.
 */

export type CustomerListDownload =
  | { readonly step: 'idle' }
  | { readonly step: 'preparing' }
  | { readonly step: 'downloaded'; readonly fileName: string; readonly count: number | null }
  | { readonly step: 'failed' }
  | { readonly step: 'busy' };

export interface CustomerListDownloadState {
  readonly state: CustomerListDownload;
  readonly press: () => void;
  /** Back to idle: the line, a failure or a busy notice belongs to the page on which the button was pressed, so the screen resets it when that page is left (ux-spec 0.11.18 part 1, Lifetime). */
  readonly reset: () => void;
}

/** An action that first resets the download: the screen passes each event that leaves a page through it. */
export function resetBefore<Args extends readonly unknown[]>(reset: () => void, action: (...args: Args) => void): (...args: Args) => void {
  return (...args) => {
    reset();
    action(...args);
  };
}

const loadClient = () => import('@/lib/masters/customer-list-client');

export function useCustomerListDownload(): CustomerListDownloadState {
  const [state, setState] = useState<CustomerListDownload>({ step: 'idle' });
  // State is read after the render, so a second press in the same moment is stopped by a ref.
  const inFlight = useRef(false);
  // Counts the resets: the answer of a download that was reset belongs to a page that is gone, so it is dropped.
  const generation = useRef(0);

  function press(): void {
    if (inFlight.current) return;
    inFlight.current = true;
    const mine = generation.current;
    setState({ step: 'preparing' });
    void loadClient()
      .then((client) => client.downloadCustomerList())
      .catch((): { readonly status: 'failed' } => ({ status: 'failed' }))
      .then((outcome) => {
        if (generation.current !== mine) return;
        inFlight.current = false;
        setState(outcome.status === 'ok' ? { step: 'downloaded', fileName: outcome.fileName, count: outcome.count } : { step: outcome.status });
      });
  }

  const reset = useCallback((): void => {
    generation.current += 1;
    inFlight.current = false;
    setState((current) => (current.step === 'idle' ? current : { step: 'idle' }));
  }, []);

  return { state, press, reset };
}
