import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ReviewHead } from '@/components/features/estimate-review/review-head';
import { TaskCards } from '@/components/features/estimate-workspace/task-cards';
import type { WorkspaceHeaderView } from '@/components/features/estimate-workspace/workspace-header';
import { ReassignScreen } from '@/components/features/tasks/reassign-screen';
import { FolderPath } from '@/components/shared/folder-path';
import { assignTask } from '@/lib/tasks/tasks-client';
import { assignedTaskSchema } from '@/server/views/schemas/tasks';

/**
 * DEF-173 (AQP-539): the network folder of a task is free text the portal never opens. A drive path (C:\..., a mapped drive), a web address and any older stored text are shown as **plain text with
 * a Copy path button, never as a link**; only a UNC path keeps the `file:` link the server builds (`folderUrlOf`). Rendered to markup with no browser; the places the value is drawn are the shared
 * `FolderPath`, the estimate workspace's task card, SCR-06's head, SCR-04's locked field, and the answer of `POST /api/v1/tasks`. Every server, drive and address is invented.
 */

/** What a person can type or what an old row could hold; none is ever a link. */
const TEXTS: ReadonlyArray<string> = [
  'D:\\Projects\\RFQ-1',
  'Z:\\Shared\\RFQ 1 (new)',
  'https://example.test/sites/rfq/RFQ-1?a=1&b=2',
  'javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'vbscript:msgbox(1)',
];

const text = (html: string): string => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const escaped = (value: string): string => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** No anchor and no href of any scheme: the value is text only. */
function expectNoLink(html: string, label: string): void {
  expect(html, label).not.toMatch(/<a[\s>]/);
  expect(html, label).not.toMatch(/href=/);
  expect(html, label).not.toMatch(/src=/);
}

describe('FolderPath without a link', () => {
  it.each(TEXTS)('shows "%s" as text with Copy path, no link, and no note about blocked links', (path) => {
    const html = renderToStaticMarkup(createElement(FolderPath, { path, url: null }));
    expectNoLink(html, path);
    expect(html).toContain(escaped(path));
    expect(html).not.toContain('<script');
    expect(html).toContain('Copy path</button>');
    expect(text(html)).not.toContain('Your browser may block links');
  });

  it('keeps a UNC path\'s file link as the server built it, with Copy path', () => {
    const html = renderToStaticMarkup(createElement(FolderPath, { path: '\\\\server\\share\\RFQ-1', url: 'file:////server/share/RFQ-1' }));
    expect(html).toContain('href="file:////server/share/RFQ-1"');
    expect(html).toContain('Copy path</button>');
  });
});

const VIEW: WorkspaceHeaderView = {
  code: 'Q-2026-0318',
  status: 'DRAFT',
  deadlineLabel: '06/11/2026, 17:00 IST',
  folderPath: 'D:\\Projects\\RFQ-0318',
  folderUrl: null,
  title: 'Control cabinet CC-40',
  subject: 'CC-40 cabinet',
  customer: { name: 'Brightwater Controls', shortName: 'BWC' },
  notes: null,
  assignedByName: 'Kiran Bose',
};

