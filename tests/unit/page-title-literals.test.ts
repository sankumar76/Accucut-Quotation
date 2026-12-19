import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { renderedTitle, TITLE_TEMPLATE } from '@/lib/page-metadata';

import { ACCOUNT_PAGE_TITLE, ACCOUNT_TITLE, QUEUE_PAGE_TITLE, QUEUE_TITLE } from '../e2e/support/page-titles';

/**
 * DEF-161 finding 2 (AQP-525, DL-877): the two cases that wait for the page's title before an axe scan (`overdue-bell.spec.ts`, `account.spec.ts`) use the literal a page passes to `pageMetadata(...)`. The literals are inline
 * in the page files and are not exported from them, so this reads each page file and pins the call: a changed title fails here, not as a timeout in a browser case.
 */
const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
const titleOf = (source: string): string | undefined => /pageMetadata\(\s*'([^']*)'/.exec(source)?.[1];

describe('the title literals of the pages that wait for their title (DL-877)', () => {
  it('the task queue page passes the literal the overdue-bell case waits for', () => {
    expect(titleOf(read('../../src/app/(portal)/queue/page.tsx'))).toBe(QUEUE_TITLE);
  });

  it('the account page passes the literal the account case waits for (the title of "Set a new password" is the account page\'s, not its heading)', () => {
    expect(titleOf(read('../../src/app/(portal)/account/page.tsx'))).toBe(ACCOUNT_TITLE);
  });

  it('the rendered titles are the layout template applied to the literals', () => {
    expect(QUEUE_PAGE_TITLE).toBe(renderedTitle(QUEUE_TITLE));
    expect(ACCOUNT_PAGE_TITLE).toBe(renderedTitle(ACCOUNT_TITLE));
    expect(QUEUE_PAGE_TITLE).toBe(TITLE_TEMPLATE.replace('%s', QUEUE_TITLE));
    expect(ACCOUNT_PAGE_TITLE).toBe(TITLE_TEMPLATE.replace('%s', ACCOUNT_TITLE));
  });

  it('the titles are not exported from the page files', () => {
    expect(read('../../src/app/(portal)/queue/page.tsx')).not.toMatch(/export const \w*TITLE/);
    expect(read('../../src/app/(portal)/account/page.tsx')).not.toMatch(/export const \w*TITLE/);
  });
});
