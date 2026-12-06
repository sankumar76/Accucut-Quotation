import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PartFormGhost } from '@/components/features/estimate-workspace/part-form-ghost';
import { PictureSlot } from '@/components/features/estimate-workspace/picture-slot';
import type { FormView } from '@/lib/estimates/form-client';

import * as layout from '@/components/shared/form-layout';
import { PICTURE_ZONE_HEIGHT, PICTURE_ZONE_HEIGHT_HELD, PICTURE_ZONE_RESERVE, PICTURE_ZONE_RESERVE_HELD } from '@/components/shared/form-layout';

/**
 * PF-19 (DL-465, AQP-488) as changed by DEF-174 (ux-spec 0.41 LT-7, LT-8): the read-only form of an editable page holds the island's picture box as a least height on `#row-inputs`. The Lead's editable form is the Engineer's
 * now: it shows the picture's hint, and from slice 3a its block is the Engineer's card from 768 to 1023 px, so it is laid out as the Engineer's form is and the box is the **hinted** one (146 px below 768 px, 130 px from
 * 768 px, 114 px from 1024 px), while no picture is held, and 132 px below 768 px and 116 px from 768 px when one is (the control has no prompt line then; PF-21c is the guard and wins). Tailwind reads class names as written, so the reserve string is a literal; it is **derived here from the height it follows**, so one cannot change without
 * the other. Every value is invented or read from a control.
 */

/** `h-[146px] md:h-[130px] lg:h-[114px]` -> `[&_[data-picture-zone]]:min-h-[146px] md:[&_[data-picture-zone]]:min-h-[130px] lg:[&_[data-picture-zone]]:min-h-[114px]`. */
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
  it('the reserve is the hinted editable height as a least height, and the held reserve is the held height', () => {
    expect(PICTURE_ZONE_RESERVE).toBe(reserveOf(PICTURE_ZONE_HEIGHT));
    expect(PICTURE_ZONE_RESERVE_HELD).toBe(reserveOf(PICTURE_ZONE_HEIGHT_HELD));
  });

  it('a held picture is a little different from none at 360 px (the prompt line goes) and the same size from 768 px, for a field that has no hint', () => {
    expect(PICTURE_ZONE_HEIGHT_HELD).toBe('h-[132px] md:h-[116px]');
  });

  it('a held picture has its own reserve (pin corrected in this PR: it said there was none; PF-21c wins) and there is no flag for a layout without a card', () => {
    expect('PICTURE_ZONE_RESERVE_HELD' in layout).toBe(true);
    expect(read('src/components/features/estimate-workspace/picture-slot.tsx')).not.toContain('unframed');
    expect(read('src/components/features/estimate-workspace/part-fields.tsx')).not.toContain('unframed');
  });

  it('the page reserves for an editable tree only, by whether the part holds a picture; the ghost and the placeholder of the picture take the held height first, then the hinted one, then the unhinted one', () => {
    const review = read('src/components/features/estimate-review/estimate-review.tsx');
    expect(review).toMatch(/editTree && \(pictureHeldOf\(seed\?\.part\) \? PICTURE_ZONE_RESERVE_HELD : PICTURE_ZONE_RESERVE\)/);
    expect(read('src/components/features/estimate-workspace/part-form-ghost.tsx')).toContain('held ? PICTURE_ZONE_HEIGHT_HELD : field.hint !== null ? PICTURE_ZONE_HEIGHT : PICTURE_ZONE_HEIGHT_UNHINTED');
    expect(read('src/components/features/estimate-workspace/picture-slot.tsx')).toContain('held ? PICTURE_ZONE_HEIGHT_HELD : hinted ? PICTURE_ZONE_HEIGHT : PICTURE_ZONE_HEIGHT_UNHINTED');
  });
});

// The picture's placeholder in the form that is drawn before the fields' code arrives (the skeleton) must be made of the same parts as the ghost's picture block, or the page moves when one replaces the other
// (estimate-review-first-paint-move.spec.ts): the label, the box and the hint line.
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

  it('the skeleton\'s box is the thumbnail\'s (the page cannot save yet) and the page\'s reserve lifts it to the ghost\'s box: the hinted one, as the Engineer\'s', () => {
    expect(skeleton).toContain(layout.PICTURE_ZONE_HEIGHT_READONLY);
    expect(ghost).toContain(layout.PICTURE_ZONE_HEIGHT);
    expect(ghost).not.toContain(layout.PICTURE_ZONE_HEIGHT_UNHINTED);
  });
});
