import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * DEF-161 finding 1 (AQP-525, #891): `estimate-tree-names.spec.ts` ran axe on `[role="alertdialog"]` with the delete dialog open and, on attempt 1 only, found one color-contrast violation on `.bg-danger`
 * (the confirming button) with the backdrop `.inset-0` among the neighbours; the retry passed.
 *
 * The race: Radix mounts the dialog and `toBeVisible()` passes at once (Playwright counts an element with opacity 0 as visible). The overlay and the panel both open with `animate-fade-in`, 200 ms from
 * opacity 0, so for 200 ms the button's colour and the backdrop are blended with the page behind them, and axe reads that blend as the colour (the DEF-009 mechanism). The whole-page scan that follows is safe:
 * `expectNoAxeViolations` waits for the animations to finish first. The scan of a region went straight to `new AxeBuilder`, with no wait. These tests pin both halves: the dialog does fade in over a time that a
 * scan can fall inside, and every scan in the specs below waits for the animations first. The browser proof is the CI run of `tests/e2e/estimate-tree-names.spec.ts` at three widths.
 */

const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');

/** The specs whose own `new AxeBuilder` calls are guarded here. (The scan of a whole page goes through `expectNoAxeViolations`, which waits itself.) */
const GUARDED_SPECS = ['estimate-tree-names.spec.ts', 'account-trigger-name.spec.ts'] as const;

/** The start of the function or test that holds the position: the nearest line before it that opens a function or a test case. */
function enclosingStart(source: string, position: number): number {
  const before = source.slice(0, position);
  const opens = [...before.matchAll(/^(?: {0,2}(?:test|it)\(|(?:export )?(?:async )?function \w+)/gm)];
  const last = opens.at(-1);
  return last?.index ?? 0;
}

describe('DEF-161: the delete dialog opens with a fade that a scan can fall inside', () => {
  it('the panel and the overlay open with the 200 ms fade-in (the window of the race)', () => {
    const dialog = read('../../src/components/ui/dialog.tsx');
    const alertDialog = read('../../src/components/ui/alert-dialog.tsx');
    const css = read('../../src/app/globals.css');
    expect(dialog).toMatch(/DIALOG_PANEL_CLASSES =\s*'[^']*data-\[state=open\]:animate-fade-in/);
    expect(alertDialog).toMatch(/Overlay[\s\S]*?data-\[state=open\]:animate-fade-in/);
    expect(css).toMatch(/--animate-fade-in: fade-in 200ms/);
    expect(css).toMatch(/@keyframes fade-in \{\s*from \{\s*opacity: 0;/);
  });
});

describe('DEF-161: an axe scan of a region waits for the running animations first', () => {
  it.each(GUARDED_SPECS)('%s imports the wait from the shared design-system helper', (name) => {
    const source = read(`../e2e/${name}`);
    expect(source).toMatch(/import \{[^}]*\bwaitForAnimationsToFinish\b[^}]*\} from '\.\/support\/design-system'/);
  });

  it.each(GUARDED_SPECS)('%s: every `new AxeBuilder` is preceded, in its own function, by `waitForAnimationsToFinish`', (name) => {
    const source = read(`../e2e/${name}`);
    const calls = [...source.matchAll(/new AxeBuilder\(/g)];
    expect(calls.length, `${name} has a scan of its own`).toBeGreaterThan(0);
    for (const call of calls) {
      const position = call.index ?? 0;
      const line = source.slice(0, position).split('\n').length;
      const beforeTheScan = source.slice(enclosingStart(source, position), position);
      expect(/\bwaitForAnimationsToFinish\(/.test(beforeTheScan), `${name}:${String(line)} scans without waiting for the animations to finish`).toBe(true);
    }
  });

  it('the shared helper the specs use waits for the browser\'s own Animation.finished, with no timeout of its own', () => {
    const helper = read('../e2e/support/design-system.ts');
    expect(helper).toMatch(/export async function waitForAnimationsToFinish\(page: Page\)/);
    expect(helper).toMatch(/document\.getAnimations\(\)/);
    expect(helper).toMatch(/\.finished/);
  });
});
