import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { FolderBlock } from '@/components/features/queues/folder-block';
import { QueueList } from '@/components/features/queues/queue-list';
import type { RoleName } from '@/lib/auth/roles';
import type { QueueRowData } from '@/lib/tasks/queue-client';

/**
 * DEF-218 (AQP-645; conformance row C-09 of the run at N, DL-810): the folder of a task in the lists of SCR-03 is **one block on every row**: the path as plain mono text, and under it, on a line of their own, "Open folder"
 * (a network path only, DEF-173) and "Copy path". The build used to make the path itself the red underlined link and let Copy path wrap below it in some rows and beside it in others. This reads the markup with no browser:
 * the order and the shape of the block, the sizes of its two controls (NFR-017: 44 px on a touch layout; WCAG 2.5.8: at least 24 px with a mouse), and that the new code is in a file only the queue imports (the review route's
 * first-load budget). The positions and the pixel heights, at 360 and 1366 px, are `tests/e2e/task-queue.spec.ts`. Every name and path is invented.
 */

const UNC = '\\\\invented-server\\invented-share\\RFQ-1';
const UNC_URL = 'file:////invented-server/invented-share/RFQ-1';
const DRIVE = 'D:\\Invented\\Projects\\RFQ-2';
/** A path far longer than any cell, with no place to break but the one the name rule gives. */
const LONG_UNC = `\\\\invented-server\\invented-share\\${'RFQ-with-a-very-long-folder-name-'.repeat(4)}end`;

const row = (overrides: Partial<QueueRowData> = {}): QueueRowData => ({
  id: '00000000-0000-4000-8000-000000000001',
  code: 'Q-2026-0042',
  title: 'Hopper cover',
  engineerName: 'Invented Arjun',
  customerName: null,
  folderPath: UNC,
  folderUrl: UNC_URL,
  deadlineAt: '2026-11-12T11:30:00.000Z',
  status: 'DRAFT',
  assignedByName: 'Invented Boss',
  ignoredRemarks: null,
  ...overrides,
});

const block = (path: string, url: string | null): string => renderToStaticMarkup(createElement(FolderBlock, { path, url }));
const list = (role: RoleName, tasks: ReadonlyArray<QueueRowData>): string => renderToStaticMarkup(createElement(QueueList, { role, tasks, asOf: '2026-11-09T04:00:00.000Z' }));

/** Every `data-folder-block` element of the markup, whole: the block holds no other `div`, so the first `</div>` after the actions row closes it. */
function blocksOf(html: string): ReadonlyArray<string> {
  return [...html.matchAll(/<div\b[^>]*data-folder-block=""[\s\S]*?<\/p><\/div>/g)].map((match) => match[0]);
}

