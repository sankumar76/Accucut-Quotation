import { describe, expect, it } from 'vitest';

import { describeViolation, directiveOf, judgeViolations, withoutQuery } from '../support/csp-violation';

/** QLT-01 (#1052, DL-664, DL-674 (B) (b)): the addresses of a recorded violation are cut so no query or fragment (a reset token) is kept, and a test is judged against the directives it expects. */

describe('withoutQuery', () => {
  it('keeps the origin and the path, and drops the query and the fragment', () => {
    expect(withoutQuery('http://localhost:3101/reset-password?token=invented-token#part')).toBe('http://localhost:3101/reset-password');
    expect(withoutQuery('http://localhost:3101/sign-in#top')).toBe('http://localhost:3101/sign-in');
    expect(withoutQuery('http://localhost:3101/a/b?x=1&y=2')).toBe('http://localhost:3101/a/b');
  });

  it('keeps a word that is not an address (inline, eval) as it is', () => {
    expect(withoutQuery('inline')).toBe('inline');
    expect(withoutQuery('eval')).toBe('eval');
    expect(withoutQuery('')).toBe('');
  });

  it('cuts an address with no origin to its scheme, so a data: payload is not kept', () => {
    expect(withoutQuery('data:text/html,<p>invented-secret</p>')).toBe('data:');
    expect(withoutQuery('about:blank')).toBe('about:');
  });
});

describe('describeViolation and directiveOf', () => {
  it('writes directive, blocked address and document, each cut', () => {
    const entry = describeViolation('form-action', 'http://localhost:3101/sign-in?email=a%40b.example', 'http://localhost:3101/sign-in#x');
    expect(entry).toBe('form-action http://localhost:3101/sign-in @ http://localhost:3101/sign-in');
    expect(directiveOf(entry)).toBe('form-action');
  });
});

describe('judgeViolations', () => {
  const inline = 'script-src-elem inline @ http://localhost:3101/sign-in';
  const action = 'form-action http://localhost:3101/sign-in @ http://localhost:3101/sign-in';

  it('passes a test that expected nothing and recorded nothing', () => {
    expect(judgeViolations([], [])).toEqual([]);
  });

  it('fails a violation of a directive the test did not expect, and names it', () => {
    const problems = judgeViolations([inline], []);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(inline);
  });

  it('fails a violation of a directive other than the expected one', () => {
    const problems = judgeViolations([inline, action], ['form-action']);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(inline);
    expect(problems[0]).not.toContain(`; ${action}`);
  });

  it('passes a control that recorded exactly its expected directives (more than once is fine)', () => {
    expect(judgeViolations([action, action], ['form-action'])).toEqual([]);
    expect(judgeViolations([inline, 'script-src-attr inline @ x'], ['script-src-elem', 'script-src-attr'])).toEqual([]);
  });

  it('fails a control that recorded none, or only some, of its expected directives', () => {
    expect(judgeViolations([], ['form-action'])[0]).toContain('form-action');
    const some = judgeViolations(['script-src-attr inline @ x'], ['script-src-attr', 'style-src-elem']);
    expect(some).toHaveLength(1);
    expect(some[0]).toContain('style-src-elem');
  });
});
