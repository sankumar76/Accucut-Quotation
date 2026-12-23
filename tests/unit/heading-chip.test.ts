import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { FileLayoutHelp } from '@/components/features/masters/customer-import-file-help';
import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { HeadingChip } from '@/components/shared/heading-chip';

/**
 * AQP-583, ux-spec 0.55 section 0.11.15 parts 2 and 3 (SQR-583-27 (d) and SQR-583-26): the heading chip is a small mono tag with a 4 px radius, not a status pill (`Badge` stays for statuses), and the file help is
 * a plain `details` with no box of its own. Rendered to markup with no browser; the computed styles are the E2E's.
 */

const chip = (tone: 'neutral' | 'danger') => renderToStaticMarkup(HeadingChip({ tone, children: 'Mobile (missing)' }));

describe('HeadingChip (0.11.15 part 2)', () => {
  it('is a span, with the heading as its text, wrapping at its spaces', () => {
    const html = chip('neutral');
    expect(html.startsWith('<span ')).toBe(true);
    expect(html).toContain('>Mobile (missing)</span>');
    expect(html).toContain('whitespace-normal');
  });

  it('the base: at least --chip-h high (not fixed), 4 px radius, 8 px at the sides only, the mono face, 12 px label text, a border', () => {
    const html = chip('neutral');
    for (const piece of ['inline-flex', 'min-h-(--chip-h)', 'items-center', 'rounded-sm', 'border', 'px-s-2', 'font-mono', 'text-label', 'font-medium']) expect(html).toContain(piece);
    expect(html).not.toMatch(/(^|[\s"])h-\S+/);
    expect(html).not.toContain('rounded-full');
    expect(html).not.toContain('rounded-pill');
  });

  it('a long heading with no space wraps at any letter and is never cut (0.56): the shared long-name class, and no max width, truncate or break-all', () => {
    const html = chip('neutral');
    expect(html).toContain(BREAK_LONG_NAMES);
    expect(html).toContain('[overflow-wrap:anywhere]');
    for (const refused of ['max-w-', 'min-w-0', 'truncate', 'break-all', 'break-words', 'text-ellipsis', 'overflow-hidden']) expect(html, refused).not.toContain(refused);
    expect(html).not.toContain('title=');
  });

  it('neutral: the strong border on the surface with ink text', () => {
    const html = chip('neutral');
    expect(html).toContain('border-border-strong');
    expect(html).toContain('bg-surface');
    expect(html).toContain('text-ink');
    expect(html).not.toContain('danger');
  });

  it('danger: the danger border (not danger-line), the soft danger fill and the danger ink', () => {
    const html = chip('danger');
    expect(html).toMatch(/border-danger(?![-\w])/);
    expect(html).not.toContain('border-danger-line');
    expect(html).toContain('bg-danger-soft');
    expect(html).toContain('text-danger-ink');
  });
});

describe('the --chip-h token (0.11.15 part 2)', () => {
  it('is 28 px, beside --control-h in globals.css (the scale is replaced, so min-h-7 would draw nothing: #395)', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/app/globals.css', 'utf8');
    expect(css).toMatch(/--chip-h:\s*28px;/);
  });
});

describe('FileLayoutHelp (0.11.15 part 3)', () => {
  const html = renderToStaticMarkup(createElement(FileLayoutHelp));
  const tag = (name: string) => new RegExp(`<${name}\\b[^>]*>`).exec(html)?.[0] ?? '';

  it('the details has no border, radius or padding of its own', () => {
    const details = tag('details');
    expect(details).not.toMatch(/\b(border|rounded|p-|px-|py-)/);
  });

  it('the summary keeps its native marker (no flex or grid), is at least --control-h high, and has no side padding', () => {
    const summary = tag('summary');
    expect(summary).not.toMatch(/\b(flex|grid|inline-flex|block)\b/);
    expect(summary).toContain('min-h-(--control-h)');
    expect(summary).toContain('cursor-pointer');
    expect(summary).toContain('font-semibold');
    expect(summary).not.toMatch(/\bpx-/);
  });

  it('the content has no top border and no side padding: a column with a gap and 12 px above', () => {
    expect(html).toContain('flex flex-col gap-s-3 pt-s-3');
    expect(html).not.toContain('border-t');
  });
});
