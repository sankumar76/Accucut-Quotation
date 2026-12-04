import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { markTabSignedIn, TAB_SIGNED_IN_KEY } from '@/lib/auth/tab-session';
import { SESSION_ENDED_GATE_SCRIPT, TAB_SIGNED_IN_MARK_SCRIPT } from '@/lib/auth/tab-session-scripts';
import { SESSION_ENDED_GATE_SCRIPT_SOURCE, TAB_SIGNED_IN_MARK_SCRIPT_SOURCE, pageContentSecurityPolicy } from '@/lib/security/csp';

// `headers()` is only available inside a request; the page for unauthorized() reads the address the proxy recorded from it.
const mocks = vi.hoisted(() => ({ returnPath: null as string | null }));
vi.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers(mocks.returnPath === null ? {} : { 'x-return-path': mocks.returnPath })),
}));

const { default: Unauthorized } = await import('@/app/unauthorized');

/**
 * DEF-172 (STORY-01.06 AC-3, AC-4): "Your session ended" is for the tab whose session ended. The session cookie is shared by every
 * tab of the browser and outlives the 12 hours by days, so the server cannot tell a tab that was signed in from a tab that was just
 * opened. The tab says it itself: `sessionStorage` is per tab, a tab that has been signed in writes a marker, and a page that finds
 * an ended session without the marker is a fresh tab and goes to the plain sign-in screen. Nothing here touches the 12 hours, the
 * cookie or any check on the server; it only decides which words a person sees.
 */

interface FakeStorage {
  readonly values: Map<string, string>;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function storageWith(initial: Readonly<Record<string, string>> = {}): FakeStorage {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  };
}

const blockedStorage = {
  getItem: (): never => {
    throw new Error('storage is blocked');
  },
  setItem: (): never => {
    throw new Error('storage is blocked');
  },
};

/** Runs the gate script as a browser would: with the script element it sits in (it reads its target from it) and a place to go. */
function runGate(options: { readonly storage: unknown; readonly target?: string | null; readonly noElement?: boolean }): string[] {
  const visited: string[] = [];
  const target = options.target === undefined ? '/sign-in?callbackUrl=%2Fmasters%2Fmaterials' : options.target;
  const currentScript = options.noElement === true ? null : { getAttribute: (name: string) => (name === 'data-sign-in' && target !== null ? target : null) };
  runInNewContext(SESSION_ENDED_GATE_SCRIPT, {
    document: { currentScript },
    sessionStorage: options.storage,
    location: { replace: (address: string) => visited.push(address) },
  });
  return visited;
}

describe('DEF-172: the marker a tab writes while it is signed in', () => {
  it('markTabSignedIn writes the marker into this tab\x27s own storage', () => {
    const storage = storageWith();
    vi.stubGlobal('sessionStorage', storage);
    markTabSignedIn();
    expect(storage.values.get(TAB_SIGNED_IN_KEY)).toBe('1');
  });

  it('markTabSignedIn does not throw where storage is blocked or missing (the person is still signed in)', () => {
    vi.stubGlobal('sessionStorage', blockedStorage);
    expect(() => markTabSignedIn()).not.toThrow();
    vi.unstubAllGlobals();
    expect(() => markTabSignedIn()).not.toThrow();
  });

  it('the portal frame\x27s script writes the same marker, and survives blocked storage', () => {
    const storage = storageWith();
    runInNewContext(TAB_SIGNED_IN_MARK_SCRIPT, { sessionStorage: storage });
    expect(storage.values.get(TAB_SIGNED_IN_KEY)).toBe('1');
    expect(() => runInNewContext(TAB_SIGNED_IN_MARK_SCRIPT, { sessionStorage: blockedStorage })).not.toThrow();
  });

  it('writes nothing but the marker, and reads no cookie and sends no request', () => {
    expect(TAB_SIGNED_IN_MARK_SCRIPT).not.toMatch(/fetch|XMLHttpRequest|cookie|localStorage|sendBeacon/);
    expect(SESSION_ENDED_GATE_SCRIPT).not.toMatch(/fetch|XMLHttpRequest|cookie|localStorage|sendBeacon|setItem/);
  });
});

