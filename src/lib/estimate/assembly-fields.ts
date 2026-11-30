import { findFieldByKey } from '../fields/registry';
import type { ConfigDocument } from '../fields/schema';
import { MATERIAL_CONSIDERED_KEY, MATERIAL_IN_DRAWING_KEY } from '../fields/types';

import { isAssemblyKind } from './assembly-kind';
import type { NodeKind } from './node-kinds';
import { PART_NAME_KEYS } from './part-name-keys';

/**
 * The fields a Main Assembly and a Sub-Assembly keep (CR-02 item 1, AQP-516; assumptions A1 and A1b): Sl. No, Part No., Part Model, Description, Material in Drawing, Material Considered,
 * Treatment / Color and QTY per Assy. Every other input and output is **out of scope** for an assembly: not on its form, not needed by Calculate, read as 0 by the calculation, and not stored
 * in its calculation row or its Excel row. A value already stored under an out-of-scope field stays in the part's inputs and is never deleted or shown (A1b).
 *
 * The rule is a **scope**: the set of field IDs a row may use, or `null` for a row that may use them all. The kind is turned into a scope here and only here, so the calculation, the completeness
 * rule and the export take a scope and name no kind (`tests/unit/node-kind-not-read.test.ts`). A field is in scope by its key, so a field the Admin adds later is out of scope for an assembly.
 */

/** The keys of the eight fields an assembly keeps (the two that name a part are `PART_NAME_KEYS`). */
export const ASSEMBLY_FIELD_KEYS: ReadonlyArray<string> = ['sl-no', ...PART_NAME_KEYS, 'part-model', MATERIAL_IN_DRAWING_KEY, MATERIAL_CONSIDERED_KEY, 'treatment-color', 'qty-per-assy'];

/** What a row may use: the IDs of its fields, or `null` for every field. */
export type FieldScope = ReadonlySet<string> | null;

/** The IDs of the fields an assembly keeps, in this version of the registry (a key the version lacks is not there). */
export function assemblyFieldIds(document: ConfigDocument): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const key of ASSEMBLY_FIELD_KEYS) {
    const field = findFieldByKey(document, key);
    if (field !== undefined) ids.add(field.id);
  }
  return ids;
}

/** The scope of a row, worked out once per answer for a registry version: `scopeOf` is cheap, so a tree of 2,000 rows does one lookup of the eight fields. */
export function createScopes(document: ConfigDocument): { readonly scopeOf: (row: { readonly nodeKind: NodeKind }) => FieldScope } {
  const assembly = assemblyFieldIds(document);
  return { scopeOf: ({ nodeKind }) => (isAssemblyKind(nodeKind) ? assembly : null) };
}

/** The scope of each row by its ID, for a caller that holds rows and not their kinds (the export): worked out once for a registry version; an ID that is not in the list may use every field. */
export function scopeByNodeId(document: ConfigDocument, rows: ReadonlyArray<{ readonly id: string; readonly nodeKind: NodeKind }>): (nodeId: string) => FieldScope {
  const { scopeOf } = createScopes(document);
  const byId = new Map(rows.map((row) => [row.id, scopeOf(row)] as const));
  return (nodeId) => byId.get(nodeId) ?? null;
}

/** Is this field in the scope? `null` is every field. */
export const inScope = (scope: FieldScope, fieldId: string): boolean => scope === null || scope.has(fieldId);