describe('the places the folder is drawn, for a path that has no link', () => {
  it.each(TEXTS)('the task card of the estimate workspace shows "%s" as text with Copy path', (folderPath) => {
    const html = renderToStaticMarkup(createElement(TaskCards, { view: { ...VIEW, folderPath } }));
    expectNoLink(html, folderPath);
    expect(html).toContain(escaped(folderPath));
    expect(html).toContain('Copy path');
  });

  it.each(TEXTS)('the head of SCR-06 has Copy path and no Open folder link for "%s"', (folderPath) => {
    const html = renderToStaticMarkup(
      createElement(ReviewHead, { view: { ...VIEW, folderPath, status: 'PREPARED' }, engineerName: 'Priya Nair', noCustomerText: 'Not set', notice: null, customerAction: null, downloadMarker: null }),
    );
    expect(html).not.toContain('Open folder');
    expect(html).not.toMatch(/href="(?!\/)[^"]*"/);
    expect(html).toContain('Copy path');
    expect(text(html)).toContain('This is not a link. Choose Copy path, then paste it into File Explorer or your browser.');
  });

  it('the head of SCR-06 keeps Open folder and has no "not a link" note for a UNC path that has a link', () => {
    const html = renderToStaticMarkup(
      createElement(ReviewHead, {
        view: { ...VIEW, folderPath: '\\\\server\\share\\RFQ-1', folderUrl: 'file:////server/share/RFQ-1', status: 'PREPARED' },
        engineerName: 'Priya Nair',
        noCustomerText: 'Not set',
        notice: null,
        customerAction: null,
        downloadMarker: null,
      }),
    );
    expect(html).toContain('Open folder');
    expect(html).not.toContain('This is not a link');
  });

  it.each(TEXTS)('the locked folder of SCR-04 (reassign) shows "%s" as text with Copy path', (folderPath) => {
    const html = renderToStaticMarkup(
      createElement(ReassignScreen, {
        task: {
          id: '00000000-0000-4000-8000-000000000001',
          code: 'Q-2026-0042',
          engineer: { id: '00000000-0000-4000-8000-0000000000e1', name: 'Invented Arjun' },
          deadlineAt: '2099-01-01T04:30:00.000Z',
          folderPath,
          folderUrl: null,
          title: 'Invented task',
          notes: null,
          status: 'DRAFT',
          ignored: false,
        },
        engineers: [{ id: '00000000-0000-4000-8000-0000000000e1', name: 'Invented Arjun' }],
      }),
    );
    expect(html).toContain(escaped(folderPath));
    expect(html).not.toMatch(/href="(?!\/)[^"]*"/);
    expect(html).toContain('Copy path</button>');
  });
});

const ASSIGNED = {
  id: '00000000-0000-4000-8000-000000000001',
  code: 'Q-2026-0042',
  engineer: { id: '00000000-0000-4000-8000-0000000000e1', name: 'Invented Arjun' },
  folderPath: 'D:\\Projects\\RFQ-1',
  folderUrl: null as string | null,
  deadlineAt: '2099-01-01T04:30:00.000Z',
  title: 'Invented task',
  subject: 'Invented subject',
  customer: { id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Acme', shortName: 'ACM' },
  notes: null,
  estimate: { id: '00000000-0000-4000-8000-0000000000f1', status: 'DRAFT', customerId: null },
};

describe('the answer of POST /api/v1/tasks', () => {
  it('carries no link for a drive path or a web address, and the server checks the scheme of the one it does carry', () => {
    expect(assignedTaskSchema.safeParse(ASSIGNED).success).toBe(true);
    expect(assignedTaskSchema.safeParse({ ...ASSIGNED, folderUrl: 'file:////server/share/RFQ-1' }).success).toBe(true);
    for (const folderUrl of ['javascript:alert(1)', 'data:text/html,x', 'vbscript:msgbox(1)', 'https://example.test/rfq', '']) {
      expect(assignedTaskSchema.safeParse({ ...ASSIGNED, folderUrl }).success, folderUrl).toBe(false);
    }
  });

  it('is read by the browser with a null link, so the success notice shows the path as text', async () => {
    const doFetch = vi.fn(() => Promise.resolve(new Response(JSON.stringify(ASSIGNED), { status: 201, headers: { 'content-type': 'application/json' } })));
    const outcome = await assignTask({ engineerId: 'e', customerId: 'c', folderPath: ASSIGNED.folderPath, deadline: '2099-01-01T10:00', title: 't', subject: 's', notes: '' }, doFetch);
    expect(outcome).toEqual({ status: 'ok', value: { id: ASSIGNED.id, code: ASSIGNED.code, engineerName: 'Invented Arjun', folderPath: ASSIGNED.folderPath, folderUrl: null } });
  });
});

/**
 * The Excel workbook of an estimate has no cell for the folder, so a folder that starts with `=`, `+`, `-` or `@` cannot reach a formula. If a later story adds the folder to a workbook, this test
 * fails on purpose: that story must neutralise a leading `=`, `+`, `-` or `@` (and a tab or a carriage return) in the cell, as for any other free text.
 */
describe('the Excel export', () => {
  const EXPORT_DIRECTORY = fileURLToPath(new URL('../../src/server/export/', import.meta.url));
  const sourcesIn = (directory: string): string[] =>
    readdirSync(directory).flatMap((name) => {
      const path = join(directory, name);
      return statSync(path).isDirectory() ? sourcesIn(path) : [path];
    });

  it('has no folder path in any of its modules', () => {
    for (const path of sourcesIn(EXPORT_DIRECTORY).filter((file) => file.endsWith('.ts'))) {
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/folderPath|folder_path|folderUrl/);
    }
  });
});
