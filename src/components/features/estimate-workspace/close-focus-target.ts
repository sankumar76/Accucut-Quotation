/**
 * Where the focus goes when the phone's parts-tree drawer has closed after a row was chosen (DEF-240, AQP-684): the "Parts tree" button takes it only when it is LOST (nothing has it, the page itself has it, or it
 * is still inside a dialog, which is the drawer that is closing). Anything else already holds it and is kept: the form's title, when the row arrived (a client navigation) before the drawer's own focus handler ran,
 * or a field the person moved on to. The handler used to send the focus to the button every time, so a title that had just taken it was left without it for good. The element is read as plain data (`closest`), so no
 * document is needed to test the rule.
 */
export function closeFocusTarget(active: { readonly closest: (selector: string) => unknown } | null, body: unknown): 'button' | 'keep' {
  return active === null || active === body || active.closest('[role="dialog"]') !== null ? 'button' : 'keep';
}
