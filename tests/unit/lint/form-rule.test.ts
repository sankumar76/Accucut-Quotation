import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * DEF-205 (AQP-572, RISK-050, CWE-598): a bare `<form>` is submitted by GET before hydration and puts its fields in the address, so `npm run lint` refuses one. Each fixture is a source
 * string linted under the path the rule applies to, as `layer-rules.test.ts` does; nothing is written to disk. `GuardedForm` is the one file that draws a form, and it says so on the line.
 */

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: ROOT });

async function messagesFor(filePath: string, code: string): Promise<ReadonlyArray<{ readonly ruleId: string | null; readonly message: string }>> {
  const [result] = await eslint.lintText(code, { filePath: `${ROOT}${filePath}` });
  return result?.messages ?? [];
}

const COMPONENT = 'src/components/features/example/example-form.tsx';
const PAGE = 'src/app/(portal)/example/page.tsx';
const GUARDED_FORM = 'src/components/shared/guarded-form.tsx';
const BARE_FORM = "export function Example() {\n  return <form aria-label=\"Example\" />;\n}\n";

const FAULTS: ReadonlyArray<readonly [string, string, string]> = [
  ['a bare <form> in a component', COMPONENT, BARE_FORM],
  ['a bare <form> in a page', PAGE, BARE_FORM],
  ['a bare <form> with a method (a method is not the guard)', COMPONENT, 'export const x = <form method="post" />;\n'],
  ['a bare <form> in a lib file', 'src/lib/ui/example.tsx', BARE_FORM],
  ['React.createElement(\'form\')', COMPONENT, "import * as React from 'react';\nexport const x = React.createElement('form', null);\n"],
  ['createElement(\'form\') by its imported name', COMPONENT, "import { createElement } from 'react';\nexport const x = createElement('form', null);\n"],
  ['an import of next/form', COMPONENT, "import Form from 'next/form';\nexport const x = Form;\n"],
  ['an import of next/form in a page', PAGE, "import Form from 'next/form';\nexport const x = Form;\n"],
  ['an import() of next/form', COMPONENT, "export const load = () => import('next/form');\n"],
];

/** A submit button that is not a SubmitButton is enabled before its form is hydrated. The message names SubmitButton. */
const SUBMIT_FAULTS: ReadonlyArray<readonly [string, string, string]> = [
  ['a <Button type="submit"> in a component', COMPONENT, "import { Button } from '@/components/ui/button';\nexport const x = <Button type=\"submit\">Save</Button>;\n"],
  ['a <Button type="submit"> with other props, in a page', PAGE, "import { Button } from '@/components/ui/button';\nexport const x = <Button variant=\"danger\" loading={false} type=\"submit\">Save</Button>;\n"],
  // QLT-02 (#1052): the other ways to draw a submit button.
  ['a native <button type="submit">', COMPONENT, 'export const x = <button type="submit">Save</button>;\n'],
  ['a native <button> with no type (a submit button inside a form)', COMPONENT, 'export const x = <button>Save</button>;\n'],
  ['a native <button> with a type that is not "button"', COMPONENT, 'export const x = <button type="reset">Save</button>;\n'],
  ['an <input type="submit">', COMPONENT, 'export const x = <input type="submit" value="Save" />;\n'],
  ['an <input type="image">', COMPONENT, 'export const x = <input type="image" alt="Save" src="/x.png" />;\n'],
  ["a <Button type={'submit'}> (the type in an expression)", COMPONENT, "import { Button } from '@/components/ui/button';\nexport const x = <Button type={'submit'}>Save</Button>;\n"],
  ['a <Button type={kind}> (the type in a variable)', COMPONENT, "import { Button } from '@/components/ui/button';\nexport const x = (kind: 'button' | 'submit') => <Button type={kind}>Save</Button>;\n"],
  ['a formAction on a button', COMPONENT, 'export const x = <button type="button" formAction="/x">Save</button>;\n'],
  ['a formMethod on a SubmitButton', COMPONENT, "import { SubmitButton } from '@/components/shared/submit-button';\nexport const x = <SubmitButton formMethod=\"get\">Save</SubmitButton>;\n"],
];

const ESLINT_WARM_UP_TIMEOUT = 180_000;

beforeAll(async () => {
  await messagesFor(COMPONENT, 'export const warmUp = 1;\n');
}, ESLINT_WARM_UP_TIMEOUT);

describe('ESLint refuses a form that is not a GuardedForm (DEF-205)', { timeout: 30_000 }, () => {
  it.each(FAULTS)('fails lint: %s', async (_name, filePath, code) => {
    const messages = await messagesFor(filePath, code);
    const refused = messages.filter((entry) => entry.message.includes('GuardedForm'));
    expect(refused.length).toBeGreaterThan(0);
  });

  it.each(SUBMIT_FAULTS)('fails lint: %s', async (_name, filePath, code) => {
    const refused = (await messagesFor(filePath, code)).filter((entry) => entry.message.includes('SubmitButton') || entry.message.includes('GuardedForm'));
    expect(refused.length).toBeGreaterThan(0);
  });

  it('a Button that is not a submit button, and a SubmitButton, pass', async () => {
    const code =
      "import { Button } from '@/components/ui/button';\nimport { SubmitButton } from '@/components/shared/submit-button';\nexport const x = (\n  <>\n    <Button type=\"button\">Cancel</Button>\n    <Button>Close</Button>\n    <SubmitButton>Save</SubmitButton>\n  </>\n);\n";
    expect(await messagesFor(COMPONENT, code)).toEqual([]);
  });

  it('SubmitButton itself passes: it draws the one submit Button, and the line says so', async () => {
    const code = "import { Button } from '@/components/ui/button';\n// eslint-disable-next-line no-restricted-syntax -- the one place a submit Button is drawn (DEF-205)\nexport const x = <Button type=\"submit\" />;\n";
    expect(await messagesFor('src/components/shared/submit-button.tsx', code)).toEqual([]);
  });

  it('GuardedForm itself passes: it draws the one <form>, and the line says so', async () => {
    const code = '// eslint-disable-next-line no-restricted-syntax -- the one place a <form> is drawn (DEF-205)\nexport const x = <form />;\n';
    expect(await messagesFor(GUARDED_FORM, code)).toEqual([]);
  });

  it('a form drawn through GuardedForm passes', async () => {
    const code = "import { GuardedForm } from '@/components/shared/guarded-form';\nexport const x = <GuardedForm onSubmit={() => undefined} />;\n";
    expect(await messagesFor(COMPONENT, code)).toEqual([]);
  });

  it('a test may stand a form in for a component it replaces', async () => {
    expect(await messagesFor('tests/unit/example.test.ts', "import { createElement } from 'react';\nexport const x = createElement('form', null);\n")).toEqual([]);
  });
});
