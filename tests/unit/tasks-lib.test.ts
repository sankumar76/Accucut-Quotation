import { describe, expect, it } from 'vitest';

import {
  ASSIGN_FIELD_NAMES,
  checkAssign,
  CUSTOMER_MESSAGE,
  DEADLINE_MESSAGE,
  ENGINEER_MESSAGE,
  FOLDER_PATH_CREDENTIALS_MESSAGE,
  FOLDER_PATH_HIDDEN_MESSAGE,
  FOLDER_PATH_MESSAGE,
  FOLDER_PATH_TOO_LONG_MESSAGE,
  joinDeadline,
  NOTES_MESSAGE,
  SUBJECT_MAX_LENGTH,
  SUBJECT_MESSAGE,
  SUBJECT_ONE_LINE_MESSAGE,
  SUBJECT_REQUIRED_MESSAGE,
  TITLE_MESSAGE,
  TITLE_REQUIRED_MESSAGE,
  type AssignInput,
} from '@/lib/tasks/assign';
import { FOLDER_PATH_MAX_LENGTH, folderPathProblem, folderUrlOf, isFolderPath, isUncPath } from '@/lib/tasks/folder-path';
import { formatTaskCode } from '@/lib/tasks/task-code';

/**
 * STORY-04.01 T2, T3, T5 (AC-1, AC-2, AC-3, AC-4, AC-6): the pure rules of "Assign task". The words are the UX spec's (SCR-04 "Form fields"), written
 * out here and not imported, so a changed sentence fails a test. Every server, share, name and path is invented.
 */

const NOW = new Date('2026-11-09T04:00:00.000Z');
const PATH = '\\\\server\\share\\RFQ-123';

const valid: AssignInput = {
  engineerId: '00000000-0000-4000-8000-0000000000e1',
  customerId: '00000000-0000-4000-8000-0000000000c1',
  folderPath: PATH,
  deadline: '2026-11-09T23:30',
  title: 'Hopper cover',
  subject: 'Feed hopper',
  notes: 'Sheet-metal parts only.',
};

describe('AC-3: the words of the messages are the UX spec’s', () => {
  it('says what to do under each field', () => {
    expect(ENGINEER_MESSAGE).toBe('Choose an Engineer.');
    expect(CUSTOMER_MESSAGE).toBe('Choose a customer.');
    expect(FOLDER_PATH_MESSAGE).toBe('Enter the folder path or link. Use a network path, a drive path or a web address.');
    expect(FOLDER_PATH_TOO_LONG_MESSAGE).toBe('Keep the folder path or link under 500 characters.');
    expect(FOLDER_PATH_HIDDEN_MESSAGE).toBe('The folder path or link has a hidden character. Type it again instead of pasting it.');
    expect(FOLDER_PATH_CREDENTIALS_MESSAGE).toBe('Remove the user name and password from the link. The folder is shown to everyone on the task and sent in e-mails.');
    expect(DEADLINE_MESSAGE).toBe('Choose a deadline later than now.');
    expect(TITLE_REQUIRED_MESSAGE).toBe('Enter a title.');
    expect(TITLE_MESSAGE).toBe('Keep the title under 120 characters.');
    expect(SUBJECT_REQUIRED_MESSAGE).toBe('Enter the subject.');
    expect(SUBJECT_MESSAGE).toBe('Keep the subject under 80 characters.');
    expect(SUBJECT_ONE_LINE_MESSAGE).toBe('Enter the subject on one line, without hidden characters.');
    expect(NOTES_MESSAGE).toBe('Keep the notes under 1,000 characters.');
  });
});

