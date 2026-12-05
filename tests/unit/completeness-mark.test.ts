import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CompletenessMark } from '@/components/features/estimate-workspace/completeness-mark';
import type { Completeness } from '@/lib/estimates/tree-client';

/**
 * DEF-174 slice 1 (AQP-540): the status mark of a row of the parts tree is ONE component, drawn by the Engineer's row (`TreeNode`) and by the Lead's and the Admin's row (`TreeRow`), so the two cannot drift. It is an icon
 * (a different shape for each status, never colour alone), then the "missing" triangle when a refused Recalculate named the row, then the words a screen reader reads (STORY-05.11 AC-4). Every name is invented.
 */

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');
const mark = (completeness: Completeness, missing = false): string => renderToStaticMarkup(createElement(CompletenessMark, { completeness, missing }));

const WORDS: Record<Completeness, string> = { COMPLETE: 'All inputs entered', PARTIAL: 'Some inputs entered', EMPTY: 'No inputs yet' };
const INK: Record<Completeness, string> = { COMPLETE: 'text-success', PARTIAL: 'text-ink-2', EMPTY: 'text-ink-3' };

describe('the status mark of a row', () => {
  for (const completeness of ['COMPLETE', 'PARTIAL', 'EMPTY'] as const) {
    it(`${completeness}: one decorative icon with its own ink and the words for a screen reader`, () => {
      const html = mark(completeness);
      expect(html.match(/<svg/g)).toHaveLength(1);
      expect(html).toContain(`data-completeness="${completeness}"`);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain(INK[completeness]);
      expect(html).toContain(`<span class="sr-only">${WORDS[completeness]}</span>`);
      expect(html).not.toContain('Missing inputs');
    });
  }

  it('draws a different shape for each status, so the state is never told by colour alone', () => {
    const shapes = (['COMPLETE', 'PARTIAL', 'EMPTY'] as const).map((completeness) => mark(completeness).match(/lucide-([a-z-]+)/)?.[1]);
    expect(new Set(shapes).size).toBe(3);
  });

  it('puts the "missing" triangle and its words between the status icon and the status words, as the Engineer\'s row always did', () => {
    const html = mark('PARTIAL', true);
    const icon = html.indexOf('data-completeness="PARTIAL"');
    const triangle = html.indexOf('lucide-triangle-alert');
    const missing = html.indexOf('Missing inputs');
    const words = html.indexOf('Some inputs entered');
    expect(icon).toBeGreaterThan(-1);
    expect(triangle).toBeGreaterThan(icon);
    expect(missing).toBeGreaterThan(triangle);
    expect(words).toBeGreaterThan(missing);
  });

  it('is the one place that draws it: the Engineer\'s row and the review\'s row both draw it through the shared face (DEF-174 slice 3a) and neither keeps its own copy of the icon table', () => {
    expect(read('src/components/features/estimate-workspace/tree-row-face.tsx')).toContain('<CompletenessMark');
    for (const file of ['src/components/features/estimate-workspace/tree-node.tsx', 'src/components/features/estimate-review/review-tree-row.tsx']) {
      const source = read(file);
      expect(source, file).toContain('<TreeRowFace');
      expect(source, file).not.toContain('COMPLETENESS_ICON');
      expect(source, file).not.toContain('COMPLETENESS_INK');
    }
  });
});
