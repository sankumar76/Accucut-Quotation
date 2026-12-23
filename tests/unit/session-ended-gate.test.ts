import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * DEF-172, QLT-09: what the gate around the "Session ended" card does with the answer of the browser. React's two hooks are stood in for, so the
 * component can be called as a function: `useSyncExternalStore` gives the answer for the tab (what `tabWasSignedIn` said), and `useEffect` runs its
 * effect at once. The real hooks, the real browser and `sessionStorage` are judged by `tests/e2e/session-ended.spec.ts`.
 */

const mocks = vi.hoisted(() => ({ signedIn: null as boolean | null, replace: vi.fn() }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useSyncExternalStore: () => mocks.signedIn,
  useEffect: (effect: () => void) => void effect(),
}));

const { SessionEndedGate } = await import('@/components/shared/focus-main-heading');

const CARD = 'the card';

function gate(signInPath: string) {
  return SessionEndedGate({ signInPath, children: CARD });
}

beforeEach(() => {
  mocks.signedIn = null;
  mocks.replace.mockReset();
  vi.stubGlobal('window', { location: { replace: mocks.replace } });
});

describe('the gate around the "Session ended" card', () => {
  it('a tab that has the marker shows the card and goes nowhere', () => {
    mocks.signedIn = true;
    expect(JSON.stringify(gate('/sign-in'))).toContain(CARD);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('before the browser has been asked (the server, the first client render) it shows the card and goes nowhere', () => {
    mocks.signedIn = null;
    expect(JSON.stringify(gate('/sign-in'))).toContain(CARD);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('a tab with no marker shows nothing and replaces itself with the sign-in screen, once, at the address it was given', () => {
    mocks.signedIn = false;
    expect(gate('/sign-in?callbackUrl=%2Faccount')).toBeNull();
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith('/sign-in?callbackUrl=%2Faccount');
  });

  it.each(['https://evil.example/x', '//evil.example/x', '/queue', '/sign-in\t', '/\t/evil.example'])(
    'a tab with no marker goes nowhere if the address is not the sign-in page (%j), and shows the card as before',
    (address) => {
      mocks.signedIn = false;
      expect(JSON.stringify(gate(address))).toContain(CARD);
      expect(mocks.replace).not.toHaveBeenCalled();
    },
  );
});