describe('AC-1: a valid input comes out trimmed, with the deadline as a UTC instant', () => {
  it('keeps the values, reads 23:30 IST as 18:00 UTC, and trims the path, the title and the notes', () => {
    const result = checkAssign({ ...valid, folderPath: `  ${PATH}  `, title: ' Hopper cover ', subject: '  Feed hopper ', customerId: ` ${valid.customerId} `, notes: ' Sheet-metal parts only.\n' }, NOW);
    expect(result).toEqual({
      ok: true,
      values: {
        engineerId: valid.engineerId,
        customerId: valid.customerId,
        folderPath: PATH,
        deadlineAt: new Date('2026-11-09T18:00:00.000Z'),
        title: 'Hopper cover',
        subject: 'Feed hopper',
        notes: 'Sheet-metal parts only.',
      },
    });
  });

  it('makes empty notes null: the notes are the only optional field (the title became required with CR-01 item 6)', () => {
    const result = checkAssign({ ...valid, notes: '' }, NOW);
    expect(result.ok && result.values.notes).toBeNull();
  });

  it('accepts a title of exactly 120 characters and notes of exactly 1,000', () => {
    expect(checkAssign({ ...valid, title: 'T'.repeat(120), notes: 'N'.repeat(1_000) }, NOW).ok).toBe(true);
  });

  it('counts a letter outside the basic plane as one character, as the database does', () => {
    expect(checkAssign({ ...valid, title: '\u{1F600}'.repeat(120) }, NOW).ok).toBe(true);
    expect(checkAssign({ ...valid, title: '\u{1F600}'.repeat(121) }, NOW)).toMatchObject({ ok: false, errors: { title: TITLE_MESSAGE } });
  });
});

/** DEF-173 (AQP-539): the folder is free text the portal never opens. A UNC path, a local or mapped drive path and a web address are all kept; nothing else is. */
describe('DEF-173: what counts as a folder path', () => {
  it.each([
    PATH,
    '\\\\server\\share',
    'C:\\Projects\\RFQ-123',
    'D:\\Drawings\\2026\\RFQ 123 (new)\\',
    'c:\\rfq',
    'C:\\',
    'Z:\\Shared\\RFQ-123',
    'C:/Projects/RFQ-123',
    'C:\\Users\\Zoë\\Zeichnung für Gehäuse',
    'https://example.test/sites/rfq/RFQ-123',
    'http://files.example.test:8080/rfq/RFQ%20123?folder=12&view=list#top',
    'https://example.test/My Folder/RFQ 123',
    'file:///C:/Projects/RFQ-123',
    'file:////server/share/RFQ-123',
    'ftp://files.example.test/rfq',
    'smb://server/share/RFQ-123',
    'HTTPS://EXAMPLE.TEST/RFQ',
  ])('accepts %s', (path) => {
    expect(isFolderPath(path)).toBe(true);
  });

  it.each([
    '',
    '   ',
    'RFQ-123',
    'C:',
    'C:folder',
    '1:\\folder',
    'CC:\\folder',
    'server\\share',
    '\\\\server',
    '..\\..\\folder',
    'C:\\a\\\\b',
    'C:\\a:b',
    'C:\\a|b',
    'C:\\a?b*',
    'C:\\<script>',
    'C:\\a"b',
    'C:\\ \\folder',
    'https://',
    'https:///nohost',
    'https://user:secret@example.test/rfq',
    'http://user@example.test/',
    'http//example.test',
    '/mnt/share/rfq',
  ])('refuses "%s"', (path) => {
    expect(isFolderPath(path)).toBe(false);
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'javascript://example.test/%0Aalert(1)',
    'data:text/html,<b>x</b>',
    'data://example.test/x',
    'vbscript:msgbox(1)',
    'vbscript://example.test/x',
    'blob:https://example.test/1',
    'mailto:someone@example.test',
    'tel:invented',
    'ssh://example.test/rfq',
    'about:blank',
  ])('refuses the scheme of "%s": it is never kept, so it can never be shown as a link', (path) => {
    expect(isFolderPath(path)).toBe(false);
    expect(folderUrlOf(path)).toBeNull();
  });

  it.each([
    'C:\\rfq\nfolder',
    'C:\\rfq\rfolder',
    'C:\\rfq\tfolder',
    'C:\\rfq\u0000folder',
    'C:\\rfq\u007Ffolder',
    'C:\\rfq\u0085folder',
    'C:\\rfq\u2028folder',
    'C:\\rfq\u202Efolder',
    'C:\\rfq\u200Bfolder',
    'https://example.test/rfq\nfolder',
    'https://example.test/rfq\u202Efolder',
    '\\\\server\\share\\rfq\nfolder',
    '\\\\server\\share\\rfq\u202Efolder',
  ])('refuses a control or hidden character in %j', (path) => {
    expect(isFolderPath(path)).toBe(false);
  });

  it('keeps the limit: a path of exactly the limit is accepted in each form and one character more is not', () => {
    for (const prefix of ['\\\\server\\share\\', 'C:\\', 'https://example.test/']) {
      expect(isFolderPath(prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length)), prefix).toBe(true);
      expect(isFolderPath(prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length + 1)), prefix).toBe(false);
    }
  });

  it('makes a file link for a UNC path only: a drive path and a web address are text, never a link', () => {
    expect(folderUrlOf(PATH)).toBe('file:////server/share/RFQ-123');
    for (const path of ['C:\\Projects\\RFQ-123', 'Z:\\Shared', 'https://example.test/rfq', 'file:///C:/Projects', 'smb://server/share']) {
      expect(folderUrlOf(path), path).toBeNull();
    }
  });
});

