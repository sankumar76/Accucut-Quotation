/**
 * A row that is a Part, for a test that types values into it (CR-02 item 1, AQP-516). A Main Assembly keeps only eight fields, so a test about the part form's save, completeness, Calculate or export needs a row of the kind that
 * keeps them all. The service only adds a Main Assembly at the top, so such a test adds one (which gives the row its place, its Sl. No and its revisions) and the kind is set in the database, as a legacy tree's was. The rules of
 * the tree are not the subject of these tests (`tests/integration/estimates/node-kinds.test.ts` and `tree.test.ts` are).
 */
export interface OwnerQueries {
  query(text: string, values?: unknown[]): Promise<unknown>;
}

/** Sets the kind of the row to Part and answers its ID, so a call can wrap `(await service.addPart(...)).nodeId`. */
export async function makePart(owner: OwnerQueries, nodeId: string): Promise<string> {
  await owner.query("UPDATE estimate_nodes SET node_kind = 'PART' WHERE id = $1::uuid", [nodeId]);
  return nodeId;
}
