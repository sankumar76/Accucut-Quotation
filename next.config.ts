import type { NextConfig } from 'next';

// A relative path: Next.js loads this file before the `@/` alias exists. The module has no imports.
import { REFERRER_POLICY_RESET_PAGE, STATIC_FILE_SECURITY_HEADERS } from './src/lib/security/header-values';

/** The first and last second octet of the RFC 1918 block 172.16.0.0 to 172.31.255.255. */
const PRIVATE_172_RANGE = { first: 16, last: 31 } as const;

const PRIVATE_172_ORIGINS = Array.from(
  { length: PRIVATE_172_RANGE.last - PRIVATE_172_RANGE.first + 1 },
  (_, index) => `172.${PRIVATE_172_RANGE.first + index}.*.*`,
);

/** The headers of the two reset pages: never stored, and no Referer header leaves them (the reset page's address holds the token). */
const RESET_PAGE_HEADERS = [
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'Referrer-Policy', value: REFERRER_POLICY_RESET_PAGE },
];

/**
 * The most bytes of a request body Next.js hands to a route (GitHub issue 410, PRF-F-06; ADR-017 decision 3). With a proxy configured Next.js reads up to 10 MB of every request into memory before a route's
 * own checks run. 768 KB is twice the largest JSON body the schemas accept (a save of 64 part values of 2,000 characters of 3 bytes: about 387 KB), above twice the picture upload ceiling
 * (256 KB, which also has its own cap while it reads) and inside the reverse proxy's 1 MB (deploy/windows/README.md, P5), so the app normally decides first.
 * tests/unit/request-body-cap.test.ts sizes it from the real schemas. A body over the cap reaches the route cut off, and the route answers 400 for it.
 */
const REQUEST_BODY_CAP_BYTES = 768 * 1024;

/** A day, then a stale copy may serve for a week while it is refreshed: the logo URL carries no version, so not `immutable`. */
const LOGO_CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800';

/**
 * Settings fixed by architecture section 10 ("Next.js settings").
 * - standalone output: the runtime image copies only what the server needs.
 * - unoptimized images: part pictures are already small and the optimiser would add `sharp`.
 * - external packages: native or large modules are loaded by Node, not bundled.
 * - no `X-Powered-By` header.
 * - allowed dev origins: `next dev -H 0.0.0.0` lets a phone on the same Wi-Fi open the portal at the computer's
 *   address (README "First use"). Next.js blocks the page scripts of such a request unless the address is
 *   listed. These are the three RFC 1918 private ranges (192.168.x.x, 10.x.x.x and 172.16.x.x to 172.31.x.x), so
 *   any home or office Wi-Fi works and no public address is trusted. Development only: it has no effect on
 *   `next build` or `next start`.
 * - the logo (also the favicon) is a file in `public/`, which Next.js would serve with `max-age=0`, so every page
 *   view would ask for it again (PRF-02). It gets a day.
 * - `experimental.authInterrupts`: lets a page call `forbidden()`, which renders `(portal)/forbidden.tsx` (SCR-26 "no
 *   access") with status 403 (STORY-01.02 AC-4). `authorizePage` is the only caller. It is Next.js's flag for exactly this
 *   and the version is pinned; it has no effect on the other rules (no Server Actions, ADR-010). The same flag lets a page
 *   call `unauthorized()`, which renders `app/unauthorized.tsx` (SCR-26 "Session ended") with status 401 when the session
 *   has ended; `requireUserOrRedirect` is the only caller (STORY-01.06 AC-3).
 * - `experimental.proxyClientMaxBodySize`: the largest request body a route is given (`REQUEST_BODY_CAP_BYTES`).
 * - security headers (DEF-054, architecture section 8): `src/proxy.ts` puts the Content Security Policy and the other headers on every page and API answer; this file gives the three
 *   static ones to the files the proxy does not run for (`/_next/static` and the logo).
 * - `htmlLimitedBots`: matches every user agent, so the page metadata is not streamed to anyone and the `<title>` is part of every answer (DEF-237, AQP-664). Streamed, the new title of a soft navigation (the parts tree's
 *   row pick on SCR-06 changes `?row=`) arrives a few milliseconds after the page, the tab title is empty in between, and Next's route announcer reads the page heading as well. Streaming only helps a slow `generateMetadata`,
 *   and the pages use the static `metadata` export. `tests/unit/blocking-metadata.test.ts` holds the setting, the pieces of Next it rests on and the absence of `generateMetadata`.
 * - `agentRules: false`: `next dev` would otherwise write an AGENTS.md into the working tree. This
 *   project's agent instructions are in CLAUDE.md.
 */
const nextConfig: NextConfig = {
  output: 'standalone',
  images: { unoptimized: true },
  serverExternalPackages: ['exceljs', '@node-rs/argon2'],
  poweredByHeader: false,
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', ...PRIVATE_172_ORIGINS],
  agentRules: false,
  htmlLimitedBots: /./,
  experimental: { authInterrupts: true, proxyClientMaxBodySize: REQUEST_BODY_CAP_BYTES },
  headers: () => [
    { source: '/accucut-logo.jpg', headers: [{ key: 'Cache-Control', value: LOGO_CACHE_CONTROL }, ...STATIC_FILE_SECURITY_HEADERS] },
    // The build output is a static file too, which `src/proxy.ts` does not run for: it gets the three headers that mean something for a file (DEF-054).
    { source: '/_next/static/:path*', headers: [...STATIC_FILE_SECURITY_HEADERS] },
    // The reset pages (STORY-09.07 AC-9): the address of one carries a secret token, so neither page is cached and the reset page sends no Referer to anything it links or loads.
    { source: '/forgot-password', headers: RESET_PAGE_HEADERS },
    { source: '/reset-password', headers: RESET_PAGE_HEADERS },
  ],
};

export default nextConfig;
