import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionEndedGate } from '@/components/shared/focus-main-heading';
import { isSignInAddress, TAB_SIGNED_IN_KEY, tabWasSignedIn } from '@/lib/auth/tab-session';
import { markTabSignedIn } from '@/lib/auth/tab-session-mark';
import { TAB_SIGNED_IN_MARK_SCRIPT } from '@/lib/auth/tab-session-scripts';
import { pageContentSecurityPolicy, TAB_SIGNED_IN_MARK_SCRIPT_SOURCE } from '@/lib/security/csp';

// `headers()` is only available inside a request; the page for unauthorized() reads the address the proxy recorded from it.
const mocks = vi.hoisted(() => ({ returnPath: null as string | null }));
vi.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers(mocks.returnPath === null ? {} : { 'x-return-path': mocks.returnPath })),
}));

const { default: Unauthorized } = await import('@/app/unauthorized');

/**
 * DEF-172 (STORY-01.06 AC-3, AC-4): "Your session ended" is for the tab whose session ended. The session cookie is shared by every
 * tab of the browser and outlives the 12 hours by days, so the server cannot tell a tab that was signed in from a tab that was just
 * opened. The tab says it itself: `sessionStorage` is per tab, a tab that has been signed in writes a marker, and the page that finds
 * an ended session without the marker is a fresh tab and goes to the plain sign-in screen. Nothing here touches the 12 hours, the
 * cookie or any check on the server; it only decides which words a person sees. The browser side of the page (the gate that reads the
 * marker after hydration) is judged by `tests/e2e/session-ended.spec.ts`.
 */

type GateProps = ComponentProps<typeof SessionEndedGate>;

interface TabStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface FakeStorage extends TabStorage {
  readonly values: Map<string, string>;
}

function storageWith(initial: Readonly<Record<string, string>> = {}): FakeStorage {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  };
}

const blockedStorage: TabStorage = {
  getItem: (): never => {
    throw new Error('storage is blocked');
  },
  setItem: (): never => {
    throw new Error('storage is blocked');
  },
};

/** The functions read the browser's `sessionStorage`: each test says whose it is. */
function markIn(storage: TabStorage): void {
  vi.stubGlobal('sessionStorage', storage);
  markTabSignedIn();
}

function signedIn(storage: TabStorage): boolean {
  vi.stubGlobal('sessionStorage', storage);
  return tabWasSignedIn();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DEF-172: the marker a tab writes while it is signed in', () => {
  it('markTabSignedIn writes the marker into this tab\x27s own storage', () => {
    const storage = storageWith();
    markIn(storage);
    expect(storage.values.get(TAB_SIGNED_IN_KEY)).toBe('1');
  });

  it('markTabSignedIn does not throw where storage is blocked or missing', () => {
    expect(() => markIn(blockedStorage)).not.toThrow();
    vi.unstubAllGlobals();
    expect(() => markTabSignedIn()).not.toThrow();
  });

  it('the portal frame\x27s script writes the same marker, and survives blocked storage', () => {
    const storage = storageWith();
    runInNewContext(TAB_SIGNED_IN_MARK_SCRIPT, { sessionStorage: storage });
    expect(storage.values.get(TAB_SIGNED_IN_KEY)).toBe('1');
    expect(() => runInNewContext(TAB_SIGNED_IN_MARK_SCRIPT, { sessionStorage: blockedStorage })).not.toThrow();
  });

  it('the script reads no cookie, sends no request and cannot close its own element', () => {
    expect(TAB_SIGNED_IN_MARK_SCRIPT).not.toMatch(/fetch|XMLHttpRequest|cookie|localStorage|sendBeacon/);
    expect(TAB_SIGNED_IN_MARK_SCRIPT).not.toContain('</script');
    expect(TAB_SIGNED_IN_MARK_SCRIPT.length).toBeLessThan(300);
  });
});

describe('DEF-172: has this tab been signed in?', () => {
  it('yes when it carries the marker', () => {
    expect(signedIn(storageWith({ [TAB_SIGNED_IN_KEY]: '1' }))).toBe(true);
  });

  it('no for a fresh tab (storage readable, no marker)', () => {
    expect(signedIn(storageWith())).toBe(false);
  });

  it('a marker with another value is not the marker', () => {
    expect(signedIn(storageWith({ [TAB_SIGNED_IN_KEY]: '0' }))).toBe(false);
  });

  it('storage that cannot be read counts as the tab that was signed in: the notice shows, as before, and nobody is sent in a loop', () => {
    expect(signedIn(blockedStorage)).toBe(true);
  });

  it('a person marked in one tab leaves the other tab unmarked: each tab has its own storage', () => {
    const first = storageWith();
    const second = storageWith();
    markIn(first);
    expect(signedIn(first)).toBe(true);
    expect(signedIn(second)).toBe(false);
  });
});

