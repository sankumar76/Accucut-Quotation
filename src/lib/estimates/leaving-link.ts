/**
 * What a click on a link says about where it leads, read without assuming anything about the event (a plain object of a test may stand in for it). Shared by the estimate page's leave guard (`leave-guard.ts`) and the
 * first-load fallback that stands in for it (`first-load-leave.ts`), so the two take the same clicks and one answer is kept (DEF-178). It holds no React, no estimate and no listener, so the page's first load can import it at the
 * cost of these few lines only.
 */

export interface ClickFacts {
  readonly target: unknown;
  readonly button: number;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

export interface AnchorFacts {
  readonly href: string;
  readonly target: string;
  readonly hasAttribute: (name: string) => boolean;
  /** The attribute as written in the page (`href` is the address it resolves to). An element has it; a plain object of a test may not. */
  readonly getAttribute?: (name: string) => string | null;
}

function isAnchor(value: unknown): value is AnchorFacts {
  return (
    typeof value === 'object' &&
    value !== null &&
    'href' in value &&
    typeof value.href === 'string' &&
    'target' in value &&
    typeof value.target === 'string' &&
    'hasAttribute' in value &&
    typeof value.hasAttribute === 'function'
  );
}

/** The link a click happened in, or null: the target is read as what it is (an element has `closest`), never assumed. */
export function anchorOf(target: unknown): AnchorFacts | null {
  if (typeof target !== 'object' || target === null || !('closest' in target) || typeof target.closest !== 'function') return null;
  const found: unknown = target.closest('a[href]');
  return isAnchor(found) ? found : null;
}

/** What a click event says, read without assuming it is a mouse event: anything that is not a left click reads as button -1 and so never leaves. */
export function clickFactsOf(event: Event): ClickFacts {
  // A key the event does not have reads as undefined, so as not held.
  const flag = (name: string): boolean => Reflect.get(event, name) === true;
  const button: unknown = Reflect.get(event, 'button');
  return { target: event.target, button: typeof button === 'number' ? button : -1, metaKey: flag('metaKey'), ctrlKey: flag('ctrlKey'), shiftKey: flag('shiftKey'), altKey: flag('altKey') };
}

/**
 * The address inside the portal that a click would take the person to, or null for a click that does not leave this page: another mouse button or a held key (a new tab), a link that opens elsewhere
 * or downloads, another site, the same address, or only a different `#`.
 */
export function leavingLinkOf(click: ClickFacts, location: { readonly href: string; readonly origin: string }): string | null {
  const link = plainLinkOf(click, location);
  if (link === null) return null;
  const { to, here } = link;
  if (to.origin !== location.origin || (to.pathname === here.pathname && to.search === here.search)) return null;
  return `${to.pathname}${to.search}${to.hash}`;
}

/** The address (path, query and `#`) of a plain click on a link to another place on THIS page: the same path and query, with a `#`. Null for anything else, including a link to the same address with no `#`. */
export function fragmentLinkOf(click: ClickFacts, location: { readonly href: string; readonly origin: string }): string | null {
  const link = plainLinkOf(click, location);
  if (link === null) return null;
  const { to, here } = link;
  if (to.origin !== location.origin || to.pathname !== here.pathname || to.search !== here.search || to.hash === '') return null;
  return `${to.pathname}${to.search}${to.hash}`;
}

/** The link a plain click would follow to ANOTHER PAGE of the portal (another path, on this site), or null: what the first-load fallback takes. A link to another row or a place on this page is not one. */
export function otherPageLinkOf(click: ClickFacts, location: { readonly href: string; readonly origin: string }): AnchorFacts | null {
  const link = plainLinkOf(click, location);
  return link === null || link.to.origin !== location.origin || link.to.pathname === link.here.pathname ? null : link.anchor;
}

/** A left click, with no key held, on a link that opens in this frame and does not download: the link's address and the page's, or null. */
function plainLinkOf(click: ClickFacts, location: { readonly href: string; readonly origin: string }): { readonly to: URL; readonly here: URL; readonly anchor: AnchorFacts } | null {
  if (click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  const anchor = anchorOf(click.target);
  if (anchor === null || anchor.hasAttribute('download') || (anchor.target !== '' && anchor.target !== '_self')) return null;
  try {
    return { to: new URL(anchor.href, location.href), here: new URL(location.href), anchor };
  } catch {
    return null;
  }
}
