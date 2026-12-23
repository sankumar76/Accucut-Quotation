import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { CancelForm } from '@/components/features/estimate-cancel/cancel-dialog';
import { RemoveForm } from '@/components/features/estimate-remove-price/remove-dialog';
import { HandOverForm } from '@/components/features/users/hand-over-dialog';

/**
 * CR-03 C3-7 (AQP-675), AC-C37-9 (AC-CR3-37; ux-spec 0.88 items 12; review QLT-05 (b)): what the three password dialogs that this story gave a locked state draw in it, as behaviour and not as a search of the source. In the
 * locked state the password field and the main button are off, the secondary button (Keep the approval, Keep the price, Cancel) is still on, and the alert under the field holds the server's sentence, what was not done, and
 * the shared sentence. Where focus goes is the E2E specs' (a static render has no focus). The words are written out here from the spec, not imported. Every name is invented.
 */

// Radix's dialog parts need the dialog around them, which is drawn in a portal and not on the server: plain elements stand in for them, so the states of the form are what is read.
vi.mock('@/components/ui/alert-dialog', async () => {
  const { createElement: h } = await import('react');
  const part = (tag: string) => (props: { children?: React.ReactNode; disabled?: boolean }) => h(tag, props.disabled === true ? { disabled: true } : {}, props.children);
  return {
    AlertDialog: part('div'),
    AlertDialogContent: part('div'),
    AlertDialogHeader: part('div'),
    AlertDialogFooter: part('div'),
    AlertDialogTitle: part('h2'),
    AlertDialogDescription: part('p'),
    AlertDialogCancel: part('button'),
  };
});

// A server-drawn form holds its submit button off until React has hydrated it (DEF-205), which would make every main button look off here: a plain form stands in, so the button is off only for the dialog's own reasons.
vi.mock('@/components/shared/guarded-form', async () => {
  const { createElement: h } = await import('react');
  return { GuardedForm: (props: { children?: React.ReactNode; className?: string }) => h('form', { className: props.className }, props.children) };
});

const SHARED = 'Other actions that ask for your password are paused for that time too.';
const SERVER = 'Too many wrong passwords. Try again in 15 minutes.';
const TYPED = 'Invented-pw-1';
const noop = (): void => undefined;
const decoded = (html: string): string => html.replaceAll('&quot;', '"').replaceAll('&#x27;', "'");

