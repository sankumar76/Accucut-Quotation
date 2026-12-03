import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { SignInForm } from '@/components/features/auth/sign-in-form';

/**
 * AQP-459 (DEF-102; UX spec SCR-01, the ux-expert's check C-01-01 and C-01-02): the sign-in card is in a centred column of 440 px at most from 768 px up, and the E-mail field has no placeholder. The column was meant
 * to be `max-w-120`, but the spacing scale is replaced (`--spacing-*: initial` in `globals.css`, the same trap as #395), so that class draws nothing and the page spanned the whole width: the column is a named token now.
 * The widths as drawn are `tests/e2e/sign-in.spec.ts`. Every name is invented.
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: () => undefined }) }));

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

describe('AQP-459: the centred column of about 480 px', () => {
  it('names the width as a token, because the default spacing scale is off and max-w-120 draws nothing', () => {
    const css = read('src/app/globals.css');
    expect(css).toMatch(/--column-w:\s*440px;/);
    expect(css).toContain('--spacing-*: initial;');
  });

  it.each(['src/app/(public)/sign-in/page.tsx', 'src/components/features/auth/public-page-frame.tsx'])('%s centres a column of 440 px at most in its main region, across and down (SCR-01 .auth-main and .auth-card, AQP-510), and uses no max-w-120', (path) => {
    const source = read(path);
    // The main region fills what the header and the footer leave and centres its one child both ways; the gutters and the vertical padding are the design's (s-4, s-6).
    expect(source).toMatch(/<main[^>]*className="[^"]*\bflex\b[^"]*\bflex-1\b[^"]*\bitems-center\b[^"]*\bjustify-center\b[^"]*\bpx-s-4\b[^"]*\bpy-s-6\b/);
    // The column: the whole width up to 767 px, the token's width from 768 px (the design's phone breakpoint).
    expect(source).toMatch(/data-public-column=""[^>]*className="[^"]*\bw-full\b[^"]*\bmd:max-w-\[var\(--column-w\)\]/);
    expect(source).not.toContain('max-w-120');
    expect(source).not.toContain('--s-4)*2');
  });
});

describe('AQP-459: the E-mail field has no placeholder', () => {
  it('draws the field with its label and no placeholder text', () => {
    const html = renderToStaticMarkup(createElement(SignInForm, { returnTo: '/queue' }));
    expect(html).toContain('type="email"');
    expect(html).not.toMatch(/ placeholder="/);
    expect(html).not.toContain('name@company.com');
  });
});