describe('DEF-173: the assign form takes each form of the folder and trims it', () => {
  it.each([
    ['a UNC path', PATH],
    ['a local drive path', 'C:\\Projects\\RFQ-123'],
    ['a mapped drive path', 'Z:\\Shared\\RFQ-123\\'],
    ['a web address', 'https://example.test/sites/rfq/RFQ-123'],
  ])('keeps %s as typed, without the spaces around it', (_name, path) => {
    expect(checkAssign({ ...valid, folderPath: `  ${path}  ` }, NOW)).toMatchObject({ ok: true, values: { folderPath: path } });
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'vbscript:msgbox(1)', 'java\tscript:alert(1)', 'RFQ-123', '', 'C:', '/mnt/share'])('refuses %j with the folder message (not a form)', (folderPath) => {
    expect(checkAssign({ ...valid, folderPath }, NOW)).toEqual({ ok: false, errors: { folderPath: FOLDER_PATH_MESSAGE } });
  });

  it.each(['C:\\rfq\nfolder', 'C:\\rfq\u202Efolder', 'C:\\rfq\u200Bfolder', 'C:\\rfq\u0000folder', 'C:\\rfq\u007Ffolder', 'https://example.test/rfq\nfolder', '\\\\server\\share\\rfq\u202Efolder'])(
    'refuses %j with the hidden-character message, and the message does not name the character',
    (folderPath) => {
      const result = checkAssign({ ...valid, folderPath }, NOW);
      expect(result).toEqual({ ok: false, errors: { folderPath: FOLDER_PATH_HIDDEN_MESSAGE } });
      expect(FOLDER_PATH_HIDDEN_MESSAGE).not.toMatch(/[\u0000-\u001F\u007F\u200B\u202E]/);
    },
  );

  it.each(['https://user:secret@example.test/rfq', 'http://user@example.test', 'https://:secret@example.test/rfq', 'ftp://user:secret@files.example.test/rfq', 'smb://user@server/share'])(
    'refuses %s with the user name and password message',
    (folderPath) => {
      expect(checkAssign({ ...valid, folderPath }, NOW)).toEqual({ ok: false, errors: { folderPath: FOLDER_PATH_CREDENTIALS_MESSAGE } });
    },
  );

  it.each(['https://example.test/rfq@2026', 'https://example.test/rfq?owner=someone@example.test', 'https://example.test/#team@home', 'D:\\Projects\\someone@example.test\\RFQ-1'])('keeps %s: an @ outside the host is not a password', (folderPath) => {
    expect(checkAssign({ ...valid, folderPath }, NOW)).toMatchObject({ ok: true, values: { folderPath } });
  });

  it('shows one message only, in the order: not a form, too long, hidden character, user name and password', () => {
    const long = 'a'.repeat(FOLDER_PATH_MAX_LENGTH);
    const cases: ReadonlyArray<readonly [string, string, ReturnType<typeof folderPathProblem>, string]> = [
      ['not a form, too long, hidden', `javascript:${long}\n`, 'form', FOLDER_PATH_MESSAGE],
      ['a form, too long, hidden', `C:\\${long}\n`, 'length', FOLDER_PATH_TOO_LONG_MESSAGE],
      ['a form, too long, with a password', `https://user:secret@example.test/${long}`, 'length', FOLDER_PATH_TOO_LONG_MESSAGE],
      ['a form, hidden, with a password', 'https://user:secret@example.test/rfq\u202E', 'hidden', FOLDER_PATH_HIDDEN_MESSAGE],
      ['a form with a password', 'https://user:secret@example.test/rfq', 'credentials', FOLDER_PATH_CREDENTIALS_MESSAGE],
    ];
    for (const [name, folderPath, problem, message] of cases) {
      expect(folderPathProblem(folderPath), name).toBe(problem);
      expect(checkAssign({ ...valid, folderPath }, NOW), name).toMatchObject({ ok: false, errors: { folderPath: message } });
    }
    expect(folderPathProblem('C:\\Projects\\RFQ-1')).toBeNull();
  });

  it('keeps the limit of 500 characters for every form, with its own message', () => {
    for (const prefix of ['\\\\server\\share\\', 'C:\\', 'https://example.test/']) {
      expect(checkAssign({ ...valid, folderPath: prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length) }, NOW).ok, prefix).toBe(true);
      expect(checkAssign({ ...valid, folderPath: prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length + 1) }, NOW), prefix).toMatchObject({ ok: false, errors: { folderPath: FOLDER_PATH_TOO_LONG_MESSAGE } });
    }
  });
});

