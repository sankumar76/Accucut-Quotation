import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PartFormGhost } from '@/components/features/estimate-workspace/part-form-ghost';
import { PictureSlot } from '@/components/features/estimate-workspace/picture-slot';
import type { FormView } from '@/lib/estimates/form-client';

import * as layout from '@/components/shared/form-layout';
import { PICTURE_ZONE_HEIGHT_HELD, PICTURE_ZONE_HEIGHT_UNHINTED, PICTURE_ZONE_RESERVE, PICTURE_ZONE_RESERVE_HELD } from '@/components/shared/form-layout';

/**
 * PF-19 (DL-465, AQP-488): the read-only form of an editable page holds the island's picture box as a least height on `#row-inputs`. Tailwind reads class names as written, so the two reserve strings are
 * literals; each is **derived here from the height it follows**, so one cannot change without the other. Every value is invented or read from a control.
 */

/** `h-[146px] md:h-[114px]` -> `[&_[data-picture-zone]]:min-h-[146px] md:[&_[data-picture-zone]]:min-h-[114px]`. */
const reserveOf = (heights: string): string =>
  heights
    .split(' ')
    .map((token) => {
      const match = /^((?:md:|lg:)?)h-(\[[0-9]+px\])$/.exec(token);
      if (match === null) throw new Error('not a plain height: ' + token);
      return `${match[1] ?? ''}[&_[data-picture-zone]]:min-h-${match[2] ?? ''}`;
    })
    .join(' ');

const read = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8');

describe('PF-19: the picture box reserve follows the editable control\'s box', () => {
  it('the empty reserve is the unhinted editable height as a least height', () => {
    expect(PICTURE_ZONE_RESERVE).toBe(reserveOf(PICTURE_ZONE_HEIGHT_UNHINTED));
  });

  it('the held reserve is the picture-held editable height as a least height', () => {
    expect(PICTURE_ZONE_RESERVE_HELD).toBe(reserveOf(PICTURE_ZONE_HEIGHT_HELD));
  });

  it('a held picture is a little different from none at 360 px (the prompt line goes) and the same size from 768 px', () => {
    expect(PICTURE_ZONE_HEIGHT_HELD).toBe('h-[132px] md:h-[116px]');
  });

  it('the page reserves by the seed\'s part, only for an editable tree, and the ghost and the placeholder of the picture take the held height', () => {
    const review = read('src/components/features/estimate-review/estimate-review.tsx');
    expect(review).toMatch(/editTree && \(pictureHeldOf\(seed\?\.part\) \? PICTURE_ZONE_RESERVE_HELD : PICTURE_ZONE_RESERVE\)/);
    expect(read('src/components/features/estimate-workspace/part-form-ghost.tsx')).toContain('held ? PICTURE_ZONE_HEIGHT_HELD : PICTURE_ZONE_HEIGHT_UNHINTED');
    expect(read('src/components/features/estimate-workspace/picture-slot.tsx')).toContain('held ? PICTURE_ZONE_HEIGHT_HELD : PICTURE_ZONE_HEIGHT_UNHINTED');
  });

  // DEF-174 slice 2: the Lead's editable form now shows the picture's hint, but its box is still the unhinted one: the box follows the layout (the Lead's block has no card around it, so the box is wider and its
  // text wraps less: 114 px at 768 px, not the Engineer's 130 px), not the hint. The first run of slice 2 drew the hinted box and the page moved 16 px at 768 px (partform-placeholder.spec.ts).
  it('the Lead\'s box does not follow the hint: the form tells its picture slot it is unframed, and the slot and the ghost pick the box by that', () => {
    expect(read('src/components/features/estimate-workspace/part-fields.tsx')).toContain('unframed={review !== undefined}');
    expect(read('src/components/features/estimate-workspace/picture-slot.tsx')).toContain('hinted={props.field.hint !== null} unframed={unframed}');
    expect(read('src/components/features/estimate-workspace/picture-slot.tsx')).toContain('hinted && !unframed ? PICTURE_ZONE_HEIGHT : held');
    expect(read('src/components/features/estimate-workspace/part-form-ghost.tsx')).toContain('field.hint !== null && !unframed ? PICTURE_ZONE_HEIGHT : held');
  });
});

// DEF-174 slice 2, the first-paint guard (estimate-review-first-paint-move.spec.ts): the picture's placeholder in the form that is drawn before the fields' code arrives (the skeleton) must be made of the same parts as the
// ghost's picture block, or the page moves when one replaces the other: the label, the box and, because the Lead's field has a hint now, the hint line. The first run of the fix had a hint line in the ghost and none in
// the skeleton (24 px: the hint's 16 px and the 8 px gap), because the skeleton left its hint out for the Lead's layout; the box follows the layout, the hint line follows the hint.
describe('the picture\'s skeleton and the ghost\'s picture block have the same parts for the Lead (hint line included)', () => {
  const hint = 'PNG or JPG, up to 200 KB.';
  const field = { id: 'picture', letter: 'C', label: 'Part Model', kind: 'input' as const, hint };
  const skeleton = renderToStaticMarkup(
    createElement(PictureSlot, {
      field,
      estimateId: 'e',
      partId: 'p',
      picture: null,
      editable: false,
      inTurn: <T,>(job: () => Promise<T>) => job(),
      onChanged: () => undefined,
      onConflict: () => undefined,
      onServerIgnored: () => undefined,
      unframed: true,
    }),
  );
  const form: FormView = {
    lastSavedAt: null,
    sections: [{ id: 's', number: 1, name: 'Part Details', shortName: 'Details', columnRange: 'A-D', fields: [{ ...field, unit: null, defaultValue: null, required: false, editable: true, visibleWhen: null, rule: { type: 'picture' } }] }],
  };
  const ghost = renderToStaticMarkup(createElement(PartFormGhost, { form, head: 'lead', editable: true })).replaceAll('&amp;', '&');

  it('the skeleton has the hint line (a block of the hint\'s height) and the ghost has the hint text', () => {
    expect(skeleton).toContain('h-s-4 w-2/3');
    expect(ghost).toContain(hint);
  });

  it('the skeleton\'s box is the thumbnail\'s (the page cannot save yet) and the page\'s reserve lifts it to the ghost\'s box: the unhinted one, not the Engineer\'s', () => {
    expect(skeleton).toContain(layout.PICTURE_ZONE_HEIGHT_READONLY);
    expect(ghost).toContain(layout.PICTURE_ZONE_HEIGHT_UNHINTED);
    expect(ghost).not.toContain(layout.PICTURE_ZONE_HEIGHT);
  });
});
