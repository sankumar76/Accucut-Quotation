/**
 * The kinds of a parts-tree row and which kind may sit under which (CR-01 item 3A, AQP-403; SPEC section 6.1; architecture section 4.12 e; ADR-020 K1). Pure code: the server
 * reads `ALLOWED_CHILDREN` to refuse an add, and the browser reads the same table to offer the "+" menu (story 3C), so the menu offers exactly what the server accepts.
 *
 * **Four kinds are stored** (`estimate_nodes.node_kind`): Main Assembly, Sub-Assembly, Part and Fastener. **"Sub-part" is not stored**: it is how a PART is named when
 * its parent holds two or more PARTs (`nodeKindLabel`), so an add or a delete renames the siblings at once and no kind can go stale. The kind never changes after the row is added.
 * The calculation does not read it.
 */

export const NODE_KINDS = ['MAIN_ASSEMBLY', 'SUB_ASSEMBLY', 'PART', 'FASTENER'] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

/** The parent an add is made under: a kind, or `TOP` for the top level of the tree (an add with no parent). */
export type ParentKind = NodeKind | 'TOP';

/**
 * Which kinds a new row may have under each kind of parent (SPEC 6.1, tests 14.30; CR-02 item 2, AQP-517: a Sub-Assembly may also hold Sub-Assemblies, to any depth). One table, one source. Only **new** adds are checked against it: a legacy tree that is deeper
 * than this allows stays as it is (AC-6), and a move within one parent never changes a tree's shape.
 */
export const ALLOWED_CHILDREN: Readonly<Record<ParentKind, ReadonlyArray<NodeKind>>> = Object.freeze({
  TOP: Object.freeze<NodeKind[]>(['MAIN_ASSEMBLY']),
  MAIN_ASSEMBLY: Object.freeze<NodeKind[]>(['SUB_ASSEMBLY', 'PART', 'FASTENER']),
  SUB_ASSEMBLY: Object.freeze<NodeKind[]>(['SUB_ASSEMBLY', 'PART', 'FASTENER']),
  PART: Object.freeze<NodeKind[]>(['FASTENER']),
  FASTENER: Object.freeze<NodeKind[]>([]),
});

/**
 * The deepest a tree may grow when a row is **added** (CR-02 item 2, AQP-517; assumption A2): 10 levels, a Main Assembly being level 1. Depth was unlimited, but a Sub-Assembly may now hold Sub-Assemblies, and the Sl. No of a deep row is
 * kept in records that bound its length (60 characters in the audit trail, 100 in a calculation). At 10 levels an Sl. No is at most 49 characters even with the 2,000 parts an estimate may hold. Only a new add is refused: a legacy tree that
 * is deeper stays as it is, and a move never changes a row's depth (it stays under its own parent).
 */
export const MAX_TREE_DEPTH = 10;

/** The name of each stored kind, as it is shown (the PART's name depends on its siblings: `nodeKindLabel`). */
export const NODE_KIND_NAMES: Readonly<Record<NodeKind, string>> = Object.freeze({
  MAIN_ASSEMBLY: 'Main Assembly',
  SUB_ASSEMBLY: 'Sub-Assembly',
  PART: 'Part',
  FASTENER: 'Fastener',
});

/** May a row of `child` kind be added under a parent of this kind (`null`: the top level)? */
export function isAllowedChild(parent: NodeKind | null, child: NodeKind): boolean {
  return ALLOWED_CHILDREN[parent ?? 'TOP'].includes(child);
}

/** The first kind the table allows under this parent, or null when it allows none (a Fastener). The interim "Add sub-part" button of the existing screen uses it until the "+" menu (3C). */
export function firstAllowedChild(parent: NodeKind): NodeKind | null {
  return ALLOWED_CHILDREN[parent][0] ?? null;
}

/**
 * The IDs of the rows that hold at least one PART directly (AQP-449, DEF-092): the "+" menu of such a row names its Part item "Sub-part", because the Part it adds will be the second (`nodeKindLabel`). Only PART children
 * count; Sub-Assembly and Fastener children and the Parts of a deeper row do not.
 */
export function parentIdsHoldingPart(nodes: ReadonlyArray<{ readonly parentId: string | null; readonly nodeKind: NodeKind }>): ReadonlySet<string> {
  const holders = new Set<string>();
  for (const node of nodes) if (node.nodeKind === 'PART' && node.parentId !== null) holders.add(node.parentId);
  return holders;
}

/** What `nodeKindLabel` needs of a row: its place and its stored kind. */
export interface KindedNode {
  readonly id: string;
  readonly parentId: string | null;
  readonly nodeKind: NodeKind;
}

/**
 * The name of a row's kind (AC-4, 14.31): "Part" when it is the only PART under its parent, "Sub-part" when there are two or more, the kind's own name for every other kind.
 * Derived on read and never stored. `siblings` are the rows to look at; only those under the same parent count, and the row itself counts once whether or not it is in the list.
 */
export function nodeKindLabel(node: KindedNode, siblings: ReadonlyArray<KindedNode>): string {
  if (node.nodeKind !== 'PART') return NODE_KIND_NAMES[node.nodeKind];
  const otherParts = siblings.some((sibling) => sibling.id !== node.id && sibling.parentId === node.parentId && sibling.nodeKind === 'PART');
  return otherParts ? 'Sub-part' : NODE_KIND_NAMES.PART;
}