describe('AC-3: every problem is named at once, under its own field', () => {
  it('names every required field of an empty form (all but the notes), and the deadline and Engineer messages are the spec’s', () => {
    const result = checkAssign({ engineerId: '', customerId: '', folderPath: '', deadline: '', title: '', subject: '', notes: '' }, NOW);
    expect(result).toEqual({
      ok: false,
      errors: {
        engineerId: ENGINEER_MESSAGE,
        customerId: CUSTOMER_MESSAGE,
        folderPath: FOLDER_PATH_MESSAGE,
        deadline: DEADLINE_MESSAGE,
        title: TITLE_REQUIRED_MESSAGE,
        subject: SUBJECT_REQUIRED_MESSAGE,
      },
    });
  });

  it('refuses a title of 121 characters and notes of 1,001', () => {
    const result = checkAssign({ ...valid, title: 'T'.repeat(121), notes: 'N'.repeat(1_001) }, NOW);
    expect(result).toEqual({ ok: false, errors: { title: TITLE_MESSAGE, notes: NOTES_MESSAGE } });
  });

  it('refuses a deadline exactly now and one a minute ago, and accepts one a minute from now (edge: a deadline exactly now)', () => {
    const now = new Date('2026-11-09T18:00:00.000Z');
    expect(checkAssign({ ...valid, deadline: '2026-11-09T23:30' }, now)).toMatchObject({ ok: false, errors: { deadline: DEADLINE_MESSAGE } });
    expect(checkAssign({ ...valid, deadline: '2026-11-09T23:29' }, now)).toMatchObject({ ok: false, errors: { deadline: DEADLINE_MESSAGE } });
    expect(checkAssign({ ...valid, deadline: '2026-11-09T23:31' }, now).ok).toBe(true);
  });

  it('judges the deadline in IST: 23:30 IST on the 9th is later than 18:01 UTC on the 9th, 00:30 IST on the 10th is later still', () => {
    expect(checkAssign({ ...valid, deadline: '2026-11-09T23:30' }, new Date('2026-11-09T17:59:00.000Z')).ok).toBe(true);
    expect(checkAssign({ ...valid, deadline: '2026-11-09T23:30' }, new Date('2026-11-09T18:01:00.000Z')).ok).toBe(false);
  });

  it.each(['2026-02-30T10:00', '2026-11-09', '2026-11-09T24:00', '2026-11-09 10:00', 'tomorrow', '2026-11-09T10:00Z'])('refuses the deadline "%s" with the deadline message', (deadline) => {
    expect(checkAssign({ ...valid, deadline }, NOW)).toMatchObject({ ok: false, errors: { deadline: DEADLINE_MESSAGE } });
  });

  it('refuses a path longer than the limit with a message of its own', () => {
    const longPath = `\\\\server\\share\\${'a'.repeat(FOLDER_PATH_MAX_LENGTH)}`;
    expect(checkAssign({ ...valid, folderPath: longPath }, NOW)).toMatchObject({ ok: false, errors: { folderPath: FOLDER_PATH_TOO_LONG_MESSAGE } });
  });
});