describe('DEF-172, QLT-02: the only addresses the gate will go to (an allow-list: the sign-in page, with or without a query)', () => {
  it.each(['/sign-in', '/sign-in?callbackUrl=%2Fqueue', '/sign-in?callbackUrl=%2Fmasters%2Fmaterials%3Fq%3Dsteel'])('%j is the sign-in page', (address) => {
    expect(isSignInAddress(address)).toBe(true);
  });

  it.each([
    '',
    'sign-in',
    '/',
    '/queue',
    '/sign-inx',
    '/sign-in/x',
    '/sign-in#x',
    'https://evil.example/x',
    '//evil.example/x',
    '/\\evil.example',
    'javascript:alert(1)',
    '/sign-in?x=\\evil.example',
    '/sign-in?x= y',
  ])('%j is not', (address) => {
    expect(isSignInAddress(address)).toBe(false);
  });

  it.each([['tab', '\t'], ['line feed', '\n'], ['carriage return', '\r'], ['null', '\u0000'], ['delete', '\u007f']])('a %s anywhere in the address is refused (a browser drops it, which would turn a slash and a tab and a slash into two slashes)', (_name, character) => {
    for (const address of [`/${character}/evil.example`, `/sign-in?x=${character}y`, `/sign-in${character}`, `${character}/sign-in`]) expect(isSignInAddress(address)).toBe(false);
  });
});

describe('DEF-172: the page and the policy', () => {
  const root = process.cwd();
  const read = (path: string): string => readFileSync(join(root, path), 'utf8');
  const hashOf = (text: string): string => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

  it('the policy allows the marker script by the hash of its exact text, and still allows no unsafe-inline', () => {
    expect(TAB_SIGNED_IN_MARK_SCRIPT_SOURCE).toBe(hashOf(TAB_SIGNED_IN_MARK_SCRIPT));
    const scripts = /script-src ([^;]*)/.exec(pageContentSecurityPolicy({ nonce: 'abc', development: false }))?.[1]?.split(' ') ?? [];
    expect(scripts).toContain(TAB_SIGNED_IN_MARK_SCRIPT_SOURCE);
    expect(scripts).not.toContain("'unsafe-inline'");
  });

  it('the portal frame renders the marker script as it is', () => {
    const html = renderToStaticMarkup(createElement('script', { dangerouslySetInnerHTML: { __html: TAB_SIGNED_IN_MARK_SCRIPT } }));
    expect(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>'))).toBe(TAB_SIGNED_IN_MARK_SCRIPT);
    expect(read('src/app/(portal)/layout.tsx')).toContain('dangerouslySetInnerHTML={{ __html: TAB_SIGNED_IN_MARK_SCRIPT }}');
  });

  it('the sign-in form marks the tab before it leaves for the page (a client-side move does not run the frame\x27s script)', () => {
    const form = read('src/components/features/auth/sign-in-form.tsx');
    expect(form).toContain("from '@/lib/auth/tab-session-mark'");
    expect(form.indexOf('markTabSignedIn()')).toBeGreaterThan(-1);
    expect(form.indexOf('markTabSignedIn()')).toBeLessThan(form.indexOf('router.replace('));
  });
});

describe('DEF-172: the gate around the "Session ended" card', () => {
  afterEach(() => {
    mocks.returnPath = null;
  });

  it('draws the card for the server and for the first client render (it decides only after the browser is asked), so nothing mismatches on hydration', () => {
    const html = renderToStaticMarkup(createElement(SessionEndedGate, { signInPath: '/sign-in' } as GateProps, createElement('p', null, 'the card')));
    expect(html).toBe('<p>the card</p>');
  });

  it('asks the browser by useSyncExternalStore, and goes only by location.replace to a path of this portal', () => {
    const source = readFileSync(join(process.cwd(), 'src/components/shared/focus-main-heading.tsx'), 'utf8');
    expect(source).toContain('useSyncExternalStore');
    expect(source).toContain('window.location.replace(signInPath)');
    expect(source).toContain('isSignInAddress(signInPath)');
  });

  it('the "Session ended" card sits inside the gate (held by SystemPageCard, in the module of FocusMainHeading: no second client module, PRF-01), with the address of the plain sign-in screen that the card\x27s own action leads to', async () => {
    mocks.returnPath = '/masters/materials?q=steel';
    const element = await Unauthorized();
    const html = renderToStaticMarkup(element);
    expect(html).toContain('Your session ended');
    expect(html).toContain('href="/sign-in?callbackUrl=%2Fmasters%2Fmaterials%3Fq%3Dsteel"');
    expect(html).toContain('role="alert"');
    expect(readFileSync(join(process.cwd(), 'src/app/unauthorized.tsx'), 'utf8')).toContain('<SystemPageCard kind="session-ended" signInPath={signIn}');
    expect(readFileSync(join(process.cwd(), 'src/components/features/system-pages/system-page.tsx'), 'utf8')).toContain('<SessionEndedGate signInPath={signInPath}>{card}</SessionEndedGate>');
  });

  it.each(['https://evil.example/x', '//evil.example/x', '/\\evil.example'])('an address that is not a page of this portal (%j) is dropped before it reaches the gate', async (recorded) => {
    mocks.returnPath = recorded;
    const html = renderToStaticMarkup(await Unauthorized());
    expect(html).toContain('href="/sign-in"');
    expect(html).not.toContain('evil');
  });
});
