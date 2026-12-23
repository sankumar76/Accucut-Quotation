import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ChangePasswordForm } from '@/components/features/account/change-password-form';
import { ForgotPasswordForm } from '@/components/features/auth/forgot-password-form';
import { ResetPasswordForm } from '@/components/features/auth/reset-password-form';

/**
 * DEF-205 (AQP-572), architecture note section 7 "Component test for row 3": the CI servers run with e-mail off, so the forgot-password form is never in the server HTML an E2E sweep reads.
 * This renders the forms that need no router, as the server does, and reads what a browser would get before hydration: a post form from GuardedForm, no action, a held submit button, and
 * every field named and typed as before (A3: autofill keeps working).
 */

const SUBMIT_HELD = /<button[^>]*type="submit"[^>]*\sdisabled=""|<button[^>]*\sdisabled=""[^>]*type="submit"/;

describe('the forms the server draws before hydration are GuardedForms (DEF-205)', () => {
  it('row 3: the forgot-password form is a post form with the marker, no action, and a held submit', () => {
    const html = renderToStaticMarkup(createElement(ForgotPasswordForm));
    const tag = html.match(/<form\b[^>]*>/)?.[0] ?? '';
    expect(tag).toContain('method="post"');
    expect(tag).toContain('data-guarded-form=""');
    expect(tag).not.toMatch(/\saction=/);
    expect(html).toMatch(SUBMIT_HELD);
    expect(html).toMatch(/<input[^>]*name="email"/);
  });

  it('row 4: the change-password form keeps its three named, autocompleted password fields inside a post form with a held submit', () => {
    const html = renderToStaticMarkup(createElement(ChangePasswordForm));
    const tag = html.match(/<form\b[^>]*>/)?.[0] ?? '';
    expect(tag).toContain('method="post"');
    expect(tag).toContain('data-guarded-form=""');
    expect(tag).not.toMatch(/\saction=/);
    expect(html).toMatch(SUBMIT_HELD);
    for (const name of ['currentPassword', 'newPassword', 'repeatPassword']) expect(html).toMatch(new RegExp(`<input[^>]*name="${name}"`));
    expect(html).toContain('autoComplete="current-password"');
    expect(html).toContain('autoComplete="new-password"');
  });

  it('row 2 (QLT-05, Critical): the reset-password form keeps its two named, autocompleted password fields inside a post form with a held submit', () => {
    const html = renderToStaticMarkup(createElement(ResetPasswordForm, { token: 'invented-token' }));
    const tag = html.match(/<form\b[^>]*>/)?.[0] ?? '';
    expect(tag).toContain('method="post"');
    expect(tag).toContain('data-guarded-form=""');
    expect(tag).not.toMatch(/\saction=/);
    expect(html).toMatch(SUBMIT_HELD);
    for (const name of ['newPassword', 'repeatPassword']) expect(html).toMatch(new RegExp(`<input[^>]*name="${name}"`));
    expect(html).not.toContain('invented-token');
    expect(html).toContain('autoComplete="new-password"');
  });
});