describe('CR-01 item 6 (AQP-390): the customer, the subject and the title are required', () => {
  it('lists the fields in the order of the form, so the summary and the first focus follow the page', () => {
    expect(ASSIGN_FIELD_NAMES).toEqual(['engineerId', 'customerId', 'folderPath', 'deadline', 'title', 'subject', 'notes']);
  });

  it('refuses a missing customer, an empty title and an empty subject, and a title or a subject of spaces only', () => {
    expect(checkAssign({ ...valid, customerId: '  ', title: '   ', subject: '\t ' }, NOW)).toEqual({
      ok: false,
      errors: { customerId: CUSTOMER_MESSAGE, title: TITLE_REQUIRED_MESSAGE, subject: SUBJECT_REQUIRED_MESSAGE },
    });
  });

  it('accepts a subject of exactly SUBJECT_MAX_LENGTH characters and refuses one more, counting a letter outside the basic plane as one', () => {
    expect(SUBJECT_MAX_LENGTH).toBe(80);
    expect(checkAssign({ ...valid, subject: 'S'.repeat(SUBJECT_MAX_LENGTH) }, NOW).ok).toBe(true);
    expect(checkAssign({ ...valid, subject: 'S'.repeat(SUBJECT_MAX_LENGTH + 1) }, NOW)).toMatchObject({ ok: false, errors: { subject: SUBJECT_MESSAGE } });
    expect(checkAssign({ ...valid, subject: '\u{1F600}'.repeat(SUBJECT_MAX_LENGTH) }, NOW).ok).toBe(true);
    expect(checkAssign({ ...valid, subject: '\u{1F600}'.repeat(SUBJECT_MAX_LENGTH + 1) }, NOW)).toMatchObject({ ok: false, errors: { subject: SUBJECT_MESSAGE } });
  });

  it('measures the subject after trimming: 80 characters inside spaces are accepted', () => {
    expect(checkAssign({ ...valid, subject: `  ${'S'.repeat(SUBJECT_MAX_LENGTH)}  ` }, NOW).ok).toBe(true);
  });

  it('keeps a subject with the characters that cannot be in a file name as typed (the file-name builder cleans them, CR01-9)', () => {
    const result = checkAssign({ ...valid, subject: 'A/B \\ C:D *?"<>|' }, NOW);
    expect(result.ok && result.values.subject).toBe('A/B \\ C:D *?"<>|');
  });

  it('keeps Unicode in the subject', () => {
    const result = checkAssign({ ...valid, subject: 'Feed hopper, \u0905\u0928\u0941' }, NOW);
    expect(result.ok && result.values.subject).toBe('Feed hopper, \u0905\u0928\u0941');
  });

  it.each(['Line one\nline two', 'Tab\tseparated', 'Carriage\rreturn', 'Null\u0000byte', 'Hopper\u200b', 'Fe\u200ded', 'Bidi\u202eover'])('refuses a subject that is not one line of visible text (%j)', (subject) => {
    expect(checkAssign({ ...valid, subject }, NOW)).toMatchObject({ ok: false, errors: { subject: SUBJECT_ONE_LINE_MESSAGE } });
  });

  it.each(['\u200b', '\u200b\u200b', '\u2060'])('says "required" for a subject with nothing visible (%j)', (subject) => {
    expect(checkAssign({ ...valid, subject }, NOW)).toMatchObject({ ok: false, errors: { subject: SUBJECT_REQUIRED_MESSAGE } });
  });

  it('puts none of the typed value in a message', () => {
    const typed = 'Secret-looking subject '.repeat(10);
    const result = checkAssign({ ...valid, subject: typed, title: typed }, NOW);
    expect(JSON.stringify(result)).not.toContain('Secret-looking');
  });
});

