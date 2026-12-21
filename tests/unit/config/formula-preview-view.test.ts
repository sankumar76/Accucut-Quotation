import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { FormulaPreview } from '@/components/features/config/formula-preview';
import type { CheckState } from '@/components/features/config/use-formula-check';
import type { FormulaPreviewView } from '@/lib/config/formula-editor-client';

/**
 * UX ruling of 20 Dec 2026, 17.1 and B3 (AQP-643; DL-926 (3)): on the Admin's formula preview (SCR-18, "Try it on a sample row") an operand with no value and a result that cannot be worked out read plain "Not available" and no
 * longer a dash, in the cells' own classes, with no span, no italic and no hidden text; a figure that is there is as before, and a real 0 is a figure. The component maps: the wire's `value` stays `null` and its `shown` stays text, and the
 * component does not rely on the server's text for a missing figure. The real component is rendered with invented names and numbers; the words are written out here, not imported.
 */

const PREVIEW: FormulaPreviewView = {
  estimateCode: 'Q-2026-0318',
  slNo: '1.1',
  value: null,
  shown: 'Not available',
  operands: [
    { name: 'P Cutting Time', value: '96' },
    { name: 'Cutting-Rate-per-Sec', value: null },
    { name: 'Z', value: '0' },
  ],
};

const valid = (preview: FormulaPreviewView): CheckState => ({
  kind: 'valid',
  view: { message: 'The formula is valid.', uses: [], feeds: [], note: null, preview },
});

const render = (check: CheckState): string =>
  renderToStaticMarkup(
    createElement(FormulaPreview, {
      sample: { kind: 'ready', estimateCode: 'Q-2026-0318', rows: [{ id: '00000000-0000-4000-8000-0000000000a1', slNo: '1.1', name: 'Base frame' }], operandNames: [] },
      rowId: '00000000-0000-4000-8000-0000000000a1',
      onRow: () => undefined,
      check,
      wholeEstimate: false,
      usedBy: [],
    }),
  );

/** The list of the preview, and its `dd` elements as [opening tag, inner HTML]. */
const listOf = (html: string): string => /<dl[\s\S]*?<\/dl>/.exec(html)?.[0] ?? '';
const valuesOf = (html: string): Array<[string, string]> => [...listOf(html).matchAll(/<dd([^>]*)>([\s\S]*?)<\/dd>/g)].map((match): [string, string] => [match[1] ?? '', match[2] ?? '']);

const OPERAND_CLASSES = 'class="text-right font-mono tabular-nums"';
const RESULT_CLASSES = 'class="text-right font-mono font-semibold tabular-nums text-ink"';

describe('B3 (17.1): the preview says plain "Not available" where there is no figure', () => {
  const values = valuesOf(render(valid(PREVIEW)));

  it('reads each operand exactly as a figure or the word: 96, Not available, and 0 (a real 0 is a figure)', () => {
    expect(values.slice(0, 3).map(([, inner]) => inner)).toEqual(['96', 'Not available', '0']);
  });

  it('reads the result exactly "Not available", in the result cell\'s own classes (semibold, upright, the ink colour)', () => {
    const [tag, inner] = values[3] ?? ['', ''];
    expect(inner).toBe('Not available');
    expect(tag).toContain(RESULT_CLASSES);
    expect(tag).toContain('data-testid="preview-result"');
  });

  it('gives every operand the classes of the cell: monospace, regular, right aligned', () => {
    for (const [tag] of values.slice(0, 3)) expect(tag.trim()).toBe(OPERAND_CLASSES);
  });

  it('holds no span, no emphasis, no italic and no dash in the list, and no hidden text in a value', () => {
    const list = listOf(render(valid(PREVIEW)));
    expect(list).not.toContain('<span');
    expect(list).not.toContain('<em');
    expect(list).not.toContain('italic');
    expect(list).not.toContain('sr-only');
    expect(list).not.toContain('—');
    // Each value is a bare text: no element inside it, and no name of its own on its tag.
    for (const [tag, inner] of valuesOf(render(valid(PREVIEW)))) {
      expect(inner).not.toContain('<');
      expect(tag).not.toContain('aria-');
    }
  });

  it('does not rely on the server\'s text for a missing figure: a result with value null reads the word whatever `shown` says', () => {
    const [, inner] = valuesOf(render(valid({ ...PREVIEW, shown: '—' })))[3] ?? ['', ''];
    expect(inner).toBe('Not available');
  });

  it('reads an operand whose text is no decimal as the word as well', () => {
    const values = valuesOf(render(valid({ ...PREVIEW, operands: [{ name: 'Y', value: 'not a number' }] })));
    expect(values[0]?.[1]).toBe('Not available');
  });
});

describe('B3 (17.1): a figure that is there is drawn as before, with no word', () => {
  const figure: FormulaPreviewView = { ...PREVIEW, value: '45.12', shown: '45.12', operands: [{ name: 'P Cutting Time', value: '96' }, { name: 'Cutting-Rate-per-Sec', value: '0.4712345' }] };

  it('reads the result as `shown` and each operand as its figure cut to four decimals, and has no word and no dash', () => {
    const html = render(valid(figure));
    expect(valuesOf(html).map(([, inner]) => inner)).toEqual(['96', '0.4712', '45.12']);
    expect(listOf(html)).not.toContain('Not available');
    expect(listOf(html)).not.toContain('—');
  });

  it('draws a result of exactly zero as the figure 0.00 and not the word (the test is `=== null`, never falsy)', () => {
    const html = render(valid({ ...figure, value: '0', shown: '0.00' }));
    expect(valuesOf(html).at(-1)?.[1]).toBe('0.00');
    expect(listOf(html)).not.toContain('Not available');
  });
});
