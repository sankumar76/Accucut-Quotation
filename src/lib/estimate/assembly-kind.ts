/**
 * Is this the stored kind of a Main Assembly or a Sub-Assembly? (CR-02 item 1, AQP-516.) One line, in a file of its own with no import, so the browser's part form and the server's ghost read it without
 * pulling in the registry (`assembly-fields.ts`, which turns the kind into the fields the row keeps).
 */
export const isAssemblyKind = (kind: unknown): boolean => kind === 'MAIN_ASSEMBLY' || kind === 'SUB_ASSEMBLY';

/** The same for a part's body as the server sends it (`nodeKind` in it), which a page holds as `unknown`. */
export const isAssemblyBody = (body: unknown): boolean => typeof body === 'object' && body !== null && 'nodeKind' in body && isAssemblyKind(body.nodeKind);
