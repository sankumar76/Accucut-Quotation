import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { QueueList } from '@/components/features/queues/queue-list';
import { QueueScreen, type QueueScreenProps } from '@/components/features/queues/queue-screen';
import { descriptionFor, emptyTextFor } from '@/components/features/queues/queue-texts';
import type { RoleName } from '@/lib/auth/roles';
import { QUEUE_TABS } from '@/lib/tasks/queue';
import type { QueuePageData, QueueRowData } from '@/lib/tasks/queue-client';
import { NO_QUEUE_FILTERS, type QueueFilters } from '@/lib/tasks/queue-filters';

/**
 * STORY-04.02 T4, T5 (AC-1, AC-3, AC-4, AC-6): what SCR-03 draws, rendered to markup with no browser: the tabs with counts and the sort note, the columns of each
 * role, the one link of a row, "Not chosen yet", the deadline in IST, and the empty-state words of each role and tab. The words are the UX spec's and the story's,
 * written out here and not imported, so a changed sentence fails a test. The behaviour in a browser (the tabs by keyboard, the widths, axe) is
 * `tests/e2e/task-queue.spec.ts`. Every name, path and date is invented.
 */

const row = (overrides: Partial<QueueRowData> = {}): QueueRowData => ({
  id: '00000000-0000-4000-8000-000000000001',
  code: 'Q-2026-0042',
  title: 'Hopper cover',
  engineerName: 'Invented Arjun',
  customerName: null,
  folderPath: '\\\\invented-server\\invented-share\\RFQ-1',
  folderUrl: 'file:////invented-server/invented-share/RFQ-1',
  deadlineAt: '2026-11-12T11:30:00.000Z',
  status: 'DRAFT',
  assignedByName: 'Invented Boss',
  ignoredRemarks: null,
  ...overrides,
});

/** The instant the server judged overdue at: three days before the deadline of `row()`, so no default row is overdue. */
const AS_OF = '2026-11-09T04:00:00.000Z';

const page = (tasks: ReadonlyArray<QueueRowData>, overrides: Partial<QueuePageData> = {}): QueuePageData => ({
  tab: 'open',
  tasks,
  counts: { open: tasks.length, closed: 1, overdue: 2, ignored: 0 },
  nextCursor: null,
  asOf: AS_OF,
  ...overrides,
});

const screen = (role: RoleName, data: QueuePageData, filters: Partial<QueueFilters> = {}, options: Partial<QueueScreenProps> = {}): string =>
  renderToStaticMarkup(createElement(QueueScreen, { role, initialPage: data, initialFilters: { ...NO_QUEUE_FILTERS, ...filters }, ...options }));
const list = (role: RoleName, tasks: ReadonlyArray<QueueRowData>, asOf: string = AS_OF): string => renderToStaticMarkup(createElement(QueueList, { role, tasks, asOf }));
const occurrences = (html: string, text: string): number => html.split(text).length - 1;

describe('AC-1: three tabs with counts, and the sort note', () => {
  it('has a tablist of Open, Overdue, Closed and Ignored (FR-034), each with its count, and the first one selected', () => {
    const html = screen('LEAD', page([row()], { counts: { open: 5, closed: 1, overdue: 2, ignored: 3 } }));
    expect(html).toContain('role="tablist"');
    expect(occurrences(html, 'role="tab"')).toBe(4);
    const order = ['>Open<', '>Overdue<', '>Closed<', '>Ignored<'].map((name) => html.indexOf(name.replace('<', '')));
    expect(order.every((index) => index > 0) && order.every((index, place) => place === 0 || index > (order[place - 1] ?? 0))).toBe(true);
    expect(html).toMatch(/Ignored<span[^>]*>3<\/span>/);
    expect(html).toMatch(/aria-selected="true"[^>]*>Open<span[^>]*>5<\/span>/);
    expect(html).toMatch(/>Closed<span[^>]*>1<\/span>/);
    expect(html).toMatch(/Overdue<span[^>]*>2<\/span>/);
    expect(html).toContain('role="tabpanel"');
  });

  it('says how the list is sorted, and that an overdue task stays in Open', () => {
    expect(screen('ENGINEER', page([row()]))).toContain('Sorted by deadline, earliest first. Overdue tasks stay in Open as well.');
  });

  it('is titled "My tasks" for an Engineer and "Task queue" for a Lead and an Admin, with the words of each', () => {
    expect(screen('ENGINEER', page([row()]))).toContain('<h1');
    expect(screen('ENGINEER', page([row()]))).toMatch(/>My tasks<\/h1>/);
    for (const role of ['LEAD', 'ADMIN'] as const) expect(screen(role, page([row()]))).toMatch(/>Task queue<\/h1>/);
    expect(descriptionFor('ENGINEER')).toBe('Tasks assigned to you. Open one to start entering part data.');
    expect(descriptionFor('LEAD')).toBe('All tasks assigned to Engineers.');
  });

  it('knows the four tabs it draws', () => {
    expect(QUEUE_TABS).toHaveLength(4);
  });
});

