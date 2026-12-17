import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll, describe, expect, it } from 'vitest';

import { blocksOf, customProperties } from '../support/css-tokens';

/**
 * AQP-644 (DEF-217, the conformance run's C-03 and C-04; follow-up to #395): the theme replaces the spacing scale (`--spacing-*: initial` in `globals.css`), so only `0`, `px` and `s-1` to `s-7` exist.
 * A class of the default scale, such as `max-w-120`, `max-h-60`, `min-h-30` or `md:w-24`, is a class Tailwind does not generate: it draws nothing and nothing says so. Dialogs spanned the whole window, lists had no height
 * cap and three earlier guards (`sign-in-column`, `textarea-height`) pinned one file each. This one reads every source file under `src/`, so a new file or a new class is caught. A size that is not on the scale is a named token
 * (`max-w-(--dialog-w)`) or a value in brackets (`size-[28px]`). Fractions (`w-1/2`) and `0` are not spacing keys and draw. Comments are not read. Every name is invented.
 */

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** The utilities whose number is a key of the spacing scale (Tailwind 4: `calc(var(--spacing) * N)`), which this theme has not got. */
const SCALE_UTILITIES =
  'max-w|min-w|max-h|min-h|w|h|size|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|right|bottom|left|start|end|basis|translate-x|translate-y|scroll-m|scroll-mx|scroll-my|scroll-mt|scroll-mr|scroll-mb|scroll-ml|scroll-p|scroll-px|scroll-py|scroll-pt|scroll-pr|scroll-pb|scroll-pl|indent|leading|border-spacing|border-spacing-x|border-spacing-y';

/** A number that is not 0 (`0` is a key of the replaced scale), or a name `s-N` that the replaced scale does not have (`s-1` to `s-7` exist). */
const OFF_SCALE = new RegExp(`^-?(?:${SCALE_UTILITIES})-(?:(?!0$)\\d+(?:\\.\\d+)?|s-(?:0|[89]|\\d{2,}))$`);

/** The words of a source file that could be a class: split at quotes, spaces and the marks of JSX and template strings, the variants (`md:`, `data-[state=open]:`) and a leading or trailing `!` taken off. */
function wordsOf(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[\s;{(,])\/\/.*$/gm, '$1');
  return code
    .split(/[\s"'`{}<>,;=|]+/)
    .map((word) => (word.split(':').pop() ?? '').replace(/^!|!$/g, ''))
    .filter((word) => word !== '');
}

/** The classes of a source text that the replaced spacing scale draws nothing for. */
function classesThatDrawNothing(source: string): string[] {
  return [...new Set(wordsOf(source).filter((word) => OFF_SCALE.test(word)))];
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(?:tsx?|css|mdx?)$/.test(name) ? [path] : [];
  });
}

describe('the scanner reads a class as the theme does', () => {
  it.each([
    'max-w-120',
    'max-h-60',
    'min-h-30',
    'md:w-24',
    'fine-wide:size-9',
    'data-[state=open]:min-w-44',
    '-start-3',
    'p-5',
    'gap-x-2',
    'w-0.5',
    'h-13!',
    'p-s-8',
    'mt-s-0',
  ])('flags %s', (word) => {
    expect(classesThatDrawNothing(`<div className="flex ${word} flex-col" />`)).toEqual([word.replace(/^.*:/, '').replace(/!$/, '')]);
  });

  it.each([
    'w-1/2',
    'top-1/2',
    '-translate-y-1/2',
    'min-w-0',
    'pt-0',
    'h-px',
    'p-s-4',
    '-mt-s-1',
    'gap-x-s-3',
    'max-w-(--dialog-w)',
    'min-h-(--textarea-min-h)',
    'size-[28px]',
    'w-[calc(100%-2*var(--s-4))]',
    'max-w-3xl',
    'col-start-1',
    'row-span-2',
    'grid-cols-2',
    'z-10',
    'opacity-50',
    'duration-150',
    'border-2',
    'text-label',
  ])('does not flag %s (it draws, or it is not a size)', (word) => {
    expect(classesThatDrawNothing(`<div className="flex ${word} flex-col" />`)).toEqual([]);
  });

  it('reads a class in cn(...), in a template string and in a constant, and not in a comment or a block comment', () => {
    const source = [
      "const A = 'max-w-120';",
      'const b = cn(`flex ${open ? "min-h-30" : ""}`, ready && "p-s-4");',
      '// a note on max-h-60',
      '/* and min-w-44 */',
      '{/* md:w-24 */}',
      'const url = "https://example.test/w-24";',
    ].join('\n');
    expect(classesThatDrawNothing(source)).toEqual(['max-w-120', 'min-h-30']);
  });
});

