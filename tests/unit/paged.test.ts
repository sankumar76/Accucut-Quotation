import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { renderHook } from '../support/hook-harness';

/**
 * The shared "Show 50 more" control (DEF-248, AQP-693; ux-spec 0.94, SCR-12 "Paging" and UXA-10), pressed: there is no browser here, so the component is run with the hook harness and the button of the element tree it
 * returns is pressed. The number on the button is the real one, the announcement is singular for one, and on the last press, when the button goes, focus goes to the line that counts the rows (WCAG 2.4.3).
 */

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../support/hook-harness')).reactHooks,
}));

const { Paged } = await import('@/components/shared/paged');

type Found = ReactElement<Record<string, unknown>>;

function elementsOf(node: ReactNode, found: Found[] = []): Found[] {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) elementsOf(child, found);
  } else if (isValidElement<Record<string, unknown>>(node)) {
    found.push(node);
    elementsOf(node.props['children'] as ReactNode, found);
  }
  return found;
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return (node as ReactNode[]).map(textOf).join('');
  if (isValidElement<Record<string, unknown>>(node)) return textOf(node.props['children'] as ReactNode);
  return '';
}

const CUSTOMERS = { one: 'customer', many: 'customers' };
const ROWS = { one: 'row', many: 'rows' };

function paged(total: number, options: { readonly preview?: boolean } = {}) {
  const items = Array.from({ length: total }, (_, index) => index);
  const drawn: number[] = [];
  const props = {
    items,
    children: (shown: ReadonlyArray<number>) => {
      drawn.push(shown.length);
      return null;
    },
    ...(options.preview === true ? { noun: ROWS, of: 'rows to add' } : { noun: CUSTOMERS, countsWithNoun: true }),
  };
  const hook = renderHook(() => Paged(props) as ReactNode, undefined);
  const focused = vi.fn();
  let tree: Found[] = [];
  const render = () => {
    tree = elementsOf(hook.render());
  };
  render();
  const button = () => tree.find((element) => typeof element.props['onClick'] === 'function');
  const line = () => tree.find((element) => element.props['tabIndex'] === -1);
  const status = () => tree.find((element) => element.props['role'] === 'status');
  return {
    focused,
    drawn: () => drawn.at(-1),
    button: () => (button() === undefined ? null : textOf(button()?.props['children'] as ReactNode)),
    line: () => (line() === undefined ? null : textOf(line()?.props['children'] as ReactNode)),
    announced: () => textOf(status()?.props['children'] as ReactNode),
    /** The key of what is announced: it changes on every press, so that the same words are read again. */
    announcementKey: () => elementsOf(status()?.props['children'] as ReactNode)[0]?.key ?? null,
    press: () => {
      const ref = line()?.props['ref'] as { current: unknown };
      ref.current = { focus: focused };
      (button()?.props['onClick'] as () => void)();
      render();
    },
  };
}

describe('the button and the count', () => {
  it('says 50 more while more than 50 remain, and the real number when fewer remain', () => {
    const list = paged(120);
    expect(list.button()).toBe('Show 50 more customers');
    expect(list.line()).toBe('Showing 50 of 120 customers.');
    list.press();
    expect(list.button()).toBe('Show 20 more customers');
    expect(list.line()).toBe('Showing 100 of 120 customers.');
    expect(list.drawn()).toBe(100);
  });

  it('keeps the words of the import preview: rows, "of" its list, and a count with no noun', () => {
    const list = paged(51, { preview: true });
    expect(list.button()).toBe('Show 1 more row of rows to add');
    expect(list.line()).toBe('Showing 50 of 51.');
    list.press();
    expect(list.announced()).toBe('1 more row shown');
  });
});

describe('what a press announces', () => {
  it('says how many came, singular for one', () => {
    const many = paged(186);
    expect(many.announced()).toBe('');
    many.press();
    expect(many.announced()).toBe('50 more customers shown');

    const one = paged(51);
    one.press();
    expect(one.announced()).toBe('1 more customer shown');
  });

  it('is read again when the next press gives the same words', () => {
    const list = paged(200);
    list.press();
    const first = list.announcementKey();
    list.press();
    expect(list.announced()).toBe('50 more customers shown');
    expect(list.announcementKey()).not.toBe(first);
  });
});

describe('focus on the last press, when the button goes (WCAG 2.4.3)', () => {
  it('leaves focus on the button while more rows remain', () => {
    const list = paged(120);
    list.press();
    expect(list.button()).not.toBeNull();
    expect(list.focused).not.toHaveBeenCalled();
  });

  it('moves focus to the line that counts the rows', () => {
    const list = paged(120);
    list.press();
    list.press();
    expect(list.button()).toBeNull();
    expect(list.line()).toBe('Showing 120 of 120 customers.');
    expect(list.focused).toHaveBeenCalledTimes(1);
  });

  it('has no line and no button for a list that fits in one page', () => {
    const list = paged(50);
    expect(list.button()).toBeNull();
    expect(list.line()).toBeNull();
  });
});