const classOf = (tag: string): ReadonlyArray<string> => (/class="([^"]*)"/.exec(tag)?.[1] ?? '').split(' ');
const tagOf = (html: string, pattern: RegExp): string => pattern.exec(html)?.[0] ?? '';
const plain = (html: string): string => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('FolderBlock: the shape, the same on every row', () => {
  it('AC-1 draws the path as plain text first and the actions after it, in a block of its own', () => {
    const html = block(UNC, UNC_URL);
    expect(blocksOf(html)).toHaveLength(1);
    const pathAt = html.indexOf('data-folder-path=""');
    const actionsAt = html.indexOf('data-folder-actions=""');
    expect(pathAt).toBeGreaterThan(-1);
    expect(actionsAt).toBeGreaterThan(pathAt);
    // The path is the text of a span: it is not inside an anchor (it used to be the red underlined link itself).
    const path = tagOf(html, /<span\b[^>]*data-folder-path=""[^>]*>/);
    expect(classOf(path)).toEqual(expect.arrayContaining(['font-mono', 'text-ink']));
    expect(path).not.toMatch(/underline|text-primary-ink/);
    expect(html).toMatch(/<span\b[^>]*data-folder-path=""[^>]*>\\\\invented-server\\invented-share\\RFQ-1<\/span>/);
    expect(html.slice(pathAt, actionsAt)).not.toContain('<a ');
  });

  it('AC-1 puts "Open folder" (the link) and then "Copy path" (the button) in the one actions line, for a network path', () => {
    const html = block(UNC, UNC_URL);
    const actions = html.slice(html.indexOf('data-folder-actions=""'));
    const linkAt = actions.indexOf('<a ');
    const buttonAt = actions.indexOf('<button');
    expect(linkAt).toBeGreaterThan(-1);
    expect(buttonAt).toBeGreaterThan(linkAt);
    expect(actions).toMatch(/<a\b[^>]*href="file:\/\/\/\/invented-server\/invented-share\/RFQ-1"[^>]*>Open folder<\/a>/);
    expect(actions).toContain('Copy path</button>');
    expect(html.match(/<a\b/g)).toHaveLength(1);
  });

  it('AC-1 DEF-173 draws a path that is not a network path with Copy path only: no link and no "Open folder"', () => {
    for (const path of [DRIVE, 'https://example.test/rfq/RFQ-2', 'javascript:alert(1)']) {
      const html = block(path, null);
      expect(blocksOf(html), path).toHaveLength(1);
      expect(html, path).not.toMatch(/<a[\s>]/);
      expect(html, path).not.toContain('href=');
      expect(html, path).not.toContain('Open folder');
      expect(html, path).toContain('Copy path</button>');
      expect(html.indexOf('data-folder-actions=""'), path).toBeGreaterThan(html.indexOf('data-folder-path=""'));
    }
  });

  it('AC-1 has the same blocks, in the same order, for a row with a link and a row without one (only the link differs)', () => {
    const skeleton = (html: string): string => html.replace(/<a\b[^>]*>Open folder<\/a>/, '').replace(/id="[^"]*"/g, 'id=""').replace(/aria-describedby="[^"]*"/g, 'aria-describedby=""').replace(/>[^<]+</g, '><');
    expect(skeleton(block(UNC, UNC_URL))).toBe(skeleton(block(DRIVE, null)));
  });

  it('AC-1 keeps the path text whole and encoded, never as markup', () => {
    const html = block('<b>x</b>\\a&b', null);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;\\a&amp;b');
    expect(html).not.toContain('<b>');
  });

  it('keeps the live region of the copy result, empty until a copy was tried, so nothing is announced on load', () => {
    const html = block(UNC, UNC_URL);
    expect(html).toMatch(/<p\b[^>]*role="status"[^>]*><\/p>/);
  });

  it('names the path to a reader of the link and of the button, which repeat on every row', () => {
    const html = block(UNC, UNC_URL);
    const id = /<span\b[^>]*id="([^"]+)"[^>]*data-folder-path=""|<span\b[^>]*data-folder-path=""[^>]*id="([^"]+)"/.exec(html);
    const pathId = id?.[1] ?? id?.[2] ?? '';
    expect(pathId).not.toBe('');
    expect(tagOf(html, /<a\b[^>]*>/)).toContain(`aria-describedby="${pathId}"`);
    expect(tagOf(html, /<button\b[^>]*>/)).toContain(`aria-describedby="${pathId}"`);
  });
});

describe('FolderBlock: the sizes of its two controls (NFR-017, WCAG 2.5.8, SCR-03)', () => {
  const html = block(UNC, UNC_URL);
  const link = classOf(tagOf(html, /<a\b[^>]*>/));
  const button = classOf(tagOf(html, /<button\b[^>]*>/));
  const fineHeight = (classes: ReadonlyArray<string>, prefix: 'h' | 'min-h'): number => {
    const found = classes.map((name) => new RegExp(`^fine-wide:${prefix}-\\[(\\d+)px\\]$`).exec(name)).find((match) => match !== null);
    return found === null || found === undefined ? Number.NaN : Number(found[1]);
  };

  it('AC-2 makes Copy path 44 px high on a touch layout (the control height) and a compact button of at least 24 px with a mouse from 1024 px', () => {
    expect(button).toContain('h-(--control-h)');
    expect(fineHeight(button, 'h')).toBeGreaterThanOrEqual(24);
    expect(fineHeight(button, 'h')).toBeLessThan(44);
  });

  it('AC-2 makes Open folder 44 px high on a touch layout and at least 24 px with a mouse from 1024 px, so a link of the line is never a smaller target than the one beside it', () => {
    expect(link).toEqual(expect.arrayContaining(['inline-flex', 'items-center', 'min-h-(--control-h)']));
    expect(fineHeight(link, 'min-h')).toBeGreaterThanOrEqual(24);
    // Both controls are the same height with a mouse, so they sit level on the one line.
    expect(fineHeight(link, 'min-h')).toBe(fineHeight(button, 'h'));
  });

  it('AC-2 does not use a spacing-scale class that this project does not draw (the scale is replaced, so max-w-120 and the like do nothing)', () => {
    for (const name of [...link, ...button]) expect(name, name).not.toMatch(/^(fine-wide:)?(min-h|h|w|min-w|max-w|max-h)-\d+$/);
  });

  it('AC-2 keeps the line of controls together: it may wrap on a very narrow cell, but never beside the path', () => {
    const actions = classOf(tagOf(html, /<div\b[^>]*data-folder-actions=""[^>]*>/));
    expect(actions).toEqual(expect.arrayContaining(['flex', 'flex-wrap', 'items-center']));
    const root = classOf(tagOf(html, /<div\b[^>]*data-folder-block=""[^>]*>/));
    expect(root).toEqual(expect.arrayContaining(['flex', 'flex-col', 'min-w-0']));
    expect(root).not.toContain('flex-row');
  });
});

