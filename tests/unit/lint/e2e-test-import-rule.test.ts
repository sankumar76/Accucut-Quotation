import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * QLT-01 (#1052, DL-674 (c)): an E2E spec takes `test` from './support/test' (it watches every page for Content Security Policy violations), so `npm run lint` refuses `test` from '@playwright/test'
 * in a `*.spec.ts` under tests/e2e. Each fixture is a source string linted under the path the rule applies to; nothing is written to disk.
 */

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: ROOT });

async function messagesFor(filePath: string, code: string): Promise<ReadonlyArray<{ readonly ruleId: string | null; readonly message: string }>> {
  const [result] = await eslint.lintText(code, { filePath: `${ROOT}${filePath}` });
  return result?.messages ?? [];
}

const SPEC = 'tests/e2e/example.spec.ts';
const FAULTS: ReadonlyArray<readonly [string, string, string]> = [
  ['`test` alone', SPEC, "import { test } from '@playwright/test';\nexport const x = test;\n"],
  ['`test` with `expect` and a type', SPEC, "import { expect, test, type Page } from '@playwright/test';\nexport const x = [expect, test] as unknown as Page;\n"],
  ['`test` renamed', SPEC, "import { test as base } from '@playwright/test';\nexport const x = base;\n"],
  ['`test` in double quotes', SPEC, 'import { test } from "@playwright/test";\nexport const x = test;\n'],
  ['a namespace import (QLT-1085-04)', SPEC, "import * as pw from '@playwright/test';\nexport const x = pw.test;\n"],
  ['`test` in the set-up file (QLT-1085-04)', 'tests/e2e/auth.setup.ts', "import { test as setup } from '@playwright/test';\nexport const x = setup;\n"],
  ['`test` in a spec of a deeper folder', 'tests/e2e/deeper/example.spec.ts', "import { test } from '@playwright/test';\nexport const x = test;\n"],
];

const ESLINT_WARM_UP_TIMEOUT = 180_000;

describe('a spec takes `test` from ./support/test (QLT-01)', () => {
  beforeAll(async () => {
    await messagesFor(SPEC, 'export const warmUp = 1;\n');
  }, ESLINT_WARM_UP_TIMEOUT);

  it.each(FAULTS)('fails lint: %s', async (_name, filePath, code) => {
    const refused = (await messagesFor(filePath, code)).filter((entry) => entry.ruleId === 'no-restricted-imports');
    expect(refused).toHaveLength(1);
    expect(refused[0]?.message).toContain('./support/test');
  });

  it('passes: `test` from ./support/test, and `expect` and the types from @playwright/test', async () => {
    const code = "import { expect, type Page } from '@playwright/test';\nimport { test } from './support/test';\nexport const x = [expect, test] as unknown as Page;\n";
    expect(await messagesFor(SPEC, code)).toEqual([]);
  });

  it('passes: the watched test itself, and a support file, take `test` from @playwright/test', async () => {
    const code = "import { test } from '@playwright/test';\nexport const x = test;\n";
    expect(await messagesFor('tests/e2e/support/test.ts', code)).toEqual([]);
    expect(await messagesFor('tests/e2e/support/example-helper.ts', code)).toEqual([]);
  });

  it('keeps the next/image and next/form entries of the general block for a spec', async () => {
    const refused = (await messagesFor(SPEC, "import Form from 'next/form';\nexport const x = Form;\n")).filter((entry) => entry.ruleId === 'no-restricted-imports');
    expect(refused).toHaveLength(1);
  });
});
