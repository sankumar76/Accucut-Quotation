import { readFileSync } from 'node:fs';

import { ChevronDown, Package } from 'lucide-react';
import { createElement, forwardRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { IconSprite, SpriteIcon, spriteShapes } from '@/components/shared/icon-sprite';
import { NODE_KIND_SHAPES } from '@/components/shared/node-kind-sprite-icon';

/**
 * AQP-567 (DEF-200), the sprite of icons a long server list repeats (`icon-sprite.tsx`). SQR-567-01: the lines of a lucide icon are read from lucide's private structure, so they are read once, when the module
 * loads, and never while a request is drawn. Every name is invented.
 */

describe('SQR-567-01: the sprite reads lucide once, at module scope', () => {
  it('resolves each shape\'s lines when the shapes are made, with the id and stroke it was given', () => {
    const [shape] = spriteShapes([{ id: 'invented-chevron', icon: ChevronDown, strokeWidth: 2 }]);
    expect(shape?.id).toBe('invented-chevron');
    expect(shape?.strokeWidth).toBe(2);
    expect(shape?.node.length).toBeGreaterThan(0);
  });

  it('has the node kinds\' shapes resolved already when the file is imported', () => {
    expect(NODE_KIND_SHAPES.length).toBeGreaterThan(0);
    for (const shape of NODE_KIND_SHAPES) expect(shape.node.length).toBeGreaterThan(0);
  });

  it('does not touch lucide while it draws: a lucide that changed its shape would fail on import, never on a request', () => {
    const shapes = spriteShapes([{ id: 'invented-package', icon: Package, strokeWidth: 2 }]);
    // `render` is the forwardRef's own function: lucide's data is read through it, so a call to it while drawing is a read of lucide.
    const original: unknown = Reflect.get(Package, 'render');
    const render = vi.fn();
    Reflect.set(Package, 'render', render);
    const first = renderToStaticMarkup(createElement(IconSprite, { shapes }));
    const second = renderToStaticMarkup(createElement(IconSprite, { shapes }));
    expect(render).not.toHaveBeenCalled();
    expect(first).toBe(second);
    expect(first).toContain('<g id="invented-package"');
    Reflect.set(Package, 'render', original);
  });

  it('says so, when the shapes are made, if an icon no longer has its lines where the sprite reads them', () => {
    const unlike = forwardRef<SVGSVGElement>(function Unlike() {
      return null;
    });
    expect(() => spriteShapes([{ id: 'invented-unlike', icon: unlike, strokeWidth: 2 }])).toThrow(/no longer has its lines/);
  });
});

describe('SQR-567-02: a sprite icon is hidden from assistive technology unless it has a name, as Icon is', () => {
  it('is aria-hidden by default, so a mark beside words is read as the words alone', () => {
    const markup = renderToStaticMarkup(createElement(SpriteIcon, { shape: 'invented-shape' }));
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('<use href="#invented-shape">');
  });

  it('is not hidden when it has a name of its own: aria-label, aria-labelledby or a title', () => {
    expect(renderToStaticMarkup(createElement(SpriteIcon, { shape: 'x', role: 'img', 'aria-label': 'An invented name' }))).not.toContain('aria-hidden');
    expect(renderToStaticMarkup(createElement(SpriteIcon, { shape: 'x', role: 'img', 'aria-labelledby': 'invented-label' }))).not.toContain('aria-hidden');
    expect(renderToStaticMarkup(createElement(SpriteIcon, { shape: 'x', role: 'img' }, createElement('title', null, 'An invented title')))).not.toContain('aria-hidden');
  });

  it('keeps the size of its role and lets the caller decide: an explicit aria-hidden wins', () => {
    expect(renderToStaticMarkup(createElement(SpriteIcon, { shape: 'x', size: 'small' }))).toContain('width="16" height="16"');
    expect(renderToStaticMarkup(createElement(SpriteIcon, { shape: 'x', 'aria-hidden': false }))).toContain('aria-hidden="false"');
  });
});

describe('SRS-567-04: the sprite files are for server code alone, and the build says so', () => {
  it.each(['icon-sprite.tsx', 'node-kind-sprite-icon.tsx'])('%s starts with import \'server-only\', so a client component that imports it fails the build', (name) => {
    const source = readFileSync(new URL(`../../src/components/shared/${name}`, import.meta.url), 'utf8');
    expect(source.startsWith("import 'server-only';")).toBe(true);
  });
});