describe('the queue draws the block on every row of every list', () => {
  const tasks = [
    row(),
    row({ id: '00000000-0000-4000-8000-000000000002', code: 'Q-2026-0043', folderPath: DRIVE, folderUrl: null }),
    row({ id: '00000000-0000-4000-8000-000000000003', code: 'Q-2026-0044', folderPath: LONG_UNC, folderUrl: 'file:////invented-server/invented-share/long' }),
  ];

  it.each<RoleName>(['ENGINEER', 'LEAD', 'ADMIN'])('AC-1 gives %s one block for each task in the table and one on the phone\'s card, with the same words', (role) => {
    const html = list(role, tasks);
    const blocks = blocksOf(html);
    expect(blocks).toHaveLength(tasks.length * 2);
    for (const one of blocks) {
      expect(one.indexOf('data-folder-actions=""')).toBeGreaterThan(one.indexOf('data-folder-path=""'));
      expect(one.match(/Copy path<\/button>/g)).toHaveLength(1);
      expect(one.match(/<button\b/g)).toHaveLength(1);
    }
    // The table and the cards draw each task in turn: the drive path has no link in either.
    expect(blocks.filter((one) => one.includes('Open folder'))).toHaveLength(4);
    expect(blocks.filter((one) => one.includes(DRIVE.replaceAll('&', '&amp;')))).toHaveLength(2);
    expect(blocks.filter((one) => one.includes(DRIVE) && /<a[\s>]/.test(one))).toHaveLength(0);
  });

  it('AC-1 no longer makes the path itself a link: the only link of a block says "Open folder"', () => {
    for (const one of blocksOf(list('ENGINEER', tasks))) {
      for (const anchor of one.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) expect(plain(anchor[1] ?? '')).toBe('Open folder');
    }
  });

  it('AC-1 shows the long path whole, in the block, and breaks it inside the block instead of widening the cell', () => {
    const blocks = blocksOf(list('LEAD', tasks)).filter((one) => one.includes('very-long-folder-name'));
    expect(blocks).toHaveLength(2);
    for (const one of blocks) {
      expect(plain(one)).toContain('end');
      const path = tagOf(one, /<span\b[^>]*data-folder-path=""[^>]*>/);
      expect(classOf(path)).toContain('min-w-0');
      expect(path).toMatch(/break-|\[overflow-wrap|\[word-break|wrap/);
    }
  });

  it('AC-1 keeps the one sentence about blocked links above the list and none in a row', () => {
    const html = list('ENGINEER', tasks);
    // The sentence is also the tooltip (`title`) of each link, so only the paragraph is counted.
    expect(html.match(/<p\b[^>]*>Your browser may block links to network folders\./g)).toHaveLength(1);
  });

  it('keeps the Engineer\'s Folder column dropping out below 1024 px, as the design has it (the mock-up hides it at 768)', () => {
    const html = list('ENGINEER', [row()]);
    expect(html).toMatch(/<td\b[^>]*class="[^"]*hidden lg:table-cell[^"]*"[^>]*>\s*<div\b[^>]*data-folder-block=""/);
  });
});

describe('the new code is in a file only the queue imports', () => {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
  const files = (folder: string): ReadonlyArray<string> =>
    readdirSync(join(root, folder)).flatMap((name) => {
      const path = `${folder}/${name}`;
      return statSync(join(root, path)).isDirectory() ? files(path) : [path];
    });

  it('AC-3 is imported by the queue list alone, so the review route (SCR-06) and the workspace (SCR-05) carry no byte of it', () => {
    const importers = files('src')
      .filter((path) => /\.(ts|tsx)$/.test(path))
      .filter((path) => /from '[^']*\/folder-block'/.test(readFileSync(join(root, path), 'utf8')));
    expect(importers).toEqual(['src/components/features/queues/queue-list.tsx']);
  });

  it('AC-3 leaves the shared FolderPath the other screens use as it was: the path is still its link (SCR-04 and the notice of Assign task)', () => {
    const shared = readFileSync(join(root, 'src/components/shared/folder-path.tsx'), 'utf8');
    expect(shared).not.toMatch(/data-folder-|OPEN_FOLDER/);
    expect(shared).toMatch(/<a href=\{url\}[^>]*>\s*\{path\}\s*<\/a>/);
  });
});