describe('joinDeadline writes the two fields as one text, and nothing when either is missing', () => {
  it('joins a date and a time', () => {
    expect(joinDeadline('2026-11-09', '10:00')).toBe('2026-11-09T10:00');
  });

  it.each([
    ['', '10:00'],
    ['2026-11-09', ''],
    ['', ''],
  ])('gives "" for the date "%s" and the time "%s"', (date, time) => {
    expect(joinDeadline(date, time)).toBe('');
  });
});

describe('AC-3, AC-4: what counts as a UNC path', () => {
  it.each([
    PATH,
    '\\\\server\\share',
    '\\\\server\\share\\',
    '\\\\file-server.example.test\\rfq\\2026\\RFQ 123 (new)\\',
    '\\\\server\\share\\Zeichnung für Gehäuse',
    '\\\\192.0.2.10\\drawings$\\RFQ-9',
  ])('accepts %s', (path) => {
    expect(isUncPath(path)).toBe(true);
  });

  it.each([
    '',
    'server\\share',
    '\\server\\share',
    '\\\\server',
    '\\\\server\\',
    '\\\\\\share\\folder',
    '\\\\server\\\\folder',
    '\\\\server\\share\\\\folder',
    '//server/share/folder',
    'C:\\Users\\invented',
    'javascript:alert(1)',
    'file:////server/share',
    '\\\\server\\share\\a:b',
    '\\\\server\\share\\a/b',
    '\\\\server\\share\\a|b',
    '\\\\server\\share\\a?b*',
    '\\\\server\\share\\<script>',
    '\\\\server\\share\\line\nbreak',
    '\\\\server\\share\\tab\there',
    '\\\\server\\ \\folder',
  ])('refuses "%s"', (path) => {
    expect(isUncPath(path)).toBe(false);
  });

  it('refuses a path over the limit and accepts one at the limit', () => {
    const prefix = '\\\\server\\share\\';
    expect(isUncPath(prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length))).toBe(true);
    expect(isUncPath(prefix + 'a'.repeat(FOLDER_PATH_MAX_LENGTH - prefix.length + 1))).toBe(false);
  });
});

describe('AC-4: the file link is built from a valid UNC path only', () => {
  it('builds file:/// from the server, share and folders', () => {
    expect(folderUrlOf(PATH)).toBe('file:////server/share/RFQ-123');
    expect(folderUrlOf(PATH)?.startsWith('file:///')).toBe(true);
  });

  it('encodes a space, a bracket and a letter outside ASCII in each part, and drops a trailing backslash', () => {
    expect(folderUrlOf('\\\\server\\share\\RFQ 123 [new]\\Gehäuse\\')).toBe('file:////server/share/RFQ%20123%20%5Bnew%5D/Geh%C3%A4use');
  });

  it('keeps a percent sign and a hash from changing the address: they are encoded', () => {
    expect(folderUrlOf('\\\\server\\share\\100%#1')).toBe('file:////server/share/100%25%231');
  });

  it.each(['javascript:alert(1)', 'data:text/html,<b>x</b>', 'https://invented.example.test/x', '\\\\server', ''])('makes no link from "%s": a scheme other than file: is impossible', (text) => {
    expect(folderUrlOf(text)).toBeNull();
  });
});

describe('AC-2: the code of a task', () => {
  it('is Q, the year and the running number with at least four digits', () => {
    expect(formatTaskCode(2026, 324)).toBe('Q-2026-0324');
    expect(formatTaskCode(2027, 1)).toBe('Q-2027-0001');
    expect(formatTaskCode(2026, 9_999)).toBe('Q-2026-9999');
  });

  it('grows past four digits instead of cutting the number', () => {
    expect(formatTaskCode(2026, 10_000)).toBe('Q-2026-10000');
  });
});
