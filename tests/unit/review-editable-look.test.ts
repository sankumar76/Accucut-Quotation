import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { FORM_INTRO } from '@/components/features/estimate-workspace/estimate-texts';
import { PartFields, type PartFieldsProps } from '@/components/features/estimate-workspace/part-fields';
import { SURFACE_HINT } from '@/components/features/estimate-workspace/surface-texts';
import type { PartItem } from '@/lib/estimates/tree-client';
import type { FormField, FormView } from '@/lib/estimates/form-client';
import { QTY_PER_ASSY_HINT } from '@/lib/estimate/quantity-hint';
import { createSaveGate } from '@/lib/estimates/save-gate';

/**
 * DEF-174 slice 2 (AQP-540; ux-spec 0.41 LT-8): while the estimate is editable for the Lead or the Admin the part form is the Engineer's form in every respect, not a review look of it: the intro line, every field
 * hint, no "Not entered" in an empty box, and the real surface-treatments control (a person can choose one). While it is read-only (Approved, Quoted, ignored) the review look of Stage 1 stays. The page's first paint of
 * an editable estimate (the form that cannot save yet) draws the same editing look, so the island that takes its place moves nothing (`editableLook`). Rendered to markup, no browser. Every name is invented.
 */

const STORED: Record<string, string> = {};
const state = { stored: { status: 'ready' as const, value: { inputs: STORED, picture: null, completeness: 'PARTIAL', revision: 3 } }, texts: STORED };

vi.mock('@/components/features/estimate-workspace/use-part-form', () => ({
  usePartValues: () => ({
    stored: state.stored,
    texts: state.texts,
    errors: {},
    unstored: new Set<string>(),
    problem: null,
    announcement: '',
    autosaveFailedAt: null,
    setText: () => undefined,
    commit: () => undefined,
    resolveConflict: () => undefined,
    inTurn: <T,>(job: () => Promise<T>) => job(),
    pictureSaved: () => undefined,
    readAgain: () => undefined,
    ownMoved: () => undefined,
  }),
}));

const field = (id: string, over: Partial<FormField>): FormField => ({
  id: `00000000-0000-4000-8000-00000000d0${id}`,
  letter: 'J',
  label: 'Length',
  kind: 'input',
  unit: 'mm',
  hint: 'Enter the length in millimetres.',
  defaultValue: null,
  required: true,
  editable: true,
  visibleWhen: null,
  rule: { type: 'number', decimals: 2 },
  ...over,
});

const LENGTH = field('01', {});
const QTY = field('02', { letter: 'H', label: 'QTY per Assy', unit: 'nos', hint: QTY_PER_ASSY_HINT });
const REMARKS = field('03', { letter: 'AJ', label: 'Remarks', unit: null, hint: 'Anything the Lead should know.', rule: { type: 'text', maxLength: 1000, multiline: true } });
const PRIMER = field('04', { letter: 'AA', label: 'Primer', unit: null, hint: null, rule: { type: 'flag' } });
const PICTURE = field('05', { letter: 'C', label: 'Part Model', unit: null, hint: 'Paste a picture.', rule: { type: 'picture' } });

const FORM: FormView = {
  sections: [
    { id: '00000000-0000-4000-8000-0000000000a1', number: 1, name: 'Part Details', shortName: 'Part', columnRange: 'A–D', fields: [QTY, PICTURE] },
    { id: '00000000-0000-4000-8000-0000000000a2', number: 2, name: 'Material and dimensions', shortName: 'Material', columnRange: 'I–M', fields: [LENGTH, REMARKS, PRIMER] },
  ],
  lastSavedAt: null,
};

const NODES: ReadonlyArray<PartItem> = [{ id: '00000000-0000-4000-8000-0000000000b1', parentId: null, slNo: '1.4', label: 'Top cover', nodeKind: 'PART', completeness: 'PARTIAL', revision: 3 }];

