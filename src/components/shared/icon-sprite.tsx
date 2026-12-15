import 'server-only';

import type { LucideIcon } from 'lucide-react';
import { createElement, type ReactNode, type SVGProps } from 'react';

import { ICON_SIZE, type IconSize } from '@/lib/design-tokens';

/**
 * Icons that a long list repeats, drawn from a sprite (AQP-567, DEF-200). `lucide-react` draws an icon with a client component and gives it its shapes as a prop, so a list of 500 rows carried 500 copies of the
 * shapes in the page, the same again in the server-component payload, and made React run the component 500 times while it hydrated the list. Here the shapes are written once, in an `IconSprite`, and each
 * row has only an `svg` that points at them with `<use>`: the same lines, at the same size, in the same colour (`currentColor`), with no component for React to run on the client. A page that has a list of this
 * kind draws one `IconSprite` before it; the IDs are the page's own, so a page has only one sprite. For server code alone (`server-only`): a list that runs in the browser keeps its `Icon`.
 */

/** What a shape is made from: the ID a row points at, the lucide icon that has the lines and the width of its stroke. */
export interface SpriteShape {
  readonly id: string;
  readonly icon: LucideIcon;
  /** The width of the line in a 24 x 24 box: lucide's own default is 2. */
  readonly strokeWidth: number;
}

type IconNode = ReadonlyArray<readonly [string, Readonly<Record<string, string | number>>]>;

/** A shape of the sprite with its lines already read: what `IconSprite` draws, and nothing is read from lucide while it does. */
export interface ResolvedSpriteShape {
  readonly id: string;
  readonly node: IconNode;
  readonly strokeWidth: number;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null;

/**
 * The lines of a lucide icon, as lucide has them (`[tag, attributes]` for each one). Every lucide icon is a forwardRef whose `render` makes the shared `Icon` element with the icon's data as a prop, so the data is read
 * from that element and nothing is copied into this project. `tests/unit/cost-tree-payload.test.ts` holds this to the markup lucide itself draws; if a lucide upgrade ever changes the shape, this says so at once.
 */
function iconNodeOf(icon: LucideIcon): IconNode {
  const render: unknown = 'render' in icon ? icon.render : undefined;
  const element: unknown = typeof render === 'function' ? Reflect.apply(render, icon, [{}, null]) : undefined;
  const props = isRecord(element) ? element['props'] : undefined;
  const data = isRecord(props) ? props['icon'] : undefined;
  const node = isRecord(data) ? data['node'] : undefined;
  if (!Array.isArray(node)) throw new Error(`${icon.displayName ?? 'A lucide icon'} no longer has its lines where icon-sprite reads them.`);
  return node;
}

/**
 * The shapes of a sprite with their lines read from lucide. Call it once, at module scope, and keep the result in a constant: lucide's private structure is then read when the module loads, so a lucide upgrade that
 * changes it fails on import (the unit tests, and `next build` while it collects the page data) and never on a request that is drawing the page (AQP-567, SQR-567-01).
 */
export function spriteShapes(shapes: ReadonlyArray<SpriteShape>): ReadonlyArray<ResolvedSpriteShape> {
  return shapes.map(({ id, icon, strokeWidth }) => ({ id, node: iconNodeOf(icon), strokeWidth }));
}

/** The shapes, written once and out of sight: it takes no room and is not read out. */
export function IconSprite({ shapes }: { readonly shapes: ReadonlyArray<ResolvedSpriteShape> }) {
  return (
    <svg aria-hidden="true" width={0} height={0} className="absolute">
      <defs>
        {shapes.map(({ id, node, strokeWidth }) => (
          <g key={id} id={id} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
            {node.map(([tag, attributes]) => createElement(tag, attributes))}
          </g>
        ))}
      </defs>
    </svg>
  );
}

export interface SpriteIconProps extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height' | 'viewBox' | 'children' | 'ref'> {
  /** The ID of the shape in the page's `IconSprite`. */
  readonly shape: string;
  /** The role-based size (`ICON_SIZE` in design-tokens.ts), as for `Icon`. */
  readonly size?: IconSize;
  /** What goes before the shape: the `<title>` of an icon that has a name. */
  readonly children?: ReactNode;
}

/**
 * An icon of the sprite at a role-based size. As `Icon` does (STD-08), it is hidden from assistive technology unless it has a name of its own: `aria-label`, `aria-labelledby` or a `<title>` child. So a mark beside
 * words is read as the words alone, and a caller that gives a name is not hidden. An `aria-hidden` the caller writes is kept (SQR-567-02).
 */
export function SpriteIcon({ shape, size = 'default', children, ...props }: SpriteIconProps) {
  const pixels = ICON_SIZE[size];
  const named = children !== undefined || props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined;
  return (
    <svg width={pixels} height={pixels} viewBox="0 0 24 24" {...(named ? {} : { 'aria-hidden': true })} {...props}>
      {children}
      <use href={`#${shape}`} />
    </svg>
  );
}