describe('AC-3: the rows', () => {
  it('has the task code as the one link of the task in each layout, to the task\'s page', () => {
    const html = list('LEAD', [row()]);
    // One in the table and one on the phone's card (only one of the two is shown at any width).
    expect(occurrences(html, 'href="/estimates/Q-2026-0042"')).toBe(2);
    expect(html).toContain('>Q-2026-0042</a>');
  });

  it('reads "Not chosen yet" until the Engineer has chosen the customer, then the name', () => {
    expect(list('LEAD', [row()])).toContain('Not chosen yet');
    const chosen = list('LEAD', [row({ customerName: 'Invented Customer Ltd' })]);
    expect(chosen).toContain('Invented Customer Ltd');
    expect(chosen).not.toContain('Not chosen yet');
  });

  it('shows the folder with the shared link and Copy path, and says what a blocked link means once above the list, not under every row', () => {
    const html = list('LEAD', [row(), row({ id: '00000000-0000-4000-8000-000000000002', code: 'Q-2026-0043' })]);
    expect(occurrences(html, 'href="file:////invented-server/invented-share/RFQ-1"')).toBe(4);
    expect(occurrences(html, 'Copy path</button>')).toBe(4);
    expect(occurrences(html, '<p class="px-s-4 pt-s-4 text-label text-ink-2">Your browser may block links to network folders.')).toBe(1);
    expect(occurrences(html, '<p id=')).toBe(0);
  });

  it('DEF-173: says what a blocked link means only when a row has a link, and never puts the note for a path that is not a link in a row', () => {
    const none = list('LEAD', [row({ folderUrl: null, folderPath: 'D:\\Projects\\RFQ-1' })]);
    expect(none).not.toContain('Your browser may block links');
    expect(none).not.toContain('This is not a link');
    const some = list('LEAD', [row({ folderUrl: null, folderPath: 'D:\\Projects\\RFQ-1' }), row({ id: '00000000-0000-4000-8000-000000000002', code: 'Q-2026-0043' })]);
    expect(occurrences(some, '<p class="px-s-4 pt-s-4 text-label text-ink-2">Your browser may block links to network folders.')).toBe(1);
  });

  it('DEF-173: shows a path that has no link (a drive path, a web address) as plain text with Copy path, and never as a link', () => {
    for (const folderPath of ['D:\\Projects\\RFQ-1', 'https://example.test/rfq/RFQ-1', 'javascript:alert(1)']) {
      const html = list('LEAD', [row({ folderUrl: null, folderPath })]);
      expect(html, folderPath).toContain(folderPath);
      expect(html, folderPath).not.toContain('href="file:');
      expect(html, folderPath).not.toContain(`href="${folderPath}"`);
      expect(html, folderPath).not.toContain('href="javascript:');
      expect(occurrences(html, 'Copy path</button>'), folderPath).toBe(2);
    }
  });

  it('gives a Lead and an Admin the Engineer column, the Customer and "Assigned by" as lines of the cells (DEF-077), and the "Assign task" button', () => {
    for (const role of ['LEAD', 'ADMIN'] as const) {
      const html = screen(role, page([row()]));
      expect(html).toMatch(/<th[^>]*>Engineer<\/th>/);
      expect(html).not.toMatch(/<th[^>]*>Customer<\/th>/);
      expect(html).not.toMatch(/<th[^>]*>Assigned by<\/th>/);
      expect(html).toContain('Customer: ');
      expect(html).toContain('Assigned by: ');
      expect(html).toContain('Invented Arjun');
      expect(html).toContain('href="/assign"');
      expect(html).toContain('Assign task');
    }
  });

  it('gives an Engineer no Engineer or Customer column, no Assign button and no other person\'s name, but "Assigned by"', () => {
    const html = screen('ENGINEER', page([row()]));
    expect(html).not.toMatch(/<th[^>]*>Engineer<\/th>/);
    expect(html).not.toMatch(/<th[^>]*>Customer<\/th>/);
    expect(html).toMatch(/<th[^>]*>Assigned by<\/th>/);
    expect(html).not.toContain('Invented Arjun');
    expect(html).not.toContain('Not chosen yet');
    expect(html).not.toContain('href="/assign"');
    expect(html).not.toContain('Assign task');
    expect(html).toContain('Invented Boss');
  });

  it('keeps the Task, Deadline and Status columns of an Engineer at every width and drops Folder and Assigned by below 1024 px (their list has no Actions column to protect, DEF-077)', () => {
    const html = list('ENGINEER', [row()]);
    for (const name of ['Folder', 'Assigned by']) expect(html).toMatch(new RegExp(`<th[^>]*hidden lg:table-cell[^>]*>${name}</th>`));
    for (const name of ['Task', 'Deadline \\(IST\\)', 'Status']) expect(html).toMatch(new RegExp(`<th[^>]*>${name}</th>`));
    expect(html).not.toMatch(/<th[^>]*hidden[^>]*>(Task|Deadline|Status)/);
  });

  it('gives a Lead and an Admin five columns at every width, none of them hidden: the three columns that used to drop out are lines of the Task and Engineer cells (DEF-077)', () => {
    for (const role of ['LEAD', 'ADMIN'] as const) {
      const html = list(role, [row()]);
      const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'));
      expect(Array.from(table.matchAll(/<th\s[^>]*>(.*?)<\/th>/g), (match) => match[1])).toEqual(['Task', 'Engineer', 'Deadline (IST)', 'Status', 'Actions']);
      expect(table).not.toMatch(/<th[^>]*hidden/);
    }
  });

  it('draws a table from 768 px and a card for each task below it', () => {
    const html = list('LEAD', [row()]);
    expect(html).toContain('class="hidden md:block"');
    expect(html).toMatch(/<ul[^>]*class="[^"]*md:hidden/);
    expect(occurrences(html, '<li ')).toBe(1);
  });

  it('writes the status in words, and a title as text so markup in it is not run', () => {
    const html = list('LEAD', [row({ status: 'PREPARED', title: '<script>alert(1)</script>' })]);
    expect(html).toContain('Prepared');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});

describe('AC-6: deadlines in IST', () => {
  it('shows 23:30 IST on the day it is set for, though that is 18:00 UTC', () => {
    expect(list('LEAD', [row({ deadlineAt: '2026-11-09T18:00:00.000Z' })])).toContain('09/11/2026, 23:30 IST');
  });

  it('shows 03:00 IST on its day, which is the evening before in UTC', () => {
    const html = list('ENGINEER', [row({ deadlineAt: '2026-11-08T21:30:00.000Z' })]);
    expect(html).toContain('09/11/2026, 03:00 IST');
    expect(html).not.toContain('08/11/2026');
  });
});

describe('AC-4: empty states by role and tab', () => {
  it('says what an Engineer\'s empty Open tab says, with no button', () => {
    const html = screen('ENGINEER', page([]));
    expect(html).toContain('Nothing assigned to you right now');
    expect(html).toContain('When a Lead assigns you a task it appears here, with its folder and deadline.');
    expect(html).not.toContain('Assign task');
  });

  it('says what a Lead\'s and an Admin\'s empty Open tab says, with the "Assign task" button', () => {
    for (const role of ['LEAD', 'ADMIN'] as const) {
      const html = screen(role, page([]));
      expect(html).toContain('No open tasks');
      expect(html).toContain('Assign a task to an Engineer and it appears here.');
      expect(occurrences(html, 'href="/assign"')).toBe(2);
    }
  });

  it('is a polite status, and has no table or card when there is nothing to list', () => {
    const html = screen('LEAD', page([]));
    expect(html).toContain('role="status"');
    expect(html).not.toContain('<table');
    expect(html).not.toContain('<li ');
  });

  it('words the Closed and Overdue tabs for each role', () => {
    expect(emptyTextFor('ENGINEER', 'closed').title).toBe('No closed tasks yet');
    expect(emptyTextFor('LEAD', 'closed')).toEqual(emptyTextFor('ADMIN', 'closed'));
    expect(emptyTextFor('ENGINEER', 'overdue').title).toBe('Nothing is overdue');
    expect(emptyTextFor('ADMIN', 'overdue').title).toBe('No overdue tasks');
    expect(emptyTextFor('ADMIN', 'open').title).toBe('No open tasks');
  });

  it('offers more tasks only while the server says more follow', () => {
    expect(screen('LEAD', page([row()], { nextCursor: 'abc' }))).toContain('Show more tasks');
    expect(screen('LEAD', page([row()]))).not.toContain('Show more tasks');
  });
});

/** An instant 1 d 18 h after the deadline of `row()` (11:30 UTC on 12 November): the UX spec's example. */
const LATE = '2026-11-14T05:30:00.000Z';

describe('STORY-04.03 AC-1: an overdue row has the clock icon, "Overdue by", and the amber bar and tint, together', () => {
  it('says "Overdue by 1 d 18 h" with a clock icon, a bar and a tint on the row of the table and on the card', () => {
    const html = list('ENGINEER', [row()], LATE);
    // One in the table and one on the phone's card (only one of the two is shown at any width).
    expect(occurrences(html, 'data-overdue-marker')).toBe(2);
    expect(occurrences(html, 'Overdue by 1 d 18 h')).toBe(2);
    expect(occurrences(html, 'lucide-clock')).toBe(2);
    expect(occurrences(html, 'border-l-accent')).toBe(2);
    expect(occurrences(html, 'bg-accent-soft')).toBe(2);
  });

  it('marks nothing on a row whose deadline has not passed, and on the instant of the deadline itself (strict, as the queue is)', () => {
    for (const asOf of [AS_OF, '2026-11-12T11:30:00.000Z']) {
      const html = list('LEAD', [row()], asOf);
      expect(html).not.toContain('data-overdue-marker');
      expect(html).not.toContain('Overdue by');
      expect(html).not.toContain('bg-accent-soft');
    }
  });

  it('marks it from the next millisecond, and says "less than 1 min" then', () => {
    expect(list('LEAD', [row()], '2026-11-12T11:30:00.001Z')).toContain('Overdue by less than 1 min');
  });

  it('never marks a closed (approved) task, whatever its deadline', () => {
    expect(list('LEAD', [row({ status: 'APPROVED' })], LATE)).not.toContain('Overdue by');
  });

  it('marks the late rows and only them in one list', () => {
    const html = list('LEAD', [row(), row({ id: '00000000-0000-4000-8000-000000000002', code: 'Q-2026-0043', deadlineAt: '2026-11-20T11:30:00.000Z' })], LATE);
    expect(occurrences(html, 'Overdue by 1 d 18 h')).toBe(2);
    expect(occurrences(html, 'data-overdue-marker')).toBe(2);
  });
});

describe('STORY-04.03 AC-1: the Overdue tab says how many tasks are overdue, in the singular where it is 1', () => {
  it('adds the summary notice on the Overdue tab, "1 task is overdue" and "3 tasks are overdue"', () => {
    expect(screen('LEAD', page([row()], { tab: 'overdue', counts: { open: 1, closed: 0, overdue: 1, ignored: 0 }, asOf: LATE }))).toContain('1 task is overdue');
    expect(screen('LEAD', page([row()], { tab: 'overdue', counts: { open: 3, closed: 0, overdue: 3, ignored: 0 }, asOf: LATE }))).toContain('3 tasks are overdue');
  });

  it('has no summary notice on the other tabs', () => {
    expect(screen('LEAD', page([row()], { tab: 'open', counts: { open: 1, closed: 0, overdue: 3, ignored: 0 } }))).not.toContain('tasks are overdue');
  });
});

describe('STORY-04.03 AC-3, STORY-04.06 AC-1, AC-2: a view cut to the tasks the person assigned says so with the chip', () => {
  it('shows the removable chip only while the cut is in force, and no longer the old note and link', () => {
    const cut = screen('LEAD', page([row()], { tab: 'overdue' }), { assignedBy: 'me' });
    expect(cut).toContain('Assigned by me');
    expect(cut).toContain('aria-label="Remove filter Assigned by me"');
    expect(cut).not.toContain('Showing only the tasks you assigned.');
    expect(cut).not.toContain('Show all tasks');
    expect(screen('LEAD', page([row()], { tab: 'overdue' }))).not.toContain('Assigned by me');
  });

  it('offers a Lead who removed it a control that puts it back, and an Admin only the chip when an address brings it in (D-1)', () => {
    const removed = screen('LEAD', page([row()]), { assignedBy: 'anyone' });
    expect(removed).toContain('Assigned by me');
    expect(removed).not.toContain('Remove filter Assigned by me');
    expect(removed).toMatch(/<button[^>]*>Assigned by me<\/button>/);
    const admin = screen('ADMIN', page([row()]), { assignedBy: 'me' });
    expect(admin).toContain('Remove filter Assigned by me');
    expect(screen('ADMIN', page([row()]), { assignedBy: '' })).not.toContain('Assigned by me');
  });
});

const OPTIONS = {
  engineers: [{ id: '00000000-0000-4000-8000-0000000000e1', name: 'Invented Arjun' }],
  customers: [{ id: '00000000-0000-4000-8000-0000000000c1', name: 'Invented Customer' }],
};

describe('STORY-04.06 AC-3, AC-5, AC-9: the filter row', () => {
  it('gives a Lead and an Admin every control with a visible label: search, Engineer, Customer, From and To', () => {
    for (const role of ['LEAD', 'ADMIN'] as const) {
      const html = screen(role, page([row()]), {}, OPTIONS);
      for (const label of ['Search tasks', 'Engineer', 'Customer', 'Deadline from (IST)', 'Deadline to (IST)']) expect(html).toContain(`>${label}</label>`);
      expect(html).toContain('Invented Arjun');
      expect(html).toContain('Invented Customer');
      expect(html).toContain('All Engineers');
      expect(html).toContain('All customers');
    }
  });

  it('offers an Engineer the search and nothing else', () => {
    const html = screen('ENGINEER', page([row()]));
    expect(html).toContain('>Search tasks</label>');
    for (const label of ['>Engineer</label>', '>Customer</label>', 'Deadline from', 'Deadline to', 'Assigned by me']) expect(html).not.toContain(label);
  });

  it('fills the controls from the filters of the address, and says a range that ends before it begins under To', () => {
    const html = screen('LEAD', page([row()]), { q: 'hopper', from: '2026-11-20', to: '2026-11-10', assignedBy: 'anyone' }, OPTIONS);
    expect(html).toContain('value="hopper"');
    expect(html).toContain('value="2026-11-20"');
    expect(html).toContain('The start date is after the end date.');
    // Nothing is shown for filters that make no sense: no tabs.
    expect(html).not.toContain('role="tablist"');
  });
});

describe('STORY-04.06 AC-6: no match', () => {
  it('says so for a Lead and an Admin with Clear filters, and for an Engineer in words about the search, with no button', () => {
    const manager = screen('LEAD', page([]), { q: 'zzz' }, OPTIONS);
    expect(manager).toContain('No tasks match your filters.');
    expect(manager).toContain('Clear filters');
    const engineer = screen('ENGINEER', page([]), { q: 'zzz' });
    expect(engineer).toContain('No tasks match your search.');
    expect(engineer).toContain('Try a different task ID or part of the title.');
    expect(engineer).not.toContain('Clear filters');
  });

  it('is not shown for the chip alone: an empty list under "Assigned by me" is the tab\'s ordinary empty state', () => {
    const html = screen('LEAD', page([]), { assignedBy: 'me' });
    expect(html).toContain('No open tasks');
    expect(html).not.toContain('No tasks match your filters.');
  });
});