describe('DEF-172: the page for an ended session (SCR-26) in a fresh tab and in the tab that was signed in', () => {
  it('a tab that has the marker stays on the page: it is the tab whose session ended, and it shows the notice', () => {
    expect(runGate({ storage: storageWith({ [TAB_SIGNED_IN_KEY]: '1' }) })).toEqual([]);
  });

  it('a fresh tab (no marker) is sent to the plain sign-in screen, with the page it asked for kept as the place to come back to', () => {
    expect(runGate({ storage: storageWith() })).toEqual(['/sign-in?callbackUrl=%2Fmasters%2Fmaterials']);
  });

  it('a fresh tab that asked for no particular page goes to the bare sign-in screen', () => {
    expect(runGate({ storage: storageWith(), target: '/sign-in' })).toEqual(['/sign-in']);
  });

  it('storage that cannot be read leaves the page as the server sent it, with the notice (the earlier behaviour, never a loop)', () => {
    expect(runGate({ storage: blockedStorage })).toEqual([]);
  });

  it.each([null, '', 'https://evil.example/x', '//evil.example/x', '/\\evil.example', 'javascript:alert(1)', 'sign-in'])(
    'an address that is not a path of this portal (%j) is never gone to',
    (target) => {
      expect(runGate({ storage: storageWith(), target })).toEqual([]);
    },
  );

  it('does nothing without the script element to read the address from', () => {
    expect(runGate({ storage: storageWith(), noElement: true })).toEqual([]);
  });

  it('a marker with another value is not the marker', () => {
    expect(runGate({ storage: storageWith({ [TAB_SIGNED_IN_KEY]: '0' }) })).toHaveLength(1);
  });
});

describe('DEF-172: the page and the policy carry the two scripts, exactly', () => {
  const root = process.cwd();
  const read = (path: string): string => readFileSync(join(root, path), 'utf8');
  const inner = (markup: string): string => markup.slice(markup.indexOf('>') + 1, markup.lastIndexOf('</script>'));
  const hashOf = (text: string): string => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

  it('the policy allows each script by the hash of its exact text, and still allows no unsafe-inline', () => {
    expect(SESSION_ENDED_GATE_SCRIPT_SOURCE).toBe(hashOf(SESSION_ENDED_GATE_SCRIPT));
    expect(TAB_SIGNED_IN_MARK_SCRIPT_SOURCE).toBe(hashOf(TAB_SIGNED_IN_MARK_SCRIPT));
    const scripts = /script-src ([^;]*)/.exec(pageContentSecurityPolicy({ nonce: 'abc', development: false }))?.[1]?.split(' ') ?? [];
    expect(scripts).toContain(SESSION_ENDED_GATE_SCRIPT_SOURCE);
    expect(scripts).toContain(TAB_SIGNED_IN_MARK_SCRIPT_SOURCE);
    expect(scripts).not.toContain("'unsafe-inline'");
  });

  it('the portal frame renders the marker script as it is', () => {
    const html = renderToStaticMarkup(createElement('script', { dangerouslySetInnerHTML: { __html: TAB_SIGNED_IN_MARK_SCRIPT } }));
    expect(inner(html)).toBe(TAB_SIGNED_IN_MARK_SCRIPT);
    expect(read('src/app/(portal)/layout.tsx')).toContain('dangerouslySetInnerHTML={{ __html: TAB_SIGNED_IN_MARK_SCRIPT }}');
  });

  it('the sign-in form marks the tab before it leaves for the page (a client-side move does not run the frame\x27s script)', () => {
    const form = read('src/components/features/auth/sign-in-form.tsx');
    expect(form).toContain("from '@/lib/auth/tab-session'");
    expect(form.indexOf('markTabSignedIn()')).toBeGreaterThan(-1);
    expect(form.indexOf('markTabSignedIn()')).toBeLessThan(form.indexOf('router.replace('));
  });

  it('the script texts are plain text that cannot close their own element, and stay small', () => {
    for (const script of [SESSION_ENDED_GATE_SCRIPT, TAB_SIGNED_IN_MARK_SCRIPT]) {
      expect(script).not.toContain('</script');
      expect(script.length).toBeLessThan(600);
    }
  });
});

describe('DEF-172: app/unauthorized.tsx hands the gate the address of the plain sign-in screen', () => {
  afterEach(() => {
    mocks.returnPath = null;
  });

  async function markup(): Promise<string> {
    return renderToStaticMarkup(await Unauthorized());
  }

  it('puts the gate script before the card, with the sign-in address in the element it reads it from', async () => {
    mocks.returnPath = '/masters/materials?q=steel';
    const html = await markup();
    expect(html).toContain('data-sign-in="/sign-in?callbackUrl=%2Fmasters%2Fmaterials%3Fq%3Dsteel"');
    expect(html.indexOf('<script')).toBeGreaterThan(-1);
    expect(html.indexOf('<script')).toBeLessThan(html.indexOf('Your session ended'));
    expect(html).toContain(SESSION_ENDED_GATE_SCRIPT);
  });

  it('keeps the card, its notice and its action in the page for the tab that was signed in, and for a browser without scripts', async () => {
    const html = await markup();
    expect(html).toContain('Your session ended');
    expect(html).toContain('>Sign in again</a>');
    expect(html).toContain('role="alert"');
  });

  it.each(['https://evil.example/x', '//evil.example/x', '/\\evil.example'])('an address that is not a page of this portal (%j) never reaches the script element', async (recorded) => {
    mocks.returnPath = recorded;
    const html = await markup();
    expect(html).toContain('data-sign-in="/sign-in"');
    expect(html).not.toContain('evil');
  });
});