const props = (over: Partial<PartFieldsProps> = {}): PartFieldsProps => ({
  estimateId: '00000000-0000-4000-8000-000000000001',
  part: { id: NODES[0]?.id ?? '', slNo: '1.4', revision: 3 },
  editable: true,
  nodes: NODES,
  form: FORM,
  materials: { status: 'ready', value: [] },
  lastSavedAt: '2026-11-05T05:11:00.000Z',
  onSaved: () => undefined,
  onChanged: () => undefined,
  onNamed: () => undefined,
  onServerIgnored: () => undefined,
  onWrote: () => undefined,
  onReadMaterialsAgain: () => undefined,
  missing: new Set<string>(),
  gate: createSaveGate(),
  ...over,
});

const NOTICE = 'You can correct inputs. Any change clears every calculated figure; press Recalculate to see them again.';
const REVIEW = { notice: NOTICE, showing: 'Showing the inputs of 1.4 Top cover.', figuresCurrent: false, calculateId: 'review-calculate', chosen: false };
const render = (over: Partial<PartFieldsProps> = {}): string => renderToStaticMarkup(createElement(PartFields, props(over)));

/** The part of the markup that draws the surface treatments (the block with the `data-treatments` marker, up to the next card field). */
const treatments = (html: string): string => html.slice(html.indexOf('data-treatments=""'), html.indexOf('data-treatments=""') + 2_500);

describe('LT-8: an editable estimate gives the Lead the Engineer\'s form', () => {
  const html = render({ review: REVIEW });

  it('draws the intro line after the notice, word for word', () => {
    expect(html).toContain(FORM_INTRO);
    expect(html.indexOf(NOTICE)).toBeGreaterThan(-1);
    expect(html.indexOf(NOTICE)).toBeLessThan(html.indexOf(FORM_INTRO));
  });

  it('shows every field hint, and the quantity one as before (the picture\'s hint is drawn by its own control, which the browser fetches: the E2E case reads it)', () => {
    expect(html).toContain('Enter the length in millimetres.');
    expect(html).toContain('Anything the Lead should know.');
    expect(html).toContain(QTY_PER_ASSY_HINT);
  });

  it('says nothing in an empty box (no "Not entered")', () => {
    expect(html).not.toContain('placeholder="Not entered"');
    expect(html).not.toContain('Not entered');
  });

  it('draws the surface treatments as the Engineer\'s list button with its hint, not as chips', () => {
    expect(treatments(html)).toMatch(/<button[^>]*aria-haspopup="dialog"/);
    expect(html).toContain(SURFACE_HINT);
  });

  it('keeps the Lead\'s own notice and no Save draft or Calculate button', () => {
    expect(html).toContain(NOTICE);
    expect(html).not.toMatch(/Save draft/);
  });
});

describe('LT-8: the page\'s first paint of an editable estimate (the form that cannot save yet) has the same look', () => {
  const html = render({ editable: false, review: { ...REVIEW, editableLook: true } });

  it('draws the intro, the hints and the list button, and no "Not entered"', () => {
    expect(html).toContain(FORM_INTRO);
    expect(html).toContain('Enter the length in millimetres.');
    expect(html).toContain(SURFACE_HINT);
    expect(treatments(html)).toMatch(/<button[^>]*aria-haspopup="dialog"/);
    expect(html).not.toContain('Not entered');
  });

  it('is read-only all the same: the boxes cannot be typed into', () => {
    expect(html).toMatch(/<input[^>]*readOnly=""|<input[^>]*readonly=""/i);
  });
});

describe('LT-8: a read-only estimate keeps the Stage 1 review look', () => {
  const html = render({ editable: false, review: { ...REVIEW, notice: 'Read-only while approved.' } });

  it('has no intro, no hint but the quantity one, "Not entered" for an empty box and chips', () => {
    expect(html).not.toContain(FORM_INTRO);
    expect(html).not.toContain('Enter the length in millimetres.');
    expect(html).not.toContain(SURFACE_HINT);
    expect(html).toContain(QTY_PER_ASSY_HINT);
    expect(html).toContain('placeholder="Not entered"');
    expect(treatments(html)).not.toContain('<button');
  });
});