/** The opening tag of the first element of `tag` whose inner text contains `text`. */
const tagWith = (html: string, tag: string, text: string): string => {
  const found = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>(?:(?!</${tag}>)[\\s\\S])*${text}`, 'g'))].at(-1)?.[0] ?? '';
  return found.slice(0, found.indexOf('>') + 1);
};
const passwordInput = (html: string): string => /<input[^>]*type="password"[^>]*>/.exec(html)?.[0] ?? '';
const isOff = (tagText: string): boolean => /\sdisabled(=|\s|>)/.test(tagText);

describe('Cancel approval, locked (SCR-06, ux-spec 0.88)', () => {
  const draw = (phase: Parameters<typeof CancelForm>[0]['cancelling']['phase']): string =>
    decoded(
      renderToStaticMarkup(
        createElement(CancelForm, {
          props: { open: true, onOpenChange: noop, estimateId: 'e1', approvalId: 'a1', code: 'Q-2026-0318', status: 'APPROVED', engineerName: 'Invented Engineer', onCancelled: noop, onStale: noop, onCloseAutoFocus: noop },
          cancelling: { reason: 'Invented reason.', password: TYPED, reasonError: null, passwordError: null, phase, setReason: noop, setPassword: noop, submit: () => Promise.resolve() },
        }),
      ),
    );

  it('turns the password field and Cancel approval off, keeps "Keep the approval" on, and says the approval was not cancelled and the shared sentence in an alert under the field', () => {
    const html = draw({ kind: 'locked', message: `${SERVER} The approval was not cancelled. ${SHARED}` });
    expect(isOff(passwordInput(html))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Cancel approval'))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Keep the approval'))).toBe(false);
    expect(html).toContain(`${SERVER} The approval was not cancelled. ${SHARED}`);
    expect(html).toContain('role="alert"');
    expect(html.indexOf('type="password"')).toBeLessThan(html.indexOf('The approval was not cancelled.'));
  });

  it('leaves the field and the button on when nothing is locked', () => {
    const html = draw({ kind: 'editing' });
    expect(isOff(passwordInput(html))).toBe(false);
    expect(isOff(tagWith(html, 'button', 'Cancel approval'))).toBe(false);
    expect(html).not.toContain(SHARED);
  });
});

describe('Remove price, locked (SCR-06, ux-spec 0.88)', () => {
  const draw = (phase: Parameters<typeof RemoveForm>[0]['removing']['phase']): string =>
    decoded(
      renderToStaticMarkup(
        createElement(RemoveForm, {
          props: { open: true, onOpenChange: noop, estimateId: 'e1', approvalId: 'a1', priceLabel: 'the approved price', onRemoved: noop, onStale: noop, onCloseAutoFocus: noop },
          removing: { password: TYPED, passwordError: null, phase, setPassword: noop, submit: () => Promise.resolve() },
        }),
      ),
    );

  it('turns the password field and Remove price off, keeps "Keep the price" on, and says the price was not removed and the shared sentence in an alert under the field', () => {
    const html = draw({ kind: 'locked', message: `${SERVER} The price was not removed. ${SHARED}` });
    expect(isOff(passwordInput(html))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Remove price'))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Keep the price'))).toBe(false);
    expect(html).toContain(`${SERVER} The price was not removed. ${SHARED}`);
    expect(html).toContain('role="alert"');
    expect(html.indexOf('type="password"')).toBeLessThan(html.indexOf('The price was not removed.'));
  });

  it('leaves the field and the button on when nothing is locked', () => {
    const html = draw({ kind: 'editing' });
    expect(isOff(passwordInput(html))).toBe(false);
    expect(isOff(tagWith(html, 'button', 'Remove price'))).toBe(false);
    expect(html).not.toContain(SHARED);
  });
});

describe('Admin hand-over, locked (SCR-14, ux-spec 0.88)', () => {
  const PERSON = { id: 'u1', name: 'Invented Lead', email: 'lead@example.invalid', role: 'LEAD', isActive: true } as const;
  const draw = (phase: Parameters<typeof HandOverForm>[0]['handing']['phase']): string =>
    decoded(
      renderToStaticMarkup(
        createElement(HandOverForm, {
          candidates: [PERSON],
          handing: { chosenId: 'u1', chosenError: null, password: TYPED, passwordError: null, phase, choose: noop, dropChoice: noop, typePassword: noop, submit: () => Promise.resolve() },
        }),
      ),
    );

  it('turns the password field and Hand over off, keeps Cancel on, and says the Admin role was not handed over and the shared sentence in an alert under the field', () => {
    const html = draw({ kind: 'locked', message: `${SERVER} The Admin role was not handed over. ${SHARED}` });
    expect(isOff(passwordInput(html))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Hand over'))).toBe(true);
    expect(isOff(tagWith(html, 'button', 'Cancel'))).toBe(false);
    expect(html).toContain(`${SERVER} The Admin role was not handed over. ${SHARED}`);
    expect(html).toContain('role="alert"');
    expect(html.indexOf('type="password"')).toBeLessThan(html.indexOf('The Admin role was not handed over.'));
  });

  it('leaves the field and the button on when nothing is locked', () => {
    const html = draw({ kind: 'editing' });
    expect(isOff(passwordInput(html))).toBe(false);
    expect(isOff(tagWith(html, 'button', 'Hand over'))).toBe(false);
    expect(html).not.toContain(SHARED);
  });
});
