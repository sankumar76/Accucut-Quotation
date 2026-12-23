import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { GuardedForm } from '@/components/shared/guarded-form';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/components/shared/submit-button';

/**
 * DEF-205 (AQP-572): what the server sends for a form. A form is in the page's HTML before React has hydrated it, so what a browser can do with it then is decided by this markup:
 * a method that never puts the fields in the address (A5), no `action`, the marker the HTML sweep reads, and a submit button that is disabled until the form is hydrated (A2, DL-663).
 * The browser side (the buttons enabled again after hydration with the typed values in state, one press one request) is `tests/e2e/pre-hydration-submit.spec.ts`.
 */

const noop = (): undefined => undefined;

function markup(...children: Parameters<typeof createElement>[2][]): string {
  return renderToStaticMarkup(createElement(GuardedForm, { onSubmit: noop, 'aria-label': 'Example', noValidate: true, className: 'flex' }, ...children));
}

describe('GuardedForm, as the server draws it', () => {
  it('A5: is a post form with the marker, and has no action', () => {
    const html = markup();
    expect(html).toContain('method="post"');
    expect(html).toContain('data-guarded-form=""');
    expect(html).not.toMatch(/\saction=/);
  });

  it('passes the ordinary attributes through as a plain form does', () => {
    const html = markup();
    expect(html).toContain('aria-label="Example"');
    expect(html).toContain('class="flex"');
    expect(html).toContain('noValidate=""');
  });

  it('A2: a submit button inside it is disabled in the server HTML, so a press and Enter in a field send nothing', () => {
    const html = markup(createElement(SubmitButton, {}, 'Sign in'));
    expect(html).toMatch(/<button[^>]*\sdisabled=""[^>]*>Sign in/);
  });

  it('DEF-208: the held button carries transition-none (its release does not fade), and a button the client draws, and any other button, keeps the Button transitions', () => {
    const own = /(?:class="|\s)transition-none(?=\s|")/;
    expect(markup(createElement(SubmitButton, {}, 'Sign in'))).toMatch(own);
    expect(markup(createElement(Button, {}, 'Cancel'))).not.toMatch(own);
    expect(renderToStaticMarkup(createElement(SubmitButton, {}, 'Alone'))).not.toMatch(own);
    expect(markup(createElement(SubmitButton, { className: 'w-full' }, 'Sign in'))).toMatch(/class="[^"]*w-full[^"]*"/);
    // QLT-02 (#1052): the held class comes after the caller's, so a caller's own transition cannot defeat it.
    expect(markup(createElement(SubmitButton, { className: 'transition-all' }, 'Sign in'))).toMatch(own);
    expect(markup(createElement(SubmitButton, { className: 'transition-all' }, 'Sign in'))).not.toContain('transition-all');
  });

  it('a button that is not a submit button is not held, and no submit button outside a form is', () => {
    expect(markup(createElement(Button, {}, 'Cancel'))).not.toMatch(/\sdisabled=/);
    expect(renderToStaticMarkup(createElement(SubmitButton, {}, 'Alone'))).not.toMatch(/\sdisabled=/);
  });

  it('a submit button that is disabled for its own reasons stays disabled, and one that is loading is disabled and busy', () => {
    expect(markup(createElement(SubmitButton, { disabled: true }, 'Save'))).toMatch(/<button[^>]*type="submit"[^>]*\sdisabled=""/);
    expect(renderToStaticMarkup(createElement(SubmitButton, { disabled: true }, 'Save'))).toMatch(/\sdisabled=""/);
    expect(renderToStaticMarkup(createElement(SubmitButton, { loading: true }, 'Saving'))).toMatch(/aria-busy="true"/);
  });

  it('the fields are not held: a person can type before hydration, and the form brings that text into state when it is hydrated', () => {
    const html = markup(createElement('input', { name: 'email', defaultValue: '' }));
    expect(html).toContain('<input');
    expect(html).not.toMatch(/\sdisabled=/);
  });
});

describe('GuardedForm, as a type', () => {
  it('refuses action, method, encType and target (checked by tsc: a line that stops being an error fails the type-check)', () => {
    // @ts-expect-error `action` would make the form a GET form with fields in the address by design (next/form) or post somewhere else.
    createElement(GuardedForm, { onSubmit: noop, action: '/somewhere' });
    // @ts-expect-error the method is always post.
    createElement(GuardedForm, { onSubmit: noop, method: 'get' });
    // @ts-expect-error the encoding is the form's own.
    createElement(GuardedForm, { onSubmit: noop, encType: 'text/plain' });
    // @ts-expect-error a form that opens a window posts its fields there.
    createElement(GuardedForm, { onSubmit: noop, target: '_blank' });
    expect(true).toBe(true);
  });
});

describe('SubmitButton, as a type (QLT-02, #1052)', () => {
  it('refuses form, formAction, formMethod, formEncType and formTarget, which would give the button a submission of its own (checked by tsc)', () => {
    // @ts-expect-error a button that posts elsewhere is a submission the guard did not see.
    createElement(SubmitButton, { formAction: '/somewhere' });
    // @ts-expect-error the method is always post.
    createElement(SubmitButton, { formMethod: 'get' });
    // @ts-expect-error the encoding is the form's own.
    createElement(SubmitButton, { formEncType: 'text/plain' });
    // @ts-expect-error a button that opens a window posts its fields there.
    createElement(SubmitButton, { formTarget: '_blank' });
    // @ts-expect-error a button that names another form by id submits that form without the hold (QLT-1060-01, #1081).
    createElement(SubmitButton, { form: 'another-form' });
    expect(true).toBe(true);
  });
});
