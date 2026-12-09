import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FormField } from '@/components/shared/form-field';
import { Notice } from '@/components/shared/notice';
import { AlertDialog, AlertDialogCancel, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { GuardedForm } from '@/components/shared/guarded-form';
import { SubmitButton } from '@/components/shared/submit-button';
import { Textarea } from '@/components/ui/textarea';
import { UnlockDialog, type UnlockDialogProps } from '@/components/features/estimate-unlock/unlock-dialog';

/**
 * CR-02 AQP-521 (Send back to Engineer; DL-523; QLT-G-01): the logic of `SendBackFormHost`, the dialog's second form, run without a browser. The project has no DOM library and takes none for this (no new dependency),
 * so React's three hooks that the dialog uses are replaced by a small hand-driven store (`harness`): the component function is called, its element tree is read for what the person would see (the words, the field's
 * error, the notices, the buttons), the handlers a person would fire (typing, pressing Send back) are called, and the function is called again for the next state. `fetch` is replaced, so the request that the dialog
 * really sends (`sendBackEstimate`, with its path and body) is the one judged. What it checks: the dialog chooses the send-back form only for `sendBack` (so a Prepared estimate's button never reaches the unlock's
 * route); the reason rule (an empty reason, spaces and a reason over 500 characters are refused under the field and send nothing); the request (the send-back path, the reason trimmed, one request for two presses);
 * the good answer (`onUnlocked`); the 422 under `reason` (shown under the field, text kept, no refresh); a refusal (the server's own sentence in a danger notice, then `onStale` so the page is read again); an
 * answer that is lost (the "could not confirm" sentence, `onStale`, and Send back usable again); and that the dialog cannot be dismissed while a request is under way. What a browser alone can judge (focus, the first
 * load, the page after the refresh, axe) is `tests/e2e/estimate-send-back.spec.ts`. Every name, ID and number is invented.
 */

type Frame = { slots: unknown[]; cursor: number };

const harness = vi.hoisted(() => {
  let frame: { slots: unknown[]; cursor: number } = { slots: [], cursor: 0 };
  return {
    use(next: { slots: unknown[]; cursor: number }): void {
      frame = next;
      frame.cursor = 0;
    },
    useState(initial: unknown): [unknown, (value: unknown) => void] {
      const mine = frame;
      const at = mine.cursor;
      mine.cursor += 1;
      if (mine.slots.length <= at) mine.slots[at] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
      const set = (value: unknown): void => {
        mine.slots[at] = typeof value === 'function' ? (value as (previous: unknown) => unknown)(mine.slots[at]) : value;
      };
      return [mine.slots[at], set];
    },
    useRef(initial: unknown): { current: unknown } {
      const mine = frame;
      const at = mine.cursor;
      mine.cursor += 1;
      if (mine.slots.length <= at) mine.slots[at] = { current: initial };
      return mine.slots[at] as { current: unknown };
    },
    useEffect(): void {
      // Effects (the focus moves) belong to the browser test.
    },
  };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  const overrides = { useState: harness.useState, useRef: harness.useRef, useEffect: harness.useEffect };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

interface Found {
  readonly type: unknown;
  readonly props: Record<string, unknown>;
}

const FIELD_CONTROL = { id: 'unlock-reason', 'aria-describedby': undefined, 'aria-invalid': undefined };

const isElement = (node: unknown): node is Found => typeof node === 'object' && node !== null && 'type' in node && 'props' in node;

/** Every element of a tree that a component function returned, in document order. A child that is a function (a field's render prop) is called with the control a field would hand it. */
function elementsOf(node: ReactNode | ((control: typeof FIELD_CONTROL) => ReactNode)): Found[] {
  if (Array.isArray(node)) return node.flatMap((child: ReactNode) => elementsOf(child));
  if (!isElement(node)) return [];
  const children = node.props['children'] as ReactNode | ((control: typeof FIELD_CONTROL) => ReactNode);
  return [node, ...elementsOf(typeof children === 'function' ? children(FIELD_CONTROL) : children)];
}

/** The words an element holds, joined: what a person reads in it. */
function wordsOf(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join('');
  return isElement(node) ? wordsOf(node.props['children']) : '';
}

const ESTIMATE = '00000000-0000-4000-8000-0000000000e3';
const CODE = 'Q-2026-0042';
const REASON = 'The cutting length of the base plate is not what the drawing says.';
const SEND_BACK_INTRO =
  "Sending back returns the estimate to Draft, clears its figures and reopens the task in the Engineer's Open queue, so the inputs can be changed. It is logged with your reason.";
const UNCONFIRMED_START = 'We could not confirm that it was sent back.';
const APPROVED_SENTENCE = 'This estimate is approved and locked. Unlock it first.';

const answer = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' } });
const problem = (status: number, code: string, title: string, errors?: ReadonlyArray<{ field: string; message: string }>): Response =>
  answer({ type: 'about:blank', title, status, code, ...(errors === undefined ? {} : { errors }) }, status);

const fetchMock = vi.fn<typeof fetch>();
const onUnlocked = vi.fn();
const onStale = vi.fn();
const onOpenChange = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  onUnlocked.mockReset();
  onStale.mockReset();
  onOpenChange.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const propsOf = (sendBack: boolean | undefined): UnlockDialogProps => ({
  open: true,
  onOpenChange,
  estimateId: ESTIMATE,
  code: CODE,
  onUnlocked,
  onStale,
  onCloseAutoFocus: () => undefined,
  sendBack,
});

/** The dialog as a Prepared estimate's button would open it, and its form host as a person would use it: `view()` is what is on screen now; the handlers are the person's. */
function openDialogWith(sendBack: boolean | undefined) {
  const dialogFrame: Frame = { slots: [], cursor: 0 };
  harness.use(dialogFrame);
  const dialog = elementsOf(UnlockDialog(propsOf(sendBack)) as ReactNode);
  const host = dialog.find((element) => typeof element.type === 'function' && element.type.name.endsWith('FormHost'));
  if (host === undefined) throw new Error('The dialog drew no form host.');
  const hostFrame: Frame = { slots: [], cursor: 0 };
  const inFlight = host.props['inFlightRef'] as { current: boolean };

  const view = () => {
    harness.use(hostFrame);
    const tree = elementsOf((host.type as (props: unknown) => ReactNode)(host.props));
    const field = tree.find((element) => element.type === FormField);
    const textarea = tree.find((element) => element.type === Textarea);
    const form = tree.find((element) => element.type === GuardedForm);
    const submit = tree.find((element) => element.type === SubmitButton);
    const cancel = tree.find((element) => element.type === AlertDialogCancel);
    if (field === undefined || textarea === undefined || form === undefined || submit === undefined || cancel === undefined) throw new Error('The form is missing a part.');
    return {
      title: wordsOf(tree.find((element) => element.type === AlertDialogTitle)),
      description: wordsOf(tree.find((element) => element.type === AlertDialogDescription)),
      label: field.props['label'] as string,
      hint: field.props['hint'] as string,
      error: field.props['error'] as string | undefined,
      reason: textarea.props['value'] as string,
      textarea: textarea.props,
      notices: tree.filter((element) => element.type === Notice).map((element) => ({ tone: element.props['tone'], words: wordsOf(element.props['children']) })),
      cancelLabel: wordsOf(cancel),
      cancelDisabled: cancel.props['disabled'] as boolean,
      submitLabel: wordsOf(submit),
      submitLoading: submit.props['loading'] as boolean,
      form: form.props,
    };
  };

  const type = (value: string): void => {
    const textarea = view().textarea as { onChange: (event: { target: { value: string } }) => void };
    textarea.onChange({ target: { value } });
  };
  /** The press of Send back: the form's own submit, with a fake event; waits until the request that it started has been answered (the dialog's flag of a request under way goes down). */
  const press = async (): Promise<void> => {
    const prevented = vi.fn();
    (view().form['onSubmit'] as (event: { preventDefault: () => void }) => void)({ preventDefault: prevented });
    expect(prevented).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(inFlight.current).toBe(false);
    });
  };
  return { dialog, host, view, type, press, inFlight };
}

const openDialog = () => openDialogWith(true);

describe('the dialog chooses its form', () => {
  it('draws the send-back form when it is told "sendBack", and the unlock form otherwise', () => {
    expect(openDialogWith(true).host.type).toHaveProperty('name', 'SendBackFormHost');
    expect(openDialogWith(undefined).host.type).toHaveProperty('name', 'UnlockFormHost');
    expect(openDialogWith(false).host.type).toHaveProperty('name', 'UnlockFormHost');
  });
});

describe('the form as it opens', () => {
  it('says what a send-back does, asks for the reason with its hint, and offers the safe choice and Send back; nothing has been sent and no notice shows', () => {
    const { view } = openDialog();
    const screen = view();
    expect(screen.title).toBe(`Send back ${CODE} to the Engineer`);
    expect(screen.description).toBe(SEND_BACK_INTRO);
    expect(screen.label).toBe('Reason for sending back');
    expect(screen.hint).toBe('Enter a reason. It is kept in the audit log.');
    expect(screen.error).toBeUndefined();
    expect(screen.reason).toBe('');
    expect(screen.textarea).toMatchObject({ name: 'reason', required: true, autoComplete: 'off', disabled: false });
    expect(screen.cancelLabel).toBe('Keep it prepared');
    expect(screen.cancelDisabled).toBe(false);
    expect(screen.submitLabel).toBe('Send back');
    expect(screen.submitLoading).toBe(false);
    expect(screen.notices).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('the reason rule', () => {
  it.each([
    ['empty', '', 'Enter a reason.'],
    ['only spaces', '     ', 'Enter a reason.'],
    ['over 500 characters', 'x'.repeat(501), 'Use 500 characters or fewer.'],
  ])('a reason that is %s is refused under the field with the rule\'s sentence, the text is kept and nothing is sent', async (_name, typed, sentence) => {
    const { view, type, press } = openDialog();
    type(typed);
    await press();
    const screen = view();
    expect(screen.error).toBe(sentence);
    expect(screen.reason).toBe(typed);
    expect(screen.submitLoading).toBe(false);
    expect(screen.notices).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onUnlocked).not.toHaveBeenCalled();
    expect(onStale).not.toHaveBeenCalled();
  });

  it('typing again clears the error', async () => {
    const { view, type, press } = openDialog();
    await press();
    expect(view().error).toBe('Enter a reason.');
    type('A');
    expect(view().error).toBeUndefined();
  });

  it('a reason of exactly 500 characters is allowed', async () => {
    fetchMock.mockResolvedValue(answer({ status: 'DRAFT' }));
    const { type, press } = openDialog();
    type('x'.repeat(500));
    await press();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('the request', () => {
  it('posts the reason, trimmed, to the send-back path of the estimate, and no other route', async () => {
    fetchMock.mockResolvedValue(answer({ status: 'DRAFT' }));
    const { type, press } = openDialog();
    type(`  ${REASON}  `);
    await press();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [path, init] = fetchMock.mock.calls[0] ?? [];
    expect(path).toBe(`/api/v1/estimates/${ESTIMATE}/send-back`);
    expect(init).toMatchObject({ method: 'POST' });
    expect(JSON.parse(String(init?.body))).toEqual({ reason: REASON });
  });

  it('shows "Sending back" with the buttons held while the request is under way, and a second press sends no second request', async () => {
    let answerIt: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          answerIt = resolve;
        }),
    );
    const { view, type, inFlight } = openDialog();
    type(REASON);
    const submit = view().form['onSubmit'] as (event: { preventDefault: () => void }) => void;
    submit({ preventDefault: () => undefined });

    const saving = view();
    expect(saving.submitLabel).toBe('Sending back');
    expect(saving.submitLoading).toBe(true);
    expect(saving.cancelDisabled).toBe(true);
    expect(saving.textarea).toMatchObject({ disabled: true });
    expect(inFlight.current).toBe(true);

    submit({ preventDefault: () => undefined });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    answerIt(answer({ status: 'DRAFT' }));
    await vi.waitFor(() => {
      expect(inFlight.current).toBe(false);
    });
    expect(onUnlocked).toHaveBeenCalledTimes(1);
  });

  it('the dialog cannot be dismissed while the request is under way, and can be before and after', async () => {
    let answerIt: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          answerIt = resolve;
        }),
    );
    const { dialog, view, type } = openDialog();
    const alert = dialog.find((element) => element.type === AlertDialog);
    const change = alert?.props['onOpenChange'] as (open: boolean) => void;
    change(false);
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockReset();
    type(REASON);
    (view().form['onSubmit'] as (event: { preventDefault: () => void }) => void)({ preventDefault: () => undefined });
    change(false);
    expect(onOpenChange).not.toHaveBeenCalled();
    change(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);

    answerIt(answer({ status: 'DRAFT' }));
    await vi.waitFor(() => {
      expect(onUnlocked).toHaveBeenCalled();
    });
    change(false);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('the answers', () => {
  it('a good send-back calls onUnlocked once ("sent back", so the page is drawn again as the Draft), with no notice and no error, and does not call onStale', async () => {
    fetchMock.mockResolvedValue(answer({ status: 'DRAFT' }));
    const { view, type, press } = openDialog();
    type(REASON);
    await press();
    expect(onUnlocked).toHaveBeenCalledTimes(1);
    expect(onStale).not.toHaveBeenCalled();
    expect(view().notices).toEqual([]);
    expect(view().error).toBeUndefined();
  });

  it('a 422 under `reason` is shown under the field in the server\'s words, the typed text is kept, the form is usable again, and the page is not read again', async () => {
    const message = 'Use 500 characters or fewer.';
    fetchMock.mockResolvedValue(problem(422, 'VALIDATION_FAILED', message, [{ field: 'reason', message }]));
    const { view, type, press } = openDialog();
    type(REASON);
    await press();
    const screen = view();
    expect(screen.error).toBe(message);
    expect(screen.reason).toBe(REASON);
    expect(screen.submitLoading).toBe(false);
    expect(screen.submitLabel).toBe('Send back');
    expect(screen.notices).toEqual([]);
    expect(onUnlocked).not.toHaveBeenCalled();
    expect(onStale).not.toHaveBeenCalled();
  });

  it.each([
    ['ESTIMATE_APPROVED_IS_LOCKED', APPROVED_SENTENCE],
    ['ESTIMATE_NOT_PREPARED', 'This estimate has not been prepared.'],
    ['ESTIMATE_IGNORED', 'This estimate is ignored.'],
  ])('a 409 %s shows the server\'s own sentence in a danger notice and reads the page again, because it is out of date', async (code, sentence) => {
    fetchMock.mockResolvedValue(problem(409, code, sentence));
    const { view, type, press } = openDialog();
    type(REASON);
    await press();
    const screen = view();
    expect(screen.notices).toEqual([{ tone: 'danger', words: sentence }]);
    expect(screen.error).toBeUndefined();
    expect(screen.reason).toBe(REASON);
    expect(screen.submitLoading).toBe(false);
    expect(onStale).toHaveBeenCalledTimes(1);
    expect(onUnlocked).not.toHaveBeenCalled();
  });

  it.each([
    ['the network failing', () => Promise.reject(new Error('offline'))],
    ['a server fault', () => Promise.resolve(answer({ code: 'INTERNAL', title: 'x' }, 500))],
    ['an answer of the wrong shape', () => Promise.resolve(answer({ status: 'APPROVED' }))],
  ])('%s says it could not confirm, keeps the text, reads the page again (it may have gone through), and Send back can be pressed again', async (_name, respond) => {
    fetchMock.mockImplementation(respond);
    const { view, type, press } = openDialog();
    type(REASON);
    await press();
    const screen = view();
    expect(screen.notices).toHaveLength(1);
    expect(screen.notices[0]?.tone).toBe('danger');
    expect(screen.notices[0]?.words).toContain(UNCONFIRMED_START);
    expect(screen.notices[0]?.words).toContain('An estimate can only be sent back once, so pressing again cannot send it back twice.');
    expect(screen.reason).toBe(REASON);
    expect(screen.submitLoading).toBe(false);
    expect(onStale).toHaveBeenCalledTimes(1);
    expect(onUnlocked).not.toHaveBeenCalled();

    // The next press sends again, and a good answer is the same as ever: the notice goes with the saving state.
    fetchMock.mockResolvedValue(answer({ status: 'DRAFT' }));
    await press();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onUnlocked).toHaveBeenCalledTimes(1);
    expect(view().notices).toEqual([]);
  });
});
