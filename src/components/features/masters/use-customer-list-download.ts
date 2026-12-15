'use client';

import { useRef, useState } from 'react';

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
}

const loadClient = () => import('@/lib/masters/customer-list-client');

export function useCustomerListDownload(): CustomerListDownloadState {
  const [state, setState] = useState<CustomerListDownload>({ step: 'idle' });
  // State is read after the render, so a second press in the same moment is stopped by a ref.
  const inFlight = useRef(false);

  function press(): void {
    if (inFlight.current) return;
    inFlight.current = true;
    setState({ step: 'preparing' });
    void loadClient()
      .then((client) => client.downloadCustomerList())
      .catch((): { readonly status: 'failed' } => ({ status: 'failed' }))
      .then((outcome) => {
        inFlight.current = false;
        setState(outcome.status === 'ok' ? { step: 'downloaded', fileName: outcome.fileName, count: outcome.count } : { step: outcome.status });
      });
  }

  return { state, press };
}
