import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import nextConfig from '../../next.config';

/**
 * DEF-237 (AQP-664, WCAG 2.2 SC 2.4.2 / the route announcer): on SCR-06, picking a parts-tree row is a soft navigation (`?row=`), and the tab title is empty for 13 to 30 ms, so Next's route announcer reads the page
 * heading as well. The cause is in Next's own code (read in the pinned 16.4.5, `node_modules/next/dist`), not in a page:
 *  1. For every browser the server STREAMS the metadata: the tags (`<title>`) are the output of an async server component inside `<Suspense name="Next.Metadata">` (`lib/metadata/metadata.js`), so on a navigation the
 *     new head arrives in the answer before its title does, and the title is missing from the page until that part of the stream lands (the 13 to 30 ms of the logs).
 *  2. The announcer (`client/components/app-router-announcer.js`) reads `document.title` in the commit after each navigation and, when it is empty, announces the page's `h1` instead.
 *  3. Streaming is turned off only for the user agents that match `htmlLimitedBots` (`server/lib/streaming-metadata.js`, called with the config from `server/base-server.js` for every render, the HTML and the
 *     navigation answers alike). With metadata not streamed, `MetadataBlocker` holds the answer until the metadata is resolved, so the title is in the answer with the new page.
 * The fix is the one setting: `htmlLimitedBots` matches every user agent. Streaming only helps a page whose `generateMetadata` is slow, and this application has none (the pages use the static `metadata` export), so
 * nothing waits. What a build and a browser alone can show (the title is never empty during a row pick; the announcer holds nothing extra) is for CI and QA: see the Dev Record of the fix. These tests pin the
 * setting, the pieces of Next it rests on (so an upgrade of Next makes this file fail loudly and the reading is done again), and the absence of a slow `generateMetadata`.
 */

const requireFromApp = createRequire(import.meta.url);
const NEXT_DIST = join(process.cwd(), 'node_modules', 'next', 'dist');
const read = (relative: string): string => readFileSync(join(NEXT_DIST, relative), 'utf8');

/** Real user agents of the browsers in use (invented versions are fine: only the shape matters). */
const BROWSER_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
];

/** The files of `src` whose text names the word (a page that exports it would make the answer wait for its metadata). */
/** A whole-source scan reads every file of `src`: more than the default 5 s on a busy machine, as the other scans of the suite are given. */
const SOURCE_SCAN_MS = 30_000;

function sourceFilesNaming(word: string): string[] {
  const found: string[] = [];
  const walk = (folder: string): void => {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name) && readFileSync(path, 'utf8').includes(word)) found.push(path);
    }
  };
  walk(join(process.cwd(), 'src'));
  return found;
}

describe('DEF-237: the metadata is part of the answer, not streamed after it', () => {
  const { shouldServeStreamingMetadata } = requireFromApp(join(NEXT_DIST, 'server', 'lib', 'streaming-metadata.js')) as {
    shouldServeStreamingMetadata: (userAgent: string, htmlLimitedBots: RegExp | undefined) => boolean;
  };

  it.each(BROWSER_USER_AGENTS)('serves no streamed metadata to %s', (userAgent) => {
    expect(shouldServeStreamingMetadata(userAgent, nextConfig.htmlLimitedBots)).toBe(false);
  });

  it('sets htmlLimitedBots to a pattern that matches every user agent that names itself', () => {
    expect(nextConfig.htmlLimitedBots).toBeInstanceOf(RegExp);
    for (const userAgent of [...BROWSER_USER_AGENTS, 'curl/8.5.0', 'x']) expect((nextConfig.htmlLimitedBots as RegExp).test(userAgent)).toBe(true);
  });

  it('sets neither cacheComponents nor experimental.ppr, so the metadata is not part of a prerendered shell that a blocking answer would change (architect condition C2)', () => {
    const config = nextConfig as Record<string, unknown>;
    expect(config['cacheComponents']).toBeUndefined();
    expect((nextConfig.experimental ?? {}) as Record<string, unknown>).not.toHaveProperty('ppr');
    expect((nextConfig.experimental ?? {}) as Record<string, unknown>).not.toHaveProperty('cacheComponents');
  });

  it('has no generateViewport anywhere in src, as no generateMetadata (the viewport streams the same way)', () => {
    expect(sourceFilesNaming('generateViewport')).toEqual([]);
  }, SOURCE_SCAN_MS);

  it('has no generateMetadata anywhere in src, so blocking the answer on the metadata waits for nothing', () => {
    expect(sourceFilesNaming('generateMetadata')).toEqual([]);
  }, SOURCE_SCAN_MS);
});

describe('DEF-237: the pieces of Next that the reading rests on (an upgrade of Next must read them again)', () => {
  it('pins the Next version the reading was made on', () => {
    const { version } = JSON.parse(readFileSync(join(NEXT_DIST, '..', 'package.json'), 'utf8')) as { version: string };
    expect(version).toBe('16.4.5');
  });

  it('streams the title from an async component inside a named Suspense, and holds the answer for it only when streaming is off', () => {
    const metadata = read(join('lib', 'metadata', 'metadata.js'));
    expect(metadata).toMatch(/name: "Next\.Metadata"/);
    expect(metadata).toMatch(/async function Metadata\(\)/);
    expect(metadata).toMatch(/function MetadataBlocker\(\) \{\s*return serveStreamingMetadata \? null : getSelectedMetadata\(\)\.then\(\(\)=>null\);/);
  });

  it('decides streaming from the user agent and the config, for every render', () => {
    expect(read(join('server', 'lib', 'streaming-metadata.js'))).toMatch(/userAgent && cachedRegex\.test\(userAgent\)/);
    expect(read(join('server', 'base-server.js'))).toMatch(/serveStreamingMetadata: \(0, _streamingmetadata\.shouldServeStreamingMetadata\)\(ua, this\.nextConfig\.htmlLimitedBots\)/);
  });

  it('has the route announcer read an empty title as the page heading', () => {
    const announcer = read(join('client', 'components', 'app-router-announcer.js'));
    expect(announcer).toMatch(/if \(document\.title\) \{\s*currentTitle = document\.title;\s*\} else \{\s*const pageHeader = document\.querySelector\('h1'\);/);
  });
});
