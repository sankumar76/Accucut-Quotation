import { describe, expect, it } from 'vitest';

import { describeViolation, directiveOf, flushReports, judgeViolations, ViolationLog, ViolationSink, withoutQuery } from '../support/csp-violation';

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

describe('ViolationLog (QLT-1085-03: a report after the verdict never counts)', () => {
  it('returns what was recorded before it was closed, and nothing late', () => {
    const late: string[] = [];
    const log = new ViolationLog((entry) => late.push(entry));
    log.record('form-action a @ b');
    log.record('style-src-elem inline @ b');
    expect(log.close()).toEqual(['form-action a @ b', 'style-src-elem inline @ b']);
    log.record('script-src-elem inline @ b');
    expect(late).toEqual(['script-src-elem inline @ b']);
    expect(judgeViolations(log.close(), [])).toHaveLength(1);
    expect(log.close()).not.toContain('script-src-elem inline @ b');
  });

  it('does not hand a report to onLate while the record is still open', () => {
    const late: string[] = [];
    const log = new ViolationLog((entry) => late.push(entry));
    log.record('form-action a @ b');
    expect(late).toEqual([]);
  });
});

describe('flushReports', () => {
  it('waits for every round trip, so a report sent before it has arrived', async () => {
    const order: string[] = [];
    const slow = async (): Promise<void> => {
      await new Promise((done) => setTimeout(done, 20));
      order.push('slow');
    };
    const quick = async (): Promise<void> => {
      order.push('quick');
    };
    await flushReports([slow, quick]);
    expect(order).toEqual(['quick', 'slow']);
  });

  it('ignores a round trip that fails (the page closed meanwhile)', async () => {
    await expect(flushReports([() => Promise.reject(new Error('Target closed'))])).resolves.toBeUndefined();
  });

  it('gives up on a round trip that never answers, after the limit', async () => {
    const started = Date.now();
    await flushReports([() => new Promise<never>(() => undefined)], 30);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('does nothing for no pages', async () => {
    await expect(flushReports([])).resolves.toBeUndefined();
  });
});

describe('withoutQuery: the addresses with most at stake (QLT-1085-05, #1086)', () => {
  it('drops the user name and the password of an address', () => {
    expect(withoutQuery('http://user:secret@host.example/x?token=t')).toBe('http://host.example/x');
  });

  it('cuts a javascript: address to its scheme, so its code is not kept', () => {
    expect(withoutQuery('javascript:window.invented = 1')).toBe('javascript:');
  });

  it('cuts a blob: address to the page that made it, without a query or a fragment', () => {
    expect(withoutQuery('blob:http://localhost:3101/6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f?x=1#y')).toBe('blob:http://localhost:3101/6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f');
  });

  it('cuts an opaque blob: address, or one that was made by a page with no origin, to blob:', () => {
    expect(withoutQuery('blob:control-that-does-not-exist')).toBe('blob:');
    expect(withoutQuery('blob:null/6f1c2d3e')).toBe('blob:');
    expect(withoutQuery('blob:data:text/html,<p>invented-secret</p>')).toBe('blob:');
  });
});

describe('judgeViolations: a held report (QLT-1092-01)', () => {
  const heldAction = 'form-action http://localhost:3101/other @ http://localhost:3101/other';

  it('names a held report as held from outside any test, and fails the test that was handed it', () => {
    const problems = judgeViolations([], [], [heldAction]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('held from outside any test');
    expect(problems[0]).toContain(heldAction);
  });

  it('does not let a held report satisfy a directive the test expects: a control that saw only a held report still fails', () => {
    const problems = judgeViolations([], ['form-action'], [heldAction]);
    expect(problems).toHaveLength(2);
    expect(problems.join(' ')).toContain('expected a violation of form-action and none was reported');
    expect(problems.join(' ')).toContain('held from outside any test');
  });

  it('judges a control by its own reports only: its own report passes the expectation, and the held one is still named', () => {
    const own = 'form-action http://localhost:3101/own @ http://localhost:3101/own';
    const problems = judgeViolations([own], ['form-action'], [heldAction]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(heldAction);
    expect(problems[0]).not.toContain('/own');
  });

  it('adds nothing when no report was held', () => {
    expect(judgeViolations([], [], [])).toEqual([]);
    expect(judgeViolations([], [])).toEqual([]);
  });
});

describe('ViolationSink (QLT-1085-01, #1086: every context of a worker is watched)', () => {
  const noLate = (): void => undefined;

  it('gives the report of a context made during a test to that test', () => {
    const sink = new ViolationSink();
    const log = sink.begin(noLate);
    const report = sink.reporter();
    report('form-action a @ b');
    expect(log.close()).toEqual(['form-action a @ b']);
  });

  it('keeps the report of the own context of a test out of the next test, after the verdict', () => {
    const sink = new ViolationSink();
    const late: string[] = [];
    const first = sink.begin((entry) => late.push(entry));
    const report = sink.reporter();
    first.close();
    sink.end();
    const second = sink.begin(noLate);
    report('style-src-elem inline @ b');
    expect(late).toEqual(['style-src-elem inline @ b']);
    expect(second.close()).toEqual([]);
  });

  it('gives the report of a beforeAll context to the test that is running', () => {
    const sink = new ViolationSink();
    const report = sink.reporter();
    const log = sink.begin(noLate);
    report('form-action a @ b');
    expect(log.close()).toEqual(['form-action a @ b']);
  });

  it('holds what a beforeAll context reports while no test runs, and gives it to the next test MARKED as held, not as its own', () => {
    const sink = new ViolationSink();
    const report = sink.reporter();
    report('script-src-elem inline @ b');
    const log = sink.begin(noLate);
    expect(log.held()).toEqual(['script-src-elem inline @ b']);
    expect(log.close()).toEqual([]);
    expect(sink.takeHeld()).toEqual([]);
  });

  it('holds a report between two tests, and the next test fails with it named as held (QLT-1092-01)', () => {
    const sink = new ViolationSink();
    const report = sink.reporter();
    const first = sink.begin(noLate);
    first.close();
    sink.end();
    report('form-action a @ b');
    const second = sink.begin(noLate);
    const problems = judgeViolations(second.close(), [], second.held());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('held from outside any test');
    expect(problems[0]).toContain('form-action a @ b');
  });

  it('keeps a report of the test itself apart from a held one', () => {
    const sink = new ViolationSink();
    const held = sink.reporter();
    held('script-src-elem inline @ held-page');
    const log = sink.begin(noLate);
    sink.reporter()('form-action own @ own-page');
    expect(log.close()).toEqual(['form-action own @ own-page']);
    expect(log.held()).toEqual(['script-src-elem inline @ held-page']);
  });

  it('prints a held report that arrives after the verdict as late, and does not hand it to the test', () => {
    const late: string[] = [];
    const log = new ViolationLog((entry) => late.push(entry));
    log.close();
    log.recordHeld('form-action a @ b');
    expect(late).toEqual(['form-action a @ b']);
    expect(log.held()).toEqual([]);
  });

  it('hands over what is held when the worker ends, so it can be printed and fails nothing', () => {
    const sink = new ViolationSink();
    sink.reporter()('form-action a @ b');
    expect(sink.takeHeld()).toEqual(['form-action a @ b']);
    expect(sink.takeHeld()).toEqual([]);
  });
});
