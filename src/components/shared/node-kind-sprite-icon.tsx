import 'server-only';

import { type ResolvedSpriteShape, SpriteIcon, spriteShapes } from '@/components/shared/icon-sprite';
import { NODE_KIND_ICON, NODE_KIND_STROKE_WIDTH, NODE_KIND_TILE, NODE_KIND_TINT } from '@/components/shared/node-kind-icon';
import { cn } from '@/lib/cn';
import { NODE_KINDS, type NodeKind } from '@/lib/estimate/node-kinds';

/**
 * `NodeKindIcon` for a long read-only list (AQP-567, DEF-200): the same tile, the same 18 px glyph at the same stroke, with its name as the spoken name and the tooltip, but the glyph is a pointer into the page's
 * sprite and not a client component with its own copy of the lines. A file of its own, and for server code alone, so that the screens whose trees run in the browser (SCR-05, SCR-06) do not carry it.
 */

const kindShapeId = (kind: NodeKind): string => `node-kind-${kind}`;

/** The shapes of the four kinds for an `IconSprite`: a page that draws `NodeKindSpriteIcon` rows draws this sprite once before them. */
export const NODE_KIND_SHAPES: ReadonlyArray<ResolvedSpriteShape> = spriteShapes(NODE_KINDS.map((kind) => ({ id: kindShapeId(kind), icon: NODE_KIND_ICON[kind], strokeWidth: NODE_KIND_STROKE_WIDTH })));

/** The icon of a row's kind on its tile. It always has a name: a row of a list says its kind (`nodeKindLabel`). */
export function NodeKindSpriteIcon({ kind, label }: { readonly kind: NodeKind; readonly label: string }) {
  return (
    <span className={cn(NODE_KIND_TILE, NODE_KIND_TINT[kind])}>
      <SpriteIcon shape={kindShapeId(kind)} role="img" aria-label={label} data-node-kind={kind}>
        <title>{label}</title>
      </SpriteIcon>
    </span>
  );
}