describe('no source file asks for a class of the default spacing scale, which this theme does not have', () => {
  const found: string[] = [];
  let theme = '';

  // The walk reads the whole source tree, which took longer than a test's own 5 s on a loaded machine (the same trap as tests/unit/tokens.test.ts): it runs in a hook (120 s limit).
  beforeAll(() => {
    theme = readFileSync(join(ROOT, 'src/app/globals.css'), 'utf8');
    for (const path of sourceFiles(join(ROOT, 'src'))) {
      for (const word of classesThatDrawNothing(readFileSync(path, 'utf8'))) found.push(`${relative(ROOT, path).replaceAll('\\', '/')}: ${word}`);
    }
  }, 120_000);

  it('still replaces the scale, so that the rule above is the right one (if the scale is restored, retire this guard)', () => {
    expect(theme).toContain('--spacing-*: initial;');
  });

  it('finds none (use a named token such as max-w-(--dialog-w), or a value in brackets such as min-h-[52px])', () => {
    expect(found).toEqual([]);
  });
});

describe('the sizes that replace them are tokens of the token file, and the components read them', () => {
  const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8').replaceAll('\r\n', '\n');
  const tokens = customProperties(blocksOf(read('src/app/globals.css'), ':root')[0] ?? '');

  it('names the dialog panel (the .modal of the design, 560 px), the narrow page (760 px) and the list height (240 px)', () => {
    expect(tokens.get('--dialog-w')).toBe('560px');
    expect(tokens.get('--page-narrow-w')).toBe('760px');
    expect(tokens.get('--list-max-h')).toBe('240px');
  });

  it.each([
    ['src/components/ui/dialog.tsx', 'max-w-(--dialog-w)'],
    ['src/components/features/config/insert-field-letters.tsx', 'max-h-(--list-max-h)'],
    ['src/components/features/config/suggestions.tsx', 'max-h-(--list-max-h)'],
    ['src/components/features/masters/customer-reset-dialog.tsx', 'max-h-(--list-max-h)'],
  ])('%s reads its size from the token (%s)', (path, utility) => {
    expect(read(path)).toContain(utility);
  });
});

describe('AQP-644 (C-04): the system card is as wide as the design draws it', () => {
  const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8').replaceAll('\r\n', '\n');

  // SCR-26: the card is the one child of `.page.is-narrow`, which is 760 px at most (`max-width: 760px`) with padding on both sides: 16 px up to 767 px, 24 px up to 1023 px, 32 px from 1024 px (screens.css `.page`, `.page.is-narrow`).
  // The portal's `main` has the same paddings at the same widths (p-s-4, md:p-s-5, lg:p-s-6), so the card is centred and capped at 760 less twice the padding: 728, 712 and 696 px.
  // The two widths are CSS classes of globals.css, not utility strings: `app/error.tsx` is a client component that every page loads, and it holds the card and the frame, so three long
  // arbitrary-value utilities there cost about 48 bytes of gzip JavaScript on every route (Stage 11b, RISK-060). The components carry the two short class names.
  const css = read('src/app/globals.css').replace(/\s+/g, ' ');

  it('is capped at the narrow page less its own padding, at each of the three paddings of the design, and centred', () => {
    expect(css).toContain('.system-card { margin-inline: auto; width: 100%; max-width: calc(var(--page-narrow-w) - 2 * var(--s-4)); }');
    expect(css).toContain('@media (min-width: 48rem) { .system-card { max-width: calc(var(--page-narrow-w) - 2 * var(--s-5)); } }');
    expect(css).toContain('@media (min-width: 64rem) { .system-card { max-width: calc(var(--page-narrow-w) - 2 * var(--s-6)); } }');
  });

  it('the plain frame is the narrow page of the design, centred (.page.is-narrow, 760 px)', () => {
    expect(css).toContain('.page-narrow { margin-inline: auto; max-width: var(--page-narrow-w); }');
  });

  it('the card and the frame carry the class names and no width of their own', () => {
    const card = read('src/components/features/system-pages/system-page.tsx');
    const frame = read('src/components/features/system-pages/system-page-frame.tsx');
    expect(card).toContain('<Card className="system-card">');
    expect(card).not.toContain('max-w-[');
    expect(frame).toContain('className="page-narrow flex w-full flex-1 flex-col gap-s-5 px-s-4 py-s-5 outline-none md:py-s-7"');
    expect(frame).not.toMatch(/max-w-\(/);
  });

  it('has the paddings of the page frame the cap assumes', () => {
    expect(read('src/components/shared/app-shell.tsx')).toContain('p-s-4 outline-none md:gap-s-5 md:p-s-5 lg:p-s-6');
  });
});
